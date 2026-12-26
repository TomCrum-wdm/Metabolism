import React, { useMemo } from 'react';
import {
  ArrowRight,
  Maximize2,
  Minimize2,
  Moon,
  Shuffle,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { CURRENT_VERSION_INFO } from '../engine/appVersion';
import { FullscreenRuntimeMode } from '../engine/browserAdapt';
import {
  getUiLayoutLabel,
  UI_LAYOUT_MODE_META,
  UiLayoutMode,
} from '../engine/locomotion';
import { PlanetSaveSummary } from '../engine/persistence';
import { RenderQualityPreset } from '../engine/renderQuality';
import {
  PlanetTileItem,
  TitleAppearanceMode,
  TitleStartDensityMode,
  TitleSubmenuId,
  TITLE_UI_STYLE_SPECS,
} from '../engine/seedTiles';
import { PlanetSeedConfig } from '../engine/voxelPlanet';
import { PlanetPreviewDisc } from './DesktopLiveTileCard';

export interface ChronometerWideLauncherProps {
  appearanceMode: TitleAppearanceMode;
  onToggleAppearance: () => void;
  densityMode: TitleStartDensityMode;
  onChangeDensityMode: (mode: TitleStartDensityMode) => void;
  planetTiles: PlanetTileItem[];
  activePlanetTile: PlanetTileItem | null;
  planetConfigForLaunch: PlanetSeedConfig;
  latestSave: PlanetSaveSummary | null;
  saves: PlanetSaveSummary[];
  seedText: string;
  isGenerating: boolean;
  uiLayoutMode: UiLayoutMode;
  gravityScale: number;
  qualityTier: RenderQualityPreset;
  qualityLabel: string;
  gpuBackendName: string;
  fullscreenMode: FullscreenRuntimeMode;
  onSelectPlanetTile: (id: string) => void;
  onChangeSeedText: (val: string) => void;
  onRandomSeed: () => void;
  onUpdatePlanetConfig: (partial: Partial<PlanetSeedConfig>) => void;
  onGenerateAndEnter: (cfg: PlanetSeedConfig, openCompanion?: boolean) => void;
  onLoadSaveSlot: (slotId: string) => void;
  onOpenSubmenu: (submenu: TitleSubmenuId) => void;
  onChangeUiLayoutMode?: (mode: UiLayoutMode) => void;
  onChangeGravityScale?: (g: number) => void;
  onToggleFullscreen?: () => void;
}

const MAJOR_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
const FINE_ANGLES = Array.from({ length: 72 }, (_, i) => i * 5);

const VernierDial: React.FC<{
  label: string;
  value: number;
  displayValue: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}> = ({ label, value, displayValue, unit, min, max, step, onChange }) => {
  const pct = Math.max(0, Math.min(100, ((value - min) / Math.max(1e-6, max - min)) * 100));
  return (
    <div className="pt-2.5 pb-2 border-t border-[var(--obs-border-subtle)] flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[11px] tracking-[0.06em] text-[var(--obs-text-secondary)] whitespace-nowrap shrink-0">
          {label}
        </span>
        <span className="font-obs-mono text-sm font-medium text-[var(--obs-text)] whitespace-nowrap shrink-0">
          {displayValue}
          <span className="text-[10px] text-[var(--obs-text-muted)] ml-1">{unit}</span>
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.max(min, Math.min(max, value))}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{ '--obs-pct': `${pct}%` } as React.CSSProperties}
        className="obs-vernier-slider"
        aria-label={label}
      />
      <div className="flex items-center justify-between font-obs-mono text-[9px] text-[var(--obs-text-muted)] opacity-75">
        <span>{min}</span>
        <span aria-hidden="true">·</span>
        <span>{((min + max) / 2).toFixed(step < 1 ? 1 : 0)}</span>
        <span aria-hidden="true">·</span>
        <span>{max}</span>
      </div>
    </div>
  );
};

