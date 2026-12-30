import React from 'react';
import { Wand2 } from 'lucide-react';
import type { AdaptiveIconDensity, AdaptiveIconShape } from '../engine/persistence';
import type { ToolIconName } from '../engine/toolRegistry';

export interface AdaptiveSciFiIconProps {
  shape: AdaptiveIconShape;
  icon: React.FC<React.SVGProps<SVGSVGElement>>;
  accentColor?: string;
  secondaryColor?: string;
  code?: string;
  label?: string;
  metric?: string;
  statusText?: string;
  /** Real normalized value 0..1 for progress arc / segmented bar / dial pointer. */
  progress?: number;
  density?: AdaptiveIconDensity;
  active?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const WHEEL_TICKS = Array.from({ length: 24 }, (_, i) => {
  const angle = (i * 15 - 90) * (Math.PI / 180);
  const isCardinal = i % 6 === 0;
  const isMajor = i % 3 === 0;
  const rOuter = 23.2;
  const rInner = isCardinal ? 19.3 : isMajor ? 20.4 : 21.3;
  return {
    i,
    x1: (24 + Math.cos(angle) * rInner).toFixed(2),
    y1: (24 + Math.sin(angle) * rInner).toFixed(2),
    x2: (24 + Math.cos(angle) * rOuter).toFixed(2),
    y2: (24 + Math.sin(angle) * rOuter).toFixed(2),
    isCardinal,
    isMajor,
  };
});

const CIRCLE_TICKS = Array.from({ length: 12 }, (_, i) => {
  const angle = (i * 30 - 90) * (Math.PI / 180);
  const isCardinal = i % 3 === 0;
  const rOuter = 22.8;
  const rInner = isCardinal ? 19.4 : 20.8;
  return {
    i,
    x1: (24 + Math.cos(angle) * rInner).toFixed(2),
    y1: (24 + Math.sin(angle) * rInner).toFixed(2),
    x2: (24 + Math.cos(angle) * rOuter).toFixed(2),
    y2: (24 + Math.sin(angle) * rOuter).toFixed(2),
    isCardinal,
  };
});

function clamp01(v: number | undefined): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 0.65;
  return Math.max(0, Math.min(1, v));
}

/**
 * Multi-shape precision sci-fi instrument icon component supporting:
 * - square: chamfered octagonal housing with corner L-brackets, channel bar & index notch
 * - rect: left recessed icon bay + right stacked telemetry readout plate + segmented bar
 * - circle: degree-graduated caliper ring + sweeping telemetry arc + optical crosshair
 * - wheel: 24-tooth rotary bezel + segmented orbital tracks + dial pointer chevron
 */
