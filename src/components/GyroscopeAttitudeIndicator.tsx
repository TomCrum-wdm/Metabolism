import React, { useId, useMemo, useRef } from 'react';
import {
  Crosshair,
  Globe2,
  GripHorizontal,
  Lock,
  Maximize2,
  Minimize2,
  RefreshCw,
  RotateCcw,
  Unlock,
  X,
} from 'lucide-react';
import {
  CardinalAxisId,
  clampGyroHudOffset,
  computeCameraBasisAxes,
  DEFAULT_GYROSCOPE_STYLE,
  getNextGyroscopeStyle,
  GYROSCOPE_STYLE_OPTIONS,
  GyroPitchState,
  GyroscopeStyleId,
  resolveGyroscopeStyle,
} from '../engine/cameraMath';

export interface GyroscopeAttitudeIndicatorProps {
  pitchDeg: number;
  rollDeg: number;
  headingDeg: number;
  isInverted: boolean;
  pitchState: GyroPitchState;
  pitchLabel: string;
  orbitCameraUnlocked: boolean;
  smartCameraEnabled: boolean;
  pointerLocked: boolean;
  styleId?: GyroscopeStyleId;
  camForward?: readonly [number, number, number];
  camUp?: readonly [number, number, number];
  compact?: boolean;
  iconOnlyMode?: boolean;
  minimalMode?: boolean;
  onLevelHorizon: () => void;
  onToggleOrbitUnlock: () => void;
  onToggleSmartCamera: () => void;
  onTogglePointerLock?: () => void;
  onChangeStyle?: (next: GyroscopeStyleId) => void;
  onSnapAxis?: (axis: CardinalAxisId) => void;
  onToggleMinimal?: () => void;
  onClose?: () => void;
  onPositionChange?: (next: { x: number; y: number } | null) => void;
}

const COMPASS_LABELS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;

const CARDINAL_SNAP_LIST: ReadonlyArray<{
  id: CardinalAxisId;
  label: string;
  title: string;
  colorClass: string;
}> = [
  { id: '+x', label: '+X', title: '正交对齐右视图 (+X)', colorClass: 'text-rose-300 border-rose-500/40 hover:border-rose-400' },
  { id: '-x', label: '-X', title: '正交对齐左视图 (-X)', colorClass: 'text-rose-400/85 border-rose-500/25 hover:border-rose-400' },
  { id: '+y', label: '+Y', title: '正交对齐顶视图 (+Y)', colorClass: 'text-emerald-300 border-emerald-500/40 hover:border-emerald-400' },
  { id: '-y', label: '-Y', title: '正交对齐底视图 (-Y)', colorClass: 'text-emerald-400/85 border-emerald-500/25 hover:border-emerald-400' },
  { id: '+z', label: '+Z', title: '正交对齐前视图 (+Z)', colorClass: 'text-sky-300 border-sky-500/40 hover:border-sky-400' },
  { id: '-z', label: '-Z', title: '正交对齐后视图 (-Z)', colorClass: 'text-sky-400/85 border-sky-500/25 hover:border-sky-400' },
];

function headingToCardinal(deg: number): string {
  const norm = ((deg % 360) + 360) % 360;
  return COMPASS_LABELS[Math.round(norm / 45) % 8];
}

