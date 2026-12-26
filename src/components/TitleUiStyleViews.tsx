import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Cpu,
  Droplets,
  HelpCircle,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Play,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
} from 'lucide-react';
import { CURRENT_VERSION_INFO } from '../engine/appVersion';
import { FullscreenRuntimeMode } from '../engine/browserAdapt';
import {
  getUiLayoutLabel,
  LOCOMOTION_MODES,
  PlayerLocomotionMode,
  UI_LAYOUT_MODE_META,
  UiLayoutMode,
} from '../engine/locomotion';
import { PlanetSaveSummary } from '../engine/persistence';
import { RenderQualityPreset } from '../engine/renderQuality';
import {
  MAIN_LAUNCHER_TILE_SPECS,
  PlanetTileItem,
  TitleAppearanceMode,
  TitleStartDensityMode,
  TitleSubmenuId,
} from '../engine/seedTiles';
import { PlanetSeedConfig } from '../engine/voxelPlanet';
import { CameraMode, SandboxConfig } from '../engine/webgpuScene';
import { ScrubberDockSide } from '../engine/customScrollbar';
import { PlanetPreviewDisc } from './DesktopLiveTileCard';
import { TitleUiStyleViewsCosmic } from './TitleUiStyleViewsCosmic';

export interface TitleUiStyleRenderProps {
  mode: Exclude<TitleStartDensityMode, 'chronometer_wide' | 'minimal' | 'dense'>;
  appearanceMode: TitleAppearanceMode;
  dockSide?: ScrubberDockSide;
  saves: PlanetSaveSummary[];
  planetTiles: PlanetTileItem[];
  activePlanetTile: PlanetTileItem | null;
  planetConfigForLaunch: PlanetSeedConfig;
  latestSave: PlanetSaveSummary | null;
  seedText: string;
  isGenerating: boolean;
  uiLayoutMode: UiLayoutMode;
  locomotionMode: PlayerLocomotionMode;
  gravityScale: number;
  playerScale: number;
  qualityTier: RenderQualityPreset;
  qualityLabel: string;
  activeCameraMode: CameraMode;
  gpuBackendName: string;
  containerShort: string;
  enabledAdaptCount: number;
  fullscreenMode: FullscreenRuntimeMode;
  onSelectPlanetTile: (id: string) => void;
  onChangeSeedText: (val: string) => void;
  onRandomSeed: () => void;
  onUpdatePlanetConfig: (partial: Partial<PlanetSeedConfig>) => void;
  onGenerateAndEnter: (cfg: PlanetSeedConfig, openCompanion?: boolean) => void;
  onLoadSaveSlot: (slotId: string) => void;
  onOpenSubmenu: (submenu: TitleSubmenuId) => void;
  onChangeUiLayoutMode?: (mode: UiLayoutMode) => void;
  onChangeLocomotionMode?: (mode: PlayerLocomotionMode) => void;
  onChangeGravityScale?: (g: number) => void;
  onChangePlayerScale?: (scale: number) => void;
  onChangeQualityTier?: (tier: RenderQualityPreset) => void;
  onUpdateConfig?: (partial: Partial<SandboxConfig>) => void;
  onToggleFullscreen?: () => void;
  /** When true (high zoom / short viewport), simplify the first tile and enlarge its primary typography instead of shrinking */
  simplifyPrimaryTile?: boolean;
}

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

function fmtVoxelCountShort(v: number): string {
  if (v >= 1e8) return `${Number((v / 1e8).toFixed(1))}亿`;
  if (v >= 1e6) return `${Number((v / 1e6).toFixed(1))}M`;
  if (v >= 1000) return `${(v / 1000).toFixed(0)}k`;
  return String(Math.round(v));
}

