import React, { useMemo, useState } from 'react';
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
import { PlanetPreviewDisc } from './DesktopLiveTileCard';
import { InteractivePlanetGlobeModel } from './InteractivePlanetGlobeModel';
import {
  GalaxyLayerFilter,
  ProceduralGalaxyCanvas,
} from './ProceduralGalaxyCanvas';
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
  onChangeQualityTier,
  onUpdateConfig,
  onToggleFullscreen,
}) => {
  const isLight = appearanceMode === 'light';
  const [galaxyFilter, setGalaxyFilter] = useState<GalaxyLayerFilter>('all_arms');

  const worldSpec = MAIN_LAUNCHER_TILE_SPECS[0];
  const settingsSpec = MAIN_LAUNCHER_TILE_SPECS[1];
  const browserSpec = MAIN_LAUNCHER_TILE_SPECS[2];
  const helpSpec = MAIN_LAUNCHER_TILE_SPECS[3];


  /* 6. CONSTRUCTIVISM (构成主义 · 支持白天米白海报 / 黑夜赤墨版画) */
  if (mode === 'constructivism') {
    return (
      <div
        data-testid="main-tile-mosaic"
        className={`flex-1 min-h-0 flex items-center justify-center py-1 ${
          isLight ? 'text-neutral-950' : 'text-[#faf6ec]'
        }`}
      >
        <div className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
          {/* Left 7 Cols: Structural Constructivist Poster Block */}
          <section
            className={`lg:col-span-7 border-2 flex flex-col justify-between overflow-hidden ${
              isLight
                ? 'border-neutral-950 bg-[#f6f1e4] shadow-[5px_5px_0_#111111]'
                : 'border-[#faf6ec]/75 bg-[#1b1514] shadow-[5px_5px_0_#b91c1c]'
            }`}
          >
            {/* Top Crimson & Black Structural Banner */}
            <div
              className={`grid grid-cols-12 border-b-2 ${
                isLight ? 'border-neutral-950' : 'border-[#faf6ec]/75'
              }`}
            >
              <div className="col-span-8 bg-[#b91c1c] text-[#faf6ec] px-4 py-3 flex flex-col justify-between">
                <div className="font-mono-tabular text-[11px] tracking-widest uppercase text-amber-200">
                  I · 构成体素实验室 // METABOLISM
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
          </section>

          {/* Right 5 Cols: 4 Interlocking Constructivist Modules */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              data-testid="main-tile-settings"
              onClick={() => onOpenSubmenu('settings')}
              className="border-2 border-neutral-950 bg-[#f59e0b] hover:bg-[#fbbf24] text-neutral-950 p-4 shadow-[4px_4px_0_#111111] flex flex-col justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-center justify-between font-mono-tabular text-xs font-black">
                <span>II // SETTINGS</span>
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
              onClick={() => onOpenSubmenu('browser')}
              className="border-2 border-neutral-950 bg-[#1e3a8a] hover:bg-[#1e40af] text-white p-4 shadow-[4px_4px_0_#111111] flex flex-col justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-center justify-between font-mono-tabular text-xs font-bold text-sky-200">
                <span>III // ADAPT</span>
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
              onClick={() => onOpenSubmenu('help')}
              className={`border-2 p-4 shadow-[4px_4px_0_#b91c1c] flex flex-col justify-between gap-3 text-left cursor-pointer ${
                isLight
                  ? 'border-neutral-950 bg-[#faf6ec] hover:bg-white text-neutral-950'
                  : 'border-white/60 bg-[#28201e] hover:bg-[#352a27] text-[#faf6ec]'
              }`}
            >
              <div className="flex items-center justify-between font-mono-tabular text-xs font-black text-[#ef4444]">
                <span>IV // MANUAL</span>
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
              onClick={() => onToggleFullscreen?.()}
              className="border-2 border-neutral-950 bg-neutral-950 hover:bg-neutral-900 text-[#faf6ec] p-4 shadow-[4px_4px_0_#d97706] flex flex-col justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-center justify-between font-mono-tabular text-xs font-bold text-amber-300">
                <span>V // VIEWPORT</span>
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
        className={`flex-1 min-h-0 flex items-center justify-center py-1 ${
          isLight ? 'text-slate-950' : 'text-cyan-50'
        }`}
      >
        <div className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-2 items-stretch">
          {/* Main Starship Tactical Deck (8 cols) */}
          <section
            className={`lg:col-span-8 rounded-xs border p-4 flex flex-col justify-between gap-3 relative ${
              isLight
                ? 'border-sky-600/60 bg-white/95 shadow-[0_8px_28px_rgba(2,132,199,0.12)]'
                : 'border-cyan-400/50 bg-[#04101d]/95 shadow-[inset_0_0_24px_rgba(6,182,212,0.12)]'
            }`}
          >
            <div
              className={`flex flex-wrap items-center justify-between gap-3 border-b pb-3 ${
                isLight ? 'border-sky-200' : 'border-cyan-500/30'
              }`}
            >
              <div className="space-y-1">
                <div
                  className={`flex items-center gap-2 font-mono-tabular text-[11px] ${
                    isLight ? 'text-sky-700 font-semibold' : 'text-cyan-300'
                  }`}
                >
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

          {/* Right 4 Cols: 4 Tactical Subsystem Cards */}
          <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
            <button
              type="button"
              data-testid="main-tile-settings"
              onClick={() => onOpenSubmenu('settings')}
              className={`border px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                isLight
                  ? 'border-amber-600/60 bg-amber-50 hover:bg-amber-100 text-amber-950'
                  : 'border-amber-400/45 bg-[#191206]/90 hover:border-amber-300 text-amber-50'
              }`}
            >
              <div>
                <div className={`font-mono-tabular text-[10px] ${isLight ? 'text-amber-700 font-bold' : 'text-amber-300'}`}>
                  SYS-02 // {qualityLabel}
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
              onClick={() => onOpenSubmenu('browser')}
              className={`border px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                isLight
                  ? 'border-fuchsia-600/60 bg-fuchsia-50 hover:bg-fuchsia-100 text-fuchsia-950'
                  : 'border-fuchsia-400/45 bg-[#18071f]/90 hover:border-fuchsia-300 text-fuchsia-50'
              }`}
            >
              <div>
                <div className={`font-mono-tabular text-[10px] ${isLight ? 'text-fuchsia-700 font-bold' : 'text-fuchsia-300'}`}>
                  SHIELD-03 // {containerShort}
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
              onClick={() => onOpenSubmenu('help')}
              className={`border px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                isLight
                  ? 'border-emerald-600/60 bg-emerald-50 hover:bg-emerald-100 text-emerald-950'
                  : 'border-emerald-400/45 bg-[#051a14]/90 hover:border-emerald-300 text-emerald-50'
              }`}
            >
              <div>
                <div className={`font-mono-tabular text-[10px] ${isLight ? 'text-emerald-700 font-bold' : 'text-emerald-300'}`}>
                  CODEX-04 // HANDBOOK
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
              onClick={() => onToggleFullscreen?.()}
              className={`border px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                isLight
                  ? 'border-sky-600/60 bg-sky-50 hover:bg-sky-100 text-sky-950'
                  : 'border-sky-400/50 bg-[#07182c]/90 hover:border-sky-300 text-sky-50'
              }`}
            >
              <div>
                <div className={`font-mono-tabular text-[10px] ${isLight ? 'text-sky-700 font-bold' : 'text-sky-300'}`}>
                  HUD-05 // VIEWPORT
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
      </div>
    );
  }

  /* 8. PROCEDURAL SPIRAL GALAXY (程序化高密度银河星海 · 24,000+ 恒星尘埃粒子 + 对数双棒旋臂 + 光晕散景 + 零显卡负载) */
  if (mode === 'spore_galaxy') {

    return (
      <div
        data-testid="main-tile-mosaic"
        className={`flex-1 min-h-0 flex items-center justify-center py-1 ${
          isLight ? 'text-indigo-950' : 'text-indigo-50'
        }`}
      >
        <div className="max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
          {/* Left 8 Cols: High-Density Procedural Spiral Galaxy Observatory */}
          <section
            className={`lg:col-span-8 rounded-2xl border p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 relative overflow-hidden ${
              isLight
                ? "border-indigo-400/60 bg-gradient-to-br from-[#eef2ff] via-[#f8faff] to-[#e0e7ff] shadow-lg"
                : "border-fuchsia-400/35 bg-gradient-to-br from-[#09041d] via-[#050618] to-[#020916] shadow-[0_12px_48px_rgba(88,28,135,0.28)]"
            }`}
          >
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

          {/* Right 4 Cols: Orbiting Galactic Satellite Cards */}
          <div className="lg:col-span-4 flex flex-col gap-2">
            <button
              type="button"
              data-testid="main-tile-worlds"
              onClick={() => onOpenSubmenu('worlds')}
              className={`rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                isLight
                  ? 'border-sky-500/50 bg-sky-50 hover:bg-sky-100 text-sky-950'
                  : 'border-sky-400/40 bg-[#081733]/90 hover:border-sky-300 text-white'
              }`}
            >
              <div>
                <div className={`text-[10px] font-mono-tabular ${isLight ? 'text-sky-700 font-bold' : 'text-sky-300'}`}>
                  SATELLITE 01 // 银河档案库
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
                onClick={() => onOpenSubmenu('settings')}
                className={`rounded-2xl border p-3.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                  isLight
                    ? 'border-violet-500/50 bg-violet-50 hover:bg-violet-100 text-violet-950'
                    : 'border-violet-400/40 bg-[#170e33]/90 hover:border-violet-300 text-white'
                }`}
              >
                <div>
                  <div className={`text-[10px] font-mono-tabular ${isLight ? 'text-violet-700 font-bold' : 'text-violet-300'}`}>
                    02 · 演化法则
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
                onClick={() => onOpenSubmenu('browser')}
                className={`rounded-2xl border p-3.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                  isLight
                    ? 'border-rose-500/50 bg-rose-50 hover:bg-rose-100 text-rose-950'
                    : 'border-rose-400/40 bg-[#260b21]/90 hover:border-rose-300 text-white'
                }`}
              >
                <div>
                  <div className={`text-[10px] font-mono-tabular ${isLight ? 'text-rose-700 font-bold' : 'text-rose-300'}`}>
                    03 · 星舰护盾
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
                onClick={() => onOpenSubmenu('help')}
                className={`rounded-2xl border p-3.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                  isLight
                    ? 'border-amber-500/50 bg-amber-50 hover:bg-amber-100 text-amber-950'
                    : 'border-amber-400/40 bg-[#241608]/90 hover:border-amber-300 text-white'
                }`}
              >
                <div>
                  <div className={`text-[10px] font-mono-tabular ${isLight ? 'text-amber-700 font-bold' : 'text-amber-300'}`}>
                    04 · 孢子图鉴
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
                onClick={() => onToggleFullscreen?.()}
                className={`rounded-2xl border p-3.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                  isLight
                    ? 'border-teal-500/50 bg-teal-50 hover:bg-teal-100 text-teal-950'
                    : 'border-teal-400/40 bg-[#062220]/90 hover:border-teal-300 text-white'
                }`}
              >
                <div>
                  <div className={`text-[10px] font-mono-tabular ${isLight ? 'text-teal-700 font-bold' : 'text-teal-300'}`}>
                    05 · 全景舷窗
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

  /* 9. PLANETARY ATLAS (星球仪轨 · 支持白天地理天体图册 / 黑夜星穹仪轨) */
  if (mode === 'planetary_atlas') {
    const waterPct = Math.round(planetConfigForLaunch.waterFill * 100);
    const estVoxels = Math.round((4 / 3) * Math.PI * Math.pow(planetConfigForLaunch.voxelRadius, 3));
    return (
      <div
        data-testid="main-tile-mosaic"
        className={`flex-1 min-h-0 flex items-center justify-center py-1 ${
          isLight ? 'text-slate-950' : 'text-slate-100'
        }`}
      >
        <div className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
          {/* Giant Planetary Centerpiece (8 cols) */}
          <section
            className={`lg:col-span-8 rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-3 ${
              isLight
                ? 'border-sky-500/50 bg-gradient-to-br from-white via-sky-50 to-blue-50 shadow-lg'
                : 'border-sky-400/40 bg-gradient-to-br from-[#071830] via-[#061124] to-[#040a16]'
            }`}
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              {/* Central Hero Planet Globe (Main Centerpiece 50% prominence) */}
              <div className="sm:col-span-6 flex flex-col items-center justify-center relative py-1">
                <InteractivePlanetGlobeModel
                  config={planetConfigForLaunch}
                  size={340}
                  interactive={true}
                  showLiveSliders={true}
                  onUpdateConfig={onUpdatePlanetConfig}
                />
              </div>

              {/* Planetary Telemetry & Layer Sliders */}
              <div className="sm:col-span-6 space-y-2.5">
                <div>
                  <div className={`text-[11px] font-mono-tabular ${isLight ? 'text-sky-700 font-bold' : 'text-sky-300'}`}>
                    PLANETARY ATLAS · 行星仪轨与圈层参数
                  </div>
                  <h2 className={`font-display text-2xl font-bold ${isLight ? 'text-slate-950' : 'text-white'}`}>
                    {activePlanetTile?.title ?? worldSpec.title}
                  </h2>
                  <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                    {activePlanetTile?.notes || worldSpec.subtitle}
                  </p>
                </div>

                {/* Preset Chips */}
                <div className="flex flex-wrap gap-1">
                  {planetTiles.slice(0, 5).map((pt) => (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => onSelectPlanetTile(pt.id)}
                      className={`h-6 px-2.5 rounded-lg border text-[11px] cursor-pointer ${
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

                {/* Radius & Hydrosphere Quick Calibrators */}
                <div className="grid grid-cols-2 gap-2">
                  <div
                    className={`rounded-lg border p-2 ${
                      isLight ? 'border-sky-300 bg-white' : 'border-sky-500/30 bg-[#081931]'
                    }`}
                  >
                    <div className={`text-[10px] font-mono-tabular flex items-center justify-between ${isLight ? 'text-sky-800 font-bold' : 'text-sky-300'}`}>
                      <span>星球半径</span>
                      <span>{planetConfigForLaunch.radius}m</span>
                    </div>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {[10, 13, 15.2, 20].map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => onUpdatePlanetConfig({ radius: r })}
                          className={`h-5 px-1.5 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                            Math.abs(planetConfigForLaunch.radius - r) < 0.05
                              ? isLight
                                ? 'border-sky-700 bg-sky-600 text-white'
                                : 'border-sky-300 bg-sky-500/35 text-white'
                              : isLight
                                ? 'border-slate-300 text-slate-700'
                                : 'border-slate-700 text-slate-300'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div
                    className={`rounded-lg border p-2 ${
                      isLight ? 'border-cyan-300 bg-white' : 'border-cyan-500/30 bg-[#071f2e]'
                    }`}
                  >
                    <div className={`text-[10px] font-mono-tabular flex items-center justify-between ${isLight ? 'text-cyan-800 font-bold' : 'text-cyan-300'}`}>
                      <span className="inline-flex items-center gap-0.5">
                        <Droplets className="w-3 h-3" /> 海洋水圈
                      </span>
                      <span>{waterPct}%</span>
                    </div>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {[0.5, 1.0, 1.4, 2.0].map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => onUpdatePlanetConfig({ waterFill: w })}
                          className={`h-5 px-1.5 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                            Math.abs(planetConfigForLaunch.waterFill - w) < 0.05
                              ? isLight
                                ? 'border-cyan-700 bg-cyan-600 text-white'
                                : 'border-cyan-300 bg-cyan-500/35 text-white'
                              : isLight
                                ? 'border-slate-300 text-slate-700'
                                : 'border-slate-700 text-slate-300'
                          }`}
                        >
                          {Math.round(w * 100)}%
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Seed & Dice */}
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    aria-label="主种子"
                    value={seedText}
                    onChange={(e) => onChangeSeedText(e.target.value)}
                    className={`flex-1 min-w-0 h-8 rounded-lg border px-2.5 text-xs font-mono-tabular focus:outline-none ${
                      isLight
                        ? 'border-sky-300 bg-white text-slate-950 focus:border-sky-600'
                        : 'border-sky-400/40 bg-[#040c18] text-sky-100 focus:border-sky-300'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={onRandomSeed}
                    className={`h-8 px-2.5 rounded-lg border text-xs flex items-center gap-1 cursor-pointer ${
                      isLight
                        ? 'border-sky-500 bg-sky-100 hover:bg-sky-200 text-sky-900 font-semibold'
                        : 'border-sky-400/50 bg-sky-900/50 hover:bg-sky-800/60 text-sky-100'
                    }`}
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>新行星</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Launch Row */}
            <div
              className={`pt-2.5 border-t flex flex-wrap items-center justify-between gap-2 ${
                isLight ? 'border-sky-200' : 'border-sky-400/25'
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
                    className="h-9 px-3.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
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
                className={`h-9 px-3 rounded-lg border text-xs flex items-center gap-1 cursor-pointer ${
                  isLight
                    ? 'border-sky-400 bg-white hover:bg-sky-50 text-sky-900 font-semibold'
                    : 'border-sky-400/40 bg-[#081c36] hover:border-sky-300 text-sky-100'
                }`}
              >
                <span>星球与存档 ({saves.length})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </section>

          {/* Right 4 Cols: 4 Color-Coded Orbital Station Cards */}
          <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
            <button
              type="button"
              data-testid="main-tile-settings"
              onClick={() => onOpenSubmenu('settings')}
              className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                isLight
                  ? 'border-indigo-400 bg-indigo-50 hover:bg-indigo-100 text-indigo-950'
                  : 'border-indigo-400/45 bg-[#12163b]/90 hover:border-indigo-300 text-white'
              }`}
            >
              <div>
                <div className={`text-[10px] font-mono-tabular ${isLight ? 'text-indigo-700 font-bold' : 'text-indigo-300'}`}>
                  02 · 动力学参数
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
              onClick={() => onOpenSubmenu('browser')}
              className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                isLight
                  ? 'border-emerald-400 bg-emerald-50 hover:bg-emerald-100 text-emerald-950'
                  : 'border-emerald-400/45 bg-[#07261f]/90 hover:border-emerald-300 text-white'
              }`}
            >
              <div>
                <div className={`text-[10px] font-mono-tabular ${isLight ? 'text-emerald-700 font-bold' : 'text-emerald-300'}`}>
                  03 · 大气防护层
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
              onClick={() => onOpenSubmenu('help')}
              className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                isLight
                  ? 'border-amber-400 bg-amber-50 hover:bg-amber-100 text-amber-950'
                  : 'border-amber-400/45 bg-[#291908]/90 hover:border-amber-300 text-white'
              }`}
            >
              <div>
                <div className={`text-[10px] font-mono-tabular ${isLight ? 'text-amber-700 font-bold' : 'text-amber-300'}`}>
                  04 · 地学图鉴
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
              onClick={() => onToggleFullscreen?.()}
              className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                isLight
                  ? 'border-teal-400 bg-teal-50 hover:bg-teal-100 text-teal-950'
                  : 'border-teal-400/45 bg-[#07242a]/90 hover:border-teal-300 text-white'
              }`}
            >
              <div>
                <div className={`text-[10px] font-mono-tabular ${isLight ? 'text-teal-700 font-bold' : 'text-teal-300'}`}>
                  05 · 全景视窗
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
      </div>
    );
  }

  /* 10. ASTRONOMICAL CODEX (铜版星盘 · 支持白天古羊皮星象手稿 / 黑夜黑曜石金箔星盘) */
  return (
    <div
      data-testid="main-tile-mosaic"
      className={`flex-1 min-h-0 flex items-center justify-center py-1 ${
        isLight ? 'text-stone-950' : 'text-amber-50'
      }`}
    >
      <div className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
        {/* Left 7 Cols: Engraved Brass Astrolabe Codex */}
        <section
          className={`lg:col-span-7 rounded-sm border p-4 sm:p-5 flex flex-col justify-between gap-3 ${
            isLight
              ? 'border-amber-700/60 ring-1 ring-inset ring-amber-600/25 bg-gradient-to-br from-[#fdf8ed] via-[#f8eed8] to-[#f1e1c0]'
              : 'border-amber-500/55 ring-1 ring-inset ring-amber-400/20 bg-gradient-to-br from-[#19120b] via-[#120d08] to-[#0a0806]'
          }`}
        >
          <div
            className={`flex flex-wrap items-center justify-between gap-4 border-b pb-3 ${
              isLight ? 'border-amber-800/25' : 'border-amber-500/30'
            }`}
          >
            <div className="space-y-1 min-w-0">
              <div
                className={`font-mono-tabular text-[11px] flex items-center gap-1.5 ${
                  isLight ? 'text-amber-800 font-semibold' : 'text-amber-400'
                }`}
              >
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

        {/* Right 5 Cols: 4 Copper & Verdigris Codex Plates */}
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            data-testid="main-tile-settings"
            onClick={() => onOpenSubmenu('settings')}
            className={`rounded-sm border p-4 flex flex-col justify-between gap-3 text-left cursor-pointer ${
              isLight
                ? 'border-amber-700/55 bg-gradient-to-br from-amber-100 to-amber-50 hover:border-amber-800 text-stone-950'
                : 'border-amber-500/50 bg-gradient-to-br from-[#291a0a] to-[#140d05] hover:border-amber-300 text-[#f7ecd2]'
            }`}
          >
            <div className={`flex items-center justify-between font-mono-tabular text-xs ${isLight ? 'text-amber-800 font-bold' : 'text-amber-300'}`}>
              <span>PLATE I · 律法</span>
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
            onClick={() => onOpenSubmenu('browser')}
            className={`rounded-sm border p-4 flex flex-col justify-between gap-3 text-left cursor-pointer ${
              isLight
                ? 'border-teal-700/55 bg-gradient-to-br from-teal-100 to-emerald-50 hover:border-teal-800 text-teal-950'
                : 'border-teal-500/50 bg-gradient-to-br from-[#082420] to-[#041210] hover:border-teal-300 text-teal-50'
            }`}
          >
            <div className={`flex items-center justify-between font-mono-tabular text-xs ${isLight ? 'text-teal-800 font-bold' : 'text-teal-300'}`}>
              <span>PLATE II · 铜绿</span>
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
            onClick={() => onOpenSubmenu('help')}
            className={`rounded-sm border p-4 flex flex-col justify-between gap-3 text-left cursor-pointer ${
              isLight
                ? 'border-orange-700/55 bg-gradient-to-br from-orange-100 to-amber-50 hover:border-orange-800 text-orange-950'
                : 'border-orange-500/50 bg-gradient-to-br from-[#2a1309] to-[#140904] hover:border-orange-300 text-orange-50'
            }`}
          >
            <div className={`flex items-center justify-between font-mono-tabular text-xs ${isLight ? 'text-orange-800 font-bold' : 'text-orange-300'}`}>
              <span>PLATE III · 典籍</span>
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
            onClick={() => onToggleFullscreen?.()}
            className={`rounded-sm border p-4 flex flex-col justify-between gap-3 text-left cursor-pointer ${
              isLight
                ? 'border-yellow-700/55 bg-gradient-to-br from-yellow-100 to-amber-50 hover:border-yellow-800 text-yellow-950'
                : 'border-yellow-500/50 bg-gradient-to-br from-[#231b08] to-[#110d04] hover:border-yellow-300 text-yellow-50'
            }`}
          >
            <div className={`flex items-center justify-between font-mono-tabular text-xs ${isLight ? 'text-yellow-800 font-bold' : 'text-yellow-300'}`}>
              <span>PLATE IV · 观测</span>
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