export const AdaptiveSciFiIcon: React.FC<AdaptiveSciFiIconProps> = ({
  shape,
  icon: IconComp = Wand2,
  accentColor = '#38BDF8',
  secondaryColor = '#F59E0B',
  code = 'MOD',
  label = '',
  metric,
  statusText,
  progress = 0.68,
  density = 'detailed',
  active = false,
  size = 'md',
  className = '',
}) => {
  const ratio = clamp01(progress);
  const showTicks = density !== 'compact';
  const showDetails = density === 'detailed';

  if (shape === 'rect') {
    const segCount = 6;
    const filledSegs = Math.round(ratio * segCount);
    const heightCls =
      size === 'xs'
        ? 'h-6'
        : size === 'sm'
          ? 'h-7'
          : size === 'lg'
            ? 'h-12'
            : 'h-9';
    return (
      <div
        data-adaptive-shape="rect"
        data-adaptive-density={density}
        style={
          {
            '--adm-accent': accentColor,
            '--adm-secondary': secondaryColor,
            borderColor: active ? accentColor : 'rgba(148, 163, 184, 0.28)',
            backgroundColor: '#070b14',
            clipPath:
              'polygon(0 5px, 5px 0, 100% 0, 100% calc(100% - 5px), calc(100% - 5px) 100%, 0 100%)',
          } as React.CSSProperties
        }
        className={`relative flex items-stretch border overflow-hidden select-none ${heightCls} ${className}`}
      >
        {/* Top split channel accent bar */}
        {showTicks && (
          <div className="pointer-events-none absolute top-0 left-0 right-0 h-[1.5px] flex">
            <span className="flex-[2]" style={{ backgroundColor: accentColor, opacity: active ? 1 : 0.78 }} />
            <span className="w-[2px] bg-[#070b14]" />
            <span className="flex-1" style={{ backgroundColor: secondaryColor, opacity: active ? 0.95 : 0.55 }} />
          </div>
        )}

        {/* Left recessed icon bay */}
        <div
          className="relative flex items-center justify-center shrink-0 aspect-square border-r"
          style={{
            borderColor: 'rgba(148, 163, 184, 0.22)',
            backgroundColor: active ? 'rgba(56, 189, 248, 0.14)' : 'rgba(15, 23, 42, 0.72)',
          }}
        >
          {showTicks && (
            <svg viewBox="0 0 24 24" className="pointer-events-none absolute inset-0 w-full h-full" aria-hidden="true">
              <path
                d="M2.5 7V2.5H7M17 2.5H21.5V7M21.5 17V21.5H17M7 21.5H2.5V17"
                fill="none"
                stroke={accentColor}
                strokeWidth="0.9"
                strokeOpacity={active ? 0.9 : 0.5}
              />
            </svg>
          )}
          <IconComp
            className={size === 'xs' ? 'w-3 h-3' : size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'}
            style={{ color: accentColor }}
            strokeWidth={1.85}
          />
        </div>

        {/* Right multi-info readout bay */}
        <div className="flex-1 min-w-0 flex flex-col justify-center px-1.5 py-0.5 leading-none gap-0.5">
          <div className="flex items-center justify-between gap-1 min-w-0">
            <span
              className="font-obs-mono text-[8.5px] font-semibold tracking-wider truncate"
              style={{ color: accentColor }}
            >
              {code}
            </span>
            {(metric || statusText) && showTicks && (
              <span className="font-obs-mono text-[8px] tabular-nums text-slate-300 shrink-0">
                {metric ?? statusText}
              </span>
            )}
          </div>
          {label && (
            <span className="text-[10px] font-medium text-slate-100 truncate leading-tight">
              {label}
            </span>
          )}
          {showDetails && (
            <div className="flex items-center gap-[1.5px] mt-0.5" aria-hidden="true">
              {Array.from({ length: segCount }, (_, i) => (
                <span
                  key={i}
                  className="h-[2.5px] flex-1"
                  style={{
                    backgroundColor:
                      i < filledSegs
                        ? i >= segCount - 2
                          ? secondaryColor
                          : accentColor
                        : 'rgba(148, 163, 184, 0.16)',
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Right edge micro tick comb */}
        {showDetails && (
          <div className="w-[3px] shrink-0 flex flex-col justify-center gap-[2px] pr-[1.5px]" aria-hidden="true">
            <span className="h-[1px] w-full bg-slate-500/70" />
            <span className="h-[1px] w-full" style={{ backgroundColor: accentColor }} />
            <span className="h-[1px] w-full bg-slate-500/50" />
            <span className="h-[1px] w-full bg-slate-500/70" />
          </div>
        )}
      </div>
    );
  }

  const dimCls =
    size === 'xs'
      ? 'w-7 h-7'
      : size === 'sm'
        ? 'w-9 h-9'
        : size === 'lg'
          ? 'w-14 h-14'
          : 'w-11 h-11';

  if (shape === 'circle') {
    const ringR = 17.5;
    const circ = 2 * Math.PI * ringR;
    const dashOffset = circ * (1 - ratio);
    return (
      <div
        data-adaptive-shape="circle"
        data-adaptive-density={density}
        className={`relative inline-flex items-center justify-center shrink-0 select-none ${dimCls} ${className}`}
      >
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <circle cx="24" cy="24" r="22.8" fill="#070b14" stroke="rgba(148,163,184,0.28)" strokeWidth="0.9" />
          {showTicks &&
            CIRCLE_TICKS.map((t) => (
              <line
                key={t.i}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke={t.isCardinal ? accentColor : 'rgba(148,163,184,0.45)'}
                strokeWidth={t.isCardinal ? '1.3' : '0.75'}
              />
            ))}
          {/* Track & sweeping telemetry arc */}
          <circle
            cx="24"
            cy="24"
            r={ringR}
            fill="none"
            stroke="rgba(148,163,184,0.16)"
            strokeWidth="2.1"
          />
          {showTicks && (
            <circle
              cx="24"
              cy="24"
              r={ringR}
              fill="none"
              stroke={active ? secondaryColor : accentColor}
              strokeWidth="2.1"
              strokeDasharray={circ.toFixed(2)}
              strokeDashoffset={dashOffset.toFixed(2)}
              strokeLinecap="butt"
              transform="rotate(-90 24 24)"
            />
          )}
          {/* Inner optical aperture + crosshair notches */}
          <circle
            cx="24"
            cy="24"
            r="13.2"
            fill={active ? 'rgba(56,189,248,0.16)' : 'rgba(15,23,42,0.88)'}
            stroke={accentColor}
            strokeOpacity={active ? 0.9 : 0.42}
            strokeWidth="0.8"
          />
          {showDetails && (
            <path
              d="M24 9.5V12.5M24 35.5V38.5M9.5 24H12.5M35.5 24H38.5"
              stroke={secondaryColor}
              strokeWidth="0.9"
              strokeOpacity="0.8"
            />
          )}
        </svg>
        <IconComp
          className={size === 'xs' ? 'w-3 h-3' : size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'}
          style={{ position: 'absolute', color: accentColor }}
          strokeWidth={1.9}
        />
        {showDetails && (size === 'md' || size === 'lg') && (
          <span
            className="pointer-events-none absolute -bottom-1 px-1 bg-[#070b14] border font-obs-mono text-[7px] leading-tight tabular-nums"
            style={{ borderColor: accentColor, color: '#e2e8f0' }}
          >
            {metric ?? code}
          </span>
        )}
      </div>
    );
  }

  if (shape === 'wheel') {
    const pointerDeg = Math.round(ratio * 270 - 135);
    return (
      <div
        data-adaptive-shape="wheel"
        data-adaptive-density={density}
        className={`relative inline-flex items-center justify-center shrink-0 select-none ${dimCls} ${className}`}
      >
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <circle cx="24" cy="24" r="23.2" fill="#060911" stroke="rgba(148,163,184,0.3)" strokeWidth="0.8" />
          {/* 24-tooth rotary dial bezel */}
          {showTicks &&
            WHEEL_TICKS.map((t) => (
              <line
                key={t.i}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke={t.isCardinal ? secondaryColor : t.isMajor ? accentColor : 'rgba(148,163,184,0.38)'}
                strokeWidth={t.isCardinal ? '1.35' : t.isMajor ? '1.0' : '0.65'}
              />
            ))}
          {/* 3-sector orbital track */}
          <circle
            cx="24"
            cy="24"
            r="17.2"
            fill="none"
            stroke={accentColor}
            strokeOpacity={active ? 0.92 : 0.55}
            strokeWidth="2.1"
            strokeDasharray="28 8 24 8 32 8"
            transform="rotate(-110 24 24)"
          />
          {showDetails && (
            <>
              <circle
                cx="24"
                cy="24"
                r="14.2"
                fill="none"
                stroke={secondaryColor}
                strokeOpacity="0.6"
                strokeWidth="0.85"
                strokeDasharray="10 6"
              />
              {/* 4 diagonal spoke hairlines */}
              <path
                d="M12.5 12.5L16.2 16.2M35.5 12.5L31.8 16.2M35.5 35.5L31.8 31.8M12.5 35.5L16.2 31.8"
                stroke="rgba(148,163,184,0.42)"
                strokeWidth="0.8"
              />
            </>
          )}
          {/* Inner chamfered rotary hub */}
          <circle
            cx="24"
            cy="24"
            r="11.6"
            fill={active ? 'rgba(56,189,248,0.18)' : 'rgba(15,23,42,0.92)'}
            stroke={accentColor}
            strokeWidth="1.0"
          />
          {/* Rotated dial pointer chevron */}
          <g transform={`rotate(${pointerDeg} 24 24)`}>
            <polygon points="24,1.2 21.6,5.2 26.4,5.2" fill={secondaryColor} />
          </g>
        </svg>
        <IconComp
          className={size === 'xs' ? 'w-3 h-3' : size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'}
          style={{ position: 'absolute', color: '#f8fafc' }}
          strokeWidth={1.85}
        />
        {showDetails && (size === 'md' || size === 'lg') && (
          <span
            className="pointer-events-none absolute -top-1 px-1 bg-[#060911] border font-obs-mono text-[7px] leading-tight"
            style={{ borderColor: secondaryColor, color: secondaryColor }}
          >
            {code}
          </span>
        )}
      </div>
    );
  }

  // Default: square chamfered module
  return (
    <div
      data-adaptive-shape="square"
      data-adaptive-density={density}
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${dimCls} ${className}`}
    >
      <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
        <polygon
          points="9,2 39,2 46,9 46,39 39,46 9,46 2,39 2,9"
          fill="#070b14"
          stroke={active ? accentColor : 'rgba(148,163,184,0.34)'}
          strokeWidth="1.15"
        />
        {/* Inner beveled recessed bay */}
        <polygon
          points="11,5.5 37,5.5 42.5,11 42.5,37 37,42.5 11,42.5 5.5,37 5.5,11"
          fill={active ? 'rgba(56,189,248,0.14)' : 'rgba(15,23,42,0.82)'}
          stroke="rgba(148,163,184,0.16)"
          strokeWidth="0.7"
        />
        {/* Dual-channel top accent bar */}
        {showTicks && (
          <>
            <line x1="12" y1="3.6" x2="29" y2="3.6" stroke={accentColor} strokeWidth="2.1" />
            <line x1="30.5" y1="3.6" x2="37" y2="3.6" stroke={secondaryColor} strokeWidth="2.1" />
            {/* 4 corner L-bracket registration ticks */}
            <path
              d="M3 14V9L9 3H14M34 3H39L45 9V14M45 34V39L39 45H34M14 45H9L3 39V34"
              fill="none"
              stroke={accentColor}
              strokeWidth="1.35"
              strokeOpacity={active ? 1 : 0.72}
            />
          </>
        )}
        {showDetails && (
          <>
            {/* Inner cardinal crosshair ticks */}
            <path
              d="M24 8.2V11.2M24 36.8V39.8M8.2 24H11.2M36.8 24H39.8"
              stroke="rgba(226,232,240,0.42)"
              strokeWidth="0.9"
            />
            {/* Bottom progress indicator bar */}
            <rect x="11" y="40.2" width="26" height="2" fill="rgba(148,163,184,0.18)" />
            <rect
              x="11"
              y="40.2"
              width={(26 * ratio).toFixed(1)}
              height="2"
              fill={active ? secondaryColor : accentColor}
            />
          </>
        )}
      </svg>
      <IconComp
        className={size === 'xs' ? 'w-3 h-3' : size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'}
        style={{ position: 'absolute', color: accentColor }}
        strokeWidth={1.85}
      />
      {showDetails && (size === 'md' || size === 'lg') && (
        <span
          className="pointer-events-none absolute top-[5px] left-[6px] font-obs-mono text-[6.5px] leading-none"
          style={{ color: 'rgba(226,232,240,0.72)' }}
        >
          {code}
        </span>
      )}
    </div>
  );
};

export interface AdaptivePresetSample {
  readonly id: string;
  readonly iconName: ToolIconName;
  readonly code: string;
  readonly label: string;
  readonly metric: string;
  readonly progress: number;
  readonly accentColor: string;
  readonly secondaryColor: string;
}

export const ADAPTIVE_PREVIEW_SAMPLES: ReadonlyArray<AdaptivePresetSample> = [
  {
    id: 'laser',
    iconName: 'zap',
    code: 'LAS',
    label: '电弧激光',
    metric: '92%',
    progress: 0.92,
    accentColor: '#38BDF8',
    secondaryColor: '#F59E0B',
  },
  {
    id: 'volcano',
    iconName: 'flame',
    code: 'THR',
    label: '熔岩火山',
    metric: '1.4k',
    progress: 0.78,
    accentColor: '#F43F5E',
    secondaryColor: '#F59E0B',
  },
  {
    id: 'orbit',
    iconName: 'orbit',
    code: 'ORB',
    label: '星轨校准',
    metric: '64°',
    progress: 0.64,
    accentColor: '#A855F7',
    secondaryColor: '#38BDF8',
  },
  {
    id: 'bio',
    iconName: 'trees',
    code: 'BIO',
    label: '生态演化',
    metric: 'LV.3',
    progress: 0.85,
    accentColor: '#10B981',
    secondaryColor: '#38BDF8',
  },
];