export const TitleUiStyleViews: React.FC<TitleUiStyleRenderProps> = ({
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
  const worldSpec = MAIN_LAUNCHER_TILE_SPECS[0];
  const settingsSpec = MAIN_LAUNCHER_TILE_SPECS[1];
  const browserSpec = MAIN_LAUNCHER_TILE_SPECS[2];
  const helpSpec = MAIN_LAUNCHER_TILE_SPECS[3];

  if (
    mode === 'constructivism' ||
    mode === 'scifi_command' ||
    mode === 'spore_galaxy' ||
    mode === 'planetary_atlas' ||
    mode === 'astronomical_codex'
  ) {
    return (
      <TitleUiStyleViewsCosmic
        mode={mode}
        appearanceMode={appearanceMode}
        dockSide={dockSide}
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
        qualityLabel={qualityLabel}
        activeCameraMode={activeCameraMode}
        gpuBackendName={gpuBackendName}
        containerShort={containerShort}
        enabledAdaptCount={enabledAdaptCount}
        fullscreenMode={fullscreenMode}
        onSelectPlanetTile={onSelectPlanetTile}
        onChangeSeedText={onChangeSeedText}
        onRandomSeed={onRandomSeed}
        onUpdatePlanetConfig={onUpdatePlanetConfig}
        onGenerateAndEnter={onGenerateAndEnter}
        onLoadSaveSlot={onLoadSaveSlot}
        onOpenSubmenu={onOpenSubmenu}
        onChangeUiLayoutMode={onChangeUiLayoutMode}
        onChangeLocomotionMode={onChangeLocomotionMode}
        onChangeGravityScale={onChangeGravityScale}
        onChangePlayerScale={onChangePlayerScale}
        onChangeQualityTier={onChangeQualityTier}
        onUpdateConfig={onUpdateConfig}
        onToggleFullscreen={onToggleFullscreen}
        simplifyPrimaryTile={simplifyPrimaryTile}
      />
    );
  }

  /* 1. ORBITAL GLASS (极光星环玻璃 · 白天冰晶玻璃 / 黑夜极光蓝玻璃) */
  if (mode === 'orbital_glass') {
    return (
      <div
        data-testid="main-tile-mosaic"
        data-dock={dockSide}
        className={`flex-1 min-h-0 flex items-center ${isRightDock ? 'justify-end' : isLeftDock ? 'justify-start' : 'justify-center'} py-1 ${
          isLight ? 'text-slate-950' : 'text-slate-100'
        }`}
      >
        <div className={`max-w-6xl w-full ${edgeMarginCls} grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch`}>
          {/* Translucent Frosted Orbital Sphere Hero */}
          <section
            data-scrub-section="01·星际启程"
            data-tile-primary="true"
            data-tile-simplified={simplifyPrimaryTile ? 'true' : undefined}
            className={`lg:col-span-7 ${isRightDock ? 'lg:order-2' : ''} rounded-xl border backdrop-blur-md flex flex-col justify-between ${
              simplifyPrimaryTile ? 'p-3 gap-2' : 'p-5 gap-4'
            } ${
              isLight
                ? 'border-sky-400/60 bg-white/80 shadow-[0_12px_36px_rgba(14,165,233,0.14)]'
                : 'border-cyan-300/35 bg-[#0b1930]/65 shadow-[0_8px_40px_rgba(14,165,233,0.12)]'
            }`}
          >
            {simplifyPrimaryTile ? (
              <>
                <div className={`flex items-center justify-between gap-3 ${isRightDock ? 'flex-row-reverse text-right' : ''}`}>
                  <div className={`flex items-center gap-2.5 min-w-0 ${isRightDock ? 'flex-row-reverse' : ''}`}>
                    <span
                      data-jump-left-anchor="true"
                      className={`font-mono-tabular text-sm font-black inline-block px-2 py-0.5 rounded-xs border shrink-0 ${
                        isLight
                          ? 'bg-sky-100 text-sky-900 border-sky-400'
                          : 'bg-sky-950/85 text-cyan-200 border-cyan-400/60'
                      }`}
                    >
                      01
                    </span>
                    <h2 className={`font-display text-2xl sm:text-3xl font-extrabold tracking-tight leading-none truncate ${isLight ? 'text-slate-950' : 'text-white'}`}>
                      {activePlanetTile?.title ?? worldSpec.title}
                    </h2>
                  </div>
                  <div className="hidden sm:flex shrink-0">
                    <PlanetPreviewDisc config={planetConfigForLaunch} size={44} />
                  </div>
                </div>
                <div className={`pt-2 border-t flex flex-wrap items-center gap-2 ${isRightDock ? 'flex-row-reverse' : ''} ${isLight ? 'border-slate-200' : 'border-white/15'}`}>
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => onGenerateAndEnter(planetConfigForLaunch)}
                    className={`h-10 px-4 rounded-lg font-bold text-sm flex items-center gap-1.5 cursor-pointer ${
                      isLight
                        ? 'bg-sky-600 hover:bg-sky-700 text-white'
                        : 'bg-gradient-to-r from-cyan-400 to-sky-400 hover:from-cyan-300 hover:to-sky-300 text-slate-950'
                    }`}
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
                      className="h-10 px-3.5 rounded-lg bg-emerald-400/90 hover:bg-emerald-300 text-slate-950 font-bold text-sm flex items-center gap-1 cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current shrink-0" />
                      <span>继续</span>
                    </button>
                  )}
                  <button
                    type="button"
                    data-testid="main-tile-worlds"
                    onClick={() => onOpenSubmenu('worlds')}
                    className={`h-10 px-3.5 rounded-lg border text-sm font-semibold flex items-center gap-1 cursor-pointer ${
                      isLight
                        ? 'border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900'
                        : 'border-white/25 bg-white/10 hover:bg-white/15 text-cyan-100'
                    }`}
                  >
                    <span>档案</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className={`flex flex-wrap items-center justify-between gap-4 ${isRightDock ? 'flex-row-reverse text-right' : ''}`}>
                  <div className="space-y-1 min-w-0">
                    <div className={`flex items-center gap-2 text-[11px] font-mono-tabular ${isLight ? 'text-sky-700 font-semibold' : 'text-cyan-300'}`}>
                      <span
                        data-jump-left-anchor="true"
                        className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                          isLight
                            ? 'bg-sky-100 text-sky-900 border-sky-300'
                            : 'bg-sky-950/80 text-cyan-200 border-cyan-400/50'
                        }`}
                      >
                        01
                      </span>
                      <span>星环玻璃视窗 · {saves.length} 存档 · {planetTiles.length} 预设星体</span>
                    </div>
                    <h2 className={`font-display text-2xl sm:text-3xl font-bold tracking-tight ${isLight ? 'text-slate-950' : 'text-white'}`}>
                      {activePlanetTile?.title ?? worldSpec.title}
                    </h2>
                    <p className={`text-xs max-w-md ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                      {latestSave
                        ? `最近存档「${latestSave.name}」(#${latestSave.seed}) · 可直接续玩或微调星体参数`
                        : activePlanetTile?.notes || worldSpec.subtitle}
                    </p>
                  </div>

                  <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
                    <svg
                      viewBox="0 0 120 120"
                      className={`absolute inset-0 w-full h-full ${isLight ? 'text-sky-500/50' : 'text-cyan-300/40'}`}
                      aria-hidden="true"
                    >
                      <circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="5 4" />
                      <ellipse cx="60" cy="60" rx="56" ry="20" transform="rotate(-22 60 60)" fill="none" stroke="#6366f1" strokeWidth="1.2" />
                    </svg>
                    <PlanetPreviewDisc config={planetConfigForLaunch} size={74} />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {planetTiles.slice(0, 5).map((pt) => (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => onSelectPlanetTile(pt.id)}
                        className={`h-7 px-3 rounded-lg border text-xs cursor-pointer transition-colors ${
                          pt.id === activePlanetTile?.id
                            ? isLight
                              ? 'border-sky-700 bg-sky-600 text-white font-semibold'
                              : 'border-cyan-300/80 bg-cyan-400/25 text-white font-semibold'
                            : isLight
                              ? 'border-sky-300 bg-sky-50/90 text-slate-800 hover:border-sky-500'
                              : 'border-white/15 bg-white/5 text-slate-300 hover:border-cyan-300/50'
                        }`}
                      >
                        {pt.title}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      aria-label="主种子"
                      value={seedText}
                      onChange={(e) => onChangeSeedText(e.target.value)}
                      className={`flex-1 min-w-0 h-8 rounded-lg border px-3 text-xs font-mono-tabular focus:outline-none ${
                        isLight
                          ? 'border-sky-300 bg-white text-slate-950 focus:border-sky-600'
                          : 'border-white/20 bg-slate-950/60 text-cyan-100 focus:border-cyan-300'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={onRandomSeed}
                      className={`h-8 px-3 rounded-lg border text-xs flex items-center gap-1 cursor-pointer shrink-0 ${
                        isLight
                          ? 'border-sky-400 bg-sky-100 hover:bg-sky-200 text-sky-900 font-semibold'
                          : 'border-cyan-300/40 bg-cyan-950/50 hover:bg-cyan-900/60 text-cyan-100'
                      }`}
                    >
                      <Shuffle className={`w-3.5 h-3.5 ${isLight ? 'text-sky-700' : 'text-cyan-300'}`} />
                      <span>随机骰子</span>
                    </button>
                  </div>
                </div>

                <div
                  className={`pt-3 border-t flex flex-wrap items-center justify-between gap-2 ${
                    isRightDock ? 'flex-row-reverse' : ''
                  } ${
                    isLight ? 'border-slate-200' : 'border-white/10'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={() => onGenerateAndEnter(planetConfigForLaunch)}
                      className={`h-9 px-4 rounded-lg font-bold text-xs flex items-center gap-1.5 cursor-pointer ${
                        isLight
                          ? 'bg-sky-600 hover:bg-sky-700 text-white'
                          : 'bg-gradient-to-r from-cyan-400 to-sky-400 hover:from-cyan-300 hover:to-sky-300 text-slate-950'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>发射进入 #{planetConfigForLaunch.seed}</span>
                    </button>
                    {latestSave && (
                      <button
                        type="button"
                        data-testid="main-quick-continue-btn"
                        disabled={isGenerating}
                        onClick={() => onLoadSaveSlot(latestSave.id)}
                        className="h-9 px-3.5 rounded-lg bg-emerald-400/90 hover:bg-emerald-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>续玩存档</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    data-testid="main-tile-worlds"
                    onClick={() => onOpenSubmenu('worlds')}
                    className={`h-9 px-3 rounded-lg border text-xs font-medium flex items-center gap-1 cursor-pointer ${
                      isLight
                        ? 'border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900'
                        : 'border-white/20 bg-white/5 hover:bg-white/10 text-cyan-100'
                    }`}
                  >
                    <span>星球与存档库</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            )}
          </section>

          {/* 4 Distinct Tinted Glass Utility Cards */}
          <div className={`lg:col-span-5 ${isRightDock ? 'lg:order-1' : ''} grid grid-cols-1 sm:grid-cols-2 gap-2.5`}>
            <button
              type="button"
              data-testid="main-tile-settings"
              data-scrub-section="02·系统设置"
              onClick={() => onOpenSubmenu('settings')}
              className={`rounded-xl border backdrop-blur-md p-4 flex flex-col justify-between gap-3 text-left cursor-pointer transition-colors ${
                isLight
                  ? 'border-indigo-300 bg-indigo-50/85 hover:border-indigo-500 text-indigo-950'
                  : 'border-indigo-300/35 bg-indigo-950/45 hover:border-indigo-300/75 text-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  data-jump-left-anchor="true"
                  className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                    isLight
                      ? 'bg-indigo-100 text-indigo-900 border-indigo-300'
                      : 'bg-indigo-950/80 text-indigo-200 border-indigo-400/50'
                  }`}
                >
                  02
                </span>
                <SlidersHorizontal className={`w-4 h-4 ${isLight ? 'text-indigo-700' : 'text-indigo-300'}`} />
              </div>
              <div>
                <h3 className="font-display text-base font-bold">{settingsSpec.title}</h3>
                <p className={`text-[11px] mt-1 ${isLight ? 'text-indigo-900/75' : 'text-indigo-100/75'}`}>
                  {gravityScale}g · {getUiLayoutLabel(uiLayoutMode)} · {qualityLabel}
                </p>
              </div>
              <div className={`text-[11px] flex items-center justify-between pt-2 border-t ${isLight ? 'border-indigo-300/50 text-indigo-800' : 'border-white/10 text-indigo-200'}`}>
                <span>配置标定</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>

            <button
              type="button"
              data-testid="main-tile-browser"
              data-scrub-section="03·网页适配"
              onClick={() => onOpenSubmenu('browser')}
              className={`rounded-xl border backdrop-blur-md p-4 flex flex-col justify-between gap-3 text-left cursor-pointer transition-colors ${
                isLight
                  ? 'border-fuchsia-300 bg-fuchsia-50/85 hover:border-fuchsia-500 text-fuchsia-950'
                  : 'border-fuchsia-300/35 bg-fuchsia-950/40 hover:border-fuchsia-300/75 text-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  data-jump-left-anchor="true"
                  className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                    isLight
                      ? 'bg-fuchsia-100 text-fuchsia-900 border-fuchsia-300'
                      : 'bg-fuchsia-950/80 text-fuchsia-200 border-fuchsia-400/50'
                  }`}
                >
                  03
                </span>
                <ShieldCheck className={`w-4 h-4 ${isLight ? 'text-fuchsia-700' : 'text-fuchsia-300'}`} />
              </div>
              <div>
                <h3 className="font-display text-base font-bold">{browserSpec.title}</h3>
                <p className={`text-[11px] mt-1 font-mono-tabular ${isLight ? 'text-fuchsia-900/75' : 'text-fuchsia-100/75'}`}>
                  {containerShort} · {enabledAdaptCount}/7 启用
                </p>
              </div>
              <div className={`text-[11px] flex items-center justify-between pt-2 border-t ${isLight ? 'border-fuchsia-300/50 text-fuchsia-800' : 'border-white/10 text-fuchsia-200'}`}>
                <span>容器适配</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>

            <button
              type="button"
              data-testid="main-tile-help"
              data-scrub-section="04·使用帮助"
              onClick={() => onOpenSubmenu('help')}
              className={`rounded-xl border backdrop-blur-md p-4 flex flex-col justify-between gap-3 text-left cursor-pointer transition-colors ${
                isLight
                  ? 'border-amber-300 bg-amber-50/85 hover:border-amber-500 text-amber-950'
                  : 'border-amber-300/35 bg-amber-950/35 hover:border-amber-300/75 text-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  data-jump-left-anchor="true"
                  className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                    isLight
                      ? 'bg-amber-100 text-amber-900 border-amber-300'
                      : 'bg-amber-950/80 text-amber-200 border-amber-400/50'
                  }`}
                >
                  04
                </span>
                <HelpCircle className={`w-4 h-4 ${isLight ? 'text-amber-800' : 'text-amber-300'}`} />
              </div>
              <div>
                <h3 className="font-display text-base font-bold">{helpSpec.title}</h3>
                <p className={`text-[11px] mt-1 ${isLight ? 'text-amber-900/75' : 'text-amber-100/75'}`}>
                  视角 · 流体拖拽 · 快捷键
                </p>
              </div>
              <div className={`text-[11px] flex items-center justify-between pt-2 border-t ${isLight ? 'border-amber-300/50 text-amber-900' : 'border-white/10 text-amber-200'}`}>
                <span>操作说明</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>

            <button
              type="button"
              data-testid="title-fullscreen-btn"
              data-scrub-section="05·全屏视口"
              onClick={() => onToggleFullscreen?.()}
              className={`rounded-xl border backdrop-blur-md p-4 flex flex-col justify-between gap-3 text-left cursor-pointer transition-colors ${
                isLight
                  ? 'border-teal-300 bg-teal-50/85 hover:border-teal-500 text-teal-950'
                  : 'border-teal-300/40 bg-teal-950/45 hover:border-teal-300/80 text-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  data-jump-left-anchor="true"
                  className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                    isLight
                      ? 'bg-teal-100 text-teal-900 border-teal-300'
                      : 'bg-teal-950/80 text-teal-200 border-teal-400/50'
                  }`}
                >
                  05
                </span>
                {fullscreenMode !== 'off' ? (
                  <Minimize2 className={`w-4 h-4 ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`} />
                ) : (
                  <Maximize2 className={`w-4 h-4 ${isLight ? 'text-teal-800' : 'text-teal-300'}`} />
                )}
              </div>
              <div>
                <h3 className="font-display text-base font-bold">
                  {fullscreenMode !== 'off' ? '退出全屏' : '全屏显示'}
                </h3>
                <p className={`text-[11px] mt-1 ${isLight ? 'text-teal-900/75' : 'text-teal-100/75'}`}>
                  {gpuBackendName} · v{CURRENT_VERSION_INFO.version}
                </p>
              </div>
              <div className={`text-[11px] flex items-center justify-between pt-2 border-t ${isLight ? 'border-teal-300/50 text-teal-900' : 'border-white/10 text-teal-200'}`}>
                <span>{fullscreenMode !== 'off' ? '恢复窗口' : '沉浸视口'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* 2. SWISS EDITORIAL (瑞士包豪斯网格 · 白天暖白纸张 / 黑夜炭墨包豪斯) */
  if (mode === 'swiss_editorial') {
    return (
      <div
        data-testid="main-tile-mosaic"
        data-dock={dockSide}
        className={`flex-1 min-h-0 flex items-center ${isRightDock ? 'justify-end' : isLeftDock ? 'justify-start' : 'justify-center'} py-1 ${
          isLight ? 'text-stone-950' : 'text-stone-100'
        }`}
      >
        <div className={`max-w-6xl w-full ${edgeMarginCls} grid grid-cols-1 lg:grid-cols-12 gap-2 items-stretch`}>
          {/* Cobalt Blue Bauhaus Poster Focal Card */}
          <section
            data-scrub-section="01·创世版图"
            data-tile-primary="true"
            data-tile-simplified={simplifyPrimaryTile ? 'true' : undefined}
            className={`lg:col-span-6 ${isRightDock ? 'lg:order-2' : ''} border flex flex-col justify-between ${
              simplifyPrimaryTile ? 'p-3 gap-2' : 'p-5 gap-4'
            } ${
              isLight
                ? 'border-stone-900 bg-[#1d4ed8] text-white'
                : 'border-stone-400/60 bg-[#172554] text-white'
            }`}
          >
            {simplifyPrimaryTile ? (
              <>
                <div className={`flex items-center justify-between gap-2.5 ${isRightDock ? 'flex-row-reverse text-right' : ''}`}>
                  <div className={`flex items-center gap-2 min-w-0 ${isRightDock ? 'flex-row-reverse' : ''}`}>
                    <span
                      data-jump-left-anchor="true"
                      className="font-mono-tabular text-sm font-black inline-block px-2 py-0.5 rounded-xs border border-blue-200/80 bg-blue-950/75 text-white shrink-0"
                    >
                      01
                    </span>
                    <h2 className="font-display text-2xl sm:text-3xl font-black tracking-tight leading-none truncate">
                      {activePlanetTile?.title ?? worldSpec.title}
                    </h2>
                  </div>
                  <div className="hidden sm:block rounded-full bg-stone-950/35 p-1 border border-white/30 shrink-0">
                    <PlanetPreviewDisc config={planetConfigForLaunch} size={42} />
                  </div>
                </div>
                <div className={`pt-2 border-t border-white/30 flex flex-wrap items-center gap-2 ${isRightDock ? 'flex-row-reverse' : ''}`}>
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => onGenerateAndEnter(planetConfigForLaunch)}
                    className="h-10 px-4 border border-stone-950 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-bold text-sm flex items-center gap-1.5 cursor-pointer"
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
                      className="h-10 px-3.5 border border-stone-950 bg-emerald-300 hover:bg-emerald-200 text-stone-950 font-bold text-sm flex items-center gap-1 cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current shrink-0" />
                      <span>继续</span>
                    </button>
                  )}
                  <button
                    type="button"
                    data-testid="main-tile-worlds"
                    onClick={() => onOpenSubmenu('worlds')}
                    className="h-10 px-3.5 border border-stone-950 bg-white hover:bg-stone-100 text-stone-950 font-bold text-sm flex items-center gap-1 cursor-pointer"
                  >
                    <span>档案</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className={`flex items-start justify-between gap-3 border-b border-white/30 pb-3 ${isRightDock ? 'flex-row-reverse text-right' : ''}`}>
                  <div>
                    <div className="flex items-center gap-2 font-mono-tabular text-xs text-blue-100">
                      <span
                        data-jump-left-anchor="true"
                        className="font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border border-blue-200/70 bg-blue-950/70 text-white shrink-0"
                      >
                        01
                      </span>
                      <span>创世版图 · 存档 {saves.length} / 预设 {planetTiles.length}</span>
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
                      {activePlanetTile?.title ?? worldSpec.title}
                    </h2>
                  </div>
                  <div className="rounded-full bg-stone-950/35 p-1.5 border border-white/30">
                    <PlanetPreviewDisc config={planetConfigForLaunch} size={56} />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1">
                    {planetTiles.slice(0, 5).map((pt) => (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => onSelectPlanetTile(pt.id)}
                        className={`h-6 px-2 border text-[11px] font-medium cursor-pointer ${
                          pt.id === activePlanetTile?.id
                            ? 'border-stone-950 bg-white text-stone-950 font-bold'
                            : 'border-white/40 bg-blue-900/50 text-white hover:bg-blue-800'
                        }`}
                      >
                        {pt.title}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      aria-label="主种子"
                      value={seedText}
                      onChange={(e) => onChangeSeedText(e.target.value)}
                      className={`flex-1 min-w-0 h-8 border px-2.5 text-xs font-mono-tabular focus:outline-none ${
                        isLight
                          ? 'border-stone-900 bg-white text-stone-950'
                          : 'border-white/40 bg-slate-950 text-white'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={onRandomSeed}
                      className="h-8 px-2.5 border border-stone-900 bg-amber-300 hover:bg-amber-200 text-stone-950 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      <span>随机</span>
                    </button>
                  </div>
                </div>

                <div className={`pt-3 border-t border-white/30 flex flex-wrap items-center justify-between gap-2 ${isRightDock ? 'flex-row-reverse' : ''}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={() => onGenerateAndEnter(planetConfigForLaunch)}
                      className="h-9 px-4 border border-stone-950 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>启动三维世界 #{planetConfigForLaunch.seed}</span>
                    </button>
                    {latestSave && (
                      <button
                        type="button"
                        data-testid="main-quick-continue-btn"
                        disabled={isGenerating}
                        onClick={() => onLoadSaveSlot(latestSave.id)}
                        className="h-9 px-3 border border-stone-950 bg-emerald-300 hover:bg-emerald-200 text-stone-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>续玩存档</span>
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    data-testid="main-tile-worlds"
                    onClick={() => onOpenSubmenu('worlds')}
                    className="h-9 px-3 border border-stone-950 bg-white hover:bg-stone-100 text-stone-950 font-semibold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <span>存档库</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            )}
          </section>

          {/* Light Pastel OR Deep Charcoal Bauhaus Color Blocks */}
          <div className={`lg:col-span-6 ${isRightDock ? 'lg:order-1' : ''} grid grid-cols-1 sm:grid-cols-2 gap-2`}>
            <button
              type="button"
              data-testid="main-tile-settings"
              data-scrub-section="02·系统设置"
              onClick={() => onOpenSubmenu('settings')}
              className={`border p-4 flex flex-col justify-between gap-3 text-left cursor-pointer transition-colors ${
                isLight
                  ? 'border-stone-900 bg-[#fde68a] hover:bg-[#fcd34d] text-stone-950'
                  : 'border-amber-400/60 bg-[#3a2a0a] hover:bg-[#4b360d] text-amber-50'
              }`}
            >
              <div className={`flex items-center justify-between font-mono-tabular text-xs font-bold ${isLight ? 'text-stone-900' : 'text-amber-300'}`}>
                <span className="flex items-center gap-1.5">
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      isLight
                        ? 'bg-amber-100 text-amber-950 border-stone-900'
                        : 'bg-amber-950/80 text-amber-200 border-amber-400/60'
                    }`}
                  >
                    02
                  </span>
                  <span>系统设置</span>
                </span>
                <SlidersHorizontal className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-display text-lg font-extrabold">{settingsSpec.title}</h3>
                <p className={`text-xs mt-1 ${isLight ? 'text-stone-800' : 'text-amber-100/80'}`}>
                  {gravityScale}g · {getUiLayoutLabel(uiLayoutMode)} · {qualityLabel}
                </p>
              </div>
              <div className={`pt-2 border-t text-xs font-bold flex items-center justify-between ${isLight ? 'border-stone-900/30 text-stone-950' : 'border-amber-400/30 text-amber-200'}`}>
                <span>进入标定</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>

            <button
              type="button"
              data-testid="main-tile-browser"
              data-scrub-section="03·网页适配"
              onClick={() => onOpenSubmenu('browser')}
              className={`border p-4 flex flex-col justify-between gap-3 text-left cursor-pointer transition-colors ${
                isLight
                  ? 'border-stone-900 bg-[#e0e7ff] hover:bg-[#c7d2fe] text-stone-950'
                  : 'border-indigo-400/60 bg-[#1a224a] hover:bg-[#222c60] text-indigo-50'
              }`}
            >
              <div className={`flex items-center justify-between font-mono-tabular text-xs font-bold ${isLight ? 'text-indigo-950' : 'text-indigo-300'}`}>
                <span className="flex items-center gap-1.5">
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      isLight
                        ? 'bg-indigo-100 text-indigo-950 border-stone-900'
                        : 'bg-indigo-950/80 text-indigo-200 border-indigo-400/60'
                    }`}
                  >
                    03
                  </span>
                  <span>网页防护</span>
                </span>
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-display text-lg font-extrabold">{browserSpec.title}</h3>
                <p className={`text-xs mt-1 font-mono-tabular ${isLight ? 'text-stone-800' : 'text-indigo-100/80'}`}>
                  {containerShort} · {enabledAdaptCount}/7 启用
                </p>
              </div>
              <div className={`pt-2 border-t text-xs font-bold flex items-center justify-between ${isLight ? 'border-stone-900/30 text-stone-950' : 'border-indigo-400/30 text-indigo-200'}`}>
                <span>查看策略</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>

            <button
              type="button"
              data-testid="main-tile-help"
              data-scrub-section="04·帮助手册"
              onClick={() => onOpenSubmenu('help')}
              className={`border p-4 flex flex-col justify-between gap-3 text-left cursor-pointer transition-colors ${
                isLight
                  ? 'border-stone-900 bg-[#fecdd3] hover:bg-[#fda4af] text-stone-950'
                  : 'border-rose-400/60 bg-[#401420] hover:bg-[#521a29] text-rose-50'
              }`}
            >
              <div className={`flex items-center justify-between font-mono-tabular text-xs font-bold ${isLight ? 'text-rose-950' : 'text-rose-300'}`}>
                <span className="flex items-center gap-1.5">
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      isLight
                        ? 'bg-rose-100 text-rose-950 border-stone-900'
                        : 'bg-rose-950/80 text-rose-200 border-rose-400/60'
                    }`}
                  >
                    04
                  </span>
                  <span>帮助手册</span>
                </span>
                <HelpCircle className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-display text-lg font-extrabold">{helpSpec.title}</h3>
                <p className={`text-xs mt-1 ${isLight ? 'text-stone-800' : 'text-rose-100/80'}`}>
                  相机视角 · 径向操控 · 快捷键
                </p>
              </div>
              <div className={`pt-2 border-t text-xs font-bold flex items-center justify-between ${isLight ? 'border-stone-900/30 text-stone-950' : 'border-rose-400/30 text-rose-200'}`}>
                <span>阅读手册</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>

            <button
              type="button"
              data-testid="title-fullscreen-btn"
              data-scrub-section="05·全屏视口"
              onClick={() => onToggleFullscreen?.()}
              className={`border p-4 flex flex-col justify-between gap-3 text-left cursor-pointer transition-colors ${
                isLight
                  ? 'border-stone-900 bg-[#a7f3d0] hover:bg-[#6ee7b7] text-stone-950'
                  : 'border-emerald-400/60 bg-[#0b3326] hover:bg-[#0f4231] text-emerald-50'
              }`}
            >
              <div className={`flex items-center justify-between font-mono-tabular text-xs font-bold ${isLight ? 'text-emerald-950' : 'text-emerald-300'}`}>
                <span className="flex items-center gap-1.5">
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      isLight
                        ? 'bg-emerald-100 text-emerald-950 border-stone-900'
                        : 'bg-emerald-950/80 text-emerald-200 border-emerald-400/60'
                    }`}
                  >
                    05
                  </span>
                  <span>全屏视口</span>
                </span>
                {fullscreenMode !== 'off' ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </div>
              <div>
                <h3 className="font-display text-lg font-extrabold">
                  {fullscreenMode !== 'off' ? '退出全屏' : '全屏显示'}
                </h3>
                <p className={`text-xs mt-1 ${isLight ? 'text-stone-800' : 'text-emerald-100/80'}`}>
                  {fullscreenMode === 'off' ? '支持原生及强制视口接管' : '当前全屏沉浸运行中'}
                </p>
              </div>
              <div className={`pt-2 border-t text-xs font-bold flex items-center justify-between ${isLight ? 'border-stone-900/30 text-stone-950' : 'border-emerald-400/30 text-emerald-200'}`}>
                <span>{fullscreenMode !== 'off' ? '恢复窗口' : '立即全屏'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* 3. ARCADE VOXEL CARTRIDGE (像素卡带街机 · 白天复古红白机奶油卡带 / 黑夜霓虹街机) */
  if (mode === 'arcade_voxel') {
    return (
      <div
        data-testid="main-tile-mosaic"
        data-dock={dockSide}
        className={`flex-1 min-h-0 flex items-center ${isRightDock ? 'justify-end' : isLeftDock ? 'justify-start' : 'justify-center'} py-1 ${
          isLight ? 'text-neutral-950' : 'text-white'
        }`}
      >
        <div className={`max-w-6xl w-full ${edgeMarginCls} grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch`}>
          <section
            data-scrub-section="01·街机卡带"
            className={`lg:col-span-7 ${isRightDock ? 'lg:order-2' : ''} border-2 p-4 flex flex-col justify-between gap-3 ${
              isLight
                ? 'border-neutral-950 bg-[#faf5e8] shadow-[5px_5px_0_#111111]'
                : 'border-yellow-400 bg-[#1a103d] shadow-[5px_5px_0_#facc15]'
            }`}
          >
            <div
              className={`flex items-center justify-between gap-3 border-b-2 pb-2.5 ${
                isRightDock ? 'flex-row-reverse text-right' : ''
              } ${
                isLight ? 'border-neutral-950/20' : 'border-yellow-400/30'
              }`}
            >
              <div>
                <div className={`flex items-center gap-2 font-mono-tabular text-xs font-bold ${isLight ? 'text-rose-700' : 'text-yellow-300'}`}>
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border-2 shrink-0 ${
                      isLight
                        ? 'bg-amber-200 text-neutral-950 border-neutral-950'
                        : 'bg-yellow-400/20 text-yellow-200 border-yellow-400'
                    }`}
                  >
                    01
                  </span>
                  <span>CARTRIDGE · SEED #{planetConfigForLaunch.seed}</span>
                </div>
                <h2 className="font-display text-2xl font-extrabold mt-0.5">
                  {activePlanetTile?.title ?? worldSpec.title}
                </h2>
              </div>
              <PlanetPreviewDisc config={planetConfigForLaunch} size={62} />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {planetTiles.slice(0, 5).map((pt) => (
                <button
                  key={pt.id}
                  type="button"
                  onClick={() => onSelectPlanetTile(pt.id)}
                  className={`h-7 px-2 border-2 text-[11px] font-bold cursor-pointer truncate ${
                    pt.id === activePlanetTile?.id
                      ? isLight
                        ? 'border-neutral-950 bg-[#facc15] text-neutral-950'
                        : 'border-yellow-300 bg-yellow-400 text-slate-950'
                      : isLight
                        ? 'border-neutral-950 bg-white text-neutral-900 hover:bg-amber-100'
                        : 'border-indigo-400/60 bg-[#0d0724] text-indigo-100 hover:border-yellow-300'
                  }`}
                >
                  {pt.title}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                aria-label="街机卡带种子"
                value={seedText}
                onChange={(e) => onChangeSeedText(e.target.value)}
                className={`flex-1 min-w-[140px] h-8 border-2 px-2.5 text-xs font-mono-tabular focus:outline-none ${
                  isLight
                    ? 'border-neutral-950 bg-white text-neutral-950'
                    : 'border-cyan-400 bg-[#090517] text-cyan-200'
                }`}
              />
              <button
                type="button"
                onClick={onRandomSeed}
                className="h-8 px-3 border-2 border-neutral-950 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer shadow-[2px_2px_0_#000]"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>ROLL</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateConfig?.({ terrainRenderMode: 'blocky' })}
                className={`h-8 px-2.5 border-2 font-bold text-xs cursor-pointer ${
                  isLight
                    ? 'border-neutral-950 bg-lime-300 hover:bg-lime-200 text-neutral-950'
                    : 'border-lime-400 bg-lime-950/70 hover:bg-lime-900 text-lime-200'
                }`}
              >
                方块模式
              </button>
            </div>

            <div
              className={`flex flex-wrap items-center gap-2 pt-2 border-t-2 ${
                isRightDock ? 'flex-row-reverse' : ''
              } ${
                isLight ? 'border-neutral-950/20' : 'border-yellow-400/30'
              }`}
            >
              <button
                type="button"
                disabled={isGenerating}
                onClick={() => onGenerateAndEnter(planetConfigForLaunch)}
                className="flex-1 min-w-[150px] h-9 px-4 border-2 border-neutral-950 bg-lime-400 hover:bg-lime-300 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-[3px_3px_0_#000]"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>START GAME · #{planetConfigForLaunch.seed}</span>
              </button>
              {latestSave && (
                <button
                  type="button"
                  data-testid="main-quick-continue-btn"
                  disabled={isGenerating}
                  onClick={() => onLoadSaveSlot(latestSave.id)}
                  className="h-9 px-3 border-2 border-neutral-950 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-extrabold text-xs flex items-center gap-1 cursor-pointer shadow-[3px_3px_0_#000]"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>CONTINUE</span>
                </button>
              )}
              <button
                type="button"
                data-testid="main-tile-worlds"
                onClick={() => onOpenSubmenu('worlds')}
                className={`h-9 px-3 border-2 font-bold text-xs flex items-center gap-1 cursor-pointer ${
                  isLight
                    ? 'border-neutral-950 bg-white hover:bg-yellow-300 text-neutral-950'
                    : 'border-yellow-300 bg-[#0d0724] hover:bg-yellow-400 hover:text-slate-950 text-yellow-200'
                }`}
              >
                <span>存档</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </section>

          {/* Stepped Shadow Arcade Pads */}
          <div className={`lg:col-span-5 ${isRightDock ? 'lg:order-1' : ''} grid grid-cols-1 sm:grid-cols-2 gap-3`}>
            <button
              type="button"
              data-testid="main-tile-settings"
              data-scrub-section="02·系统设置"
              onClick={() => onOpenSubmenu('settings')}
              className={`border-2 p-4 flex flex-col justify-between gap-3 text-left cursor-pointer ${
                isLight
                  ? 'border-neutral-950 bg-[#cffafe] hover:bg-[#a5f3fc] text-neutral-950 shadow-[4px_4px_0_#111111]'
                  : 'border-cyan-400 bg-[#072b3d] hover:bg-[#0a3b54] text-white shadow-[4px_4px_0_#22d3ee]'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span
                  data-jump-left-anchor="true"
                  className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border-2 shrink-0 ${
                    isLight
                      ? 'bg-cyan-200 text-neutral-950 border-neutral-950'
                      : 'bg-cyan-950 text-cyan-200 border-cyan-400'
                  }`}
                >
                  02
                </span>
                <span className={`font-mono-tabular text-xs font-bold ${isLight ? 'text-cyan-900' : 'text-cyan-300'}`}>PAD · SETUP</span>
              </div>
              <div>
                <h3 className="font-display text-base font-extrabold">{settingsSpec.title}</h3>
                <p className={`text-[11px] mt-1 ${isLight ? 'text-cyan-950' : 'text-cyan-100'}`}>{gravityScale}g · {qualityLabel}</p>
              </div>
              <span className={`text-xs font-bold flex items-center justify-between ${isLight ? 'text-cyan-900' : 'text-cyan-300'}`}>
                <span>进入</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>

            <button
              type="button"
              data-testid="main-tile-browser"
              data-scrub-section="03·网页适配"
              onClick={() => onOpenSubmenu('browser')}
              className={`border-2 p-4 flex flex-col justify-between gap-3 text-left cursor-pointer ${
                isLight
                  ? 'border-neutral-950 bg-[#fce7f3] hover:bg-[#fbcfe8] text-neutral-950 shadow-[4px_4px_0_#111111]'
                  : 'border-pink-400 bg-[#3d0a29] hover:bg-[#520d37] text-white shadow-[4px_4px_0_#f472b6]'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span
                  data-jump-left-anchor="true"
                  className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border-2 shrink-0 ${
                    isLight
                      ? 'bg-pink-200 text-neutral-950 border-neutral-950'
                      : 'bg-pink-950 text-pink-200 border-pink-400'
                  }`}
                >
                  03
                </span>
                <span className={`font-mono-tabular text-xs font-bold ${isLight ? 'text-pink-900' : 'text-pink-300'}`}>PAD · GUARD</span>
              </div>
              <div>
                <h3 className="font-display text-base font-extrabold">{browserSpec.title}</h3>
                <p className={`text-[11px] mt-1 ${isLight ? 'text-pink-950' : 'text-pink-100'}`}>{containerShort} · {enabledAdaptCount}/7</p>
              </div>
              <span className={`text-xs font-bold flex items-center justify-between ${isLight ? 'text-pink-900' : 'text-pink-300'}`}>
                <span>配置</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>

            <button
              type="button"
              data-testid="main-tile-help"
              data-scrub-section="04·帮助手册"
              onClick={() => onOpenSubmenu('help')}
              className={`border-2 p-4 flex flex-col justify-between gap-3 text-left cursor-pointer ${
                isLight
                  ? 'border-neutral-950 bg-[#fef3c7] hover:bg-[#fde68a] text-neutral-950 shadow-[4px_4px_0_#111111]'
                  : 'border-amber-400 bg-[#3d1c05] hover:bg-[#542607] text-white shadow-[4px_4px_0_#fbbf24]'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span
                  data-jump-left-anchor="true"
                  className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border-2 shrink-0 ${
                    isLight
                      ? 'bg-amber-200 text-neutral-950 border-neutral-950'
                      : 'bg-amber-950 text-amber-200 border-amber-400'
                  }`}
                >
                  04
                </span>
                <span className={`font-mono-tabular text-xs font-bold ${isLight ? 'text-amber-900' : 'text-amber-300'}`}>PAD · GUIDE</span>
              </div>
              <div>
                <h3 className="font-display text-base font-extrabold">{helpSpec.title}</h3>
                <p className={`text-[11px] mt-1 ${isLight ? 'text-amber-950' : 'text-amber-100'}`}>操作手册 · 按键图谱</p>
              </div>
              <span className={`text-xs font-bold flex items-center justify-between ${isLight ? 'text-amber-900' : 'text-amber-300'}`}>
                <span>查看</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>

            <button
              type="button"
              data-testid="title-fullscreen-btn"
              data-scrub-section="05·全屏视口"
              onClick={() => onToggleFullscreen?.()}
              className={`border-2 p-4 flex flex-col justify-between gap-3 text-left cursor-pointer ${
                isLight
                  ? 'border-neutral-950 bg-[#dcfce7] hover:bg-[#bbf7d0] text-neutral-950 shadow-[4px_4px_0_#111111]'
                  : 'border-lime-400 bg-[#0b3319] hover:bg-[#104723] text-white shadow-[4px_4px_0_#a3e635]'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span
                  data-jump-left-anchor="true"
                  className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border-2 shrink-0 ${
                    isLight
                      ? 'bg-emerald-200 text-neutral-950 border-neutral-950'
                      : 'bg-lime-950 text-lime-200 border-lime-400'
                  }`}
                >
                  05
                </span>
                <span className={`font-mono-tabular text-xs font-bold ${isLight ? 'text-emerald-900' : 'text-lime-300'}`}>PAD · VIEW</span>
              </div>
              <div>
                <h3 className="font-display text-base font-extrabold">
                  {fullscreenMode !== 'off' ? '退出全屏' : '全屏显示'}
                </h3>
                <p className={`text-[11px] mt-1 ${isLight ? 'text-emerald-950' : 'text-lime-100'}`}>v{CURRENT_VERSION_INFO.version}</p>
              </div>
              <span className={`text-xs font-bold flex items-center justify-between ${isLight ? 'text-emerald-900' : 'text-lime-300'}`}>
                <span>切换</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* 4. BIOLAB CONSOLE (生物耗散仪器台 · 白天洁净生化台 / 黑夜深翠湿实验) */
  if (mode === 'biolab_console') {
    return (
      <div
        data-testid="main-tile-mosaic"
        data-dock={dockSide}
        className={`flex-1 min-h-0 flex items-center ${isRightDock ? 'justify-end' : isLeftDock ? 'justify-start' : 'justify-center'} py-1 ${
          isLight ? 'text-emerald-950' : 'text-emerald-50'
        }`}
      >
        <div className={`max-w-6xl w-full ${edgeMarginCls} grid grid-cols-1 lg:grid-cols-12 gap-2 items-stretch`}>
          {/* Specimen & Reactor Telemetry Chamber */}
          <section
            data-scrub-section="01·实验标本舱"
            className={`lg:col-span-5 ${isRightDock ? 'lg:order-2' : ''} rounded-xs border p-4 flex flex-col justify-between gap-3 ${
              isLight
                ? 'border-emerald-600/60 bg-white shadow-sm'
                : 'border-emerald-500/60 bg-[#041812]'
            }`}
          >
            <div className={`flex items-start justify-between gap-3 border-b pb-2.5 ${isRightDock ? 'flex-row-reverse text-right' : ''} ${isLight ? 'border-emerald-200' : 'border-emerald-500/25'}`}>
              <div>
                <div className={`flex items-center gap-2 font-mono-tabular text-[11px] ${isLight ? 'text-emerald-700 font-bold' : 'text-emerald-400'}`}>
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      isLight
                        ? 'bg-emerald-100 text-emerald-900 border-emerald-400'
                        : 'bg-emerald-950/80 text-emerald-200 border-emerald-400/60'
                    }`}
                  >
                    01
                  </span>
                  <span>实验标本舱 · R₀={planetConfigForLaunch.radius}m · {fmtVoxelCountShort(planetConfigForLaunch.voxelRadius)}体素</span>
                </div>
                <h2 className="font-display text-xl font-bold mt-0.5">
                  {activePlanetTile?.title ?? worldSpec.title}
                </h2>
              </div>
              <PlanetPreviewDisc config={planetConfigForLaunch} size={58} />
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono-tabular">
              <div className={`rounded-xs border p-2 ${isLight ? 'border-emerald-300 bg-emerald-50' : 'border-emerald-500/30 bg-[#06221a]'}`}>
                <div className={isLight ? 'text-emerald-700' : 'text-emerald-400/80'}>水圈含量</div>
                <div className="font-bold text-sm">
                  {Math.round(planetConfigForLaunch.waterFill * 100)}%
                </div>
              </div>
              <div className={`rounded-xs border p-2 ${isLight ? 'border-lime-400 bg-lime-50' : 'border-lime-500/30 bg-[#0b2212]'}`}>
                <div className={isLight ? 'text-lime-800' : 'text-lime-400/80'}>实验引力 / 尺度</div>
                <div className="font-bold text-sm">
                  {gravityScale}g · {playerScale < 0.01 ? playerScale.toExponential(0) : `${playerScale}×`}
                </div>
              </div>
            </div>

            <div className="flex gap-1.5">
              <input
                type="text"
                aria-label="实验舱种子"
                value={seedText}
                onChange={(e) => onChangeSeedText(e.target.value)}
                className={`flex-1 min-w-0 h-7 rounded-xs border px-2 text-xs font-mono-tabular focus:outline-none ${
                  isLight
                    ? 'border-emerald-400 bg-emerald-50/60 text-emerald-950 focus:border-emerald-700'
                    : 'border-emerald-500/40 bg-[#020e0a] text-emerald-100 focus:border-emerald-300'
                }`}
              />
              <button
                type="button"
                onClick={onRandomSeed}
                className={`h-7 px-2.5 rounded-xs border text-[11px] flex items-center gap-1 cursor-pointer ${
                  isLight
                    ? 'border-emerald-500 bg-emerald-100 text-emerald-900 font-semibold'
                    : 'border-emerald-500/50 bg-emerald-950/70 text-emerald-100'
                }`}
              >
                <Shuffle className="w-3 h-3" />
                <span>随机</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdatePlanetConfig({
                    waterFill: planetConfigForLaunch.waterFill > 1.1 ? 0.5 : 1.5,
                  })
                }
                className={`h-7 px-2.5 rounded-xs border text-[11px] flex items-center gap-1 cursor-pointer ${
                  isLight
                    ? 'border-cyan-500 bg-cyan-100 text-cyan-900 font-semibold'
                    : 'border-cyan-500/50 bg-cyan-950/60 text-cyan-100'
                }`}
              >
                <Droplets className="w-3 h-3" />
                <span>切水圈</span>
              </button>
            </div>

            <div className={`flex flex-wrap gap-1.5 pt-2 border-t ${isRightDock ? 'flex-row-reverse' : ''} ${isLight ? 'border-emerald-200' : 'border-emerald-500/25'}`}>
              <button
                type="button"
                disabled={isGenerating}
                onClick={() => onGenerateAndEnter(planetConfigForLaunch)}
                className="flex-1 h-8 px-3 rounded-xs bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>开始耗散实验 #{planetConfigForLaunch.seed}</span>
              </button>
              {latestSave && (
                <button
                  type="button"
                  data-testid="main-quick-continue-btn"
                  disabled={isGenerating}
                  onClick={() => onLoadSaveSlot(latestSave.id)}
                  className="h-8 px-2.5 rounded-xs bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>续玩</span>
                </button>
              )}
              <button
                type="button"
                data-testid="main-tile-worlds"
                onClick={() => onOpenSubmenu('worlds')}
                className={`h-8 px-2.5 rounded-xs border text-xs flex items-center gap-1 cursor-pointer ${
                  isLight
                    ? 'border-emerald-500 bg-emerald-50 hover:bg-emerald-100 text-emerald-950'
                    : 'border-emerald-400/50 bg-[#06221a] hover:bg-emerald-900/60 text-emerald-100'
                }`}
              >
                <span>样本库</span>
              </button>
            </div>
          </section>

          {/* Calibration Matrix + Sub-Modules */}
          <div className={`lg:col-span-7 ${isRightDock ? 'lg:order-1' : ''} flex flex-col gap-2`}>
            <section
              data-scrub-section="02·仪器标定"
              className={`rounded-xs border p-3.5 space-y-2 ${
                isLight ? 'border-lime-600/50 bg-white shadow-sm' : 'border-lime-500/45 bg-[#0a1c10]'
              }`}
            >
              <div className={`flex items-center justify-between text-xs font-mono-tabular ${isLight ? 'text-lime-900' : 'text-lime-200'}`}>
                <span className="flex items-center gap-1.5 font-bold">
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      isLight
                        ? 'bg-lime-100 text-lime-900 border-lime-400'
                        : 'bg-lime-950/80 text-lime-200 border-lime-400/60'
                    }`}
                  >
                    02
                  </span>
                  <Cpu className={`w-3.5 h-3.5 ${isLight ? 'text-lime-700' : 'text-lime-300'}`} />
                  仪器标定矩阵 · {gpuBackendName}
                </span>
                <span>{qualityLabel}</span>
              </div>

              <div className="grid grid-cols-5 gap-1">
                {QUICK_GRAVITY.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => onChangeGravityScale?.(g)}
                    className={`h-6 rounded-xs border text-[10.5px] font-mono-tabular cursor-pointer ${
                      Math.abs(gravityScale - g) < 0.02
                        ? isLight
                          ? 'border-lime-700 bg-lime-600 text-white font-bold'
                          : 'border-lime-300 bg-lime-400/30 text-white font-bold'
                        : isLight
                          ? 'border-lime-400 bg-lime-50 text-lime-950'
                          : 'border-lime-500/30 bg-[#051209] text-lime-200/80'
                    }`}
                  >
                    {g}g
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-4 gap-1">
                {QUICK_CAMERAS.map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => onUpdateConfig?.({ cameraMode: cam.id })}
                    className={`h-6 rounded-xs border text-[10.5px] cursor-pointer ${
                      activeCameraMode === cam.id
                        ? isLight
                          ? 'border-emerald-700 bg-emerald-600 text-white font-bold'
                          : 'border-emerald-300 bg-emerald-400/30 text-white font-bold'
                        : isLight
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                          : 'border-emerald-500/30 bg-[#051209] text-emerald-200/80'
                    }`}
                  >
                    {cam.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-5 gap-1">
                {QUICK_QUALITY.map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => onChangeQualityTier?.(q.id)}
                    className={`h-6 rounded-xs border text-[10.5px] cursor-pointer ${
                      qualityTier === q.id
                        ? isLight
                          ? 'border-amber-700 bg-amber-600 text-white font-bold'
                          : 'border-amber-300 bg-amber-400/30 text-white font-bold'
                        : isLight
                          ? 'border-amber-400 bg-amber-50 text-amber-950'
                          : 'border-amber-500/30 bg-[#051209] text-amber-100/80'
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </section>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 flex-1">
              <button
                type="button"
                data-testid="main-tile-settings"
                data-scrub-section="03·系统设置"
                onClick={() => onOpenSubmenu('settings')}
                className={`rounded-xs border p-3 flex flex-col justify-between text-left cursor-pointer ${
                  isLight
                    ? 'border-sky-500 bg-sky-50 hover:bg-sky-100 text-sky-950'
                    : 'border-sky-400/50 bg-[#082032] hover:bg-[#0d2d45] text-white'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      isLight
                        ? 'bg-sky-100 text-sky-900 border-sky-400'
                        : 'bg-sky-950/80 text-sky-200 border-sky-400/60'
                    }`}
                  >
                    03
                  </span>
                  <SlidersHorizontal className={`w-4 h-4 ${isLight ? 'text-sky-700' : 'text-sky-300'}`} />
                </div>
                <span className="font-display text-sm font-bold mt-2">{settingsSpec.title}</span>
              </button>
              <button
                type="button"
                data-testid="main-tile-browser"
                data-scrub-section="04·网页适配"
                onClick={() => onOpenSubmenu('browser')}
                className={`rounded-xs border p-3 flex flex-col justify-between text-left cursor-pointer ${
                  isLight
                    ? 'border-amber-500 bg-amber-50 hover:bg-amber-100 text-amber-950'
                    : 'border-amber-400/50 bg-[#2b1d07] hover:bg-[#3b280a] text-white'
                }`}
              >
                <div className="flex items-center gap-1.5">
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
                  <ShieldCheck className={`w-4 h-4 ${isLight ? 'text-amber-700' : 'text-amber-300'}`} />
                </div>
                <span className="font-display text-sm font-bold mt-2">{browserSpec.title}</span>
              </button>
              <button
                type="button"
                data-testid="main-tile-help"
                data-scrub-section="05·帮助手册"
                onClick={() => onOpenSubmenu('help')}
                className={`rounded-xs border p-3 flex flex-col justify-between text-left cursor-pointer ${
                  isLight
                    ? 'border-violet-500 bg-violet-50 hover:bg-violet-100 text-violet-950'
                    : 'border-violet-400/50 bg-[#1f1238] hover:bg-[#2a184d] text-white'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      isLight
                        ? 'bg-violet-100 text-violet-900 border-violet-400'
                        : 'bg-violet-950/80 text-violet-200 border-violet-400/60'
                    }`}
                  >
                    05
                  </span>
                  <HelpCircle className={`w-4 h-4 ${isLight ? 'text-violet-700' : 'text-violet-300'}`} />
                </div>
                <span className="font-display text-sm font-bold mt-2">{helpSpec.title}</span>
              </button>
              <button
                type="button"
                data-testid="title-fullscreen-btn"
                data-scrub-section="06·全屏视口"
                onClick={() => onToggleFullscreen?.()}
                className={`rounded-xs border p-3 flex flex-col justify-between text-left cursor-pointer ${
                  isLight
                    ? 'border-teal-500 bg-teal-50 hover:bg-teal-100 text-teal-950'
                    : 'border-teal-400/50 bg-[#082e2a] hover:bg-[#0c3f39] text-white'
                }`}
              >
                <div className="flex items-center gap-1.5">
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
                  {fullscreenMode !== 'off' ? (
                    <Minimize2 className={`w-4 h-4 ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`} />
                  ) : (
                    <Maximize2 className={`w-4 h-4 ${isLight ? 'text-teal-700' : 'text-teal-300'}`} />
                  )}
                </div>
                <span className="font-display text-sm font-bold mt-2">
                  {fullscreenMode !== 'off' ? '退出全屏' : '全屏显示'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* 5. MACOS DESKTOP WINDOW + FLOATING DOCK (空间视窗 · 白天浅色雪豹磨砂窗 / 黑夜深空视窗) */
  return (
    <div
      data-testid="main-tile-mosaic"
      data-dock={dockSide}
      className={`flex-1 min-h-0 flex flex-col ${isRightDock ? 'items-end' : isLeftDock ? 'items-start' : 'items-center'} justify-between gap-2 py-1 ${
        isLight ? 'text-slate-900' : 'text-slate-100'
      }`}
    >
      {/* Floating Desktop Application Window */}
      <div
        className={`max-w-5xl w-full flex-1 min-h-0 rounded-lg border shadow-2xl flex flex-col overflow-hidden ${
          isLight
            ? 'border-slate-300 bg-white/95'
            : 'border-slate-600/80 bg-[#0d1424]/95'
        }`}
      >
        {/* Window Titlebar with Real Interactive Window Actions */}
        <div
          className={`shrink-0 h-8 px-3 border-b flex items-center justify-between text-xs ${
            isRightDock ? 'flex-row-reverse' : ''
          } ${
            isLight
              ? 'border-slate-200 bg-slate-100 text-slate-800'
              : 'border-slate-700/80 bg-[#131d33] text-slate-200'
          }`}
        >
          <div className="flex items-center gap-2 font-medium">
            <LayoutGrid className={`w-3.5 h-3.5 ${isLight ? 'text-indigo-600' : 'text-indigo-300'}`} />
            <span>Metabolism 空间桌面 · {activePlanetTile?.title ?? '默认星体'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRandomSeed}
              className={`h-5 px-2 rounded-xs border text-[10px] cursor-pointer ${
                isLight
                  ? 'border-slate-300 bg-white hover:border-sky-500 text-slate-700'
                  : 'border-slate-600 bg-slate-800 hover:border-sky-400 text-slate-200'
              }`}
            >
              随机种子
            </button>
            <button
              type="button"
              data-testid="title-fullscreen-btn"
              onClick={() => onToggleFullscreen?.()}
              className={`h-5 px-2 rounded-xs border text-[10px] cursor-pointer ${
                isLight
                  ? 'border-teal-500 bg-teal-50 hover:bg-teal-100 text-teal-900'
                  : 'border-teal-500/60 bg-teal-950/70 hover:bg-teal-900 text-teal-100'
              }`}
            >
              {fullscreenMode !== 'off' ? '还原窗口' : '全屏视窗'}
            </button>
          </div>
        </div>

        {/* Split Sidebar + Stage Content */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12">
          {/* Colored Navigation Sidebar */}
          <aside
            data-scrub-section="01·工作区导航"
            className={`md:col-span-4 border-b md:border-b-0 p-3 flex flex-col justify-between gap-2 ${
              isRightDock ? 'md:order-2 md:border-l' : 'md:border-r'
            } ${
              isLight ? 'border-slate-200 bg-slate-50' : 'border-slate-700/70 bg-[#0a101e]'
            }`}
          >
            <div className="space-y-1">
              <div className={`flex items-center gap-1.5 text-[11px] font-semibold px-1 pb-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                <span
                  data-jump-left-anchor="true"
                  className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                    isLight
                      ? 'bg-sky-100 text-sky-900 border-sky-300'
                      : 'bg-sky-950/80 text-sky-200 border-sky-500/40'
                  }`}
                >
                  01
                </span>
                <span>工作区导航</span>
              </div>
              <button
                type="button"
                data-testid="main-tile-worlds"
                onClick={() => onOpenSubmenu('worlds')}
                className={`w-full h-8 px-2.5 rounded-md border text-xs font-semibold flex items-center justify-between cursor-pointer ${
                  isLight
                    ? 'border-sky-300 bg-sky-100/80 hover:bg-sky-200/80 text-sky-950'
                    : 'border-sky-500/50 bg-sky-950/55 hover:bg-sky-900/70 text-sky-100'
                }`}
              >
                <span>星球与存档 ({saves.length})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                data-testid="main-tile-settings"
                onClick={() => onOpenSubmenu('settings')}
                className={`w-full h-8 px-2.5 rounded-md border text-xs font-semibold flex items-center justify-between cursor-pointer ${
                  isLight
                    ? 'border-indigo-300 bg-indigo-100/80 hover:bg-indigo-200/80 text-indigo-950'
                    : 'border-indigo-500/45 bg-indigo-950/50 hover:bg-indigo-900/70 text-indigo-100'
                }`}
              >
                <span>系统设置</span>
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                data-testid="main-tile-browser"
                onClick={() => onOpenSubmenu('browser')}
                className={`w-full h-8 px-2.5 rounded-md border text-xs font-semibold flex items-center justify-between cursor-pointer ${
                  isLight
                    ? 'border-fuchsia-300 bg-fuchsia-100/80 hover:bg-fuchsia-200/80 text-fuchsia-950'
                    : 'border-fuchsia-500/45 bg-fuchsia-950/50 hover:bg-fuchsia-900/70 text-fuchsia-100'
                }`}
              >
                <span>浏览器适配 ({enabledAdaptCount}/7)</span>
                <ShieldCheck className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                data-testid="main-tile-help"
                onClick={() => onOpenSubmenu('help')}
                className={`w-full h-8 px-2.5 rounded-md border text-xs font-semibold flex items-center justify-between cursor-pointer ${
                  isLight
                    ? 'border-orange-300 bg-orange-100/80 hover:bg-orange-200/80 text-orange-950'
                    : 'border-orange-500/45 bg-orange-950/50 hover:bg-orange-900/70 text-orange-100'
                }`}
              >
                <span>系统帮助与指南</span>
                <HelpCircle className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className={`space-y-1 pt-2 border-t ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
              <div className={`text-[10.5px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>进入后默认界面布局</div>
              <div className="grid grid-cols-3 gap-1">
                {UI_LAYOUT_MODE_META.map((lm) => (
                  <button
                    key={lm.id}
                    type="button"
                    onClick={() => onChangeUiLayoutMode?.(lm.id)}
                    className={`h-6 rounded-xs border text-[10px] cursor-pointer ${
                      uiLayoutMode === lm.id
                        ? isLight
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-indigo-300 bg-indigo-500/35 text-white'
                        : isLight
                          ? 'border-slate-300 bg-white text-slate-700'
                          : 'border-slate-700 bg-slate-900 text-slate-300'
                    }`}
                  >
                    {lm.shortLabel}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Main Stage Pane */}
          <div
            data-scrub-section="02·星球视窗"
            className={`md:col-span-8 ${isRightDock ? 'md:order-1' : ''} p-4 flex flex-col justify-between gap-3`}
          >
            <div className={`flex flex-wrap items-center justify-between gap-4 ${isRightDock ? 'flex-row-reverse text-right' : ''}`}>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      isLight
                        ? 'bg-indigo-100 text-indigo-900 border-indigo-300'
                        : 'bg-indigo-950/80 text-indigo-200 border-indigo-500/40'
                    }`}
                  >
                    02
                  </span>
                  <span className={`font-mono-tabular text-xs ${isLight ? 'text-indigo-700 font-semibold' : 'text-indigo-300'}`}>
                    #{planetConfigForLaunch.seed} · R₀={planetConfigForLaunch.radius}m · {gravityScale}g
                  </span>
                </div>
                <h2 className={`font-display text-2xl font-bold ${isLight ? 'text-slate-950' : 'text-white'}`}>
                  {activePlanetTile?.title ?? worldSpec.title}
                </h2>
                <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                  {latestSave
                    ? `最近存档「${latestSave.name}」就绪，可从底部 Dock 或按钮直接续玩`
                    : worldSpec.subtitle}
                </p>
              </div>
              <PlanetPreviewDisc config={planetConfigForLaunch} size={68} />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {LOCOMOTION_MODES.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => onChangeLocomotionMode?.(loc.id)}
                  className={`h-7 rounded-md border text-[11px] cursor-pointer ${
                    locomotionMode === loc.id
                      ? isLight
                        ? 'border-sky-600 bg-sky-600 text-white font-semibold'
                        : 'border-cyan-300 bg-cyan-500/30 text-white font-semibold'
                      : isLight
                        ? 'border-slate-300 bg-slate-50 text-slate-700 hover:border-slate-400'
                        : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {loc.shortLabel}
                </button>
              ))}
            </div>

            <div className={`flex flex-wrap items-center gap-2 pt-2 border-t ${isRightDock ? 'justify-end flex-row-reverse' : ''} ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
              <button
                type="button"
                disabled={isGenerating}
                onClick={() => onGenerateAndEnter(planetConfigForLaunch)}
                className="h-9 px-4 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>打开星球视窗 #{planetConfigForLaunch.seed}</span>
              </button>
              {latestSave && (
                <button
                  type="button"
                  data-testid="main-quick-continue-btn"
                  disabled={isGenerating}
                  onClick={() => onLoadSaveSlot(latestSave.id)}
                  className="h-9 px-3.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>续玩最近存档</span>
                </button>
              )}
              <button
                type="button"
                disabled={isGenerating}
                onClick={() => onGenerateAndEnter(planetConfigForLaunch, true)}
                className={`h-9 px-3 rounded-md border text-xs font-medium flex items-center gap-1 cursor-pointer ${
                  isLight
                    ? 'border-rose-400 bg-rose-50 hover:bg-rose-100 text-rose-900'
                    : 'border-rose-400/60 bg-rose-950/60 hover:bg-rose-900/75 text-rose-100'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>陪娃护眼</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Floating Spatial App Dock */}
      <nav
        data-scrub-section="03·应用Dock栏"
        aria-label="桌面应用 Dock"
        className={`shrink-0 px-2.5 py-1.5 rounded-xl border backdrop-blur-md flex flex-wrap items-center ${
          isRightDock ? 'justify-end' : isLeftDock ? 'justify-start' : 'justify-center'
        } gap-1.5 shadow-xl ${
          isLight
            ? 'border-slate-300 bg-white/85'
            : 'border-slate-600/70 bg-[#0b1222]/90'
        }`}
      >
        <span
          data-jump-left-anchor="true"
          className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
            isLight
              ? 'bg-teal-100 text-teal-900 border-teal-300'
              : 'bg-teal-950/80 text-teal-200 border-teal-500/40'
          }`}
        >
          03
        </span>
        <button
          type="button"
          onClick={() => onGenerateAndEnter(planetConfigForLaunch)}
          className={`h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1 cursor-pointer ${
            isLight
              ? 'border-sky-400 bg-sky-100 hover:bg-sky-200 text-sky-950'
              : 'border-sky-400/70 bg-sky-500/25 hover:bg-sky-500/40 text-sky-100'
          }`}
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>启动</span>
        </button>
        <button
          type="button"
          onClick={onRandomSeed}
          className={`h-8 px-2.5 rounded-lg border text-xs flex items-center gap-1 cursor-pointer ${
            isLight
              ? 'border-cyan-400 bg-cyan-100 hover:bg-cyan-200 text-cyan-950'
              : 'border-cyan-400/60 bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-100'
          }`}
        >
          <Shuffle className="w-3.5 h-3.5" />
          <span>随机</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenSubmenu('worlds')}
          className={`h-8 px-2.5 rounded-lg border text-xs flex items-center gap-1 cursor-pointer ${
            isLight
              ? 'border-emerald-400 bg-emerald-100 hover:bg-emerald-200 text-emerald-950'
              : 'border-emerald-400/60 bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-100'
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          <span>星系</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenSubmenu('settings')}
          className={`h-8 px-2.5 rounded-lg border text-xs flex items-center gap-1 cursor-pointer ${
            isLight
              ? 'border-indigo-400 bg-indigo-100 hover:bg-indigo-200 text-indigo-950'
              : 'border-indigo-400/60 bg-indigo-500/20 hover:bg-indigo-500/35 text-indigo-100'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>设置</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenSubmenu('browser')}
          className={`h-8 px-2.5 rounded-lg border text-xs flex items-center gap-1 cursor-pointer ${
            isLight
              ? 'border-fuchsia-400 bg-fuchsia-100 hover:bg-fuchsia-200 text-fuchsia-950'
              : 'border-fuchsia-400/60 bg-fuchsia-500/20 hover:bg-fuchsia-500/35 text-fuchsia-100'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>防护</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenSubmenu('help')}
          className={`h-8 px-2.5 rounded-lg border text-xs flex items-center gap-1 cursor-pointer ${
            isLight
              ? 'border-orange-400 bg-orange-100 hover:bg-orange-200 text-orange-950'
              : 'border-orange-400/60 bg-orange-500/20 hover:bg-orange-500/35 text-orange-100'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>帮助</span>
        </button>
      </nav>
    </div>
  );
};
