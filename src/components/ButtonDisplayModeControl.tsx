import React, { useSyncExternalStore } from 'react';
import { Columns2, Eye, Square, Type } from 'lucide-react';
import {
  getCurrentUiIconStyle,
  setCurrentUiIconStyle,
  subscribeUiIconStyle,
  UI_BUTTON_DISPLAY_MODES,
  UI_ICON_STYLES,
  UiButtonDisplayMode,
  UiIconStyle,
} from '../engine/persistence';
import {
  buildExplicitButtonMarkerProps,
  typesToMarkerColors,
} from '../engine/buttonColorMarkers';

export interface ButtonDisplayModeControlProps {
  mode: UiButtonDisplayMode;
  onChangeMode: (mode: UiButtonDisplayMode) => void;
  iconStyle?: UiIconStyle;
  onChangeIconStyle?: (style: UiIconStyle) => void;
  testIdPrefix?: string;
  compact?: boolean;
  cosmosTheme?: boolean;
  layout?: 'inline' | 'popover';
  className?: string;
}

const MODE_ICON: Record<UiButtonDisplayMode, React.ReactNode> = {
  icon_only: <Eye className="w-3 h-3 shrink-0" />,
  text_only: <Type className="w-3 h-3 shrink-0" />,
  both: <Columns2 className="w-3 h-3 shrink-0" />,
};

const SquareSolidGlyph: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    preserveAspectRatio="none"
    data-tool-solid-svg="true"
    className={className}
    aria-hidden="true"
  >
    <rect x="0" y="0" width="24" height="24" rx="0" fill="currentColor" />
    <rect x="6.5" y="6.5" width="11" height="11" rx="0" fill="#050810" />
  </svg>
);

const AdaptiveHudMiniGlyph: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    data-inline-icon="true"
    className={className}
    aria-hidden="true"
  >
    <polygon
      points="5,1.5 19,1.5 22.5,5 22.5,19 19,22.5 5,22.5 1.5,19 1.5,5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    />
    <circle
      cx="12"
      cy="12"
      r="5.6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeDasharray="6 2.6"
    />
    <line x1="12" y1="2.2" x2="12" y2="5.2" stroke="#f59e0b" strokeWidth="1.8" />
    <circle cx="12" cy="12" r="1.7" fill="currentColor" />
  </svg>
);

const CadEngMiniGlyph: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    preserveAspectRatio="xMidYMid meet"
    data-inline-icon="true"
    data-cadeng-mini="true"
    className={`block shrink-0 ${className ?? 'w-3.5 h-3.5'}`}
    aria-hidden="true"
  >
    <rect x="0" y="0" width="24" height="24" rx="0" fill="#14171D" />
    <rect x="0.75" y="0.75" width="22.5" height="22.5" rx="0" fill="none" stroke="#364152" strokeWidth="1.2" />
    <path d="M12 2V22M2 12H22" stroke="#475569" strokeWidth="0.9" strokeDasharray="1.5 1.5" />
    <rect x="5" y="5" width="14" height="14" rx="0" fill="none" stroke="#E6EDF7" strokeWidth="1.5" />
    <path d="M8.5 12H15.5M12 8.5V15.5" stroke="#38BDF8" strokeWidth="1.4" strokeLinecap="square" />
    <rect x="19.5" y="2" width="2.5" height="2.5" rx="0" fill="#38BDF8" />
  </svg>
);

const CadEngLightMiniGlyph: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    preserveAspectRatio="xMidYMid meet"
    data-inline-icon="true"
    data-cadeng-light-mini="true"
    className={`block shrink-0 ${className ?? 'w-3.5 h-3.5'}`}
    aria-hidden="true"
  >
    <rect x="0" y="0" width="24" height="24" rx="0" fill="#F3F6FA" />
    <rect x="0.75" y="0.75" width="22.5" height="22.5" rx="0" fill="none" stroke="#CBD5E1" strokeWidth="1.2" />
    <path d="M12 2V22M2 12H22" stroke="#94A3B8" strokeWidth="0.9" strokeDasharray="1.5 1.5" />
    <rect x="5" y="5" width="14" height="14" rx="0" fill="none" stroke="#0F172A" strokeWidth="1.6" />
    <path d="M8.5 12H15.5M12 8.5V15.5" stroke="#0284C7" strokeWidth="1.5" strokeLinecap="square" />
    <rect x="19.5" y="2" width="2.5" height="2.5" rx="0" fill="#059669" />
  </svg>
);

