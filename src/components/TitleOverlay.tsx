import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  HelpCircle,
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
} from 'lucide-react';
import { CURRENT_VERSION_INFO } from '../engine/appVersion';
import {
  BrowserAdaptConfig,
  BrowserCapabilities,
  DEFAULT_BROWSER_ADAPT_CONFIG,
  detectBrowserCapabilities,
  FullscreenRuntimeMode,
  resolveBrowserAdaptConfig,
} from '../engine/browserAdapt';
import { getUiLayoutLabel, PlayerLocomotionMode, UiLayoutMode } from '../engine/locomotion';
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
  TitleSubmenuId,
} from '../engine/seedTiles';
import {
  decodeSeedCode,
  DEFAULT_SEED_CONFIG,
  encodeSeedCode,
  hashSeedString,
  PlanetSeedConfig,
} from '../engine/voxelPlanet';
import { SandboxConfig } from '../engine/webgpuScene';
import { PlanetPreviewDisc } from './DesktopLiveTileCard';
import { NumericCadInput } from './NumericCadInput';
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

function fmtVoxelCount(v: number): string {
  if (v >= 1e8) return `${Number((v / 1e8).toFixed(1))}亿`;
  if (v >= 1e6) return `${Number((v / 1e6).toFixed(1))}M`;
  if (v >= 1000) return `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k`;
  return String(Math.round(v));
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  saves,
  initialSeedConfig,
  isGenerating,
  config,
  browserCaps,
  uiLayoutMode = 'workstation',
  gravityScale = 1.0,
  qualityTier = 'high',
  iconOnlyMode = false,
  fullscreenMode = 'off',
  onGenerateAndEnter,
  onLoadSaveSlot,
  onDeleteSaveSlot,
  onUpdateConfig,
  renderSystemSettings,
  onToggleIconOnlyMode,
  onToggleFullscreen,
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

  // Saved / preset planet schemes (kept strictly inside Secondary Menu "星球与存档")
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

  useEffect(() => {
    saveSeedTiles(tiles);
  }, [tiles]);

  // Escape key returns from secondary menu back to main launcher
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
        className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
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

      {/* LEVEL 1: CLEAN FOCUSED MAIN LAUNCHER (Zero 3D, Zero Clutter, Curated Architectural Tiles) */}
      {activeSubmenu === null ? (
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto flex flex-col justify-between px-4 sm:px-8 lg:px-12 py-5 sm:py-8">
          {/* Masthead */}
          <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4 pb-4 border-b border-slate-800/70">
            <div className="flex items-center gap-3 min-w-0">
              <svg viewBox="0 0 48 48" className="w-8 h-8 shrink-0" aria-hidden="true">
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
              <div className="min-w-0">
                <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white whitespace-nowrap leading-none">
                  TerraSphere
                </h1>
                <p className="text-xs text-slate-400 mt-1 truncate">
                  三维行星体素沙盒 · 静默零负载主菜单
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0 text-xs text-slate-400">
              {onToggleIconOnlyMode && (
                <button
                  type="button"
                  data-testid="title-icon-only-btn"
                  onClick={onToggleIconOnlyMode}
                  title={iconOnlyMode ? '切换图标与文字显示' : '切换精简无字模式'}
                  className="h-8 px-2.5 rounded-xs border border-slate-800 bg-[#0b111e] hover:border-slate-600 text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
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
                  className="h-8 px-2.5 rounded-xs border border-slate-800 bg-[#0b111e] hover:border-sky-400/70 text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  {!iconOnlyMode && <span>分享</span>}
                </button>
              )}
            </div>
          </header>

          {/* Center Curated Tile Composition */}
          <div className="max-w-5xl w-full mx-auto my-auto py-6">
            <div
              data-testid="main-tile-mosaic"
              className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
            >
              {/* 01 · Primary Focal Tile: 星球存档 · 开始游戏 (Opens Secondary Menu) */}
              <article
                onClick={() => setActiveSubmenu('worlds')}
                className="lg:col-span-6 group relative rounded-sm border border-sky-400/35 bg-[#0b1221] hover:bg-[#0f182c] hover:border-sky-400/80 p-6 sm:p-7 flex flex-col justify-between gap-6 cursor-pointer transition-[background-color,border-color] duration-150"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <span className="font-mono-tabular text-xs font-semibold text-sky-400 block">
                      {tileWorldSpec.indexNum}
                    </span>
                    <div className="text-xs text-slate-400">
                      存档 {saves.length} 份 · 星系预设 {planetTiles.length} 颗
                    </div>
                  </div>
                  <div className="relative shrink-0 flex items-center justify-center w-24 h-24 sm:w-28 sm:h-28">
                    <svg
                      viewBox="0 0 112 112"
                      className="absolute inset-0 w-full h-full text-sky-400/30 transition-transform duration-300 group-hover:rotate-12 motion-reduce:transition-none"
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
                        stroke="rgba(245, 158, 11, 0.35)"
                        strokeWidth="1"
                      />
                      <line x1="56" y1="2" x2="56" y2="12" stroke="#38bdf8" strokeWidth="1.2" />
                      <line x1="56" y1="100" x2="56" y2="110" stroke="#38bdf8" strokeWidth="1.2" />
                      <line x1="2" y1="56" x2="12" y2="56" stroke="#38bdf8" strokeWidth="1.2" />
                      <line x1="100" y1="56" x2="110" y2="56" stroke="#38bdf8" strokeWidth="1.2" />
                    </svg>
                    <PlanetPreviewDisc config={planetConfigForLaunch} size={68} />
                  </div>
                </div>

                <div className="space-y-2">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                    {tileWorldSpec.title}
                  </h2>
                  <p className="text-sm text-slate-300 leading-relaxed max-w-md">
                    {latestSave
                      ? `最近存档「${latestSave.name}」(#${latestSave.seed}) · 进入二级菜单挑选星球、编辑种子或读取进度`
                      : tileWorldSpec.subtitle}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2.5">
                  <button
                    type="button"
                    data-testid="main-tile-worlds"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveSubmenu('worlds');
                    }}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-sky-300 group-hover:text-sky-200 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-xs"
                  >
                    <span>打开星球与存档菜单</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1" />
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
                      className="h-8 px-3 rounded-xs bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                      <span>续玩最近存档</span>
                    </button>
                  )}
                </div>
              </article>

              {/* 02-05 · Right 2x2 Essential System & Utility Tiles */}
              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 02 · 系统设置 */}
                <button
                  type="button"
                  data-testid="main-tile-settings"
                  onClick={() => setActiveSubmenu('settings')}
                  className="group rounded-sm border border-slate-800 bg-[#0b111e] hover:bg-[#10182b] hover:border-slate-600 p-5 flex flex-col justify-between gap-5 text-left cursor-pointer transition-[background-color,border-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="font-mono-tabular text-xs font-semibold text-slate-400">
                      {tileSettingsSpec.indexNum}
                    </span>
                    <SlidersHorizontal className="w-4 h-4 text-sky-400 shrink-0" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="font-display text-lg font-semibold text-white">
                      {tileSettingsSpec.title}
                    </h2>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {gravityScale}g · {getUiLayoutLabel(uiLayoutMode)} ·{' '}
                      {qualityLabelMap[qualityTier]}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-300 group-hover:text-white pt-3 border-t border-slate-800/70 w-full">
                    <span>打开设置面板</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </button>

                {/* 03 · 浏览器专项适配 */}
                <button
                  type="button"
                  data-testid="main-tile-browser"
                  onClick={() => setActiveSubmenu('browser')}
                  className="group rounded-sm border border-slate-800 bg-[#0b111e] hover:bg-[#10182b] hover:border-cyan-500/60 p-5 flex flex-col justify-between gap-5 text-left cursor-pointer transition-[background-color,border-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="font-mono-tabular text-xs font-semibold text-slate-400">
                      {tileBrowserSpec.indexNum}
                    </span>
                    <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="font-display text-lg font-semibold text-white">
                      {tileBrowserSpec.title}
                    </h2>
                    <p className="text-xs text-slate-400 leading-relaxed font-mono-tabular">
                      {containerShort} · {enabledAdaptCount}/7 项防干扰生效
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-300 group-hover:text-white pt-3 border-t border-slate-800/70 w-full">
                    <span>浏览器专项配置</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </button>

                {/* 04 · 系统帮助 */}
                <button
                  type="button"
                  data-testid="main-tile-help"
                  onClick={() => setActiveSubmenu('help')}
                  className="group rounded-sm border border-slate-800 bg-[#0b111e] hover:bg-[#10182b] hover:border-slate-600 p-5 flex flex-col justify-between gap-5 text-left cursor-pointer transition-[background-color,border-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="font-mono-tabular text-xs font-semibold text-slate-400">
                      {tileHelpSpec.indexNum}
                    </span>
                    <HelpCircle className="w-4 h-4 text-amber-400 shrink-0" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="font-display text-lg font-semibold text-white">
                      {tileHelpSpec.title}
                    </h2>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      相机视角 · 径向流畅拖拽 · 工具快捷键
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-300 group-hover:text-white pt-3 border-t border-slate-800/70 w-full">
                    <span>查看操作手册</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </button>

                {/* 05 · 全屏显示 */}
                <button
                  type="button"
                  data-testid="title-fullscreen-btn"
                  onClick={() => onToggleFullscreen?.()}
                  className={`group rounded-sm border p-5 flex flex-col justify-between gap-5 text-left cursor-pointer transition-[background-color,border-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    fullscreenMode !== 'off'
                      ? 'border-emerald-400/70 bg-emerald-950/35 hover:bg-emerald-950/55'
                      : 'border-slate-800 bg-[#0b111e] hover:bg-[#10182b] hover:border-emerald-500/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="font-mono-tabular text-xs font-semibold text-slate-400">
                      {tileFullscreenSpec.indexNum}
                    </span>
                    {fullscreenMode !== 'off' ? (
                      <Minimize2 className="w-4 h-4 text-emerald-300 shrink-0" />
                    ) : (
                      <Maximize2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="font-display text-lg font-semibold text-white">
                      {fullscreenMode !== 'off' ? '退出全屏模式' : tileFullscreenSpec.title}
                    </h2>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {fullscreenMode === 'native'
                        ? '当前处于浏览器原生全屏'
                        : fullscreenMode === 'software'
                          ? '当前处于强制沉浸全屏视口'
                          : '支持原生及 Edge/iOS 强制视口接管'}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-300 group-hover:text-white pt-3 border-t border-slate-800/70 w-full">
                    <span>{fullscreenMode !== 'off' ? '点击恢复窗口' : '点击立即全屏'}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Quiet Minimal Footer */}
          <footer className="max-w-5xl w-full mx-auto pt-4 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
            <span className="font-mono-tabular">
              TerraSphere v{CURRENT_VERSION_INFO.version} · 仅加载纯磁贴界面（无后台三维渲染负载）
            </span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  setWorldsTab('presets');
                  setActiveSubmenu('worlds');
                }}
                className="text-slate-300 hover:text-sky-300 cursor-pointer whitespace-nowrap transition-colors"
              >
                快速启动预设星球 #{planetConfigForLaunch.seed}
              </button>
              <a
                href={launchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-slate-400 hover:text-white whitespace-nowrap transition-colors"
              >
                <ExternalLink className="w-3 h-3 shrink-0" />
                <span>新标签页</span>
              </a>
            </div>
          </footer>
        </div>
      ) : (
        /* LEVEL 2: DEDICATED SECONDARY MENU WORKSPACE */
        <div className="relative z-10 flex-1 min-h-0 flex flex-col overflow-hidden">
          {/* Secondary Navigation Header */}
          <header className="shrink-0 px-4 sm:px-8 py-3 border-b border-slate-800 bg-[#080c16]/95 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                data-testid="submenu-back-btn"
                onClick={() => setActiveSubmenu(null)}
                className="h-8 px-3 rounded-xs border border-slate-700 bg-[#0b111e] hover:border-sky-400 text-xs font-medium text-slate-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>返回主界面</span>
              </button>
              <div className="min-w-0 flex items-baseline gap-2">
                <span className="font-mono-tabular text-xs text-sky-400 shrink-0">
                  {submenuMeta[activeSubmenu].num}
                </span>
                <h2 className="font-display text-sm sm:text-base font-semibold text-white truncate">
                  {submenuMeta[activeSubmenu].label}
                </h2>
              </div>
            </div>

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
                  className={`h-7 px-3 rounded-xs text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    activeSubmenu === item.id
                      ? 'bg-sky-500/20 border border-sky-400/60 text-sky-100'
                      : 'border border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </header>

          {/* Secondary View Body */}
          <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-8 py-5">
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
