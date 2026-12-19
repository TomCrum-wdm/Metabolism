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

/**
 * Shared 3-way segmented button display switcher + icon style selector used consistently
 * in both Workstation (工作台) and Fusion Studio / StudioPro (融合工坊):
 * - 仅显示图标 (icon_only) | 仅显示文字 (text_only) | 都显示 (both)
 * - 线框 (outline) | 方实 (square_solid)
 */
export const ButtonDisplayModeControl: React.FC<ButtonDisplayModeControlProps> = ({
  mode,
  onChangeMode,
  iconStyle,
  onChangeIconStyle,
  testIdPrefix = 'button-display',
  compact = false,
  cosmosTheme = false,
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

  return (
    <div
      role="group"
      aria-label="按钮显示与图标样式切换"
      data-testid={`${testIdPrefix}-group`}
      className={`inline-flex items-center gap-0 rounded-xs border p-0 shrink-0 ${
        cosmosTheme
          ? 'border-[#1E293B] bg-[#0B0E17]'
          : 'border-slate-800 bg-[#060911]'
      } ${className}`}
    >
      {UI_BUTTON_DISPLAY_MODES.map((m) => {
        const active = mode === m.id;
        return (
          <button
            key={m.id}
            type="button"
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
              compact ? 'h-5 px-1 text-[10px]' : 'h-6 px-1.5 text-[10.5px]'
            } rounded-xs border flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors shrink-0 ${
              active
                ? cosmosTheme
                  ? 'border-[#06B6D4] bg-cyan-950/80 text-cyan-100 font-semibold'
                  : 'border-cyan-400/80 bg-cyan-950/80 text-cyan-100 font-semibold'
                : 'border-transparent text-slate-400 hover:text-white hover:bg-slate-800/70'
            }`}
          >
            {showIconInSegmented && (
              <span className={active ? 'text-cyan-300 shrink-0' : 'text-slate-400 shrink-0'}>
                {MODE_ICON[m.id]}
              </span>
            )}
            {showTextInSegmented && <span>{m.shortLabel}</span>}
          </button>
        );
      })}

      <span className="w-px h-4 bg-slate-800 shrink-0" aria-hidden="true" />

      {UI_ICON_STYLES.map((st) => {
        const active = activeIconStyle === st.id;
        return (
          <button
            key={st.id}
            type="button"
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
              compact ? 'h-5 px-1 text-[10px]' : 'h-6 px-1.5 text-[10.5px]'
            } rounded-xs border flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors shrink-0 ${
              active
                ? cosmosTheme
                  ? 'border-[#A855F7] bg-purple-950/75 text-purple-100 font-semibold'
                  : 'border-purple-400/80 bg-purple-950/75 text-purple-100 font-semibold'
                : 'border-transparent text-slate-400 hover:text-white hover:bg-slate-800/70'
            }`}
          >
            {showIconInSegmented && (
              <span className={active ? 'text-purple-300 shrink-0' : 'text-slate-400 shrink-0'}>
                {st.id === 'square_solid' ? (
                  <SquareSolidGlyph className="w-3 h-3 shrink-0" />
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
  );
};
