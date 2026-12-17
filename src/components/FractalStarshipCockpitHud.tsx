import React, { useId } from 'react';
import type {
  DynamicScaleReadout,
  FractalCelestialBodyId,
  FractalCelestialKind,
  FractalShipTelemetry,
} from '../engine/fractalPlanetRaymarch';
import { FRACTAL_CELESTIAL_BODIES } from '../engine/fractalPlanetRaymarch';

export type CockpitHudDensity = 'full' | 'minimal' | 'off';

interface FractalStarshipCockpitHudProps {
  telemetry: FractalShipTelemetry;
  scaleReadout: DynamicScaleReadout;
  hudDensity: CockpitHudDensity;
  isFullscreen: boolean;
  onSelectTarget: (id: FractalCelestialBodyId) => void;
  onSlewToTarget: (id: FractalCelestialBodyId) => void;
  onWarpToTarget: (id: FractalCelestialBodyId) => void;
}

const COMPASS_CARDINALS: Record<number, string> = {
  0: 'N',
  45: 'NE',
  90: 'E',
  135: 'SE',
  180: 'S',
  225: 'SW',
  270: 'W',
  315: 'NW',
};

function renderGeometricBodyGlyph(kind: FractalCelestialKind, color: string, size = 12): React.ReactNode {
  if (kind === 'star') {
    return (
      <svg width={size} height={size} viewBox="-8 -8 16 16" aria-hidden="true" className="shrink-0">
        <circle cx="0" cy="0" r="2.6" fill={color} />
        <line x1="-6.5" y1="0" x2="6.5" y2="0" stroke={color} strokeWidth="1.2" />
        <line x1="0" y1="-6.5" x2="0" y2="6.5" stroke={color} strokeWidth="1.2" />
        <line x1="-4" y1="-4" x2="4" y2="4" stroke={color} strokeWidth="0.9" strokeOpacity="0.7" />
        <line x1="-4" y1="4" x2="4" y2="-4" stroke={color} strokeWidth="0.9" strokeOpacity="0.7" />
      </svg>
    );
  }
  if (kind === 'ringed_giant') {
    return (
      <svg width={size} height={size} viewBox="-8 -8 16 16" aria-hidden="true" className="shrink-0">
        <circle cx="0" cy="0" r="3.1" fill={color} fillOpacity="0.85" />
        <ellipse
          cx="0"
          cy="0"
          rx="6.8"
          ry="2.2"
          transform="rotate(-24)"
          fill="none"
          stroke={color}
          strokeWidth="1.2"
        />
      </svg>
    );
  }
  if (kind === 'galaxy') {
    return (
      <svg width={size} height={size} viewBox="-8 -8 16 16" aria-hidden="true" className="shrink-0">
        <circle cx="0" cy="0" r="1.6" fill="#fde68a" />
        <path d="M 0 0 C 3 -4 6 -2 5.5 2.5" fill="none" stroke={color} strokeWidth="1.25" strokeLinecap="round" />
        <path d="M 0 0 C -3 4 -6 2 -5.5 -2.5" fill="none" stroke={color} strokeWidth="1.25" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'moon') {
    return (
      <svg width={size} height={size} viewBox="-8 -8 16 16" aria-hidden="true" className="shrink-0">
        <circle cx="0" cy="0" r="3.8" fill="none" stroke={color} strokeWidth="1.3" />
        <circle cx="-1" cy="-0.8" r="1.4" fill={color} fillOpacity="0.7" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="-8 -8 16 16" aria-hidden="true" className="shrink-0">
      <circle cx="0" cy="0" r="4.2" fill={color} fillOpacity="0.28" stroke={color} strokeWidth="1.2" />
      <path d="M -3.5 0 Q 0 -2 3.5 0" fill="none" stroke={color} strokeWidth="1" />
    </svg>
  );
}

export const FractalStarshipCockpitHud: React.FC<FractalStarshipCockpitHudProps> = ({
  telemetry,
  scaleReadout,
  hudDensity,
  isFullscreen,
  onSelectTarget,
  onSlewToTarget,
  onWarpToTarget,
}) => {
  const uid = useId();

  if (hudDensity === 'off') {
    return null;
  }

  const lockedBlip =
    telemetry.radarBlips.find((b) => b.id === telemetry.lockedBodyId) ?? telemetry.radarBlips[0];
  const lockedBody =
    FRACTAL_CELESTIAL_BODIES.find((b) => b.id === telemetry.lockedBodyId) ?? FRACTAL_CELESTIAL_BODIES[0];

  const hdgNorm = ((telemetry.headingDeg % 360) + 360) % 360;
  const hdgText = `${Math.round(hdgNorm).toString().padStart(3, '0')}°`;
  const pitchShift = Math.max(-52, Math.min(52, telemetry.pitchDeg * 1.15));
  const adiShift = Math.max(-28, Math.min(28, telemetry.pitchDeg * 0.42));

  // Compass ribbon tick markers centered around current heading
  const compassTicks: Array<{ deg: number; xOffset: number; major: boolean; label: string }> = [];
  const startTick = Math.floor((hdgNorm - 45) / 5) * 5;
  for (let d = startTick; d <= hdgNorm + 45; d += 5) {
    const normD = ((d % 360) + 360) % 360;
    const diff = d - hdgNorm;
    const major = normD % 15 === 0;
    const label = COMPASS_CARDINALS[normD] ?? (normD % 30 === 0 ? String(normD).padStart(3, '0') : '');
    compassTicks.push({ deg: normD, xOffset: diff * 2.4, major, label });
  }

  // Target azimuth difference for compass bug
  const targetAzDeg = (lockedBlip.azimuthRad * 180) / Math.PI;
  const bugOffsetPx = Math.max(-108, Math.min(108, targetAzDeg * 2.4));

  // Edge directional indicator angle if locked target is outside central HUD aperture
  const dirAngleRad = Math.atan2(-lockedBlip.screenY, lockedBlip.screenX);
  const showEdgeChevron =
    hudDensity === 'full' && (!lockedBlip.inFront || lockedBlip.angularOffDeg > 22);
  const edgeRadius = isFullscreen ? 128 : 72;
  const edgeX = Math.cos(dirAngleRad) * edgeRadius;
  const edgeY = Math.sin(dirAngleRad) * edgeRadius;
  const edgeRotDeg = (dirAngleRad * 180) / Math.PI + 90;

  return (
    <div
      data-testid="fractal-starship-cockpit-hud"
      data-hud-density={hudDensity}
      className="pointer-events-none absolute inset-0 select-none overflow-hidden"
    >
      {/* 1. CENTER COLLIMATED OPTICAL PFD RETICLE + COMPASS RIBBON */}
      <svg
        viewBox={isFullscreen ? '-360 -210 720 420' : '-240 -120 480 240'}
        className="w-full h-full overflow-visible"
        aria-label="星际飞船平视光学主飞行显示仪"
      >
        <defs>
          <clipPath id={`${uid}-pitch-clip`}>
            <rect
              x={isFullscreen ? -125 : -92}
              y={isFullscreen ? -96 : -54}
              width={isFullscreen ? 250 : 184}
              height={isFullscreen ? 192 : 108}
            />
          </clipPath>
          <clipPath id={`${uid}-compass-clip`}>
            <rect x="-112" y={isFullscreen ? -194 : -112} width="224" height="32" />
          </clipPath>
        </defs>

        {/* TOP AZIMUTH COMPASS TAPE */}
        <g transform={`translate(0, ${isFullscreen ? -174 : -96})`}>
          <line x1="-112" y1="8" x2="112" y2="8" stroke="#64748b" strokeWidth="0.8" strokeOpacity="0.65" />
          <g clipPath={`url(#${uid}-compass-clip)`} transform={`translate(0, ${isFullscreen ? 174 : 96})`}>
            {compassTicks.map((tk) => (
              <g key={`${tk.deg}-${tk.xOffset.toFixed(1)}`} transform={`translate(${tk.xOffset.toFixed(1)}, ${isFullscreen ? -174 : -96})`}>
                <line
                  x1="0"
                  y1={tk.major ? 2 : 5}
                  x2="0"
                  y2="8"
                  stroke={tk.major ? '#e2eef9' : '#64748b'}
                  strokeWidth={tk.major ? '1.05' : '0.7'}
                  strokeOpacity="0.82"
                />
                {tk.label && (
                  <text
                    x="0"
                    y="-1"
                    textAnchor="middle"
                    fill={COMPASS_CARDINALS[tk.deg] ? '#38bdf8' : '#cbd5e1'}
                    fontSize="7.2"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight={COMPASS_CARDINALS[tk.deg] ? '700' : '500'}
                  >
                    {tk.label}
                  </text>
                )}
              </g>
            ))}
          </g>
          {/* Target azimuth diamond bug */}
          <polygon
            points={`${bugOffsetPx.toFixed(1)},8 ${(bugOffsetPx - 3.6).toFixed(1)},12.5 ${bugOffsetPx.toFixed(1)},16.5 ${(bugOffsetPx + 3.6).toFixed(1)},12.5`}
            fill="none"
            stroke="#f59e0b"
            strokeWidth="1.2"
          />
          {/* Fixed lubber triangle + crisp heading digital box */}
          <polygon points="0,8 -3.5,13.5 3.5,13.5" fill="#e2eef9" />
          <rect x="-18" y="-13" width="36" height="12" fill="#06090f" fillOpacity="0.88" stroke="#475569" strokeWidth="0.9" />
          <text
            x="0"
            y="-4.5"
            textAnchor="middle"
            fill="#f8fafc"
            fontSize="8.2"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="700"
          >
            {hdgText}
          </text>
        </g>

        {/* ROLL BANK SCALE ARC */}
        {hudDensity === 'full' && (
          <g transform={`translate(0, ${isFullscreen ? -14 : -4})`}>
            {[-45, -30, -15, 0, 15, 30, 45].map((ang) => {
              const rad = ((ang - 90) * Math.PI) / 180;
              const r1 = isFullscreen ? 104 : 62;
              const r2 = ang === 0 || Math.abs(ang) === 30 ? r1 + 6 : r1 + 4;
              return (
                <line
                  key={ang}
                  x1={(Math.cos(rad) * r1).toFixed(1)}
                  y1={(Math.sin(rad) * r1).toFixed(1)}
                  x2={(Math.cos(rad) * r2).toFixed(1)}
                  y2={(Math.sin(rad) * r2).toFixed(1)}
                  stroke={ang === 0 ? '#f59e0b' : '#94a3b8'}
                  strokeWidth={ang === 0 ? '1.3' : '0.85'}
                  strokeOpacity="0.78"
                />
              );
            })}
            {/* Rotating roll pointer */}
            <g transform={`rotate(${(-telemetry.rollDeg).toFixed(2)})`}>
              <polygon
                points={`0,${isFullscreen ? -102 : -60} -3.5,${isFullscreen ? -95 : -55} 3.5,${isFullscreen ? -95 : -55}`}
                fill={telemetry.isInverted ? '#f59e0b' : '#38bdf8'}
              />
            </g>
          </g>
        )}

        {/* CLIPPED PITCH LADDER & ARTIFICIAL HORIZON */}
        <g transform={`translate(0, ${isFullscreen ? -14 : -4})`} clipPath={`url(#${uid}-pitch-clip)`}>
          <g transform={`rotate(${(-telemetry.rollDeg).toFixed(2)}) translate(0, ${pitchShift.toFixed(2)})`}>
            {/* 0-degree Horizon Line */}
            <line x1="-108" y1="0" x2="-18" y2="0" stroke="#e2eef9" strokeWidth="1.25" strokeOpacity="0.88" />
            <line x1="18" y1="0" x2="108" y2="0" stroke="#e2eef9" strokeWidth="1.25" strokeOpacity="0.88" />
            <text x="-112" y="2.5" textAnchor="end" fill="#94a3b8" fontSize="6.5" fontFamily="JetBrains Mono, monospace">
              0°
            </text>

            {/* Positive & Negative Pitch Rungs */}
            {[10, 20, 30, 45].map((deg) => {
              const yUp = -deg * 1.15;
              const yDn = deg * 1.15;
              const halfW = deg === 10 ? 44 : deg === 20 ? 36 : 28;
              return (
                <g key={deg}>
                  {/* Climb bars */}
                  <path
                    d={`M -${halfW} ${yUp + 4} L -${halfW} ${yUp} L -16 ${yUp}`}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.05"
                    strokeOpacity="0.82"
                  />
                  <path
                    d={`M ${halfW} ${yUp + 4} L ${halfW} ${yUp} L 16 ${yUp}`}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.05"
                    strokeOpacity="0.82"
                  />
                  <text
                    x={halfW + 4}
                    y={yUp + 2.5}
                    fill="#7dd3fc"
                    fontSize="6.4"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    +{deg}
                  </text>

                  {/* Dive dashed bars */}
                  <path
                    d={`M -${halfW} ${yDn - 4} L -${halfW} ${yDn} L -16 ${yDn}`}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="1.0"
                    strokeDasharray="3.2 2.2"
                    strokeOpacity="0.82"
                  />
                  <path
                    d={`M ${halfW} ${yDn - 4} L ${halfW} ${yDn} L 16 ${yDn}`}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="1.0"
                    strokeDasharray="3.2 2.2"
                    strokeOpacity="0.82"
                  />
                  <text
                    x={halfW + 4}
                    y={yDn + 2.5}
                    fill="#fbbf24"
                    fontSize="6.4"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    -{deg}
                  </text>
                </g>
              );
            })}
          </g>
        </g>

        {/* FIXED AIRCRAFT WATERMARK BORESIGHT & CONVERGENCE GUIDES */}
        <g transform={`translate(0, ${isFullscreen ? -14 : -4})`}>
          <path
            d="M -16 0 L -6 0 L -2.5 4.2 L 0 0.8 L 2.5 4.2 L 6 0 L 16 0"
            fill="none"
            stroke="#f8fafc"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx="0"
            cy="0"
            r={telemetry.laserActive ? 3.8 : 2.1}
            fill="none"
            stroke={telemetry.laserActive ? '#38bdf8' : '#f59e0b'}
            strokeWidth="1.15"
          />

          {/* Dual Left/Right Perspective Wing-Cannon Convergence Brackets */}
          {hudDensity === 'full' && (
            <g stroke={telemetry.laserActive ? '#38bdf8' : '#64748b'} strokeOpacity={telemetry.laserActive ? 0.9 : 0.45} strokeWidth="0.9">
              <line x1={isFullscreen ? -156 : -96} y1={isFullscreen ? 68 : 42} x2="-20" y2="3" strokeDasharray="3 4" />
              <line x1={isFullscreen ? 156 : 96} y1={isFullscreen ? 68 : 42} x2="20" y2="3" strokeDasharray="3 4" />
              <path d={`M ${isFullscreen ? -164 : -102} ${isFullscreen ? 64 : 38} L ${isFullscreen ? -156 : -96} ${isFullscreen ? 68 : 42} L ${isFullscreen ? -150 : -92} ${isFullscreen ? 62 : 36}`} fill="none" />
              <path d={`M ${isFullscreen ? 164 : 102} ${isFullscreen ? 64 : 38} L ${isFullscreen ? 156 : 96} ${isFullscreen ? 68 : 42} L ${isFullscreen ? 150 : 92} ${isFullscreen ? 62 : 36}`} fill="none" />
            </g>
          )}

          {/* Edge-Clamped Target Chevron (Never overlaps pitch numbers!) */}
          {showEdgeChevron && (
            <g transform={`translate(${edgeX.toFixed(1)}, ${edgeY.toFixed(1)})`}>
              <g transform={`rotate(${edgeRotDeg.toFixed(1)})`}>
                <polygon points="0,-6 -4,4 0,2 4,4" fill="#f59e0b" />
              </g>
              <text
                x={edgeX >= 0 ? -9 : 9}
                y="3"
                textAnchor={edgeX >= 0 ? 'end' : 'start'}
                fill="#fcd34d"
                fontSize="7"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="600"
              >
                {lockedBody.code} {lockedBlip.angularOffDeg.toFixed(0)}°
              </text>
            </g>
          )}
        </g>

        {/* FULLSCREEN SIDE SPEED & ALTITUDE VERTICAL TAPES */}
        {isFullscreen && hudDensity === 'full' && (
          <>
            {/* Left Speed Tape */}
            <g transform="translate(-306, -16)">
              <rect x="-42" y="-76" width="52" height="152" fill="#06090f" fillOpacity="0.58" stroke="#334155" strokeWidth="0.9" />
              <text x="-16" y="-64" textAnchor="middle" fill="#64748b" fontSize="6.6" fontFamily="JetBrains Mono, monospace">
                SPD 航速
              </text>
              {[-30, -15, 0, 15, 30].map((yOff) => (
                <line key={yOff} x1="2" y1={yOff} x2="10" y2={yOff} stroke="#64748b" strokeWidth="0.9" />
              ))}
              <rect x="-40" y="-10" width="48" height="20" fill="#09111e" stroke="#38bdf8" strokeWidth="1.1" />
              <text x="-16" y="3" textAnchor="middle" fill="#f8fafc" fontSize="8" fontFamily="JetBrains Mono, monospace" fontWeight="700">
                {telemetry.formattedSpeed}
              </text>
              <text x="-16" y="42" textAnchor="middle" fill="#94a3b8" fontSize="6.8" fontFamily="JetBrains Mono, monospace">
                THR {telemetry.throttlePct >= 0 ? '+' : ''}{telemetry.throttlePct}%
              </text>
              <text x="-16" y="54" textAnchor="middle" fill="#f59e0b" fontSize="6.8" fontFamily="JetBrains Mono, monospace">
                G {telemetry.gLoad.toFixed(2)}
              </text>
              <text x="-16" y="67" textAnchor="middle" fill="#7dd3fc" fontSize="6.5" fontFamily="JetBrains Mono, monospace">
                FOV {telemetry.fovDeg}°
              </text>
            </g>

            {/* Right Altitude & Vertical Speed Tape */}
            <g transform="translate(306, -16)">
              <rect x="-10" y="-76" width="56" height="152" fill="#06090f" fillOpacity="0.58" stroke="#334155" strokeWidth="0.9" />
              <text x="18" y="-64" textAnchor="middle" fill="#64748b" fontSize="6.6" fontFamily="JetBrains Mono, monospace">
                ALT 高度
              </text>
              {[-30, -15, 0, 15, 30].map((yOff) => (
                <line key={yOff} x1="-10" y1={yOff} x2="-2" y2={yOff} stroke="#64748b" strokeWidth="0.9" />
              ))}
              <rect x="-8" y="-10" width="52" height="20" fill="#09111e" stroke="#e2eef9" strokeWidth="1.1" />
              <text x="18" y="3" textAnchor="middle" fill="#f8fafc" fontSize="7.4" fontFamily="JetBrains Mono, monospace" fontWeight="700">
                {scaleReadout.formattedAltitude}
              </text>
              <text x="18" y="42" textAnchor="middle" fill="#7dd3fc" fontSize="6.4" fontFamily="JetBrains Mono, monospace">
                V/S {telemetry.formattedVerticalSpeed}
              </text>
              <text x="18" y="56" textAnchor="middle" fill="#94a3b8" fontSize="6.4" fontFamily="JetBrains Mono, monospace">
                OCT {scaleReadout.octaves}L
              </text>
            </g>
          </>
        )}
      </svg>

      {/* 2. MINIMAL HUD FOOTER BADGE (when hudDensity === 'minimal') */}
      {hudDensity === 'minimal' && (
        <div className="pointer-events-none absolute bottom-2 right-3 border border-slate-700/80 bg-[#06090f]/85 px-2.5 py-1 font-mono-tabular text-[10px] text-slate-200 flex items-center gap-3">
          <span>俯仰 {telemetry.pitchDeg >= 0 ? '+' : ''}{telemetry.pitchDeg.toFixed(1)}°</span>
          <span>翻滚 {telemetry.rollDeg >= 0 ? '+' : ''}{telemetry.rollDeg.toFixed(1)}°</span>
          <span>航速 {telemetry.formattedSpeed}</span>
          {telemetry.isWarping && (
            <span className="text-violet-300 font-semibold">
              引力透镜 {Math.round(telemetry.warpIntensity * 100)}%
            </span>
          )}
        </div>
      )}

      {/* 3. EMBEDDED COMPACT BOTTOM AVIONICS STRIP (when !isFullscreen && hudDensity === 'full') */}
      {!isFullscreen && hudDensity === 'full' && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto absolute bottom-0 inset-x-0 h-7 bg-[#05080f]/90 border-t border-slate-700/80 px-2.5 flex items-center justify-between gap-2 font-mono-tabular text-[10px] text-slate-200"
        >
          <div className="flex items-center gap-2.5 min-w-0 truncate">
            <span className="text-sky-300 font-semibold">
              俯仰 {telemetry.pitchDeg >= 0 ? '+' : ''}{telemetry.pitchDeg.toFixed(0)}°
            </span>
            <span className={telemetry.isInverted ? 'text-amber-300 font-semibold' : 'text-slate-300'}>
              翻滚 {telemetry.rollDeg >= 0 ? '+' : ''}{telemetry.rollDeg.toFixed(0)}°
            </span>
            <span className="hidden sm:inline text-slate-400">
              航速 <span className="text-slate-100">{telemetry.formattedSpeed}</span>
            </span>
            <span className="hidden md:inline text-slate-400">
              尺 {scaleReadout.scaleBarLabel}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <select
              aria-label="选择星际导航目标"
              value={telemetry.lockedBodyId}
              onChange={(e) => onSelectTarget(e.target.value as FractalCelestialBodyId)}
              className="h-5 bg-[#0a101d] border border-slate-700 text-slate-100 px-1.5 text-[10px] focus:outline-none cursor-pointer"
            >
              {FRACTAL_CELESTIAL_BODIES.map((body) => (
                <option key={body.id} value={body.id}>
                  {body.name} ({body.code})
                </option>
              ))}
            </select>
            <button
              type="button"
              data-testid="hud-slew-btn"
              onClick={() => onSlewToTarget(telemetry.lockedBodyId)}
              className="h-5 px-1.5 border border-sky-500/50 bg-[#0a1929] hover:border-sky-300 text-sky-200 cursor-pointer"
            >
              对准
            </button>
            <button
              type="button"
              data-testid="hud-warp-btn"
              onClick={() => onWarpToTarget(telemetry.lockedBodyId)}
              className="h-5 px-1.5 border border-amber-500/60 bg-[#1a1306] hover:border-amber-300 text-amber-200 cursor-pointer"
            >
              跃迁
            </button>
          </div>
        </div>
      )}

      {/* 4. FULLSCREEN 3-BAY GLASS-COCKPIT INSTRUMENTATION CONSOLE */}
      {isFullscreen && hudDensity === 'full' && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto absolute bottom-0 inset-x-0 bg-[#05080f]/92 border-t border-slate-700/85 px-3 py-2 grid grid-cols-12 gap-2.5 font-mono-tabular text-[10px] text-slate-200"
        >
          {/* BAY 1: PROPULSION & DUAL WING PERSPECTIVE LASER BUS */}
          <div className="col-span-4 border border-slate-800 bg-[#080d17]/95 p-2 flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-1 text-[9.5px] text-slate-400">
              <span className="tracking-wider text-sky-300 font-semibold">SYS-01 · 推进与双翼透视激光</span>
              <span className={telemetry.isWarping ? 'text-violet-300 font-bold' : telemetry.laserActive ? 'text-amber-300 font-bold' : 'text-slate-400'}>
                {telemetry.isWarping ? `LENS ${Math.round(telemetry.warpIntensity * 100)}% · ` : ''}FOV {telemetry.fovDeg}° · {telemetry.laserActive ? 'FIRING 交汇射击' : 'STANDBY 就绪'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <div className="border border-slate-800/90 bg-[#05080f] px-1.5 py-1">
                <div className="text-[9px] text-slate-400">相对航速 SPD</div>
                <div className="text-[12px] font-bold text-slate-100">{telemetry.formattedSpeed}</div>
              </div>
              <div className="border border-slate-800/90 bg-[#05080f] px-1.5 py-1">
                <div className="text-[9px] text-slate-400">爬升率 V/S</div>
                <div className="text-[11px] font-semibold text-sky-300">{telemetry.formattedVerticalSpeed}</div>
              </div>
              <div className="border border-slate-800/90 bg-[#05080f] px-1.5 py-1">
                <div className="text-[9px] text-slate-400">机动过载 G</div>
                <div className="text-[12px] font-semibold text-amber-300">{telemetry.gLoad.toFixed(2)} G</div>
              </div>
            </div>

            {/* Dual Wing Laser Capacitor + Thermal Readout */}
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <div>
                <div className="flex justify-between text-[9px] text-slate-400 mb-0.5">
                  <span>左翼炮 L-BEAM</span>
                  <span className="text-sky-300">{telemetry.laserChargePct}%</span>
                </div>
                <div className="h-1.5 bg-slate-900 border border-slate-800">
                  <div
                    className="h-full bg-sky-400 transition-[width] duration-75"
                    style={{ width: `${telemetry.laserChargePct}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[9px] text-slate-400 mb-0.5">
                  <span>右翼炮 R-BEAM · 焦距 {telemetry.convergenceDistLabel}</span>
                  <span className={telemetry.laserHeatPct > 65 ? 'text-amber-300' : 'text-emerald-300'}>
                    热 {telemetry.laserHeatPct}%
                  </span>
                </div>
                <div className="h-1.5 bg-slate-900 border border-slate-800">
                  <div
                    className={`h-full transition-[width] duration-75 ${
                      telemetry.laserHeatPct > 65 ? 'bg-amber-400' : 'bg-emerald-400'
                    }`}
                    style={{ width: `${Math.max(8, telemetry.laserHeatPct)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* BAY 2: PRIMARY 3D ATTITUDE BALL (ADI) + POLAR CELESTIAL RADAR */}
          <div className="col-span-4 border border-slate-800 bg-[#080d17]/95 p-2 flex items-center justify-between gap-2.5">
            {/* Circular ADI Sphere */}
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="w-[78px] h-[78px] shrink-0">
                <svg viewBox="-46 -46 92 92" className="w-full h-full" aria-label="飞船姿态地平仪">
                  <defs>
                    <clipPath id={`${uid}-adi`}>
                      <circle cx="0" cy="0" r="40" />
                    </clipPath>
                  </defs>
                  <circle
                    cx="0"
                    cy="0"
                    r="42"
                    fill="#04070d"
                    stroke={telemetry.isInverted ? '#f59e0b' : '#475569'}
                    strokeWidth="1.4"
                  />
                  <g clipPath={`url(#${uid}-adi)`}>
                    <g transform={`rotate(${(-telemetry.rollDeg).toFixed(2)}) translate(0, ${adiShift.toFixed(2)})`}>
                      <rect x="-70" y="-90" width="140" height="90" fill="#0d2a47" />
                      <rect x="-70" y="0" width="140" height="90" fill="#3a2112" />
                      <line x1="-70" y1="0" x2="70" y2="0" stroke="#e2eef9" strokeWidth="1.4" />
                      <line x1="-14" y1="-12" x2="14" y2="-12" stroke="#7dd3fc" strokeWidth="0.9" />
                      <line x1="-14" y1="12" x2="14" y2="12" stroke="#fbbf24" strokeWidth="0.9" strokeDasharray="3 2" />
                    </g>
                  </g>
                  <path d="M -18 0 L -6 0 L 0 4 L 6 0 L 18 0" fill="none" stroke="#f8fafc" strokeWidth="1.6" />
                  <circle cx="0" cy="0" r="1.5" fill="#f59e0b" />
                </svg>
              </div>
              <div className="flex flex-col gap-1 text-[10px] leading-tight">
                <div className="text-[9px] text-slate-400">SYS-02 · 姿态</div>
                <div>
                  俯仰{' '}
                  <span className="text-sky-300 font-bold">
                    {telemetry.pitchDeg >= 0 ? '+' : ''}
                    {telemetry.pitchDeg.toFixed(1)}°
                  </span>
                </div>
                <div>
                  翻滚{' '}
                  <span className={telemetry.isInverted ? 'text-amber-300 font-bold' : 'text-slate-100 font-bold'}>
                    {telemetry.rollDeg >= 0 ? '+' : ''}
                    {telemetry.rollDeg.toFixed(1)}°
                  </span>
                </div>
                <div>
                  航向 <span className="text-emerald-300 font-bold">{hdgText}</span>
                </div>
              </div>
            </div>

            {/* Polar 360° Celestial Radar Scope */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-[78px] h-[78px]">
                <svg viewBox="-46 -46 92 92" className="w-full h-full" aria-label="全向天体雷达">
                  <circle cx="0" cy="0" r="42" fill="#040810" stroke="#334155" strokeWidth="1.2" />
                  <circle cx="0" cy="0" r="28" fill="none" stroke="#1e293b" strokeWidth="0.8" />
                  <circle cx="0" cy="0" r="14" fill="none" stroke="#1e293b" strokeWidth="0.8" />
                  <line x1="-42" y1="0" x2="42" y2="0" stroke="#1e293b" strokeWidth="0.8" />
                  <line x1="0" y1="-42" x2="0" y2="42" stroke="#1e293b" strokeWidth="0.8" />
                  <polygon points="0,-40 -3,-35 3,-35" fill="#38bdf8" fillOpacity="0.7" />
                  {telemetry.radarBlips.map((blip) => {
                    const r = 6 + blip.radialNorm * 32;
                    const x = Math.sin(blip.azimuthRad) * r;
                    const y = -Math.cos(blip.azimuthRad) * r;
                    const isLocked = blip.id === telemetry.lockedBodyId;
                    return (
                      <g
                        key={blip.id}
                        onClick={() => onSelectTarget(blip.id)}
                        className="cursor-pointer"
                      >
                        {isLocked && (
                          <circle cx={x} cy={y} r="5.5" fill="none" stroke="#f59e0b" strokeWidth="1" />
                        )}
                        <circle
                          cx={x}
                          cy={y}
                          r={blip.kind === 'star' ? 3.0 : blip.kind === 'galaxy' ? 2.6 : 2.3}
                          fill={blip.accentColor}
                        />
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          </div>

          {/* BAY 3: FRACTAL CELESTIAL NAVIGATION & WARP/SLEW COMPUTER */}
          <div className="col-span-4 border border-slate-800 bg-[#080d17]/95 p-2 flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-1 text-[9.5px] text-slate-400">
              <span className="tracking-wider text-amber-300 font-semibold">SYS-03 · 分形星系天体导航</span>
              <span>锁定: {lockedBody.code}</span>
            </div>

            <div className="grid grid-cols-2 gap-1">
              {FRACTAL_CELESTIAL_BODIES.map((body) => {
                const blip = telemetry.radarBlips.find((b) => b.id === body.id);
                const selected = body.id === telemetry.lockedBodyId;
                return (
                  <button
                    key={body.id}
                    type="button"
                    onClick={() => onSelectTarget(body.id)}
                    className={`h-5 px-1.5 border flex items-center justify-between gap-1 text-[9.5px] cursor-pointer transition-colors ${
                      selected
                        ? 'border-amber-400/90 bg-[#1d1507] text-amber-100 font-semibold'
                        : 'border-slate-800 bg-[#05080f] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span className="flex items-center gap-1 truncate">
                      {renderGeometricBodyGlyph(body.kind, body.accentColor, 10)}
                      <span className="truncate">{body.name}</span>
                    </span>
                    <span className="text-[9px] text-slate-400 shrink-0">
                      {blip ? `${blip.angularOffDeg.toFixed(0)}°` : '--'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="hud-slew-btn"
                onClick={() => onSlewToTarget(telemetry.lockedBodyId)}
                className="h-5 border border-sky-500/60 bg-[#081a2b] hover:border-sky-300 text-sky-100 font-semibold cursor-pointer"
              >
                姿态对准 · {lockedBody.name}
              </button>
              <button
                type="button"
                data-testid="hud-warp-btn"
                onClick={() => onWarpToTarget(telemetry.lockedBodyId)}
                className="h-5 border border-amber-500/70 bg-[#1f1606] hover:border-amber-300 text-amber-100 font-semibold cursor-pointer"
              >
                跃迁轨道 · {blipDistText(lockedBlip?.distanceLabel)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function blipDistText(dist?: string): string {
  return dist ?? '目标';
}
