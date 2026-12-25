import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Compass,
  Cpu,
  Droplets,
  HelpCircle,
  Maximize2,
  Minimize2,
  Orbit,
  Play,
  Radar,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { CURRENT_VERSION_INFO } from '../engine/appVersion';
import {
  getUiLayoutLabel,
  LOCOMOTION_MODES,
  UI_LAYOUT_MODE_META,
} from '../engine/locomotion';
import { RenderQualityPreset } from '../engine/renderQuality';
import {
  MAIN_LAUNCHER_TILE_SPECS,
  TitleAppearanceMode,
} from '../engine/seedTiles';
import { CameraMode } from '../engine/webgpuScene';
import {
  PLANET_PREVIEW_ALGORITHMS,
  PLANET_SEED_PARAM_LIMITS,
  PlanetPreviewAlgorithmId,
} from '../engine/voxelPlanet';
import { PlanetPreviewDisc } from './DesktopLiveTileCard';
import { InteractivePlanetGlobeModel } from './InteractivePlanetGlobeModel';
import { NumericCadInput } from './NumericCadInput';
import {
  GalaxyLayerFilter,
  ProceduralGalaxyCanvas,
} from './ProceduralGalaxyCanvas';
import {
  loadScifiCareerSave,
  saveScifiCareerSave,
  ScifiArcadeGameId,
  ScifiCareerSave,
  ScifiViewportRenderMode,
} from '../engine/scifiToys';
import {
  ScifiArcadeDeck,
  ScifiMiniComputer,
  ScifiTelemetryDashboard,
} from './ScifiCommandToys';
import type { TitleUiStyleRenderProps } from './TitleUiStyleViews';

const QUICK_GRAVITY = [0, 0.16, 0.38, 1.0, 2.5] as const;
const QUICK_QUALITY: ReadonlyArray<{ id: RenderQualityPreset; label: string }> = [
  { id: 'performance', label: '性能' },
  { id: 'balanced', label: '均衡' },
  { id: 'high', label: '高画质' },
  { id: 'cinematic', label: '电影' },
  { id: 'offline_raytraced', label: '光追' },
];
const QUICK_CAMERAS: ReadonlyArray<{ id: CameraMode; label: string }> = [
  { id: 'explorer', label: '探索' },
  { id: 'firstPerson', label: '第一人称' },
  { id: 'orbit', label: '轨道' },
  { id: 'compoundEye', label: '生物复眼' },
];


function fmtVoxelCountCompact(v: number): string {
  if (v >= 1e8) return `${Number((v / 1e8).toFixed(1))}亿`;
  if (v >= 1e6) return `${Number((v / 1e6).toFixed(1))}M`;
  if (v >= 1000) return `${(v / 1000).toFixed(0)}k`;
  return String(Math.round(v));
}

export interface TitleUiStyleCosmicProps
  extends Omit<TitleUiStyleRenderProps, 'mode'> {
  mode:
    | 'constructivism'
    | 'scifi_command'
    | 'spore_galaxy'
    | 'planetary_atlas'
    | 'astronomical_codex';
  appearanceMode: TitleAppearanceMode;
}

