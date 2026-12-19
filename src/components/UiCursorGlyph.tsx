import React from 'react';
import { UiCursorStyleId } from '../engine/pointerSystem';

interface UiCursorGlyphProps {
  styleId: UiCursorStyleId;
  accentColor?: string;
  interactive?: boolean;
  /** Used in settings previews to give every SVG unique gradient IDs */
  idSuffix?: string;
  scale?: number;
  pressed?: boolean;
  centeredPreview?: boolean;
}

export const UiCursorGlyph: React.FC<UiCursorGlyphProps> = ({
  styleId,
  accentColor = '#38BDF8',
  interactive = false,
  idSuffix = 'live',
  scale = 1,
  pressed = false,
  centeredPreview = false,
}) => {
  const effScale = scale * (pressed ? 0.86 : interactive ? 1.05 : 1);
  const t = (tx: number, ty: number) =>
    centeredPreview ? `scale(${effScale.toFixed(3)})` : `translate(${tx}px, ${ty}px) scale(${effScale.toFixed(3)})`;
  const o = (ox: number, oy: number) =>
    centeredPreview ? 'center center' : `${ox}px ${oy}px`;

  if (styleId === 'minimal_dot') {
    const rOuter = interactive ? 10 : 7;
    return (
      <div
        style={{
          transform: t(-14, -14),
          transformOrigin: o(14, 14),
          transition: 'transform 110ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className="w-[28px] h-[28px] relative"
      >
        <svg width="28" height="28" viewBox="-14 -14 28 28" fill="none" className="overflow-visible">
          <circle
            cx="0"
            cy="0"
            r={rOuter}
            fill={interactive ? `${accentColor}22` : 'rgba(226,232,240,0.08)'}
            stroke="#020617"
            strokeWidth="2.8"
            opacity="0.7"
          />
          <circle
            cx="0"
            cy="0"
            r={rOuter}
            stroke={interactive ? accentColor : '#E2E8F0'}
            strokeWidth={interactive ? '1.5' : '1.15'}
            opacity="0.95"
          />
          <circle cx="0" cy="0" r={interactive ? 2.6 : 2.2} fill="#020617" opacity="0.8" />
          <circle cx="0" cy="0" r={interactive ? 2.0 : 1.7} fill={interactive ? accentColor : '#FFFFFF'} />
        </svg>
      </div>
    );
  }

  if (styleId === 'tactical_cross') {
    return (
      <div
        style={{
          transform: t(-14, -14),
          transformOrigin: o(14, 14),
          transition: 'transform 95ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className="w-[28px] h-[28px] relative"
      >
        <svg width="28" height="28" viewBox="-14 -14 28 28" fill="none" className="overflow-visible">
          <path
            d="M -10 0 H -3.5 M 3.5 0 H 10 M 0 -10 V -3.5 M 0 3.5 V 10"
            stroke="#020617"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M -10 0 H -3.5 M 3.5 0 H 10 M 0 -10 V -3.5 M 0 3.5 V 10"
            stroke={interactive ? accentColor : '#F8FAFC'}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <circle
            cx="0"
            cy="0"
            r={interactive ? 2.2 : 1.2}
            fill={interactive ? accentColor : '#FFFFFF'}
            stroke="#020617"
            strokeWidth="0.7"
          />
        </svg>
      </div>
    );
  }

  if (styleId === 'classic_sharp') {
    return (
      <div
        style={{
          transform: t(-3, -3),
          transformOrigin: o(3, 3),
          transition: 'transform 95ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className="w-[26px] h-[28px] relative"
      >
        <svg
          width="26"
          height="28"
          viewBox="-3 -3 26 28"
          fill="none"
          className="overflow-visible"
          style={{
            filter: 'drop-shadow(0 2px 5px rgba(2,6,23,0.85))',
          }}
        >
          <path
            d="M 0 0 L 0 18.5 L 5.1 13.7 L 8.9 21.1 L 11.7 19.7 L 7.9 12.4 L 14.5 12.0 Z"
            fill={interactive ? '#F8FAFC' : '#0B101D'}
            stroke={interactive ? accentColor : '#F8FAFC'}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    );
  }

  if (styleId === 'neon_wireframe') {
    return (
      <div
        style={{
          transform: t(-3, -3),
          transformOrigin: o(3, 3),
          transition: 'transform 105ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className="w-[28px] h-[30px] relative"
      >
        <svg
          width="28"
          height="30"
          viewBox="-3 -3 28 30"
          fill="none"
          className="overflow-visible"
          style={{
            filter: `drop-shadow(0 0 ${interactive ? '7px' : '4px'} ${accentColor}) drop-shadow(0 2px 4px rgba(2,6,23,0.9))`,
          }}
        >
          <path
            d="M 0.5 0.5 L 3.4 18.0 L 8.0 13.4 L 12.3 20.6 L 13.7 19.8 L 9.8 12.9 L 16.0 12.1 Z"
            fill={interactive ? `${accentColor}2E` : 'rgba(2,6,23,0.52)'}
            stroke={accentColor}
            strokeWidth={interactive ? '1.65' : '1.35'}
            strokeLinejoin="round"
          />
          <path d="M 0.5 0.5 L 8.0 13.4" stroke="#FFFFFF" strokeWidth="0.8" strokeOpacity="0.8" />
          <circle cx="0.8" cy="0.8" r="1.4" fill="#FFFFFF" />
        </svg>
      </div>
    );
  }

  if (styleId === 'glass_halo') {
    const gradId = `ts-glass-${idSuffix}`;
    return (
      <div
        style={{
          transform: t(-8, -8),
          transformOrigin: o(8, 8),
          transition: 'transform 120ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className="w-[34px] h-[36px] relative"
      >
        <svg
          width="34"
          height="36"
          viewBox="-8 -8 34 36"
          fill="none"
          className="overflow-visible"
          style={{
            filter: `drop-shadow(0 3px 8px rgba(2,6,23,0.75))`,
          }}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="14" y2="20" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="rgba(255,255,255,0.92)" />
              <stop offset="55%" stopColor="rgba(226,232,240,0.68)" />
              <stop offset="100%" stopColor={`${accentColor}88`} />
            </linearGradient>
          </defs>
          <circle
            cx="0"
            cy="0"
            r={interactive ? 7.2 : 5.4}
            fill={`${accentColor}1E`}
            stroke={accentColor}
            strokeWidth="0.9"
            strokeOpacity={interactive ? '0.85' : '0.45'}
          />
          <path
            d="M 0 0 L 3.3 18.2 L 8.1 13.7 L 12.6 20.6 L 14.1 19.7 L 9.9 13.0 L 16.2 12.1 Z"
            fill={`url(#${gradId})`}
            stroke="rgba(255,255,255,0.95)"
            strokeWidth="1.05"
            strokeLinejoin="round"
          />
          <circle cx="0.6" cy="0.6" r="1.2" fill="#FFFFFF" />
        </svg>
      </div>
    );
  }

  // Default: 'aerospace_prism' — Dual-facet sculptural titanium/porcelain cursor
  const wingL = `ts-prism-l-${idSuffix}`;
  const wingR = `ts-prism-r-${idSuffix}`;
  return (
    <div
      style={{
        transform: t(-3, -3),
        transformOrigin: o(3, 3),
        transition: 'transform 110ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className="w-[28px] h-[30px] relative"
    >
      <svg
        width="28"
        height="30"
        viewBox="-3 -3 28 30"
        fill="none"
        className="overflow-visible"
        style={{
          filter: interactive
            ? `drop-shadow(0 0 6px ${accentColor}99) drop-shadow(0 3px 6px rgba(2,6,23,0.85))`
            : 'drop-shadow(0 3px 7px rgba(2,6,23,0.82)) drop-shadow(0 0 1px rgba(255,255,255,0.22))',
        }}
      >
        <defs>
          <linearGradient id={wingL} x1="0" y1="0" x2="9" y2="18" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="60%" stopColor="#F1F5F9" />
            <stop offset="100%" stopColor="#CBD5E1" />
          </linearGradient>
          <linearGradient id={wingR} x1="2" y1="1" x2="15" y2="15" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E2E8F0" />
            <stop offset="100%" stopColor={interactive ? accentColor : '#94A3B8'} />
          </linearGradient>
        </defs>
        <path
          d="M 0 0 L 2.9 18.8 C 3.05 19.75 4.2 20.1 4.9 19.45 L 8.55 15.95 L 11.45 21.4 C 11.8 22.05 12.6 22.3 13.25 21.95 L 14.3 21.4 C 14.95 21.05 15.2 20.25 14.85 19.6 L 11.95 14.2 L 16.95 13.55 C 17.9 13.42 18.3 12.25 17.6 11.58 L 1.75 -0.35 C 0.9 -0.98 -0.15 -0.3 0 0 Z"
          fill="#020617"
          fillOpacity="0.9"
        />
        <path
          d="M 0.9 1.1 L 3.7 17.7 L 8.2 13.4 L 12.5 20.5 L 13.6 19.9 L 9.9 13.1 L 15.9 12.3 Z"
          fill={`url(#${wingR})`}
          stroke={interactive ? accentColor : '#0F172A'}
          strokeWidth={interactive ? '0.95' : '0.6'}
          strokeLinejoin="round"
        />
        <path
          d="M 0.9 1.1 L 3.7 17.7 L 8.2 13.4 L 0.9 1.1 Z"
          fill={`url(#${wingL})`}
        />
        <path
          d="M 0.9 1.1 L 8.2 13.4"
          stroke="rgba(255,255,255,0.92)"
          strokeWidth="0.65"
          strokeLinecap="round"
        />
        <circle
          cx="1.25"
          cy="1.35"
          r={interactive ? '1.3' : '0.85'}
          fill={interactive ? accentColor : '#FFFFFF'}
        />
      </svg>
    </div>
  );
};
