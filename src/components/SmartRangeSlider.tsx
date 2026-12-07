import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SlidersHorizontal } from 'lucide-react';
import {
  applySliderSnap,
  clampNum,
  computeAdaptiveDragStep,
  generateSmartFixedDetents,
  getGlobalSliderPrefs,
  nudgeByMagnitudePlace,
  SLIDER_SNAP_LABELS,
  SLIDER_SPEED_TABLE,
  SliderCurveMode,
  SliderPanelMode,
  SliderPresetAnchor,
  SliderSnapMode,
  SliderSpeedPreset,
  sliderNormToValue,
  stepInertiaMomentum,
  subscribeGlobalSliderPrefs,
  valueToSliderNorm,
} from '../engine/smartSlider';
import { SmartSliderWorkbench } from './SmartSliderWorkbench';

export interface SmartRangeSliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  integer?: boolean;
  scale?: 'linear' | 'log' | 'scurve';
  title?: string;
  unit?: string;
  ariaLabel?: string;
  testId?: string;
  className?: string;
  accentColor?: string;
  showWorkbenchButton?: boolean;
  presets?: ReadonlyArray<SliderPresetAnchor>;
  defaultSpeed?: SliderSpeedPreset;
  defaultSnapMode?: SliderSnapMode;
  onChangeValue: (next: number) => void;
  externalWorkbenchOpen?: boolean;
  onExternalWorkbenchOpenChange?: (open: boolean) => void;
  externalAnchorEl?: HTMLElement | null;
  requestedPanelMode?: SliderPanelMode | null;
}

