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
import { BackendDiagnosticInfo } from '../engine/perfMonitor';
import {
  buildNewTabLaunchUrl,
  PlanetSaveSummary,
} from '../engine/persistence';
import { RenderQualityPreset } from '../engine/renderQuality';
import {
  createCustomSeedTile,
  loadSeedTiles,
  MAIN_LAUNCHER_TILE_SPECS,
  PlanetTileItem,
  resetStarterTiles,
  saveSeedTiles,
  START_COLOR_BLOCK_THEMES,
  StartColorBlockId,
  StartColorBlockTheme,
  TitleSubmenuId,
} from '../engine/seedTiles';
import {
  decodeSeedCode,
  DEFAULT_SEED_CONFIG,
  encodeSeedCode,
  hashSeedString,
  PlanetSeedConfig,
} from '../engine/voxelPlanet';
import { CameraMode, SandboxConfig } from '../engine/webgpuScene';
import { AppUpdateControl } from './AppUpdateControl';
import { PlanetPreviewDisc } from './DesktopLiveTileCard';
import { NumericCadInput } from './NumericCadInput';
import { PWAInstallButton } from './PWAInstallButton';
import { TitleBrowserAdaptView } from './TitleBrowserAdaptView';
import { TitleHelpView } from './TitleHelpView';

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
  const [worldsTab, setWorldsTab] = useState<WorldsSubTab>(() =>
    saves.length > 0 ? 'saves' : 'presets',
  );
  const manualTabPickedRef = useRef(false);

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

  return (
    <div
      data-testid="title-launcher"
      className="fixed inset-0 z-20 flex flex-col bg-[#060912] text-slate-100 overflow-hidden select-none"
    >
      {/* Lightweight 2D Astrolabe & Meridian Blueprint Backdrop (Zero 3D / Zero GPU Cost) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full pointer-events-none opacity-40"
      >
        <defs>
          <radialGradient id="ts-title-sky" cx="30%" cy="42%" r="72%">
            <stop offset="0%" stopColor="#0e223d" stopOpacity="0.52" />
            <stop offset="55%" stopColor="#081020" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#060912" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#ts-title-sky)" />
        <g stroke="rgba(148, 163, 184, 0.1)" strokeWidth="1" fill="none">
          <circle cx="440" cy="450" r="220" strokeDasharray="3 7" />
          <circle cx="440" cy="450" r="340" />
          <circle cx="440" cy="450" r="470" strokeDasharray="1 9" />
          <ellipse cx="440" cy="450" rx="520" ry="155" transform="rotate(-18 440 450)" />
          <line x1="0" y1="450" x2="1440" y2="450" strokeDasharray="2 8" />
          <line x1="440" y1="0" x2="440" y2="900" strokeDasharray="2 8" />
        </g>
      </svg>

      {/* LEVEL 1: DENSE COLOR-BLOCKED INTERACTIVE START DESKTOP (Zero 3D / Zero GPU Cost) */}
      {activeSubmenu === null ? (
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto flex flex-col justify-between px-2 sm:px-3 py-1.5 sm:py-2">
          <div className="max-w-[1440px] w-full mx-auto flex-1 flex flex-col gap-1.5">
            {/* Compact Full-Width Masthead with Always-Visible Version & PWA Install */}
            <header className="shrink-0 rounded-sm border border-slate-700/70 bg-[#0b1222]/95 px-2.5 sm:px-3 py-1.5 flex flex-wrap items-center justify-between gap-2">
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
                  <h1 className="font-display text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap leading-none">
                    Metabolism
                  </h1>
                  <span className="text-[11px] text-slate-300 truncate hidden sm:inline">
                    行星与细胞多尺度耗散体素沙盒 · 静默零负载启动台
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0 text-xs">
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
                        ? 'border-rose-500/60 bg-rose-950/60 text-rose-200'
                        : 'border-slate-700 bg-[#0d1425] hover:border-slate-500 text-slate-200'
                    }`}
                  >
                    {activeMuted ? (
                      <VolumeX className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-sky-300 shrink-0" />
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
                        ? 'border-violet-400/80 bg-violet-950/70 text-violet-100'
                        : 'border-slate-700 bg-[#0d1425] hover:border-violet-400/60 text-slate-200'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5 text-violet-300 shrink-0" />
                    {!iconOnlyMode && <span>{zenViewport ? '净空已开' : '净空'}</span>}
                  </button>
                )}
                {onToggleIconOnlyMode && (
                  <button
                    type="button"
                    data-testid="title-icon-only-btn"
                    onClick={onToggleIconOnlyMode}
                    title={iconOnlyMode ? '切换图标与文字显示' : '切换精简无字模式'}
                    className="h-7 px-2 rounded-xs border border-slate-700 bg-[#0d1425] hover:border-slate-500 text-[11px] text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                  >
                    {iconOnlyMode ? (
                      <Eye className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    )}
                    {!iconOnlyMode && <span>{iconOnlyMode ? '精简图标' : '标准标签'}</span>}
                  </button>
                )}
                {onOpenShare && (
                  <button
                    type="button"
                    data-testid="title-share-btn"
                    onClick={onOpenShare}
                    className="h-7 px-2 rounded-xs border border-sky-500/50 bg-sky-950/50 hover:border-sky-300 text-[11px] text-sky-100 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <Share2 className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                    {!iconOnlyMode && <span>分享</span>}
                  </button>
                )}
              </div>
            </header>

            {/* Dense 12-Column Distinct Color-Blocked Interactive Tile Grid */}
            <div
              data-testid="main-tile-mosaic"
              className="grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-1.5 sm:gap-2 items-stretch flex-1"
            >
              {/* TILE 01 · SKY BLUE BLOCK: 星球档案 · 种子与立即启程 */}
              <section
                className={`md:col-span-6 lg:col-span-5 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 transition-colors ${START_THEME_MAP.worlds.surfaceClass}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 font-mono-tabular text-[11px]">
                      <span className={`font-bold ${START_THEME_MAP.worlds.indexClass}`}>
                        {START_THEME_MAP.worlds.indexNum}
                      </span>
                      <span className="text-sky-200/80">
                        存档 {saves.length} · 预设 {planetTiles.length}
                      </span>
                    </div>
                    <h2 className={`font-display text-base sm:text-lg font-bold leading-tight ${START_THEME_MAP.worlds.titleClass}`}>
                      {activePlanetTile?.title ?? tileWorldSpec.title}
                    </h2>
                    <p className="text-[11px] text-sky-100/75 truncate">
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
                              ? 'border-sky-300 bg-sky-500/35 text-white'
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
                      className="flex-1 min-w-0 h-7 rounded-xs border border-sky-400/40 bg-[#051020] px-2 text-xs font-mono-tabular text-sky-100 focus:border-sky-300 focus:outline-none"
                      placeholder="输入主种子或地名..."
                    />
                    <button
                      type="button"
                      onClick={handleRandomSeed}
                      title="随机生成新种子"
                      className="h-7 px-2 rounded-xs border border-sky-400/50 bg-sky-900/50 hover:bg-sky-800/70 text-[11px] text-sky-100 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Shuffle className="w-3.5 h-3.5 text-sky-300" />
                      <span>随机</span>
                    </button>
                  </div>
                </div>

                <div className="pt-1.5 border-t border-sky-400/25 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => onGenerateAndEnter(planetConfigForLaunch)}
                    className="flex-1 min-w-[120px] h-8 px-2.5 rounded-xs bg-sky-400 hover:bg-sky-300 disabled:opacity-50 text-slate-950 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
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
                      className="h-8 px-2.5 rounded-xs bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                      <span>续玩存档</span>
                    </button>
                  )}

                  <button
                    type="button"
                    data-testid="main-tile-worlds"
                    onClick={() => setActiveSubmenu('worlds')}
                    className="h-8 px-2.5 rounded-xs border border-sky-300/60 bg-sky-950/70 hover:bg-sky-900/80 text-xs font-semibold text-sky-100 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>全部星球</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                </div>
              </section>

              {/* TILE 02 · CYAN BLOCK: 物理尺度 · 行星引力 · 星球半径 */}
              <section
                className={`md:col-span-3 lg:col-span-4 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 transition-colors ${START_THEME_MAP.scale_gravity.surfaceClass}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`font-mono-tabular text-[11px] font-bold ${START_THEME_MAP.scale_gravity.indexClass}`}>
                      {START_THEME_MAP.scale_gravity.indexNum}
                    </span>
                    <h2 className={`font-display text-sm font-bold truncate ${START_THEME_MAP.scale_gravity.titleClass}`}>
                      {START_THEME_MAP.scale_gravity.label}
                    </h2>
                  </div>
                  <Compass className="w-4 h-4 text-cyan-300 shrink-0" />
                </div>

                <div className="space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between text-cyan-200/80">
                    <span>重力倍率</span>
                    <span className="font-mono-tabular text-cyan-100 font-semibold">
                      {gravityScale}g · 尺度 {fmtScaleLabel(playerScale)}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {GRAVITY_QUICK_PRESETS.map((g) => (
                      <button
                        key={g.label}
                        type="button"
                        onClick={() => onChangeGravityScale?.(g.value)}
                        className={`h-6 rounded-xs border font-mono-tabular text-[10.5px] cursor-pointer transition-colors ${
                          Math.abs(gravityScale - g.value) < 0.02
                            ? 'border-cyan-300 bg-cyan-500/35 text-white font-semibold'
                            : 'border-cyan-500/30 bg-[#06181f]/90 text-cyan-200/85 hover:border-cyan-400'
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-cyan-200/80 pt-0.5">
                    <span>微观/宇观尺度</span>
                    <span className="font-mono-tabular text-cyan-100">R₀={planetConfigForLaunch.radius}m</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {SCALE_QUICK_PRESETS.map((sc) => (
                      <button
                        key={sc.label}
                        type="button"
                        onClick={() => onChangePlayerScale?.(sc.value)}
                        className={`h-6 rounded-xs border font-mono-tabular text-[10.5px] cursor-pointer transition-colors ${
                          Math.abs(playerScale - sc.value) <= Math.max(1e-9, sc.value * 0.05)
                            ? 'border-cyan-300 bg-cyan-500/35 text-white font-semibold'
                            : 'border-cyan-500/30 bg-[#06181f]/90 text-cyan-200/85 hover:border-cyan-400'
                        }`}
                      >
                        {sc.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-4 gap-1 pt-0.5">
                    {RADIUS_QUICK_PRESETS.map((rad) => (
                      <button
                        key={rad}
                        type="button"
                        onClick={() => updateActivePlanetConfig({ radius: rad })}
                        className={`h-6 rounded-xs border font-mono-tabular text-[10.5px] cursor-pointer transition-colors ${
                          Math.round(planetConfigForLaunch.radius) === rad
                            ? 'border-cyan-300 bg-cyan-500/35 text-white font-semibold'
                            : 'border-cyan-500/30 bg-[#06181f]/90 text-cyan-200/85 hover:border-cyan-400'
                        }`}
                      >
                        R={rad}m
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              {/* TILE 03 · AMBER OCHRE BLOCK: 水圈环境 · 体素分辨率 · 地貌 */}
              <section
                className={`md:col-span-3 lg:col-span-3 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 transition-colors ${START_THEME_MAP.hydro_voxel.surfaceClass}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`font-mono-tabular text-[11px] font-bold ${START_THEME_MAP.hydro_voxel.indexClass}`}>
                      {START_THEME_MAP.hydro_voxel.indexNum}
                    </span>
                    <h2 className={`font-display text-sm font-bold truncate ${START_THEME_MAP.hydro_voxel.titleClass}`}>
                      {START_THEME_MAP.hydro_voxel.label}
                    </h2>
                  </div>
                  <Droplets className="w-4 h-4 text-amber-300 shrink-0" />
                </div>

                <div className="space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between text-amber-200/85">
                    <span>水体倍率</span>
                    <span className="font-mono-tabular text-amber-100 font-semibold">
                      {Math.round(planetConfigForLaunch.waterFill * 100)}%
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {WATER_QUICK_PRESETS.map((wf) => (
                      <button
                        key={wf}
                        type="button"
                        onClick={() => updateActivePlanetConfig({ waterFill: wf })}
                        className={`h-6 rounded-xs border font-mono-tabular text-[10.5px] cursor-pointer transition-colors ${
                          Math.abs(planetConfigForLaunch.waterFill - wf) < 0.05
                            ? 'border-amber-300 bg-amber-500/35 text-white font-semibold'
                            : 'border-amber-500/30 bg-[#181106]/90 text-amber-200/85 hover:border-amber-400'
                        }`}
                      >
                        {Math.round(wf * 100)}%
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-amber-200/85 pt-0.5">
                    <span>体素精度</span>
                    <span className="font-mono-tabular text-amber-100">
                      {fmtVoxelCount(planetConfigForLaunch.voxelRadius)}块
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {VOXEL_QUICK_PRESETS.map((vr) => (
                      <button
                        key={vr}
                        type="button"
                        onClick={() => updateActivePlanetConfig({ voxelRadius: vr })}
                        className={`h-6 rounded-xs border font-mono-tabular text-[10px] cursor-pointer transition-colors ${
                          Math.round(planetConfigForLaunch.voxelRadius) === vr
                            ? 'border-amber-300 bg-amber-500/35 text-white font-semibold'
                            : 'border-amber-500/30 bg-[#181106]/90 text-amber-200/85 hover:border-amber-400'
                        }`}
                      >
                        {fmtVoxelCount(vr)}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-1 pt-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateActivePlanetConfig({ hasArch: !planetConfigForLaunch.hasArch })
                      }
                      className={`h-6 rounded-xs border text-[10.5px] cursor-pointer transition-colors ${
                        planetConfigForLaunch.hasArch
                          ? 'border-amber-300 bg-amber-500/35 text-white'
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
                              ? 8
                              : planetConfigForLaunch.craterCount <= 10
                                ? 24
                                : 0,
                        })
                      }
                      className="h-6 rounded-xs border border-amber-500/40 bg-[#181106]/90 hover:border-amber-300 text-[10.5px] font-mono-tabular text-amber-100 cursor-pointer"
                    >
                      陨坑 {planetConfigForLaunch.craterCount} 座
                    </button>
                  </div>
                </div>
              </section>

              {/* TILE 04 · VIOLET BLOCK: 界面布局 · 机动 · 镜头模式 */}
              <section
                className={`md:col-span-3 lg:col-span-4 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 transition-colors ${START_THEME_MAP.layout_camera.surfaceClass}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`font-mono-tabular text-[11px] font-bold ${START_THEME_MAP.layout_camera.indexClass}`}>
                      {START_THEME_MAP.layout_camera.indexNum}
                    </span>
                    <h2 className={`font-display text-sm font-bold truncate ${START_THEME_MAP.layout_camera.titleClass}`}>
                      {START_THEME_MAP.layout_camera.label}
                    </h2>
                  </div>
                  <LayoutGrid className="w-4 h-4 text-violet-300 shrink-0" />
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
                            ? 'border-violet-300 bg-violet-500/40 text-white'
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
                            ? 'border-violet-300 bg-violet-500/40 text-white'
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
                            ? 'border-violet-300 bg-violet-500/40 text-white font-semibold'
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
                          ? 'border-amber-300/80 bg-amber-500/30 text-amber-100'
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
                className={`md:col-span-3 lg:col-span-4 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 transition-colors ${START_THEME_MAP.quality_render.surfaceClass}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`font-mono-tabular text-[11px] font-bold ${START_THEME_MAP.quality_render.indexClass}`}>
                      {START_THEME_MAP.quality_render.indexNum}
                    </span>
                    <h2 className={`font-display text-sm font-bold truncate ${START_THEME_MAP.quality_render.titleClass}`}>
                      {START_THEME_MAP.quality_render.label}
                    </h2>
                  </div>
                  <span className="font-mono-tabular text-[10.5px] text-emerald-200 flex items-center gap-1 shrink-0">
                    <Cpu className="w-3.5 h-3.5 text-emerald-300" />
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
                            ? 'border-emerald-300 bg-emerald-500/40 text-white font-semibold'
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
                          ? 'border-emerald-300 bg-emerald-500/40 text-white font-semibold'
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
                          ? 'border-emerald-300 bg-emerald-500/40 text-white font-semibold'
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
                      className={`h-6 rounded-xs border text-[10.5px] cursor-pointer transition-colors ${
                        activeWireframe
                          ? 'border-emerald-300 bg-emerald-500/40 text-white'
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
                          ? 'border-emerald-300 bg-emerald-500/40 text-white'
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
                className={`md:col-span-3 lg:col-span-4 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 transition-colors ${START_THEME_MAP.codec_companion.surfaceClass}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`font-mono-tabular text-[11px] font-bold ${START_THEME_MAP.codec_companion.indexClass}`}>
                      {START_THEME_MAP.codec_companion.indexNum}
                    </span>
                    <h2 className={`font-display text-sm font-bold truncate ${START_THEME_MAP.codec_companion.titleClass}`}>
                      {START_THEME_MAP.codec_companion.label}
                    </h2>
                  </div>
                  <BookOpen className="w-4 h-4 text-rose-300 shrink-0" />
                </div>

                <div className="space-y-1.5 text-[11px]">
                  <div className="flex gap-1">
                    <input
                      type="text"
                      aria-label="TS3 星球编码"
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value)}
                      className="flex-1 min-w-0 h-6 rounded-xs border border-rose-400/40 bg-[#1a070f] px-1.5 text-[10.5px] font-mono-tabular text-rose-100 focus:border-rose-300 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCode}
                      className="h-6 px-2 rounded-xs border border-rose-400/50 bg-rose-900/50 hover:bg-rose-800/70 text-[10.5px] text-rose-100 cursor-pointer shrink-0"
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
                      className="h-6 px-2 rounded-xs border border-rose-400/40 bg-[#1a070f] hover:border-rose-300 text-[10.5px] text-rose-100 flex items-center gap-1 cursor-pointer shrink-0"
                      title="复制当前星球 TS3 编码"
                    >
                      {copiedCode ? (
                        <Check className="w-3 h-3 text-emerald-300" />
                      ) : (
                        <Copy className="w-3 h-3 text-rose-300" />
                      )}
                      <span>{copiedCode ? '已复制' : '复制'}</span>
                    </button>
                  </div>
                  {codeNotice && (
                    <div className="text-[10px] text-rose-200 truncate">{codeNotice}</div>
                  )}

                  <div className="flex flex-wrap gap-1">
                    {saves.length > 0 ? (
                      saves.slice(0, 2).map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          disabled={isGenerating}
                          onClick={() => onLoadSaveSlot(s.id)}
                          className="flex-1 min-w-[100px] h-6 px-2 rounded-xs border border-rose-400/40 bg-[#1a070f]/90 hover:border-rose-300 text-[10.5px] text-rose-100 truncate cursor-pointer text-left"
                        >
                          载入：{s.name} #{s.seed}
                        </button>
                      ))
                    ) : (
                      <div className="text-[10.5px] text-rose-200/75 py-0.5">
                        暂无存档 · 可直接通过下方按钮开启亲子陪娃护眼舱
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => onGenerateAndEnter(planetConfigForLaunch, true)}
                    className="w-full h-7 rounded-xs border border-rose-300/70 bg-rose-500/35 hover:bg-rose-500/50 text-white font-semibold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-rose-200 shrink-0" />
                    <span>亲子陪娃护眼模式进入</span>
                  </button>
                </div>
              </section>

              {/* TILE 07 · INDIGO BLOCK: 全局系统设置 */}
              <section
                onClick={() => setActiveSubmenu('settings')}
                className={`md:col-span-3 lg:col-span-3 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 cursor-pointer transition-colors ${START_THEME_MAP.settings.surfaceClass}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-mono-tabular text-[11px] font-bold ${START_THEME_MAP.settings.indexClass}`}>
                    {START_THEME_MAP.settings.indexNum}
                  </span>
                  <SlidersHorizontal className="w-4 h-4 text-indigo-300 shrink-0" />
                </div>
                <div className="space-y-1">
                  <h2 className={`font-display text-sm font-bold ${START_THEME_MAP.settings.titleClass}`}>
                    {tileSettingsSpec.title}
                  </h2>
                  <p className="text-[11px] text-indigo-200/80 leading-snug">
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
                  className="h-7 w-full px-2.5 rounded-xs border border-indigo-400/60 bg-indigo-950/60 hover:bg-indigo-900/75 text-xs font-semibold text-indigo-100 flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span>打开系统设置</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </section>

              {/* TILE 08 · FUCHSIA PLUM BLOCK: 浏览器专项防护 + 快速开关 */}
              <section
                onClick={() => setActiveSubmenu('browser')}
                className={`md:col-span-3 lg:col-span-3 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 cursor-pointer transition-colors ${START_THEME_MAP.browser.surfaceClass}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-mono-tabular text-[11px] font-bold ${START_THEME_MAP.browser.indexClass}`}>
                    {START_THEME_MAP.browser.indexNum}
                  </span>
                  <ShieldCheck className="w-4 h-4 text-fuchsia-300 shrink-0" />
                </div>
                <div className="space-y-1.5">
                  <h2 className={`font-display text-sm font-bold ${START_THEME_MAP.browser.titleClass}`}>
                    {tileBrowserSpec.title}
                  </h2>
                  <p className="text-[11px] text-fuchsia-200/80 font-mono-tabular">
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
                          ? 'border-fuchsia-300 bg-fuchsia-500/35 text-white'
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
                          ? 'border-fuchsia-300 bg-fuchsia-500/35 text-white'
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
                  className="h-7 w-full px-2.5 rounded-xs border border-fuchsia-400/60 bg-fuchsia-950/60 hover:bg-fuchsia-900/75 text-xs font-semibold text-fuchsia-100 flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span>浏览器专项配置</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </section>

              {/* TILE 09 · ORANGE TERRACOTTA BLOCK: 系统帮助与快捷键速查 */}
              <section
                onClick={() => setActiveSubmenu('help')}
                className={`md:col-span-3 lg:col-span-3 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 cursor-pointer transition-colors ${START_THEME_MAP.help.surfaceClass}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-mono-tabular text-[11px] font-bold ${START_THEME_MAP.help.indexClass}`}>
                    {START_THEME_MAP.help.indexNum}
                  </span>
                  <HelpCircle className="w-4 h-4 text-orange-300 shrink-0" />
                </div>
                <div className="space-y-1.5">
                  <h2 className={`font-display text-sm font-bold ${START_THEME_MAP.help.titleClass}`}>
                    {tileHelpSpec.title}
                  </h2>
                  <div className="grid grid-cols-2 gap-1 text-[10px] font-mono-tabular text-orange-100/90">
                    <span className="rounded-xs border border-orange-400/30 bg-[#1a0d05]/80 px-1.5 py-0.5 truncate">
                      Tab 换视角
                    </span>
                    <span className="rounded-xs border border-orange-400/30 bg-[#1a0d05]/80 px-1.5 py-0.5 truncate">
                      F4 换布局
                    </span>
                    <span className="rounded-xs border border-orange-400/30 bg-[#1a0d05]/80 px-1.5 py-0.5 truncate">
                      Esc 暂停台
                    </span>
                    <span className="rounded-xs border border-orange-400/30 bg-[#1a0d05]/80 px-1.5 py-0.5 truncate">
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
                  className="h-7 w-full px-2.5 rounded-xs border border-orange-400/60 bg-orange-950/60 hover:bg-orange-900/75 text-xs font-semibold text-orange-100 flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span>查看操作指南</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </section>

              {/* TILE 10 · TEAL JADE BLOCK: 全屏显示 · 常驻版本 v0.1.0 & PWA 安装 */}
              <section
                className={`md:col-span-6 lg:col-span-3 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 transition-colors ${START_THEME_MAP.fullscreen_pwa.surfaceClass}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-mono-tabular text-[11px] font-bold ${START_THEME_MAP.fullscreen_pwa.indexClass}`}>
                    {START_THEME_MAP.fullscreen_pwa.indexNum}
                  </span>
                  <span className="font-mono-tabular text-[11px] font-semibold text-teal-200">
                    Metabolism v{CURRENT_VERSION_INFO.version}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h2 className={`font-display text-sm font-bold ${START_THEME_MAP.fullscreen_pwa.titleClass}`}>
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
                      ? 'border-emerald-300 bg-emerald-500/35 text-white'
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

            {/* Compact Persistent Footer Bar (Always Displays Version & PWA Install) */}
            <footer className="shrink-0 rounded-sm border border-slate-700/70 bg-[#0b1222]/95 px-2.5 sm:px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
              <div className="flex flex-wrap items-center gap-2 font-mono-tabular">
                <span className="text-white font-semibold">
                  Metabolism v{CURRENT_VERSION_INFO.version}
                </span>
                <span className="text-slate-400 hidden sm:inline">
                  · 静默零三维负载开始界面 · 下次更新按 0.1.0 序列递进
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
                  className="text-sky-300 hover:text-sky-200 cursor-pointer whitespace-nowrap transition-colors"
                >
                  管理预设 #{planetConfigForLaunch.seed}
                </button>
                <a
                  href={launchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-slate-300 hover:text-white whitespace-nowrap transition-colors"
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
          <header className="shrink-0 px-3 sm:px-5 py-2 border-b border-slate-800 bg-[#080c16]/95 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                data-testid="submenu-back-btn"
                onClick={() => setActiveSubmenu(null)}
                className="h-8 px-2.5 rounded-xs border border-slate-700 bg-[#0b111e] hover:border-sky-400 text-xs font-medium text-slate-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>返回主界面</span>
              </button>
              <div className="min-w-0 flex items-baseline gap-2">
                <span className="font-mono-tabular text-xs text-sky-400 shrink-0">
                  {submenuMeta[activeSubmenu].num}
                </span>
                <h2 className="font-display text-sm sm:text-base font-semibold text-white truncate">
                  Metabolism · {submenuMeta[activeSubmenu].label}
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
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

              {/* Clean Single-Line Secondary Switcher */}
              <nav className="flex items-center gap-1 p-1 rounded-xs border border-slate-800 bg-[#0b111e] overflow-x-auto">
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
                        ? 'bg-sky-500/20 border border-sky-400/60 text-sky-100'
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
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
                    <div className="flex items-center gap-1 p-1 rounded-xs border border-slate-800 bg-[#0b111e]">
                      <button
                        type="button"
                        data-testid="worlds-tab-saves"
                        onClick={() => {
                          manualTabPickedRef.current = true;
                          setWorldsTab('saves');
                        }}
                        className={`h-7 px-3 rounded-xs text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                          worldsTab === 'saves'
                            ? 'bg-emerald-500/20 border border-emerald-400/60 text-emerald-200'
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
                            ? 'bg-sky-500/20 border border-sky-400/60 text-sky-200'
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
                          className="h-8 px-2.5 rounded-xs border border-sky-500/60 bg-sky-950/45 hover:bg-sky-900/60 text-xs font-medium text-sky-100 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5 shrink-0" />
                          <span>新建星球</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleResetPlanets}
                          className="h-8 px-2.5 rounded-xs border border-slate-700 bg-[#0b111e] hover:border-slate-500 text-xs text-slate-300 flex items-center gap-1 cursor-pointer whitespace-nowrap"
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
                      <div className="rounded-sm border border-slate-800 bg-[#0b111e] p-8 text-center space-y-3">
                        <p className="text-sm text-slate-300">
                          暂无 IndexedDB 本地星球存档
                        </p>
                        <p className="text-xs text-slate-400">
                          请先选择或自定义一颗星球进入三维世界，即可随时手动或自动保存进度。
                        </p>
                        <button
                          type="button"
                          onClick={() => setWorldsTab('presets')}
                          className="h-8 px-4 rounded-xs bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold cursor-pointer"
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
                            className="rounded-sm border border-slate-800 bg-[#0b111e] p-4 flex flex-col justify-between gap-3"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-display text-sm font-semibold text-white truncate">
                                  {s.isAutosave ? '自动 · ' : ''}
                                  {s.name}
                                </span>
                                <span className="font-mono-tabular text-xs text-emerald-300 shrink-0">
                                  #{s.seed}
                                </span>
                              </div>
                              <div className="font-mono-tabular text-xs text-slate-400">
                                R₀={s.radius}m · 流体={s.waterParticles}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {new Date(s.updatedAt).toLocaleString('zh-CN')}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                              <button
                                type="button"
                                disabled={isGenerating}
                                onClick={() => onLoadSaveSlot(s.id)}
                                className="flex-1 h-8 rounded-xs bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold text-xs whitespace-nowrap cursor-pointer"
                              >
                                载入进入
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteSaveSlot(s.id)}
                                className="h-8 w-8 rounded-xs border border-slate-700 hover:border-rose-500/70 text-slate-400 hover:text-rose-300 flex items-center justify-center cursor-pointer"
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
                                ? 'border-sky-400 bg-[#0f192d]'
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
                                    className="w-full h-6 rounded-xs border border-sky-400 bg-[#060912] px-1.5 text-xs font-semibold text-white focus:outline-none"
                                  />
                                ) : (
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="font-display text-sm font-semibold text-white truncate">
                                      {tile.title}
                                    </span>
                                    {tile.pinned && (
                                      <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
                                    )}
                                  </div>
                                )}
                                <div className="font-mono-tabular text-xs text-sky-300 truncate">
                                  #{tile.config.seed} · R={tile.config.radius}m ·{' '}
                                  {fmtVoxelCount(tile.config.voxelRadius)}块
                                </div>
                                <p className="text-[11px] text-slate-400 truncate">
                                  {tile.notes}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-slate-800/80">
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  title="重命名"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedPlanetId(tile.id);
                                    setRenamingId(tile.id);
                                  }}
                                  className="w-7 h-7 rounded-xs border border-slate-800 bg-[#070b14] text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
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
                                  className="w-7 h-7 rounded-xs border border-slate-800 bg-[#070b14] text-slate-400 hover:text-sky-300 flex items-center justify-center cursor-pointer"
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
                                    className="w-7 h-7 rounded-xs border border-slate-800 bg-[#070b14] text-slate-400 hover:text-rose-300 flex items-center justify-center cursor-pointer"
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
                                className="h-7 px-3 rounded-xs bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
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
                  <aside className="lg:col-span-5 rounded-sm border border-slate-800 bg-[#0b111e] p-4 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <PlanetPreviewDisc config={activePlanetTile.config} size={44} />
                          <div className="min-w-0">
                            <h3 className="font-display text-sm font-semibold text-white truncate">
                              {activePlanetTile.title}
                            </h3>
                            <div className="font-mono-tabular text-xs text-sky-300">
                              #{activePlanetTile.config.seed} · R₀={activePlanetTile.config.radius}m
                            </div>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs text-slate-400 mb-1">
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
                            className="flex-1 min-w-0 h-8 rounded-xs border border-slate-700 bg-[#060912] px-2.5 text-xs font-mono-tabular text-white focus:border-sky-400 focus:outline-none"
                          />
                          <button
                            type="button"
                            data-testid="title-random-seed-btn"
                            onClick={handleRandomSeed}
                            className="h-8 px-2.5 rounded-xs border border-slate-700 hover:border-sky-400 text-xs text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <Shuffle className="w-3.5 h-3.5 text-sky-400" />
                            <span>随机</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <label className="flex flex-col gap-1">
                          <span className="text-xs text-slate-400">星球半径 R₀</span>
                          <NumericCadInput
                            value={activePlanetTile.config.radius}
                            minValid={0.05}
                            unit="m"
                            ariaLabel="星球半径"
                            testId="title-radius-input"
                            sliderScale="log"
                            sliderMin={1}
                            sliderMax={20000}
                            onChangeValue={(v) => updateActivePlanetConfig({ radius: v })}
                          />
                        </label>

                        <label className="flex flex-col gap-1">
                          <span className="text-xs text-slate-400">初始水体倍率</span>
                          <NumericCadInput
                            value={activePlanetTile.config.waterFill}
                            minValid={0}
                            unit="x"
                            ariaLabel="初始水体倍率"
                            testId="title-water-input"
                            sliderMin={0}
                            sliderMax={3}
                            sliderStep={0.05}
                            onChangeValue={(v) => updateActivePlanetConfig({ waterFill: v })}
                          />
                        </label>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-300 font-medium">体素分辨率</span>
                          <span className="font-mono-tabular text-slate-400">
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
                          minValid={4}
                          integer
                          unit="块"
                          ariaLabel="体素方块半径"
                          testId="title-voxel-res-input"
                          sliderScale="log"
                          sliderMin={6}
                          sliderMax={500000000}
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
                                  ? 'border-sky-400 bg-sky-950/70 text-sky-200'
                                  : 'border-slate-800 bg-[#070b14] text-slate-400 hover:text-white'
                              }`}
                            >
                              {fmtVoxelCount(res)}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-xs border border-slate-800 bg-[#070b14]">
                        <button
                          type="button"
                          data-testid="toggle-advanced-seed-btn"
                          onClick={() => setAdvancedOpen((v) => !v)}
                          className="w-full px-3 py-2 flex items-center justify-between text-xs text-slate-300 hover:text-white cursor-pointer"
                        >
                          <span>高级地质参数与 TS3 编码</span>
                          {advancedOpen ? (
                            <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                          )}
                        </button>

                        {advancedOpen && (
                          <div className="px-3 pb-3 pt-2 border-t border-slate-800/80 space-y-2.5">
                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <label className="flex flex-col gap-1">
                                <span className="text-[11px] text-slate-400">大陆起伏</span>
                                <NumericCadInput
                                  value={activePlanetTile.config.continentAmp}
                                  sliderMin={0}
                                  sliderMax={8}
                                  sliderStep={0.1}
                                  onChangeValue={(v) =>
                                    updateActivePlanetConfig({ continentAmp: v })
                                  }
                                />
                              </label>
                              <label className="flex flex-col gap-1">
                                <span className="text-[11px] text-slate-400">山脊崎岖</span>
                                <NumericCadInput
                                  value={activePlanetTile.config.ridgeAmp}
                                  sliderMin={0}
                                  sliderMax={8}
                                  sliderStep={0.1}
                                  onChangeValue={(v) =>
                                    updateActivePlanetConfig({ ridgeAmp: v })
                                  }
                                />
                              </label>
                              <label className="flex flex-col gap-1">
                                <span className="text-[11px] text-slate-400">陨石坑数</span>
                                <NumericCadInput
                                  value={activePlanetTile.config.craterCount}
                                  minValid={0}
                                  integer
                                  sliderMin={0}
                                  sliderMax={48}
                                  sliderStep={1}
                                  onChangeValue={(v) =>
                                    updateActivePlanetConfig({ craterCount: v })
                                  }
                                />
                              </label>
                              <label className="flex flex-col gap-1">
                                <span className="text-[11px] text-slate-400">晶矿丰度</span>
                                <NumericCadInput
                                  value={activePlanetTile.config.crystalRichness}
                                  sliderMin={0}
                                  sliderMax={3}
                                  sliderStep={0.05}
                                  onChangeValue={(v) =>
                                    updateActivePlanetConfig({ crystalRichness: v })
                                  }
                                />
                              </label>
                            </div>

                            <div>
                              <label className="block text-[11px] text-slate-400 mb-1">
                                复合种子编码 (TS3)
                              </label>
                              <div className="flex gap-1.5">
                                <input
                                  type="text"
                                  value={codeInput}
                                  onChange={(e) => setCodeInput(e.target.value)}
                                  className="flex-1 min-w-0 h-7 rounded-xs border border-slate-700 bg-[#060912] px-2 text-[11px] font-mono-tabular text-sky-300 focus:border-sky-400 focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={handleApplyCode}
                                  className="h-7 px-2.5 rounded-xs border border-slate-700 hover:border-emerald-400 text-xs text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  解析
                                </button>
                              </div>
                              {codeNotice && (
                                <p className="text-[11px] text-sky-300 mt-1">{codeNotice}</p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2 pt-3 border-t border-slate-800">
                      <button
                        type="button"
                        data-testid="enter-selected-world-btn"
                        disabled={isGenerating}
                        onClick={() => onGenerateAndEnter(activePlanetTile.config)}
                        className="w-full h-10 rounded-xs bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-display font-bold text-sm cursor-pointer whitespace-nowrap transition-colors"
                      >
                        生成并进入三维世界 · #{activePlanetTile.config.seed}
                      </button>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          data-testid="title-enter-companion-btn"
                          disabled={isGenerating}
                          onClick={() => onGenerateAndEnter(activePlanetTile.config, true)}
                          className="h-8 px-2.5 rounded-xs border border-amber-500/60 bg-amber-950/40 hover:bg-amber-900/55 text-xs font-medium text-amber-100 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <BookOpen className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                          <span>陪娃模式进入</span>
                        </button>

                        <a
                          href={launchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-8 px-2.5 rounded-xs border border-slate-700 bg-[#070b14] hover:border-sky-400/70 text-xs text-slate-200 flex items-center justify-center gap-1.5 whitespace-nowrap"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-sky-400 shrink-0" />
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
                className="max-w-4xl mx-auto w-full rounded-sm border border-slate-800 overflow-hidden flex flex-col max-h-[calc(100vh-110px)]"
              >
                {renderSystemSettings ? (
                  renderSystemSettings(() => setActiveSubmenu(null))
                ) : (
                  <div className="p-6 text-sm text-slate-300">
                    系统设置模块已就绪，请从主应用入口打开完整参数台。
                  </div>
                )}
              </div>
            )}

            {activeSubmenu === 'browser' && (
              <TitleBrowserAdaptView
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

            {activeSubmenu === 'help' && <TitleHelpView />}
          </div>
        </div>
      )}
    </div>
  );
};