export const ChronometerWideLauncher: React.FC<ChronometerWideLauncherProps> = ({
  appearanceMode,
  onToggleAppearance,
  densityMode,
  onChangeDensityMode,
  planetTiles,
  activePlanetTile,
  planetConfigForLaunch,
  latestSave,
  saves,
  seedText,
  isGenerating,
  uiLayoutMode,
  gravityScale,
  qualityLabel,
  gpuBackendName,
  fullscreenMode,
  onSelectPlanetTile,
  onChangeSeedText,
  onRandomSeed,
  onUpdatePlanetConfig,
  onGenerateAndEnter,
  onLoadSaveSlot,
  onOpenSubmenu,
  onChangeUiLayoutMode,
  onChangeGravityScale,
  onToggleFullscreen,
}) => {
  const [styleDrawerOpen, setStyleDrawerOpen] = React.useState(false);

  const specimenTiles = useMemo(
    () => planetTiles.filter((t) => !t.kind || t.kind === 'planet').slice(0, 8),
    [planetTiles],
  );

  const isLight = appearanceMode === 'light';
  const radiusVal = planetConfigForLaunch.radius;
  const waterVal = planetConfigForLaunch.waterFill;
  const plateVal = planetConfigForLaunch.plateCount ?? 12;
  const craterVal = planetConfigForLaunch.craterCount;
  const epochLabel = planetConfigForLaunch.initialEpoch ?? 'habitable';
  const generatorLabel =
    planetConfigForLaunch.generatorMode === 'classic_noise' ? '连续噪声地形场' : '球面板块动力学';

  const nextThemeLabel = isLight ? '深色观测' : '浅色手稿';

  return (
    <div
      data-testid="chronometer-wide-launcher"
      className={`${
        isLight ? 'obs-theme-light' : 'obs-theme-dark'
      } font-obs-sans w-full h-full flex flex-col bg-[var(--obs-bg)] text-[var(--obs-text)] overflow-hidden relative selection:bg-[var(--obs-accent-soft)]`}
    >
      {/* Subtle architectural background meridian lines (zero noise, zero neon glow) */}
      <svg
        className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.045]"
        preserveAspectRatio="none"
        viewBox="0 0 1600 900"
        aria-hidden="true"
      >
        <line x1="0" y1="450" x2="1600" y2="450" stroke="currentColor" strokeWidth="1" />
        <line x1="1020" y1="0" x2="1020" y2="900" stroke="currentColor" strokeWidth="1" />
        <circle cx="1020" cy="450" r="340" fill="none" stroke="currentColor" strokeWidth="1" />
        <circle cx="1020" cy="450" r="460" fill="none" stroke="currentColor" strokeWidth="0.7" />
        <line x1="60" y1="88" x2="1540" y2="88" stroke="currentColor" strokeWidth="0.7" />
      </svg>

      {/* Top Bar Contract: 3 single-line zones separated by gap-8 */}
      <header className="relative z-20 h-11 shrink-0 px-6 lg:px-10 xl:px-14 flex items-center justify-between gap-8 border-b border-[var(--obs-border)] bg-[var(--obs-surface-translucent)]">
        {/* Zone 1: Single wordmark element */}
        <span className="font-obs-serif text-xl font-semibold tracking-[0.04em] text-[var(--obs-text)] whitespace-nowrap shrink-0">
          Metabolism
        </span>

        {/* Zone 2: 4 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-[13px] text-[var(--obs-text-secondary)]">
          <button
            type="button"
            onClick={() => onOpenSubmenu('worlds')}
            className="hover:text-[var(--obs-text)] transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b border-transparent hover:border-[var(--obs-accent)] py-1"
          >
            行星目录
          </button>
          <button
            type="button"
            onClick={() => onOpenSubmenu('settings')}
            className="hover:text-[var(--obs-text)] transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b border-transparent hover:border-[var(--obs-accent)] py-1"
          >
            参数校准
          </button>
          <button
            type="button"
            onClick={() => onOpenSubmenu('browser')}
            className="hover:text-[var(--obs-text)] transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b border-transparent hover:border-[var(--obs-accent)] py-1"
          >
            显示适配
          </button>
          <button
            type="button"
            onClick={() => onOpenSubmenu('help')}
            className="hover:text-[var(--obs-text)] transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b border-transparent hover:border-[var(--obs-accent)] py-1"
          >
            使用说明
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            data-testid="chronometer-header-enter-btn"
            disabled={isGenerating}
            onClick={() => onGenerateAndEnter(planetConfigForLaunch)}
            className="h-8 px-4 bg-[var(--obs-accent)] hover:bg-[var(--obs-accent-bright)] text-[var(--obs-accent-ink)] text-xs font-semibold tracking-[0.04em] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {isGenerating ? '生成中' : '进入世界'}
          </button>
        </div>
      </header>

      {/* Main Widescreen Asymmetric Hero Band */}
      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto overflow-x-hidden flex flex-col">
        <div className="flex-1 min-h-[420px] px-6 lg:px-10 xl:px-14 py-6 lg:py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center max-w-[1920px] w-full mx-auto">
          {/* Left Column (~42%): Editorial masthead + seed + 2x2 vernier dials + primary CTA */}
          <section className="lg:col-span-5 flex flex-col justify-center gap-5 min-w-0">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 text-[11px] tracking-[0.06em] text-[var(--obs-text-muted)]">
                <span>行星观测与生命代谢沙盒</span>
                <span aria-hidden="true">·</span>
                <span>{generatorLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-obs-mono">{gpuBackendName}</span>
              </div>

              <h1
                className="font-obs-serif text-[clamp(2.25rem,3.6vw,3.5rem)] leading-[1.06] font-normal tracking-[-0.01em] text-[var(--obs-text)]"
                style={{ textWrap: 'balance' }}
              >
                {activePlanetTile?.title ?? '新行星标本'}
              </h1>

              <p className="text-[14px] leading-[1.6] text-[var(--obs-text-secondary)] max-w-[50ch]">
                {activePlanetTile?.notes ||
                  '在宽幅天体视界中雕琢大陆、推演流体水圈与热力学大气，以钟表级精度观测一颗行星的诞生与演化。'}
              </p>
            </div>

            {/* Precision Seed Bar */}
            <div className="flex items-center gap-2 border-b border-[var(--obs-border)] pb-2">
              <label
                htmlFor="obs-seed-input"
                className="text-[11px] tracking-[0.06em] text-[var(--obs-text-muted)] whitespace-nowrap shrink-0"
              >
                种子编号
              </label>
              <input
                id="obs-seed-input"
                type="text"
                value={seedText}
                onChange={(e) => onChangeSeedText(e.target.value)}
                placeholder="输入种子或代号"
                className="flex-1 min-w-0 bg-transparent text-sm font-obs-mono text-[var(--obs-text)] focus:outline-none placeholder:text-[var(--obs-text-muted)]"
              />
              <button
                type="button"
                onClick={onRandomSeed}
                className="h-7 px-2.5 text-[11px] text-[var(--obs-text-secondary)] hover:text-[var(--obs-accent-bright)] transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                title="随机生成新种子"
              >
                <Shuffle className="w-3.5 h-3.5 shrink-0" />
                <span>随机</span>
              </button>
            </div>

            {/* 2x2 Hairline Vernier Parameter Dials */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2">
              <VernierDial
                label="基准半径"
                value={radiusVal}
                displayValue={radiusVal.toFixed(1)}
                unit="m"
                min={10}
                max={48}
                step={0.5}
                onChange={(v) => onUpdatePlanetConfig({ radius: v })}
              />
              <VernierDial
                label="表层重力"
                value={gravityScale}
                displayValue={gravityScale.toFixed(2)}
                unit="g"
                min={0.2}
                max={2.4}
                step={0.05}
                onChange={(v) => onChangeGravityScale?.(v)}
              />
              <VernierDial
                label="液态水圈"
                value={waterVal}
                displayValue={`${Math.round(waterVal * 100)}`}
                unit="%"
                min={0}
                max={2.0}
                step={0.05}
                onChange={(v) => onUpdatePlanetConfig({ waterFill: v })}
              />
              <VernierDial
                label="板块数量"
                value={plateVal}
                displayValue={`${Math.round(plateVal)}`}
                unit="块"
                min={4}
                max={24}
                step={1}
                onChange={(v) => onUpdatePlanetConfig({ plateCount: Math.round(v) })}
              />
            </div>

            {/* Primary & Secondary Actions */}
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                data-testid="chronometer-launch-btn"
                disabled={isGenerating}
                onClick={() => onGenerateAndEnter(planetConfigForLaunch)}
                className="h-11 px-7 bg-[var(--obs-accent)] hover:bg-[var(--obs-accent-bright)] text-[var(--obs-accent-ink)] text-sm font-semibold tracking-[0.04em] flex items-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <span>{isGenerating ? '正在构建行星...' : '生成并进入行星'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              {latestSave && (
                <button
                  type="button"
                  onClick={() => onLoadSaveSlot(latestSave.id)}
                  className="h-11 px-4 border border-[var(--obs-border)] hover:border-[var(--obs-border-accent)] text-[var(--obs-text-secondary)] hover:text-[var(--obs-text)] text-xs tracking-[0.04em] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  继续存档 ({saves.length})
                </button>
              )}

              <button
                type="button"
                onClick={() => onOpenSubmenu('worlds')}
                className="text-xs text-[var(--obs-text-secondary)] hover:text-[var(--obs-accent-bright)] border-b border-[var(--obs-border)] hover:border-[var(--obs-accent)] pb-0.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                高级星体工坊
              </button>
            </div>
          </section>

          {/* Right Column (~58%): Wide Horological Astrolabe Stage */}
          <section className="lg:col-span-7 flex flex-col items-center justify-center min-w-0">
            <div className="relative w-full max-w-[660px] aspect-[16/10] sm:aspect-[16/9] lg:aspect-[1.45/1] flex items-center justify-center border border-[var(--obs-border)] bg-[var(--obs-surface)]/45 overflow-hidden">
              {/* Engraved Corner Optical Framing Reticles */}
              <div className="pointer-events-none absolute top-3 left-3 w-4 h-4 border-t border-l border-[var(--obs-border-accent)]" />
              <div className="pointer-events-none absolute top-3 right-3 w-4 h-4 border-t border-r border-[var(--obs-border-accent)]" />
              <div className="pointer-events-none absolute bottom-3 left-3 w-4 h-4 border-b border-l border-[var(--obs-border-accent)]" />
              <div className="pointer-events-none absolute bottom-3 right-3 w-4 h-4 border-b border-r border-[var(--obs-border-accent)]" />

              {/* Top-left subtle coordinate readout */}
              <div className="pointer-events-none absolute top-3.5 left-6 flex items-center gap-2 font-obs-mono text-[10px] tracking-[0.08em] text-[var(--obs-text-muted)]">
                <span>赤经 00h 00m</span>
                <span aria-hidden="true">/</span>
                <span>纪元 {epochLabel}</span>
              </div>

              {/* Top-right subtle scale readout */}
              <div className="pointer-events-none absolute top-3.5 right-6 font-obs-mono text-[10px] tracking-[0.08em] text-[var(--obs-text-muted)]">
                比例 1 : {Math.round(radiusVal * 4)}
              </div>

              {/* Precision SVG Astrolabe Vernier Dial */}
              <svg
                viewBox="0 0 600 400"
                className="pointer-events-none absolute inset-0 w-full h-full"
                aria-hidden="true"
              >
                {/* Equatorial & Meridian Hairlines */}
                <line
                  x1="36"
                  y1="200"
                  x2="564"
                  y2="200"
                  stroke="var(--obs-border)"
                  strokeWidth="0.8"
                  strokeDasharray="3 6"
                />
                <line
                  x1="300"
                  y1="24"
                  x2="300"
                  y2="376"
                  stroke="var(--obs-border)"
                  strokeWidth="0.8"
                  strokeDasharray="3 6"
                />

                {/* Tilted Ecliptic Orbital Ellipse */}
                <ellipse
                  cx="300"
                  cy="200"
                  rx="246"
                  ry="88"
                  fill="none"
                  stroke="var(--obs-accent)"
                  strokeWidth="0.8"
                  strokeOpacity="0.34"
                  transform="rotate(-11 300 200)"
                />
                <ellipse
                  cx="300"
                  cy="200"
                  rx="212"
                  ry="148"
                  fill="none"
                  stroke="var(--obs-border)"
                  strokeWidth="0.6"
                  strokeOpacity="0.5"
                />

                {/* Outer Graduated Azimuth Ring */}
                <circle
                  cx="300"
                  cy="200"
                  r="164"
                  fill="none"
                  stroke="var(--obs-border)"
                  strokeWidth="1"
                />
                <circle
                  cx="300"
                  cy="200"
                  r="142"
                  fill="none"
                  stroke="var(--obs-accent)"
                  strokeWidth="0.7"
                  strokeOpacity="0.4"
                />

                {/* Slowly Rotating Tick Ring */}
                <g className="obs-spin-slow" style={{ transformOrigin: '300px 200px' }}>
                  {FINE_ANGLES.map((deg) => {
                    const rad = (deg * Math.PI) / 180;
                    const isMajor = deg % 30 === 0;
                    const r1 = isMajor ? 154 : 159;
                    const r2 = 164;
                    return (
                      <line
                        key={deg}
                        x1={300 + Math.cos(rad) * r1}
                        y1={200 + Math.sin(rad) * r1}
                        x2={300 + Math.cos(rad) * r2}
                        y2={200 + Math.sin(rad) * r2}
                        stroke={isMajor ? 'var(--obs-accent)' : 'var(--obs-text-muted)'}
                        strokeWidth={isMajor ? '1.2' : '0.6'}
                        strokeOpacity={isMajor ? '0.85' : '0.45'}
                      />
                    );
                  })}
                </g>

                {/* Degree Numerals on Cardinal & 30° Marks */}
                {MAJOR_ANGLES.filter((d) => d % 90 === 0).map((deg) => {
                  const rad = ((deg - 90) * Math.PI) / 180;
                  const x = 300 + Math.cos(rad) * 179;
                  const y = 200 + Math.sin(rad) * 179 + 3;
                  return (
                    <text
                      key={`lbl-${deg}`}
                      x={x}
                      y={y}
                      textAnchor="middle"
                      fontSize="9"
                      fill="var(--obs-text-muted)"
                      className="font-obs-mono"
                    >
                      {deg}°
                    </text>
                  );
                })}
              </svg>

              {/* Central Crisp Planet Disc Specimen */}
              <div className="relative z-10 flex items-center justify-center">
                <PlanetPreviewDisc config={planetConfigForLaunch} size={216} />
              </div>

              {/* Bottom Instrument Scale Line */}
              <div className="pointer-events-none absolute bottom-3.5 inset-x-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-obs-mono text-[10px] tracking-[0.04em] text-[var(--obs-text-secondary)]">
                <span>R {radiusVal.toFixed(1)} m</span>
                <span aria-hidden="true" className="text-[var(--obs-text-muted)]">·</span>
                <span>g {gravityScale.toFixed(2)}</span>
                <span aria-hidden="true" className="text-[var(--obs-text-muted)]">·</span>
                <span>水圈 {Math.round(waterVal * 100)}%</span>
                <span aria-hidden="true" className="text-[var(--obs-text-muted)]">·</span>
                <span>陨坑 {craterVal}</span>
                <span aria-hidden="true" className="text-[var(--obs-text-muted)]">·</span>
                <span>画质 {qualityLabel}</span>
              </div>
            </div>
          </section>
        </div>

        {/* Lower Horizontal Widescreen Specimen Catalogue Strip */}
        <section className="shrink-0 border-t border-[var(--obs-border)] bg-[var(--obs-surface)]/55 px-6 lg:px-10 xl:px-14 py-3.5">
          <div className="max-w-[1920px] mx-auto flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-4">
              <span className="text-[11px] tracking-[0.08em] text-[var(--obs-text-muted)]">
                观测标本序列
              </span>
              <span className="font-obs-mono text-[10px] text-[var(--obs-text-muted)]">
                {specimenTiles.length} 组可选天体
              </span>
            </div>

            <div className="flex items-stretch gap-4 overflow-x-auto pb-1">
              {specimenTiles.map((tile) => {
                const isActive = activePlanetTile?.id === tile.id;
                return (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => onSelectPlanetTile(tile.id)}
                    className={`group shrink-0 w-[210px] sm:w-[232px] px-3 py-2.5 text-left flex items-center gap-3 transition-colors cursor-pointer border-b-2 ${
                      isActive
                        ? 'bg-[var(--obs-surface-elevated)] border-[var(--obs-accent)]'
                        : 'bg-transparent border-transparent hover:bg-[var(--obs-surface-elevated)]/65 hover:border-[var(--obs-border-accent)]'
                    }`}
                  >
                    <PlanetPreviewDisc config={tile.config} size={42} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-medium text-[var(--obs-text)] truncate">
                        {tile.title}
                      </div>
                      <div className="font-obs-mono text-[10px] text-[var(--obs-text-muted)] mt-0.5 truncate">
                        R {tile.config.radius.toFixed(0)}m · {tile.config.plateCount ?? 12} 板块
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Expandable Style & Layout Switcher Drawer (Preserves All 13 Styles & 4 Layouts) */}
      {styleDrawerOpen && (
        <div
          data-testid="chronometer-style-drawer"
          className="relative z-30 border-t border-[var(--obs-border-accent)] bg-[var(--obs-surface-elevated)] px-6 lg:px-10 xl:px-14 py-4"
        >
          <div className="max-w-[1920px] mx-auto space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-[var(--obs-text)]">
                  界面风格与工作区布局切换
                </div>
                <div className="text-[11px] text-[var(--obs-text-muted)]">
                  可随时在全新天文台宽屏体系与全部历史风格之间即时切换
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStyleDrawerOpen(false)}
                className="text-xs text-[var(--obs-text-secondary)] hover:text-[var(--obs-text)] cursor-pointer px-2.5 py-1 border border-[var(--obs-border)]"
              >
                收起
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-[10px] tracking-[0.08em] text-[var(--obs-text-muted)]">
                主工作区布局
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {UI_LAYOUT_MODE_META.map((lm) => {
                  const active = uiLayoutMode === lm.id;
                  return (
                    <button
                      key={lm.id}
                      type="button"
                      onClick={() => onChangeUiLayoutMode?.(lm.id)}
                      className={`h-8 px-3 text-xs border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'border-[var(--obs-accent)] bg-[var(--obs-accent-soft)] text-[var(--obs-accent-bright)] font-medium'
                          : 'border-[var(--obs-border)] text-[var(--obs-text-secondary)] hover:text-[var(--obs-text)]'
                      }`}
                    >
                      {lm.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[10px] tracking-[0.08em] text-[var(--obs-text-muted)]">
                启动界面风格（共 {TITLE_UI_STYLE_SPECS.length} 套）
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {TITLE_UI_STYLE_SPECS.map((spec) => {
                  const active = densityMode === spec.id;
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      onClick={() => {
                        onChangeDensityMode(spec.id);
                        setStyleDrawerOpen(false);
                      }}
                      className={`h-7 px-2.5 text-[11px] border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'border-[var(--obs-accent)] bg-[var(--obs-accent-soft)] text-[var(--obs-accent-bright)] font-medium'
                          : 'border-[var(--obs-border)] text-[var(--obs-text-secondary)] hover:text-[var(--obs-text)]'
                      }`}
                    >
                      {spec.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quiet Bottom Utility Strip */}
      <footer className="relative z-20 h-9 shrink-0 px-6 lg:px-10 xl:px-14 border-t border-[var(--obs-border)] bg-[var(--obs-surface-translucent)] flex items-center justify-between gap-4 text-[11px] text-[var(--obs-text-muted)]">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-obs-mono whitespace-nowrap shrink-0">
            {CURRENT_VERSION_INFO.version}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate">
            工作区：{getUiLayoutLabel(uiLayoutMode)}
          </span>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            data-testid="chronometer-style-switcher-btn"
            onClick={() => setStyleDrawerOpen((v) => !v)}
            className="flex items-center gap-1.5 hover:text-[var(--obs-text)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span>风格与布局</span>
          </button>

          <button
            type="button"
            onClick={onToggleAppearance}
            className="flex items-center gap-1.5 hover:text-[var(--obs-text)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title={nextThemeLabel}
          >
            {isLight ? (
              <Moon className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Sun className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{nextThemeLabel}</span>
          </button>

          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="flex items-center gap-1 hover:text-[var(--obs-text)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="切换全屏"
            >
              {fullscreenMode !== 'off' ? (
                <Minimize2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="hidden sm:inline">
                {fullscreenMode !== 'off' ? '退出全屏' : '全屏'}
              </span>
            </button>
          )}
        </div>
      </footer>
    </div>
  );
};
