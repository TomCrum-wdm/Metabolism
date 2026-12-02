import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  Anchor,
  ArrowLeftRight,
  ArrowUpDown,
  Eye,
  Gauge,
  History,
  Lock,
  Magnet,
  Maximize2,
  Move,
  Pause,
  Pin,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Unlock,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  applySliderSnap,
  clampNum,
  computeAdaptiveDragStep,
  computeShuttleAccelerationRate,
  computeZoomedWindow,
  evaluateLfoWaveform,
  evaluateSmartMathInput,
  formatCompactSmartNumber,
  formatPrecisionSmartNumber,
  formatSliderDeltaReadout,
  generateSmartFixedDetents,
  generateZoomableRulerTicks,
  getGlobalSliderPrefs,
  isMobileUiActive,
  LfoWaveform,
  nudgeByMagnitudePlace,
  pushRecentSliderValue,
  shouldLockNumericKeyboard,
  SLIDER_CURVE_LABELS,
  SLIDER_SNAP_LABELS,
  SLIDER_SPEED_TABLE,
  SliderCurveMode,
  SliderPanelMode,
  SliderPresetAnchor,
  SliderSnapMode,
  SliderSpeedPreset,
  sliderNormToValue,
  stepInertiaMomentum,
  stepRotaryVernierAngle,
  subscribeGlobalSliderPrefs,
  subscribeMobileUiActive,
  valueToSliderNorm,
} from '../engine/smartSlider';

export interface SmartSliderWorkbenchProps {
  open: boolean;
  anchorEl: HTMLElement | null;
  title: string;
  unit?: string;
  value: number;
  effMin: number;
  effMax: number;
  effStep: number;
  integer?: boolean;
  minValid?: number;
  maxValid?: number;
  speedPreset: SliderSpeedPreset;
  snapMode: SliderSnapMode;
  curveMode: SliderCurveMode;
  inertiaEnabled: boolean;
  presets?: ReadonlyArray<SliderPresetAnchor>;
  onChangeSpeed: (next: SliderSpeedPreset) => void;
  onChangeSnap: (next: SliderSnapMode) => void;
  onChangeCurve: (next: SliderCurveMode) => void;
  onChangeInertia: (next: boolean) => void;
  onChangeValue: (next: number) => void;
  onClose: () => void;
  requestedPanelMode?: SliderPanelMode | null;
}

