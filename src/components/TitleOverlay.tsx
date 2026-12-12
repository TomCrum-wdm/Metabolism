import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  Cpu,
  Droplets,
  ExternalLink,
  Eye,
  EyeOff,
  HelpCircle,
  Layers,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Moon,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  Share2,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Star,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CURRENT_VERSION_INFO } from '../engine/appVersion';
import {
  BrowserAdaptConfig,
  BrowserCapabilities,
  copyTextReliable,
  DEFAULT_BROWSER_ADAPT_CONFIG,
  detectBrowserCapabilities,
  FullscreenRuntimeMode,
  resolveBrowserAdaptConfig,
} from '../engine/browserAdapt';
import {
  getUiLayoutLabel,
  LOCOMOTION_MODES,
  PlayerLocomotionMode,
  UI_LAYOUT_MODE_META,
  UiLayoutMode,
} from '../engine/locomotion';
import {
  BackendDiagnosticInfo,
  resolveSimSubsystems,
  SimulationSubsystemId,
} from '../engine/perfMonitor';
import { buildSelfArchitectureSnapshot } from '../engine/selfArchitectureModel';
import {
  buildNewTabLaunchUrl,
  PlanetSaveSummary,
} from '../engine/persistence';
import { RenderQualityPreset } from '../engine/renderQuality';
import {
  createCustomSeedTile,
  loadSeedTiles,
  loadTitleAppearanceMode,
  loadTitleDensityMode,
  MAIN_LAUNCHER_TILE_SPECS,
  PlanetTileItem,
  resetStarterTiles,
  saveSeedTiles,
  saveTitleAppearanceMode,
  saveTitleDensityMode,
  START_COLOR_BLOCK_THEMES,
  StartColorBlockId,
  StartColorBlockTheme,
  TITLE_UI_STYLE_SPECS,
  TitleAppearanceMode,
  TitleStartDensityMode,
  TitleSubmenuId,
} from '../engine/seedTiles';
import {
  decodeSeedCode,
  DEFAULT_SEED_CONFIG,
  encodeSeedCode,
  hashSeedString,
  PLANET_SEED_PARAM_LIMITS,
  PlanetSeedConfig,
} from '../engine/voxelPlanet';
import { CameraMode, SandboxConfig } from '../engine/webgpuScene';
import { AppUpdateControl } from './AppUpdateControl';
import { ArchitectureObservatoryModal } from './ArchitectureObservatoryModal';
import { PlanetPreviewDisc } from './DesktopLiveTileCard';
import { NumericCadInput } from './NumericCadInput';
import { PWAInstallButton } from './PWAInstallButton';
import { TitleBrowserAdaptView } from './TitleBrowserAdaptView';
import { TitleHelpView } from './TitleHelpView';
import { TitleUiStyleViews } from './TitleUiStyleViews';

interface TitleOverlayProps {
  saves: PlanetSaveSummary[];
  initialSeedConfig?: PlanetSeedConfig;
  isGenerating: boolean;
  config?: SandboxConfig;
  browserCaps?: BrowserCapabilities;
  backendInfo?: BackendDiagnosticInfo;
  uiLayoutMode?: UiLayoutMode;
  locomotionMode?: PlayerLocomotionMode;
  gravityScale?: number;
  playerScale?: number;
  qualityTier?: RenderQualityPreset;
  iconOnlyMode?: boolean;
  fullscreenMode?: FullscreenRuntimeMode;
  zenViewport?: boolean;
  onGenerateAndEnter: (seedConfig: PlanetSeedConfig, openCompanion?: boolean) => void;
  onLoadSaveSlot: (slotId: string) => void;
  onDeleteSaveSlot: (slotId: string) => void;
  onUpdateConfig?: (partial: Partial<SandboxConfig>) => void;
  renderSystemSettings?: (onBack: () => void) => React.ReactNode;
  onChangeUiLayoutMode?: (mode: UiLayoutMode) => void;
  onChangeLocomotionMode?: (mode: PlayerLocomotionMode) => void;
  onChangeGravityScale?: (g: number) => void;
  onChangePlayerScale?: (scale: number) => void;
  onChangeQualityTier?: (tier: RenderQualityPreset) => void;
  onToggleIconOnlyMode?: () => void;
  onToggleFullscreen?: () => void;
  onToggleZenViewport?: () => void;
  onOpenShare?: () => void;
}

type WorldsSubTab = 'saves' | 'presets';

const START_THEME_MAP: Record<StartColorBlockId, StartColorBlockTheme> =
  Object.fromEntries(
    START_COLOR_BLOCK_THEMES.map((t) => [t.id, t]),
  ) as Record<StartColorBlockId, StartColorBlockTheme>;

const GRAVITY_QUICK_PRESETS: ReadonlyArray<{ label: string; value: number }> = [
  { label: '0g', value: 0 },
  { label: '0.16g', value: 0.16 },
  { label: '0.38g', value: 0.38 },
  { label: '1.0g', value: 1.0 },
  { label: '2.5g', value: 2.5 },
];

const SCALE_QUICK_PRESETS: ReadonlyArray<{ label: string; value: number }> = [
  { label: '10⁻⁷×', value: 1e-7 },
  { label: '0.35×', value: 0.35 },
  { label: '1.0×', value: 1.0 },
  { label: '10³×', value: 1e3 },
  { label: '10⁶×', value: 1e6 },
];

const RADIUS_QUICK_PRESETS = [6, 13, 26, 60] as const;
const WATER_QUICK_PRESETS = [0, 0.55, 1.0, 2.2] as const;
const VOXEL_QUICK_PRESETS = [18, 64, 512, 20000, 500000000] as const;

const CAMERA_MODE_QUICK_OPTIONS: ReadonlyArray<{ id: CameraMode; label: string }> = [
  { id: 'explorer', label: '自由探索' },
  { id: 'firstPerson', label: '第一人称' },
  { id: 'orbit', label: '球面轨道' },
  { id: 'perspective', label: '广角透视' },
  { id: 'compoundEye', label: '生物复眼' },
];

const QUALITY_QUICK_OPTIONS: ReadonlyArray<{ id: RenderQualityPreset; label: string }> = [
  { id: 'performance', label: '性能' },
  { id: 'balanced', label: '均衡' },
  { id: 'high', label: '高画质' },
  { id: 'cinematic', label: '电影光追' },
  { id: 'offline_raytraced', label: '离线光追' },
];

function fmtVoxelCount(v: number): string {
  if (v >= 1e8) return `${Number((v / 1e8).toFixed(1))}亿`;
  if (v >= 1e6) return `${Number((v / 1e6).toFixed(1))}M`;
  if (v >= 1000) return `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k`;
  return String(Math.round(v));
}