export const SmartRangeSlider: React.FC<SmartRangeSliderProps> = ({
  value,
  min,
  max,
  step,
  integer = false,
  scale = 'linear',
  title,
  unit,
  ariaLabel,
  testId,
  className = '',
  accentColor = '#38bdf8',
  showWorkbenchButton = true,
  presets,
  defaultSpeed,
  defaultSnapMode,
  onChangeValue,
  externalWorkbenchOpen,
  onExternalWorkbenchOpenChange,
  externalAnchorEl,
  requestedPanelMode = null,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [globalPrefs, setGlobalPrefs] = useState(getGlobalSliderPrefs);
  useEffect(() => subscribeGlobalSliderPrefs(() => setGlobalPrefs(getGlobalSliderPrefs())), []);

  const [localSpeed, setLocalSpeed] = useState<SliderSpeedPreset | null>(defaultSpeed ?? null);
  const [localSnap, setLocalSnap] = useState<SliderSnapMode | null>(defaultSnapMode ?? null);
  const [curveMode, setCurveMode] = useState<SliderCurveMode>(scale);
  const [localInertia, setLocalInertia] = useState<boolean | null>(null);
  const [internalWorkbenchOpen, setInternalWorkbenchOpen] = useState(false);
  const [internalRequestedMode, setInternalRequestedMode] = useState<SliderPanelMode | null>(null);

  // Sync curve prop changes cleanly
  useEffect(() => {
    setCurveMode(scale);
  }, [scale]);

  const workbenchOpen =
    externalWorkbenchOpen !== undefined ? externalWorkbenchOpen : internalWorkbenchOpen;
  const setWorkbenchOpen = (next: boolean) => {
    if (onExternalWorkbenchOpenChange) onExternalWorkbenchOpenChange(next);
    else setInternalWorkbenchOpen(next);
  };

  const effSpeed = localSpeed ?? globalPrefs.defaultSpeedPreset;
  const effSnap: SliderSnapMode =
    localSnap ?? (integer ? 'integer' : globalPrefs.defaultSnapMode);
  const effInertia = localInertia ?? globalPrefs.inertiaEnabled;
  const effStep = step ?? (integer ? 1 : Number(((max - min) / 100).toPrecision(2)) || 0.01);

  const detents = useMemo(
    () => generateSmartFixedDetents(min, max, curveMode, integer, presets),
    [curveMode, integer, max, min, presets],
  );

  const currentNorm = valueToSliderNorm(value, min, max, curveMode);

  const [dragHud, setDragHud] = useState<{
    text: string;
    left: number;
    top: number;
  } | null>(null);
  const inertiaRafRef = useRef<number | null>(null);

  const stopInertia = () => {
    if (inertiaRafRef.current !== null) {
      cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = null;
    }
  };
  useEffect(() => () => stopInertia(), []);

  const commitRaw = (raw: number) => {
    const snapped = applySliderSnap(raw, effSnap, {
      winMin: min,
      winMax: max,
      curve: curveMode,
      step: effStep,
      integer,
      minValid: min,
      maxValid: max,
      detents,
    });
    onChangeValue(snapped);
  };

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button === 2) {
      e.preventDefault();
      if (e.altKey || e.shiftKey) {
        setInternalRequestedMode('transparent');
      } else {
        setInternalRequestedMode(null);
      }
      setWorkbenchOpen(!workbenchOpen);
      return;
    }
    e.preventDefault();
    stopInertia();
    const el = trackRef.current;
    if (!el) return;
    el.setPointerCapture(e.pointerId);

    const rect = el.getBoundingClientRect();
    let normPos = clampNum((e.clientX - rect.left) / Math.max(18, rect.width), 0, 1);
    commitRaw(sliderNormToValue(normPos, min, max, curveMode));

    const speedMult = SLIDER_SPEED_TABLE[effSpeed].mult;
    const startY = e.clientY;
    let lastX = e.clientX;
    let lastTs = performance.now();
    let lastVelNorm = 0;

    setDragHud({
      text: `${SLIDER_SPEED_TABLE[effSpeed].shortLabel} ${SLIDER_SNAP_LABELS[effSnap].badge}`,
      left: rect.left + normPos * rect.width,
      top: rect.top - 22,
    });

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
      lastVelNorm = (dx / Math.max(18, rect.width)) * stepRes.effectiveGain / dt;
      commitRaw(sliderNormToValue(normPos, min, max, curveMode));

      setDragHud({
        text: `${stepRes.gearTag} ${SLIDER_SNAP_LABELS[effSnap].badge}`,
        left: rect.left + normPos * rect.width,
        top: rect.top - 22,
      });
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

      if (effInertia && Math.abs(lastVelNorm) > 0.38) {
        let coastNorm = normPos;
        let vel = clampNum(lastVelNorm, -4.5, 4.5);
        let prevTs = performance.now();
        const coast = (now: number) => {
          const dt = (now - prevTs) / 1000;
          prevTs = now;
          const res = stepInertiaMomentum(coastNorm, vel, dt, 6.4);
          coastNorm = res.nextNorm;
          vel = res.nextVelocity;
          commitRaw(sliderNormToValue(coastNorm, min, max, curveMode));
          if (res.active) {
            setDragHud({
              text: '惯性滑行',
              left: rect.left + coastNorm * rect.width,
              top: rect.top - 22,
            });
            inertiaRafRef.current = requestAnimationFrame(coast);
          } else {
            setDragHud(null);
            inertiaRafRef.current = null;
          }
        };
        inertiaRafRef.current = requestAnimationFrame(coast);
      } else {
        setDragHud(null);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  return (
    <div
      data-radial-ignore="true"
      data-slider-workbench-host="true"
      className={`flex items-center gap-1 select-none ${className}`}
    >
      <div
        ref={trackRef}
        onPointerDown={handleTrackPointerDown}
        onDoubleClick={(e) => {
          e.preventDefault();
          setWorkbenchOpen(!workbenchOpen);
        }}
        onContextMenu={(e) => e.preventDefault()}
        onWheel={(e) => {
          if (!globalPrefs.wheelNudgeEnabled) return;
          e.preventDefault();
          const dir = e.deltaY < 0 ? 1 : -1;
          const mode = e.shiftKey ? 'coarse_unit' : e.altKey ? 'fine_unit' : 'fine_unit';
          const multStep = e.altKey ? effStep * 0.1 : effStep;
          const next = nudgeByMagnitudePlace(value, dir, mode, multStep, {
            integer,
            minValid: min,
            maxValid: max,
          });
          commitRaw(next);
        }}
        title="点击/拖动自适应加速度调值 · 上下拉离轨道开启显微精调 · 双击或右键打开智能数轴工作台"
        className="relative flex-1 min-w-[28px] h-3 flex items-center cursor-ew-resize touch-none group"
      >
        {/* Backing track */}
        <div className="w-full h-[3px] rounded-xs bg-slate-700/65 relative overflow-visible">
          {/* Active fill */}
          <div
            className="h-full rounded-xs transition-[background-color]"
            style={{
              width: `${currentNorm * 100}%`,
              backgroundColor: accentColor,
            }}
          />

          {/* Subtle fixed anchor ticks */}
          {detents.map((d) => {
            const dn = valueToSliderNorm(d.value, min, max, curveMode);
            if (dn <= 0.02 || dn >= 0.98) return null;
            return (
              <div
                key={`t-${d.value}`}
                style={{ left: `${dn * 100}%` }}
                className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[2px] h-[5px] pointer-events-none ${
                  effSnap === 'detents' ? 'bg-amber-400/80' : 'bg-slate-500/45'
                }`}
              />
            );
          })}

          {/* Crisp CAD Thumb */}
          <div
            style={{
              left: `${currentNorm * 100}%`,
              backgroundColor: accentColor,
            }}
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[8px] h-[11px] rounded-[1px] border border-[#050810] shadow-sm group-hover:scale-110 transition-transform pointer-events-none"
          />
        </div>

        {/* Accessible/test-synced range control */}
        <input
          type="range"
          tabIndex={-1}
          aria-label={ariaLabel}
          data-testid={testId}
          min={0}
          max={1000}
          step={1}
          value={Math.round(currentNorm * 1000)}
          onChange={(e) => {
            const norm = Number(e.target.value) / 1000;
            commitRaw(sliderNormToValue(norm, min, max, curveMode));
          }}
          className="sr-only"
        />
      </div>

      {showWorkbenchButton && (
        <button
          type="button"
          tabIndex={-1}
          aria-label={ariaLabel ? `打开${ariaLabel}智能滑块工作台` : '打开智能滑块工作台'}
          title="打开智能数轴与高精度调参工作台 · Alt+点击直达透明实时透视层"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.blur();
            if (e.altKey) {
              setInternalRequestedMode('transparent');
              setWorkbenchOpen(true);
            } else {
              setInternalRequestedMode(null);
              setWorkbenchOpen(!workbenchOpen);
            }
          }}
          className={`w-4 h-3.5 rounded-xs border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
            workbenchOpen
              ? 'border-cyan-400 bg-cyan-950/90 text-cyan-200'
              : 'border-slate-700/80 bg-[#0a101d] text-slate-400 hover:border-cyan-400/80 hover:text-cyan-200'
          }`}
        >
          <SlidersHorizontal className="w-2.5 h-2.5" />
        </button>
      )}

      {dragHud &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{
              left: `${clampNum(dragHud.left, 36, window.innerWidth - 36)}px`,
              top: `${Math.max(8, dragHud.top)}px`,
            }}
            className="fixed z-95 -translate-x-1/2 px-1.5 py-0.5 rounded-xs border border-cyan-500/60 bg-[#060a14]/95 text-[9px] font-mono-tabular text-cyan-200 pointer-events-none shadow-md whitespace-nowrap"
          >
            {dragHud.text}
          </div>,
          document.body,
        )}

      <SmartSliderWorkbench
        open={workbenchOpen}
        anchorEl={externalAnchorEl ?? trackRef.current}
        title={title ?? ariaLabel ?? '智能滑块'}
        unit={unit}
        value={value}
        effMin={min}
        effMax={max}
        effStep={effStep}
        integer={integer}
        minValid={min}
        maxValid={max}
        speedPreset={effSpeed}
        snapMode={effSnap}
        curveMode={curveMode}
        inertiaEnabled={effInertia}
        presets={presets}
        requestedPanelMode={requestedPanelMode ?? internalRequestedMode}
        onChangeSpeed={setLocalSpeed}
        onChangeSnap={setLocalSnap}
        onChangeCurve={setCurveMode}
        onChangeInertia={setLocalInertia}
        onChangeValue={onChangeValue}
        onClose={() => {
          setInternalRequestedMode(null);
          setWorkbenchOpen(false);
        }}
      />
    </div>
  );
};