export const SmartSliderWorkbench: React.FC<SmartSliderWorkbenchProps> = ({
  open,
  anchorEl,
  title,
  unit,
  value,
  effMin,
  effMax,
  effStep,
  integer = false,
  minValid,
  maxValid,
  speedPreset,
  snapMode,
  curveMode,
  inertiaEnabled,
  presets,
  onChangeSpeed,
  onChangeSnap,
  onChangeCurve,
  onChangeInertia,
  onChangeValue,
  onClose,
  requestedPanelMode = null,
}) => {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const rulerRef = useRef<HTMLDivElement | null>(null);
  const padRef = useRef<HTMLDivElement | null>(null);
  const dialRef = useRef<SVGSVGElement | null>(null);
  const shuttleRef = useRef<HTMLDivElement | null>(null);

  const [globalPrefs, setGlobalPrefs] = useState(getGlobalSliderPrefs);
  useEffect(() => subscribeGlobalSliderPrefs(() => setGlobalPrefs(getGlobalSliderPrefs())), []);
  const [mobileUi, setMobileUi] = useState(isMobileUiActive);
  useEffect(() => subscribeMobileUiActive(() => setMobileUi(isMobileUiActive())), []);

  const [panelMode, setPanelMode] = useState<SliderPanelMode>(
    () => requestedPanelMode ?? globalPrefs.defaultPanelMode,
  );
  const [transparentPinned, setTransparentPinned] = useState(false);
  const [transparentDock, setTransparentDock] = useState<'bottom' | 'top'>('bottom');
  const [transparentOffset, setTransparentOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });

  const [baselineA, setBaselineA] = useState<number>(value);
  const [compareB, setCompareB] = useState<number | null>(null);
  const [historyTrail, setHistoryTrail] = useState<number[]>([value]);
  const [exprText, setExprText] = useState<string>('');
  const [exprError, setExprError] = useState(false);
  const [exprUnlocked, setExprUnlocked] = useState(false);
  const exprInputRef = useRef<HTMLInputElement | null>(null);
  const isExprLocked = shouldLockNumericKeyboard(mobileUi, undefined, exprUnlocked);

  // Zoomed sub-window on the ruler (multi-order magnification)
  const [winMin, setWinMin] = useState<number>(effMin);
  const [winMax, setWinMax] = useState<number>(effMax);
  useEffect(() => {
    setWinMin(effMin);
    setWinMax(effMax);
  }, [effMin, effMax]);

  // Live telemetry HUD during pointer interaction
  const [activeGearTag, setActiveGearTag] = useState<string>('待机');
  const [dialAngleDeg, setDialAngleDeg] = useState<number>(0);
  const [padCursor, setPadCursor] = useState<{ x: number; y: number } | null>(null);
  const [shuttleDeflect, setShuttleDeflect] = useState<number>(0);

  // LFO Harmonic Auto-Modulator state
  const [lfoActive, setLfoActive] = useState(false);
  const [lfoWave, setLfoWave] = useState<LfoWaveform>('sine');
  const [lfoHz, setLfoHz] = useState(0.45);
  const [lfoDepthPct, setLfoDepthPct] = useState(25);
  const lfoCenterRef = useRef(value);
  const lfoPhaseRef = useRef(0);

  // Portal coordinates clamped cleanly to viewport
  const [coords, setCoords] = useState<{ left: number; top: number }>({ left: 16, top: 16 });
  useEffect(() => {
    if (!open || !anchorEl) return;
    const updatePos = () => {
      const rect = anchorEl.getBoundingClientRect();
      const panelW = 356;
      const panelH = Math.min(window.innerHeight - 24, 540);
      let left = rect.left + rect.width * 0.5 - panelW * 0.5;
      left = clampNum(left, 10, Math.max(10, window.innerWidth - panelW - 10));
      let top = rect.top - panelH - 8;
      if (top < 10) {
        top = rect.bottom + 8;
      }
      if (top + panelH > window.innerHeight - 10) {
        top = Math.max(10, window.innerHeight - panelH - 10);
      }
      setCoords({ left, top });
    };
    updatePos();
    window.addEventListener('resize', updatePos);
    return () => window.removeEventListener('resize', updatePos);
  }, [open, anchorEl]);

  useEffect(() => {
    if (open) {
      setPanelMode(requestedPanelMode ?? globalPrefs.defaultPanelMode);
      setTransparentOffset({ x: 0, y: 0 });
      setBaselineA(value);
      setCompareB(null);
      setHistoryTrail((prev) => pushRecentSliderValue(prev, value, 6));
      setExprText('');
      setExprError(false);
      setExprUnlocked(false);
    } else {
      setLfoActive(false);
      setExprUnlocked(false);
    }
    // Only reset baseline when opening popover
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, requestedPanelMode]);

  // Outside click / Escape dismissal (pinned transparent mode allows orbiting 3D canvas freely)
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    const onDown = (e: MouseEvent) => {
      if (panelMode === 'transparent' && transparentPinned) return;
      const target = e.target as Node | null;
      if (
        target &&
        panelRef.current &&
        !panelRef.current.contains(target) &&
        (!anchorEl || !anchorEl.contains(target))
      ) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('mousedown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('mousedown', onDown);
    };
  }, [open, anchorEl, onClose, panelMode, transparentPinned]);

  const detents = useMemo(
    () => generateSmartFixedDetents(effMin, effMax, curveMode, integer, presets),
    [curveMode, effMax, effMin, integer, presets],
  );

  const ticks = useMemo(
    () => generateZoomableRulerTicks(winMin, winMax, curveMode, integer),
    [curveMode, integer, winMax, winMin],
  );

  const speedMult = SLIDER_SPEED_TABLE[speedPreset].mult;
  const currentNorm = valueToSliderNorm(value, winMin, winMax, curveMode);

  const commitValue = (rawVal: number, recordTrail = false) => {
    const snapped = applySliderSnap(rawVal, snapMode, {
      winMin,
      winMax,
      curve: curveMode,
      step: effStep,
      integer,
      minValid,
      maxValid,
      detents,
    });
    onChangeValue(snapped);
    if (recordTrail) {
      setHistoryTrail((prev) => pushRecentSliderValue(prev, snapped, 6));
    }
    return snapped;
  };

  // Inertia coasting RAF ref
  const inertiaRafRef = useRef<number | null>(null);
  const stopInertia = () => {
    if (inertiaRafRef.current !== null) {
      cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = null;
    }
  };
  useEffect(() => () => stopInertia(), []);

  // LFO Harmonic Auto-Modulator RAF
  useEffect(() => {
    if (!lfoActive || !open) return;
    lfoCenterRef.current = value;
    let lastTs = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      lfoPhaseRef.current += dt * lfoHz;
      const span = Math.max(
        effStep * 2,
        ((winMax - winMin) * lfoDepthPct) / 100,
      );
      const next = evaluateLfoWaveform(
        lfoCenterRef.current,
        curveMode === 'log'
          ? lfoCenterRef.current * (lfoDepthPct / 100) * 1.6
          : span,
        lfoPhaseRef.current,
        lfoWave,
        effMin,
        effMax,
        integer,
      );
      onChangeValue(next);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // Intentionally exclude `value` so center anchor stays fixed during oscillation
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lfoActive, open, lfoHz, lfoDepthPct, lfoWave, curveMode, effMin, effMax, winMin, winMax, integer]);

  // Spring Shuttle continuous hold/deflection RAF
  useEffect(() => {
    if (!open || Math.abs(shuttleDeflect) < 0.02) return;
    const holdStart = performance.now();
    let lastTs = holdStart;
    let normAccum = valueToSliderNorm(value, winMin, winMax, curveMode);
    let rafId = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const holdSec = (now - holdStart) / 1000;
      const ratePerSec = computeShuttleAccelerationRate(shuttleDeflect, holdSec, speedMult);
      normAccum = clampNum(normAccum + ratePerSec * dt, 0, 1);
      const raw = sliderNormToValue(normAccum, winMin, winMax, curveMode);
      commitValue(raw, false);
      setActiveGearTag(`推杆 ${ratePerSec >= 0 ? '+' : ''}${(ratePerSec * 100).toFixed(0)}%/s`);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, shuttleDeflect, speedMult, winMin, winMax, curveMode]);

  if (!open || typeof document === 'undefined') return null;

  // --- Interaction Handlers ---
  const handleRulerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    stopInertia();
    setLfoActive(false);
    const el = rulerRef.current;
    if (!el) return;
    el.setPointerCapture(e.pointerId);
    const rect = el.getBoundingClientRect();

    // Tap jump initially to pointer X if user clicked track
    const tapNorm = clampNum((e.clientX - rect.left) / Math.max(24, rect.width), 0, 1);
    let normPos = tapNorm;
    let lastVal = commitValue(sliderNormToValue(normPos, winMin, winMax, curveMode), false);

    const startY = e.clientY;
    let lastX = e.clientX;
    let lastTs = performance.now();
    let lastVelNorm = 0;

    const onMove = (mv: PointerEvent) => {
      const now = performance.now();
      const dt = Math.max(0.004, (now - lastTs) / 1000);
      const dx = mv.clientX - lastX;
      const dy = mv.clientY - startY;
      lastX = mv.clientX;
      lastTs = now;

      const stepRes = computeAdaptiveDragStep({
        currentNorm: normPos,
        dxPx: dx,
        dyPx: dy,
        trackWidthPx: rect.width,
        dtSec: dt,
        speedMult,
        adaptiveAccel: globalPrefs.adaptiveAccelEnabled,
        accelSensitivity: globalPrefs.accelSensitivity,
        verticalFineGear: globalPrefs.verticalFineGearEnabled,
      });
      normPos = stepRes.nextNorm;
      lastVelNorm = (dx / Math.max(24, rect.width)) * stepRes.effectiveGain / dt;
      setActiveGearTag(stepRes.gearTag);
      lastVal = commitValue(sliderNormToValue(normPos, winMin, winMax, curveMode), false);
    };

    const onUp = (upEv: PointerEvent) => {
      try {
        el.releasePointerCapture(upEv.pointerId);
      } catch {
        // Ignore
      }
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);

      if (inertiaEnabled && Math.abs(lastVelNorm) > 0.35) {
        let coastNorm = normPos;
        let vel = clampNum(lastVelNorm, -4.5, 4.5);
        let prevTs = performance.now();
        const coast = (now: number) => {
          const dt = (now - prevTs) / 1000;
          prevTs = now;
          const res = stepInertiaMomentum(coastNorm, vel, dt, 6.2);
          coastNorm = res.nextNorm;
          vel = res.nextVelocity;
          const raw = sliderNormToValue(coastNorm, winMin, winMax, curveMode);
          lastVal = commitValue(raw, !res.active);
          if (res.active) {
            setActiveGearTag('惯性滑行');
            inertiaRafRef.current = requestAnimationFrame(coast);
          } else {
            setActiveGearTag('待机');
            inertiaRafRef.current = null;
          }
        };
        inertiaRafRef.current = requestAnimationFrame(coast);
      } else {
        setHistoryTrail((prev) => pushRecentSliderValue(prev, lastVal, 6));
        setActiveGearTag('待机');
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const handlePadPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    stopInertia();
    setLfoActive(false);
    const el = padRef.current;
    if (!el) return;
    el.setPointerCapture(e.pointerId);
    const rect = el.getBoundingClientRect();
    let normPos = currentNorm;
    let lastX = e.clientX;
    let lastVal = value;

    const updateFromEv = (pt: PointerEvent) => {
      const rx = clampNum((pt.clientX - rect.left) / Math.max(10, rect.width), 0, 1);
      const ry = clampNum((pt.clientY - rect.top) / Math.max(10, rect.height), 0, 1);
      setPadCursor({ x: rx, y: ry });
      // Top = coarse fast (3.5x), Bottom = extreme micro (0.015x)
      const yGain = Math.pow(1 - ry, 2.2) * 3.5 + 0.015;
      const dx = pt.clientX - lastX;
      lastX = pt.clientX;
      normPos = clampNum(normPos + (dx / Math.max(24, rect.width)) * yGain * speedMult, 0, 1);
      setActiveGearTag(`2D ${Number((yGain * speedMult).toFixed(2))}×`);
      lastVal = commitValue(sliderNormToValue(normPos, winMin, winMax, curveMode), false);
    };

    const onUp = (upEv: PointerEvent) => {
      try {
        el.releasePointerCapture(upEv.pointerId);
      } catch {
        // Ignore
      }
      setPadCursor(null);
      setActiveGearTag('待机');
      setHistoryTrail((prev) => pushRecentSliderValue(prev, lastVal, 6));
      window.removeEventListener('pointermove', updateFromEv);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', updateFromEv);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const handleDialPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.preventDefault();
    stopInertia();
    setLfoActive(false);
    const svg = dialRef.current;
    if (!svg) return;
    svg.setPointerCapture(e.pointerId);
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = Math.max(10, rect.width * 0.5);

    let prevAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
    let normPos = currentNorm;
    let accumDeg = dialAngleDeg;
    let lastVal = value;

    const onMove = (mv: PointerEvent) => {
      const angle = Math.atan2(mv.clientY - cy, mv.clientX - cx);
      let dTheta = angle - prevAngle;
      if (dTheta > Math.PI) dTheta -= Math.PI * 2;
      if (dTheta < -Math.PI) dTheta += Math.PI * 2;
      prevAngle = angle;

      const radRatio = clampNum(Math.hypot(mv.clientX - cx, mv.clientY - cy) / maxR, 0.12, 1.0);
      const dNorm = stepRotaryVernierAngle(dTheta, radRatio, speedMult);
      normPos = clampNum(normPos + dNorm, 0, 1);
      accumDeg += (dTheta * 180) / Math.PI;
      setDialAngleDeg(accumDeg);
      setActiveGearTag(radRatio > 0.68 ? '游标外环·精调' : '游标内环·快扫');
      lastVal = commitValue(sliderNormToValue(normPos, winMin, winMax, curveMode), false);
    };

    const onUp = (upEv: PointerEvent) => {
      try {
        svg.releasePointerCapture(upEv.pointerId);
      } catch {
        // Ignore
      }
      setActiveGearTag('待机');
      setHistoryTrail((prev) => pushRecentSliderValue(prev, lastVal, 6));
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const handleShuttlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    stopInertia();
    setLfoActive(false);
    const el = shuttleRef.current;
    if (!el) return;
    el.setPointerCapture(e.pointerId);
    const rect = el.getBoundingClientRect();

    const updateDeflect = (pt: PointerEvent) => {
      const def = clampNum(((pt.clientX - rect.left) / Math.max(20, rect.width)) * 2 - 1, -1, 1);
      setShuttleDeflect(def);
    };
    updateDeflect(e.nativeEvent);

    const onUp = (upEv: PointerEvent) => {
      try {
        el.releasePointerCapture(upEv.pointerId);
      } catch {
        // Ignore
      }
      setShuttleDeflect(0);
      setActiveGearTag('待机');
      window.removeEventListener('pointermove', updateDeflect);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', updateDeflect);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const applyZoom = (factor: number) => {
    const next = computeZoomedWindow(value, effMin, effMax, winMin, winMax, factor, curveMode);
    setWinMin(next.winMin);
    setWinMax(next.winMax);
  };

  const handleApplyExpression = () => {
    const res = evaluateSmartMathInput(exprText, value, {
      integer,
      minValid,
      maxValid,
    });
    if (res === null) {
      setExprError(true);
      return;
    }
    setExprError(false);
    setExprText('');
    const committed = commitValue(res, true);
    if (committed < winMin || committed > winMax) {
      setWinMin(effMin);
      setWinMax(effMax);
    }
  };

  const isZoomed =
    Math.abs(winMin - effMin) > Math.max(1e-9, Math.abs(effMax - effMin) * 0.002) ||
    Math.abs(winMax - effMax) > Math.max(1e-9, Math.abs(effMax - effMin) * 0.002);

  const baselineNorm = valueToSliderNorm(baselineA, winMin, winMax, curveMode);
  const precisionValueStr = formatPrecisionSmartNumber(value, integer);
  const deltaReadoutStr = formatSliderDeltaReadout(value, baselineA, integer);

  const handleTransparentDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input, select')) return;
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = transparentOffset.x;
    const origY = transparentOffset.y;
    const onMove = (mv: PointerEvent) => {
      setTransparentOffset({
        x: clampNum(origX + (mv.clientX - startX), -window.innerWidth * 0.4, window.innerWidth * 0.4),
        y: clampNum(origY + (mv.clientY - startY), -window.innerHeight * 0.7, window.innerHeight * 0.7),
      });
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

  if (panelMode === 'transparent') {
    return createPortal(
      <div
        ref={panelRef}
        data-testid="smart-slider-transparent-overlay"
        onPointerDown={(e) => e.stopPropagation()}
        style={{
          transform: `translate(calc(-50% + ${transparentOffset.x}px), ${transparentOffset.y}px)`,
        }}
        className={`fixed left-1/2 z-92 w-[min(780px,calc(100vw-24px))] ${
          transparentDock === 'bottom' ? 'bottom-3' : 'top-12'
        } rounded-sm border border-cyan-400/45 bg-[#030712]/30 backdrop-blur-[2px] shadow-[0_8px_32px_rgba(0,0,0,0.42)] text-slate-100 select-none [text-shadow:0_1px_4px_rgba(0,0,0,0.95)]`}
      >
        {/* Translucent Precision Telemetry Header (Draggable Strip) */}
        <div
          onPointerDown={handleTransparentDragStart}
          className="px-2.5 py-1.5 border-b border-cyan-400/25 bg-[#050b18]/35 flex flex-wrap items-center justify-between gap-2 cursor-move"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Move className="w-3 h-3 text-cyan-400/80 shrink-0" />
            <span className="text-[11px] font-semibold text-white truncate max-w-[160px]">
              {title || '实时参数透视'}
            </span>
            <span
              data-testid="transparent-slider-precision-value"
              className="px-1.5 py-0.5 rounded-xs border border-cyan-400/50 bg-[#020611]/55 font-mono-tabular text-[12.5px] font-semibold text-cyan-200"
            >
              {precisionValueStr}
              {unit ?? ''}
            </span>
            <span className="font-mono-tabular text-[10px] text-slate-300">
              {(currentNorm * 100).toFixed(2)}%
            </span>
            <span className="font-mono-tabular text-[10px] text-amber-200/95">
              {deltaReadoutStr}
            </span>
            <span className="px-1 py-0.2 rounded-xs border border-slate-600/50 bg-[#050a14]/45 font-mono-tabular text-[9.5px] text-sky-300">
              {activeGearTag} · {SLIDER_SNAP_LABELS[snapMode].badge}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              tabIndex={-1}
              title="钉住透视条，方便拖拽/旋转3D视角实时对比效果"
              onClick={() => setTransparentPinned((p) => !p)}
              className={`h-5 px-1.5 rounded-xs border text-[9.5px] flex items-center gap-0.5 cursor-pointer transition-colors ${
                transparentPinned
                  ? 'border-amber-400 bg-amber-950/60 text-amber-200'
                  : 'border-slate-600/60 bg-[#050a14]/50 text-slate-300 hover:border-amber-400/70'
              }`}
            >
              <Pin className="w-2.5 h-2.5" />
              <span>{transparentPinned ? '已钉住' : '钉住'}</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              title="切换顶栏/底栏停靠位置"
              onClick={() => {
                setTransparentOffset({ x: 0, y: 0 });
                setTransparentDock((d) => (d === 'bottom' ? 'top' : 'bottom'));
              }}
              className="h-5 px-1.5 rounded-xs border border-slate-600/60 bg-[#050a14]/50 hover:border-cyan-400 text-[9.5px] text-slate-200 flex items-center gap-0.5 cursor-pointer"
            >
              <ArrowUpDown className="w-2.5 h-2.5 text-cyan-300" />
              <span>{transparentDock === 'bottom' ? '移顶' : '移底'}</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              title={`A/B 对比切换 (基准 A=${formatPrecisionSmartNumber(baselineA, integer)})`}
              onClick={() => {
                if (compareB === null) {
                  setCompareB(value);
                  commitValue(baselineA, false);
                } else {
                  const prev = value;
                  commitValue(compareB, false);
                  setCompareB(prev);
                }
              }}
              className="h-5 px-1.5 rounded-xs border border-slate-600/60 bg-[#050a14]/50 hover:border-cyan-400 text-[9.5px] font-mono-tabular text-slate-200 flex items-center gap-0.5 cursor-pointer"
            >
              <ArrowLeftRight className="w-2.5 h-2.5 text-cyan-400" />
              <span>A↔B</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              title={`重置回打开前数值 (${formatPrecisionSmartNumber(baselineA, integer)})`}
              onClick={() => commitValue(baselineA, true)}
              className="h-5 px-1.5 rounded-xs border border-slate-600/60 bg-[#050a14]/50 hover:border-amber-400 text-[9.5px] text-slate-200 flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              title="切换到完整智能滑块工作台"
              onClick={() => setPanelMode('workbench')}
              className="h-5 px-1.5 rounded-xs border border-cyan-500/60 bg-cyan-950/55 hover:bg-cyan-900/70 text-[9.5px] text-cyan-200 flex items-center gap-1 cursor-pointer"
            >
              <SlidersHorizontal className="w-2.5 h-2.5" />
              <span>工作台</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={onClose}
              aria-label="关闭透明微调层"
              className="w-5 h-5 rounded-xs border border-slate-600/60 bg-[#050a14]/50 hover:border-slate-400 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Interactive Translucent Precision Number-Line Track */}
        <div className="px-2.5 pt-2 pb-1.5 space-y-1.5">
          <div
            ref={rulerRef}
            onPointerDown={(e) => {
              e.stopPropagation();
              handleRulerPointerDown(e);
            }}
            onWheel={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (e.ctrlKey || e.shiftKey) {
                applyZoom(e.deltaY < 0 ? 0.5 : 2.0);
              } else {
                const dir = e.deltaY < 0 ? 1 : -1;
                const next = nudgeByMagnitudePlace(value, dir, 'fine_unit', effStep, {
                  integer,
                  minValid,
                  maxValid,
                });
                commitValue(next, true);
              }
            }}
            className="relative h-9 rounded-xs border border-cyan-400/35 bg-[#020611]/25 cursor-ew-resize touch-none overflow-hidden"
          >
            {/* Subtle luminous progress veil */}
            <div
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-sky-500/10 via-cyan-400/18 to-cyan-300/28 pointer-events-none"
              style={{ width: `${currentNorm * 100}%` }}
            />

            {/* Baseline A reference hairline */}
            <div
              style={{ left: `${baselineNorm * 100}%` }}
              title={`初始基准 A=${formatPrecisionSmartNumber(baselineA, integer)}`}
              className="absolute top-0 bottom-0 -translate-x-1/2 w-px border-l border-dashed border-amber-300/75 pointer-events-none"
            />

            {/* Ruler major & minor ticks */}
            {ticks.map((tk, i) => (
              <div
                key={`${tk.norm}-${i}`}
                style={{ left: `${tk.norm * 100}%` }}
                className="absolute top-0 bottom-0 pointer-events-none"
              >
                <div
                  className={`w-px ${
                    tk.major ? 'h-3 bg-cyan-200/75' : 'h-1.5 bg-slate-300/45'
                  }`}
                />
                {tk.label && (
                  <span className="absolute bottom-0.5 -translate-x-1/2 text-[8.5px] font-mono-tabular text-slate-200/90 whitespace-nowrap">
                    {tk.label}
                  </span>
                )}
              </div>
            ))}

            {/* Fixed magnetic anchor pins */}
            {detents.map((d) => {
              if (d.value < winMin || d.value > winMax) return null;
              const n = valueToSliderNorm(d.value, winMin, winMax, curveMode);
              return (
                <div
                  key={`t-pin-${d.value}`}
                  style={{ left: `${n * 100}%` }}
                  className="absolute top-2.5 -translate-x-1/2 w-1.5 h-1.5 rotate-45 bg-amber-400/90 border border-[#020611] pointer-events-none"
                />
              );
            })}

            {/* Current Needle Thumb */}
            <div
              style={{ left: `${currentNorm * 100}%` }}
              className="absolute top-0 bottom-0 -translate-x-1/2 w-0.5 bg-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.95)] pointer-events-none"
            >
              <div className="w-2.5 h-2.5 -ml-1 rounded-xs bg-cyan-300 border border-[#020611]" />
            </div>
          </div>

          {/* Ultra-Compact Speed + Snap + Curve + Zoom + Stepper Grid */}
          <div className="space-y-1 text-[9.5px]">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
              <div className="grid grid-cols-5 gap-0.5">
                {(Object.keys(SLIDER_SPEED_TABLE) as SliderSpeedPreset[]).map((key) => {
                  const active = speedPreset === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      tabIndex={-1}
                      onClick={() => onChangeSpeed(key)}
                      className={`h-5 px-1 rounded-xs border font-mono-tabular cursor-pointer ${
                        active
                          ? 'border-sky-400 bg-sky-950/75 text-sky-200'
                          : 'border-slate-700/60 bg-[#050a14]/45 text-slate-300 hover:text-white'
                      }`}
                    >
                      {SLIDER_SPEED_TABLE[key].shortLabel}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-4 gap-0.5">
                {(['free', 'integer', 'detents', '125'] as SliderSnapMode[]).map((mode) => {
                  const active = snapMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      tabIndex={-1}
                      onClick={() => {
                        onChangeSnap(mode);
                        const snapped = applySliderSnap(value, mode, {
                          winMin,
                          winMax,
                          curve: curveMode,
                          step: effStep,
                          integer,
                          minValid,
                          maxValid,
                          detents,
                        });
                        onChangeValue(snapped);
                      }}
                      title={SLIDER_SNAP_LABELS[mode].label}
                      className={`h-5 px-1 rounded-xs border font-mono-tabular cursor-pointer ${
                        active
                          ? 'border-amber-400 bg-amber-950/75 text-amber-200'
                          : 'border-slate-700/60 bg-[#050a14]/45 text-slate-300 hover:text-white'
                      }`}
                    >
                      {SLIDER_SNAP_LABELS[mode].badge}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-0.5">
                {(['linear', 'log', 'scurve'] as SliderCurveMode[]).map((c) => {
                  const disabled = c === 'log' && effMin <= 0;
                  const active = curveMode === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      tabIndex={-1}
                      disabled={disabled}
                      onClick={() => onChangeCurve(c)}
                      className={`h-5 px-1 rounded-xs border cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                        active
                          ? 'border-cyan-400 bg-cyan-950/70 text-cyan-200'
                          : 'border-slate-700/60 bg-[#050a14]/45 text-slate-300 hover:text-white'
                      }`}
                    >
                      {SLIDER_CURVE_LABELS[c]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={`grid ${isZoomed ? 'grid-cols-5' : 'grid-cols-4'} gap-1 font-mono-tabular`}>
              <button
                type="button"
                tabIndex={-1}
                title="放大视野 ÷5"
                onClick={() => applyZoom(0.2)}
                className="h-5 px-1 rounded-xs border border-slate-700/60 bg-[#050a14]/45 hover:border-cyan-400 text-cyan-300 flex items-center justify-center gap-0.5 cursor-pointer"
              >
                <ZoomIn className="w-2.5 h-2.5" />
                <span>÷5</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                title="扩大视野 ×5"
                onClick={() => applyZoom(5)}
                className="h-5 px-1 rounded-xs border border-slate-700/60 bg-[#050a14]/45 hover:border-sky-400 text-sky-300 flex items-center justify-center gap-0.5 cursor-pointer"
              >
                <ZoomOut className="w-2.5 h-2.5" />
              </button>
              {isZoomed && (
                <button
                  type="button"
                  tabIndex={-1}
                  title="重置数轴全量程"
                  onClick={() => {
                    setWinMin(effMin);
                    setWinMax(effMax);
                  }}
                  className="h-5 px-1 rounded-xs border border-slate-700/60 bg-[#050a14]/45 hover:border-amber-400 text-amber-300 flex items-center justify-center cursor-pointer"
                >
                  <Maximize2 className="w-2.5 h-2.5" />
                </button>
              )}
              <button
                type="button"
                tabIndex={-1}
                onClick={() =>
                  commitValue(
                    nudgeByMagnitudePlace(value, -1, 'fine_unit', effStep, {
                      integer,
                      minValid,
                      maxValid,
                    }),
                    true,
                  )
                }
                className="h-5 px-1 rounded-xs border border-slate-700/60 bg-[#050a14]/45 hover:border-cyan-400 text-slate-200 cursor-pointer"
              >
                -1Δ
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={() =>
                  commitValue(
                    nudgeByMagnitudePlace(value, 1, 'fine_unit', effStep, {
                      integer,
                      minValid,
                      maxValid,
                    }),
                    true,
                  )
                }
                className="h-5 px-1 rounded-xs border border-slate-700/60 bg-[#050a14]/45 hover:border-cyan-400 text-slate-200 cursor-pointer"
              >
                +1Δ
              </button>
            </div>
          </div>

          {detents.length > 0 && (
            <div className="space-y-1 pt-0.5 text-[9px]">
              <div className="flex items-center justify-between gap-2 text-slate-400">
                <span className="flex items-center gap-0.5 shrink-0">
                  <Anchor className="w-2.5 h-2.5 text-amber-400/80" />
                  <span>固定锚点</span>
                </span>
                <span className="text-[8.5px] truncate">
                  数轴域 [{formatCompactSmartNumber(winMin, integer)} ~ {formatCompactSmartNumber(winMax, integer)}] · 上下拉离显微调
                </span>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-1">
                {detents.slice(0, 7).map((d) => {
                  const active =
                    Math.abs(value - d.value) <=
                    Math.max(1e-9, Math.abs(d.value) * 0.015);
                  return (
                    <button
                      key={`tr-anchor-${d.value}`}
                      type="button"
                      tabIndex={-1}
                      onClick={() => {
                        setLfoActive(false);
                        onChangeValue(d.value);
                        setHistoryTrail((prev) => pushRecentSliderValue(prev, d.value, 6));
                      }}
                      className={`h-4.5 px-1 rounded-xs border font-mono-tabular cursor-pointer truncate ${
                        active
                          ? 'border-amber-400 bg-amber-950/75 text-amber-200'
                          : 'border-slate-700/60 bg-[#050a14]/45 text-slate-300 hover:border-amber-400/70'
                      }`}
                    >
                      {d.label ?? formatCompactSmartNumber(d.value, integer)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>,
      document.body,
    );
  }

  return createPortal(
    <div
      ref={panelRef}
      data-testid="smart-slider-workbench"
      style={{ left: `${coords.left}px`, top: `${coords.top}px` }}
      className="fixed z-90 w-[356px] max-w-[calc(100vw-20px)] max-h-[calc(100vh-20px)] overflow-y-auto rounded-sm border border-cyan-500/45 bg-[#070b14]/98 shadow-2xl shadow-black/80 text-slate-200 select-none backdrop-blur-md"
    >
      {/* Header */}
      <div className="px-2.5 py-1.5 border-b border-slate-800 bg-[#0b1120] flex items-center justify-between gap-2">
        <div className="min-w-0 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-white truncate">
              {title || '智能参数滑块'}
            </div>
            <div className="text-[9.5px] font-mono-tabular text-cyan-300 flex items-center gap-1.5">
              <span>
                {formatPrecisionSmartNumber(value, integer)}
                {unit ?? ''}
              </span>
              <span className="text-slate-500">·</span>
              <span className="text-amber-300">{activeGearTag}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            data-testid="switch-to-transparent-slider"
            title="切换为透明实时透视微调层，无遮挡观察3D画面变化"
            onClick={() => setPanelMode('transparent')}
            className="h-5 px-1.5 rounded-xs border border-cyan-500/60 bg-cyan-950/60 hover:bg-cyan-900/75 text-[9.5px] text-cyan-200 flex items-center gap-1 cursor-pointer"
          >
            <Eye className="w-2.5 h-2.5 text-cyan-300" />
            <span>透明透视</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            title={`A/B 对比切换 (基准 A=${formatCompactSmartNumber(baselineA, integer)})`}
            onClick={() => {
              if (compareB === null) {
                setCompareB(value);
                commitValue(baselineA, false);
              } else {
                const prev = value;
                commitValue(compareB, false);
                setCompareB(prev);
              }
            }}
            className="h-5 px-1.5 rounded-xs border border-slate-700 bg-[#080d19] hover:border-cyan-400 text-[9.5px] font-mono-tabular text-slate-300 flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeftRight className="w-2.5 h-2.5 text-cyan-400" />
            <span>A↔B</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            title={`重置回打开前数值 (${formatCompactSmartNumber(baselineA, integer)})`}
            onClick={() => commitValue(baselineA, true)}
            className="h-5 px-1.5 rounded-xs border border-slate-700 bg-[#080d19] hover:border-amber-400 text-[9.5px] text-slate-300 flex items-center gap-0.5 cursor-pointer"
          >
            <RotateCcw className="w-2.5 h-2.5" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={onClose}
            aria-label="关闭智能滑块"
            className="w-5 h-5 rounded-xs border border-slate-700 bg-[#080d19] hover:border-slate-500 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div className="p-2.5 space-y-2.5 text-[10px]">
        {/* Speed Multiplier + Curve + Inertia Row */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-1">
            <span className="flex items-center gap-1 text-slate-400">
              <Gauge className="w-3 h-3 text-sky-400" />
              <span>滑块速度档位</span>
            </span>
            <div className="flex items-center gap-0.5">
              {(Object.keys(SLIDER_SPEED_TABLE) as SliderSpeedPreset[]).map((key) => {
                const active = speedPreset === key;
                return (
                  <button
                    key={key}
                    type="button"
                    tabIndex={-1}
                    onClick={() => onChangeSpeed(key)}
                    title={SLIDER_SPEED_TABLE[key].label}
                    className={`h-5 px-1.5 rounded-xs border font-mono-tabular text-[9px] cursor-pointer transition-colors ${
                      active
                        ? 'border-sky-400 bg-sky-950/80 text-sky-200'
                        : 'border-slate-800 bg-[#0c1220] text-slate-400 hover:text-white'
                    }`}
                  >
                    {SLIDER_SPEED_TABLE[key].shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-1">
            <div className="flex items-center gap-0.5">
              {(['linear', 'log', 'scurve'] as SliderCurveMode[]).map((c) => {
                const disabled = c === 'log' && effMin <= 0;
                const active = curveMode === c;
                return (
                  <button
                    key={c}
                    type="button"
                    tabIndex={-1}
                    disabled={disabled}
                    onClick={() => onChangeCurve(c)}
                    className={`h-5 px-1.5 rounded-xs border text-[9px] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                      active
                        ? 'border-cyan-400 bg-cyan-950/75 text-cyan-200'
                        : 'border-slate-800 bg-[#0c1220] text-slate-400 hover:text-white'
                    }`}
                  >
                    {SLIDER_CURVE_LABELS[c]}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                tabIndex={-1}
                onClick={() => onChangeInertia(!inertiaEnabled)}
                className={`h-5 px-1.5 rounded-xs border text-[9px] cursor-pointer ${
                  inertiaEnabled
                    ? 'border-emerald-500/70 bg-emerald-950/60 text-emerald-200'
                    : 'border-slate-800 bg-[#0c1220] text-slate-400'
                }`}
              >
                惯性{inertiaEnabled ? '开' : '关'}
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setLfoActive((prev) => !prev)}
                className={`h-5 px-1.5 rounded-xs border text-[9px] flex items-center gap-1 cursor-pointer ${
                  lfoActive
                    ? 'border-amber-400 bg-amber-950/70 text-amber-200'
                    : 'border-slate-800 bg-[#0c1220] text-slate-400 hover:text-white'
                }`}
              >
                <Activity className="w-2.5 h-2.5" />
                <span>LFO</span>
              </button>
            </div>
          </div>
        </div>

        {/* Section 1: Zoomable Multi-Scale Continuous Number Line */}
        <div className="rounded-xs border border-slate-800 bg-[#0b111e] p-2 space-y-1.5">
          <div className="flex items-center justify-between gap-1 text-[9.5px]">
            <span className="font-mono-tabular text-slate-400 truncate">
              数轴域 [{formatCompactSmartNumber(winMin, integer)} ~ {formatCompactSmartNumber(winMax, integer)}]
            </span>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                tabIndex={-1}
                title="放大数轴视野 ÷5 (显微精调)"
                onClick={() => applyZoom(0.2)}
                className="h-5 px-1.5 rounded-xs border border-slate-700 bg-[#070b14] hover:border-cyan-400 text-cyan-300 flex items-center gap-0.5 cursor-pointer"
              >
                <ZoomIn className="w-2.5 h-2.5" />
                <span>放大</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                title="缩小数轴视野 ×5 (扩大尺度)"
                onClick={() => applyZoom(5)}
                className="h-5 px-1.5 rounded-xs border border-slate-700 bg-[#070b14] hover:border-sky-400 text-sky-300 flex items-center gap-0.5 cursor-pointer"
              >
                <ZoomOut className="w-2.5 h-2.5" />
              </button>
              {isZoomed && (
                <button
                  type="button"
                  tabIndex={-1}
                  title="重置到全量程数轴"
                  onClick={() => {
                    setWinMin(effMin);
                    setWinMax(effMax);
                  }}
                  className="h-5 px-1.5 rounded-xs border border-slate-700 bg-[#070b14] hover:border-amber-400 text-amber-300 flex items-center gap-0.5 cursor-pointer"
                >
                  <Maximize2 className="w-2.5 h-2.5" />
                </button>
              )}
            </div>
          </div>

          <div
            ref={rulerRef}
            onPointerDown={handleRulerPointerDown}
            onWheel={(e) => {
              e.preventDefault();
              if (e.ctrlKey || e.shiftKey) {
                applyZoom(e.deltaY < 0 ? 0.5 : 2.0);
              } else {
                const dir = e.deltaY < 0 ? 1 : -1;
                const next = nudgeByMagnitudePlace(value, dir, 'fine_unit', effStep, {
                  integer,
                  minValid,
                  maxValid,
                });
                commitValue(next, true);
              }
            }}
            className="relative h-12 rounded-xs border border-slate-700/90 bg-[#050810] cursor-ew-resize touch-none overflow-hidden"
          >
            {/* Active fill bar */}
            <div
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-sky-600/20 via-cyan-500/25 to-cyan-400/35 pointer-events-none"
              style={{ width: `${currentNorm * 100}%` }}
            />

            {/* Ruler major & minor ticks */}
            {ticks.map((tk, i) => (
              <div
                key={`${tk.norm}-${i}`}
                style={{ left: `${tk.norm * 100}%` }}
                className="absolute top-0 bottom-0 pointer-events-none"
              >
                <div
                  className={`w-px ${
                    tk.major ? 'h-3.5 bg-slate-500/80' : 'h-2 bg-slate-700/70'
                  }`}
                />
                {tk.label && (
                  <span className="absolute bottom-0.5 -translate-x-1/2 text-[8px] font-mono-tabular text-slate-400 whitespace-nowrap">
                    {tk.label}
                  </span>
                )}
              </div>
            ))}

            {/* Fixed magnetic anchor pins on ruler */}
            {detents.map((d) => {
              if (d.value < winMin || d.value > winMax) return null;
              const n = valueToSliderNorm(d.value, winMin, winMax, curveMode);
              return (
                <div
                  key={`pin-${d.value}`}
                  style={{ left: `${n * 100}%` }}
                  className="absolute top-4 -translate-x-1/2 w-1.5 h-1.5 rotate-45 bg-amber-400/80 border border-[#050810] pointer-events-none"
                />
              );
            })}

            {/* Current Thumb Needle */}
            <div
              style={{ left: `${currentNorm * 100}%` }}
              className="absolute top-0 bottom-0 -translate-x-1/2 w-0.5 bg-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.9)] pointer-events-none"
            >
              <div className="w-2.5 h-2.5 -ml-1 rounded-xs bg-cyan-400 border border-[#050810]" />
            </div>
          </div>

          <div className="text-[8.5px] text-slate-500 flex justify-between">
            <span>快甩 = 弹道加速 · 垂直上下拉离轨道 = 显微降档</span>
            <span>滚轮 = 微调 · Shift+滚轮 = 缩放</span>
          </div>
        </div>

        {/* Section 2: Snap Mode Selector + Fixed Anchor Pills */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-1">
            <span className="flex items-center gap-1 text-slate-400">
              <Magnet className="w-3 h-3 text-amber-400" />
              <span>吸附模式</span>
            </span>
            <div className="flex items-center gap-0.5">
              {(['free', 'integer', 'detents', '125'] as SliderSnapMode[]).map((mode) => {
                const active = snapMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    tabIndex={-1}
                    onClick={() => {
                      onChangeSnap(mode);
                      const snapped = applySliderSnap(value, mode, {
                        winMin,
                        winMax,
                        curve: curveMode,
                        step: effStep,
                        integer,
                        minValid,
                        maxValid,
                        detents,
                      });
                      onChangeValue(snapped);
                    }}
                    className={`h-5 px-1.5 rounded-xs border text-[9px] cursor-pointer ${
                      active
                        ? 'border-amber-400 bg-amber-950/75 text-amber-200'
                        : 'border-slate-800 bg-[#0c1220] text-slate-400 hover:text-white'
                    }`}
                  >
                    {SLIDER_SNAP_LABELS[mode].label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clickable Fixed Values Grid */}
          <div className="space-y-1">
            <span className="text-[9px] text-slate-500 flex items-center gap-0.5">
              <Anchor className="w-2.5 h-2.5 text-amber-400/80" />
              <span>固定值锚点</span>
            </span>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-1">
              {detents.map((d) => {
                const active =
                  Math.abs(value - d.value) <=
                  Math.max(1e-9, Math.abs(d.value) * 0.015);
                return (
                  <button
                    key={`anchor-${d.value}`}
                    type="button"
                    tabIndex={-1}
                    onClick={() => {
                      setLfoActive(false);
                      onChangeValue(d.value);
                      setHistoryTrail((prev) => pushRecentSliderValue(prev, d.value, 6));
                    }}
                    className={`h-5 px-1 rounded-xs border font-mono-tabular text-[9px] cursor-pointer truncate ${
                      active
                        ? 'border-amber-400 bg-amber-950/80 text-amber-200'
                        : 'border-slate-800 bg-[#0c1220] text-slate-300 hover:border-amber-500/70'
                    }`}
                  >
                    {d.label ?? formatCompactSmartNumber(d.value, integer)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Section 3: Spring-Loaded Acceleration Shuttle + Decade/Place Steppers */}
        <div className="rounded-xs border border-slate-800 bg-[#0b111e] p-2 space-y-1.5">
          <div className="flex items-center justify-between text-[9.5px] text-slate-400">
            <span>弹簧加速度摇杆 (左右推拉保持自动加速)</span>
            <span className="font-mono-tabular text-cyan-300">
              {shuttleDeflect === 0 ? '居中' : `${shuttleDeflect > 0 ? '+' : ''}${Math.round(shuttleDeflect * 100)}%`}
            </span>
          </div>
          <div
            ref={shuttleRef}
            onPointerDown={handleShuttlePointerDown}
            className="relative h-6 rounded-xs border border-slate-700 bg-[#050810] cursor-ew-resize touch-none flex items-center justify-between px-2 text-[9px] font-mono-tabular text-slate-500"
          >
            <span>◀◀ 减速</span>
            <span>●</span>
            <span>加速 ▶▶</span>
            <div
              style={{ left: `${(shuttleDeflect * 0.5 + 0.5) * 100}%` }}
              className={`absolute top-0.5 bottom-0.5 w-3 -ml-1.5 rounded-xs border pointer-events-none transition-colors ${
                Math.abs(shuttleDeflect) > 0.05
                  ? 'bg-cyan-400 border-white shadow-[0_0_8px_rgba(34,211,238,0.85)]'
                  : 'bg-slate-400 border-slate-900'
              }`}
            />
          </div>

          {/* Per-Magnitude & Precision Place Steppers */}
          <div className="grid grid-cols-7 gap-1 pt-0.5 font-mono-tabular text-[9px]">
            <button
              type="button"
              tabIndex={-1}
              onClick={() =>
                commitValue(
                  nudgeByMagnitudePlace(value, -1, 'decade', effStep, { integer, minValid, maxValid }),
                  true,
                )
              }
              className="h-5 rounded-xs border border-slate-700 bg-[#070b14] hover:border-sky-400 text-sky-300 cursor-pointer"
            >
              ÷10
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={() =>
                commitValue(
                  nudgeByMagnitudePlace(value, -1, 'coarse_unit', effStep, { integer, minValid, maxValid }),
                  true,
                )
              }
              className="h-5 rounded-xs border border-slate-700 bg-[#070b14] hover:border-sky-400 text-slate-200 cursor-pointer"
            >
              -10Δ
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={() =>
                commitValue(
                  nudgeByMagnitudePlace(value, -1, 'fine_unit', effStep, { integer, minValid, maxValid }),
                  true,
                )
              }
              className="h-5 rounded-xs border border-slate-700 bg-[#070b14] hover:border-sky-400 text-slate-200 cursor-pointer"
            >
              -1Δ
            </button>
            <button
              type="button"
              tabIndex={-1}
              title="将当前值四舍五入为整数"
              onClick={() => commitValue(Math.round(value), true)}
              className="h-5 rounded-xs border border-amber-600/50 bg-amber-950/40 hover:border-amber-400 text-amber-200 cursor-pointer"
            >
              ℤ整
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={() =>
                commitValue(
                  nudgeByMagnitudePlace(value, 1, 'fine_unit', effStep, { integer, minValid, maxValid }),
                  true,
                )
              }
              className="h-5 rounded-xs border border-slate-700 bg-[#070b14] hover:border-cyan-400 text-slate-200 cursor-pointer"
            >
              +1Δ
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={() =>
                commitValue(
                  nudgeByMagnitudePlace(value, 1, 'coarse_unit', effStep, { integer, minValid, maxValid }),
                  true,
                )
              }
              className="h-5 rounded-xs border border-slate-700 bg-[#070b14] hover:border-cyan-400 text-slate-200 cursor-pointer"
            >
              +10Δ
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={() =>
                commitValue(
                  nudgeByMagnitudePlace(value, 1, 'decade', effStep, { integer, minValid, maxValid }),
                  true,
                )
              }
              className="h-5 rounded-xs border border-slate-700 bg-[#070b14] hover:border-cyan-400 text-cyan-300 cursor-pointer"
            >
              ×10
            </button>
          </div>
        </div>

        {/* Section 4: Side-by-Side 2D XY Micro-Pad + Rotary Vernier Dial */}
        <div className="grid grid-cols-2 gap-2">
          {/* 2D Orthogonal Coarse-X × Fine-Y Micro-Pad */}
          <div className="rounded-xs border border-slate-800 bg-[#0b111e] p-1.5 space-y-1">
            <div className="text-[9px] text-slate-400 flex justify-between">
              <span>2D 微调触摸板</span>
              <span className="text-cyan-300">X值/Y精度</span>
            </div>
            <div
              ref={padRef}
              onPointerDown={handlePadPointerDown}
              className="relative h-20 rounded-xs border border-slate-700 bg-[#050810] cursor-crosshair touch-none overflow-hidden"
            >
              <div className="absolute inset-x-0 top-1/2 h-px bg-slate-800/80 pointer-events-none" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-slate-800/80 pointer-events-none" />
              <span className="absolute top-0.5 left-1 text-[8px] text-slate-500 pointer-events-none">
                粗调 ↑
              </span>
              <span className="absolute bottom-0.5 left-1 text-[8px] text-cyan-500/80 pointer-events-none">
                显微 ↓
              </span>
              {padCursor && (
                <div
                  style={{
                    left: `${padCursor.x * 100}%`,
                    top: `${padCursor.y * 100}%`,
                  }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full border border-cyan-300 bg-cyan-400/30 pointer-events-none"
                />
              )}
            </div>
          </div>

          {/* Rotary Vernier Micrometer Dial */}
          <div className="rounded-xs border border-slate-800 bg-[#0b111e] p-1.5 space-y-1 flex flex-col items-center">
            <div className="w-full text-[9px] text-slate-400 flex justify-between">
              <span>游标旋转微分盘</span>
              <span className="text-amber-300">外细/内快</span>
            </div>
            <svg
              ref={dialRef}
              onPointerDown={handleDialPointerDown}
              viewBox="0 0 84 84"
              className="w-20 h-20 cursor-grab active:cursor-grabbing touch-none"
            >
              <circle cx="42" cy="42" r="37" fill="#050810" stroke="#1e293b" strokeWidth="2" />
              <circle cx="42" cy="42" r="24" fill="none" stroke="#0f172a" strokeWidth="1" strokeDasharray="3 3" />
              <g transform={`rotate(${dialAngleDeg} 42 42)`}>
                <circle cx="42" cy="11" r="3.5" fill="#38bdf8" />
                <line x1="42" y1="42" x2="42" y2="15" stroke="#22d3ee" strokeWidth="1.5" strokeLinecap="round" />
              </g>
              <circle cx="42" cy="42" r="4" fill="#334155" />
            </svg>
          </div>
        </div>

        {/* Section 5: Formula & SI Unit Evaluator + Recent Trail + Optional LFO Bar */}
        <div className="space-y-1.5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (isExprLocked) return;
              handleApplyExpression();
              if (mobileUi) {
                setExprUnlocked(false);
                exprInputRef.current?.blur();
              }
            }}
            className="flex items-center gap-1"
          >
            {mobileUi && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="workbench-expr-unlock-btn"
                aria-label={exprUnlocked ? '锁定公式输入法' : '解锁公式输入'}
                title={
                  exprUnlocked
                    ? '公式键盘已解锁 · 点击或提交自动上锁'
                    : '防误触锁定 · 点击解锁后方可输入公式'
                }
                onClick={(e) => {
                  e.preventDefault();
                  if (exprUnlocked) {
                    setExprUnlocked(false);
                    exprInputRef.current?.blur();
                  } else {
                    setExprUnlocked(true);
                    window.requestAnimationFrame(() => {
                      exprInputRef.current?.focus();
                    });
                  }
                }}
                className={`w-6 h-6 rounded-xs border flex items-center justify-center shrink-0 cursor-pointer ${
                  exprUnlocked
                    ? 'border-emerald-400 bg-emerald-950/75 text-emerald-200'
                    : 'border-slate-700 bg-[#050810] text-amber-400 hover:border-amber-400'
                }`}
              >
                {exprUnlocked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
              </button>
            )}
            <input
              ref={exprInputRef}
              type="text"
              readOnly={isExprLocked}
              inputMode={isExprLocked ? 'none' : 'text'}
              tabIndex={isExprLocked ? -1 : 0}
              value={exprText}
              onPointerDown={(e) => {
                if (isExprLocked) e.preventDefault();
              }}
              onFocus={(e) => {
                if (isExprLocked) e.currentTarget.blur();
              }}
              onBlur={() => {
                if (mobileUi) setExprUnlocked(false);
              }}
              onChange={(e) => {
                if (isExprLocked) return;
                setExprText(e.target.value);
                if (exprError) setExprError(false);
              }}
              placeholder={
                isExprLocked
                  ? '已锁定防弹出键盘 · 点左侧锁解锁算式输入'
                  : '输入算式/单位: *2, +25%, 1/3, pi, 2.5k, 1e-5'
              }
              className={`flex-1 min-w-0 h-6 px-2 rounded-xs border bg-[#050810] text-[10px] font-mono-tabular text-slate-100 placeholder:text-slate-600 focus:outline-none ${
                exprError
                  ? 'border-rose-500'
                  : exprUnlocked
                    ? 'border-emerald-500/80'
                    : 'border-slate-700 focus:border-cyan-400'
              }`}
            />
            <button
              type="submit"
              tabIndex={-1}
              disabled={isExprLocked}
              className="h-6 px-2 rounded-xs border border-cyan-500/60 bg-cyan-950/70 hover:bg-cyan-900/70 disabled:opacity-45 text-[9.5px] text-cyan-200 cursor-pointer shrink-0"
            >
              应用
            </button>
          </form>

          {lfoActive && (
            <div className="rounded-xs border border-amber-500/40 bg-amber-950/20 p-1.5 flex items-center justify-between gap-1.5 text-[9px]">
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setLfoActive(false)}
                className="h-5 px-1.5 rounded-xs border border-amber-400 bg-amber-950/70 text-amber-200 flex items-center gap-0.5 cursor-pointer"
              >
                {lfoActive ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
                <span>调制中</span>
              </button>
              <select
                value={lfoWave}
                onChange={(e) => setLfoWave(e.target.value as LfoWaveform)}
                className="h-5 rounded-xs border border-slate-700 bg-[#050810] px-1 text-[9px] text-slate-200"
              >
                <option value="sine">正弦波</option>
                <option value="triangle">三角波</option>
                <option value="pulse">方波</option>
              </select>
              <label className="flex items-center gap-1 text-slate-300">
                <span>幅{lfoDepthPct}%</span>
                <input
                  type="range"
                  min={5}
                  max={80}
                  step={5}
                  value={lfoDepthPct}
                  onChange={(e) => setLfoDepthPct(Number(e.target.value))}
                  className="w-12 accent-amber-400"
                />
              </label>
              <label className="flex items-center gap-1 text-slate-300">
                <span>{lfoHz.toFixed(1)}Hz</span>
                <input
                  type="range"
                  min={0.1}
                  max={2.0}
                  step={0.1}
                  value={lfoHz}
                  onChange={(e) => setLfoHz(Number(e.target.value))}
                  className="w-12 accent-amber-400"
                />
              </label>
            </div>
          )}

          {/* History Trail Grid */}
          {historyTrail.length > 0 && (
            <div className="grid grid-cols-[auto_1fr] items-center gap-1.5">
              <span className="text-[9px] text-slate-500 flex items-center gap-0.5 shrink-0">
                <History className="w-2.5 h-2.5" />
                <span>轨迹</span>
              </span>
              <div className="grid grid-cols-6 gap-1">
                {historyTrail.map((hv, idx) => (
                  <button
                    key={`${hv}-${idx}`}
                    type="button"
                    tabIndex={-1}
                    onClick={() => {
                      setLfoActive(false);
                      onChangeValue(hv);
                    }}
                    className="h-4.5 px-1 rounded-xs border border-slate-800 bg-[#0c1220] hover:border-cyan-400 text-[8.5px] font-mono-tabular text-slate-300 cursor-pointer truncate"
                  >
                    {formatCompactSmartNumber(hv, integer)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
};
