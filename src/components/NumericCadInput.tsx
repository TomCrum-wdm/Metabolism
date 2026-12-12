import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, SlidersHorizontal, Unlock } from 'lucide-react';
import {
  evaluateSmartMathInput,
  getGlobalSliderPrefs,
  isMobileUiActive,
  nudgeByMagnitudePlace,
  shouldLockNumericKeyboard,
  SliderPanelMode,
  SliderPresetAnchor,
  SliderSnapMode,
  SliderSpeedPreset,
  subscribeGlobalSliderPrefs,
  subscribeMobileUiActive,
} from '../engine/smartSlider';
import { SmartRangeSlider } from './SmartRangeSlider';

interface NumericCadInputProps {
  value: number;
  onChangeValue: (next: number) => void;
  minValid?: number;
  maxValid?: number;
  integer?: boolean;
  unit?: string;
  ariaLabel?: string;
  testId?: string;
  className?: string;
  slider?: boolean;
  sliderMin?: number;
  sliderMax?: number;
  sliderStep?: number;
  sliderScale?: 'linear' | 'log' | 'scurve';
  presets?: ReadonlyArray<SliderPresetAnchor>;
  defaultSnapMode?: SliderSnapMode;
  defaultSpeed?: SliderSpeedPreset;
  requireInputUnlock?: boolean;
  accentColor?: string;
  theme?: 'dark' | 'light';
}

export function formatCadNumber(v: number): string {
  if (!Number.isFinite(v)) return '0';
  if (v === 0) return '0';
  const abs = Math.abs(v);
  if (abs < 1e-4 || abs >= 1e7) {
    return v
      .toExponential(3)
      .replace(/(\.\d*?[1-9])0+e/, '$1e')
      .replace(/\.0+e/, 'e')
      .replace('e+', 'e');
  }
  return String(Number(v.toPrecision(6)));
}