export const GyroscopeAttitudeIndicator: React.FC<GyroscopeAttitudeIndicatorProps> = ({
  pitchDeg,
  rollDeg,
  headingDeg,
  isInverted,
  pitchState,
  pitchLabel,
  orbitCameraUnlocked,
  smartCameraEnabled,
  pointerLocked,
  styleId = DEFAULT_GYROSCOPE_STYLE,
  camForward = [0, 0, -1],
  camUp = [0, 1, 0],
  compact = false,
  iconOnlyMode = false,
  minimalMode = false,
  onLevelHorizon,
  onToggleOrbitUnlock,
  onToggleSmartCamera,
  onTogglePointerLock,
  onChangeStyle,
  onSnapAxis,
  onToggleMinimal,
  onClose,
  onPositionChange,
}) => {
  const clipId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const activeStyle = resolveGyroscopeStyle(styleId);

  const handleDragStart = (e: React.PointerEvent<HTMLElement>) => {
    if (!onPositionChange) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    e.stopPropagation();
    const el = rootRef.current;
    const parent = (el?.offsetParent as HTMLElement | null) ?? el?.parentElement;
    if (!el || !parent) return;
    const parentRect = parent.getBoundingClientRect();
    const hudRect = el.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const initLeft = hudRect.left - parentRect.left;
    const initTop = hudRect.top - parentRect.top;

    const onMove = (mv: PointerEvent) => {
      const clamped = clampGyroHudOffset(
        {
          x: initLeft + (mv.clientX - startX),
          y: initTop + (mv.clientY - startY),
        },
        parentRect.width,
        parentRect.height,
        hudRect.width,
        hudRect.height,
      );
      if (clamped) {
        onPositionChange(clamped);
      }
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };
  const activeStyleMeta =
    GYROSCOPE_STYLE_OPTIONS.find((o) => o.id === activeStyle) ?? GYROSCOPE_STYLE_OPTIONS[0];

  const basis = useMemo(
    () => computeCameraBasisAxes(camForward, camUp),
    [camForward, camUp],
  );

  // Depth-sorted world axes for interactive 3D XYZ gizmos
  const sortedAxes = useMemo(
    () => [...basis.axes].sort((a, b) => a.depth - b.depth),
    [basis.axes],
  );

  // Positive +X/+Y/+Z axes for triad stems
  const posAxes = useMemo(
    () => sortedAxes.filter((ax) => ax.id.startsWith('+')),
    [sortedAxes],
  );

  // Real aircraft ADI convention: looking up (+pitch) moves horizon down (+shift), revealing sky
  const horizonShiftPx = Math.max(-34, Math.min(34, pitchDeg * 0.44));
  const cardinal = headingToCardinal(headingDeg);
  const headingNorm = ((headingDeg % 360) + 360) % 360;
  const headingTxt = `${Math.round(headingNorm).toString().padStart(3, '0')}° ${cardinal}`;

  const stateColor = isInverted
    ? 'text-violet-300'
    : pitchState === 'zenith' || pitchState === 'pitch_up'
      ? 'text-sky-300'
      : pitchState === 'nadir' || pitchState === 'pitch_down'
        ? 'text-amber-300'
        : 'text-emerald-300';

  const arrowChar = pitchDeg > 3 ? '▲' : pitchDeg < -3 ? '▼' : '●';

  const renderDialSvg = () => {
    const titleText = `${activeStyleMeta.label} · 俯仰 ${pitchDeg >= 0 ? '+' : ''}${pitchDeg.toFixed(1)}° · 翻滚 ${rollDeg.toFixed(1)}° · 航向 ${headingTxt}`;

    if (activeStyle === 'triaxis_cube') {
      const rSpan = 30;
      return (
        <svg
          viewBox="-50 -50 100 100"
          className="w-full h-full overflow-visible"
          aria-label="CAD 三轴 XYZ 坐标球"
        >
          <title>{titleText}</title>
          <circle
            cx="0"
            cy="0"
            r="44.5"
            fill="#060b16"
            stroke={isInverted ? '#a78bfa' : '#334155'}
            strokeWidth="1.4"
          />
          <circle
            cx="0"
            cy="0"
            r="34"
            fill="none"
            stroke="#1e293b"
            strokeWidth="0.9"
            strokeDasharray="3 2.5"
          />
          {/* Negative dashed axis stems */}
          {sortedAxes
            .filter((ax) => ax.id.startsWith('-'))
            .map((ax) => {
              const x = ax.sx * rSpan;
              const y = -ax.sy * rSpan;
              return (
                <g key={ax.id}>
                  <line
                    x1="0"
                    y1="0"
                    x2={x}
                    y2={y}
                    stroke={ax.color}
                    strokeWidth="1.2"
                    strokeDasharray="2.5 2"
                    strokeOpacity={0.65}
                  />
                  <g
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSnapAxis?.(ax.id);
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={x}
                      cy={y}
                      r={6.4}
                      fill="#0b1222"
                      stroke={ax.color}
                      strokeWidth="1.1"
                    />
                    <text
                      x={x}
                      y={y + 2.2}
                      textAnchor="middle"
                      fill="#e2e8f0"
                      fontSize="5.4"
                      fontFamily="monospace"
                      fontWeight="600"
                    >
                      {ax.label}
                    </text>
                  </g>
                </g>
              );
            })}

          {/* Origin core */}
          <circle cx="0" cy="0" r="3" fill="#94a3b8" />

          {/* Positive foreground axis stems + clickable nodes */}
          {posAxes.map((ax) => {
            const x = ax.sx * rSpan;
            const y = -ax.sy * rSpan;
            const nodeR = ax.depth >= 0 ? 8.2 : 6.8;
            return (
              <g
                key={ax.id}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onSnapAxis?.(ax.id);
                }}
                className="cursor-pointer"
              >
                <line
                  x1="0"
                  y1="0"
                  x2={x}
                  y2={y}
                  stroke={ax.color}
                  strokeWidth={ax.depth >= 0 ? '2.4' : '1.6'}
                  strokeLinecap="round"
                />
                <circle
                  cx={x}
                  cy={y}
                  r={nodeR}
                  fill={ax.color}
                  fillOpacity={ax.depth >= 0 ? 0.94 : 0.65}
                  stroke="#050811"
                  strokeWidth="1.1"
                />
                <text
                  x={x}
                  y={y + 2.6}
                  textAnchor="middle"
                  fill="#050811"
                  fontSize="7"
                  fontFamily="monospace"
                  fontWeight="700"
                >
                  {ax.label}
                </text>
              </g>
            );
          })}
        </svg>
      );
    }

    if (activeStyle === 'gimbal_rings') {
      const pitchTilt = Math.max(0.16, Math.abs(Math.cos((pitchDeg * Math.PI) / 180)));
      const yawTilt = Math.max(0.16, Math.abs(Math.sin((headingNorm * Math.PI) / 180)));
      return (
        <svg
          viewBox="-50 -50 100 100"
          className="w-full h-full overflow-visible"
          aria-label="机械三轴万向节陀螺仪"
        >
          <title>{titleText}</title>
          <circle
            cx="0"
            cy="0"
            r="45"
            fill="#060a14"
            stroke={isInverted ? '#a78bfa' : '#475569'}
            strokeWidth="1.4"
          />
          {/* Outer Z-Roll Ring */}
          <g transform={`rotate(${(-rollDeg).toFixed(1)})`}>
            <circle cx="0" cy="0" r="39" fill="none" stroke="#60a5fa" strokeWidth="2.1" strokeOpacity="0.9" />
            <circle cx="0" cy="-39" r="2.2" fill="#93c5fd" />
            <circle cx="0" cy="39" r="2.2" fill="#93c5fd" />
            {/* Middle X-Pitch Gimbal */}
            <ellipse
              cx="0"
              cy="0"
              rx="32"
              ry={(32 * pitchTilt).toFixed(2)}
              fill="none"
              stroke="#f87171"
              strokeWidth="2"
              strokeOpacity="0.92"
            />
            <line x1="-35" y1="0" x2="-28" y2="0" stroke="#fca5a5" strokeWidth="1.6" />
            <line x1="28" y1="0" x2="35" y2="0" stroke="#fca5a5" strokeWidth="1.6" />
          </g>
          {/* Inner Y-Yaw Meridian Gimbal */}
          <g transform={`rotate(${(headingNorm * 0.5).toFixed(1)})`}>
            <ellipse
              cx="0"
              cy="0"
              rx={(25 * yawTilt).toFixed(2)}
              ry="25"
              fill="none"
              stroke="#4ade80"
              strokeWidth="1.9"
              strokeOpacity="0.92"
            />
          </g>
          {/* Inner Spinning Rotor Core & Live XYZ Triad */}
          {posAxes.map((ax) => (
            <line
              key={ax.id}
              x1="0"
              y1="0"
              x2={(ax.sx * 16).toFixed(2)}
              y2={(-ax.sy * 16).toFixed(2)}
              stroke={ax.color}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          ))}
          <circle cx="0" cy="0" r="3.4" fill="#fbbf24" stroke="#050811" strokeWidth="1" />
        </svg>
      );
    }

    if (activeStyle === 'navball_3d') {
      // Project equator and prime meridian planes via camera basis
      const ringSegments = 24;
      const buildProjectedGreatCircle = (
        basisA: readonly [number, number, number],
        basisB: readonly [number, number, number],
      ): string => {
        const pts: string[] = [];
        for (let i = 0; i <= ringSegments; i++) {
          const theta = (i / ringSegments) * Math.PI * 2;
          const vx = Math.cos(theta) * basisA[0] + Math.sin(theta) * basisB[0];
          const vy = Math.cos(theta) * basisA[1] + Math.sin(theta) * basisB[1];
          const vz = Math.cos(theta) * basisA[2] + Math.sin(theta) * basisB[2];
          const sx = (vx * basis.camRight[0] + vy * basis.camRight[1] + vz * basis.camRight[2]) * 41;
          const sy = -(vx * basis.camUp[0] + vy * basis.camUp[1] + vz * basis.camUp[2]) * 41;
          pts.push(`${i === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`);
        }
        return pts.join(' ');
      };
      const eqPath = buildProjectedGreatCircle([1, 0, 0], [0, 0, 1]);
      const merXPath = buildProjectedGreatCircle([1, 0, 0], [0, 1, 0]);
      const merZPath = buildProjectedGreatCircle([0, 0, 1], [0, 1, 0]);

      return (
        <svg
          viewBox="-50 -50 100 100"
          className="w-full h-full overflow-visible"
          aria-label="航天3D经纬导航球"
        >
          <title>{titleText}</title>
          <defs>
            <clipPath id={`${clipId}-nav`}>
              <circle cx="0" cy="0" r="42" />
            </clipPath>
            <radialGradient id={`${clipId}-navbg`} cx="35%" cy="30%" r="75%">
              <stop offset="0%" stopColor="#134e4a" />
              <stop offset="65%" stopColor="#082f49" />
              <stop offset="100%" stopColor="#040b18" />
            </radialGradient>
          </defs>
          <circle
            cx="0"
            cy="0"
            r="44.5"
            fill="#040812"
            stroke={isInverted ? '#a78bfa' : '#2dd4bf'}
            strokeWidth="1.4"
          />
          <g clipPath={`url(#${clipId}-nav)`}>
            <circle cx="0" cy="0" r="42" fill={`url(#${clipId}-navbg)`} />
            <path d={eqPath} fill="none" stroke="#2dd4bf" strokeWidth="1.4" strokeOpacity="0.85" />
            <path d={merXPath} fill="none" stroke="#f87171" strokeWidth="1" strokeOpacity="0.65" strokeDasharray="2 2" />
            <path d={merZPath} fill="none" stroke="#60a5fa" strokeWidth="1" strokeOpacity="0.65" strokeDasharray="2 2" />
            {sortedAxes.map((ax) => {
              const x = ax.sx * 32;
              const y = -ax.sy * 32;
              if (ax.depth < -0.15) return null;
              return (
                <g key={ax.id}>
                  <circle
                    cx={x}
                    cy={y}
                    r={ax.id.startsWith('+') ? 5.6 : 4.2}
                    fill={ax.color}
                    fillOpacity={0.92}
                    stroke="#040812"
                    strokeWidth="0.9"
                  />
                  <text
                    x={x}
                    y={y + 2}
                    textAnchor="middle"
                    fill="#040812"
                    fontSize={ax.id.startsWith('+') ? '5.6' : '4.4'}
                    fontFamily="monospace"
                    fontWeight="700"
                  >
                    {ax.label}
                  </text>
                </g>
              );
            })}
          </g>
          {/* Fixed HUD Wings */}
          <path d="M -14 0 L -5 0 L 0 4 L 5 0 L 14 0" fill="none" stroke="#f8fafc" strokeWidth="1.6" />
        </svg>
      );
    }

    if (activeStyle === 'hud_reticle') {
      return (
        <svg
          viewBox="-50 -50 100 100"
          className="w-full h-full overflow-visible"
          aria-label="HUD 平视准星梯姿态仪"
        >
          <title>{titleText}</title>
          <defs>
            <clipPath id={`${clipId}-hud`}>
              <rect x="-43" y="-43" width="86" height="86" rx="6" />
            </clipPath>
          </defs>
          <rect
            x="-44"
            y="-44"
            width="88"
            height="88"
            rx="6"
            fill="#040b0e"
            stroke={isInverted ? '#a78bfa' : '#34d399'}
            strokeWidth="1.3"
            strokeOpacity="0.85"
          />
          <g clipPath={`url(#${clipId}-hud)`}>
            {/* Top heading bar */}
            <line x1="-38" y1="-34" x2="38" y2="-34" stroke="#10b981" strokeWidth="0.9" strokeOpacity="0.7" />
            <polygon points="0,-34 -3,-38 3,-38" fill="#34d399" />
            <text x="0" y="-26" textAnchor="middle" fill="#6ee7b7" fontSize="6.5" fontFamily="monospace">
              {Math.round(headingNorm).toString().padStart(3, '0')}°
            </text>

            {/* Rotating & translating pitch ladder */}
            <g transform={`rotate(${(-rollDeg).toFixed(2)}) translate(0, ${(horizonShiftPx * 0.85).toFixed(2)})`}>
              <line x1="-34" y1="0" x2="-9" y2="0" stroke="#34d399" strokeWidth="1.5" />
              <line x1="9" y1="0" x2="34" y2="0" stroke="#34d399" strokeWidth="1.5" />
              <path d="M -22 -14 L -9 -14 L -9 -11" fill="none" stroke="#6ee7b7" strokeWidth="1" />
              <path d="M 22 -14 L 9 -14 L 9 -11" fill="none" stroke="#6ee7b7" strokeWidth="1" />
              <path d="M -22 14 L -9 14 L -9 11" fill="none" stroke="#fbbf24" strokeWidth="1" strokeDasharray="3 2" />
              <path d="M 22 14 L 9 14 L 9 11" fill="none" stroke="#fbbf24" strokeWidth="1" strokeDasharray="3 2" />
            </g>
          </g>
          {/* Fixed aircraft boresight & outer roll arc */}
          <circle cx="0" cy="0" r="2.2" fill="none" stroke="#f8fafc" strokeWidth="1.4" />
          <path d="M -18 32 A 36 36 0 0 0 18 32" fill="none" stroke="#10b981" strokeWidth="0.9" strokeOpacity="0.6" />
        </svg>
      );
    }

    if (activeStyle === 'vector_axes') {
      const rSpan = 34;
      return (
        <svg
          viewBox="-50 -50 100 100"
          className="w-full h-full overflow-visible"
          aria-label="正交 XYZ 矢量读数仪"
        >
          <title>{titleText}</title>
          <rect
            x="-45"
            y="-45"
            width="90"
            height="90"
            rx="4"
            fill="#060813"
            stroke={isInverted ? '#a78bfa' : '#475569'}
            strokeWidth="1.3"
          />
          <line x1="-45" y1="0" x2="45" y2="0" stroke="#1e293b" strokeWidth="0.7" />
          <line x1="0" y1="-45" x2="0" y2="45" stroke="#1e293b" strokeWidth="0.7" />
          {sortedAxes.map((ax) => {
            const x = ax.sx * rSpan;
            const y = -ax.sy * rSpan;
            const isPos = ax.id.startsWith('+');
            return (
              <g key={ax.id}>
                <line
                  x1="0"
                  y1="0"
                  x2={x}
                  y2={y}
                  stroke={ax.color}
                  strokeWidth={isPos ? '2.2' : '1.0'}
                  strokeDasharray={isPos ? undefined : '2.5 2'}
                  strokeOpacity={isPos ? 0.96 : 0.45}
                />
                {isPos && (
                  <g
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSnapAxis?.(ax.id);
                    }}
                    className="cursor-pointer"
                  >
                    <circle cx={x} cy={y} r="7" fill={ax.color} stroke="#050811" strokeWidth="1" />
                    <text
                      x={x}
                      y={y + 2.4}
                      textAnchor="middle"
                      fill="#050811"
                      fontSize="6.6"
                      fontFamily="monospace"
                      fontWeight="700"
                    >
                      {ax.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
          <circle cx="0" cy="0" r="2.6" fill="#e2e8f0" />
        </svg>
      );
    }

    // Default: 'horizon' (Artificial Horizon Sphere)
    return (
      <svg
        viewBox="-50 -50 100 100"
        className="w-full h-full overflow-visible"
        aria-label="三维陀螺仪人工地平线仪"
      >
        <title>{titleText}</title>
        <defs>
          <clipPath id={clipId}>
            <circle cx="0" cy="0" r="44" />
          </clipPath>
          <linearGradient id={`${clipId}-sky`} x1="0" y1="-80" x2="0" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#082449" />
            <stop offset="100%" stopColor="#0c4a6e" />
          </linearGradient>
          <linearGradient id={`${clipId}-ground`} x1="0" y1="0" x2="0" y2="80" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4c2c17" />
            <stop offset="100%" stopColor="#141821" />
          </linearGradient>
        </defs>

        <circle
          cx="0"
          cy="0"
          r="45.5"
          fill="#050811"
          stroke={isInverted ? '#a78bfa' : '#334155'}
          strokeWidth="1.5"
        />

        <g clipPath={`url(#${clipId})`}>
          <g transform={`rotate(${(-rollDeg).toFixed(2)}) translate(0, ${horizonShiftPx.toFixed(2)})`}>
            <rect x="-90" y="-120" width="180" height="120" fill={`url(#${clipId}-sky)`} />
            <rect x="-90" y="0" width="180" height="120" fill={`url(#${clipId}-ground)`} />
            <line x1="-80" y1="0" x2="80" y2="0" stroke="#38bdf8" strokeWidth="1.6" />
            <line x1="-18" y1="-13.2" x2="-5" y2="-13.2" stroke="#bae6fd" strokeWidth="1.1" />
            <line x1="5" y1="-13.2" x2="18" y2="-13.2" stroke="#bae6fd" strokeWidth="1.1" />
            <line x1="-12" y1="-26.4" x2="-4" y2="-26.4" stroke="#7dd3fc" strokeWidth="1" />
            <line x1="4" y1="-26.4" x2="12" y2="-26.4" stroke="#7dd3fc" strokeWidth="1" />
            <line x1="-18" y1="13.2" x2="-5" y2="13.2" stroke="#fcd34d" strokeWidth="1.1" strokeDasharray="3 2" />
            <line x1="5" y1="13.2" x2="18" y2="13.2" stroke="#fcd34d" strokeWidth="1.1" strokeDasharray="3 2" />
            <line x1="-12" y1="26.4" x2="-4" y2="26.4" stroke="#fbbf24" strokeWidth="1" strokeDasharray="3 2" />
            <line x1="4" y1="26.4" x2="12" y2="26.4" stroke="#fbbf24" strokeWidth="1" strokeDasharray="3 2" />
            <text x="0" y="-34" textAnchor="middle" fill="#93c5fd" fontSize="6.5" fontFamily="monospace">
              +Z
            </text>
            <text x="0" y="38" textAnchor="middle" fill="#fdba74" fontSize="6.5" fontFamily="monospace">
              -Z
            </text>
          </g>
        </g>

        <path
          d="M -22 0 L -8 0 L -4 4 L 0 0 L 4 4 L 8 0 L 22 0"
          fill="none"
          stroke="#f8fafc"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="0" cy="0" r="1.8" fill="#38bdf8" />
        <line x1="0" y1="-44" x2="0" y2="-39" stroke="#e2e8f0" strokeWidth="1.5" />
        <line x1="-22" y1="-38.1" x2="-19.5" y2="-33.8" stroke="#64748b" strokeWidth="1" />
        <line x1="22" y1="-38.1" x2="19.5" y2="-33.8" stroke="#64748b" strokeWidth="1" />
      </svg>
    );
  };

  if (minimalMode) {
    return (
      <div
        ref={rootRef}
        data-testid="gyroscope-attitude-hud"
        data-gyro-style={activeStyle}
        data-gyro-minimal="true"
        data-ui-viewport-shield="true"
        onPointerDown={handleDragStart}
        className={`pointer-events-auto select-none rounded-sm border bg-[#060a14]/78 backdrop-blur-xs shadow-lg text-slate-100 px-1.5 pt-1 pb-1.5 cursor-grab active:cursor-grabbing ${
          isInverted ? 'border-violet-400/75' : 'border-slate-700/75'
        }`}
        style={{ touchAction: 'none' }}
      >
        {/* Ultra-compact top bar: Drag grip + degree + expand + close */}
        <div className="flex items-center justify-between gap-1 pb-1 text-[9px] font-mono-tabular leading-none">
          <div
            data-testid="gyro-drag-handle"
            onDoubleClick={(e) => {
              e.stopPropagation();
              onPositionChange?.(null);
            }}
            title="拖拽移动俯仰指示器位置 · 双击重置默认角落"
            className="flex items-center gap-0.5 text-slate-400 hover:text-slate-200 cursor-grab active:cursor-grabbing"
          >
            <GripHorizontal className="w-2.5 h-2.5 shrink-0" />
            <span data-testid="gyro-pitch-deg" className={`font-semibold tabular-nums ${stateColor}`}>
              {pitchDeg >= 0 ? '+' : ''}
              {pitchDeg.toFixed(0)}°
            </span>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            {onChangeStyle && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="gyro-cycle-style-btn"
                title={`切换陀螺仪样式 (当前: ${activeStyleMeta.label})`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                  onChangeStyle(getNextGyroscopeStyle(activeStyle));
                }}
                className="w-4 h-4 rounded-xs hover:bg-slate-800 text-cyan-300 flex items-center justify-center cursor-pointer"
              >
                <RefreshCw className="w-2.5 h-2.5" />
              </button>
            )}
            {onToggleMinimal && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="gyro-toggle-minimal-btn"
                title="展开完整俯仰/姿态控制面板"
                aria-label="展开完整陀螺仪"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                  onToggleMinimal();
                }}
                className="w-4 h-4 rounded-xs hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <Maximize2 className="w-2.5 h-2.5" />
              </button>
            )}
            {onClose && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="gyro-close-btn"
                title="关闭俯仰指示器 [F7]"
                aria-label="关闭俯仰指示器"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                  onClose();
                }}
                className="w-4 h-4 rounded-xs hover:bg-rose-950/90 text-slate-400 hover:text-rose-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            )}
          </div>
        </div>

        {/* Pure Compact Dial Indicator */}
        <div className={`relative mx-auto ${compact ? 'w-13 h-13' : 'w-16 h-16'}`}>
          {renderDialSvg()}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      data-testid="gyroscope-attitude-hud"
      data-gyro-style={activeStyle}
      data-gyro-minimal="false"
      data-ui-viewport-shield="true"
      className={`pointer-events-auto select-none rounded-sm border bg-[#060a14]/84 backdrop-blur-sm shadow-lg text-slate-100 ${
        isInverted ? 'border-violet-400/75' : 'border-slate-700/80'
      } ${compact ? 'p-1.5' : 'px-2 pt-1 pb-2'}`}
      style={{ touchAction: 'none' }}
    >
      {/* Slim draggable chrome header with drag handle + minimal mode + close */}
      <div
        data-testid="gyro-drag-handle"
        onPointerDown={handleDragStart}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onPositionChange?.(null);
        }}
        title="拖拽移动指示器 · 双击恢复默认位置"
        className="flex items-center justify-between gap-2 pb-1 mb-1 border-b border-slate-800/80 text-[9.5px] text-slate-400 cursor-grab active:cursor-grabbing"
      >
        <div className="flex items-center gap-1 min-w-0">
          <GripHorizontal className="w-3 h-3 shrink-0 text-slate-500" />
          <span className="truncate font-mono-tabular text-slate-300">
            {activeStyleMeta.shortLabel}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {onToggleMinimal && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="gyro-toggle-minimal-btn"
              title="切换为精简模式（仅保留指示器表盘，避免遮挡视口）"
              aria-label="精简模式"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                e.currentTarget.blur();
                onToggleMinimal();
              }}
              className="h-4 px-1 rounded-xs border border-slate-800 bg-[#0a0f1a] hover:border-cyan-400 text-[9px] text-slate-300 hover:text-white flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
            >
              <Minimize2 className="w-2.5 h-2.5" />
              <span>精简</span>
            </button>
          )}
          {onClose && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="gyro-close-btn"
              title="关闭俯仰指示器 [F7]"
              aria-label="关闭俯仰指示器"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                e.currentTarget.blur();
                onClose();
              }}
              className="w-4 h-4 rounded-xs border border-slate-800 bg-[#0a0f1a] hover:border-rose-400 hover:bg-rose-950/80 text-slate-400 hover:text-rose-200 flex items-center justify-center cursor-pointer"
            >
              <X className="w-2.5 h-2.5" />
            </button>
          )}
        </div>
      </div>

      <div className={`flex items-center ${compact ? 'gap-2' : 'gap-2.5'}`}>
        {/* Inline Interactive SVG Dial */}
        <div className={`relative shrink-0 ${compact ? 'w-14 h-14' : 'w-[70px] h-[70px]'}`}>
          {renderDialSvg()}
        </div>

        {/* Attitude Readout + Quick Actions */}
        <div className="min-w-0 flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-2 font-mono-tabular leading-none">
            <span
              data-testid="gyro-pitch-status"
              className={`text-[11px] font-semibold whitespace-nowrap ${stateColor}`}
            >
              {arrowChar} {pitchLabel}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <span
                data-testid="gyro-pitch-deg"
                className="text-xs font-semibold text-white tabular-nums whitespace-nowrap"
              >
                {pitchDeg >= 0 ? '+' : ''}
                {pitchDeg.toFixed(1)}°
              </span>
              {onChangeStyle && (
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="gyro-cycle-style-btn"
                  title={`切换 XYZ 陀螺仪样式 (当前: ${activeStyleMeta.label})`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onChangeStyle(getNextGyroscopeStyle(activeStyle));
                  }}
                  className="h-4 px-1 rounded-xs border border-slate-700 bg-[#0b101d] hover:border-cyan-400 text-[9px] text-cyan-300 flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-2.5 h-2.5" />
                  <span>{activeStyleMeta.shortLabel}</span>
                </button>
              )}
            </div>
          </div>

          {activeStyle === 'vector_axes' ? (
            <div className="flex items-center gap-1.5 text-[9.5px] font-mono-tabular text-slate-300 whitespace-nowrap leading-none">
              <span className="text-rose-300">X {basis.eulerXDeg.toFixed(0)}°</span>
              <span className="text-emerald-300">Y {basis.eulerYDeg.toFixed(0)}°</span>
              <span className="text-sky-300">Z {basis.eulerZDeg.toFixed(0)}°</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-[10px] font-mono-tabular text-slate-400 whitespace-nowrap leading-none">
              <span>航向 {headingTxt}</span>
              <span aria-hidden="true">·</span>
              <span>滚 {rollDeg >= 0 ? '+' : ''}{rollDeg.toFixed(0)}°</span>
            </div>
          )}

          {/* Style Switcher Strip */}
          {onChangeStyle && !compact && (
            <div className="flex items-center gap-0.5 pt-0.5">
              {GYROSCOPE_STYLE_OPTIONS.map((opt) => {
                const selected = activeStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    tabIndex={-1}
                    data-testid={`gyro-style-btn-${opt.id}`}
                    title={opt.desc}
                    aria-pressed={selected}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onChangeStyle(opt.id);
                    }}
                    className={`h-4 px-1 rounded-xs border text-[9px] cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      selected
                        ? 'border-cyan-400 bg-cyan-950/85 text-cyan-100 font-semibold'
                        : 'border-slate-800 bg-[#0a0f1a] text-slate-400 hover:text-white'
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                );
              })}
            </div>
          )}

          {/* Cardinal Axis Snap Strip (Interactive XYZ Snap) */}
          {onSnapAxis && (activeStyle === 'triaxis_cube' || activeStyle === 'vector_axes' || activeStyle === 'gimbal_rings' || activeStyle === 'navball_3d') && (
            <div className="flex items-center gap-0.5">
              {CARDINAL_SNAP_LIST.map((ax) => (
                <button
                  key={ax.id}
                  type="button"
                  tabIndex={-1}
                  data-testid={`gyro-snap-${ax.id}`}
                  title={ax.title}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSnapAxis(ax.id);
                  }}
                  className={`h-4 px-1 rounded-xs border bg-[#090e1a] font-mono-tabular text-[9px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${ax.colorClass}`}
                >
                  {ax.label}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1 pt-0.5">
            <button
              type="button"
              tabIndex={-1}
              data-testid="gyro-level-horizon-btn"
              title="一键平视归正地平线 [\]"
              aria-label="平视归正"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.currentTarget.blur();
                onLevelHorizon();
              }}
              className="h-6 px-1.5 rounded-xs border border-slate-700 bg-[#0b101d] hover:border-emerald-400 text-[10px] text-emerald-200 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3 h-3 shrink-0" />
              {!iconOnlyMode && <span>平视</span>}
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="gyro-orbit-unlock-btn"
              aria-pressed={orbitCameraUnlocked}
              title={
                orbitCameraUnlocked
                  ? '环绕相机极点已解锁：可 360° 越过南北极无限环绕 [O]'
                  : '点击解锁环绕相机极点限制，允许 360° 连续环绕 [O]'
              }
              aria-label="环绕相机极点解锁"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleOrbitUnlock();
              }}
              className={`h-6 px-1.5 rounded-xs border text-[10px] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                orbitCameraUnlocked
                  ? 'border-cyan-400 bg-cyan-950/80 text-cyan-100'
                  : 'border-slate-700 bg-[#0b101d] text-slate-300 hover:border-slate-500'
              }`}
            >
              {orbitCameraUnlocked ? (
                <Unlock className="w-3 h-3 shrink-0 text-cyan-300" />
              ) : (
                <Lock className="w-3 h-3 shrink-0 text-slate-400" />
              )}
              {!iconOnlyMode && (
                <span>{orbitCameraUnlocked ? '极点已解锁' : '环绕解锁'}</span>
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="gyro-smart-cam-btn"
              aria-pressed={smartCameraEnabled}
              title={
                smartCameraEnabled
                  ? '智能相机已开启：自动防遮挡、平滑推进与智能视角拖拽'
                  : '智能相机已关闭 (点击开启)'
              }
              aria-label="智能相机"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleSmartCamera();
              }}
              className={`h-6 px-1.5 rounded-xs border text-[10px] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                smartCameraEnabled
                  ? 'border-sky-400/75 bg-sky-950/70 text-sky-100'
                  : 'border-slate-700 bg-[#0b101d] text-slate-400'
              }`}
            >
              <Globe2 className="w-3 h-3 shrink-0" />
              {!iconOnlyMode && <span>智能</span>}
            </button>

            {onTogglePointerLock && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="gyro-pointer-lock-btn"
                aria-pressed={pointerLocked}
                title={pointerLocked ? '已锁定准星视角 (Esc 解锁)' : '点击锁定鼠标准星自由转视角'}
                aria-label="锁定准星视角"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onTogglePointerLock();
                }}
                className={`h-6 px-1.5 rounded-xs border text-[10px] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  pointerLocked
                    ? 'border-amber-400 bg-amber-950/80 text-amber-100'
                    : 'border-slate-700 bg-[#0b101d] text-slate-300 hover:border-slate-500'
                }`}
              >
                <Crosshair className="w-3 h-3 shrink-0" />
                {!iconOnlyMode && <span>{pointerLocked ? '已锁视角' : '锁视角'}</span>}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