const GeoSquareMiniGlyph: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    preserveAspectRatio="xMidYMid meet"
    data-inline-icon="true"
    data-geosquare-mini="true"
    className={`block shrink-0 ${className ?? 'w-3.5 h-3.5'}`}
    aria-hidden="true"
  >
    <rect x="0" y="0" width="24" height="24" rx="0" fill="#061529" />
    <rect x="1" y="1" width="22" height="22" rx="0" fill="none" stroke="#60A5FA" strokeWidth="1.5" />
    <rect x="4" y="4" width="7" height="7" rx="0" fill="#F43F5E" />
    <rect x="13" y="4" width="7" height="7" rx="0" fill="#10B981" />
    <rect x="4" y="13" width="7" height="7" rx="0" fill="#F59E0B" />
    <rect x="13" y="13" width="7" height="7" rx="0" fill="#38BDF8" />
  </svg>
);

const StainedGlassMiniGlyph: React.FC<{ className?: string }> = ({ className }) => (
  <img
    src="/assets/icons_stained_glass/ui_world_map.jpg"
    alt=""
    data-inline-icon="true"
    data-fullart-mini="true"
    draggable={false}
    className={`object-cover block shrink-0 ${className ?? 'w-3.5 h-3.5'}`}
    aria-hidden="true"
  />
);

const FullArtMiniGlyph: React.FC<{ className?: string }> = ({ className }) => (
  <img
    src="/assets/icons/orbit.jpg"
    alt=""
    data-inline-icon="true"
    data-fullart-mini="true"
    draggable={false}
    className={`object-cover block shrink-0 ${className ?? 'w-3.5 h-3.5'}`}
    aria-hidden="true"
  />
);

const GouachePrintMiniGlyph: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    data-inline-icon="true"
    className={className}
    aria-hidden="true"
  >
    {/* Offset sage leaf plate */}
    <path
      d="M15.6 2.6 C16.3 9.2 14.2 14.5 8.5 16.4 C5.4 17.4 3.2 17 2.2 16.6 C1.5 10 3.7 4.7 9.4 2.8 C12.4 1.8 14.6 2.2 15.6 2.6 Z"
      fill="#7EA088"
      stroke="#EFE9DD"
      strokeWidth="0.9"
    />
    {/* Overlapping ochre arch plate */}
    <path
      d="M10.5 21.8 L10.5 14.8 C10.5 11.1 13.1 8.8 16.2 8.8 C19.3 8.8 21.9 11.1 21.9 14.8 L21.9 21.8 Z"
      fill="#C9A66B"
      stroke="#EFE9DD"
      strokeWidth="0.9"
    />
  </svg>
);

const ConstructivistMiniGlyph: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    data-inline-icon="true"
    className={className}
    aria-hidden="true"
  >
    <rect x="2" y="2" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <polygon points="3,21 21,3 21,11 11,21" fill="currentColor" />
    <rect x="4" y="4" width="6.5" height="6.5" fill="#D63F2E" />
  </svg>
);

/**
 * Shared 3-way segmented button display switcher + 10-way icon style selector used consistently
 * in both Workstation (工作台) and Fusion Studio / StudioPro (融合工坊):
 * - 仅显示图标 (icon_only) | 仅显示文字 (text_only) | 都显示 (both)
 * - 工程 (cad_eng) | 亮工 (cad_eng_light) | 方格 (geo_square) | 琉璃 (stained_glass) | 满画 (full_art_tile) | 版画 (gouache_print) | 构成 (constructivist) | 线框 (outline) | 方实 (square_solid) | 精密 (adaptive_hud)
 */