export const NumericCadInput: React.FC<NumericCadInputProps> = ({
  value,
  onChangeValue,
  minValid,
  maxValid,
  integer = false,
  unit,
  ariaLabel,
  testId,
  className = '',
  slider = true,
  sliderMin,
  sliderMax,
  sliderStep,
  sliderScale = 'linear',
  presets,
  defaultSnapMode,
  defaultSpeed,
  requireInputUnlock,
  accentColor = '#38bdf8',
  theme = 'dark',
}) => {
  const [text, setText] = useState<string>(() => formatCadNumber(value));
  const [focused, setFocused] = useState(false);
  const [workbenchOpen, setWorkbenchOpen] = useState(false);
  const [requestedMode, setRequestedMode] = useState<SliderPanelMode | null>(null);
  const [mobileUi, setMobileUi] = useState(isMobileUiActive);
  const [inputUnlocked, setInputUnlocked] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [globalPrefs, setGlobalPrefs] = useState(getGlobalSliderPrefs);
  useEffect(() => subscribeGlobalSliderPrefs(() => setGlobalPrefs(getGlobalSliderPrefs())), []);
  useEffect(() => subscribeMobileUiActive(() => setMobileUi(isMobileUiActive())), []);

  const requiresUnlock = requireInputUnlock ?? mobileUi;
  const isKeyboardLocked = shouldLockNumericKeyboard(
    mobileUi,
    requireInputUnlock,
    inputUnlocked,
  );

  useEffect(() => {
    if (!requiresUnlock) {
      setInputUnlocked(false);
    }
  }, [requiresUnlock]);

  useEffect(() => {
    if (!focused) {
      setText(formatCadNumber(value));
    }
  }, [value, focused]);

  const { effMin, effMax, effStep, isLog } = useMemo(() => {
    const absV = Math.abs(value);
    const defaultMin =
      minValid !== undefined
        ? minValid
        : value < 0
          ? -Math.max(10, absV * 2)
          : 0;
    const min = sliderMin ?? defaultMin;
    const max =
      sliderMax ??
      (min >= 0
        ? Math.max(min + (integer ? 20 : 2), absV > 0 ? absV * 2.5 : 10)
        : Math.max(10, absV * 2));
    const safeMax = max > min ? max : min + (integer ? 10 : 1);
    const step =
      sliderStep ?? (integer ? 1 : Number(((safeMax - min) / 100).toPrecision(2)));
    const canLog = sliderScale === 'log' && min > 0 && safeMax > min;
    return { effMin: min, effMax: safeMax, effStep: step, isLog: canLog };
  }, [integer, minValid, sliderMax, sliderMin, sliderScale, sliderStep, value]);

  const parseAndValidate = (raw: string): number | null => {
    const trimmed = raw.trim();
    if (
      trimmed === '' ||
      trimmed === '-' ||
      trimmed === '.' ||
      trimmed === '-.' ||
      /[eE][+-]?$/.test(trimmed)
    ) {
      return null;
    }
    const simpleNum = Number(trimmed);
    if (Number.isFinite(simpleNum)) {
      const parsed = integer ? Math.round(simpleNum) : simpleNum;
      if (minValid !== undefined && parsed < minValid) return null;
      if (maxValid !== undefined && parsed > maxValid) return null;
      return parsed;
    }
    return evaluateSmartMathInput(trimmed, value, { integer, minValid, maxValid });
  };

  return (
    <div ref={boxRef} className={`flex flex-col gap-1 ${className}`}>
      <div
        className={`inline-flex items-center border rounded-xs transition-colors ${
          inputUnlocked
            ? 'border-emerald-400/90 bg-[#050a14]'
            : theme === 'light'
              ? 'border-slate-300 bg-white focus-within:border-sky-600'
              : 'border-slate-700/90 bg-[#050810] focus-within:border-sky-400'
        }`}
      >
        {requiresUnlock && (
          <button
            type="button"
            tabIndex={-1}
            data-testid={testId ? `${testId}-unlock-btn` : undefined}
            aria-label={inputUnlocked ? '锁定输入法防止误触' : '解锁键盘输入数值'}
            title={
              inputUnlocked
                ? '键盘已解锁，可输入数值 · 点击或失焦自动上锁'
                : '输入法已锁定防误触 · 点击解锁后方可输入数值'
            }
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (inputUnlocked) {
                setInputUnlocked(false);
                inputRef.current?.blur();
              } else {
                setInputUnlocked(true);
                window.requestAnimationFrame(() => {
                  inputRef.current?.focus();
                  inputRef.current?.select();
                });
              }
            }}
            className={`w-5 h-5 ml-0.5 rounded-[1px] flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
              inputUnlocked
                ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-500/60'
                : 'text-amber-400/90 hover:bg-slate-800 hover:text-amber-300'
            }`}
          >
            {inputUnlocked ? (
              <Unlock className="w-2.5 h-2.5" />
            ) : (
              <Lock className="w-2.5 h-2.5" />
            )}
          </button>
        )}
        <input
          ref={inputRef}
          type="text"
          readOnly={isKeyboardLocked}
          inputMode={isKeyboardLocked ? 'none' : 'decimal'}
          tabIndex={isKeyboardLocked ? -1 : 0}
          aria-label={ariaLabel}
          data-testid={testId}
          value={text}
          title={
            isKeyboardLocked
              ? '移动端防误触已锁定输入法 · 请拖动下方滑块调参或点击左侧锁图标解锁输入'
              : '支持直接输入数值或公式: 如 *2, +25%, 1/3, pi*2, 2.5k, 1e-5 · 悬停滚轮微调'
          }
          onPointerDown={(e) => {
            if (isKeyboardLocked) {
              e.preventDefault();
            }
          }}
          onFocus={(e) => {
            if (isKeyboardLocked) {
              e.currentTarget.blur();
              return;
            }
            setFocused(true);
            e.currentTarget.select();
          }}
          onChange={(e) => {
            if (isKeyboardLocked) return;
            const next = e.target.value;
            setText(next);
            const simpleNum = Number(next.trim());
            if (next.trim() !== '' && Number.isFinite(simpleNum)) {
              const parsed = integer ? Math.round(simpleNum) : simpleNum;
              if (
                (minValid === undefined || parsed >= minValid) &&
                (maxValid === undefined || parsed <= maxValid)
              ) {
                onChangeValue(parsed);
              }
            }
          }}
          onBlur={() => {
            setFocused(false);
            if (requiresUnlock) {
              setInputUnlocked(false);
            }
            const parsed = parseAndValidate(text);
            if (parsed !== null) {
              onChangeValue(parsed);
              setText(formatCadNumber(parsed));
            } else {
              setText(formatCadNumber(value));
            }
          }}
          onWheel={(e) => {
            if (!globalPrefs.wheelNudgeEnabled || focused) return;
            e.preventDefault();
            const dir = e.deltaY < 0 ? 1 : -1;
            const mode = e.shiftKey ? 'coarse_unit' : 'fine_unit';
            const next = nudgeByMagnitudePlace(value, dir, mode, e.altKey ? effStep * 0.1 : effStep, {
              integer,
              minValid,
              maxValid,
            });
            setText(formatCadNumber(next));
            onChangeValue(next);
          }}
          onKeyDown={(e) => {
            if (isKeyboardLocked) return;
            if (e.key === 'Enter') {
              const parsed = parseAndValidate(text);
              if (parsed !== null) {
                onChangeValue(parsed);
                setText(formatCadNumber(parsed));
              }
              if (requiresUnlock) {
                setInputUnlocked(false);
              }
              e.currentTarget.blur();
            } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault();
              const dir = e.key === 'ArrowUp' ? 1 : -1;
              const next = isLog
                ? value * (dir > 0 ? 1.25 : 0.8)
                : value + effStep * (e.shiftKey ? 10 : e.altKey ? 0.1 : 1) * dir;
              const clampedMin = minValid !== undefined ? Math.max(minValid, next) : next;
              const finalV = maxValid !== undefined ? Math.min(maxValid, clampedMin) : clampedMin;
              if (Number.isFinite(finalV)) {
                const quantized = integer ? Math.round(finalV) : Number(finalV.toPrecision(6));
                setText(formatCadNumber(quantized));
                onChangeValue(quantized);
              }
            }
          }}
          className={`cad-num w-full min-w-0 bg-transparent px-1.5 py-0.5 text-[11px] font-mono-tabular focus:outline-none text-right ${
            isKeyboardLocked
              ? theme === 'light'
                ? 'text-slate-800 select-none cursor-default'
                : 'text-slate-200 select-none cursor-default'
              : theme === 'light'
                ? 'text-slate-950'
                : 'text-slate-100'
          }`}
        />
        {unit && (
          <span
            className={`pr-1 text-[10px] font-mono-tabular select-none shrink-0 ${
              theme === 'light' ? 'text-slate-600' : 'text-slate-400'
            }`}
          >
            {unit}
          </span>
        )}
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
              setRequestedMode('transparent');
              setWorkbenchOpen(true);
            } else {
              setRequestedMode(null);
              setWorkbenchOpen((prev) => !prev);
            }
          }}
          className={`w-4 h-4 mr-0.5 rounded-[1px] flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
            workbenchOpen
              ? 'bg-cyan-900/80 text-cyan-200'
              : 'text-slate-500 hover:bg-slate-800 hover:text-cyan-300'
          }`}
        >
          <SlidersHorizontal className="w-2.5 h-2.5" />
        </button>
      </div>

      {slider ? (
        <SmartRangeSlider
          value={value}
          min={effMin}
          max={effMax}
          step={effStep}
          integer={integer}
          scale={isLog ? 'log' : sliderScale}
          title={ariaLabel}
          unit={unit}
          ariaLabel={ariaLabel ? `${ariaLabel}滑块` : undefined}
          testId={testId ? `${testId}-slider` : undefined}
          showWorkbenchButton={false}
          presets={presets}
          defaultSnapMode={defaultSnapMode}
          defaultSpeed={defaultSpeed}
          accentColor={accentColor}
          requestedPanelMode={requestedMode}
          externalWorkbenchOpen={workbenchOpen}
          onExternalWorkbenchOpenChange={(open) => {
            if (!open) setRequestedMode(null);
            setWorkbenchOpen(open);
          }}
          externalAnchorEl={boxRef.current}
          onChangeValue={(next) => {
            setText(formatCadNumber(next));
            onChangeValue(next);
          }}
        />
      ) : (
        workbenchOpen && (
          <SmartRangeSlider
            value={value}
            min={effMin}
            max={effMax}
            step={effStep}
            integer={integer}
            scale={isLog ? 'log' : sliderScale}
            title={ariaLabel}
            unit={unit}
            showWorkbenchButton={false}
            presets={presets}
            defaultSnapMode={defaultSnapMode}
            defaultSpeed={defaultSpeed}
            requestedPanelMode={requestedMode}
            externalWorkbenchOpen={workbenchOpen}
            onExternalWorkbenchOpenChange={(open) => {
              if (!open) setRequestedMode(null);
              setWorkbenchOpen(open);
            }}
            externalAnchorEl={boxRef.current}
            onChangeValue={(next) => {
              setText(formatCadNumber(next));
              onChangeValue(next);
            }}
            className="hidden"
          />
        )
      )}
    </div>
  );
};