function fmtScaleLabel(s: number): string {
  if (s >= 1e5 || (s > 0 && s < 1e-2)) return `${s.toExponential(0)}×`;
  return `${Number(s.toFixed(2))}×`;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  saves,
  initialSeedConfig,
  isGenerating,
  config,
  browserCaps,
  backendInfo,
  uiLayoutMode = 'workstation',
  locomotionMode = 'walk_jetpack',
  gravityScale = 1.0,
  playerScale = 1.0,
  qualityTier = 'high',
  iconOnlyMode = false,
  fullscreenMode = 'off',
  zenViewport = false,
  onGenerateAndEnter,
  onLoadSaveSlot,
  onDeleteSaveSlot,
  onUpdateConfig,
  renderSystemSettings,
  onChangeUiLayoutMode,
  onChangeLocomotionMode,
  onChangeGravityScale,
  onChangePlayerScale,
  onChangeQualityTier,
  onToggleIconOnlyMode,
  onToggleFullscreen,
  onToggleZenViewport,
  onOpenShare,
}) => {
  const [activeSubmenu, setActiveSubmenu] = useState<TitleSubmenuId | null>(null);
  const [densityMode, setDensityMode] = useState<TitleStartDensityMode>(() =>
    loadTitleDensityMode(),
  );
  const [appearanceMode, setAppearanceMode] = useState<TitleAppearanceMode>(() =>
    loadTitleAppearanceMode(),
  );
  const [worldsTab, setWorldsTab] = useState<WorldsSubTab>(() =>
    saves.length > 0 ? 'saves' : 'presets',
  );
  const manualTabPickedRef = useRef(false);

  useEffect(() => {
    saveTitleDensityMode(densityMode);
  }, [densityMode]);

  useEffect(() => {
    saveTitleAppearanceMode(appearanceMode);
  }, [appearanceMode]);

  useEffect(() => {
    if (!manualTabPickedRef.current && saves.length > 0) {
      setWorldsTab('saves');
    }
  }, [saves.length]);

  const [tiles, setTiles] = useState<PlanetTileItem[]>(() => {
    const loaded = loadSeedTiles();
    if (initialSeedConfig) {
      const code = encodeSeedCode(initialSeedConfig);
      const match = loaded.find(
        (t) => (t.kind ?? 'planet') === 'planet' && encodeSeedCode(t.config) === code,
      );
      if (!match) {
        const injected = createCustomSeedTile(
          initialSeedConfig,
          `链接方案 #${initialSeedConfig.seed}`,
          '来自 URL 种子参数，可直接编辑与保存',
        );
        return [injected, ...loaded];
      }
    }
    return loaded;
  });

  const planetTiles = useMemo(
    () => tiles.filter((t) => (t.kind ?? 'planet') === 'planet'),
    [tiles],
  );

  const [selectedPlanetId, setSelectedPlanetId] = useState<string>(
    () => tiles.find((t) => (t.kind ?? 'planet') === 'planet')?.id ?? tiles[0]?.id ?? '',
  );
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [seedText, setSeedText] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [codeNotice, setCodeNotice] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [architectureModalOpen, setArchitectureModalOpen] = useState(false);

  useEffect(() => {
    saveSeedTiles(tiles);
  }, [tiles]);

  useEffect(() => {
    if (!activeSubmenu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        setActiveSubmenu(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeSubmenu]);

  const activePlanetTile = useMemo(
    () =>
      planetTiles.find((t) => t.id === selectedPlanetId) ??
      planetTiles[0] ??
      null,
    [planetTiles, selectedPlanetId],
  );

  useEffect(() => {
    if (!activePlanetTile) return;
    setSeedText(String(activePlanetTile.config.seed));
    setCodeInput(encodeSeedCode(activePlanetTile.config));
    setCodeNotice(null);
  }, [activePlanetTile?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!activePlanetTile) return;
    setCodeInput(encodeSeedCode(activePlanetTile.config));
  }, [activePlanetTile?.config]); // eslint-disable-line react-hooks/exhaustive-deps

  const updatePlanetById = (
    id: string,
    updater: (tile: PlanetTileItem) => PlanetTileItem,
  ) => {
    setTiles((prev) =>
      prev.map((t) => (t.id === id ? { ...updater(t), updatedAt: Date.now() } : t)),
    );
  };

  const updateActivePlanetConfig = (partial: Partial<PlanetSeedConfig>) => {
    if (!activePlanetTile) return;
    updatePlanetById(activePlanetTile.id, (t) => ({
      ...t,
      config: { ...t.config, ...partial },
    }));
  };

  const handleAddCustomPlanet = () => {
    const created = createCustomSeedTile(
      activePlanetTile
        ? {
            ...activePlanetTile.config,
            seed: Math.floor(100000 + Math.random() * 899999),
          }
        : undefined,
    );
    setTiles((prev) => [created, ...prev]);
    setSelectedPlanetId(created.id);
    setWorldsTab('presets');
  };

  const handleDuplicatePlanet = (source: PlanetTileItem) => {
    const clone = createCustomSeedTile(
      { ...source.config },
      `${source.title} · 副本`,
      source.notes,
      source.accent,
    );
    setTiles((prev) => [clone, ...prev]);
    setSelectedPlanetId(clone.id);
  };

  const handleDeletePlanet = (id: string) => {
    setTiles((prev) => {
      const remainingPlanets = prev.filter(
        (t) => (t.kind ?? 'planet') === 'planet' && t.id !== id,
      );
      if (remainingPlanets.length === 0) return prev;
      if (selectedPlanetId === id) {
        setSelectedPlanetId(remainingPlanets[0].id);
      }
      return prev.filter((t) => t.id !== id);
    });
  };

  const handleResetPlanets = () => {
    const fresh = resetStarterTiles();
    setTiles(fresh);
    const first = fresh.find((t) => (t.kind ?? 'planet') === 'planet');
    if (first) setSelectedPlanetId(first.id);
  };

  const handleRandomSeed = () => {
    const nextSeed = Math.floor(100000 + Math.random() * 899999);
    setSeedText(String(nextSeed));
    updateActivePlanetConfig({ seed: nextSeed });
  };

  const handleApplyCode = () => {
    const decoded = decodeSeedCode(codeInput);
    if (!decoded) {
      setCodeNotice('种子编码无效（支持 TS3|... / TS2|... / TS1-...）');
      return;
    }
    updateActivePlanetConfig(decoded);
    setSeedText(String(decoded.seed));
    setCodeNotice('已将复合编码参数写入当前星球');
  };

  const planetConfigForLaunch = activePlanetTile?.config ?? DEFAULT_SEED_CONFIG;
  const launchUrl = useMemo(
    () => buildNewTabLaunchUrl(planetConfigForLaunch),
    [planetConfigForLaunch],
  );
  const titleArchitectureSnapshot = useMemo(
    () =>
      architectureModalOpen
        ? buildSelfArchitectureSnapshot({
            runtimePhase: 'title',
            seedConfig: planetConfigForLaunch,
            sandboxConfig: config,
            backendInfo,
          })
        : null,
    [architectureModalOpen, backendInfo, config, planetConfigForLaunch],
  );

  const adaptCfg = resolveBrowserAdaptConfig(config?.browserAdapt);
  const resolvedCaps = browserCaps ?? detectBrowserCapabilities();
  const enabledAdaptCount = useMemo(
    () =>
      (Object.keys(DEFAULT_BROWSER_ADAPT_CONFIG) as Array<keyof BrowserAdaptConfig>).filter(
        (k) => adaptCfg[k],
      ).length,
    [adaptCfg],
  );

  const patchBrowserAdapt = (partial: Partial<BrowserAdaptConfig>) => {
    onUpdateConfig?.({
      browserAdapt: { ...adaptCfg, ...partial },
    });
  };

  const latestSave = saves[0] ?? null;

  const qualityLabelMap: Record<RenderQualityPreset, string> = {
    performance: '性能优先',
    balanced: '均衡模式',
    high: '高画质',
    cinematic: '电影级光追',
    offline_raytraced: '离线光追',
  };

  const containerShort = resolvedCaps.isStandalonePwa
    ? 'PWA 独立窗'
    : resolvedCaps.isInIframe
      ? '嵌入框架'
      : resolvedCaps.isMobileEdge
        ? 'Edge 移动'
        : resolvedCaps.isIOS
          ? 'iOS Safari'
          : '桌面标准';

  const submenuMeta: Record<TitleSubmenuId, { num: string; label: string }> = {
    worlds: { num: '01', label: '星球存档与世界启动' },
    settings: { num: '02', label: '全局系统设置' },
    browser: { num: '03', label: '浏览器专项适配' },
    help: { num: '04', label: '系统帮助与指南' },
  };

  const tileWorldSpec = MAIN_LAUNCHER_TILE_SPECS[0];
  const tileSettingsSpec = MAIN_LAUNCHER_TILE_SPECS[1];
  const tileBrowserSpec = MAIN_LAUNCHER_TILE_SPECS[2];
  const tileHelpSpec = MAIN_LAUNCHER_TILE_SPECS[3];
  const tileFullscreenSpec = MAIN_LAUNCHER_TILE_SPECS[4];

  const activeCameraMode: CameraMode = config?.cameraMode ?? 'explorer';
  const activeTerrainMode = config?.terrainRenderMode ?? 'smooth';
  const activeMuted = Boolean(config?.muted);
  const activeCoordGrid = Boolean(config?.showCoordGrid);
  const activeWireframe = Boolean(config?.wireframe);
  const activeOrbitUnlocked = Boolean(config?.orbitCameraUnlocked);
  const gpuBackendName =
    backendInfo?.backend ??
    (typeof navigator !== 'undefined' && 'gpu' in navigator ? 'WebGPU' : 'WebGL2');

  const activeStyleSpec = useMemo(
    () => TITLE_UI_STYLE_SPECS.find((s) => s.id === densityMode) ?? TITLE_UI_STYLE_SPECS[0],
    [densityMode],
  );
  const isLight = appearanceMode === 'light';
  const toggleAppearanceMode = () =>
    setAppearanceMode((prev) => (prev === 'light' ? 'dark' : 'light'));

  const isEditorialLight =
    isLight && (densityMode === 'swiss_editorial' || densityMode === 'constructivism');

  const tileStyle = (id: StartColorBlockId) => {
    const t = START_THEME_MAP[id];
    return {
      surface: isLight ? t.lightSurfaceClass : t.surfaceClass,
      title: isLight ? t.lightTitleClass : t.titleClass,
      index: isLight ? t.lightIndexClass : t.indexClass,
    };
  };

  const rootBgClass =
    activeSubmenu !== null
      ? isLight
        ? 'bg-[#f3f6fb] text-slate-950'
        : 'bg-[#060912] text-slate-100'
      : isLight
        ? densityMode === 'swiss_editorial'
          ? 'bg-[#f4f1ea] text-stone-950'
          : densityMode === 'constructivism'
            ? 'bg-[#ebe5d6] text-neutral-950'
            : densityMode === 'orbital_glass'
              ? 'bg-[#e6f0fa] text-slate-900'
              : densityMode === 'arcade_voxel'
                ? 'bg-[#fdf6d8] text-slate-950'
                : densityMode === 'biolab_console'
                  ? 'bg-[#e9f5ef] text-emerald-950'
                  : densityMode === 'macos_dock'
                    ? 'bg-[#edf2f7] text-slate-900'
                    : densityMode === 'scifi_command'
                      ? 'bg-[#e6f1f8] text-slate-950'
                      : densityMode === 'spore_galaxy'
                        ? 'bg-[#eef2fb] text-slate-900'
                        : densityMode === 'planetary_atlas'
                          ? 'bg-[#e9f0f7] text-slate-900'
                          : densityMode === 'astronomical_codex'
                            ? 'bg-[#f5ebd9] text-stone-950'
                            : 'bg-[#eef3f9] text-slate-950'
        : densityMode === 'swiss_editorial'
          ? 'bg-[#121110] text-stone-100'
          : densityMode === 'constructivism'
            ? 'bg-[#171311] text-stone-100'
            : densityMode === 'biolab_console'
              ? 'bg-[#030d0a] text-emerald-50'
              : densityMode === 'arcade_voxel'
                ? 'bg-[#0b061a] text-slate-100'
                : densityMode === 'scifi_command'
                  ? 'bg-[#030914] text-cyan-50'
                  : densityMode === 'spore_galaxy'
                    ? 'bg-[#050314] text-indigo-50'
                    : densityMode === 'planetary_atlas'
                      ? 'bg-[#040b18] text-slate-100'
                      : densityMode === 'astronomical_codex'
                        ? 'bg-[#0d0a08] text-amber-50'
                        : 'bg-[#060912] text-slate-100';

  const headerChromeClass = isLight
    ? densityMode === 'constructivism'
      ? 'rounded-none border-2 border-neutral-950 bg-[#f6f1e4] text-neutral-950 shadow-[4px_4px_0_#111111]'
      : densityMode === 'swiss_editorial'
        ? 'rounded-none border-2 border-stone-900 bg-white text-stone-950 shadow-[4px_4px_0_#1c1917]'
        : densityMode === 'orbital_glass' ||
            densityMode === 'macos_dock' ||
            densityMode === 'spore_galaxy' ||
            densityMode === 'planetary_atlas'
          ? 'rounded-xl border border-slate-300/90 bg-white/85 backdrop-blur-md text-slate-950 shadow-xs'
          : densityMode === 'arcade_voxel'
            ? 'rounded-none border-2 border-slate-900 bg-[#fffdf2] text-slate-950 shadow-[4px_4px_0_#7c3aed]'
            : densityMode === 'biolab_console'
              ? 'rounded-sm border border-emerald-700/45 bg-white/95 text-emerald-950 shadow-xs'
              : densityMode === 'scifi_command'
                ? 'rounded-xs border border-cyan-700/55 bg-white/95 text-slate-950'
                : densityMode === 'astronomical_codex'
                  ? 'rounded-sm border border-amber-800/45 bg-[#fbf5ea] text-stone-950'
                  : 'rounded-sm border border-slate-300 bg-white/95 text-slate-950 shadow-xs'
    : densityMode === 'constructivism'
      ? 'rounded-none border-2 border-amber-400/60 bg-[#1c1613] text-stone-100 shadow-[4px_4px_0_#dc2626]'
      : densityMode === 'swiss_editorial'
        ? 'rounded-none border-2 border-stone-500/80 bg-[#1a1816] text-stone-100 shadow-[4px_4px_0_#dc2626]'
        : densityMode === 'orbital_glass'
          ? 'rounded-xl border border-cyan-300/25 bg-[#09182d]/65 backdrop-blur-md'
          : densityMode === 'arcade_voxel'
            ? 'rounded-none border-2 border-yellow-300/70 bg-[#120b29] shadow-[4px_4px_0_#2e1065]'
            : densityMode === 'biolab_console'
              ? 'rounded-sm border border-emerald-500/40 bg-[#051b14]/95'
              : densityMode === 'macos_dock' ||
                  densityMode === 'spore_galaxy' ||
                  densityMode === 'planetary_atlas'
                ? 'rounded-xl border border-slate-400/25 bg-[#0a1328]/85 backdrop-blur-md'
                : densityMode === 'scifi_command'
                  ? 'rounded-xs border border-cyan-400/45 bg-[#04101d]/95'
                  : densityMode === 'astronomical_codex'
                    ? 'rounded-sm border border-amber-500/45 bg-[#161009]/95'
                    : 'rounded-sm border border-slate-700/70 bg-[#0b1222]/95';

  return (
    <div
      data-testid="title-launcher"
      data-ui-style={densityMode}
      data-appearance={appearanceMode}
      className={`fixed inset-0 z-20 flex flex-col overflow-hidden select-none transition-colors ${rootBgClass}`}
    >
      {/* Lightweight 2D Astrolabe & Meridian Blueprint Backdrop (Zero 3D / Zero GPU Cost) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className={`absolute inset-0 w-full h-full pointer-events-none ${
          isLight ? 'opacity-25' : 'opacity-40'
        }`}
      >
        <defs>
          <radialGradient id="ts-title-sky" cx="30%" cy="42%" r="72%">
            <stop
              offset="0%"
              stopColor={
                isLight
                  ? densityMode === 'constructivism'
                    ? '#d8ccb4'
                    : densityMode === 'spore_galaxy'
                      ? '#c7d2fe'
                      : densityMode === 'astronomical_codex'
                        ? '#e6d3b3'
                        : '#cbd5e1'
                  : densityMode === 'constructivism'
                    ? '#3b1912'
                    : densityMode === 'spore_galaxy'
                      ? '#250e4d'
                      : densityMode === 'astronomical_codex'
                        ? '#2b1b0a'
                        : '#0e223d'
              }
              stopOpacity="0.52"
            />
            <stop offset="55%" stopColor={isLight ? '#e2e8f0' : '#081020'} stopOpacity="0.22" />
            <stop offset="100%" stopColor={isLight ? '#f4f1ea' : '#060912'} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#ts-title-sky)" />
        <g
          stroke={isLight ? 'rgba(28, 25, 23, 0.14)' : 'rgba(148, 163, 184, 0.1)'}
          strokeWidth="1"
          fill="none"
        >
          <circle cx="440" cy="450" r="220" strokeDasharray="3 7" />
          <circle cx="440" cy="450" r="340" />
          <circle cx="440" cy="450" r="470" strokeDasharray="1 9" />
          <ellipse cx="440" cy="450" rx="520" ry="155" transform="rotate(-18 440 450)" />
          <line x1="0" y1="450" x2="1440" y2="450" strokeDasharray="2 8" />
          <line x1="440" y1="0" x2="440" y2="900" strokeDasharray="2 8" />
        </g>
      </svg>

      {/* LEVEL 1: INTERACTIVE START DESKTOP (Zero 3D / Zero GPU Cost) */}
      {activeSubmenu === null ? (
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto flex flex-col justify-between px-2 sm:px-3 py-1.5 sm:py-2">
          <div className="max-w-[1440px] w-full mx-auto flex-1 flex flex-col gap-1.5">
            {/* Compact Full-Width Masthead with Always-Visible Version, 12 UI Styles, Light/Dark & PWA Install */}
            <header
              className={`shrink-0 px-2.5 sm:px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 transition-colors ${headerChromeClass}`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <svg viewBox="0 0 48 48" className="w-7 h-7 shrink-0" aria-hidden="true">
                  <circle cx="24" cy="24" r="15" fill="#0b1528" stroke="#38bdf8" strokeWidth="1.6" />
                  <ellipse
                    cx="24"
                    cy="24"
                    rx="21"
                    ry="6.5"
                    transform="rotate(-24 24 24)"
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="1.3"
                    strokeDasharray="3 3"
                  />
                  <path
                    d="M12 22 Q22 15, 35 21"
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="min-w-0 flex items-baseline gap-2 flex-wrap">
                  <h1
                    className={`font-display text-base sm:text-lg font-bold tracking-tight whitespace-nowrap leading-none ${
                      isLight ? 'text-slate-950' : 'text-white'
                    }`}
                  >
                    Metabolism
                  </h1>
                  <span
                    className={`text-[11px] truncate hidden sm:inline ${
                      isLight ? 'text-slate-600' : 'text-slate-300'
                    }`}
                  >
                    行星与细胞多尺度耗散体素沙盒 · {activeStyleSpec.label} · {isLight ? '白天' : '黑夜'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0 text-xs">
                {/* 12 Selectable UI Design Styles Switcher */}
                <div
                  className={`flex flex-wrap items-center gap-0.5 p-0.5 ${
                    isEditorialLight
                      ? 'rounded-none border border-stone-900 bg-stone-100'
                      : isLight
                        ? 'rounded-xs border border-slate-300 bg-slate-100'
                        : 'rounded-xs border border-slate-700/80 bg-[#070d1b]'
                  }`}
                  role="group"
                  aria-label="开始界面风格切换"
                >
                  {TITLE_UI_STYLE_SPECS.map((spec) => {
                    const isActive = densityMode === spec.id;
                    return (
                      <button
                        key={spec.id}
                        type="button"
                        data-testid={`title-mode-${spec.id}-btn`}
                        title={spec.desc}
                        onClick={() => setDensityMode(spec.id)}
                        className={`h-6 px-1.5 sm:px-2 rounded-xs text-[11px] font-medium cursor-pointer whitespace-nowrap flex items-center gap-1 transition-colors ${
                          isActive
                            ? isLight
                              ? 'bg-slate-900 text-white border border-slate-950'
                              : 'bg-slate-800/95 border border-slate-400/75 text-white'
                            : isLight
                              ? 'border border-transparent text-slate-700 hover:bg-slate-200 hover:text-slate-950'
                              : 'border border-transparent text-slate-400 hover:text-white'
                        }`}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: spec.accentHex }}
                        />
                        <span>{spec.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Unified Light / Dark Appearance Toggle */}
                <button
                  type="button"
                  data-testid="title-appearance-toggle-btn"
                  onClick={toggleAppearanceMode}
                  title={isLight ? '切换到黑夜模式' : '切换到白天模式'}
                  className={`h-7 px-2 rounded-xs border text-[11px] font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                    isLight
                      ? 'border-amber-600/70 bg-amber-100 hover:bg-amber-200 text-amber-950'
                      : 'border-indigo-400/50 bg-[#101830] hover:border-amber-300/70 text-amber-200'
                  }`}
                >
                  {isLight ? (
                    <Sun className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                  ) : (
                    <Moon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  )}
                  {!iconOnlyMode && <span>{isLight ? '白天' : '黑夜'}</span>}
                </button>

                <AppUpdateControl
                  compact
                  alwaysShowVersionLabel
                  launchUrl={launchUrl}
                />
                <PWAInstallButton
                  compact
                  alwaysVisible
                  launchUrl={launchUrl}
                />
                {onUpdateConfig && (
                  <button
                    type="button"
                    data-testid="title-mute-btn"
                    onClick={() => onUpdateConfig({ muted: !activeMuted })}
                    title={activeMuted ? '开启系统音频' : '静音'}
                    className={`h-7 px-2 rounded-xs border text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                      activeMuted
                        ? isLight
                          ? 'border-rose-700 bg-rose-100 text-rose-900'
                          : 'border-rose-500/60 bg-rose-950/60 text-rose-200'
                        : isLight
                          ? 'border-slate-300 bg-slate-50 hover:bg-slate-200 text-slate-900'
                          : 'border-slate-700 bg-[#0d1425] hover:border-slate-500 text-slate-200'
                    }`}
                  >
                    {activeMuted ? (
                      <VolumeX className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-rose-700' : 'text-rose-300'}`} />
                    ) : (
                      <Volume2 className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-blue-700' : 'text-sky-300'}`} />
                    )}
                    {!iconOnlyMode && <span>{activeMuted ? '已静音' : '音效'}</span>}
                  </button>
                )}
                {onToggleZenViewport && (
                  <button
                    type="button"
                    data-testid="title-zen-btn"
                    onClick={onToggleZenViewport}
                    title="进入世界后启用净空无遮挡视口"
                    className={`h-7 px-2 rounded-xs border text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                      zenViewport
                        ? isLight
                          ? 'border-violet-800 bg-violet-100 text-violet-950'
                          : 'border-violet-400/80 bg-violet-950/70 text-violet-100'
                        : isLight
                          ? 'border-slate-300 bg-slate-50 hover:bg-slate-200 text-slate-900'
                          : 'border-slate-700 bg-[#0d1425] hover:border-violet-400/60 text-slate-200'
                    }`}
                  >
                    <Layers className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-violet-700' : 'text-violet-300'}`} />
                    {!iconOnlyMode && <span>{zenViewport ? '净空已开' : '净空'}</span>}
                  </button>
                )}
                {onToggleIconOnlyMode && (
                  <button
                    type="button"
                    data-testid="title-icon-only-btn"
                    onClick={onToggleIconOnlyMode}
                    title={iconOnlyMode ? '切换图标与文字显示' : '切换精简无字模式'}
                    className={`h-7 px-2 rounded-xs border text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                      isLight
                        ? 'border-slate-300 bg-slate-50 hover:bg-slate-200 text-slate-900'
                        : 'border-slate-700 bg-[#0d1425] hover:border-slate-500 text-slate-200'
                    }`}
                  >
                    {iconOnlyMode ? (
                      <Eye className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-teal-700' : 'text-cyan-400'}`} />
                    ) : (
                      <EyeOff className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-slate-600' : 'text-slate-400'}`} />
                    )}
                    {!iconOnlyMode && <span>{iconOnlyMode ? '精简图标' : '标准标签'}</span>}
                  </button>
                )}
                {onOpenShare && (
                  <button
                    type="button"
                    data-testid="title-share-btn"
                    onClick={onOpenShare}
                    className={`h-7 px-2 rounded-xs border text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                      isLight
                        ? 'border-blue-800 bg-blue-700 hover:bg-blue-800 text-white'
                        : 'border-sky-500/50 bg-sky-950/50 hover:border-sky-300 text-sky-100'
                    }`}
                  >
                    <Share2 className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-white' : 'text-sky-300'}`} />
                    {!iconOnlyMode && <span>分享</span>}
                  </button>
                )}
                <button
                  type="button"
                  data-testid="title-architecture-btn"
                  onClick={() => setArchitectureModalOpen(true)}
                  title="打开 Metabolism 自举式引擎架构可视化台（计算机底层 / 精密机械 / 瓶颈热力图）"
                  className={`h-7 px-2 rounded-xs border text-[11px] font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                    isLight
                      ? 'border-slate-900 bg-slate-900 hover:bg-slate-800 text-white'
                      : 'border-cyan-400/60 bg-cyan-950/55 hover:border-cyan-300 text-cyan-100'
                  }`}
                >
                  <Cpu className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-cyan-300' : 'text-cyan-300'}`} />
                  {!iconOnlyMode && <span>架构蓝图</span>}
                </button>
              </div>
            </header>

            {densityMode === 'minimal' ? (
              /* MINIMALIST MODE: Clean 5-Tile Color-Blocked Launcher */
              <div className="flex-1 min-h-0 flex items-center justify-center py-1">
                <div
                  data-testid="main-tile-mosaic"
                  className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-2.5 sm:gap-3 items-stretch"
                >
                  {/* 01 · SKY BLUE BLOCK: 星球存档 · 开始游戏 */}
                  <article
                    onClick={() => setActiveSubmenu('worlds')}
                    className={`lg:col-span-6 group relative rounded-sm border p-5 sm:p-6 flex flex-col justify-between gap-4 cursor-pointer transition-colors ${tileStyle('worlds').surface}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <span className={`font-mono-tabular text-xs font-bold block ${tileStyle('worlds').index}`}>
                          {tileWorldSpec.indexNum}
                        </span>
                        <div className={`text-xs ${isLight ? 'text-sky-800' : 'text-sky-200/80'}`}>
                          存档 {saves.length} 份 · 星系预设 {planetTiles.length} 颗
                        </div>
                      </div>
                      <div className="relative shrink-0 flex items-center justify-center w-24 h-24">
                        <svg
                          viewBox="0 0 112 112"
                          className={`absolute inset-0 w-full h-full transition-transform duration-300 group-hover:rotate-12 motion-reduce:transition-none ${
                            isLight ? 'text-sky-700/40' : 'text-sky-300/35'
                          }`}
                          aria-hidden="true"
                        >
                          <circle
                            cx="56"
                            cy="56"
                            r="50"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1"
                            strokeDasharray="4 5"
                          />
                          <circle
                            cx="56"
                            cy="56"
                            r="41"
                            fill="none"
                            stroke="rgba(245, 158, 11, 0.4)"
                            strokeWidth="1"
                          />
                          <line x1="56" y1="2" x2="56" y2="12" stroke="#0284c7" strokeWidth="1.2" />
                          <line x1="56" y1="100" x2="56" y2="110" stroke="#0284c7" strokeWidth="1.2" />
                          <line x1="2" y1="56" x2="12" y2="56" stroke="#0284c7" strokeWidth="1.2" />
                          <line x1="100" y1="56" x2="110" y2="56" stroke="#0284c7" strokeWidth="1.2" />
                        </svg>
                        <PlanetPreviewDisc config={planetConfigForLaunch} size={66} />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <h2 className={`font-display text-2xl sm:text-3xl font-bold tracking-tight ${tileStyle('worlds').title}`}>
                        {tileWorldSpec.title}
                      </h2>
                      <p className={`text-xs sm:text-sm leading-relaxed max-w-md ${isLight ? 'text-sky-900/90' : 'text-sky-100/80'}`}>
                        {latestSave
                          ? `最近存档「${latestSave.name}」(#${latestSave.seed}) · 进入二级菜单挑选星球、编辑种子或读取进度`
                          : tileWorldSpec.subtitle}
                      </p>
                    </div>

                    <div
                      className={`pt-3 border-t flex flex-wrap items-center justify-between gap-2 ${
                        isLight ? 'border-sky-300' : 'border-sky-400/25'
                      }`}
                    >
                      <button
                        type="button"
                        data-testid="main-tile-worlds"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveSubmenu('worlds');
                        }}
                        className={`inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap cursor-pointer rounded-xs ${
                          isLight ? 'text-sky-800 group-hover:text-sky-950' : 'text-sky-200 group-hover:text-white'
                        }`}
                      >
                        <span>打开星球与存档菜单</span>
                        <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1" />
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isGenerating}
                          onClick={(e) => {
                            e.stopPropagation();
                            onGenerateAndEnter(planetConfigForLaunch);
                          }}
                          className={`h-8 px-3 rounded-xs disabled:opacity-50 text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                            isLight
                              ? 'bg-sky-600 hover:bg-sky-700 text-white'
                              : 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                          }`}
                        >
                          <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                          <span>立即进入</span>
                        </button>
                        {latestSave && (
                          <button
                            type="button"
                            data-testid="main-quick-continue-btn"
                            disabled={isGenerating}
                            onClick={(e) => {
                              e.stopPropagation();
                              onLoadSaveSlot(latestSave.id);
                            }}
                            className={`h-8 px-3 rounded-xs text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                              isLight
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                : 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                            }`}
                          >
                            <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                            <span>续玩最近存档</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>

                  {/* Right 2x2 Essential Distinct Color-Blocked Minimal Tiles */}
                  <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                    {/* 02 · INDIGO BLOCK: 系统设置 */}
                    <button
                      type="button"
                      data-testid="main-tile-settings"
                      onClick={() => setActiveSubmenu('settings')}
                      className={`group rounded-sm border p-4 sm:p-5 flex flex-col justify-between gap-4 text-left cursor-pointer transition-colors ${tileStyle('settings').surface}`}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span className={`font-mono-tabular text-xs font-bold ${tileStyle('settings').index}`}>
                          {tileSettingsSpec.indexNum}
                        </span>
                        <SlidersHorizontal className={`w-4 h-4 shrink-0 ${isLight ? 'text-indigo-700' : 'text-indigo-300'}`} />
                      </div>
                      <div className="space-y-1">
                        <h2 className={`font-display text-lg font-bold ${tileStyle('settings').title}`}>
                          {tileSettingsSpec.title}
                        </h2>
                        <p className={`text-xs leading-relaxed ${isLight ? 'text-indigo-900/80' : 'text-indigo-200/80'}`}>
                          {gravityScale}g · {getUiLayoutLabel(uiLayoutMode)} ·{' '}
                          {qualityLabelMap[qualityTier]}
                        </p>
                      </div>
                      <div
                        className={`flex items-center justify-between text-xs pt-2.5 border-t w-full ${
                          isLight
                            ? 'text-indigo-900 border-indigo-300'
                            : 'text-indigo-100/90 group-hover:text-white border-indigo-400/25'
                        }`}
                      >
                        <span>打开设置面板</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </button>

                    {/* 03 · FUCHSIA BLOCK: 浏览器专项适配 */}
                    <button
                      type="button"
                      data-testid="main-tile-browser"
                      onClick={() => setActiveSubmenu('browser')}
                      className={`group rounded-sm border p-4 sm:p-5 flex flex-col justify-between gap-4 text-left cursor-pointer transition-colors ${tileStyle('browser').surface}`}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span className={`font-mono-tabular text-xs font-bold ${tileStyle('browser').index}`}>
                          {tileBrowserSpec.indexNum}
                        </span>
                        <ShieldCheck className={`w-4 h-4 shrink-0 ${isLight ? 'text-fuchsia-700' : 'text-fuchsia-300'}`} />
                      </div>
                      <div className="space-y-1">
                        <h2 className={`font-display text-lg font-bold ${tileStyle('browser').title}`}>
                          {tileBrowserSpec.title}
                        </h2>
                        <p className={`text-xs leading-relaxed font-mono-tabular ${isLight ? 'text-fuchsia-900/80' : 'text-fuchsia-200/80'}`}>
                          {containerShort} · {enabledAdaptCount}/7 项防干扰生效
                        </p>
                      </div>
                      <div
                        className={`flex items-center justify-between text-xs pt-2.5 border-t w-full ${
                          isLight
                            ? 'text-fuchsia-900 border-fuchsia-300'
                            : 'text-fuchsia-100/90 group-hover:text-white border-fuchsia-400/25'
                        }`}
                      >
                        <span>浏览器专项配置</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </button>

                    {/* 04 · ORANGE BLOCK: 系统帮助 */}
                    <button
                      type="button"
                      data-testid="main-tile-help"
                      onClick={() => setActiveSubmenu('help')}
                      className={`group rounded-sm border p-4 sm:p-5 flex flex-col justify-between gap-4 text-left cursor-pointer transition-colors ${tileStyle('help').surface}`}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span className={`font-mono-tabular text-xs font-bold ${tileStyle('help').index}`}>
                          {tileHelpSpec.indexNum}
                        </span>
                        <HelpCircle className={`w-4 h-4 shrink-0 ${isLight ? 'text-orange-700' : 'text-orange-300'}`} />
                      </div>
                      <div className="space-y-1">
                        <h2 className={`font-display text-lg font-bold ${tileStyle('help').title}`}>
                          {tileHelpSpec.title}
                        </h2>
                        <p className={`text-xs leading-relaxed ${isLight ? 'text-orange-900/80' : 'text-orange-200/80'}`}>
                          相机视角 · 径向流畅拖拽 · 工具快捷键
                        </p>
                      </div>
                      <div
                        className={`flex items-center justify-between text-xs pt-2.5 border-t w-full ${
                          isLight
                            ? 'text-orange-900 border-orange-300'
                            : 'text-orange-100/90 group-hover:text-white border-orange-400/25'
                        }`}
                      >
                        <span>查看操作手册</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </button>

                    {/* 05 · TEAL JADE BLOCK: 全屏显示 */}
                    <button
                      type="button"
                      data-testid="title-fullscreen-btn"
                      onClick={() => onToggleFullscreen?.()}
                      className={`group rounded-sm border p-4 sm:p-5 flex flex-col justify-between gap-4 text-left cursor-pointer transition-colors ${
                        fullscreenMode !== 'off'
                          ? isLight
                            ? 'border-emerald-600 bg-gradient-to-br from-emerald-100 via-emerald-50 to-white'
                            : 'border-emerald-300 bg-gradient-to-br from-[#0b3e2e] via-[#082c21] to-[#061d16]'
                          : tileStyle('fullscreen_pwa').surface
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span className={`font-mono-tabular text-xs font-bold ${tileStyle('fullscreen_pwa').index}`}>
                          {tileFullscreenSpec.indexNum}
                        </span>
                        {fullscreenMode !== 'off' ? (
                          <Minimize2 className={`w-4 h-4 shrink-0 ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`} />
                        ) : (
                          <Maximize2 className={`w-4 h-4 shrink-0 ${isLight ? 'text-teal-700' : 'text-teal-300'}`} />
                        )}
                      </div>
                      <div className="space-y-1">
                        <h2 className={`font-display text-lg font-bold ${tileStyle('fullscreen_pwa').title}`}>
                          {fullscreenMode !== 'off' ? '退出全屏模式' : tileFullscreenSpec.title}
                        </h2>
                        <p className={`text-xs leading-relaxed ${isLight ? 'text-teal-900/80' : 'text-teal-200/80'}`}>
                          {fullscreenMode === 'native'
                            ? '当前处于浏览器原生全屏'
                            : fullscreenMode === 'software'
                              ? '当前处于强制沉浸全屏视口'
                              : '支持原生及 Edge/iOS 强制视口接管'}
                        </p>
                      </div>
                      <div
                        className={`flex items-center justify-between text-xs pt-2.5 border-t w-full ${
                          isLight
                            ? 'text-teal-900 border-teal-300'
                            : 'text-teal-100/90 group-hover:text-white border-teal-400/25'
                        }`}
                      >
                        <span>{fullscreenMode !== 'off' ? '点击恢复窗口' : '点击立即全屏'}</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            ) : densityMode === 'dense' ? (
              /* DENSE WORKBENCH CONSOLE MODE: 10 Distinct Color-Blocked Interactive Tiles */
              <div
                data-testid="main-tile-mosaic"
                className="grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-1.5 sm:gap-2 items-stretch flex-1"
              >
              {/* TILE 01 · SKY BLUE BLOCK: 星球档案 · 种子与立即启程 */}
              <section
                className={`md:col-span-6 lg:col-span-5 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 transition-colors ${tileStyle('worlds').surface}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 font-mono-tabular text-[11px]">
                      <span className={`font-bold ${tileStyle('worlds').index}`}>
                        {START_THEME_MAP.worlds.indexNum}
                      </span>
                      <span className={isLight ? 'text-sky-800' : 'text-sky-200/80'}>
                        存档 {saves.length} · 预设 {planetTiles.length}
                      </span>
                    </div>
                    <h2 className={`font-display text-base sm:text-lg font-bold leading-tight ${tileStyle('worlds').title}`}>
                      {activePlanetTile?.title ?? tileWorldSpec.title}
                    </h2>
                    <p className={`text-[11px] truncate ${isLight ? 'text-sky-900/80' : 'text-sky-100/75'}`}>
                      {latestSave
                        ? `最近存档「${latestSave.name}」(#${latestSave.seed})`
                        : activePlanetTile?.notes || tileWorldSpec.subtitle}
                    </p>
                  </div>

                  <div className="shrink-0 relative flex items-center justify-center w-16 h-16">
                    <PlanetPreviewDisc config={planetConfigForLaunch} size={58} />
                  </div>
                </div>

                {/* Preset Strip + Inline Seed Input & Dice */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap gap-1">
                    {planetTiles.slice(0, 5).map((pt) => {
                      const isSel = pt.id === activePlanetTile?.id;
                      return (
                        <button
                          key={pt.id}
                          type="button"
                          onClick={() => setSelectedPlanetId(pt.id)}
                          className={`h-6 px-2 rounded-xs border text-[10.5px] font-medium cursor-pointer transition-colors truncate max-w-[116px] ${
                            isSel
                              ? isLight
                                ? 'border-sky-700 bg-sky-600 text-white'
                                : 'border-sky-300 bg-sky-500/35 text-white'
                              : isLight
                                ? 'border-sky-300 bg-white/90 text-sky-900 hover:border-sky-600'
                                : 'border-sky-500/30 bg-[#071529]/80 text-sky-200/80 hover:border-sky-400/70 hover:text-white'
                          }`}
                        >
                          {pt.title}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      aria-label="主世界种子"
                      value={seedText}
                      onChange={(e) => {
                        const v = e.target.value;
                        setSeedText(v);
                        updateActivePlanetConfig({ seed: hashSeedString(v || '1') });
                      }}
                      className={`flex-1 min-w-0 h-7 rounded-xs border px-2 text-xs font-mono-tabular focus:outline-none ${
                        isLight
                          ? 'border-sky-400 bg-white text-slate-950 focus:border-sky-700'
                          : 'border-sky-400/40 bg-[#051020] text-sky-100 focus:border-sky-300'
                      }`}
                      placeholder="输入主种子或地名..."
                    />
                    <button
                      type="button"
                      onClick={handleRandomSeed}
                      title="随机生成新种子"
                      className={`h-7 px-2 rounded-xs border text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                        isLight
                          ? 'border-sky-400 bg-white hover:bg-sky-100 text-sky-900'
                          : 'border-sky-400/50 bg-sky-900/50 hover:bg-sky-800/70 text-sky-100'
                      }`}
                    >
                      <Shuffle className={`w-3.5 h-3.5 ${isLight ? 'text-sky-700' : 'text-sky-300'}`} />
                      <span>随机</span>
                    </button>
                  </div>
                </div>

                <div
                  className={`pt-1.5 border-t flex flex-wrap items-center gap-1.5 ${
                    isLight ? 'border-sky-300' : 'border-sky-400/25'
                  }`}
                >
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => onGenerateAndEnter(planetConfigForLaunch)}
                    className={`flex-1 min-w-[120px] h-8 px-2.5 rounded-xs disabled:opacity-50 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                      isLight
                        ? 'bg-sky-600 hover:bg-sky-700 text-white'
                        : 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                    <span>生成进入 #{planetConfigForLaunch.seed}</span>
                  </button>

                  {latestSave && (
                    <button
                      type="button"
                      data-testid="main-quick-continue-btn"
                      disabled={isGenerating}
                      onClick={() => onLoadSaveSlot(latestSave.id)}
                      className={`h-8 px-2.5 rounded-xs text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                        isLight
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                      <span>续玩存档</span>
                    </button>
                  )}

                  <button
                    type="button"
                    data-testid="main-tile-worlds"
                    onClick={() => setActiveSubmenu('worlds')}
                    className={`h-8 px-2.5 rounded-xs border text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                      isLight
                        ? 'border-sky-600 bg-white hover:bg-sky-100 text-sky-900'
                        : 'border-sky-300/60 bg-sky-950/70 hover:bg-sky-900/80 text-sky-100'
                    }`}
                  >
                    <span>全部星球</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                </div>
              </section>

              {/* TILE 02 · CYAN BLOCK: 物理尺度 · 行星引力 · 星球半径 */}
              <section
                className={`md:col-span-3 lg:col-span-4 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 transition-colors ${tileStyle('scale_gravity').surface}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`font-mono-tabular text-[11px] font-bold ${tileStyle('scale_gravity').index}`}>
                      {START_THEME_MAP.scale_gravity.indexNum}
                    </span>
                    <h2 className={`font-display text-sm font-bold truncate ${tileStyle('scale_gravity').title}`}>
                      {START_THEME_MAP.scale_gravity.label}
                    </h2>
                  </div>
                  <Compass className={`w-4 h-4 shrink-0 ${isLight ? 'text-cyan-700' : 'text-cyan-300'}`} />
                </div>

                <div className="space-y-1.5 text-[11px]">
                  <div className={`flex items-center justify-between ${isLight ? 'text-cyan-900/80' : 'text-cyan-200/80'}`}>
                    <span>重力倍率 (0~10g)</span>
                    <span className={`font-mono-tabular font-semibold ${isLight ? 'text-cyan-950' : 'text-cyan-100'}`}>
                      {gravityScale}g · {fmtScaleLabel(playerScale)}
                    </span>
                  </div>
                  {onChangeGravityScale && (
                    <NumericCadInput
                      value={gravityScale}
                      minValid={0}
                      maxValid={10}
                      unit="g"
                      sliderMin={0}
                      sliderMax={10}
                      sliderStep={0.05}
                      presets={GRAVITY_QUICK_PRESETS}
                      ariaLabel="重力倍率"
                      accentColor="#22d3ee"
                      theme={isLight ? 'light' : 'dark'}
                      onChangeValue={(v) => onChangeGravityScale(v)}
                    />
                  )}

                  <div className={`flex items-center justify-between pt-0.5 ${isLight ? 'text-cyan-900/80' : 'text-cyan-200/80'}`}>
                    <span>角色尺度 (10⁻⁷~10⁶)</span>
                    <span className={`font-mono-tabular ${isLight ? 'text-cyan-950' : 'text-cyan-100'}`}>R₀={planetConfigForLaunch.radius}m</span>
                  </div>
                  {onChangePlayerScale && (
                    <NumericCadInput
                      value={playerScale}
                      minValid={1e-7}
                      maxValid={1e6}
                      unit="×"
                      sliderScale="log"
                      sliderMin={1e-7}
                      sliderMax={1e6}
                      presets={SCALE_QUICK_PRESETS}
                      ariaLabel="角色大小"
                      accentColor="#38bdf8"
                      theme={isLight ? 'light' : 'dark'}
                      onChangeValue={(v) => onChangePlayerScale(v)}
                    />
                  )}

                  <div>
                    <div className={`text-[10px] mb-0.5 ${isLight ? 'text-cyan-900/80' : 'text-cyan-200/80'}`}>
                      星球半径 R₀ (0.5~100km)
                    </div>
                    <NumericCadInput
                      value={planetConfigForLaunch.radius}
                      minValid={PLANET_SEED_PARAM_LIMITS.radius.min}
                      maxValid={PLANET_SEED_PARAM_LIMITS.radius.max}
                      unit="m"
                      sliderScale="log"
                      sliderMin={PLANET_SEED_PARAM_LIMITS.radius.min}
                      sliderMax={PLANET_SEED_PARAM_LIMITS.radius.max}
                      presets={RADIUS_QUICK_PRESETS.map((r) => ({ label: `${r}m`, value: r }))}
                      ariaLabel="星球半径"
                      accentColor="#0ea5e9"
                      theme={isLight ? 'light' : 'dark'}
                      onChangeValue={(v) => updateActivePlanetConfig({ radius: v })}
                    />
                  </div>
                </div>
              </section>

              {/* TILE 03 · AMBER OCHRE BLOCK: 水圈环境 · 体素分辨率 · 地貌 */}
              <section
                className={`md:col-span-3 lg:col-span-3 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 transition-colors ${tileStyle('hydro_voxel').surface}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`font-mono-tabular text-[11px] font-bold ${tileStyle('hydro_voxel').index}`}>
                      {START_THEME_MAP.hydro_voxel.indexNum}
                    </span>
                    <h2 className={`font-display text-sm font-bold truncate ${tileStyle('hydro_voxel').title}`}>
                      {START_THEME_MAP.hydro_voxel.label}
                    </h2>
                  </div>
                  <Droplets className={`w-4 h-4 shrink-0 ${isLight ? 'text-amber-700' : 'text-amber-300'}`} />
                </div>

                <div className="space-y-1.5 text-[11px]">
                  <div>
                    <div className={`flex items-center justify-between mb-0.5 ${isLight ? 'text-amber-900/85' : 'text-amber-200/85'}`}>
                      <span>水体倍率 (0~5.0×)</span>
                      <span className={`font-mono-tabular font-semibold ${isLight ? 'text-amber-950' : 'text-amber-100'}`}>
                        {Math.round(planetConfigForLaunch.waterFill * 100)}%
                      </span>
                    </div>
                    <NumericCadInput
                      value={planetConfigForLaunch.waterFill}
                      minValid={PLANET_SEED_PARAM_LIMITS.waterFill.min}
                      maxValid={PLANET_SEED_PARAM_LIMITS.waterFill.max}
                      unit="×"
                      sliderMin={PLANET_SEED_PARAM_LIMITS.waterFill.min}
                      sliderMax={PLANET_SEED_PARAM_LIMITS.waterFill.max}
                      sliderStep={0.05}
                      presets={WATER_QUICK_PRESETS.map((wf) => ({ label: `${Math.round(wf * 100)}%`, value: wf }))}
                      ariaLabel="水体倍率"
                      accentColor="#f59e0b"
                      theme={isLight ? 'light' : 'dark'}
                      onChangeValue={(v) => updateActivePlanetConfig({ waterFill: v })}
                    />
                  </div>

                  <div>
                    <div className={`flex items-center justify-between mb-0.5 ${isLight ? 'text-amber-900/85' : 'text-amber-200/85'}`}>
                      <span>体素精度 (6~5亿)</span>
                      <span className={`font-mono-tabular ${isLight ? 'text-amber-950' : 'text-amber-100'}`}>
                        {fmtVoxelCount(planetConfigForLaunch.voxelRadius)}块
                      </span>
                    </div>
                    <NumericCadInput
                      value={planetConfigForLaunch.voxelRadius}
                      integer
                      minValid={PLANET_SEED_PARAM_LIMITS.voxelRadius.min}
                      maxValid={PLANET_SEED_PARAM_LIMITS.voxelRadius.max}
                      unit="块"
                      sliderScale="log"
                      sliderMin={PLANET_SEED_PARAM_LIMITS.voxelRadius.min}
                      sliderMax={PLANET_SEED_PARAM_LIMITS.voxelRadius.max}
                      presets={VOXEL_QUICK_PRESETS.map((vr) => ({ label: fmtVoxelCount(vr), value: vr }))}
                      ariaLabel="体素精度"
                      accentColor="#fbbf24"
                      theme={isLight ? 'light' : 'dark'}
                      onChangeValue={(v) => updateActivePlanetConfig({ voxelRadius: v })}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-1 pt-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateActivePlanetConfig({ hasArch: !planetConfigForLaunch.hasArch })
                      }
                      className={`h-6 rounded-xs border text-[10.5px] cursor-pointer transition-colors ${
                        planetConfigForLaunch.hasArch
                          ? isLight
                            ? 'border-amber-700 bg-amber-600 text-white'
                            : 'border-amber-300 bg-amber-500/35 text-white'
                          : isLight
                            ? 'border-amber-300 bg-white/90 text-amber-900'
                            : 'border-amber-500/30 bg-[#181106]/90 text-amber-200/80'
                      }`}
                    >
                      天然岩拱 {planetConfigForLaunch.hasArch ? '开' : '关'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateActivePlanetConfig({
                          craterCount:
                            planetConfigForLaunch.craterCount === 0
                              ? 12
                              : planetConfigForLaunch.craterCount <= 20
                                ? 48
                                : 0,
                        })
                      }
                      className={`h-6 rounded-xs border text-[10.5px] font-mono-tabular cursor-pointer ${
                        isLight
                          ? 'border-amber-300 bg-white/90 hover:border-amber-600 text-amber-950'
                          : 'border-amber-500/40 bg-[#181106]/90 hover:border-amber-300 text-amber-100'
                      }`}
                    >
                      陨坑 {planetConfigForLaunch.craterCount} 座
                    </button>
                  </div>
                </div>
              </section>

              {/* TILE 04 · VIOLET BLOCK: 界面布局 · 机动 · 镜头模式 */}
              <section
                className={`md:col-span-3 lg:col-span-4 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 transition-colors ${tileStyle('layout_camera').surface}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`font-mono-tabular text-[11px] font-bold ${tileStyle('layout_camera').index}`}>
                      {START_THEME_MAP.layout_camera.indexNum}
                    </span>
                    <h2 className={`font-display text-sm font-bold truncate ${tileStyle('layout_camera').title}`}>
                      {START_THEME_MAP.layout_camera.label}
                    </h2>
                  </div>
                  <LayoutGrid className={`w-4 h-4 shrink-0 ${isLight ? 'text-violet-700' : 'text-violet-300'}`} />
                </div>

                <div className="space-y-1.5 text-[11px]">
                  <div className="grid grid-cols-3 gap-1">
                    {UI_LAYOUT_MODE_META.map((lm) => (
                      <button
                        key={lm.id}
                        type="button"
                        onClick={() => onChangeUiLayoutMode?.(lm.id)}
                        className={`h-6 rounded-xs border text-[10.5px] font-medium cursor-pointer transition-colors ${
                          uiLayoutMode === lm.id
                            ? isLight
                              ? 'border-violet-700 bg-violet-600 text-white'
                              : 'border-violet-300 bg-violet-500/40 text-white'
                            : isLight
                              ? 'border-violet-300 bg-white/90 text-violet-950 hover:border-violet-600'
                              : 'border-violet-500/30 bg-[#120b23]/90 text-violet-200/80 hover:border-violet-300/70'
                        }`}
                      >
                        {lm.shortLabel}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-1">
                    {LOCOMOTION_MODES.map((loc) => (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => onChangeLocomotionMode?.(loc.id)}
                        className={`h-6 rounded-xs border text-[10.5px] cursor-pointer transition-colors ${
                          locomotionMode === loc.id
                            ? isLight
                              ? 'border-violet-700 bg-violet-600 text-white'
                              : 'border-violet-300 bg-violet-500/40 text-white'
                            : isLight
                              ? 'border-violet-300 bg-white/90 text-violet-950 hover:border-violet-600'
                              : 'border-violet-500/30 bg-[#120b23]/90 text-violet-200/80 hover:border-violet-300/70'
                        }`}
                      >
                        {loc.shortLabel}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-1">
                    {CAMERA_MODE_QUICK_OPTIONS.map((cam) => (
                      <button
                        key={cam.id}
                        type="button"
                        onClick={() => onUpdateConfig?.({ cameraMode: cam.id })}
                        className={`h-6 rounded-xs border text-[10.5px] cursor-pointer transition-colors ${
                          activeCameraMode === cam.id
                            ? isLight
                              ? 'border-violet-700 bg-violet-600 text-white font-semibold'
                              : 'border-violet-300 bg-violet-500/40 text-white font-semibold'
                            : isLight
                              ? 'border-violet-300 bg-white/90 text-violet-950 hover:border-violet-600'
                              : 'border-violet-500/30 bg-[#120b23]/90 text-violet-200/80 hover:border-violet-300/70'
                        }`}
                      >
                        {cam.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateConfig?.({ orbitCameraUnlocked: !activeOrbitUnlocked })
                      }
                      className={`h-6 rounded-xs border text-[10.5px] cursor-pointer transition-colors ${
                        activeOrbitUnlocked
                          ? isLight
                            ? 'border-amber-700 bg-amber-600 text-white'
                            : 'border-amber-300/80 bg-amber-500/30 text-amber-100'
                          : isLight
                            ? 'border-violet-300 bg-white/90 text-violet-950 hover:border-violet-600'
                            : 'border-violet-500/30 bg-[#120b23]/90 text-violet-200/80 hover:border-violet-300/70'
                      }`}
                    >
                      {activeOrbitUnlocked ? '极点已解锁' : '地平锁定'}
                    </button>
                  </div>
                </div>
              </section>

              {/* TILE 05 · EMERALD FOREST BLOCK: 渲染管线 · 表面算法 · 画质 */}
              <section
                className={`md:col-span-3 lg:col-span-4 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 transition-colors ${tileStyle('quality_render').surface}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`font-mono-tabular text-[11px] font-bold ${tileStyle('quality_render').index}`}>
                      {START_THEME_MAP.quality_render.indexNum}
                    </span>
                    <h2 className={`font-display text-sm font-bold truncate ${tileStyle('quality_render').title}`}>
                      {START_THEME_MAP.quality_render.label}
                    </h2>
                  </div>
                  <span className={`font-mono-tabular text-[10.5px] flex items-center gap-1 shrink-0 ${isLight ? 'text-emerald-800' : 'text-emerald-200'}`}>
                    <Cpu className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`} />
                    <span>{gpuBackendName}</span>
                  </span>
                </div>

                <div className="space-y-1.5 text-[11px]">
                  <div className="grid grid-cols-5 gap-1">
                    {QUALITY_QUICK_OPTIONS.map((q) => (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => onChangeQualityTier?.(q.id)}
                        className={`h-6 rounded-xs border text-[10px] cursor-pointer transition-colors whitespace-nowrap ${
                          qualityTier === q.id
                            ? isLight
                              ? 'border-emerald-700 bg-emerald-600 text-white font-semibold'
                              : 'border-emerald-300 bg-emerald-500/40 text-white font-semibold'
                            : isLight
                              ? 'border-emerald-300 bg-white/90 text-emerald-950 hover:border-emerald-600'
                              : 'border-emerald-500/30 bg-[#061812]/90 text-emerald-200/80 hover:border-emerald-300/70'
                        }`}
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => onUpdateConfig?.({ terrainRenderMode: 'smooth' })}
                      className={`h-6 rounded-xs border text-[10.5px] cursor-pointer transition-colors ${
                        activeTerrainMode === 'smooth'
                          ? isLight
                            ? 'border-emerald-700 bg-emerald-600 text-white font-semibold'
                            : 'border-emerald-300 bg-emerald-500/40 text-white font-semibold'
                          : isLight
                            ? 'border-emerald-300 bg-white/90 text-emerald-950'
                            : 'border-emerald-500/30 bg-[#061812]/90 text-emerald-200/80'
                      }`}
                    >
                      光滑等值面网格
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateConfig?.({ terrainRenderMode: 'blocky' })}
                      className={`h-6 rounded-xs border text-[10.5px] cursor-pointer transition-colors ${
                        activeTerrainMode === 'blocky'
                          ? isLight
                            ? 'border-emerald-700 bg-emerald-600 text-white font-semibold'
                            : 'border-emerald-300 bg-emerald-500/40 text-white font-semibold'
                          : isLight
                            ? 'border-emerald-300 bg-white/90 text-emerald-950'
                            : 'border-emerald-500/30 bg-[#061812]/90 text-emerald-200/80'
                      }`}
                    >
                      体素方块渲染
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => onUpdateConfig?.({ wireframe: !activeWireframe })}
                      className={`h-6 rounded-xs border text-[10px] cursor-pointer transition-colors ${
                        activeWireframe
                          ? isLight
                            ? 'border-emerald-700 bg-emerald-600 text-white'
                            : 'border-emerald-300 bg-emerald-500/40 text-white'
                          : isLight
                            ? 'border-emerald-300 bg-white/90 text-emerald-950'
                            : 'border-emerald-500/30 bg-[#061812]/90 text-emerald-200/80'
                      }`}
                    >
                      线框拓扑 {activeWireframe ? '开' : '关'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateConfig?.({ showCoordGrid: !activeCoordGrid })}
                      className={`h-6 rounded-xs border text-[10.5px] cursor-pointer transition-colors ${
                        activeCoordGrid
                          ? isLight
                            ? 'border-emerald-700 bg-emerald-600 text-white'
                            : 'border-emerald-300 bg-emerald-500/40 text-white'
                          : isLight
                            ? 'border-emerald-300 bg-white/90 text-emerald-950'
                            : 'border-emerald-500/30 bg-[#061812]/90 text-emerald-200/80'
                      }`}
                    >
                      经纬网格 {activeCoordGrid ? '开' : '关'}
                    </button>
                  </div>
                </div>
              </section>

              {/* TILE 06 · ROSE CRIMSON BLOCK: TS3 编码 · 本地存档 · 陪娃直达 */}
              <section
                className={`md:col-span-3 lg:col-span-4 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 transition-colors ${tileStyle('codec_companion').surface}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`font-mono-tabular text-[11px] font-bold ${tileStyle('codec_companion').index}`}>
                      {START_THEME_MAP.codec_companion.indexNum}
                    </span>
                    <h2 className={`font-display text-sm font-bold truncate ${tileStyle('codec_companion').title}`}>
                      {START_THEME_MAP.codec_companion.label}
                    </h2>
                  </div>
                  <BookOpen className={`w-4 h-4 shrink-0 ${isLight ? 'text-rose-700' : 'text-rose-300'}`} />
                </div>

                <div className="space-y-1.5 text-[11px]">
                  <div className="flex gap-1">
                    <input
                      type="text"
                      aria-label="TS3 星球编码"
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value)}
                      className={`flex-1 min-w-0 h-6 rounded-xs border px-1.5 text-[10.5px] font-mono-tabular focus:outline-none ${
                        isLight
                          ? 'border-rose-300 bg-white text-rose-950 focus:border-rose-600'
                          : 'border-rose-400/40 bg-[#1a070f] text-rose-100 focus:border-rose-300'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={handleApplyCode}
                      className={`h-6 px-2 rounded-xs border text-[10.5px] cursor-pointer shrink-0 ${
                        isLight
                          ? 'border-rose-400 bg-white hover:bg-rose-100 text-rose-900'
                          : 'border-rose-400/50 bg-rose-900/50 hover:bg-rose-800/70 text-rose-100'
                      }`}
                    >
                      解析
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void copyTextReliable(codeInput).then((ok) => {
                          if (ok) {
                            setCopiedCode(true);
                            window.setTimeout(() => setCopiedCode(false), 1500);
                          }
                        });
                      }}
                      className={`h-6 px-2 rounded-xs border text-[10.5px] flex items-center gap-1 cursor-pointer shrink-0 ${
                        isLight
                          ? 'border-rose-300 bg-white hover:border-rose-600 text-rose-900'
                          : 'border-rose-400/40 bg-[#1a070f] hover:border-rose-300 text-rose-100'
                      }`}
                      title="复制当前星球 TS3 编码"
                    >
                      {copiedCode ? (
                        <Check className={`w-3 h-3 ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`} />
                      ) : (
                        <Copy className={`w-3 h-3 ${isLight ? 'text-rose-700' : 'text-rose-300'}`} />
                      )}
                      <span>{copiedCode ? '已复制' : '复制'}</span>
                    </button>
                  </div>
                  {codeNotice && (
                    <div className={`text-[10px] truncate ${isLight ? 'text-rose-800' : 'text-rose-200'}`}>{codeNotice}</div>
                  )}

                  <div className="flex flex-wrap gap-1">
                    {saves.length > 0 ? (
                      saves.slice(0, 2).map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          disabled={isGenerating}
                          onClick={() => onLoadSaveSlot(s.id)}
                          className={`flex-1 min-w-[100px] h-6 px-2 rounded-xs border text-[10.5px] truncate cursor-pointer text-left ${
                            isLight
                              ? 'border-rose-300 bg-white hover:border-rose-600 text-rose-900'
                              : 'border-rose-400/40 bg-[#1a070f]/90 hover:border-rose-300 text-rose-100'
                          }`}
                        >
                          载入：{s.name} #{s.seed}
                        </button>
                      ))
                    ) : (
                      <div className={`text-[10.5px] py-0.5 ${isLight ? 'text-rose-800/80' : 'text-rose-200/75'}`}>
                        暂无存档 · 可直接通过下方按钮开启亲子陪娃护眼舱
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => onGenerateAndEnter(planetConfigForLaunch, true)}
                    className={`w-full h-7 rounded-xs border font-semibold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      isLight
                        ? 'border-rose-700 bg-rose-600 hover:bg-rose-700 text-white'
                        : 'border-rose-300/70 bg-rose-500/35 hover:bg-rose-500/50 text-white'
                    }`}
                  >
                    <BookOpen className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-rose-100' : 'text-rose-200'}`} />
                    <span>亲子陪娃护眼模式进入</span>
                  </button>
                </div>
              </section>

              {/* TILE 07 · INDIGO BLOCK: 全局系统设置 */}
              <section
                onClick={() => setActiveSubmenu('settings')}
                className={`md:col-span-3 lg:col-span-3 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 cursor-pointer transition-colors ${tileStyle('settings').surface}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-mono-tabular text-[11px] font-bold ${tileStyle('settings').index}`}>
                    {START_THEME_MAP.settings.indexNum}
                  </span>
                  <SlidersHorizontal className={`w-4 h-4 shrink-0 ${isLight ? 'text-indigo-700' : 'text-indigo-300'}`} />
                </div>
                <div className="space-y-1">
                  <h2 className={`font-display text-sm font-bold ${tileStyle('settings').title}`}>
                    {tileSettingsSpec.title}
                  </h2>
                  <p className={`text-[11px] leading-snug ${isLight ? 'text-indigo-900/80' : 'text-indigo-200/80'}`}>
                    {gravityScale}g · {getUiLayoutLabel(uiLayoutMode)} · {qualityLabelMap[qualityTier]}
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="main-tile-settings"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveSubmenu('settings');
                  }}
                  className={`h-7 w-full px-2.5 rounded-xs border text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                    isLight
                      ? 'border-indigo-400 bg-white hover:bg-indigo-100 text-indigo-950'
                      : 'border-indigo-400/60 bg-indigo-950/60 hover:bg-indigo-900/75 text-indigo-100'
                  }`}
                >
                  <span>打开系统设置</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </section>

              {/* TILE 08 · FUCHSIA PLUM BLOCK: 浏览器专项防护 + 快速开关 */}
              <section
                onClick={() => setActiveSubmenu('browser')}
                className={`md:col-span-3 lg:col-span-3 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 cursor-pointer transition-colors ${tileStyle('browser').surface}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-mono-tabular text-[11px] font-bold ${tileStyle('browser').index}`}>
                    {START_THEME_MAP.browser.indexNum}
                  </span>
                  <ShieldCheck className={`w-4 h-4 shrink-0 ${isLight ? 'text-fuchsia-700' : 'text-fuchsia-300'}`} />
                </div>
                <div className="space-y-1.5">
                  <h2 className={`font-display text-sm font-bold ${tileStyle('browser').title}`}>
                    {tileBrowserSpec.title}
                  </h2>
                  <p className={`text-[11px] font-mono-tabular ${isLight ? 'text-fuchsia-900/80' : 'text-fuchsia-200/80'}`}>
                    {containerShort} · {enabledAdaptCount}/7 项启用
                  </p>
                  <div className="grid grid-cols-2 gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() =>
                        patchBrowserAdapt({ disableBrowserZoom: !adaptCfg.disableBrowserZoom })
                      }
                      className={`h-6 rounded-xs border text-[10px] cursor-pointer ${
                        adaptCfg.disableBrowserZoom
                          ? isLight
                            ? 'border-fuchsia-700 bg-fuchsia-600 text-white'
                            : 'border-fuchsia-300 bg-fuchsia-500/35 text-white'
                          : isLight
                            ? 'border-fuchsia-300 bg-white/90 text-fuchsia-900'
                            : 'border-fuchsia-500/30 bg-[#1a0823] text-fuchsia-200/80'
                      }`}
                    >
                      禁缩放 {adaptCfg.disableBrowserZoom ? '开' : '关'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        patchBrowserAdapt({
                          blockContextMenuOnSwipe: !adaptCfg.blockContextMenuOnSwipe,
                        })
                      }
                      className={`h-6 rounded-xs border text-[10px] cursor-pointer ${
                        adaptCfg.blockContextMenuOnSwipe
                          ? isLight
                            ? 'border-fuchsia-700 bg-fuchsia-600 text-white'
                            : 'border-fuchsia-300 bg-fuchsia-500/35 text-white'
                          : isLight
                            ? 'border-fuchsia-300 bg-white/90 text-fuchsia-900'
                            : 'border-fuchsia-500/30 bg-[#1a0823] text-fuchsia-200/80'
                      }`}
                    >
                      防误触 {adaptCfg.blockContextMenuOnSwipe ? '开' : '关'}
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="main-tile-browser"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveSubmenu('browser');
                  }}
                  className={`h-7 w-full px-2.5 rounded-xs border text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                    isLight
                      ? 'border-fuchsia-400 bg-white hover:bg-fuchsia-100 text-fuchsia-950'
                      : 'border-fuchsia-400/60 bg-fuchsia-950/60 hover:bg-fuchsia-900/75 text-fuchsia-100'
                  }`}
                >
                  <span>浏览器专项配置</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </section>

              {/* TILE 09 · ORANGE TERRACOTTA BLOCK: 系统帮助与快捷键速查 */}
              <section
                onClick={() => setActiveSubmenu('help')}
                className={`md:col-span-3 lg:col-span-3 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 cursor-pointer transition-colors ${tileStyle('help').surface}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-mono-tabular text-[11px] font-bold ${tileStyle('help').index}`}>
                    {START_THEME_MAP.help.indexNum}
                  </span>
                  <HelpCircle className={`w-4 h-4 shrink-0 ${isLight ? 'text-orange-700' : 'text-orange-300'}`} />
                </div>
                <div className="space-y-1.5">
                  <h2 className={`font-display text-sm font-bold ${tileStyle('help').title}`}>
                    {tileHelpSpec.title}
                  </h2>
                  <div className={`grid grid-cols-2 gap-1 text-[10px] font-mono-tabular ${isLight ? 'text-orange-950' : 'text-orange-100/90'}`}>
                    <span className={`rounded-xs border px-1.5 py-0.5 truncate ${isLight ? 'border-orange-300 bg-white/90' : 'border-orange-400/30 bg-[#1a0d05]/80'}`}>
                      Tab 换视角
                    </span>
                    <span className={`rounded-xs border px-1.5 py-0.5 truncate ${isLight ? 'border-orange-300 bg-white/90' : 'border-orange-400/30 bg-[#1a0d05]/80'}`}>
                      F4 换布局
                    </span>
                    <span className={`rounded-xs border px-1.5 py-0.5 truncate ${isLight ? 'border-orange-300 bg-white/90' : 'border-orange-400/30 bg-[#1a0d05]/80'}`}>
                      Esc 暂停台
                    </span>
                    <span className={`rounded-xs border px-1.5 py-0.5 truncate ${isLight ? 'border-orange-300 bg-white/90' : 'border-orange-400/30 bg-[#1a0d05]/80'}`}>
                      F11 全屏
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="main-tile-help"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveSubmenu('help');
                  }}
                  className={`h-7 w-full px-2.5 rounded-xs border text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                    isLight
                      ? 'border-orange-400 bg-white hover:bg-orange-100 text-orange-950'
                      : 'border-orange-400/60 bg-orange-950/60 hover:bg-orange-900/75 text-orange-100'
                  }`}
                >
                  <span>查看操作指南</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </section>

              {/* TILE 10 · TEAL JADE BLOCK: 全屏显示 · 常驻版本 v0.1.0 & PWA 安装 */}
              <section
                className={`md:col-span-6 lg:col-span-3 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 transition-colors ${tileStyle('fullscreen_pwa').surface}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-mono-tabular text-[11px] font-bold ${tileStyle('fullscreen_pwa').index}`}>
                    {START_THEME_MAP.fullscreen_pwa.indexNum}
                  </span>
                  <span className={`font-mono-tabular text-[11px] font-semibold ${isLight ? 'text-teal-800' : 'text-teal-200'}`}>
                    Metabolism v{CURRENT_VERSION_INFO.version}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h2 className={`font-display text-sm font-bold ${tileStyle('fullscreen_pwa').title}`}>
                    {fullscreenMode !== 'off' ? '全屏运行中 · PWA 与版本' : `${tileFullscreenSpec.title} · PWA 与版本`}
                  </h2>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <AppUpdateControl
                      compact
                      alwaysShowVersionLabel
                      launchUrl={launchUrl}
                    />
                    <PWAInstallButton
                      compact
                      alwaysVisible
                      launchUrl={launchUrl}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="title-fullscreen-btn"
                  onClick={() => onToggleFullscreen?.()}
                  className={`h-7 w-full px-2.5 rounded-xs border text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                    fullscreenMode !== 'off'
                      ? isLight
                        ? 'border-emerald-700 bg-emerald-600 text-white'
                        : 'border-emerald-300 bg-emerald-500/35 text-white'
                      : isLight
                        ? 'border-teal-500 bg-white hover:bg-teal-100 text-teal-950'
                        : 'border-teal-400/65 bg-teal-950/65 hover:bg-teal-900/80 text-teal-100'
                  }`}
                >
                  <span>{fullscreenMode !== 'off' ? '退出全屏显示' : '切换全屏视口'}</span>
                  {fullscreenMode !== 'off' ? (
                    <Minimize2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                  )}
                </button>
              </section>
            </div>
            ) : (
              <TitleUiStyleViews
                mode={densityMode}
                appearanceMode={appearanceMode}
                saves={saves}
                planetTiles={planetTiles}
                activePlanetTile={activePlanetTile}
                planetConfigForLaunch={planetConfigForLaunch}
                latestSave={latestSave}
                seedText={seedText}
                isGenerating={isGenerating}
                uiLayoutMode={uiLayoutMode}
                locomotionMode={locomotionMode}
                gravityScale={gravityScale}
                playerScale={playerScale}
                qualityTier={qualityTier}
                qualityLabel={qualityLabelMap[qualityTier]}
                activeCameraMode={activeCameraMode}
                gpuBackendName={gpuBackendName}
                containerShort={containerShort}
                enabledAdaptCount={enabledAdaptCount}
                fullscreenMode={fullscreenMode}
                onSelectPlanetTile={setSelectedPlanetId}
                onChangeSeedText={(v) => {
                  setSeedText(v);
                  updateActivePlanetConfig({ seed: hashSeedString(v || '1') });
                }}
                onRandomSeed={handleRandomSeed}
                onUpdatePlanetConfig={updateActivePlanetConfig}
                onGenerateAndEnter={onGenerateAndEnter}
                onLoadSaveSlot={onLoadSaveSlot}
                onOpenSubmenu={setActiveSubmenu}
                onChangeUiLayoutMode={onChangeUiLayoutMode}
                onChangeLocomotionMode={onChangeLocomotionMode}
                onChangeGravityScale={onChangeGravityScale}
                onChangePlayerScale={onChangePlayerScale}
                onChangeQualityTier={onChangeQualityTier}
                onUpdateConfig={onUpdateConfig}
                onToggleFullscreen={onToggleFullscreen}
              />
            )}

            {/* Compact Persistent Footer Bar (Always Displays Version & PWA Install) */}
            <footer
              className={`shrink-0 px-2.5 sm:px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs transition-colors ${headerChromeClass}`}
            >
              <div className="flex flex-wrap items-center gap-2 font-mono-tabular">
                <span className={`font-semibold ${isLight ? 'text-slate-950' : 'text-white'}`}>
                  Metabolism v{CURRENT_VERSION_INFO.version}
                </span>
                <span className={`hidden sm:inline ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                  · 静默零三维负载开始界面 · {activeStyleSpec.label} · {isLight ? '白天模式' : '黑夜模式'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <PWAInstallButton
                  compact
                  alwaysVisible
                  launchUrl={launchUrl}
                />
                <button
                  type="button"
                  onClick={() => {
                    setWorldsTab('presets');
                    setActiveSubmenu('worlds');
                  }}
                  className={`cursor-pointer whitespace-nowrap transition-colors ${
                    isLight ? 'text-blue-700 hover:text-blue-900 font-semibold' : 'text-sky-300 hover:text-sky-200'
                  }`}
                >
                  管理预设 #{planetConfigForLaunch.seed}
                </button>
                <a
                  href={launchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                    isLight ? 'text-slate-800 hover:text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <ExternalLink className="w-3 h-3 shrink-0" />
                  <span>新标签页</span>
                </a>
              </div>
            </footer>
          </div>
        </div>
      ) : (
        /* LEVEL 2: DEDICATED SECONDARY MENU WORKSPACE */
        <div className="relative z-10 flex-1 min-h-0 flex flex-col overflow-hidden">
          {/* Secondary Navigation Header (Also Keeps Version & PWA Install Always Visible) */}
          <header
            className={`shrink-0 px-3 sm:px-5 py-2 border-b flex flex-wrap items-center justify-between gap-2 ${
              isLight ? 'border-slate-300 bg-white/95' : 'border-slate-800 bg-[#080c16]/95'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                data-testid="submenu-back-btn"
                onClick={() => setActiveSubmenu(null)}
                className={`h-8 px-2.5 rounded-xs border text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  isLight
                    ? 'border-slate-300 bg-slate-50 hover:border-sky-600 text-slate-900'
                    : 'border-slate-700 bg-[#0b111e] hover:border-sky-400 text-slate-100'
                }`}
              >
                <ArrowLeft className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-sky-700' : 'text-sky-400'}`} />
                <span>返回主界面</span>
              </button>
              <div className="min-w-0 flex items-baseline gap-2">
                <span className={`font-mono-tabular text-xs shrink-0 ${isLight ? 'text-sky-700 font-semibold' : 'text-sky-400'}`}>
                  {submenuMeta[activeSubmenu].num}
                </span>
                <h2 className={`font-display text-sm sm:text-base font-semibold truncate ${isLight ? 'text-slate-950' : 'text-white'}`}>
                  Metabolism · {submenuMeta[activeSubmenu].label}
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="submenu-appearance-toggle-btn"
                onClick={toggleAppearanceMode}
                title={isLight ? '切换到黑夜模式' : '切换到白天模式'}
                className={`h-7 px-2 rounded-xs border text-[11px] font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                  isLight
                    ? 'border-amber-600/70 bg-amber-100 hover:bg-amber-200 text-amber-950'
                    : 'border-indigo-400/50 bg-[#101830] hover:border-amber-300/70 text-amber-200'
                }`}
              >
                {isLight ? (
                  <Sun className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                ) : (
                  <Moon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                )}
                <span>{isLight ? '白天' : '黑夜'}</span>
              </button>

              <AppUpdateControl
                compact
                alwaysShowVersionLabel
                launchUrl={launchUrl}
              />
              <PWAInstallButton
                compact
                alwaysVisible
                launchUrl={launchUrl}
              />

              <button
                type="button"
                data-testid="submenu-architecture-btn"
                onClick={() => setArchitectureModalOpen(true)}
                title="打开 Metabolism 自举式引擎架构可视化台"
                className={`h-7 px-2 rounded-xs border text-[11px] font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                  isLight
                    ? 'border-slate-900 bg-slate-900 hover:bg-slate-800 text-white'
                    : 'border-cyan-400/60 bg-cyan-950/55 hover:border-cyan-300 text-cyan-100'
                }`}
              >
                <Cpu className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                <span>架构蓝图</span>
              </button>

              {/* Clean Single-Line Secondary Switcher */}
              <nav
                className={`flex items-center gap-1 p-1 rounded-xs border overflow-x-auto ${
                  isLight ? 'border-slate-300 bg-slate-100' : 'border-slate-800 bg-[#0b111e]'
                }`}
              >
                {(
                  [
                    { id: 'worlds', label: '星球与存档' },
                    { id: 'settings', label: '系统设置' },
                    { id: 'browser', label: '浏览器适配' },
                    { id: 'help', label: '系统帮助' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`submenu-nav-${item.id}`}
                    onClick={() => setActiveSubmenu(item.id)}
                    className={`h-7 px-2.5 rounded-xs text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      activeSubmenu === item.id
                        ? isLight
                          ? 'bg-sky-600 border border-sky-700 text-white'
                          : 'bg-sky-500/20 border border-sky-400/60 text-sky-100'
                        : isLight
                          ? 'border border-transparent text-slate-600 hover:text-slate-950'
                          : 'border border-transparent text-slate-400 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </nav>
            </div>
          </header>

          {/* Secondary View Body */}
          <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 py-3.5">
            {activeSubmenu === 'worlds' && (
              <div
                data-testid="submenu-worlds-view"
                className="max-w-5xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-5"
              >
                {/* Left 7 Cols: Saved Worlds & Preset Galaxies */}
                <div className="lg:col-span-7 space-y-4">
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 pb-2 border-b ${
                      isLight ? 'border-slate-300' : 'border-slate-800/80'
                    }`}
                  >
                    <div
                      className={`flex items-center gap-1 p-1 rounded-xs border ${
                        isLight ? 'border-slate-300 bg-white' : 'border-slate-800 bg-[#0b111e]'
                      }`}
                    >
                      <button
                        type="button"
                        data-testid="worlds-tab-saves"
                        onClick={() => {
                          manualTabPickedRef.current = true;
                          setWorldsTab('saves');
                        }}
                        className={`h-7 px-3 rounded-xs text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                          worldsTab === 'saves'
                            ? isLight
                              ? 'bg-emerald-600 border border-emerald-700 text-white'
                              : 'bg-emerald-500/20 border border-emerald-400/60 text-emerald-200'
                            : isLight
                              ? 'border border-transparent text-slate-600 hover:text-slate-950'
                              : 'border border-transparent text-slate-400 hover:text-white'
                        }`}
                      >
                        <Save className="w-3.5 h-3.5 shrink-0" />
                        <span>本地存档 ({saves.length})</span>
                      </button>
                      <button
                        type="button"
                        data-testid="worlds-tab-presets"
                        onClick={() => {
                          manualTabPickedRef.current = true;
                          setWorldsTab('presets');
                        }}
                        className={`h-7 px-3 rounded-xs text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                          worldsTab === 'presets'
                            ? isLight
                              ? 'bg-sky-600 border border-sky-700 text-white'
                              : 'bg-sky-500/20 border border-sky-400/60 text-sky-200'
                            : isLight
                              ? 'border border-transparent text-slate-600 hover:text-slate-950'
                              : 'border border-transparent text-slate-400 hover:text-white'
                        }`}
                      >
                        <span>星球预设 ({planetTiles.length})</span>
                      </button>
                    </div>

                    {worldsTab === 'presets' && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          data-testid="add-seed-tile-btn"
                          onClick={handleAddCustomPlanet}
                          className={`h-8 px-2.5 rounded-xs border text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                            isLight
                              ? 'border-sky-600 bg-sky-50 hover:bg-sky-100 text-sky-900'
                              : 'border-sky-500/60 bg-sky-950/45 hover:bg-sky-900/60 text-sky-100'
                          }`}
                        >
                          <Plus className="w-3.5 h-3.5 shrink-0" />
                          <span>新建星球</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleResetPlanets}
                          className={`h-8 px-2.5 rounded-xs border text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                            isLight
                              ? 'border-slate-300 bg-white hover:border-slate-500 text-slate-700'
                              : 'border-slate-700 bg-[#0b111e] hover:border-slate-500 text-slate-300'
                          }`}
                          title="恢复默认内置星系预设"
                        >
                          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                          <span>恢复预设</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {worldsTab === 'saves' ? (
                    saves.length === 0 ? (
                      <div
                        className={`rounded-sm border p-8 text-center space-y-3 ${
                          isLight ? 'border-slate-300 bg-white' : 'border-slate-800 bg-[#0b111e]'
                        }`}
                      >
                        <p className={`text-sm ${isLight ? 'text-slate-800' : 'text-slate-300'}`}>
                          暂无 IndexedDB 本地星球存档
                        </p>
                        <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                          请先选择或自定义一颗星球进入三维世界，即可随时手动或自动保存进度。
                        </p>
                        <button
                          type="button"
                          onClick={() => setWorldsTab('presets')}
                          className={`h-8 px-4 rounded-xs text-xs font-semibold cursor-pointer ${
                            isLight
                              ? 'bg-sky-600 hover:bg-sky-700 text-white'
                              : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                          }`}
                        >
                          浏览星球预设与生成新世界
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {saves.map((s) => (
                          <div
                            key={s.id}
                            data-testid={`save-card-${s.id}`}
                            className={`rounded-sm border p-4 flex flex-col justify-between gap-3 ${
                              isLight ? 'border-slate-300 bg-white shadow-xs' : 'border-slate-800 bg-[#0b111e]'
                            }`}
                          >
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className={`font-display text-sm font-semibold truncate ${isLight ? 'text-slate-950' : 'text-white'}`}>
                                  {s.isAutosave ? '自动 · ' : ''}
                                  {s.name}
                                </span>
                                <span className={`font-mono-tabular text-xs shrink-0 ${isLight ? 'text-emerald-700 font-semibold' : 'text-emerald-300'}`}>
                                  #{s.seed}
                                </span>
                              </div>
                              <div className={`font-mono-tabular text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                                R₀={s.radius}m · 流体={s.waterParticles}
                              </div>
                              <div className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
                                {new Date(s.updatedAt).toLocaleString('zh-CN')}
                              </div>
                            </div>

                            <div className={`flex items-center gap-2 pt-2 border-t ${isLight ? 'border-slate-200' : 'border-slate-800/80'}`}>
                              <button
                                type="button"
                                disabled={isGenerating}
                                onClick={() => onLoadSaveSlot(s.id)}
                                className={`flex-1 h-8 rounded-xs disabled:opacity-50 font-semibold text-xs whitespace-nowrap cursor-pointer ${
                                  isLight
                                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                                }`}
                              >
                                载入进入
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteSaveSlot(s.id)}
                                className={`h-8 w-8 rounded-xs border flex items-center justify-center cursor-pointer ${
                                  isLight
                                    ? 'border-slate-300 hover:border-rose-500 text-slate-500 hover:text-rose-600'
                                    : 'border-slate-700 hover:border-rose-500/70 text-slate-400 hover:text-rose-300'
                                }`}
                                aria-label={`删除存档 ${s.name}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {planetTiles.map((tile) => {
                        const selected = activePlanetTile?.id === tile.id;
                        return (
                          <div
                            key={tile.id}
                            data-testid={`seed-tile-${tile.id}`}
                            onClick={() => setSelectedPlanetId(tile.id)}
                            className={`rounded-sm border p-3.5 flex flex-col justify-between gap-3 cursor-pointer transition-colors ${
                              selected
                                ? isLight
                                  ? 'border-sky-600 bg-sky-50'
                                  : 'border-sky-400 bg-[#0f192d]'
                                : isLight
                                  ? 'border-slate-300 bg-white hover:border-slate-400'
                                  : 'border-slate-800 bg-[#0b111e] hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <PlanetPreviewDisc config={tile.config} size={52} />
                              <div className="flex-1 min-w-0 space-y-1">
                                {renamingId === tile.id ? (
                                  <input
                                    type="text"
                                    autoFocus
                                    value={tile.title}
                                    onClick={(e) => e.stopPropagation()}
                                    onChange={(e) =>
                                      updatePlanetById(tile.id, (t) => ({
                                        ...t,
                                        title: e.target.value,
                                      }))
                                    }
                                    onBlur={() => setRenamingId(null)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' || e.key === 'Escape') {
                                        setRenamingId(null);
                                      }
                                    }}
                                    className={`w-full h-6 rounded-xs border px-1.5 text-xs font-semibold focus:outline-none ${
                                      isLight
                                        ? 'border-sky-600 bg-white text-slate-950'
                                        : 'border-sky-400 bg-[#060912] text-white'
                                    }`}
                                  />
                                ) : (
                                  <div className="flex items-center justify-between gap-1">
                                    <span className={`font-display text-sm font-semibold truncate ${isLight ? 'text-slate-950' : 'text-white'}`}>
                                      {tile.title}
                                    </span>
                                    {tile.pinned && (
                                      <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
                                    )}
                                  </div>
                                )}
                                <div className={`font-mono-tabular text-xs truncate ${isLight ? 'text-sky-700' : 'text-sky-300'}`}>
                                  #{tile.config.seed} · R={tile.config.radius}m ·{' '}
                                  {fmtVoxelCount(tile.config.voxelRadius)}块
                                </div>
                                <p className={`text-[11px] truncate ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                                  {tile.notes}
                                </p>
                              </div>
                            </div>

                            <div className={`flex items-center justify-between gap-1.5 pt-2 border-t ${isLight ? 'border-slate-200' : 'border-slate-800/80'}`}>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  title="重命名"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedPlanetId(tile.id);
                                    setRenamingId(tile.id);
                                  }}
                                  className={`w-7 h-7 rounded-xs border flex items-center justify-center cursor-pointer ${
                                    isLight
                                      ? 'border-slate-300 bg-slate-50 text-slate-600 hover:text-slate-950'
                                      : 'border-slate-800 bg-[#070b14] text-slate-400 hover:text-white'
                                  }`}
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  title="复制方案"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDuplicatePlanet(tile);
                                  }}
                                  className={`w-7 h-7 rounded-xs border flex items-center justify-center cursor-pointer ${
                                    isLight
                                      ? 'border-slate-300 bg-slate-50 text-slate-600 hover:text-sky-700'
                                      : 'border-slate-800 bg-[#070b14] text-slate-400 hover:text-sky-300'
                                  }`}
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                                {planetTiles.length > 1 && (
                                  <button
                                    type="button"
                                    title="移除方案"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeletePlanet(tile.id);
                                    }}
                                    className={`w-7 h-7 rounded-xs border flex items-center justify-center cursor-pointer ${
                                      isLight
                                        ? 'border-slate-300 bg-slate-50 text-slate-600 hover:text-rose-600'
                                        : 'border-slate-800 bg-[#070b14] text-slate-400 hover:text-rose-300'
                                    }`}
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>

                              <button
                                type="button"
                                disabled={isGenerating}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onGenerateAndEnter(tile.config);
                                }}
                                className={`h-7 px-3 rounded-xs text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                                  isLight
                                    ? 'bg-sky-600 hover:bg-sky-700 text-white'
                                    : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                                }`}
                              >
                                <Play className="w-3 h-3 fill-current" />
                                <span>进入</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Right 5 Cols: Active Planet Seed Engineering & Launch Controls */}
                {activePlanetTile && (
                  <aside
                    className={`lg:col-span-5 rounded-sm border p-4 flex flex-col justify-between gap-4 ${
                      isLight ? 'border-slate-300 bg-white shadow-xs' : 'border-slate-800 bg-[#0b111e]'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className={`flex items-center justify-between gap-2 pb-2 border-b ${isLight ? 'border-slate-200' : 'border-slate-800/80'}`}>
                        <div className="flex items-center gap-2.5 min-w-0">
                          <PlanetPreviewDisc config={activePlanetTile.config} size={44} />
                          <div className="min-w-0">
                            <h3 className={`font-display text-sm font-semibold truncate ${isLight ? 'text-slate-950' : 'text-white'}`}>
                              {activePlanetTile.title}
                            </h3>
                            <div className={`font-mono-tabular text-xs ${isLight ? 'text-sky-700' : 'text-sky-300'}`}>
                              #{activePlanetTile.config.seed} · R₀={activePlanetTile.config.radius}m
                            </div>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className={`block text-xs mb-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                          主种子（数字或文本哈希）
                        </label>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            data-testid="title-seed-input"
                            value={seedText}
                            onChange={(e) => {
                              const v = e.target.value;
                              setSeedText(v);
                              updateActivePlanetConfig({ seed: hashSeedString(v || '1') });
                            }}
                            className={`flex-1 min-w-0 h-8 rounded-xs border px-2.5 text-xs font-mono-tabular focus:outline-none ${
                              isLight
                                ? 'border-slate-300 bg-slate-50 text-slate-950 focus:border-sky-600'
                                : 'border-slate-700 bg-[#060912] text-white focus:border-sky-400'
                            }`}
                          />
                          <button
                            type="button"
                            data-testid="title-random-seed-btn"
                            onClick={handleRandomSeed}
                            className={`h-8 px-2.5 rounded-xs border text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                              isLight
                                ? 'border-slate-300 hover:border-sky-600 text-slate-800'
                                : 'border-slate-700 hover:border-sky-400 text-slate-200'
                            }`}
                          >
                            <Shuffle className={`w-3.5 h-3.5 ${isLight ? 'text-sky-700' : 'text-sky-400'}`} />
                            <span>随机</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <label className="flex flex-col gap-1">
                          <span className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>星球半径 R₀ (0.5~100km)</span>
                          <NumericCadInput
                            value={activePlanetTile.config.radius}
                            minValid={PLANET_SEED_PARAM_LIMITS.radius.min}
                            maxValid={PLANET_SEED_PARAM_LIMITS.radius.max}
                            unit="m"
                            ariaLabel="星球半径"
                            testId="title-radius-input"
                            sliderScale="log"
                            sliderMin={PLANET_SEED_PARAM_LIMITS.radius.min}
                            sliderMax={PLANET_SEED_PARAM_LIMITS.radius.max}
                            theme={isLight ? 'light' : 'dark'}
                            onChangeValue={(v) => updateActivePlanetConfig({ radius: v })}
                          />
                        </label>

                        <label className="flex flex-col gap-1">
                          <span className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>初始水体倍率 (0~5.0×)</span>
                          <NumericCadInput
                            value={activePlanetTile.config.waterFill}
                            minValid={PLANET_SEED_PARAM_LIMITS.waterFill.min}
                            maxValid={PLANET_SEED_PARAM_LIMITS.waterFill.max}
                            unit="x"
                            ariaLabel="初始水体倍率"
                            testId="title-water-input"
                            sliderMin={PLANET_SEED_PARAM_LIMITS.waterFill.min}
                            sliderMax={PLANET_SEED_PARAM_LIMITS.waterFill.max}
                            sliderStep={0.05}
                            theme={isLight ? 'light' : 'dark'}
                            onChangeValue={(v) => updateActivePlanetConfig({ waterFill: v })}
                          />
                        </label>
                      </div>

                      <div className={`space-y-1.5 pt-2 border-t ${isLight ? 'border-slate-200' : 'border-slate-800/80'}`}>
                        <div className="flex items-center justify-between text-xs">
                          <span className={`font-medium ${isLight ? 'text-slate-800' : 'text-slate-300'}`}>体素分辨率 (6~5亿块)</span>
                          <span className={`font-mono-tabular ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                            单块{' '}
                            {(
                              activePlanetTile.config.radius /
                              Math.max(4, activePlanetTile.config.voxelRadius)
                            ).toPrecision(3)}
                            m
                          </span>
                        </div>
                        <NumericCadInput
                          value={activePlanetTile.config.voxelRadius}
                          minValid={PLANET_SEED_PARAM_LIMITS.voxelRadius.min}
                          maxValid={PLANET_SEED_PARAM_LIMITS.voxelRadius.max}
                          integer
                          unit="块"
                          ariaLabel="体素方块半径"
                          testId="title-voxel-res-input"
                          sliderScale="log"
                          sliderMin={PLANET_SEED_PARAM_LIMITS.voxelRadius.min}
                          sliderMax={PLANET_SEED_PARAM_LIMITS.voxelRadius.max}
                          theme={isLight ? 'light' : 'dark'}
                          onChangeValue={(v) => updateActivePlanetConfig({ voxelRadius: v })}
                        />
                        <div className="grid grid-cols-6 gap-1">
                          {[18, 64, 512, 20000, 5000000, 500000000].map((res) => (
                            <button
                              key={res}
                              type="button"
                              onClick={() => updateActivePlanetConfig({ voxelRadius: res })}
                              className={`h-6 rounded-xs border text-[10px] font-mono-tabular cursor-pointer transition-colors ${
                                Math.round(activePlanetTile.config.voxelRadius) === res
                                  ? isLight
                                    ? 'border-sky-600 bg-sky-600 text-white'
                                    : 'border-sky-400 bg-sky-950/70 text-sky-200'
                                  : isLight
                                    ? 'border-slate-300 bg-slate-50 text-slate-700 hover:text-slate-950'
                                    : 'border-slate-800 bg-[#070b14] text-slate-400 hover:text-white'
                              }`}
                            >
                              {fmtVoxelCount(res)}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className={`rounded-xs border ${isLight ? 'border-slate-300 bg-slate-50' : 'border-slate-800 bg-[#070b14]'}`}>
                        <button
                          type="button"
                          data-testid="toggle-advanced-seed-btn"
                          onClick={() => setAdvancedOpen((v) => !v)}
                          className={`w-full px-3 py-2 flex items-center justify-between text-xs cursor-pointer ${
                            isLight ? 'text-slate-800 hover:text-slate-950' : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          <span>高级地质参数与 TS3 编码</span>
                          {advancedOpen ? (
                            <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                          )}
                        </button>

                        {advancedOpen && (
                          <div className={`px-3 pb-3 pt-2 border-t space-y-2.5 ${isLight ? 'border-slate-200' : 'border-slate-800/80'}`}>
                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <label className="flex flex-col gap-1">
                                <span className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>大陆起伏 (0~24)</span>
                                <NumericCadInput
                                  value={activePlanetTile.config.continentAmp}
                                  minValid={PLANET_SEED_PARAM_LIMITS.continentAmp.min}
                                  maxValid={PLANET_SEED_PARAM_LIMITS.continentAmp.max}
                                  sliderMin={PLANET_SEED_PARAM_LIMITS.continentAmp.min}
                                  sliderMax={PLANET_SEED_PARAM_LIMITS.continentAmp.max}
                                  sliderStep={0.1}
                                  theme={isLight ? 'light' : 'dark'}
                                  onChangeValue={(v) =>
                                    updateActivePlanetConfig({ continentAmp: v })
                                  }
                                />
                              </label>
                              <label className="flex flex-col gap-1">
                                <span className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>山脊崎岖 (0~24)</span>
                                <NumericCadInput
                                  value={activePlanetTile.config.ridgeAmp}
                                  minValid={PLANET_SEED_PARAM_LIMITS.ridgeAmp.min}
                                  maxValid={PLANET_SEED_PARAM_LIMITS.ridgeAmp.max}
                                  sliderMin={PLANET_SEED_PARAM_LIMITS.ridgeAmp.min}
                                  sliderMax={PLANET_SEED_PARAM_LIMITS.ridgeAmp.max}
                                  sliderStep={0.1}
                                  theme={isLight ? 'light' : 'dark'}
                                  onChangeValue={(v) =>
                                    updateActivePlanetConfig({ ridgeAmp: v })
                                  }
                                />
                              </label>
                              <label className="flex flex-col gap-1">
                                <span className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>山脊褶皱频率 (0.2~16)</span>
                                <NumericCadInput
                                  value={activePlanetTile.config.ridgeFreq}
                                  minValid={PLANET_SEED_PARAM_LIMITS.ridgeFreq.min}
                                  maxValid={PLANET_SEED_PARAM_LIMITS.ridgeFreq.max}
                                  sliderMin={PLANET_SEED_PARAM_LIMITS.ridgeFreq.min}
                                  sliderMax={PLANET_SEED_PARAM_LIMITS.ridgeFreq.max}
                                  sliderStep={0.1}
                                  theme={isLight ? 'light' : 'dark'}
                                  onChangeValue={(v) =>
                                    updateActivePlanetConfig({ ridgeFreq: v })
                                  }
                                />
                              </label>
                              <label className="flex flex-col gap-1">
                                <span className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>陨石坑数 (0~120)</span>
                                <NumericCadInput
                                  value={activePlanetTile.config.craterCount}
                                  minValid={PLANET_SEED_PARAM_LIMITS.craterCount.min}
                                  maxValid={PLANET_SEED_PARAM_LIMITS.craterCount.max}
                                  integer
                                  sliderMin={PLANET_SEED_PARAM_LIMITS.craterCount.min}
                                  sliderMax={PLANET_SEED_PARAM_LIMITS.craterCount.max}
                                  sliderStep={1}
                                  theme={isLight ? 'light' : 'dark'}
                                  onChangeValue={(v) =>
                                    updateActivePlanetConfig({ craterCount: v })
                                  }
                                />
                              </label>
                              <label className="flex flex-col gap-1">
                                <span className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>陨坑深度 (0~25m)</span>
                                <NumericCadInput
                                  value={activePlanetTile.config.craterDepth}
                                  minValid={PLANET_SEED_PARAM_LIMITS.craterDepth.min}
                                  maxValid={PLANET_SEED_PARAM_LIMITS.craterDepth.max}
                                  unit="m"
                                  sliderMin={PLANET_SEED_PARAM_LIMITS.craterDepth.min}
                                  sliderMax={PLANET_SEED_PARAM_LIMITS.craterDepth.max}
                                  sliderStep={0.2}
                                  theme={isLight ? 'light' : 'dark'}
                                  onChangeValue={(v) =>
                                    updateActivePlanetConfig({ craterDepth: v })
                                  }
                                />
                              </label>
                              <label className="flex flex-col gap-1">
                                <span className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>溶洞密度 (0~6.0×)</span>
                                <NumericCadInput
                                  value={activePlanetTile.config.caveDensity}
                                  minValid={PLANET_SEED_PARAM_LIMITS.caveDensity.min}
                                  maxValid={PLANET_SEED_PARAM_LIMITS.caveDensity.max}
                                  unit="×"
                                  sliderMin={PLANET_SEED_PARAM_LIMITS.caveDensity.min}
                                  sliderMax={PLANET_SEED_PARAM_LIMITS.caveDensity.max}
                                  sliderStep={0.1}
                                  theme={isLight ? 'light' : 'dark'}
                                  onChangeValue={(v) =>
                                    updateActivePlanetConfig({ caveDensity: v })
                                  }
                                />
                              </label>
                              <label className="flex flex-col gap-1">
                                <span className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>晶矿丰度 (0~5.0)</span>
                                <NumericCadInput
                                  value={activePlanetTile.config.crystalRichness}
                                  minValid={PLANET_SEED_PARAM_LIMITS.crystalRichness.min}
                                  maxValid={PLANET_SEED_PARAM_LIMITS.crystalRichness.max}
                                  sliderMin={PLANET_SEED_PARAM_LIMITS.crystalRichness.min}
                                  sliderMax={PLANET_SEED_PARAM_LIMITS.crystalRichness.max}
                                  sliderStep={0.05}
                                  theme={isLight ? 'light' : 'dark'}
                                  onChangeValue={(v) =>
                                    updateActivePlanetConfig({ crystalRichness: v })
                                  }
                                />
                              </label>
                              <div className="flex flex-col gap-1 justify-end">
                                <span className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>奇观地貌</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateActivePlanetConfig({ hasArch: !activePlanetTile.config.hasArch })
                                  }
                                  className={`h-7 px-2.5 rounded-xs border text-xs cursor-pointer ${
                                    activePlanetTile.config.hasArch
                                      ? isLight
                                        ? 'border-amber-600 bg-amber-500 text-white font-semibold'
                                        : 'border-amber-300 bg-amber-500/30 text-amber-100 font-semibold'
                                      : isLight
                                        ? 'border-slate-300 bg-white text-slate-700'
                                        : 'border-slate-700 bg-[#0b111e] text-slate-400'
                                  }`}
                                >
                                  天然岩拱：{activePlanetTile.config.hasArch ? '开启' : '关闭'}
                                </button>
                              </div>
                            </div>

                            <div>
                              <label className={`block text-[11px] mb-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                                复合种子编码 (TS3)
                              </label>
                              <div className="flex gap-1.5">
                                <input
                                  type="text"
                                  value={codeInput}
                                  onChange={(e) => setCodeInput(e.target.value)}
                                  className={`flex-1 min-w-0 h-7 rounded-xs border px-2 text-[11px] font-mono-tabular focus:outline-none ${
                                    isLight
                                      ? 'border-slate-300 bg-white text-sky-800 focus:border-sky-600'
                                      : 'border-slate-700 bg-[#060912] text-sky-300 focus:border-sky-400'
                                  }`}
                                />
                                <button
                                  type="button"
                                  onClick={handleApplyCode}
                                  className={`h-7 px-2.5 rounded-xs border text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                                    isLight
                                      ? 'border-slate-300 hover:border-emerald-600 text-slate-800'
                                      : 'border-slate-700 hover:border-emerald-400 text-slate-200'
                                  }`}
                                >
                                  解析
                                </button>
                              </div>
                              {codeNotice && (
                                <p className={`text-[11px] mt-1 ${isLight ? 'text-sky-700' : 'text-sky-300'}`}>{codeNotice}</p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className={`space-y-2 pt-3 border-t ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                      <button
                        type="button"
                        data-testid="enter-selected-world-btn"
                        disabled={isGenerating}
                        onClick={() => onGenerateAndEnter(activePlanetTile.config)}
                        className={`w-full h-10 rounded-xs disabled:opacity-50 font-display font-bold text-sm cursor-pointer whitespace-nowrap transition-colors ${
                          isLight
                            ? 'bg-sky-600 hover:bg-sky-700 text-white'
                            : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                        }`}
                      >
                        生成并进入三维世界 · #{activePlanetTile.config.seed}
                      </button>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          data-testid="title-enter-companion-btn"
                          disabled={isGenerating}
                          onClick={() => onGenerateAndEnter(activePlanetTile.config, true)}
                          className={`h-8 px-2.5 rounded-xs border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                            isLight
                              ? 'border-amber-600 bg-amber-100 hover:bg-amber-200 text-amber-950'
                              : 'border-amber-500/60 bg-amber-950/40 hover:bg-amber-900/55 text-amber-100'
                          }`}
                        >
                          <BookOpen className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-amber-700' : 'text-amber-300'}`} />
                          <span>陪娃模式进入</span>
                        </button>

                        <a
                          href={launchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`h-8 px-2.5 rounded-xs border text-xs flex items-center justify-center gap-1.5 whitespace-nowrap ${
                            isLight
                              ? 'border-slate-300 bg-slate-50 hover:border-sky-600 text-slate-800'
                              : 'border-slate-700 bg-[#070b14] hover:border-sky-400/70 text-slate-200'
                          }`}
                        >
                          <ExternalLink className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-sky-700' : 'text-sky-400'}`} />
                          <span>新标签页直开</span>
                        </a>
                      </div>
                    </div>
                  </aside>
                )}
              </div>
            )}

            {activeSubmenu === 'settings' && (
              <div
                data-testid="submenu-settings-view"
                className={`max-w-4xl mx-auto w-full rounded-sm border overflow-hidden flex flex-col max-h-[calc(100vh-110px)] ${
                  isLight ? 'border-slate-300 bg-white' : 'border-slate-800'
                }`}
              >
                {renderSystemSettings ? (
                  renderSystemSettings(() => setActiveSubmenu(null))
                ) : (
                  <div className={`p-6 text-sm ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                    系统设置模块已就绪，请从主应用入口打开完整参数台。
                  </div>
                )}
              </div>
            )}

            {activeSubmenu === 'browser' && (
              <TitleBrowserAdaptView
                appearanceMode={appearanceMode}
                browserAdaptConfig={config?.browserAdapt}
                browserCaps={resolvedCaps}
                fullscreenMode={fullscreenMode}
                launchUrl={launchUrl}
                onPatchBrowserAdapt={patchBrowserAdapt}
                onResetBrowserAdapt={() =>
                  onUpdateConfig?.({ browserAdapt: { ...DEFAULT_BROWSER_ADAPT_CONFIG } })
                }
                onToggleFullscreen={onToggleFullscreen}
                onOpenShare={onOpenShare}
              />
            )}

            {activeSubmenu === 'help' && <TitleHelpView appearanceMode={appearanceMode} />}
          </div>
        </div>
      )}

      {architectureModalOpen && titleArchitectureSnapshot && (
        <ArchitectureObservatoryModal
          open={architectureModalOpen}
          snapshot={titleArchitectureSnapshot}
          appearanceMode={appearanceMode}
          onToggleSubsystem={
            onUpdateConfig
              ? (id: SimulationSubsystemId) => {
                  const resolved = resolveSimSubsystems(config?.simSubsystems);
                  onUpdateConfig({
                    simSubsystems: { ...resolved, [id]: !resolved[id] },
                  });
                }
              : undefined
          }
          onClose={() => setArchitectureModalOpen(false)}
        />
      )}
    </div>
  );
};
