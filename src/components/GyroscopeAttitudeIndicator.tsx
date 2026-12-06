import React, { useId } from 'react';
import { Crosshair, Globe2, Lock, RotateCcw, Unlock } from 'lucide-react';
import { GyroPitchState } from '../engine/cameraMath';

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
  compact?: boolean;
  iconOnlyMode?: boolean;
  onLevelHorizon: () => void;
  onToggleOrbitUnlock: () => void;
  onToggleSmartCamera: () => void;
  onTogglePointerLock?: () => void;
}

const COMPASS_LABELS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;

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
  compact = false,
  iconOnlyMode = false,
  onLevelHorizon,
  onToggleOrbitUnlock,
  onToggleSmartCamera,
  onTogglePointerLock,
}) => {
  const clipId = useId();

  // Real aircraft ADI convention: looking up (+pitch) moves horizon down (+shift), revealing sky
  const horizonShiftPx = Math.max(-34, Math.min(34, pitchDeg * 0.44));
  const cardinal = headingToCardinal(headingDeg);
  const headingTxt = `${Math.round(((headingDeg % 360) + 360) % 360)
    .toString()
    .padStart(3, '0')}° ${cardinal}`;

  const stateColor = isInverted
    ? 'text-violet-300'
    : pitchState === 'zenith' || pitchState === 'pitch_up'
      ? 'text-sky-300'
      : pitchState === 'nadir' || pitchState === 'pitch_down'
        ? 'text-amber-300'
        : 'text-emerald-300';

  const arrowChar = pitchDeg > 3 ? '▲' : pitchDeg < -3 ? '▼' : '●';

  return (
    <div
      data-testid="gyroscope-attitude-hud"
      className={`pointer-events-auto select-none rounded-sm border bg-[#060a14]/82 backdrop-blur-sm shadow-lg text-slate-100 ${
        isInverted ? 'border-violet-400/75' : 'border-slate-700/80'
      } ${compact ? 'p-1.5' : 'p-2'}`}
      style={{ touchAction: 'none' }}
    >
      <div className={`flex items-center ${compact ? 'gap-2' : 'gap-2.5'}`}>
        {/* Inline SVG Artificial Horizon Sphere */}
        <div
          className={`relative shrink-0 ${compact ? 'w-14 h-14' : 'w-[68px] h-[68px]'}`}
          title={`俯仰 ${pitchDeg >= 0 ? '+' : ''}${pitchDeg.toFixed(1)}° · 翻滚 ${rollDeg.toFixed(1)}° · 航向 ${headingTxt}`}
        >
          <svg
            viewBox="-50 -50 100 100"
            className="w-full h-full overflow-visible"
            aria-label="三维陀螺仪人工地平线仪"
          >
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

            {/* Outer bezel */}
            <circle
              cx="0"
              cy="0"
              r="45.5"
              fill="#050811"
              stroke={isInverted ? '#a78bfa' : '#334155'}
              strokeWidth="1.5"
            />

            {/* Rotating & translating artificial horizon card */}
            <g clipPath={`url(#${clipId})`}>
              <g transform={`rotate(${(-rollDeg).toFixed(2)}) translate(0, ${horizonShiftPx.toFixed(2)})`}>
                <rect x="-90" y="-120" width="180" height="120" fill={`url(#${clipId}-sky)`} />
                <rect x="-90" y="0" width="180" height="120" fill={`url(#${clipId}-ground)`} />

                {/* Horizon hairline */}
                <line x1="-80" y1="0" x2="80" y2="0" stroke="#38bdf8" strokeWidth="1.6" />

                {/* Pitch ladder rungs every 30° / 60° */}
                <line x1="-18" y1="-13.2" x2="-5" y2="-13.2" stroke="#bae6fd" strokeWidth="1.1" />
                <line x1="5" y1="-13.2" x2="18" y2="-13.2" stroke="#bae6fd" strokeWidth="1.1" />
                <line x1="-12" y1="-26.4" x2="-4" y2="-26.4" stroke="#7dd3fc" strokeWidth="1" />
                <line x1="4" y1="-26.4" x2="12" y2="-26.4" stroke="#7dd3fc" strokeWidth="1" />

                <line x1="-18" y1="13.2" x2="-5" y2="13.2" stroke="#fcd34d" strokeWidth="1.1" strokeDasharray="3 2" />
                <line x1="5" y1="13.2" x2="18" y2="13.2" stroke="#fcd34d" strokeWidth="1.1" strokeDasharray="3 2" />
                <line x1="-12" y1="26.4" x2="-4" y2="26.4" stroke="#fbbf24" strokeWidth="1" strokeDasharray="3 2" />
                <line x1="4" y1="26.4" x2="12" y2="26.4" stroke="#fbbf24" strokeWidth="1" strokeDasharray="3 2" />

                {/* Zenith & Nadir markers */}
                <text x="0" y="-34" textAnchor="middle" fill="#93c5fd" fontSize="6.5" fontFamily="monospace">
                  +Z
                </text>
                <text x="0" y="38" textAnchor="middle" fill="#fdba74" fontSize="6.5" fontFamily="monospace">
                  -Z
                </text>
              </g>
            </g>

            {/* Fixed center boresight datum */}
            <path
              d="M -22 0 L -8 0 L -4 4 L 0 0 L 4 4 L 8 0 L 22 0"
              fill="none"
              stroke="#f8fafc"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="0" cy="0" r="1.8" fill="#38bdf8" />

            {/* Top bank reference ticks */}
            <line x1="0" y1="-44" x2="0" y2="-39" stroke="#e2e8f0" strokeWidth="1.5" />
            <line x1="-22" y1="-38.1" x2="-19.5" y2="-33.8" stroke="#64748b" strokeWidth="1" />
            <line x1="22" y1="-38.1" x2="19.5" y2="-33.8" stroke="#64748b" strokeWidth="1" />
          </svg>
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
            <span
              data-testid="gyro-pitch-deg"
              className="text-xs font-semibold text-white tabular-nums whitespace-nowrap"
            >
              {pitchDeg >= 0 ? '+' : ''}
              {pitchDeg.toFixed(1)}°
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-[10px] font-mono-tabular text-slate-400 whitespace-nowrap leading-none">
            <span>航向 {headingTxt}</span>
            <span aria-hidden="true">·</span>
            <span>滚 {rollDeg >= 0 ? '+' : ''}{rollDeg.toFixed(0)}°</span>
          </div>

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