export const TitleUiStyleViewsCosmic: React.FC<TitleUiStyleCosmicProps> = ({
  mode,
  appearanceMode,
  dockSide = 'top',
  saves,
  planetTiles,
  activePlanetTile,
  planetConfigForLaunch,
  latestSave,
  seedText,
  isGenerating,
  uiLayoutMode,
  locomotionMode,
  gravityScale,
  playerScale,
  qualityTier,
  qualityLabel,
  activeCameraMode,
  gpuBackendName,
  containerShort,
  enabledAdaptCount,
  fullscreenMode,
  onSelectPlanetTile,
  onChangeSeedText,
  onRandomSeed,
  onUpdatePlanetConfig,
  onGenerateAndEnter,
  onLoadSaveSlot,
  onOpenSubmenu,
  onChangeUiLayoutMode,
  onChangeLocomotionMode,
  onChangeGravityScale,
  onChangePlayerScale,
  onChangeQualityTier,
  onUpdateConfig,
  onToggleFullscreen,
  simplifyPrimaryTile = false,
}) => {
  const isLight = appearanceMode === 'light';
  const isRightDock = dockSide === 'right';
  const isLeftDock = dockSide === 'left';
  const edgeMarginCls = isRightDock ? 'ml-auto mr-0' : isLeftDock ? 'mr-auto ml-0' : 'mx-auto';
  const [galaxyFilter, setGalaxyFilter] = useState<GalaxyLayerFilter>('all_arms');
  const [previewAlgorithm, setPreviewAlgorithm] = useState<PlanetPreviewAlgorithmId>('tectonic_pbr');
  const [isPlanetExpanded70, setIsPlanetExpanded70] = useState<boolean>(false);
  const [scifiActiveTech, setScifiActiveTech] = useState<ScifiViewportRenderMode>('fused');
  const [scifiActiveGame, setScifiActiveGame] = useState<ScifiArcadeGameId>('fused_2d');
  const [scifiGameScore, setScifiGameScore] = useState<number>(0);
  const [scifiGameLaunchSeq, setScifiGameLaunchSeq] = useState<number>(0);
  const [scifiHangarSeq, setScifiHangarSeq] = useState<number>(0);
  const [scifiNovaSeq, setScifiNovaSeq] = useState<number>(0);
  const [scifiCareer, setScifiCareer] = useState<ScifiCareerSave>(() => loadScifiCareerSave());
  const updateScifiCareer = React.useCallback(
    (updater: (prev: ScifiCareerSave) => ScifiCareerSave) => {
      setScifiCareer((prev) => {
        const next = updater(prev);
        saveScifiCareerSave(next);
        return next;
      });
    },
    [],
  );
  const [expandedViewport, setExpandedViewport] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  useEffect(() => {
    if (!isPlanetExpanded70) return;
    const updateDims = () => {
      setExpandedViewport({
        width: window.innerWidth || 1280,
        height: window.innerHeight || 800,
      });
    };
    updateDims();
    window.addEventListener('resize', updateDims);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsPlanetExpanded70(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('resize', updateDims);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isPlanetExpanded70]);

  const worldSpec = MAIN_LAUNCHER_TILE_SPECS[0];
  const settingsSpec = MAIN_LAUNCHER_TILE_SPECS[1];
  const browserSpec = MAIN_LAUNCHER_TILE_SPECS[2];
  const helpSpec = MAIN_LAUNCHER_TILE_SPECS[3];


  /* 6. CONSTRUCTIVISM (构成主义 · 支持白天米白海报 / 黑夜赤墨版画) */
  if (mode === 'constructivism') {
    return (
      <div
        data-testid="main-tile-mosaic"
        data-dock={dockSide}
        className={`flex-1 min-h-0 flex items-center ${isRightDock ? 'justify-end' : isLeftDock ? 'justify-start' : 'justify-center'} py-1 ${
          isLight ? 'text-neutral-950' : 'text-[#faf6ec]'
        }`}
      >
        <div className={`max-w-6xl w-full ${edgeMarginCls} grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch`}>
          {/* Structural Constructivist Poster Block */}
          <section
            data-scrub-section="01·构成实验室"
            data-tile-primary="true"
            data-tile-simplified={simplifyPrimaryTile ? 'true' : undefined}
            className={`lg:col-span-7 ${isRightDock ? 'lg:order-2' : ''} border-2 flex flex-col justify-between overflow-hidden ${
              isLight
                ? 'border-neutral-950 bg-[#f6f1e4] shadow-[5px_5px_0_#111111]'
                : 'border-[#faf6ec]/75 bg-[#1b1514] shadow-[5px_5px_0_#b91c1c]'
            }`}
          >
            {simplifyPrimaryTile ? (
              <>
                <div
                  className={`grid grid-cols-12 border-b-2 ${
                    isLight ? 'border-neutral-950' : 'border-[#faf6ec]/75'
                  }`}
                >
                  <div className="col-span-12 sm:col-span-9 bg-[#b91c1c] text-[#faf6ec] px-3.5 py-2.5 flex items-center gap-2.5 min-w-0">
                    <span
                      data-jump-left-anchor="true"
                      className="font-mono-tabular text-sm font-black inline-block px-2 py-0.5 rounded-xs border border-amber-200/90 bg-neutral-950/70 text-amber-200 shrink-0"
                    >
                      01
                    </span>
                    <h2 className="font-display text-2xl sm:text-3xl font-black tracking-tight leading-none truncate">
                      {activePlanetTile?.title ?? worldSpec.title}
                    </h2>
                  </div>
                  <div className="hidden sm:flex col-span-3 bg-neutral-950 text-[#faf6ec] px-2 py-1.5 items-center justify-center relative overflow-hidden">
                    <svg
                      viewBox="0 0 110 80"
                      className="absolute inset-0 w-full h-full pointer-events-none opacity-80"
                      aria-hidden="true"
                    >
                      <polygon points="0,80 110,12 110,80" fill="#d97706" fillOpacity="0.28" />
                      <line x1="6" y1="74" x2="104" y2="6" stroke="#b91c1c" strokeWidth="3" />
                    </svg>
                    <div className="relative z-10">
                      <PlanetPreviewDisc config={planetConfigForLaunch} size={40} />
                    </div>
                  </div>
                </div>

                <div
                  className={`px-3 py-2 flex flex-wrap items-center justify-between gap-2 ${
                    isRightDock ? 'flex-row-reverse' : ''
                  } ${
                    isLight
                      ? 'bg-[#e5decb] border-neutral-950'
                      : 'bg-[#120d0c] border-[#faf6ec]/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={() => onGenerateAndEnter(planetConfigForLaunch)}
                      className="h-10 px-4 border-2 border-neutral-950 bg-[#b91c1c] hover:bg-[#991b1b] text-white font-black text-sm flex items-center gap-1.5 cursor-pointer shadow-[2px_2px_0_#111111]"
                    >
                      <Play className="w-4 h-4 fill-current shrink-0" />
                      <span>进入 #{planetConfigForLaunch.seed}</span>
                    </button>
                    {latestSave && (
                      <button
                        type="button"
                        data-testid="main-quick-continue-btn"
                        disabled={isGenerating}
                        onClick={() => onLoadSaveSlot(latestSave.id)}
                        className="h-10 px-3.5 border-2 border-neutral-950 bg-[#15803d] hover:bg-[#166534] text-white font-bold text-sm flex items-center gap-1 cursor-pointer shadow-[2px_2px_0_#111111]"
                      >
                        <Play className="w-4 h-4 fill-current shrink-0" />
                        <span>继续</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    data-testid="main-tile-worlds"
                    onClick={() => onOpenSubmenu('worlds')}
                    className={`h-10 px-3.5 border-2 font-bold text-sm flex items-center gap-1 cursor-pointer transition-colors ${
                      isLight
                        ? 'border-neutral-950 bg-white hover:bg-neutral-950 hover:text-white text-neutral-950'
                        : 'border-white/75 bg-[#271e1c] hover:bg-white hover:text-neutral-950 text-[#faf6ec]'
                    }`}
                  >
                    <span>档案</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              </>
            ) : (
              <>
                {/* Top Crimson & Black Structural Banner */}
                <div
                  className={`grid grid-cols-12 border-b-2 ${
                    isLight ? 'border-neutral-950' : 'border-[#faf6ec]/75'
                  }`}
                >
                  <div className="col-span-8 bg-[#b91c1c] text-[#faf6ec] px-4 py-3 flex flex-col justify-between">
                    <div className="flex items-center gap-2 font-mono-tabular text-[11px] tracking-widest uppercase text-amber-200">
                      <span
                        data-jump-left-anchor="true"
                        className="font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border border-amber-200/80 bg-neutral-950/60 text-amber-200 shrink-0 tracking-normal"
                      >
                        01
                      </span>
                      <span>构成体素实验室 // METABOLISM</span>
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl font-black tracking-tight leading-none mt-1">
                      {activePlanetTile?.title ?? worldSpec.title}
                    </h2>
                  </div>
                  <div className="col-span-4 bg-neutral-950 text-[#faf6ec] px-3 py-2 flex items-center justify-center relative overflow-hidden">
                    <svg
                      viewBox="0 0 110 80"
                      className="absolute inset-0 w-full h-full pointer-events-none opacity-85"
                      aria-hidden="true"
                    >
                      <polygon points="0,80 110,12 110,80" fill="#d97706" fillOpacity="0.28" />
                      <line x1="6" y1="74" x2="104" y2="6" stroke="#b91c1c" strokeWidth="3" />
                      <circle cx="55" cy="40" r="30" fill="none" stroke="#f6f1e4" strokeWidth="1.2" strokeDasharray="4 3" />
                    </svg>
                    <div className="relative z-10">
                      <PlanetPreviewDisc config={planetConfigForLaunch} size={56} />
                    </div>
                  </div>
                </div>

                {/* Middle Structural Parameters & Presets */}
                <div className="p-4 space-y-3 flex-1">
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 pb-2 border-b ${
                      isLight ? 'border-neutral-900/25' : 'border-white/20'
                    }`}
                  >
                    <span className={`text-xs font-bold ${isLight ? 'text-neutral-800' : 'text-amber-100'}`}>
                      {latestSave
                        ? `最新档案：「${latestSave.name}」(#${latestSave.seed})`
                        : activePlanetTile?.notes || worldSpec.subtitle}
                    </span>
                    <span
                      className={`font-mono-tabular text-[11px] font-bold px-2 py-0.5 ${
                        isLight ? 'bg-neutral-950 text-amber-300' : 'bg-[#b91c1c] text-white'
                      }`}
                    >
                      存档 {saves.length} · 预设 {planetTiles.length}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {planetTiles.slice(0, 5).map((pt, idx) => (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => onSelectPlanetTile(pt.id)}
                        className={`h-7 px-2.5 border-2 text-xs font-bold cursor-pointer transition-colors ${
                          pt.id === activePlanetTile?.id
                            ? isLight
                              ? 'border-neutral-950 bg-neutral-950 text-[#faf6ec]'
                              : 'border-amber-300 bg-amber-400 text-neutral-950'
                            : isLight
                              ? 'border-neutral-950 bg-white text-neutral-950 hover:bg-amber-200'
                              : 'border-white/40 bg-[#271e1c] text-[#faf6ec] hover:border-amber-300'
                        }`}
                      >
                        0{idx + 1} · {pt.title}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <div className="sm:col-span-8 flex items-center gap-1.5">
                      <span
                        className={`h-8 px-2 font-mono-tabular text-xs font-bold flex items-center ${
                          isLight ? 'bg-neutral-950 text-white' : 'bg-[#b91c1c] text-white'
                        }`}
                      >
                        SEED
                      </span>
                      <input
                        type="text"
                        aria-label="主种子"
                        value={seedText}
                        onChange={(e) => onChangeSeedText(e.target.value)}
                        className={`flex-1 min-w-0 h-8 border-2 px-2.5 text-xs font-mono-tabular focus:outline-none ${
                          isLight
                            ? 'border-neutral-950 bg-white text-neutral-950'
                            : 'border-white/50 bg-[#120d0c] text-amber-100'
                        }`}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={onRandomSeed}
                      className="sm:col-span-4 h-8 px-3 border-2 border-neutral-950 bg-[#d97706] hover:bg-[#b45309] text-white font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      <span>随机重铸</span>
                    </button>
                  </div>
                </div>

                {/* Bottom Bold Action Wedge Bar */}
                <div
                  className={`px-4 py-3 border-t-2 flex flex-wrap items-center justify-between gap-2 ${
                    isRightDock ? 'flex-row-reverse' : ''
                  } ${
                    isLight
                      ? 'bg-[#e5decb] border-neutral-950'
                      : 'bg-[#120d0c] border-[#faf6ec]/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={() => onGenerateAndEnter(planetConfigForLaunch)}
                      className="h-9 px-4 border-2 border-neutral-950 bg-[#b91c1c] hover:bg-[#991b1b] text-white font-black text-xs flex items-center gap-1.5 cursor-pointer shadow-[2px_2px_0_#111111]"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>构筑进入 #{planetConfigForLaunch.seed}</span>
                    </button>
                    {latestSave && (
                      <button
                        type="button"
                        data-testid="main-quick-continue-btn"
                        disabled={isGenerating}
                        onClick={() => onLoadSaveSlot(latestSave.id)}
                        className="h-9 px-3 border-2 border-neutral-950 bg-[#15803d] hover:bg-[#166534] text-white font-bold text-xs flex items-center gap-1 cursor-pointer shadow-[2px_2px_0_#111111]"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>继续存档</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    data-testid="main-tile-worlds"
                    onClick={() => onOpenSubmenu('worlds')}
                    className={`h-9 px-3 border-2 font-bold text-xs flex items-center gap-1 cursor-pointer transition-colors ${
                      isLight
                        ? 'border-neutral-950 bg-white hover:bg-neutral-950 hover:text-white text-neutral-950'
                        : 'border-white/70 bg-[#271e1c] hover:bg-white hover:text-neutral-950 text-[#faf6ec]'
                    }`}
                  >
                    <span>存档档案</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            )}
          </section>

          {/* 4 Interlocking Constructivist Modules */}
          <div className={`lg:col-span-5 ${isRightDock ? 'lg:order-1' : ''} grid grid-cols-1 sm:grid-cols-2 gap-2.5`}>
            <button
              type="button"
              data-testid="main-tile-settings"
              data-scrub-section="02·系统设置"
              onClick={() => onOpenSubmenu('settings')}
              className="border-2 border-neutral-950 bg-[#f59e0b] hover:bg-[#fbbf24] text-neutral-950 p-4 shadow-[4px_4px_0_#111111] flex flex-col justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-center justify-between font-mono-tabular text-xs font-black">
                <span className="flex items-center gap-1.5">
                  <span
                    data-jump-left-anchor="true"
                    className="font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border-2 border-neutral-950 bg-amber-100 text-neutral-950 shrink-0"
                  >
                    02
                  </span>
                  <span>II // SETTINGS</span>
                </span>
                <SlidersHorizontal className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-display text-lg font-black">{settingsSpec.title}</h3>
                <p className="text-xs font-medium text-neutral-900 mt-1">
                  {gravityScale}g · {getUiLayoutLabel(uiLayoutMode)} · {qualityLabel}
                </p>
              </div>
              <div className="pt-2 border-t-2 border-neutral-950/30 flex items-center justify-between text-xs font-bold">
                <span>标定矩阵</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>

            <button
              type="button"
              data-testid="main-tile-browser"
              data-scrub-section="03·网页适配"
              onClick={() => onOpenSubmenu('browser')}
              className="border-2 border-neutral-950 bg-[#1e3a8a] hover:bg-[#1e40af] text-white p-4 shadow-[4px_4px_0_#111111] flex flex-col justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-center justify-between font-mono-tabular text-xs font-bold text-sky-200">
                <span className="flex items-center gap-1.5">
                  <span
                    data-jump-left-anchor="true"
                    className="font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border border-sky-200/80 bg-blue-950 text-sky-100 shrink-0"
                  >
                    03
                  </span>
                  <span>III // ADAPT</span>
                </span>
                <ShieldCheck className="w-4 h-4 text-sky-200" />
              </div>
              <div>
                <h3 className="font-display text-lg font-black">{browserSpec.title}</h3>
                <p className="text-xs text-blue-100 mt-1 font-mono-tabular">
                  {containerShort} · {enabledAdaptCount}/7 启用
                </p>
              </div>
              <div className="pt-2 border-t border-white/30 flex items-center justify-between text-xs font-bold text-blue-100">
                <span>容器适配</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>

            <button
              type="button"
              data-testid="main-tile-help"
              data-scrub-section="04·帮助手册"
              onClick={() => onOpenSubmenu('help')}
              className={`border-2 p-4 shadow-[4px_4px_0_#b91c1c] flex flex-col justify-between gap-3 text-left cursor-pointer ${
                isLight
                  ? 'border-neutral-950 bg-[#faf6ec] hover:bg-white text-neutral-950'
                  : 'border-white/60 bg-[#28201e] hover:bg-[#352a27] text-[#faf6ec]'
              }`}
            >
              <div className="flex items-center justify-between font-mono-tabular text-xs font-black text-[#ef4444]">
                <span className="flex items-center gap-1.5">
                  <span
                    data-jump-left-anchor="true"
                    className="font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border border-red-400/80 bg-red-950/60 text-red-200 shrink-0"
                  >
                    04
                  </span>
                  <span>IV // MANUAL</span>
                </span>
                <HelpCircle className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-display text-lg font-black">{helpSpec.title}</h3>
                <p className={`text-xs mt-1 font-medium ${isLight ? 'text-neutral-700' : 'text-amber-100/80'}`}>
                  多视口 · 径向面板 · 热键
                </p>
              </div>
              <div className={`pt-2 border-t-2 flex items-center justify-between text-xs font-bold ${isLight ? 'border-neutral-950/20' : 'border-white/20'}`}>
                <span>打开说明</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>

            <button
              type="button"
              data-testid="title-fullscreen-btn"
              data-scrub-section="05·全屏视口"
              onClick={() => onToggleFullscreen?.()}
              className="border-2 border-neutral-950 bg-neutral-950 hover:bg-neutral-900 text-[#faf6ec] p-4 shadow-[4px_4px_0_#d97706] flex flex-col justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-center justify-between font-mono-tabular text-xs font-bold text-amber-300">
                <span className="flex items-center gap-1.5">
                  <span
                    data-jump-left-anchor="true"
                    className="font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border border-amber-300/70 bg-amber-950/60 text-amber-200 shrink-0"
                  >
                    05
                  </span>
                  <span>V // VIEWPORT</span>
                </span>
                {fullscreenMode !== 'off' ? (
                  <Minimize2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Maximize2 className="w-4 h-4 text-amber-300" />
                )}
              </div>
              <div>
                <h3 className="font-display text-lg font-black">
                  {fullscreenMode !== 'off' ? '退出全屏' : '全屏视口'}
                </h3>
                <p className="text-xs text-neutral-300 mt-1 font-mono-tabular">
                  {gpuBackendName} · v{CURRENT_VERSION_INFO.version}
                </p>
              </div>
              <div className="pt-2 border-t border-white/20 flex items-center justify-between text-xs font-bold text-amber-200">
                <span>{fullscreenMode !== 'off' ? '恢复窗口' : '切换沉浸'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* 7. SCI-FI COMMAND (科幻主义 · 支持白天洁净科研桥 / 黑夜星舰战情台) */
  if (mode === 'scifi_command') {
    const camLabel =
      QUICK_CAMERAS.find((c) => c.id === activeCameraMode)?.label ?? activeCameraMode;
    return (
      <div
        data-testid="main-tile-mosaic"
        data-dock={dockSide}
        className={`flex-1 min-h-0 flex flex-col justify-center py-1 ${
          isLight ? 'text-slate-950' : 'text-cyan-50'
        }`}
      >
        <div className={`max-w-7xl w-full ${edgeMarginCls} flex flex-col gap-2`}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-stretch">
          {/* Main Starship Tactical Deck (8 cols) */}
          <section
            data-scrub-section="01·战情指挥台"
            className={`lg:col-span-8 ${isRightDock ? 'lg:order-2' : ''} rounded-xs border p-4 flex flex-col justify-between gap-3 relative ${
              isLight
                ? 'border-sky-600/60 bg-white/95 shadow-[0_8px_28px_rgba(2,132,199,0.12)]'
                : 'border-cyan-400/50 bg-[#04101d]/95 shadow-[inset_0_0_24px_rgba(6,182,212,0.12)]'
            }`}
          >
            <div
              className={`flex flex-wrap items-center justify-between gap-3 border-b pb-3 ${
                isRightDock ? 'flex-row-reverse text-right' : ''
              } ${
                isLight ? 'border-sky-200' : 'border-cyan-500/30'
              }`}
            >
              <div className="space-y-1">
                <div
                  className={`flex items-center gap-2 font-mono-tabular text-[11px] ${
                    isLight ? 'text-sky-700 font-semibold' : 'text-cyan-300'
                  }`}
                >
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      isLight
                        ? 'bg-sky-100 text-sky-900 border-sky-400'
                        : 'bg-cyan-950/80 text-cyan-200 border-cyan-400/60'
                    }`}
                  >
                    01
                  </span>
                  <Radar className="w-3.5 h-3.5 shrink-0" />
                  <span>FLEET BRIDGE // {gpuBackendName} · 存档 {saves.length} · 目标 #{planetConfigForLaunch.seed}</span>
                </div>
                <h2 className={`font-display text-xl sm:text-2xl font-bold tracking-wide ${isLight ? 'text-slate-950' : 'text-white'}`}>
                  {activePlanetTile?.title ?? worldSpec.title}
                </h2>
                <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-cyan-200/75'}`}>
                  {latestSave
                    ? `休眠舱存档「${latestSave.name}」待命 · 当前视角 ${camLabel}`
                    : activePlanetTile?.notes || worldSpec.subtitle}
                </p>
              </div>

              {/* 2D SVG Tactical Radar Ring around Planet Disc */}
              <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
                <svg
                  viewBox="0 0 120 120"
                  className={`absolute inset-0 w-full h-full ${isLight ? 'text-sky-600/70' : 'text-cyan-400/55'}`}
                  aria-hidden="true"
                >
                  <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="6 3" />
                  <circle cx="60" cy="60" r="46" fill="none" stroke="#d97706" strokeOpacity="0.45" strokeWidth="1" />
                  <line x1="60" y1="2" x2="60" y2="14" stroke="currentColor" strokeWidth="1.6" />
                  <line x1="60" y1="106" x2="60" y2="118" stroke="currentColor" strokeWidth="1.6" />
                  <line x1="2" y1="60" x2="14" y2="60" stroke="currentColor" strokeWidth="1.6" />
                  <line x1="106" y1="60" x2="118" y2="60" stroke="currentColor" strokeWidth="1.6" />
                  <path d="M60 60 L102 28" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.2" />
                </svg>
                <PlanetPreviewDisc config={planetConfigForLaunch} size={68} />
              </div>
            </div>

            {/* Tactical Presets & Telemetry Matrix */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <div className="md:col-span-7 space-y-2">
                <div className="flex flex-wrap gap-1">
                  {planetTiles.slice(0, 5).map((pt) => (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => onSelectPlanetTile(pt.id)}
                      className={`h-6 px-2.5 border text-[11px] font-mono-tabular cursor-pointer transition-colors ${
                        pt.id === activePlanetTile?.id
                          ? isLight
                            ? 'border-sky-700 bg-sky-600 text-white font-bold'
                            : 'border-cyan-300 bg-cyan-500/25 text-white font-bold'
                          : isLight
                            ? 'border-sky-300 bg-sky-50 text-sky-900 hover:border-sky-600'
                            : 'border-cyan-500/30 bg-[#07182b] text-cyan-200/80 hover:border-cyan-300/60'
                      }`}
                    >
                      {pt.title}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    aria-label="主种子"
                    value={seedText}
                    onChange={(e) => onChangeSeedText(e.target.value)}
                    className={`flex-1 min-w-0 h-8 border px-2.5 text-xs font-mono-tabular focus:outline-none ${
                      isLight
                        ? 'border-sky-400 bg-sky-50 text-slate-950 focus:border-sky-700'
                        : 'border-cyan-400/50 bg-[#020914] text-cyan-100 focus:border-cyan-300'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={onRandomSeed}
                    className={`h-8 px-2.5 border text-xs font-mono-tabular flex items-center gap-1 cursor-pointer ${
                      isLight
                        ? 'border-amber-600 bg-amber-100 hover:bg-amber-200 text-amber-950 font-semibold'
                        : 'border-amber-400/60 bg-amber-500/15 hover:bg-amber-500/30 text-amber-200'
                    }`}
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>跃迁坐标</span>
                  </button>
                </div>
              </div>

              {/* Camera & Quality Bridge Switches */}
              <div
                className={`md:col-span-5 border p-2 space-y-1.5 ${
                  isLight ? 'border-sky-300 bg-sky-50/80' : 'border-cyan-500/30 bg-[#051526]'
                }`}
              >
                <div className="flex flex-wrap items-center gap-1">
                  <span className={`text-[10px] font-mono-tabular mr-1 ${isLight ? 'text-sky-800 font-bold' : 'text-cyan-300'}`}>
                    光学
                  </span>
                  {QUICK_CAMERAS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onUpdateConfig?.({ cameraMode: c.id })}
                      className={`h-5 px-1.5 border text-[10px] cursor-pointer ${
                        activeCameraMode === c.id
                          ? isLight
                            ? 'border-sky-700 bg-sky-600 text-white'
                            : 'border-cyan-300 bg-cyan-500/30 text-white'
                          : isLight
                            ? 'border-sky-300 bg-white text-slate-700'
                            : 'border-cyan-500/25 text-cyan-200/70 hover:text-white'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <span className={`text-[10px] font-mono-tabular mr-1 ${isLight ? 'text-amber-800 font-bold' : 'text-amber-300'}`}>
                    重力
                  </span>
                  {QUICK_GRAVITY.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => onChangeGravityScale?.(g)}
                      className={`h-5 px-1.5 border text-[10px] font-mono-tabular cursor-pointer ${
                        Math.abs(gravityScale - g) < 0.01
                          ? isLight
                            ? 'border-amber-700 bg-amber-500 text-white'
                            : 'border-amber-300 bg-amber-500/30 text-amber-100'
                          : isLight
                            ? 'border-amber-300 bg-white text-slate-700'
                            : 'border-amber-500/25 text-amber-200/70 hover:text-white'
                      }`}
                    >
                      {g}g
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Primary Bridge Launch Strip */}
            <div
              className={`pt-2.5 border-t flex flex-wrap items-center justify-between gap-2 ${
                isRightDock ? 'flex-row-reverse' : ''
              } ${
                isLight ? 'border-sky-200' : 'border-cyan-500/30'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => onGenerateAndEnter(planetConfigForLaunch)}
                  className={`h-9 px-4 border font-bold text-xs flex items-center gap-1.5 cursor-pointer ${
                    isLight
                      ? 'border-sky-700 bg-sky-600 hover:bg-sky-700 text-white'
                      : 'border-cyan-300 bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                  }`}
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>曲速降落 #{planetConfigForLaunch.seed}</span>
                </button>
                {latestSave && (
                  <button
                    type="button"
                    data-testid="main-quick-continue-btn"
                    disabled={isGenerating}
                    onClick={() => onLoadSaveSlot(latestSave.id)}
                    className="h-9 px-3.5 border border-emerald-500 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>恢复档案</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                data-testid="main-tile-worlds"
                onClick={() => onOpenSubmenu('worlds')}
                className={`h-9 px-3 border text-xs font-medium flex items-center gap-1 cursor-pointer ${
                  isLight
                    ? 'border-sky-600 bg-sky-50 hover:bg-sky-100 text-sky-900'
                    : 'border-cyan-400/50 bg-[#071a2d] hover:border-cyan-300 text-cyan-100'
                }`}
              >
                <span>星图存档库</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </section>

          {/* 4 Tactical Subsystem Cards */}
          <div className={`lg:col-span-4 ${isRightDock ? 'lg:order-1' : ''} grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2`}>
            <button
              type="button"
              data-testid="main-tile-settings"
              data-scrub-section="02·系统设置"
              onClick={() => onOpenSubmenu('settings')}
              className={`border px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                isLight
                  ? 'border-amber-600/60 bg-amber-50 hover:bg-amber-100 text-amber-950'
                  : 'border-amber-400/45 bg-[#191206]/90 hover:border-amber-300 text-amber-50'
              }`}
            >
              <div>
                <div className={`flex items-center gap-1.5 font-mono-tabular text-[10px] ${isLight ? 'text-amber-700 font-bold' : 'text-amber-300'}`}>
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      isLight
                        ? 'bg-amber-100 text-amber-900 border-amber-400'
                        : 'bg-amber-950/80 text-amber-200 border-amber-400/60'
                    }`}
                  >
                    02
                  </span>
                  <span>SYS // {qualityLabel}</span>
                </div>
                <div className="font-display text-sm font-bold">{settingsSpec.title}</div>
                <div className={`text-[11px] font-mono-tabular ${isLight ? 'text-amber-900/75' : 'text-amber-200/75'}`}>
                  {getUiLayoutLabel(uiLayoutMode)} · 尺度 {playerScale}×
                </div>
              </div>
              <SlidersHorizontal className={`w-4 h-4 shrink-0 ${isLight ? 'text-amber-700' : 'text-amber-300'}`} />
            </button>

            <button
              type="button"
              data-testid="main-tile-browser"
              data-scrub-section="03·网页适配"
              onClick={() => onOpenSubmenu('browser')}
              className={`border px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                isLight
                  ? 'border-fuchsia-600/60 bg-fuchsia-50 hover:bg-fuchsia-100 text-fuchsia-950'
                  : 'border-fuchsia-400/45 bg-[#18071f]/90 hover:border-fuchsia-300 text-fuchsia-50'
              }`}
            >
              <div>
                <div className={`flex items-center gap-1.5 font-mono-tabular text-[10px] ${isLight ? 'text-fuchsia-700 font-bold' : 'text-fuchsia-300'}`}>
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      isLight
                        ? 'bg-fuchsia-100 text-fuchsia-900 border-fuchsia-400'
                        : 'bg-fuchsia-950/80 text-fuchsia-200 border-fuchsia-400/60'
                    }`}
                  >
                    03
                  </span>
                  <span>SHIELD // {containerShort}</span>
                </div>
                <div className="font-display text-sm font-bold">{browserSpec.title}</div>
                <div className={`text-[11px] font-mono-tabular ${isLight ? 'text-fuchsia-900/75' : 'text-fuchsia-200/75'}`}>
                  {enabledAdaptCount}/7 适配模块开启
                </div>
              </div>
              <ShieldCheck className={`w-4 h-4 shrink-0 ${isLight ? 'text-fuchsia-700' : 'text-fuchsia-300'}`} />
            </button>

            <button
              type="button"
              data-testid="main-tile-help"
              data-scrub-section="04·帮助手册"
              onClick={() => onOpenSubmenu('help')}
              className={`border px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                isLight
                  ? 'border-emerald-600/60 bg-emerald-50 hover:bg-emerald-100 text-emerald-950'
                  : 'border-emerald-400/45 bg-[#051a14]/90 hover:border-emerald-300 text-emerald-50'
              }`}
            >
              <div>
                <div className={`flex items-center gap-1.5 font-mono-tabular text-[10px] ${isLight ? 'text-emerald-700 font-bold' : 'text-emerald-300'}`}>
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      isLight
                        ? 'bg-emerald-100 text-emerald-900 border-emerald-400'
                        : 'bg-emerald-950/80 text-emerald-200 border-emerald-400/60'
                    }`}
                  >
                    04
                  </span>
                  <span>CODEX // HANDBOOK</span>
                </div>
                <div className="font-display text-sm font-bold">{helpSpec.title}</div>
                <div className={`text-[11px] ${isLight ? 'text-emerald-900/75' : 'text-emerald-200/75'}`}>
                  飞行姿态 · 多视口 · 快捷键
                </div>
              </div>
              <HelpCircle className={`w-4 h-4 shrink-0 ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`} />
            </button>

            <button
              type="button"
              data-testid="title-fullscreen-btn"
              data-scrub-section="05·全屏视口"
              onClick={() => onToggleFullscreen?.()}
              className={`border px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                isLight
                  ? 'border-sky-600/60 bg-sky-50 hover:bg-sky-100 text-sky-950'
                  : 'border-sky-400/50 bg-[#07182c]/90 hover:border-sky-300 text-sky-50'
              }`}
            >
              <div>
                <div className={`flex items-center gap-1.5 font-mono-tabular text-[10px] ${isLight ? 'text-sky-700 font-bold' : 'text-sky-300'}`}>
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      isLight
                        ? 'bg-sky-100 text-sky-900 border-sky-400'
                        : 'bg-sky-950/80 text-sky-200 border-sky-400/60'
                    }`}
                  >
                    05
                  </span>
                  <span>HUD // VIEWPORT</span>
                </div>
                <div className="font-display text-sm font-bold">
                  {fullscreenMode !== 'off' ? '退出全屏模式' : '切换全屏视口'}
                </div>
                <div className={`text-[11px] font-mono-tabular ${isLight ? 'text-sky-900/75' : 'text-sky-200/75'}`}>
                  v{CURRENT_VERSION_INFO.version}
                </div>
              </div>
              {fullscreenMode !== 'off' ? (
                <Minimize2 className={`w-4 h-4 shrink-0 ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`} />
              ) : (
                <Maximize2 className={`w-4 h-4 shrink-0 ${isLight ? 'text-sky-700' : 'text-sky-300'}`} />
              )}
            </button>
          </div>
          </div>

          {/* Interactive Sci-Fi Toys Deck: 3-Cartridge Low-Overhead Arcade Deck + Telemetry Gauges + Mini Computer */}
          <div data-scrub-section="06·舰桥实验台" className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <span
                data-jump-left-anchor="true"
                className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                  isLight
                    ? 'bg-cyan-100 text-cyan-900 border-cyan-400'
                    : 'bg-cyan-950/80 text-cyan-200 border-cyan-400/60'
                }`}
              >
                06
              </span>
              <span className={`text-[10.5px] font-mono-tabular font-semibold ${isLight ? 'text-slate-700' : 'text-cyan-200/85'}`}>
                舰桥实验台 · 街机与遥测
              </span>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-stretch">
            <div className="lg:col-span-6 flex flex-col">
              <ScifiArcadeDeck
                appearanceMode={appearanceMode}
                planetConfig={planetConfigForLaunch}
                gravityScale={gravityScale}
                playerScale={playerScale}
                gpuBackendName={gpuBackendName}
                activeGame={scifiActiveGame}
                onSelectGame={setScifiActiveGame}
                activeTech={scifiActiveTech}
                career={scifiCareer}
                onUpdateCareer={updateScifiCareer}
                onSelectTech={setScifiActiveTech}
                onScoreChange={setScifiGameScore}
                externalStartTrigger={scifiGameLaunchSeq}
                externalHangarTrigger={scifiHangarSeq}
                externalNovaTrigger={scifiNovaSeq}
                onLaunchGeodynamicPlanet={onGenerateAndEnter}
              />
            </div>
            <div className="lg:col-span-3 flex flex-col">
              <ScifiTelemetryDashboard
                appearanceMode={appearanceMode}
                planetConfig={planetConfigForLaunch}
                gravityScale={gravityScale}
                playerScale={playerScale}
                gpuBackendName={gpuBackendName}
                activeTech={scifiActiveTech}
              />
            </div>
            <div className="lg:col-span-3 flex flex-col">
              <ScifiMiniComputer
                appearanceMode={appearanceMode}
                planetConfig={planetConfigForLaunch}
                gravityScale={gravityScale}
                playerScale={playerScale}
                gpuBackendName={gpuBackendName}
                activeTech={scifiActiveTech}
                gameScore={scifiGameScore}
                careerCredits={scifiCareer.credits}
                onSelectTech={setScifiActiveTech}
                onSelectGame={setScifiActiveGame}
                onChangeGravityScale={onChangeGravityScale}
                onRandomSeed={onRandomSeed}
                onEngageGame={() => setScifiGameLaunchSeq((n) => n + 1)}
                onOpenHangar={() => setScifiHangarSeq((n) => n + 1)}
                onTriggerNova={() => setScifiNovaSeq((n) => n + 1)}
              />
            </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* 8. PROCEDURAL SPIRAL GALAXY (程序化高密度银河星海 · 24,000+ 恒星尘埃粒子 + 对数双棒旋臂 + 光晕散景 + 零显卡负载) */
  if (mode === 'spore_galaxy') {

    return (
      <div
        data-testid="main-tile-mosaic"
        data-dock={dockSide}
        className={`flex-1 min-h-0 flex items-center ${isRightDock ? 'justify-end' : isLeftDock ? 'justify-start' : 'justify-center'} py-1 ${
          isLight ? 'text-indigo-950' : 'text-indigo-50'
        }`}
      >
        <div className={`max-w-7xl w-full ${edgeMarginCls} grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch`}>
          {/* High-Density Procedural Spiral Galaxy Observatory */}
          <section
            data-scrub-section="01·银河星图"
            className={`lg:col-span-8 ${isRightDock ? 'lg:order-2' : ''} rounded-2xl border p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 relative overflow-hidden ${
              isLight
                ? "border-indigo-400/60 bg-gradient-to-br from-[#eef2ff] via-[#f8faff] to-[#e0e7ff] shadow-lg"
                : "border-fuchsia-400/35 bg-gradient-to-br from-[#09041d] via-[#050618] to-[#020916] shadow-[0_12px_48px_rgba(88,28,135,0.28)]"
            }`}
          >
            <span
              data-jump-left-anchor="true"
              className={`absolute top-2.5 left-2.5 z-20 font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 pointer-events-none ${
                isLight
                  ? 'bg-indigo-100/90 text-indigo-950 border-indigo-400'
                  : 'bg-indigo-950/90 text-indigo-200 border-fuchsia-400/60'
              }`}
            >
              01
            </span>
            <ProceduralGalaxyCanvas
              seed={seedText || planetConfigForLaunch.seed}
              appearanceMode={appearanceMode}
              planetTiles={planetTiles}
              activePlanetTile={activePlanetTile}
              planetConfigForLaunch={planetConfigForLaunch}
              latestSave={latestSave}
              saves={saves}
              isGenerating={isGenerating}
              galaxyFilter={galaxyFilter}
              onChangeGalaxyFilter={setGalaxyFilter}
              onSelectPlanetTile={onSelectPlanetTile}
              onRandomSeed={onRandomSeed}
              onChangeSeedText={onChangeSeedText}
              onGenerateAndEnter={onGenerateAndEnter}
              onLoadSaveSlot={onLoadSaveSlot}
            />
          </section>

          {/* Orbiting Galactic Satellite Cards */}
          <div className={`lg:col-span-4 ${isRightDock ? 'lg:order-1' : ''} flex flex-col gap-2`}>
            <button
              type="button"
              data-testid="main-tile-worlds"
              data-scrub-section="02·银河档案"
              onClick={() => onOpenSubmenu('worlds')}
              className={`rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                isLight
                  ? 'border-sky-500/50 bg-sky-50 hover:bg-sky-100 text-sky-950'
                  : 'border-sky-400/40 bg-[#081733]/90 hover:border-sky-300 text-white'
              }`}
            >
              <div>
                <div className={`flex items-center gap-1.5 text-[10px] font-mono-tabular ${isLight ? 'text-sky-700 font-bold' : 'text-sky-300'}`}>
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      isLight
                        ? 'bg-sky-100 text-sky-900 border-sky-400'
                        : 'bg-sky-950/80 text-sky-200 border-sky-400/60'
                    }`}
                  >
                    02
                  </span>
                  <span>SATELLITE // 银河档案库</span>
                </div>
                <div className="font-display text-base font-bold">星球存档与星图管理</div>
                <div className={`text-[11px] ${isLight ? 'text-sky-800/80' : 'text-sky-200/80'}`}>
                  已保存 {saves.length} 个星系存档 · {planetTiles.length} 颗预设天体
                </div>
              </div>
              <Orbit className={`w-5 h-5 shrink-0 ${isLight ? 'text-sky-700' : 'text-sky-300'}`} />
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2 flex-1">
              <button
                type="button"
                data-testid="main-tile-settings"
                data-scrub-section="03·演化法则"
                onClick={() => onOpenSubmenu('settings')}
                className={`rounded-2xl border p-3.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                  isLight
                    ? 'border-violet-500/50 bg-violet-50 hover:bg-violet-100 text-violet-950'
                    : 'border-violet-400/40 bg-[#170e33]/90 hover:border-violet-300 text-white'
                }`}
              >
                <div>
                  <div className={`flex items-center gap-1.5 text-[10px] font-mono-tabular ${isLight ? 'text-violet-700 font-bold' : 'text-violet-300'}`}>
                    <span
                      data-jump-left-anchor="true"
                      className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                        isLight
                          ? 'bg-violet-100 text-violet-900 border-violet-400'
                          : 'bg-violet-950/80 text-violet-200 border-violet-400/60'
                      }`}
                    >
                      03
                    </span>
                    <span>演化法则</span>
                  </div>
                  <div className="font-display text-sm font-bold">{settingsSpec.title}</div>
                  <div className={`text-[11px] ${isLight ? 'text-violet-800/80' : 'text-violet-200/75'}`}>
                    {gravityScale}g · {qualityLabel}
                  </div>
                </div>
                <SlidersHorizontal className={`w-4 h-4 shrink-0 ${isLight ? 'text-violet-700' : 'text-violet-300'}`} />
              </button>

              <button
                type="button"
                data-testid="main-tile-browser"
                data-scrub-section="04·星舰护盾"
                onClick={() => onOpenSubmenu('browser')}
                className={`rounded-2xl border p-3.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                  isLight
                    ? 'border-rose-500/50 bg-rose-50 hover:bg-rose-100 text-rose-950'
                    : 'border-rose-400/40 bg-[#260b21]/90 hover:border-rose-300 text-white'
                }`}
              >
                <div>
                  <div className={`flex items-center gap-1.5 text-[10px] font-mono-tabular ${isLight ? 'text-rose-700 font-bold' : 'text-rose-300'}`}>
                    <span
                      data-jump-left-anchor="true"
                      className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                        isLight
                          ? 'bg-rose-100 text-rose-900 border-rose-400'
                          : 'bg-rose-950/80 text-rose-200 border-rose-400/60'
                      }`}
                    >
                      04
                    </span>
                    <span>星舰护盾</span>
                  </div>
                  <div className="font-display text-sm font-bold">{browserSpec.title}</div>
                  <div className={`text-[11px] font-mono-tabular ${isLight ? 'text-rose-800/80' : 'text-rose-200/75'}`}>
                    {containerShort} · {enabledAdaptCount}/7
                  </div>
                </div>
                <ShieldCheck className={`w-4 h-4 shrink-0 ${isLight ? 'text-rose-700' : 'text-rose-300'}`} />
              </button>

              <button
                type="button"
                data-testid="main-tile-help"
                data-scrub-section="05·孢子图鉴"
                onClick={() => onOpenSubmenu('help')}
                className={`rounded-2xl border p-3.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                  isLight
                    ? 'border-amber-500/50 bg-amber-50 hover:bg-amber-100 text-amber-950'
                    : 'border-amber-400/40 bg-[#241608]/90 hover:border-amber-300 text-white'
                }`}
              >
                <div>
                  <div className={`flex items-center gap-1.5 text-[10px] font-mono-tabular ${isLight ? 'text-amber-700 font-bold' : 'text-amber-300'}`}>
                    <span
                      data-jump-left-anchor="true"
                      className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                        isLight
                          ? 'bg-amber-100 text-amber-900 border-amber-400'
                          : 'bg-amber-950/80 text-amber-200 border-amber-400/60'
                      }`}
                    >
                      05
                    </span>
                    <span>孢子图鉴</span>
                  </div>
                  <div className="font-display text-sm font-bold">{helpSpec.title}</div>
                  <div className={`text-[11px] ${isLight ? 'text-amber-800/80' : 'text-amber-200/75'}`}>
                    星际跃迁与细胞演化
                  </div>
                </div>
                <HelpCircle className={`w-4 h-4 shrink-0 ${isLight ? 'text-amber-700' : 'text-amber-300'}`} />
              </button>

              <button
                type="button"
                data-testid="title-fullscreen-btn"
                data-scrub-section="06·全屏视口"
                onClick={() => onToggleFullscreen?.()}
                className={`rounded-2xl border p-3.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                  isLight
                    ? 'border-teal-500/50 bg-teal-50 hover:bg-teal-100 text-teal-950'
                    : 'border-teal-400/40 bg-[#062220]/90 hover:border-teal-300 text-white'
                }`}
              >
                <div>
                  <div className={`flex items-center gap-1.5 text-[10px] font-mono-tabular ${isLight ? 'text-teal-700 font-bold' : 'text-teal-300'}`}>
                    <span
                      data-jump-left-anchor="true"
                      className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                        isLight
                          ? 'bg-teal-100 text-teal-900 border-teal-400'
                          : 'bg-teal-950/80 text-teal-200 border-teal-400/60'
                      }`}
                    >
                      06
                    </span>
                    <span>全景舷窗</span>
                  </div>
                  <div className="font-display text-sm font-bold">
                    {fullscreenMode !== 'off' ? '退出全屏' : '全屏显示'}
                  </div>
                  <div className={`text-[11px] font-mono-tabular ${isLight ? 'text-teal-800/80' : 'text-teal-200/75'}`}>
                    {gpuBackendName} · v{CURRENT_VERSION_INFO.version}
                  </div>
                </div>
                {fullscreenMode !== 'off' ? (
                  <Minimize2 className={`w-4 h-4 shrink-0 ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`} />
                ) : (
                  <Maximize2 className={`w-4 h-4 shrink-0 ${isLight ? 'text-teal-700' : 'text-teal-300'}`} />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* 9. PLANETARY ATLAS (星球仪轨 · 环绕式触控条星环工作台 + 6种高复杂度星球预览算法 + 70%巨幕) */
  if (mode === 'planetary_atlas') {
    const waterPct = Math.round(planetConfigForLaunch.waterFill * 100);
    const estVoxels = Math.round((4 / 3) * Math.PI * Math.pow(planetConfigForLaunch.voxelRadius, 3));
    const podSurface = isLight
      ? 'border-sky-300/90 bg-white/88 text-slate-900 shadow-xs'
      : 'border-sky-400/30 bg-[#071528]/88 text-slate-100';
    const labelTone = isLight ? 'text-sky-800' : 'text-sky-200/90';

    return (
      <div
        data-testid="main-tile-mosaic"
        data-dock={dockSide}
        className={`flex-1 min-h-0 flex items-center ${isRightDock ? 'justify-end' : isLeftDock ? 'justify-start' : 'justify-center'} py-1 ${
          isLight ? 'text-slate-950' : 'text-slate-100'
        }`}
      >
        <div className={`max-w-7xl w-full ${edgeMarginCls} grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch`}>
          {/* Giant Orbital Ring Observatory surrounding the Planet (9 cols) */}
          <section
            data-scrub-section="01·星球仪轨"
            className={`lg:col-span-9 ${isRightDock ? 'lg:order-2' : ''} relative overflow-hidden rounded-2xl border p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 ${
              isLight
                ? 'border-sky-500/50 bg-gradient-to-br from-white via-sky-50 to-blue-50 shadow-lg'
                : 'border-sky-400/40 bg-gradient-to-br from-[#071830] via-[#061124] to-[#040a16]'
            }`}
          >
            <span
              data-jump-left-anchor="true"
              className={`absolute top-2.5 left-2.5 z-20 font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 pointer-events-none ${
                isLight
                  ? 'bg-sky-100/90 text-sky-900 border-sky-400'
                  : 'bg-sky-950/90 text-sky-200 border-sky-400/60'
              }`}
            >
              01
            </span>
            {/* Subtle Concentric Orbital Guide Rings */}
            <svg
              viewBox="0 0 900 460"
              className="pointer-events-none absolute inset-0 w-full h-full opacity-45"
              aria-hidden="true"
            >
              <circle
                cx="450"
                cy="235"
                r="175"
                fill="none"
                stroke={isLight ? '#0284c7' : '#38bdf8'}
                strokeOpacity="0.24"
                strokeWidth="1"
                strokeDasharray="4 6"
              />
              <circle
                cx="450"
                cy="235"
                r="265"
                fill="none"
                stroke={isLight ? '#0ea5e9' : '#22d3ee'}
                strokeOpacity="0.16"
                strokeWidth="1"
              />
              <ellipse
                cx="450"
                cy="235"
                rx="380"
                ry="165"
                fill="none"
                stroke={isLight ? '#6366f1' : '#818cf8'}
                strokeOpacity="0.14"
                strokeWidth="1"
                strokeDasharray="6 8"
              />
            </svg>

            {/* Top Orbital Header: Title + Seed + 6 Algorithms + 70% Expand */}
            <div className="relative z-10 flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className={`text-[10.5px] font-mono-tabular ${isLight ? 'text-sky-700 font-bold' : 'text-sky-300'}`}>
                    PLANETARY ATLAS // R₀={planetConfigForLaunch.radius}m · {fmtVoxelCountCompact(planetConfigForLaunch.voxelRadius)}半径块 · 水圈 {waterPct}%
                  </div>
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <h2 className={`font-display text-lg sm:text-xl font-bold ${isLight ? 'text-slate-950' : 'text-white'}`}>
                      {activePlanetTile?.title ?? worldSpec.title}
                    </h2>
                    <span className={`text-[11px] truncate max-w-md ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                      {activePlanetTile?.notes || worldSpec.subtitle}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    type="text"
                    aria-label="主种子"
                    value={seedText}
                    onChange={(e) => onChangeSeedText(e.target.value)}
                    className={`w-28 h-7 rounded-xs border px-2 text-xs font-mono-tabular focus:outline-none ${
                      isLight
                        ? 'border-sky-300 bg-white text-slate-950 focus:border-sky-600'
                        : 'border-sky-400/40 bg-[#040c18] text-sky-100 focus:border-sky-300'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={onRandomSeed}
                    className={`h-7 px-2 rounded-xs border text-[11px] flex items-center gap-1 cursor-pointer ${
                      isLight
                        ? 'border-sky-500 bg-sky-100 hover:bg-sky-200 text-sky-900 font-semibold'
                        : 'border-sky-400/50 bg-sky-900/50 hover:bg-sky-800/60 text-sky-100'
                    }`}
                  >
                    <Shuffle className="w-3 h-3" />
                    <span>随机</span>
                  </button>
                  <button
                    type="button"
                    data-testid="atlas-expand-70-btn"
                    onClick={() => setIsPlanetExpanded70(true)}
                    className={`h-7 px-2.5 rounded-xs border text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                      isLight
                        ? 'border-sky-500 bg-sky-600 hover:bg-sky-700 text-white'
                        : 'border-sky-300/60 bg-sky-500/25 hover:bg-sky-500/40 text-sky-100 shadow-[0_0_16px_rgba(56,189,248,0.22)]'
                    }`}
                    title="将星球放大至占界面70%的沉浸式大视野预览"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>70%巨幕放大</span>
                  </button>
                </div>
              </div>

              {/* Preset Planets & 6 Complex Preview Algorithms */}
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex flex-wrap items-center gap-1">
                  {planetTiles.slice(0, 5).map((pt) => (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => onSelectPlanetTile(pt.id)}
                      className={`h-6 px-2 rounded-xs border text-[10.5px] cursor-pointer ${
                        pt.id === activePlanetTile?.id
                          ? isLight
                            ? 'border-sky-700 bg-sky-600 text-white font-semibold'
                            : 'border-sky-300 bg-sky-500/30 text-white font-semibold'
                          : isLight
                            ? 'border-sky-300 bg-white text-slate-800 hover:border-sky-500'
                            : 'border-slate-700 bg-[#081529] text-slate-300 hover:border-sky-400/50'
                      }`}
                    >
                      {pt.title}
                    </button>
                  ))}
                </div>

                <div
                  data-testid="atlas-algorithm-bar"
                  className="flex flex-wrap items-center gap-1"
                >
                  {PLANET_PREVIEW_ALGORITHMS.map((alg) => {
                    const selected = previewAlgorithm === alg.id;
                    return (
                      <button
                        key={alg.id}
                        type="button"
                        data-testid={`atlas-alg-${alg.id}`}
                        onClick={() => setPreviewAlgorithm(alg.id)}
                        title={`${alg.label}：${alg.desc}`}
                        className={`h-6 px-2 rounded-xs border text-[10px] font-mono-tabular cursor-pointer transition-colors ${
                          selected
                            ? isLight
                              ? 'border-slate-900 bg-slate-900 text-cyan-300 font-bold'
                              : 'border-cyan-300 bg-cyan-500/25 text-cyan-100 font-bold'
                            : isLight
                              ? 'border-sky-300 bg-white/80 text-slate-700 hover:border-sky-500'
                              : 'border-white/15 bg-[#061224]/80 text-slate-300 hover:border-cyan-400/50'
                        }`}
                      >
                        {alg.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Middle 3-Wing Orbital Ring surrounding the Centered Planet */}
            <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center my-auto">
              {/* Left Orbital Arc Wing (5 Geometric/Terrain Touch-Strip Pods) */}
              <div className="md:col-span-4 flex flex-col gap-1.5">
                <div className={`rounded-lg border px-2 py-1.5 ${podSurface}`}>
                  <div className={`text-[10px] font-mono-tabular flex justify-between mb-0.5 ${labelTone}`}>
                    <span>星球半径 R₀</span>
                    <span className="opacity-70">0.5~100km</span>
                  </div>
                  <NumericCadInput
                    value={planetConfigForLaunch.radius}
                    minValid={PLANET_SEED_PARAM_LIMITS.radius.min}
                    maxValid={PLANET_SEED_PARAM_LIMITS.radius.max}
                    unit="m"
                    sliderScale="log"
                    sliderMin={PLANET_SEED_PARAM_LIMITS.radius.min}
                    sliderMax={PLANET_SEED_PARAM_LIMITS.radius.max}
                    presets={[
                      { label: '6m', value: 6 },
                      { label: '13m', value: 13 },
                      { label: '60m', value: 60 },
                      { label: '1km', value: 1000 },
                      { label: '20km', value: 20000 },
                    ]}
                    ariaLabel="星球半径"
                    accentColor="#38bdf8"
                    theme={appearanceMode}
                    onChangeValue={(v) => onUpdatePlanetConfig({ radius: v })}
                  />
                </div>

                <div className={`rounded-lg border px-2 py-1.5 ${podSurface} md:-translate-x-2`}>
                  <div className={`text-[10px] font-mono-tabular flex justify-between mb-0.5 ${labelTone}`}>
                    <span>体素分辨率</span>
                    <span className="opacity-70">6~5亿块</span>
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
                    presets={[
                      { label: '18', value: 18 },
                      { label: '64', value: 64 },
                      { label: '512', value: 512 },
                      { label: '20k', value: 20000 },
                      { label: '5亿', value: 500000000 },
                    ]}
                    ariaLabel="体素分辨率"
                    accentColor="#22d3ee"
                    theme={appearanceMode}
                    onChangeValue={(v) => onUpdatePlanetConfig({ voxelRadius: v })}
                  />
                </div>

                <div className={`rounded-lg border px-2 py-1.5 ${podSurface} md:-translate-x-3`}>
                  <div className={`text-[10px] font-mono-tabular flex justify-between mb-0.5 ${labelTone}`}>
                    <span>大陆板块起伏</span>
                    <span className="opacity-70">0~24</span>
                  </div>
                  <NumericCadInput
                    value={planetConfigForLaunch.continentAmp}
                    minValid={PLANET_SEED_PARAM_LIMITS.continentAmp.min}
                    maxValid={PLANET_SEED_PARAM_LIMITS.continentAmp.max}
                    sliderMin={PLANET_SEED_PARAM_LIMITS.continentAmp.min}
                    sliderMax={PLANET_SEED_PARAM_LIMITS.continentAmp.max}
                    sliderStep={0.1}
                    presets={[
                      { label: '0.8', value: 0.8 },
                      { label: '2.15', value: 2.15 },
                      { label: '6', value: 6 },
                      { label: '14', value: 14 },
                    ]}
                    ariaLabel="大陆板块起伏"
                    accentColor="#34d399"
                    theme={appearanceMode}
                    onChangeValue={(v) => onUpdatePlanetConfig({ continentAmp: v })}
                  />
                </div>

                <div className={`rounded-lg border px-2 py-1.5 ${podSurface} md:-translate-x-2`}>
                  <div className={`text-[10px] font-mono-tabular flex justify-between mb-0.5 ${labelTone}`}>
                    <span>山脊崎岖度</span>
                    <span className="opacity-70">0~24</span>
                  </div>
                  <NumericCadInput
                    value={planetConfigForLaunch.ridgeAmp}
                    minValid={PLANET_SEED_PARAM_LIMITS.ridgeAmp.min}
                    maxValid={PLANET_SEED_PARAM_LIMITS.ridgeAmp.max}
                    sliderMin={PLANET_SEED_PARAM_LIMITS.ridgeAmp.min}
                    sliderMax={PLANET_SEED_PARAM_LIMITS.ridgeAmp.max}
                    sliderStep={0.1}
                    presets={[
                      { label: '0.8', value: 0.8 },
                      { label: '2.25', value: 2.25 },
                      { label: '8', value: 8 },
                      { label: '18', value: 18 },
                    ]}
                    ariaLabel="山脊崎岖度"
                    accentColor="#f59e0b"
                    theme={appearanceMode}
                    onChangeValue={(v) => onUpdatePlanetConfig({ ridgeAmp: v })}
                  />
                </div>

                <div className={`rounded-lg border px-2 py-1.5 ${podSurface}`}>
                  <div className={`text-[10px] font-mono-tabular flex justify-between mb-0.5 ${labelTone}`}>
                    <span>山脊褶皱频率</span>
                    <span className="opacity-70">0.2~16</span>
                  </div>
                  <NumericCadInput
                    value={planetConfigForLaunch.ridgeFreq}
                    minValid={PLANET_SEED_PARAM_LIMITS.ridgeFreq.min}
                    maxValid={PLANET_SEED_PARAM_LIMITS.ridgeFreq.max}
                    sliderMin={PLANET_SEED_PARAM_LIMITS.ridgeFreq.min}
                    sliderMax={PLANET_SEED_PARAM_LIMITS.ridgeFreq.max}
                    sliderStep={0.1}
                    presets={[
                      { label: '1.0', value: 1.0 },
                      { label: '2.6', value: 2.6 },
                      { label: '6.5', value: 6.5 },
                      { label: '12', value: 12 },
                    ]}
                    ariaLabel="山脊褶皱频率"
                    accentColor="#fb7185"
                    theme={appearanceMode}
                    onChangeValue={(v) => onUpdatePlanetConfig({ ridgeFreq: v })}
                  />
                </div>
              </div>

              {/* Center Stage: Surrounded Interactive 3D Planet Globe */}
              <div className="md:col-span-4 flex flex-col items-center justify-center relative py-1">
                <InteractivePlanetGlobeModel
                  config={planetConfigForLaunch}
                  size={274}
                  interactive={true}
                  showLiveSliders={false}
                  showAlgorithmSwitcher={false}
                  previewAlgorithm={previewAlgorithm}
                  onChangePreviewAlgorithm={setPreviewAlgorithm}
                  appearanceMode={appearanceMode}
                  onUpdateConfig={onUpdatePlanetConfig}
                  isExpanded70={isPlanetExpanded70}
                  onToggleExpand70={() => setIsPlanetExpanded70(true)}
                />
              </div>

              {/* Right Orbital Arc Wing (5 Geo/Hydro/Crystal/Cavern Touch-Strip Pods + Arch Toggle) */}
              <div className="md:col-span-4 flex flex-col gap-1.5">
                <div className={`rounded-lg border px-2 py-1.5 ${podSurface}`}>
                  <div className={`text-[10px] font-mono-tabular flex justify-between mb-0.5 ${labelTone}`}>
                    <span className="inline-flex items-center gap-0.5">
                      <Droplets className="w-3 h-3" /> 海洋水圈液位
                    </span>
                    <span className="opacity-70">0~5.0×</span>
                  </div>
                  <NumericCadInput
                    value={planetConfigForLaunch.waterFill}
                    minValid={PLANET_SEED_PARAM_LIMITS.waterFill.min}
                    maxValid={PLANET_SEED_PARAM_LIMITS.waterFill.max}
                    unit="×"
                    sliderMin={PLANET_SEED_PARAM_LIMITS.waterFill.min}
                    sliderMax={PLANET_SEED_PARAM_LIMITS.waterFill.max}
                    sliderStep={0.05}
                    presets={[
                      { label: '0', value: 0 },
                      { label: '0.55', value: 0.55 },
                      { label: '1.0', value: 1.0 },
                      { label: '2.2', value: 2.2 },
                      { label: '4.0', value: 4.0 },
                    ]}
                    ariaLabel="海洋水圈液位"
                    accentColor="#0ea5e9"
                    theme={appearanceMode}
                    onChangeValue={(v) => onUpdatePlanetConfig({ waterFill: v })}
                  />
                </div>

                <div className={`rounded-lg border px-2 py-1.5 ${podSurface} md:translate-x-2`}>
                  <div className={`text-[10px] font-mono-tabular flex justify-between mb-0.5 ${labelTone}`}>
                    <span>陨石撞击坑数</span>
                    <span className="opacity-70">0~120座</span>
                  </div>
                  <NumericCadInput
                    value={planetConfigForLaunch.craterCount}
                    integer
                    minValid={PLANET_SEED_PARAM_LIMITS.craterCount.min}
                    maxValid={PLANET_SEED_PARAM_LIMITS.craterCount.max}
                    unit="座"
                    sliderMin={PLANET_SEED_PARAM_LIMITS.craterCount.min}
                    sliderMax={PLANET_SEED_PARAM_LIMITS.craterCount.max}
                    sliderStep={1}
                    presets={[
                      { label: '0', value: 0 },
                      { label: '3', value: 3 },
                      { label: '18', value: 18 },
                      { label: '60', value: 60 },
                    ]}
                    ariaLabel="陨石坑数"
                    accentColor="#fb923c"
                    theme={appearanceMode}
                    onChangeValue={(v) => onUpdatePlanetConfig({ craterCount: v })}
                  />
                </div>

                <div className={`rounded-lg border px-2 py-1.5 ${podSurface} md:translate-x-3`}>
                  <div className={`text-[10px] font-mono-tabular flex justify-between mb-0.5 ${labelTone}`}>
                    <span>陨坑挖掘深度</span>
                    <span className="opacity-70">0~25m</span>
                  </div>
                  <NumericCadInput
                    value={planetConfigForLaunch.craterDepth}
                    minValid={PLANET_SEED_PARAM_LIMITS.craterDepth.min}
                    maxValid={PLANET_SEED_PARAM_LIMITS.craterDepth.max}
                    unit="m"
                    sliderMin={PLANET_SEED_PARAM_LIMITS.craterDepth.min}
                    sliderMax={PLANET_SEED_PARAM_LIMITS.craterDepth.max}
                    sliderStep={0.2}
                    presets={[
                      { label: '1.5', value: 1.5 },
                      { label: '3.9', value: 3.9 },
                      { label: '10', value: 10 },
                      { label: '20', value: 20 },
                    ]}
                    ariaLabel="陨坑深度"
                    accentColor="#f97316"
                    theme={appearanceMode}
                    onChangeValue={(v) => onUpdatePlanetConfig({ craterDepth: v })}
                  />
                </div>

                <div className={`rounded-lg border px-2 py-1.5 ${podSurface} md:translate-x-2`}>
                  <div className={`text-[10px] font-mono-tabular flex justify-between mb-0.5 ${labelTone}`}>
                    <span>地下溶洞密度</span>
                    <span className="opacity-70">0~6.0×</span>
                  </div>
                  <NumericCadInput
                    value={planetConfigForLaunch.caveDensity}
                    minValid={PLANET_SEED_PARAM_LIMITS.caveDensity.min}
                    maxValid={PLANET_SEED_PARAM_LIMITS.caveDensity.max}
                    unit="×"
                    sliderMin={PLANET_SEED_PARAM_LIMITS.caveDensity.min}
                    sliderMax={PLANET_SEED_PARAM_LIMITS.caveDensity.max}
                    sliderStep={0.1}
                    presets={[
                      { label: '0', value: 0 },
                      { label: '1.0', value: 1.0 },
                      { label: '2.5', value: 2.5 },
                      { label: '5.0', value: 5.0 },
                    ]}
                    ariaLabel="溶洞密度"
                    accentColor="#818cf8"
                    theme={appearanceMode}
                    onChangeValue={(v) => onUpdatePlanetConfig({ caveDensity: v })}
                  />
                </div>

                <div className={`rounded-lg border px-2 py-1.5 ${podSurface}`}>
                  <div className={`text-[10px] font-mono-tabular flex items-center justify-between mb-0.5 ${labelTone}`}>
                    <span>晶矿脉丰度 (0~5.0)</span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePlanetConfig({ hasArch: !planetConfigForLaunch.hasArch })
                      }
                      className={`px-1.5 py-0.5 rounded-xs border text-[9.5px] cursor-pointer ${
                        planetConfigForLaunch.hasArch
                          ? isLight
                            ? 'border-amber-600 bg-amber-500 text-white font-bold'
                            : 'border-amber-300 bg-amber-500/30 text-amber-100 font-bold'
                          : isLight
                            ? 'border-slate-300 bg-slate-100 text-slate-600'
                            : 'border-slate-700 bg-slate-900 text-slate-400'
                      }`}
                    >
                      岩拱 {planetConfigForLaunch.hasArch ? '开' : '关'}
                    </button>
                  </div>
                  <NumericCadInput
                    value={planetConfigForLaunch.crystalRichness}
                    minValid={PLANET_SEED_PARAM_LIMITS.crystalRichness.min}
                    maxValid={PLANET_SEED_PARAM_LIMITS.crystalRichness.max}
                    sliderMin={PLANET_SEED_PARAM_LIMITS.crystalRichness.min}
                    sliderMax={PLANET_SEED_PARAM_LIMITS.crystalRichness.max}
                    sliderStep={0.05}
                    presets={[
                      { label: '0', value: 0 },
                      { label: '0.35', value: 0.35 },
                      { label: '1.5', value: 1.5 },
                      { label: '4.0', value: 4.0 },
                    ]}
                    ariaLabel="晶矿丰度"
                    accentColor="#a78bfa"
                    theme={appearanceMode}
                    onChangeValue={(v) => onUpdatePlanetConfig({ crystalRichness: v })}
                  />
                </div>
              </div>
            </div>

            {/* Bottom Orbital Physics Console + Launch CTA */}
            <div
              className={`relative z-10 pt-2 border-t flex flex-wrap items-end justify-between gap-2.5 ${
                isRightDock ? 'flex-row-reverse' : ''
              } ${
                isLight ? 'border-sky-200' : 'border-sky-400/25'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
                <div className={`rounded-lg border px-2 py-1 min-w-[145px] flex-1 max-w-[205px] ${podSurface}`}>
                  <div className={`text-[9.5px] font-mono-tabular mb-0.5 ${labelTone}`}>重力倍率 (0~10g)</div>
                  <NumericCadInput
                    value={gravityScale}
                    minValid={0}
                    maxValid={10}
                    unit="g"
                    sliderMin={0}
                    sliderMax={10}
                    sliderStep={0.05}
                    presets={[
                      { label: '0g', value: 0 },
                      { label: '0.38g', value: 0.38 },
                      { label: '1g', value: 1 },
                      { label: '3g', value: 3 },
                    ]}
                    ariaLabel="重力倍率"
                    accentColor="#2dd4bf"
                    theme={appearanceMode}
                    onChangeValue={(v) => onChangeGravityScale?.(v)}
                  />
                </div>

                {onChangePlayerScale && (
                  <div className={`rounded-lg border px-2 py-1 min-w-[155px] flex-1 max-w-[225px] ${podSurface}`}>
                    <div className={`text-[9.5px] font-mono-tabular mb-0.5 ${labelTone}`}>角色尺度 (10⁻⁷~10⁶)</div>
                    <NumericCadInput
                      value={playerScale}
                      minValid={1e-7}
                      maxValid={1e6}
                      unit="×"
                      sliderScale="log"
                      sliderMin={1e-7}
                      sliderMax={1e6}
                      presets={[
                        { label: '10⁻⁷', value: 1e-7 },
                        { label: '0.35', value: 0.35 },
                        { label: '1', value: 1 },
                        { label: '10³', value: 1e3 },
                        { label: '10⁶', value: 1e6 },
                      ]}
                      ariaLabel="角色大小"
                      accentColor="#38bdf8"
                      theme={appearanceMode}
                      onChangeValue={(v) => onChangePlayerScale(v)}
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => onGenerateAndEnter(planetConfigForLaunch)}
                  className={`h-9 px-4 rounded-lg font-bold text-xs flex items-center gap-1.5 cursor-pointer ${
                    isLight
                      ? 'bg-sky-600 hover:bg-sky-700 text-white'
                      : 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                  }`}
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>登录这颗星球 #{planetConfigForLaunch.seed}</span>
                </button>
                {latestSave && (
                  <button
                    type="button"
                    data-testid="main-quick-continue-btn"
                    disabled={isGenerating}
                    onClick={() => onLoadSaveSlot(latestSave.id)}
                    className="h-9 px-3 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>续玩</span>
                  </button>
                )}
                <button
                  type="button"
                  data-testid="main-tile-worlds"
                  onClick={() => onOpenSubmenu('worlds')}
                  className={`h-9 px-3 rounded-lg border text-xs flex items-center gap-1 cursor-pointer ${
                    isLight
                      ? 'border-sky-400 bg-white hover:bg-sky-50 text-sky-900 font-semibold'
                      : 'border-sky-400/40 bg-[#081c36] hover:border-sky-300 text-sky-100'
                  }`}
                >
                  <span>存档 ({saves.length})</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </section>

          {/* 4 Color-Coded Orbital Station Cards */}
          <div className={`lg:col-span-3 ${isRightDock ? 'lg:order-1' : ''} grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2`}>
            <button
              type="button"
              data-testid="main-tile-settings"
              data-scrub-section="02·系统设置"
              onClick={() => onOpenSubmenu('settings')}
              className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                isLight
                  ? 'border-indigo-400 bg-indigo-50 hover:bg-indigo-100 text-indigo-950'
                  : 'border-indigo-400/45 bg-[#12163b]/90 hover:border-indigo-300 text-white'
              }`}
            >
              <div>
                <div className={`flex items-center gap-1.5 text-[10px] font-mono-tabular ${isLight ? 'text-indigo-700 font-bold' : 'text-indigo-300'}`}>
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      isLight
                        ? 'bg-indigo-100 text-indigo-900 border-indigo-400'
                        : 'bg-indigo-950/80 text-indigo-200 border-indigo-400/60'
                    }`}
                  >
                    02
                  </span>
                  <span>动力学参数</span>
                </div>
                <div className="font-display text-sm font-bold">{settingsSpec.title}</div>
                <div className={`text-[11px] ${isLight ? 'text-indigo-800/80' : 'text-indigo-200/80'}`}>
                  {gravityScale}g · {qualityLabel} · {getUiLayoutLabel(uiLayoutMode)}
                </div>
              </div>
              <SlidersHorizontal className={`w-4 h-4 shrink-0 ${isLight ? 'text-indigo-700' : 'text-indigo-300'}`} />
            </button>

            <button
              type="button"
              data-testid="main-tile-browser"
              data-scrub-section="03·网页适配"
              onClick={() => onOpenSubmenu('browser')}
              className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                isLight
                  ? 'border-emerald-400 bg-emerald-50 hover:bg-emerald-100 text-emerald-950'
                  : 'border-emerald-400/45 bg-[#07261f]/90 hover:border-emerald-300 text-white'
              }`}
            >
              <div>
                <div className={`flex items-center gap-1.5 text-[10px] font-mono-tabular ${isLight ? 'text-emerald-700 font-bold' : 'text-emerald-300'}`}>
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      isLight
                        ? 'bg-emerald-100 text-emerald-900 border-emerald-400'
                        : 'bg-emerald-950/80 text-emerald-200 border-emerald-400/60'
                    }`}
                  >
                    03
                  </span>
                  <span>大气防护层</span>
                </div>
                <div className="font-display text-sm font-bold">{browserSpec.title}</div>
                <div className={`text-[11px] font-mono-tabular ${isLight ? 'text-emerald-800/80' : 'text-emerald-200/80'}`}>
                  {containerShort} · {enabledAdaptCount}/7 项启用
                </div>
              </div>
              <ShieldCheck className={`w-4 h-4 shrink-0 ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`} />
            </button>

            <button
              type="button"
              data-testid="main-tile-help"
              data-scrub-section="04·地学图鉴"
              onClick={() => onOpenSubmenu('help')}
              className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                isLight
                  ? 'border-amber-400 bg-amber-50 hover:bg-amber-100 text-amber-950'
                  : 'border-amber-400/45 bg-[#291908]/90 hover:border-amber-300 text-white'
              }`}
            >
              <div>
                <div className={`flex items-center gap-1.5 text-[10px] font-mono-tabular ${isLight ? 'text-amber-700 font-bold' : 'text-amber-300'}`}>
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      isLight
                        ? 'bg-amber-100 text-amber-900 border-amber-400'
                        : 'bg-amber-950/80 text-amber-200 border-amber-400/60'
                    }`}
                  >
                    04
                  </span>
                  <span>地学图鉴</span>
                </div>
                <div className="font-display text-sm font-bold">{helpSpec.title}</div>
                <div className={`text-[11px] ${isLight ? 'text-amber-800/80' : 'text-amber-200/80'}`}>
                  重力步行 · 视角切换 · 工具栏
                </div>
              </div>
              <HelpCircle className={`w-4 h-4 shrink-0 ${isLight ? 'text-amber-700' : 'text-amber-300'}`} />
            </button>

            <button
              type="button"
              data-testid="title-fullscreen-btn"
              data-scrub-section="05·全屏视口"
              onClick={() => onToggleFullscreen?.()}
              className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                isLight
                  ? 'border-teal-400 bg-teal-50 hover:bg-teal-100 text-teal-950'
                  : 'border-teal-400/45 bg-[#07242a]/90 hover:border-teal-300 text-white'
              }`}
            >
              <div>
                <div className={`flex items-center gap-1.5 text-[10px] font-mono-tabular ${isLight ? 'text-teal-700 font-bold' : 'text-teal-300'}`}>
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      isLight
                        ? 'bg-teal-100 text-teal-900 border-teal-400'
                        : 'bg-teal-950/80 text-teal-200 border-teal-400/60'
                    }`}
                  >
                    05
                  </span>
                  <span>全景视窗</span>
                </div>
                <div className="font-display text-sm font-bold">
                  {fullscreenMode !== 'off' ? '退出全屏' : '全屏显示'}
                </div>
                <div className={`text-[11px] font-mono-tabular ${isLight ? 'text-teal-800/80' : 'text-teal-200/80'}`}>
                  {gpuBackendName} · v{CURRENT_VERSION_INFO.version}
                </div>
              </div>
              {fullscreenMode !== 'off' ? (
                <Minimize2 className={`w-4 h-4 shrink-0 ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`} />
              ) : (
                <Maximize2 className={`w-4 h-4 shrink-0 ${isLight ? 'text-teal-700' : 'text-teal-300'}`} />
              )}
            </button>
          </div>
        </div>

        {/* 70%-Screen Giant Hero Planet Preview Modal (Synced Algorithms + Orbital Touch-Strip Parameter Matrix) */}
        {isPlanetExpanded70 && (
          <div
            data-testid="planet-expanded-70-overlay"
            className="fixed inset-0 z-50 w-screen h-screen bg-[#02050d] text-slate-100 overflow-hidden select-none"
          >
            {/* Full-Viewport Interactive 70%-Scale 3D Planet Model Backdrop */}
            <div className="absolute inset-0">
              <InteractivePlanetGlobeModel
                config={planetConfigForLaunch}
                width={expandedViewport.width}
                height={expandedViewport.height}
                interactive={true}
                showLiveSliders={false}
                showAlgorithmSwitcher={true}
                previewAlgorithm={previewAlgorithm}
                onChangePreviewAlgorithm={setPreviewAlgorithm}
                planetCenterBiasX={0.65}
                planetCenterBiasY={0.52}
                baseRadiusFraction={0.46}
                showSpaceBackdrop={true}
                seamlessCanvas={true}
                isExpanded70={true}
              />
            </div>

            {/* Subtle left gradient scrim */}
            <div className="absolute inset-y-0 left-0 w-full max-w-2xl bg-gradient-to-r from-[#02050d]/88 via-[#02050d]/50 to-transparent pointer-events-none" />

            {/* Top-Right Collapse / Exit Control */}
            <div className="absolute top-4 right-5 z-20 flex items-center gap-2">
              <span className="hidden sm:inline-flex items-center px-2.5 h-8 rounded-lg border border-sky-400/30 bg-[#050c1d]/80 text-[11px] font-mono-tabular text-sky-200 backdrop-blur-md">
                R₀={planetConfigForLaunch.radius}m · 约 {fmtVoxelCountCompact(estVoxels)} 体素 · 水圈 {waterPct}%
              </span>
              <button
                type="button"
                data-testid="planet-collapse-70-btn"
                onClick={() => setIsPlanetExpanded70(false)}
                className="h-8 px-3 rounded-lg border border-sky-300/60 bg-[#07152e]/90 hover:bg-sky-500 hover:text-slate-950 text-sky-100 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-lg backdrop-blur-md transition-colors"
                title="收起巨幕视图 (ESC)"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>退出放大 (ESC)</span>
              </button>
            </div>

            {/* Left Hero Overlay + Expanded Orbital Touch-Strip Parameter Matrix */}
            <div className="relative z-10 h-full flex flex-col justify-between p-5 sm:p-8 md:p-10 pointer-events-none">
              <div className="max-w-lg space-y-3.5 mt-7 sm:mt-8 pointer-events-auto">
                {/* Brand / Planet Header */}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full border border-sky-400/50 bg-sky-500/15 flex items-center justify-center shadow-[0_0_24px_rgba(56,189,248,0.3)] shrink-0">
                    <Orbit className="w-5 h-5 text-sky-300" />
                  </div>
                  <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow">
                      {activePlanetTile?.title ?? 'Metabolism'}
                    </h1>
                    <div className="text-xs text-sky-300/90 font-medium">
                      星球体素沙盒 · 等值面地形与流体物理引擎
                    </div>
                  </div>
                </div>

                {/* Primary Sky-Blue CTA Row */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => {
                      setIsPlanetExpanded70(false);
                      onGenerateAndEnter(planetConfigForLaunch);
                    }}
                    className="h-10 px-5 rounded-lg bg-[#4da8ec] hover:bg-[#64b7f5] text-slate-950 font-bold text-xs sm:text-sm flex items-center gap-2 cursor-pointer shadow-[0_6px_28px_rgba(77,168,236,0.4)] transition-colors"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>降落星球并开始创造 #{planetConfigForLaunch.seed}</span>
                  </button>
                  {latestSave && (
                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={() => {
                        setIsPlanetExpanded70(false);
                        onLoadSaveSlot(latestSave.id);
                      }}
                      className="h-10 px-3.5 rounded-lg border border-emerald-400/50 bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer backdrop-blur-md"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>续玩存档</span>
                    </button>
                  )}
                </div>

                {/* Unified Smart Touch-Strip Orbital Parameter Matrix (Zero raw <input type="range">) */}
                <div className="rounded-xl border border-white/15 bg-[#040a18]/82 p-3 space-y-2 backdrop-blur-md shadow-2xl">
                  <div className="flex items-center justify-between text-[11px] font-mono-tabular text-sky-300 border-b border-white/10 pb-1.5">
                    <span>环绕式高级触控条参数台 · #{planetConfigForLaunch.seed}</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdatePlanetConfig({ hasArch: !planetConfigForLaunch.hasArch })
                        }
                        className={`px-2 py-0.5 rounded border text-[10px] cursor-pointer ${
                          planetConfigForLaunch.hasArch
                            ? 'border-amber-300 bg-amber-500/30 text-amber-100'
                            : 'border-slate-700 bg-slate-900 text-slate-400'
                        }`}
                      >
                        天然岩拱 {planetConfigForLaunch.hasArch ? '开' : '关'}
                      </button>
                      <button
                        type="button"
                        onClick={onRandomSeed}
                        className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-sky-200 flex items-center gap-1 cursor-pointer"
                      >
                        <Shuffle className="w-3 h-3" />
                        <span>随机</span>
                      </button>
                    </div>
                  </div>

                  {/* Preset Star Chips */}
                  <div className="flex flex-wrap gap-1">
                    {planetTiles.slice(0, 5).map((pt) => (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => onSelectPlanetTile(pt.id)}
                        className={`h-6 px-2 rounded border text-[10.5px] cursor-pointer ${
                          pt.id === activePlanetTile?.id
                            ? 'border-sky-300 bg-sky-500/35 text-white font-semibold'
                            : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-sky-400/60'
                        }`}
                      >
                        {pt.title}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="text-[10px] text-slate-300 mb-0.5">星球半径 R₀ (0.5~100km)</div>
                      <NumericCadInput
                        value={planetConfigForLaunch.radius}
                        unit="m"
                        minValid={PLANET_SEED_PARAM_LIMITS.radius.min}
                        maxValid={PLANET_SEED_PARAM_LIMITS.radius.max}
                        sliderScale="log"
                        sliderMin={PLANET_SEED_PARAM_LIMITS.radius.min}
                        sliderMax={PLANET_SEED_PARAM_LIMITS.radius.max}
                        ariaLabel="巨幕星球半径"
                        accentColor="#38bdf8"
                        theme="dark"
                        onChangeValue={(v) => onUpdatePlanetConfig({ radius: v })}
                      />
                    </div>

                    <div>
                      <div className="text-[10px] text-slate-300 mb-0.5">体素精度 (6~5亿块)</div>
                      <NumericCadInput
                        value={planetConfigForLaunch.voxelRadius}
                        integer
                        unit="块"
                        minValid={PLANET_SEED_PARAM_LIMITS.voxelRadius.min}
                        maxValid={PLANET_SEED_PARAM_LIMITS.voxelRadius.max}
                        sliderScale="log"
                        sliderMin={PLANET_SEED_PARAM_LIMITS.voxelRadius.min}
                        sliderMax={PLANET_SEED_PARAM_LIMITS.voxelRadius.max}
                        ariaLabel="巨幕体素精度"
                        accentColor="#22d3ee"
                        theme="dark"
                        onChangeValue={(v) => onUpdatePlanetConfig({ voxelRadius: v })}
                      />
                    </div>

                    <div>
                      <div className="text-[10px] text-slate-300 mb-0.5">大陆起伏 (0~24)</div>
                      <NumericCadInput
                        value={planetConfigForLaunch.continentAmp}
                        minValid={PLANET_SEED_PARAM_LIMITS.continentAmp.min}
                        maxValid={PLANET_SEED_PARAM_LIMITS.continentAmp.max}
                        sliderMin={PLANET_SEED_PARAM_LIMITS.continentAmp.min}
                        sliderMax={PLANET_SEED_PARAM_LIMITS.continentAmp.max}
                        sliderStep={0.1}
                        ariaLabel="巨幕大陆起伏"
                        accentColor="#34d399"
                        theme="dark"
                        onChangeValue={(v) => onUpdatePlanetConfig({ continentAmp: v })}
                      />
                    </div>

                    <div>
                      <div className="text-[10px] text-slate-300 mb-0.5">山脊崎岖 (0~24)</div>
                      <NumericCadInput
                        value={planetConfigForLaunch.ridgeAmp}
                        minValid={PLANET_SEED_PARAM_LIMITS.ridgeAmp.min}
                        maxValid={PLANET_SEED_PARAM_LIMITS.ridgeAmp.max}
                        sliderMin={PLANET_SEED_PARAM_LIMITS.ridgeAmp.min}
                        sliderMax={PLANET_SEED_PARAM_LIMITS.ridgeAmp.max}
                        sliderStep={0.1}
                        ariaLabel="巨幕山脊崎岖"
                        accentColor="#f59e0b"
                        theme="dark"
                        onChangeValue={(v) => onUpdatePlanetConfig({ ridgeAmp: v })}
                      />
                    </div>

                    <div>
                      <div className="text-[10px] text-slate-300 mb-0.5">褶皱频率 (0.2~16)</div>
                      <NumericCadInput
                        value={planetConfigForLaunch.ridgeFreq}
                        minValid={PLANET_SEED_PARAM_LIMITS.ridgeFreq.min}
                        maxValid={PLANET_SEED_PARAM_LIMITS.ridgeFreq.max}
                        sliderMin={PLANET_SEED_PARAM_LIMITS.ridgeFreq.min}
                        sliderMax={PLANET_SEED_PARAM_LIMITS.ridgeFreq.max}
                        sliderStep={0.1}
                        ariaLabel="巨幕褶皱频率"
                        accentColor="#fb7185"
                        theme="dark"
                        onChangeValue={(v) => onUpdatePlanetConfig({ ridgeFreq: v })}
                      />
                    </div>

                    <div>
                      <div className="text-[10px] text-slate-300 mb-0.5">海洋水圈 (0~5.0×)</div>
                      <NumericCadInput
                        value={planetConfigForLaunch.waterFill}
                        unit="×"
                        minValid={PLANET_SEED_PARAM_LIMITS.waterFill.min}
                        maxValid={PLANET_SEED_PARAM_LIMITS.waterFill.max}
                        sliderMin={PLANET_SEED_PARAM_LIMITS.waterFill.min}
                        sliderMax={PLANET_SEED_PARAM_LIMITS.waterFill.max}
                        sliderStep={0.05}
                        ariaLabel="巨幕海洋水圈"
                        accentColor="#0ea5e9"
                        theme="dark"
                        onChangeValue={(v) => onUpdatePlanetConfig({ waterFill: v })}
                      />
                    </div>

                    <div>
                      <div className="text-[10px] text-slate-300 mb-0.5">陨坑数量 / 深度</div>
                      <div className="grid grid-cols-2 gap-1">
                        <NumericCadInput
                          value={planetConfigForLaunch.craterCount}
                          integer
                          unit="座"
                          minValid={PLANET_SEED_PARAM_LIMITS.craterCount.min}
                          maxValid={PLANET_SEED_PARAM_LIMITS.craterCount.max}
                          sliderMin={PLANET_SEED_PARAM_LIMITS.craterCount.min}
                          sliderMax={PLANET_SEED_PARAM_LIMITS.craterCount.max}
                          sliderStep={1}
                          ariaLabel="巨幕陨坑数"
                          accentColor="#fb923c"
                          theme="dark"
                          onChangeValue={(v) => onUpdatePlanetConfig({ craterCount: v })}
                        />
                        <NumericCadInput
                          value={planetConfigForLaunch.craterDepth}
                          unit="m"
                          minValid={PLANET_SEED_PARAM_LIMITS.craterDepth.min}
                          maxValid={PLANET_SEED_PARAM_LIMITS.craterDepth.max}
                          sliderMin={PLANET_SEED_PARAM_LIMITS.craterDepth.min}
                          sliderMax={PLANET_SEED_PARAM_LIMITS.craterDepth.max}
                          sliderStep={0.2}
                          ariaLabel="巨幕陨坑深度"
                          accentColor="#f97316"
                          theme="dark"
                          onChangeValue={(v) => onUpdatePlanetConfig({ craterDepth: v })}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] text-slate-300 mb-0.5">溶洞密度 / 晶矿</div>
                      <div className="grid grid-cols-2 gap-1">
                        <NumericCadInput
                          value={planetConfigForLaunch.caveDensity}
                          unit="×"
                          minValid={PLANET_SEED_PARAM_LIMITS.caveDensity.min}
                          maxValid={PLANET_SEED_PARAM_LIMITS.caveDensity.max}
                          sliderMin={PLANET_SEED_PARAM_LIMITS.caveDensity.min}
                          sliderMax={PLANET_SEED_PARAM_LIMITS.caveDensity.max}
                          sliderStep={0.1}
                          ariaLabel="巨幕溶洞密度"
                          accentColor="#818cf8"
                          theme="dark"
                          onChangeValue={(v) => onUpdatePlanetConfig({ caveDensity: v })}
                        />
                        <NumericCadInput
                          value={planetConfigForLaunch.crystalRichness}
                          minValid={PLANET_SEED_PARAM_LIMITS.crystalRichness.min}
                          maxValid={PLANET_SEED_PARAM_LIMITS.crystalRichness.max}
                          sliderMin={PLANET_SEED_PARAM_LIMITS.crystalRichness.min}
                          sliderMax={PLANET_SEED_PARAM_LIMITS.crystalRichness.max}
                          sliderStep={0.05}
                          ariaLabel="巨幕晶矿丰度"
                          accentColor="#a78bfa"
                          theme="dark"
                          onChangeValue={(v) => onUpdatePlanetConfig({ crystalRichness: v })}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Control Hint Bar */}
              <div className="text-[11px] font-mono-tabular text-slate-400/90 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>左键拖拽 旋转星球视角</span>
                <span>·</span>
                <span>滚轮 独立放大缩小（已隔离界面滚动）</span>
                <span>·</span>
                <span>点击滑块右侧工作台按钮展开精密数轴/摇杆</span>
                <span>·</span>
                <span>ESC 退出 70% 巨幕预览</span>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }


  /* 10. ASTRONOMICAL CODEX (铜版星盘 · 支持白天古羊皮星象手稿 / 黑夜黑曜石金箔星盘) */
  return (
    <div
      data-testid="main-tile-mosaic"
      data-dock={dockSide}
      className={`flex-1 min-h-0 flex items-center ${isRightDock ? 'justify-end' : isLeftDock ? 'justify-start' : 'justify-center'} py-1 ${
        isLight ? 'text-stone-950' : 'text-amber-50'
      }`}
    >
      <div className={`max-w-6xl w-full ${edgeMarginCls} grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch`}>
        {/* Engraved Brass Astrolabe Codex */}
        <section
          data-scrub-section="01·星象手稿"
          className={`lg:col-span-7 ${isRightDock ? 'lg:order-2' : ''} rounded-sm border p-4 sm:p-5 flex flex-col justify-between gap-3 ${
            isLight
              ? 'border-amber-700/60 ring-1 ring-inset ring-amber-600/25 bg-gradient-to-br from-[#fdf8ed] via-[#f8eed8] to-[#f1e1c0]'
              : 'border-amber-500/55 ring-1 ring-inset ring-amber-400/20 bg-gradient-to-br from-[#19120b] via-[#120d08] to-[#0a0806]'
          }`}
        >
          <div
            className={`flex flex-wrap items-center justify-between gap-4 border-b pb-3 ${
              isRightDock ? 'flex-row-reverse text-right' : ''
            } ${
              isLight ? 'border-amber-800/25' : 'border-amber-500/30'
            }`}
          >
            <div className="space-y-1 min-w-0">
              <div
                className={`font-mono-tabular text-[11px] flex items-center gap-1.5 ${
                  isLight ? 'text-amber-800 font-semibold' : 'text-amber-400'
                }`}
              >
                <span
                  data-jump-left-anchor="true"
                  className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                    isLight
                      ? 'bg-amber-100 text-amber-900 border-amber-700/60'
                      : 'bg-amber-950/80 text-amber-200 border-amber-400/60'
                  }`}
                >
                  01
                </span>
                <Compass className="w-3.5 h-3.5 shrink-0" />
                <span>CODEX METABOLICA // 档案 {saves.length} · 天体图录 {planetTiles.length}</span>
              </div>
              <h2 className={`font-display text-2xl sm:text-3xl font-bold tracking-wide ${isLight ? 'text-stone-950' : 'text-[#f7ecd2]'}`}>
                {activePlanetTile?.title ?? worldSpec.title}
              </h2>
              <p className={`text-xs ${isLight ? 'text-stone-700' : 'text-amber-200/75'}`}>
                {latestSave
                  ? `羊皮手稿存档「${latestSave.name}」(#${latestSave.seed})`
                  : activePlanetTile?.notes || worldSpec.subtitle}
              </p>
            </div>

            {/* Engraved Brass Astrolabe Wheel */}
            <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
              <svg
                viewBox="0 0 120 120"
                className="absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                <circle cx="60" cy="60" r="56" fill="none" stroke={isLight ? '#92400e' : '#d97706'} strokeOpacity="0.65" strokeWidth="1.2" />
                <circle cx="60" cy="60" r="50" fill="none" stroke={isLight ? '#0f766e' : '#2dd4bf'} strokeOpacity="0.5" strokeWidth="1" strokeDasharray="2 4" />
                <ellipse cx="60" cy="60" rx="54" ry="20" transform="rotate(28 60 60)" fill="none" stroke={isLight ? '#b45309' : '#f59e0b'} strokeOpacity="0.5" />
                <ellipse cx="60" cy="60" rx="54" ry="20" transform="rotate(-28 60 60)" fill="none" stroke={isLight ? '#b45309' : '#f59e0b'} strokeOpacity="0.35" />
              </svg>
              <PlanetPreviewDisc config={planetConfigForLaunch} size={66} />
            </div>
          </div>

          {/* Celestial Presets & Alchemical Quick Settings */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {planetTiles.slice(0, 5).map((pt) => (
                <button
                  key={pt.id}
                  type="button"
                  onClick={() => onSelectPlanetTile(pt.id)}
                  className={`h-7 px-2.5 rounded-xs border text-xs cursor-pointer transition-colors ${
                    pt.id === activePlanetTile?.id
                      ? isLight
                        ? 'border-amber-800 bg-amber-700 text-amber-50 font-bold'
                        : 'border-amber-300 bg-amber-500/25 text-amber-100 font-bold'
                      : isLight
                        ? 'border-amber-700/35 bg-white/80 text-stone-800 hover:border-amber-700'
                        : 'border-amber-500/30 bg-[#1a130b] text-amber-200/80 hover:border-amber-400/60'
                  }`}
                >
                  {pt.title}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  aria-label="主种子"
                  value={seedText}
                  onChange={(e) => onChangeSeedText(e.target.value)}
                  className={`flex-1 min-w-0 h-8 rounded-xs border px-2.5 text-xs font-mono-tabular focus:outline-none ${
                    isLight
                      ? 'border-amber-700/50 bg-white text-stone-950 focus:border-amber-800'
                      : 'border-amber-500/45 bg-[#0c0905] text-amber-100 focus:border-amber-300'
                  }`}
                />
                <button
                  type="button"
                  onClick={onRandomSeed}
                  className={`h-8 px-2.5 rounded-xs border text-xs flex items-center gap-1 cursor-pointer shrink-0 ${
                    isLight
                      ? 'border-amber-700 bg-amber-200 hover:bg-amber-300 text-stone-950 font-semibold'
                      : 'border-amber-400/60 bg-amber-900/40 hover:bg-amber-800/60 text-amber-100'
                  }`}
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>占星</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                {QUICK_QUALITY.map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => onChangeQualityTier?.(q.id)}
                    className={`h-7 px-2 rounded-xs border text-[11px] cursor-pointer ${
                      qualityTier === q.id
                        ? isLight
                          ? 'border-teal-700 bg-teal-700 text-white font-semibold'
                          : 'border-teal-300 bg-teal-500/25 text-teal-100 font-semibold'
                        : isLight
                          ? 'border-amber-700/35 bg-white/75 text-stone-800'
                          : 'border-amber-500/25 text-amber-200/75 hover:text-amber-100'
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className={`font-mono-tabular ${isLight ? 'text-amber-800 font-bold' : 'text-amber-300/80'}`}>界面:</span>
              {UI_LAYOUT_MODE_META.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeUiLayoutMode?.(m.id)}
                  className={`h-6 px-2 rounded-xs border text-[11px] cursor-pointer ${
                    uiLayoutMode === m.id
                      ? isLight
                        ? 'border-amber-800 bg-amber-700 text-white'
                        : 'border-amber-300 bg-amber-500/25 text-amber-100'
                      : isLight
                        ? 'border-amber-700/35 bg-white/70 text-stone-800'
                        : 'border-amber-500/25 text-amber-200/70'
                  }`}
                >
                  {m.shortLabel}
                </button>
              ))}
              <span className={`font-mono-tabular ml-1 ${isLight ? 'text-teal-800 font-bold' : 'text-teal-300/80'}`}>移动:</span>
              {LOCOMOTION_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeLocomotionMode?.(m.id)}
                  className={`h-6 px-2 rounded-xs border text-[11px] cursor-pointer ${
                    locomotionMode === m.id
                      ? isLight
                        ? 'border-teal-800 bg-teal-700 text-white'
                        : 'border-teal-300 bg-teal-500/25 text-teal-100'
                      : isLight
                        ? 'border-amber-700/35 bg-white/70 text-stone-800'
                        : 'border-amber-500/25 text-amber-200/70'
                  }`}
                >
                  {m.shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div
            className={`pt-3 border-t flex flex-wrap items-center justify-between gap-2 ${
              isRightDock ? 'flex-row-reverse' : ''
            } ${
              isLight ? 'border-amber-800/25' : 'border-amber-500/30'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isGenerating}
                onClick={() => onGenerateAndEnter(planetConfigForLaunch)}
                className="h-9 px-4 rounded-xs bg-gradient-to-r from-[#d97706] to-[#f59e0b] hover:brightness-105 text-stone-950 font-extrabold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>启封世界 #{planetConfigForLaunch.seed}</span>
              </button>
              {latestSave && (
                <button
                  type="button"
                  data-testid="main-quick-continue-btn"
                  disabled={isGenerating}
                  onClick={() => onLoadSaveSlot(latestSave.id)}
                  className="h-9 px-3.5 rounded-xs bg-[#2dd4bf] hover:bg-[#5eead4] text-stone-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>续写手稿</span>
                </button>
              )}
            </div>

            <button
              type="button"
              data-testid="main-tile-worlds"
              onClick={() => onOpenSubmenu('worlds')}
              className={`h-9 px-3 rounded-xs border text-xs flex items-center gap-1 cursor-pointer ${
                isLight
                  ? 'border-amber-700 bg-white hover:bg-amber-100 text-stone-950 font-semibold'
                  : 'border-amber-400/50 bg-[#1a130b] hover:border-amber-300 text-amber-100'
              }`}
            >
              <span>星象与存档卷轴</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* 4 Copper & Verdigris Codex Plates */}
        <div className={`lg:col-span-5 ${isRightDock ? 'lg:order-1' : ''} grid grid-cols-1 sm:grid-cols-2 gap-2.5`}>
          <button
            type="button"
            data-testid="main-tile-settings"
            data-scrub-section="02·系统设置"
            onClick={() => onOpenSubmenu('settings')}
            className={`rounded-sm border p-4 flex flex-col justify-between gap-3 text-left cursor-pointer ${
              isLight
                ? 'border-amber-700/55 bg-gradient-to-br from-amber-100 to-amber-50 hover:border-amber-800 text-stone-950'
                : 'border-amber-500/50 bg-gradient-to-br from-[#291a0a] to-[#140d05] hover:border-amber-300 text-[#f7ecd2]'
            }`}
          >
            <div className={`flex items-center justify-between font-mono-tabular text-xs ${isLight ? 'text-amber-800 font-bold' : 'text-amber-300'}`}>
              <span className="flex items-center gap-1.5">
                <span
                  data-jump-left-anchor="true"
                  className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                    isLight
                      ? 'bg-amber-100 text-amber-900 border-amber-700/60'
                      : 'bg-amber-950/80 text-amber-200 border-amber-400/60'
                  }`}
                >
                  02
                </span>
                <span>PLATE I · 律法</span>
              </span>
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold">{settingsSpec.title}</h3>
              <p className={`text-[11px] mt-1 ${isLight ? 'text-stone-700' : 'text-amber-200/75'}`}>
                {gravityScale}g · {qualityLabel}
              </p>
            </div>
            <div className={`pt-2 border-t flex items-center justify-between text-[11px] ${isLight ? 'border-amber-700/25 text-amber-900' : 'border-amber-500/25 text-amber-200'}`}>
              <span>调节天体参数</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </button>

          <button
            type="button"
            data-testid="main-tile-browser"
            data-scrub-section="03·网页适配"
            onClick={() => onOpenSubmenu('browser')}
            className={`rounded-sm border p-4 flex flex-col justify-between gap-3 text-left cursor-pointer ${
              isLight
                ? 'border-teal-700/55 bg-gradient-to-br from-teal-100 to-emerald-50 hover:border-teal-800 text-teal-950'
                : 'border-teal-500/50 bg-gradient-to-br from-[#082420] to-[#041210] hover:border-teal-300 text-teal-50'
            }`}
          >
            <div className={`flex items-center justify-between font-mono-tabular text-xs ${isLight ? 'text-teal-800 font-bold' : 'text-teal-300'}`}>
              <span className="flex items-center gap-1.5">
                <span
                  data-jump-left-anchor="true"
                  className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                    isLight
                      ? 'bg-teal-100 text-teal-900 border-teal-700/60'
                      : 'bg-teal-950/80 text-teal-200 border-teal-400/60'
                  }`}
                >
                  03
                </span>
                <span>PLATE II · 铜绿</span>
              </span>
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold">{browserSpec.title}</h3>
              <p className={`text-[11px] mt-1 font-mono-tabular ${isLight ? 'text-teal-800' : 'text-teal-200/75'}`}>
                {containerShort} · {enabledAdaptCount}/7 启用
              </p>
            </div>
            <div className={`pt-2 border-t flex items-center justify-between text-[11px] ${isLight ? 'border-teal-700/25 text-teal-900' : 'border-teal-500/25 text-teal-200'}`}>
              <span>容器专项适配</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </button>

          <button
            type="button"
            data-testid="main-tile-help"
            data-scrub-section="04·帮助典籍"
            onClick={() => onOpenSubmenu('help')}
            className={`rounded-sm border p-4 flex flex-col justify-between gap-3 text-left cursor-pointer ${
              isLight
                ? 'border-orange-700/55 bg-gradient-to-br from-orange-100 to-amber-50 hover:border-orange-800 text-orange-950'
                : 'border-orange-500/50 bg-gradient-to-br from-[#2a1309] to-[#140904] hover:border-orange-300 text-orange-50'
            }`}
          >
            <div className={`flex items-center justify-between font-mono-tabular text-xs ${isLight ? 'text-orange-800 font-bold' : 'text-orange-300'}`}>
              <span className="flex items-center gap-1.5">
                <span
                  data-jump-left-anchor="true"
                  className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                    isLight
                      ? 'bg-orange-100 text-orange-900 border-orange-700/60'
                      : 'bg-orange-950/80 text-orange-200 border-orange-400/60'
                  }`}
                >
                  04
                </span>
                <span>PLATE III · 典籍</span>
              </span>
              <HelpCircle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold">{helpSpec.title}</h3>
              <p className={`text-[11px] mt-1 ${isLight ? 'text-orange-900/80' : 'text-orange-200/75'}`}>
                视角 · 热力学 · 操作典籍
              </p>
            </div>
            <div className={`pt-2 border-t flex items-center justify-between text-[11px] ${isLight ? 'border-orange-700/25 text-orange-900' : 'border-orange-500/25 text-orange-200'}`}>
              <span>阅读图册</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </button>

          <button
            type="button"
            data-testid="title-fullscreen-btn"
            data-scrub-section="05·全屏观测"
            onClick={() => onToggleFullscreen?.()}
            className={`rounded-sm border p-4 flex flex-col justify-between gap-3 text-left cursor-pointer ${
              isLight
                ? 'border-yellow-700/55 bg-gradient-to-br from-yellow-100 to-amber-50 hover:border-yellow-800 text-yellow-950'
                : 'border-yellow-500/50 bg-gradient-to-br from-[#231b08] to-[#110d04] hover:border-yellow-300 text-yellow-50'
            }`}
          >
            <div className={`flex items-center justify-between font-mono-tabular text-xs ${isLight ? 'text-yellow-800 font-bold' : 'text-yellow-300'}`}>
              <span className="flex items-center gap-1.5">
                <span
                  data-jump-left-anchor="true"
                  className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                    isLight
                      ? 'bg-yellow-100 text-yellow-900 border-yellow-700/60'
                      : 'bg-yellow-950/80 text-yellow-200 border-yellow-400/60'
                  }`}
                >
                  05
                </span>
                <span>PLATE IV · 观测</span>
              </span>
              {fullscreenMode !== 'off' ? (
                <Minimize2 className={`w-4 h-4 ${isLight ? 'text-teal-700' : 'text-teal-300'}`} />
              ) : (
                <Maximize2 className={`w-4 h-4 ${isLight ? 'text-yellow-800' : 'text-yellow-300'}`} />
              )}
            </div>
            <div>
              <h3 className="font-display text-base font-bold">
                {fullscreenMode !== 'off' ? '退出全屏' : '全屏视口'}
              </h3>
              <p className={`text-[11px] mt-1 font-mono-tabular ${isLight ? 'text-yellow-900/80' : 'text-yellow-200/75'}`}>
                <Cpu className="w-3 h-3 inline mr-1" />
                {gpuBackendName} · v{CURRENT_VERSION_INFO.version}
              </p>
            </div>
            <div className={`pt-2 border-t flex items-center justify-between text-[11px] ${isLight ? 'border-yellow-700/25 text-yellow-900' : 'border-yellow-500/25 text-yellow-200'}`}>
              <span>{fullscreenMode !== 'off' ? '恢复窗口' : '展开视野'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