export const ButtonDisplayModeControl: React.FC<ButtonDisplayModeControlProps> = ({
  mode,
  onChangeMode,
  iconStyle,
  onChangeIconStyle,
  testIdPrefix = 'button-display',
  compact = false,
  cosmosTheme = false,
  layout = 'inline',
  className = '',
}) => {
  const storeIconStyle = useSyncExternalStore(
    subscribeUiIconStyle,
    getCurrentUiIconStyle,
    getCurrentUiIconStyle,
  );
  const activeIconStyle = iconStyle ?? storeIconStyle;
  const showIconInSegmented = mode !== 'text_only';
  const showTextInSegmented = mode !== 'icon_only';

  const handleSelectIconStyle = (next: UiIconStyle) => {
    setCurrentUiIconStyle(next);
    onChangeIconStyle?.(next);
  };

  if (layout === 'popover') {
    return (
      <div
        role="group"
        aria-label="按钮显示与图标样式切换"
        data-testid={`${testIdPrefix}-group`}
        className={`flex flex-col gap-1.5 ${className}`}
      >
        <div className="space-y-1">
          <div className="text-[9.5px] font-medium text-cyan-200/85 px-0.5">
            图标与文字显示
          </div>
          <div className="flex items-center gap-0 w-full rounded-full border border-cyan-400/70 bg-[#0e3242] hover:border-cyan-200 hover:shadow-[0_0_12px_rgba(34,211,238,0.38)] overflow-hidden divide-x divide-cyan-400/30 p-0 transition-all duration-150">
            {UI_BUTTON_DISPLAY_MODES.map((m) => {
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  data-btn-raw="true"
                  tabIndex={-1}
                  data-testid={`${testIdPrefix}-${m.id}`}
                  aria-pressed={active}
                  data-active={active || undefined}
                  aria-label={m.label}
                  title={`${m.label} · ${m.desc}`}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout']))}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onChangeMode(m.id);
                  }}
                  className={`flex-1 h-6 px-1.5 text-[10px] flex items-center justify-center gap-0.5 cursor-pointer whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-cyan-500 text-slate-950 font-semibold'
                      : 'bg-transparent text-cyan-100/90 hover:text-white hover:bg-cyan-400/30'
                  }`}
                >
                  <span className={active ? 'text-slate-950 shrink-0' : 'text-cyan-200 shrink-0'}>
                    {MODE_ICON[m.id]}
                  </span>
                  <span>{m.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1">
          <div className="text-[9.5px] font-medium text-violet-200/85 px-0.5">
            图标样式切换
          </div>
          <div className="grid grid-cols-2 gap-1">
            {UI_ICON_STYLES.map((st) => {
              const active = activeIconStyle === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  data-btn-raw="true"
                  tabIndex={-1}
                  data-testid={`${testIdPrefix}-icon-${st.id}`}
                  data-icon-style-preview={st.id}
                  aria-pressed={active}
                  data-active={active || undefined}
                  aria-label={st.label}
                  title={`${st.label} · ${st.desc}`}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['render', 'layout']))}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleSelectIconStyle(st.id);
                  }}
                  className={`h-6 px-1.5 rounded-full border text-[10px] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-all duration-150 hover:-translate-y-[0.5px] ${
                    active
                      ? st.id === 'cad_eng'
                        ? 'border-[#38BDF8] bg-[#1e293b] text-[#E6EDF7] font-semibold shadow-[0_0_12px_rgba(56,189,248,0.35)]'
                        : st.id === 'cad_eng_light'
                          ? 'border-[#0284C7] bg-[#F3F6FA] text-[#0F172A] font-semibold shadow-[0_0_12px_rgba(2,132,199,0.35)]'
                          : st.id === 'geo_square'
                            ? 'border-[#38BDF8] bg-[#0B3B6E] text-[#E0F2FE] font-semibold shadow-[0_0_12px_rgba(56,189,248,0.35)]'
                            : st.id === 'stained_glass'
                              ? 'border-[#FFF8E6] bg-[#0B668A] text-[#FFF8E6] font-semibold shadow-[0_0_12px_rgba(14,165,233,0.35)]'
                              : st.id === 'full_art_tile'
                                ? 'border-[#F5E6C8] bg-[#6B4226] text-[#F5E6C8] font-semibold shadow-[0_0_12px_rgba(245,158,11,0.35)]'
                                : st.id === 'gouache_print'
                                  ? 'border-[#EFE9DD] bg-[#C9A66B] text-[#1C1B1A] font-semibold shadow-[0_0_12px_rgba(201,166,107,0.35)]'
                                  : st.id === 'constructivist'
                                    ? 'border-[#EFECE4] bg-[#EFECE4] text-[#141517] font-semibold shadow-[0_0_12px_rgba(239,236,228,0.35)]'
                                    : 'border-violet-200 bg-violet-500 text-white font-semibold shadow-[0_0_12px_rgba(167,139,250,0.45)]'
                      : 'border-violet-400/50 bg-[#2b184e] text-violet-100/90 hover:text-white hover:bg-[#3f2573] hover:border-violet-200 hover:shadow-[0_0_10px_rgba(167,139,250,0.35)]'
                  }`}
                >
                  <span
                    className={
                      active
                        ? st.id === 'cad_eng'
                          ? 'text-[#38BDF8] shrink-0 overflow-hidden'
                          : st.id === 'cad_eng_light'
                            ? 'text-[#0284C7] shrink-0 overflow-hidden'
                            : st.id === 'geo_square'
                              ? 'text-[#38BDF8] shrink-0 overflow-hidden'
                              : st.id === 'stained_glass'
                                ? 'text-[#FFF8E6] shrink-0 overflow-hidden'
                                : st.id === 'full_art_tile'
                                  ? 'text-[#F5E6C8] shrink-0 overflow-hidden'
                                  : st.id === 'gouache_print'
                                    ? 'text-[#1C1B1A] shrink-0'
                                    : st.id === 'constructivist'
                                      ? 'text-[#141517] shrink-0'
                                      : 'text-white shrink-0'
                        : 'text-violet-200/85 shrink-0 overflow-hidden'
                    }
                  >
                    {st.id === 'cad_eng' ? (
                      <CadEngMiniGlyph className="w-3.5 h-3.5 shrink-0" />
                    ) : st.id === 'cad_eng_light' ? (
                      <CadEngLightMiniGlyph className="w-3.5 h-3.5 shrink-0" />
                    ) : st.id === 'geo_square' ? (
                      <GeoSquareMiniGlyph className="w-3.5 h-3.5 shrink-0" />
                    ) : st.id === 'stained_glass' ? (
                      <StainedGlassMiniGlyph className="w-3.5 h-3.5 shrink-0" />
                    ) : st.id === 'full_art_tile' ? (
                      <FullArtMiniGlyph className="w-3.5 h-3.5 shrink-0" />
                    ) : st.id === 'gouache_print' ? (
                      <GouachePrintMiniGlyph className="w-3.5 h-3.5 shrink-0" />
                    ) : st.id === 'constructivist' ? (
                      <ConstructivistMiniGlyph className="w-3 h-3 shrink-0" />
                    ) : st.id === 'square_solid' ? (
                      <SquareSolidGlyph className="w-3 h-3 shrink-0" />
                    ) : st.id === 'adaptive_hud' ? (
                      <AdaptiveHudMiniGlyph className="w-3 h-3 shrink-0" />
                    ) : (
                      <Square className="w-3 h-3 shrink-0" />
                    )}
                  </span>
                  <span className="truncate">{st.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label="按钮显示与图标样式切换"
      data-testid={`${testIdPrefix}-group`}
      className={`inline-flex items-center gap-1 shrink-0 ${className}`}
    >
      {/* Display Mode Capsule: Cyan-Teal */}
      <div
        className={`inline-flex items-center gap-0 rounded-full border overflow-hidden divide-x divide-cyan-400/30 p-0 shrink-0 transition-all duration-150 hover:-translate-y-[0.5px] ${
          cosmosTheme
            ? 'border-cyan-400/70 bg-[#0f3445] hover:border-cyan-200 hover:bg-[#164a61] hover:shadow-[0_0_12px_rgba(34,211,238,0.4)]'
            : 'border-cyan-400/70 bg-[#0e3242] hover:border-cyan-200 hover:bg-[#15485f] hover:shadow-[0_0_12px_rgba(34,211,238,0.4)]'
        }`}
      >
        {UI_BUTTON_DISPLAY_MODES.map((m) => {
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              data-btn-raw="true"
              tabIndex={-1}
              data-testid={`${testIdPrefix}-${m.id}`}
              aria-pressed={active}
              data-active={active || undefined}
              aria-label={m.label}
              title={`${m.label} · ${m.desc}`}
              {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout']))}
              onClick={(e) => {
                e.currentTarget.blur();
                onChangeMode(m.id);
              }}
              className={`${
                compact ? 'h-5 px-1.5 text-[9.5px]' : 'h-5.5 px-1.5 text-[10px]'
              } flex items-center justify-center gap-0.5 cursor-pointer whitespace-nowrap transition-colors shrink-0 ${
                active
                  ? 'bg-cyan-500 text-slate-950 font-semibold'
                  : 'bg-transparent text-cyan-100/90 hover:text-white hover:bg-cyan-400/30'
              }`}
            >
              {showIconInSegmented && (
                <span className={active ? 'text-slate-950 shrink-0' : 'text-cyan-200 shrink-0'}>
                  {MODE_ICON[m.id]}
                </span>
              )}
              {showTextInSegmented && <span>{m.shortLabel}</span>}
            </button>
          );
        })}
      </div>

      {/* Icon Style Capsule: Deep Violet-Plum */}
      <div
        className={`inline-flex items-center gap-0 rounded-full border overflow-hidden divide-x divide-violet-400/30 p-0 shrink-0 transition-all duration-150 hover:-translate-y-[1px] hover:scale-[1.015] ${
          cosmosTheme
            ? 'border-violet-400/70 bg-[#2d1a52] hover:border-violet-200 hover:bg-[#3f2573] hover:shadow-[0_0_16px_rgba(167,139,250,0.45)]'
            : 'border-violet-400/70 bg-[#2b184e] hover:border-violet-200 hover:bg-[#3c236e] hover:shadow-[0_0_16px_rgba(167,139,250,0.45)]'
        }`}
      >
        {UI_ICON_STYLES.map((st) => {
          const active = activeIconStyle === st.id;
          return (
            <button
              key={st.id}
              type="button"
              data-btn-raw="true"
              tabIndex={-1}
              data-testid={`${testIdPrefix}-icon-${st.id}`}
              data-icon-style-preview={st.id}
              aria-pressed={active}
              data-active={active || undefined}
              aria-label={st.label}
              title={`${st.label} · ${st.desc}`}
              {...buildExplicitButtonMarkerProps(typesToMarkerColors(['render', 'layout']))}
              onClick={(e) => {
                e.currentTarget.blur();
                handleSelectIconStyle(st.id);
              }}
              className={`${
                compact ? 'h-5 px-1 text-[9.5px]' : 'h-5.5 px-1.5 text-[10px]'
              } flex items-center justify-center gap-0.5 cursor-pointer whitespace-nowrap transition-colors shrink-0 ${
                active
                  ? st.id === 'cad_eng'
                    ? 'bg-[#1e293b] text-[#E6EDF7] font-semibold ring-1 ring-inset ring-[#38BDF8]'
                    : st.id === 'cad_eng_light'
                      ? 'bg-[#F3F6FA] text-[#0F172A] font-semibold'
                      : st.id === 'geo_square'
                        ? 'bg-[#0B3B6E] text-[#E0F2FE] font-semibold'
                        : st.id === 'stained_glass'
                          ? 'bg-[#0B668A] text-[#FFF8E6] font-semibold'
                          : st.id === 'full_art_tile'
                            ? 'bg-[#6B4226] text-[#F5E6C8] font-semibold'
                            : st.id === 'gouache_print'
                              ? 'bg-[#C9A66B] text-[#1C1B1A] font-semibold'
                              : st.id === 'constructivist'
                                ? 'bg-[#EFECE4] text-[#141517] font-semibold'
                                : 'bg-violet-500 text-white font-semibold'
                  : 'bg-transparent text-violet-100/85 hover:text-white hover:bg-violet-400/35'
              }`}
            >
              {showIconInSegmented && (
                <span
                  className={
                    active
                      ? st.id === 'cad_eng'
                        ? 'text-[#38BDF8] shrink-0 overflow-hidden'
                        : st.id === 'cad_eng_light'
                          ? 'text-[#0284C7] shrink-0 overflow-hidden'
                          : st.id === 'geo_square'
                            ? 'text-[#38BDF8] shrink-0 overflow-hidden'
                            : st.id === 'stained_glass'
                              ? 'text-[#FFF8E6] shrink-0 overflow-hidden'
                              : st.id === 'full_art_tile'
                                ? 'text-[#F5E6C8] shrink-0 overflow-hidden'
                                : st.id === 'gouache_print'
                                  ? 'text-[#1C1B1A] shrink-0'
                                  : st.id === 'constructivist'
                                    ? 'text-[#141517] shrink-0'
                                    : 'text-white shrink-0'
                      : 'text-violet-200/85 shrink-0 overflow-hidden'
                  }
                >
                  {st.id === 'cad_eng' ? (
                    <CadEngMiniGlyph className="w-3.5 h-3.5 shrink-0" />
                  ) : st.id === 'cad_eng_light' ? (
                    <CadEngLightMiniGlyph className="w-3.5 h-3.5 shrink-0" />
                  ) : st.id === 'geo_square' ? (
                    <GeoSquareMiniGlyph className="w-3.5 h-3.5 shrink-0" />
                  ) : st.id === 'stained_glass' ? (
                    <StainedGlassMiniGlyph className="w-3.5 h-3.5 shrink-0" />
                  ) : st.id === 'full_art_tile' ? (
                    <FullArtMiniGlyph className="w-3.5 h-3.5 shrink-0" />
                  ) : st.id === 'gouache_print' ? (
                    <GouachePrintMiniGlyph className="w-3.5 h-3.5 shrink-0" />
                  ) : st.id === 'constructivist' ? (
                    <ConstructivistMiniGlyph className="w-3 h-3 shrink-0" />
                  ) : st.id === 'square_solid' ? (
                    <SquareSolidGlyph className="w-3 h-3 shrink-0" />
                  ) : st.id === 'adaptive_hud' ? (
                    <AdaptiveHudMiniGlyph className="w-3 h-3 shrink-0" />
                  ) : (
                    <Square className="w-3 h-3 shrink-0" />
                  )}
                </span>
              )}
              {showTextInSegmented && <span>{st.shortLabel}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
};
