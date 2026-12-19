import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Gamepad2,
  Hand,
  Keyboard,
  MousePointer,
  PenTool,
  Radio,
  RotateCcw,
  Tv,
  Vibrate,
} from 'lucide-react';
import {
  applyMouseLookAdaptation,
  applyMouseWheelAdaptation,
  classifyTouchTestGesture,
  DEFAULT_GAMEPAD_BUTTON_MAP,
  DEFAULT_KEY_BINDINGS,
  EMPTY_GAMEPAD_SNAPSHOT,
  formatKeyCodeShort,
  GamepadAdaptationConfig,
  GamepadLiveSnapshot,
  KEY_BINDING_ACTIONS,
  KEYBOARD_BINDING_PRESETS,
  KEYBOARD_VISUAL_ROWS,
  matchRemoteButtonFromCode,
  MouseAdaptationConfig,
  readPrimaryGamepadSnapshot,
  REMOTE_BUTTON_DEFS,
  RemoteAdaptationConfig,
  resolveGamepadConfig,
  resolveKeyBindings,
  resolveMouseConfig,
  resolveRemoteConfig,
  resolveTouchConfig,
  TouchAdaptationConfig,
  triggerGamepadVibration,
} from '../engine/inputDevices';

function isTypingElement(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    (el as HTMLElement).isContentEditable
  );
}

// ============================================================================
// 1. KEYBOARD HARDWARE MODEL & LIVE KEYBINDING TESTER
// ============================================================================

interface KeyboardHardwareTesterProps {
  keyBindings: Record<string, string>;
  bindingKeyId: string | null;
  onSelectBindTarget: (actionId: string | null) => void;
  onAssignBinding: (
    actionId: string,
    code: string,
  ) => { swappedActionId: string | null };
  onApplyPreset: (bindings: Record<string, string>) => void;
  onResetBindings: () => void;
}

export const KeyboardHardwareTester: React.FC<KeyboardHardwareTesterProps> = ({
  keyBindings,
  bindingKeyId,
  onSelectBindTarget,
  onAssignBinding,
  onApplyPreset,
  onResetBindings,
}) => {
  const resolvedBindings = useMemo(() => resolveKeyBindings(keyBindings), [keyBindings]);
  const [pressedCodes, setPressedCodes] = useState<Set<string>>(() => new Set());
  const [flashCode, setFlashCode] = useState<string | null>(null);
  const [hitCount, setHitCount] = useState(0);
  const [comboCount, setComboCount] = useState(0);
  const [lastEventInfo, setLastEventInfo] = useState<{
    code: string;
    key: string;
    boundLabel: string | null;
  } | null>(null);
  const [recentRibbon, setRecentRibbon] = useState<string[]>([]);
  const [swapBanner, setSwapBanner] = useState<string | null>(null);
  const hitTimesRef = useRef<number[]>([]);
  const [kps, setKps] = useState(0);
  const lastHitAtRef = useRef(0);

  // Inverse map: key code -> bound action metadata
  const codeToAction = useMemo(() => {
    const map = new Map<string, (typeof KEY_BINDING_ACTIONS)[number]>();
    for (const spec of KEY_BINDING_ACTIONS) {
      const boundCode = resolvedBindings[spec.id];
      if (boundCode) map.set(boundCode, spec);
    }
    return map;
  }, [resolvedBindings]);

  const recordKeyTap = useCallback(
    (code: string, displayKey?: string) => {
      const now = performance.now();
      hitTimesRef.current = hitTimesRef.current.filter((t) => now - t <= 1000);
      hitTimesRef.current.push(now);
      setKps(hitTimesRef.current.length);
      setHitCount((c) => c + 1);
      if (now - lastHitAtRef.current < 900) {
        setComboCount((c) => c + 1);
      } else {
        setComboCount(1);
      }
      lastHitAtRef.current = now;
      const act = codeToAction.get(code);
      setLastEventInfo({
        code,
        key: displayKey || formatKeyCodeShort(code),
        boundLabel: act ? act.label : null,
      });
      setRecentRibbon((prev) => [formatKeyCodeShort(code), ...prev].slice(0, 8));
    },
    [codeToAction],
  );

  const handleAssignWithFeedback = useCallback(
    (actionId: string, code: string) => {
      const res = onAssignBinding(actionId, code);
      onSelectBindTarget(null);
      setFlashCode(code);
      window.setTimeout(() => setFlashCode((cur) => (cur === code ? null : cur)), 550);
      if (res.swappedActionId) {
        const swappedSpec = KEY_BINDING_ACTIONS.find((a) => a.id === res.swappedActionId);
        const curSpec = KEY_BINDING_ACTIONS.find((a) => a.id === actionId);
        setSwapBanner(
          `冲突自动对调：「${curSpec?.shortLabel ?? actionId}」与「${swappedSpec?.shortLabel ?? res.swappedActionId}」已互换按键`,
        );
      } else {
        setSwapBanner(null);
      }
    },
    [onAssignBinding, onSelectBindTarget],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (bindingKeyId) {
        e.preventDefault();
        e.stopPropagation();
        if (e.code === 'Escape') {
          onSelectBindTarget(null);
          return;
        }
        handleAssignWithFeedback(bindingKeyId, e.code);
        recordKeyTap(e.code, e.key);
        return;
      }

      if (isTypingElement(document.activeElement)) return;

      setPressedCodes((prev) => {
        if (prev.has(e.code)) return prev;
        const next = new Set(prev);
        next.add(e.code);
        return next;
      });
      if (!e.repeat) {
        recordKeyTap(e.code, e.key);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      setPressedCodes((prev) => {
        if (!prev.has(e.code)) return prev;
        const next = new Set(prev);
        next.delete(e.code);
        return next;
      });
    };

    const onBlur = () => setPressedCodes(new Set());

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', onBlur);
    };
  }, [bindingKeyId, handleAssignWithFeedback, onSelectBindTarget, recordKeyTap]);

  const simulateVirtualKeyCap = (code: string, label: string) => {
    if (bindingKeyId) {
      handleAssignWithFeedback(bindingKeyId, code);
      recordKeyTap(code, label);
      return;
    }
    setPressedCodes((prev) => {
      const next = new Set(prev);
      next.add(code);
      return next;
    });
    recordKeyTap(code, label);
    window.setTimeout(() => {
      setPressedCodes((prev) => {
        if (!prev.has(code)) return prev;
        const next = new Set(prev);
        next.delete(code);
        return next;
      });
    }, 180);
  };

  return (
    <div data-testid="keyboard-hardware-tester" className="space-y-3">
      {/* Preset & Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-slate-800/80 pb-2">
        <div className="flex items-center gap-1.5">
          <Keyboard className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span className="font-semibold text-white">键盘硬件交互模型与实时测试</span>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {KEYBOARD_BINDING_PRESETS.map((preset) => {
            const isMatch = Object.entries(preset.bindings).every(
              ([k, v]) => resolvedBindings[k] === v,
            );
            return (
              <button
                key={preset.id}
                type="button"
                data-btn-raw="true"
                tabIndex={-1}
                onClick={() => {
                  setSwapBanner(null);
                  onSelectBindTarget(null);
                  onApplyPreset(preset.bindings);
                }}
                title={preset.desc}
                className={`h-6 px-2 rounded-xs border text-[10px] font-medium cursor-pointer transition-colors ${
                  isMatch
                    ? 'border-cyan-400 bg-cyan-950/75 text-cyan-100'
                    : 'border-slate-700 bg-[#070a13] text-slate-300 hover:border-slate-500'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
          <button
            type="button"
            data-btn-raw="true"
            tabIndex={-1}
            onClick={() => {
              setSwapBanner(null);
              onSelectBindTarget(null);
              onResetBindings();
            }}
            className="h-6 px-2 rounded-xs border border-slate-700 bg-[#070a13] hover:border-rose-500/70 text-[10px] text-slate-300 hover:text-rose-200 flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-2.5 h-2.5" />
            <span>重置默认</span>
          </button>
        </div>
      </div>

      {/* Interactive 65% Mechanical Keyboard Hardware Chassis */}
      <div className="rounded-sm border border-slate-700/80 bg-[#050810] p-2.5 shadow-inner space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
          <div className="flex items-center gap-2 font-mono-tabular">
            <span className="inline-flex items-center gap-1 text-cyan-300">
              <span
                className={`w-2 h-2 rounded-full ${
                  pressedCodes.size > 0
                    ? 'bg-cyan-400 shadow-[0_0_8px_#22d3ee]'
                    : 'bg-slate-600'
                }`}
              />
              {pressedCodes.size > 0
                ? `按下 ${Array.from(pressedCodes).map(formatKeyCodeShort).join(' + ')}`
                : bindingKeyId
                  ? `等待绑定「${KEY_BINDING_ACTIONS.find((a) => a.id === bindingKeyId)?.shortLabel}」— 请按物理按键或点选键帽`
                  : '任意按键即可实时点亮键帽 · 点击键帽可模拟触发'}
            </span>
          </div>
          <div className="flex items-center gap-2 font-mono-tabular text-slate-400">
            <span>
              连击 <strong className="text-amber-300">{comboCount}</strong>
            </span>
            <span>
              速率 <strong className="text-emerald-300">{kps}/s</strong>
            </span>
            <span>
              总击键 <strong className="text-cyan-300">{hitCount}</strong>
            </span>
          </div>
        </div>

        {/* Mechanical Rows */}
        <div className="space-y-1 overflow-x-auto pb-0.5">
          {KEYBOARD_VISUAL_ROWS.map((row, rowIdx) => (
            <div key={rowIdx} className="flex items-stretch gap-1 min-w-[460px]">
              {row.map((cap) => {
                const isPressed = pressedCodes.has(cap.code);
                const isFlashed = flashCode === cap.code;
                const boundAction = codeToAction.get(cap.code);
                const isTargetCurrent =
                  bindingKeyId && resolvedBindings[bindingKeyId] === cap.code;
                return (
                  <button
                    key={cap.code}
                    type="button"
                    data-btn-raw="true"
                    data-testid={`kbd-keycap-${cap.code}`}
                    tabIndex={-1}
                    onClick={() => simulateVirtualKeyCap(cap.code, cap.label)}
                    style={{ flexGrow: cap.widthU, flexBasis: 0 }}
                    title={
                      boundAction
                        ? `${cap.code} · 已绑定：${boundAction.label}`
                        : `${cap.code} · 点击模拟按键`
                    }
                    className={`relative h-9 rounded-[3px] border border-b-[3px] px-0.5 flex flex-col items-center justify-center select-none cursor-pointer transition-all duration-75 ${
                      isPressed
                        ? 'border-cyan-300 border-b-cyan-500 bg-cyan-500/30 text-white translate-y-[1px] shadow-[0_0_12px_rgba(34,211,238,0.45)]'
                        : isTargetCurrent
                          ? 'border-amber-400 border-b-amber-600 bg-amber-950/75 text-amber-100 animate-pulse'
                          : isFlashed
                            ? 'border-emerald-400 border-b-emerald-600 bg-emerald-950/70 text-emerald-100'
                            : boundAction
                              ? 'border-sky-600/80 border-b-slate-900 bg-[#0d1626] text-slate-100 hover:border-cyan-400'
                              : 'border-slate-700/80 border-b-slate-950 bg-[#0a0f1b] text-slate-400 hover:border-slate-500 hover:text-slate-200'
                    }`}
                  >
                    <span className="text-[9.5px] font-mono-tabular font-semibold leading-none">
                      {cap.label}
                    </span>
                    {boundAction && (
                      <span
                        className={`mt-0.5 px-1 rounded-[2px] text-[7.5px] font-medium leading-tight ${
                          isPressed
                            ? 'bg-cyan-300 text-slate-950'
                            : 'bg-sky-500/20 text-sky-300'
                        }`}
                      >
                        {boundAction.shortLabel}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Live Telemetry & History Ribbon */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/80 text-[10px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-slate-400 shrink-0">最近按键:</span>
            {lastEventInfo ? (
              <span className="font-mono-tabular text-cyan-200 truncate">
                {lastEventInfo.code}
                {lastEventInfo.boundLabel ? ` (${lastEventInfo.boundLabel})` : ''}
              </span>
            ) : (
              <span className="text-slate-500">等待输入...</span>
            )}
          </div>
          <div className="flex items-center gap-1 overflow-hidden">
            {recentRibbon.map((lbl, idx) => (
              <span
                key={`${lbl}-${idx}`}
                className={`px-1.5 py-0.5 rounded-[2px] border font-mono-tabular text-[9px] ${
                  idx === 0
                    ? 'border-cyan-500/70 bg-cyan-950/60 text-cyan-200'
                    : 'border-slate-800 bg-[#090e1a] text-slate-400'
                }`}
              >
                {lbl}
              </span>
            ))}
          </div>
        </div>
      </div>

      {swapBanner && (
        <div className="px-2.5 py-1.5 rounded-xs border border-amber-500/60 bg-amber-950/40 text-[10px] text-amber-200 flex items-center justify-between gap-2">
          <span>{swapBanner}</span>
          <button
            type="button"
            data-btn-raw="true"
            tabIndex={-1}
            onClick={() => setSwapBanner(null)}
            className="text-amber-300 hover:text-white cursor-pointer text-[10px]"
          >
            知道了
          </button>
        </div>
      )}

      {/* Categorized 12-Action Keybinding Editor Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {KEY_BINDING_ACTIONS.map((item) => {
          const currentCode = resolvedBindings[item.id] ?? DEFAULT_KEY_BINDINGS[item.id];
          const isBinding = bindingKeyId === item.id;
          const isDown = pressedCodes.has(currentCode);
          return (
            <div
              key={item.id}
              className={`flex items-center justify-between px-2 py-1.5 rounded-xs border transition-colors ${
                isDown
                  ? 'border-cyan-400 bg-cyan-950/45'
                  : 'border-slate-800 bg-[#070a13]'
              }`}
            >
              <div className="min-w-0 pr-2">
                <div className="text-[11px] text-slate-200 truncate">{item.label}</div>
                <div className="text-[9px] text-slate-500">
                  {item.category === 'movement'
                    ? '移动操控'
                    : item.category === 'camera'
                      ? '视角调度'
                      : '系统功能'}
                </div>
              </div>
              <button
                type="button"
                data-btn-raw="true"
                data-testid={`keybind-btn-${item.id}`}
                tabIndex={-1}
                onClick={() => onSelectBindTarget(isBinding ? null : item.id)}
                className={`h-7 min-w-[74px] px-2.5 rounded-xs border font-mono-tabular text-[10.5px] cursor-pointer transition-all shrink-0 ${
                  isBinding
                    ? 'border-amber-400 bg-amber-950/85 text-amber-200 animate-pulse'
                    : isDown
                      ? 'border-cyan-300 bg-cyan-500/30 text-white'
                      : 'border-slate-700 bg-[#0c111d] text-cyan-300 hover:border-cyan-400'
                }`}
              >
                {isBinding ? '按任意键...' : formatKeyCodeShort(currentCode)}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 2. MOUSE HARDWARE MODEL & SENSOR TRAJECTORY TESTER
// ============================================================================

interface MouseHardwareTesterProps {
  mouseCfg: Required<MouseAdaptationConfig>;
}

export const MouseHardwareTester: React.FC<MouseHardwareTesterProps> = ({ mouseCfg }) => {
  const resolved = useMemo(() => resolveMouseConfig(mouseCfg), [mouseCfg]);
  const [downButtons, setDownButtons] = useState<Set<number>>(() => new Set());
  const [wheelDir, setWheelDir] = useState<'up' | 'down' | null>(null);
  const [lockWheelScroll, setLockWheelScroll] = useState(false);
  const [stats, setStats] = useState({ lmb: 0, mmb: 0, rmb: 0, x1: 0, x2: 0, wheel: 0 });
  const [sensorDelta, setSensorDelta] = useState<{
    rawDx: number;
    rawDy: number;
    adjDx: number;
    adjDy: number;
    speedPx: number;
  }>({ rawDx: 0, rawDy: 0, adjDx: 0, adjDy: 0, speedPx: 0 });
  const [trail, setTrail] = useState<Array<{ x: number; y: number }>>([]);
  const lastSampleRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const wheelTimeoutRef = useRef<number | null>(null);

  const registerButtonHit = useCallback((btn: number) => {
    setDownButtons((prev) => {
      const next = new Set(prev);
      next.add(btn);
      return next;
    });
    setStats((prev) => ({
      ...prev,
      lmb: prev.lmb + (btn === 0 ? 1 : 0),
      mmb: prev.mmb + (btn === 1 ? 1 : 0),
      rmb: prev.rmb + (btn === 2 ? 1 : 0),
      x1: prev.x1 + (btn === 3 ? 1 : 0),
      x2: prev.x2 + (btn === 4 ? 1 : 0),
    }));
  }, []);

  const releaseButtonHit = useCallback((btn: number) => {
    setDownButtons((prev) => {
      if (!prev.has(btn)) return prev;
      const next = new Set(prev);
      next.delete(btn);
      return next;
    });
  }, []);

  const triggerWheelPulse = useCallback((deltaY: number) => {
    const eff = applyMouseWheelAdaptation(deltaY, resolved);
    setWheelDir(eff < 0 ? 'up' : 'down');
    setStats((prev) => ({ ...prev, wheel: prev.wheel + 1 }));
    if (wheelTimeoutRef.current) window.clearTimeout(wheelTimeoutRef.current);
    wheelTimeoutRef.current = window.setTimeout(() => setWheelDir(null), 220);
  }, [resolved]);

  const lmbDown = downButtons.has(0);
  const mmbDown = downButtons.has(1);
  const rmbDown = downButtons.has(2);
  const x1Down = downButtons.has(3);
  const x2Down = downButtons.has(4);

  const trailPointsAttr = useMemo(
    () => trail.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
    [trail],
  );

  return (
    <div
      data-testid="mouse-hardware-tester"
      className="rounded-sm border border-slate-700/80 bg-[#050810] p-2.5 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-1.5">
        <div className="flex items-center gap-1.5">
          <MousePointer className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="text-[11px] font-semibold text-white">鼠标硬件按键与光学传感测试台</span>
        </div>
        <button
          type="button"
          data-btn-raw="true"
          tabIndex={-1}
          onClick={() => setLockWheelScroll((v) => !v)}
          className={`h-6 px-2 rounded-xs border text-[9.5px] cursor-pointer ${
            lockWheelScroll
              ? 'border-emerald-400 bg-emerald-950/70 text-emerald-200'
              : 'border-slate-700 bg-[#090e1a] text-slate-400'
          }`}
        >
          {lockWheelScroll ? '滚轮测试已锁定面板滚动' : '点击锁定滚轮用于测试'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[150px_minmax(0,1fr)] gap-2.5 items-stretch">
        {/* Interactive Sculpted SVG Hardware Mouse */}
        <div className="rounded-xs border border-slate-800 bg-[#070b14] p-2 flex flex-col items-center justify-between gap-1.5">
          <svg
            viewBox="0 0 120 156"
            className="w-28 h-36 select-none"
            onContextMenu={(e) => e.preventDefault()}
          >
            {/* Outer chassis */}
            <path
              d="M28 52 C28 24, 92 24, 92 52 L95 108 C95 136, 76 148, 60 148 C44 148, 25 136, 25 108 Z"
              fill="#0b1220"
              stroke="#334155"
              strokeWidth="2"
            />
            {/* LMB */}
            <path
              d="M30 53 C30 28, 58 26, 58 26 L58 68 L29 68 Z"
              fill={lmbDown ? '#10b981' : '#131d31'}
              fillOpacity={lmbDown ? 0.65 : 1}
              stroke={lmbDown ? '#6ee7b7' : '#334155'}
              strokeWidth="1.5"
              className="cursor-pointer transition-colors"
              onPointerDown={(e) => {
                e.stopPropagation();
                registerButtonHit(0);
              }}
              onPointerUp={() => releaseButtonHit(0)}
              onPointerLeave={() => releaseButtonHit(0)}
            />
            <text x="43" y="52" textAnchor="middle" fill={lmbDown ? '#ffffff' : '#94a3b8'} fontSize="8" fontFamily="monospace" pointerEvents="none">
              LMB
            </text>

            {/* RMB */}
            <path
              d="M62 26 C62 26, 90 28, 90 53 L91 68 L62 68 Z"
              fill={rmbDown ? '#38bdf8' : '#131d31'}
              fillOpacity={rmbDown ? 0.65 : 1}
              stroke={rmbDown ? '#7dd3fc' : '#334155'}
              strokeWidth="1.5"
              className="cursor-pointer transition-colors"
              onPointerDown={(e) => {
                e.stopPropagation();
                registerButtonHit(2);
              }}
              onPointerUp={() => releaseButtonHit(2)}
              onPointerLeave={() => releaseButtonHit(2)}
            />
            <text x="76" y="52" textAnchor="middle" fill={rmbDown ? '#ffffff' : '#94a3b8'} fontSize="8" fontFamily="monospace" pointerEvents="none">
              RMB
            </text>

            {/* Scroll Wheel + MMB */}
            <rect
              x="54"
              y="33"
              width="12"
              height="26"
              rx="5"
              fill={mmbDown || wheelDir ? '#f59e0b' : '#1e293b'}
              stroke={mmbDown || wheelDir ? '#fcd34d' : '#475569'}
              strokeWidth="1.5"
              className="cursor-pointer"
              onPointerDown={(e) => {
                e.stopPropagation();
                registerButtonHit(1);
              }}
              onPointerUp={() => releaseButtonHit(1)}
              onPointerLeave={() => releaseButtonHit(1)}
            />
            {wheelDir === 'up' && (
              <polygon points="60,22 55,29 65,29" fill="#34d399" />
            )}
            {wheelDir === 'down' && (
              <polygon points="60,68 55,61 65,61" fill="#f59e0b" />
            )}

            {/* Side Buttons X2 (Forward) & X1 (Back) */}
            <rect
              x="21"
              y="70"
              width="6"
              height="16"
              rx="2"
              fill={x2Down ? '#a855f7' : '#1e293b'}
              stroke={x2Down ? '#e9d5ff' : '#475569'}
              strokeWidth="1.2"
              className="cursor-pointer"
              onPointerDown={(e) => {
                e.stopPropagation();
                registerButtonHit(4);
              }}
              onPointerUp={() => releaseButtonHit(4)}
              onPointerLeave={() => releaseButtonHit(4)}
            />
            <rect
              x="21"
              y="90"
              width="6"
              height="16"
              rx="2"
              fill={x1Down ? '#ec4899' : '#1e293b'}
              stroke={x1Down ? '#fbcfe8' : '#475569'}
              strokeWidth="1.2"
              className="cursor-pointer"
              onPointerDown={(e) => {
                e.stopPropagation();
                registerButtonHit(3);
              }}
              onPointerUp={() => releaseButtonHit(3)}
              onPointerLeave={() => releaseButtonHit(3)}
            />

            {/* Optical Sensor Pulse Core & Y-Axis Direction */}
            <circle
              cx="60"
              cy="104"
              r={10 + Math.min(8, sensorDelta.speedPx * 0.01)}
              fill="#10b981"
              fillOpacity="0.16"
              stroke="#34d399"
              strokeOpacity="0.45"
              strokeWidth="1"
            />
            <text x="60" y="101" textAnchor="middle" fill="#6ee7b7" fontSize="7.5" fontFamily="monospace">
              {resolved.sensitivity.toFixed(1)}x
            </text>
            <text x="60" y="112" textAnchor="middle" fill={resolved.invertY ? '#fbbf24' : '#94a3b8'} fontSize="6.5" fontFamily="monospace">
              {resolved.invertY ? 'Y-INV' : 'Y-STD'}
            </text>
          </svg>
          <div className="grid grid-cols-3 gap-1 w-full text-[9px] font-mono-tabular text-center">
            <span className="px-1 py-0.5 rounded-[2px] bg-[#0c1424] text-emerald-300">L:{stats.lmb}</span>
            <span className="px-1 py-0.5 rounded-[2px] bg-[#0c1424] text-amber-300">W:{stats.wheel}</span>
            <span className="px-1 py-0.5 rounded-[2px] bg-[#0c1424] text-sky-300">R:{stats.rmb}</span>
          </div>
        </div>

        {/* Optical XY Trajectory & Click/Wheel Arena */}
        <div className="flex flex-col gap-1.5">
          <div
            data-testid="mouse-sensor-pad"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              e.stopPropagation();
              registerButtonHit(e.button);
            }}
            onPointerUp={(e) => releaseButtonHit(e.button)}
            onPointerLeave={() => setDownButtons(new Set())}
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const nx = Math.max(0, Math.min(200, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 200));
              const ny = Math.max(0, Math.min(110, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 110));
              const now = performance.now();
              const prev = lastSampleRef.current;
              const rawDx = prev ? e.clientX - prev.x : 0;
              const rawDy = prev ? e.clientY - prev.y : 0;
              const dt = prev ? Math.max(0.008, (now - prev.t) / 1000) : 0.016;
              lastSampleRef.current = { x: e.clientX, y: e.clientY, t: now };
              const adj = applyMouseLookAdaptation(rawDx, rawDy, resolved);
              const speedPx = Math.round(Math.hypot(rawDx, rawDy) / dt);
              setSensorDelta({ rawDx, rawDy, adjDx: adj.dx, adjDy: adj.dy, speedPx });
              setTrail((pts) => [...pts.slice(-22), { x: nx, y: ny }]);
            }}
            onWheel={(e) => {
              if (lockWheelScroll) {
                e.preventDefault();
                e.stopPropagation();
              }
              triggerWheelPulse(e.deltaY);
            }}
            className="relative flex-1 min-h-[120px] rounded-xs border border-emerald-500/35 bg-[#060b14] overflow-hidden cursor-crosshair select-none"
          >
            <svg viewBox="0 0 200 110" className="w-full h-full pointer-events-none">
              <line x1="100" y1="0" x2="100" y2="110" stroke="#1e293b" strokeDasharray="3 3" />
              <line x1="0" y1="55" x2="200" y2="55" stroke="#1e293b" strokeDasharray="3 3" />
              {trail.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={trailPointsAttr}
                />
              )}
              {trail.length > 0 && (
                <circle
                  cx={trail[trail.length - 1].x}
                  cy={trail[trail.length - 1].y}
                  r="4"
                  fill="#6ee7b7"
                />
              )}
            </svg>
            <div className="absolute top-1.5 left-2 text-[9px] text-slate-400 pointer-events-none">
              传感器轨迹测试区（移动/左中右键点击/侧键均在此点亮左侧模型）
            </div>
            <div className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between text-[9.5px] font-mono-tabular pointer-events-none">
              <span className="text-emerald-300">
                速率 {sensorDelta.speedPx} px/s
              </span>
              <span className="text-cyan-300">
                输出Δ ({sensorDelta.adjDx.toFixed(1)}, {sensorDelta.adjDy.toFixed(1)})
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between text-[9.5px] text-slate-400 font-mono-tabular px-0.5">
            <span>中键:{stats.mmb} · 侧键X1:{stats.x1} / X2:{stats.x2}</span>
            <span>滚轮倍率 {resolved.wheelZoomSpeed.toFixed(2)}× {resolved.invertScroll ? '(已反向)' : ''}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. GAMEPAD HARDWARE MODEL, LIVE POLLING & HAPTIC TESTER
// ============================================================================

interface GamepadHardwareTesterProps {
  gamepadCfg: Required<GamepadAdaptationConfig>;
  onUpdateGamepad: (next: GamepadAdaptationConfig) => void;
}

export const GamepadHardwareTester: React.FC<GamepadHardwareTesterProps> = ({
  gamepadCfg,
  onUpdateGamepad,
}) => {
  const resolved = useMemo(() => resolveGamepadConfig(gamepadCfg), [gamepadCfg]);
  const [liveSnap, setLiveSnap] = useState<GamepadLiveSnapshot>(EMPTY_GAMEPAD_SNAPSHOT);
  const [simButtons, setSimButtons] = useState<Set<string>>(() => new Set());
  const [simRumble, setSimRumble] = useState(false);
  const [rumbleStatus, setRumbleStatus] = useState<string | null>(null);
  const [editingBtn, setEditingBtn] = useState<string | null>(null);

  useEffect(() => {
    let rafId = 0;
    const poll = () => {
      const snap = readPrimaryGamepadSnapshot(resolved);
      setLiveSnap(snap);
      rafId = window.requestAnimationFrame(poll);
    };
    rafId = window.requestAnimationFrame(poll);
    return () => window.cancelAnimationFrame(rafId);
  }, [resolved]);

  const pulseSimButton = (btnId: string) => {
    setSimButtons((prev) => {
      const next = new Set(prev);
      next.add(btnId);
      return next;
    });
    window.setTimeout(() => {
      setSimButtons((prev) => {
        if (!prev.has(btnId)) return prev;
        const next = new Set(prev);
        next.delete(btnId);
        return next;
      });
    }, 260);
  };

  const isPressed = (btnId: string): boolean =>
    Boolean(liveSnap.buttons[btnId] || simButtons.has(btnId));

  const handleTestVibration = async () => {
    setSimRumble(true);
    window.setTimeout(() => setSimRumble(false), 380);
    const hwOk = await triggerGamepadVibration(280, 0.75, 0.45);
    setRumbleStatus(
      hwOk
        ? '已向已连接手柄发送双马达震动脉冲！'
        : '未检测到带马达的物理手柄 — 已触发屏幕波形脉冲测试',
    );
    window.setTimeout(() => setRumbleStatus(null), 2600);
  };

  const buttonMap = resolved.buttonMap ?? DEFAULT_GAMEPAD_BUTTON_MAP;
  const dzRadius = 18 * resolved.deadzone;

  return (
    <div
      data-testid="gamepad-hardware-tester"
      className="rounded-sm border border-slate-700/80 bg-[#050810] p-2.5 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <Gamepad2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="text-[11px] font-semibold text-white truncate">
            {liveSnap.connected ? `已连接: ${liveSnap.id}` : '双摇杆手柄硬件测试台 (支持直连与点按模拟)'}
          </span>
        </div>
        <button
          type="button"
          data-btn-raw="true"
          data-testid="gamepad-test-rumble-btn"
          tabIndex={-1}
          onClick={() => void handleTestVibration()}
          className={`h-6 px-2.5 rounded-xs border text-[10px] flex items-center gap-1 cursor-pointer transition-all ${
            simRumble
              ? 'border-amber-300 bg-amber-500/30 text-white animate-pulse'
              : 'border-amber-500/60 bg-amber-950/50 hover:border-amber-400 text-amber-200'
          }`}
        >
          <Vibrate className="w-3 h-3" />
          <span>测试震动</span>
        </button>
      </div>

      {rumbleStatus && (
        <div className="px-2 py-1 rounded-xs border border-amber-500/40 bg-amber-950/40 text-[10px] text-amber-200">
          {rumbleStatus}
        </div>
      )}

      {/* Interactive Dual-Stick SVG Gamepad */}
      <div
        className={`rounded-xs border border-slate-800 bg-[#070b14] p-2 flex flex-col items-center gap-2 transition-transform ${
          simRumble ? 'translate-x-0.5 -translate-y-0.5' : ''
        }`}
      >
        <svg viewBox="0 0 320 175" className="w-full max-w-[330px] h-40 select-none">
          {/* LT / RT Analog Trigger Bars */}
          <rect x="44" y="10" width="46" height="8" rx="3" fill="#0f172a" stroke="#334155" />
          <rect
            x="44"
            y="10"
            width={Math.max(4, 46 * (isPressed('LT') ? 1 : liveSnap.leftTrigger))}
            height="8"
            rx="3"
            fill="#f59e0b"
          />
          <text x="67" y="8" textAnchor="middle" fill="#cbd5e1" fontSize="7.5" fontFamily="monospace">
            LT {Math.round(liveSnap.leftTrigger * 100)}%
          </text>

          <rect x="230" y="10" width="46" height="8" rx="3" fill="#0f172a" stroke="#334155" />
          <rect
            x="230"
            y="10"
            width={Math.max(4, 46 * (isPressed('RT') ? 1 : liveSnap.rightTrigger))}
            height="8"
            rx="3"
            fill="#f59e0b"
          />
          <text x="253" y="8" textAnchor="middle" fill="#cbd5e1" fontSize="7.5" fontFamily="monospace">
            RT {Math.round(liveSnap.rightTrigger * 100)}%
          </text>

          {/* LB / RB Bumpers */}
          <rect
            x="42"
            y="24"
            width="50"
            height="12"
            rx="4"
            fill={isPressed('LB') ? '#f59e0b' : '#131d31'}
            stroke={isPressed('LB') ? '#fde68a' : '#475569'}
            className="cursor-pointer"
            onClick={() => pulseSimButton('LB')}
          />
          <text x="67" y="33" textAnchor="middle" fill="#e2e8f0" fontSize="8" fontFamily="monospace" pointerEvents="none">
            LB
          </text>

          <rect
            x="228"
            y="24"
            width="50"
            height="12"
            rx="4"
            fill={isPressed('RB') ? '#f59e0b' : '#131d31'}
            stroke={isPressed('RB') ? '#fde68a' : '#475569'}
            className="cursor-pointer"
            onClick={() => pulseSimButton('RB')}
          />
          <text x="253" y="33" textAnchor="middle" fill="#e2e8f0" fontSize="8" fontFamily="monospace" pointerEvents="none">
            RB
          </text>

          {/* Controller Body Silhouette */}
          <path
            d="M65 40 L255 40 C278 40, 294 64, 298 110 C301 144, 282 162, 260 156 C242 151, 232 132, 214 132 L106 132 C88 132, 78 151, 60 156 C38 162, 19 144, 22 110 C26 64, 42 40, 65 40 Z"
            fill="#0b1220"
            stroke="#334155"
            strokeWidth="2"
          />

          {/* Left Stick + Deadzone Ring */}
          <circle cx="80" cy="76" r="20" fill="#060b14" stroke="#334155" strokeWidth="1.5" />
          <circle
            cx="80"
            cy="76"
            r={Math.max(2, dzRadius)}
            fill="rgba(245,158,11,0.1)"
            stroke="#f59e0b"
            strokeDasharray="2 2"
            strokeWidth="1"
          />
          <circle
            cx={80 + liveSnap.leftStick.x * 16}
            cy={76 + liveSnap.leftStick.y * 16}
            r="8"
            fill={isPressed('LS') ? '#38bdf8' : '#1e293b'}
            stroke={
              Math.abs(liveSnap.leftStick.x) > 0.01 || Math.abs(liveSnap.leftStick.y) > 0.01
                ? '#34d399'
                : '#64748b'
            }
            strokeWidth="1.8"
            className="cursor-pointer"
            onClick={() => pulseSimButton('LS')}
          />
          <text x="80" y="106" textAnchor="middle" fill="#64748b" fontSize="7" fontFamily="monospace">
            LS ({liveSnap.leftStick.x.toFixed(1)},{liveSnap.leftStick.y.toFixed(1)})
          </text>

          {/* D-Pad Cross */}
          {[
            { id: 'DPadUp', x: 112, y: 86, w: 12, h: 12, label: '↑' },
            { id: 'DPadDown', x: 112, y: 110, w: 12, h: 12, label: '↓' },
            { id: 'DPadLeft', x: 100, y: 98, w: 12, h: 12, label: '←' },
            { id: 'DPadRight', x: 124, y: 98, w: 12, h: 12, label: '→' },
          ].map((d) => {
            const active = isPressed(d.id);
            return (
              <g key={d.id} className="cursor-pointer" onClick={() => pulseSimButton(d.id)}>
                <rect
                  x={d.x}
                  y={d.y}
                  width={d.w}
                  height={d.h}
                  rx="2"
                  fill={active ? '#22d3ee' : '#1e293b'}
                  stroke={active ? '#a5f3fc' : '#475569'}
                />
                <text x={d.x + 6} y={d.y + 9} textAnchor="middle" fill={active ? '#020617' : '#cbd5e1'} fontSize="8">
                  {d.label}
                </text>
              </g>
            );
          })}

          {/* Select & Start */}
          <rect
            x="136"
            y="62"
            width="18"
            height="8"
            rx="3"
            fill={isPressed('Select') ? '#38bdf8' : '#1e293b'}
            stroke="#475569"
            className="cursor-pointer"
            onClick={() => pulseSimButton('Select')}
          />
          <rect
            x="166"
            y="62"
            width="18"
            height="8"
            rx="3"
            fill={isPressed('Start') ? '#38bdf8' : '#1e293b'}
            stroke="#475569"
            className="cursor-pointer"
            onClick={() => pulseSimButton('Start')}
          />

          {/* Right Stick + Deadzone Ring */}
          <circle cx="202" cy="105" r="20" fill="#060b14" stroke="#334155" strokeWidth="1.5" />
          <circle
            cx="202"
            cy="105"
            r={Math.max(2, dzRadius)}
            fill="rgba(245,158,11,0.1)"
            stroke="#f59e0b"
            strokeDasharray="2 2"
            strokeWidth="1"
          />
          <circle
            cx={202 + liveSnap.rightStick.x * 16}
            cy={105 + liveSnap.rightStick.y * 16}
            r="8"
            fill={isPressed('RS') ? '#38bdf8' : '#1e293b'}
            stroke={
              Math.abs(liveSnap.rightStick.x) > 0.01 || Math.abs(liveSnap.rightStick.y) > 0.01
                ? '#38bdf8'
                : '#64748b'
            }
            strokeWidth="1.8"
            className="cursor-pointer"
            onClick={() => pulseSimButton('RS')}
          />
          <text x="202" y="135" textAnchor="middle" fill="#64748b" fontSize="7" fontFamily="monospace">
            RS ({liveSnap.rightStick.x.toFixed(1)},{liveSnap.rightStick.y.toFixed(1)})
          </text>

          {/* A / B / X / Y Diamond */}
          {[
            { id: 'Y', cx: 244, cy: 58, color: '#f59e0b' },
            { id: 'X', cx: 226, cy: 74, color: '#38bdf8' },
            { id: 'B', cx: 262, cy: 74, color: '#f43f5e' },
            { id: 'A', cx: 244, cy: 90, color: '#10b981' },
          ].map((b) => {
            const active = isPressed(b.id);
            return (
              <g key={b.id} className="cursor-pointer" onClick={() => pulseSimButton(b.id)}>
                <circle
                  cx={b.cx}
                  cy={b.cy}
                  r="9"
                  fill={active ? b.color : '#131d31'}
                  stroke={b.color}
                  strokeWidth="1.6"
                />
                <text
                  x={b.cx}
                  y={b.cy + 3}
                  textAnchor="middle"
                  fill={active ? '#020617' : b.color}
                  fontSize="8.5"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {b.id}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="text-[9.5px] text-slate-400">
          提示：点击图上 ABXY / D-Pad / 摇杆即可模拟触发；连接手柄后将自动实时驱动摇杆向量与扳机条。
        </div>
      </div>

      {/* Customizable Gamepad Button Action Bindings */}
      <div className="grid grid-cols-2 gap-1.5">
        {Object.entries(buttonMap).map(([btnId, roleLabel]) => {
          const isEditing = editingBtn === btnId;
          const active = isPressed(btnId);
          return (
            <div
              key={btnId}
              className={`flex items-center justify-between gap-1.5 px-2 py-1 rounded-xs border text-[10px] ${
                active
                  ? 'border-amber-400 bg-amber-950/50 text-white'
                  : 'border-slate-800 bg-[#070a13] text-slate-300'
              }`}
            >
              <span className="font-mono-tabular font-bold text-amber-300 w-10 shrink-0">
                {btnId}
              </span>
              {isEditing ? (
                <select
                  value={roleLabel}
                  onChange={(e) => {
                    onUpdateGamepad({
                      ...resolved,
                      buttonMap: { ...buttonMap, [btnId]: e.target.value },
                    });
                    setEditingBtn(null);
                  }}
                  onBlur={() => setEditingBtn(null)}
                  autoFocus
                  className="flex-1 h-5 bg-[#0c111d] border border-amber-400 rounded-[2px] text-[9.5px] text-white px-1"
                >
                  {[
                    '跳跃 / 确认',
                    '下降 / 取消',
                    '主工具雕刻',
                    '切换相机视角',
                    '上一个工具',
                    '下一个工具',
                    '精细瞄准 / 悬停',
                    '高速推进 / 连发',
                    '暂停菜单',
                    '平视归正地平线',
                    '锁定焦点视角',
                  ].map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <button
                  type="button"
                  data-btn-raw="true"
                  tabIndex={-1}
                  onClick={() => setEditingBtn(btnId)}
                  className="flex-1 text-right truncate text-slate-300 hover:text-amber-200 cursor-pointer"
                  title="点击切换该手柄按键的功能"
                >
                  {roleLabel}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 4. TV REMOTE CONTROL HARDWARE MODEL & SPATIAL FOCUS TESTER
// ============================================================================

interface RemoteHardwareTesterProps {
  remoteCfg: Required<RemoteAdaptationConfig>;
}

const REMOTE_TEST_TILES = ['工具栏', '视角模式', '体素材质', '确认发射'];

export const RemoteHardwareTester: React.FC<RemoteHardwareTesterProps> = ({ remoteCfg }) => {
  const resolved = useMemo(() => resolveRemoteConfig(remoteCfg), [remoteCfg]);
  const [activeRemoteBtn, setActiveRemoteBtn] = useState<string | null>(null);
  const [irFlash, setIrFlash] = useState(false);
  const [focusIdx, setFocusIdx] = useState(0);
  const [okConfirmPulse, setOkConfirmPulse] = useState(false);
  const [lastSignalText, setLastSignalText] = useState('待机中 — 按方向键 / Enter / Esc 或点按遥控器测试');

  const triggerRemoteSignal = useCallback(
    (btnId: string, sourceLabel: string) => {
      const def = REMOTE_BUTTON_DEFS.find((b) => b.id === btnId);
      setActiveRemoteBtn(btnId);
      setIrFlash(true);
      setLastSignalText(`IR/CEC 信号: ${def?.label ?? btnId} (${sourceLabel})`);
      if (btnId === 'up' || btnId === 'left') {
        setFocusIdx((i) => (i - 1 + REMOTE_TEST_TILES.length) % REMOTE_TEST_TILES.length);
      } else if (btnId === 'down' || btnId === 'right') {
        setFocusIdx((i) => (i + 1) % REMOTE_TEST_TILES.length);
      } else if (btnId === 'ok') {
        setOkConfirmPulse(true);
        window.setTimeout(() => setOkConfirmPulse(false), 320);
      }
      window.setTimeout(() => {
        setActiveRemoteBtn((cur) => (cur === btnId ? null : cur));
        setIrFlash(false);
      }, 240);
    },
    [],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingElement(document.activeElement)) return;
      const btnId = matchRemoteButtonFromCode(e.code);
      if (btnId) {
        triggerRemoteSignal(btnId, e.code);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerRemoteSignal]);

  return (
    <div
      data-testid="remote-hardware-tester"
      className="rounded-sm border border-slate-700/80 bg-[#050810] p-2.5 space-y-2.5"
    >
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
        <div className="flex items-center gap-1.5">
          <Tv className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
          <span className="text-[11px] font-semibold text-white">电视盒 / 遥控器交互模型与焦点环测试</span>
        </div>
        <span className="flex items-center gap-1 text-[10px] font-mono-tabular text-indigo-300">
          <Radio className={`w-3 h-3 ${irFlash ? 'text-rose-400 animate-ping' : 'text-slate-500'}`} />
          <span>{irFlash ? 'IR 发射中' : 'IR 待机'}</span>
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[135px_minmax(0,1fr)] gap-2.5 items-center">
        {/* Hardware Remote Silhouette */}
        <div className="rounded-xs border border-slate-800 bg-[#070b14] p-2 flex flex-col items-center">
          <div className="w-24 rounded-xl border border-slate-700 bg-[#0b111e] p-2 flex flex-col items-center gap-2 shadow-inner">
            {/* IR LED + Power Row */}
            <div className="w-full flex items-center justify-between">
              <span
                className={`w-2 h-2 rounded-full transition-all ${
                  irFlash
                    ? 'bg-rose-400 shadow-[0_0_8px_#fb7185]'
                    : 'bg-slate-700'
                }`}
              />
              <button
                type="button"
                data-btn-raw="true"
                tabIndex={-1}
                onClick={() => triggerRemoteSignal('power', '点击')}
                className={`w-5 h-5 rounded-full border text-[8px] flex items-center justify-center cursor-pointer ${
                  activeRemoteBtn === 'power'
                    ? 'border-rose-300 bg-rose-500/40 text-white'
                    : 'border-rose-700/70 bg-rose-950/50 text-rose-300'
                }`}
              >
                ⏻
              </button>
            </div>

            {/* Circular D-Pad */}
            <div className="relative w-18 h-18 rounded-full border border-slate-700 bg-[#060a12] flex items-center justify-center">
              <button
                type="button"
                data-btn-raw="true"
                tabIndex={-1}
                onClick={() => triggerRemoteSignal('up', '点击')}
                className={`absolute top-0.5 left-1/2 -translate-x-1/2 w-5 h-4 rounded-[2px] text-[9px] flex items-center justify-center cursor-pointer ${
                  activeRemoteBtn === 'up' ? 'bg-indigo-500 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                ▲
              </button>
              <button
                type="button"
                data-btn-raw="true"
                tabIndex={-1}
                onClick={() => triggerRemoteSignal('down', '点击')}
                className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 w-5 h-4 rounded-[2px] text-[9px] flex items-center justify-center cursor-pointer ${
                  activeRemoteBtn === 'down' ? 'bg-indigo-500 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                ▼
              </button>
              <button
                type="button"
                data-btn-raw="true"
                tabIndex={-1}
                onClick={() => triggerRemoteSignal('left', '点击')}
                className={`absolute left-0.5 top-1/2 -translate-y-1/2 w-4 h-5 rounded-[2px] text-[9px] flex items-center justify-center cursor-pointer ${
                  activeRemoteBtn === 'left' ? 'bg-indigo-500 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                ◀
              </button>
              <button
                type="button"
                data-btn-raw="true"
                tabIndex={-1}
                onClick={() => triggerRemoteSignal('right', '点击')}
                className={`absolute right-0.5 top-1/2 -translate-y-1/2 w-4 h-5 rounded-[2px] text-[9px] flex items-center justify-center cursor-pointer ${
                  activeRemoteBtn === 'right' ? 'bg-indigo-500 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                ▶
              </button>
              <button
                type="button"
                data-btn-raw="true"
                tabIndex={-1}
                onClick={() => triggerRemoteSignal('ok', '点击')}
                className={`w-7 h-7 rounded-full border text-[8.5px] font-bold cursor-pointer ${
                  activeRemoteBtn === 'ok'
                    ? 'border-cyan-300 bg-cyan-500 text-slate-950'
                    : 'border-indigo-500/60 bg-indigo-950/60 text-indigo-100'
                }`}
              >
                OK
              </button>
            </div>

            {/* Utility Row: Back / Home / Menu */}
            <div className="grid grid-cols-3 gap-1 w-full">
              {[
                { id: 'back', text: '↩' },
                { id: 'home', text: '⌂' },
                { id: 'menu', text: '≡' },
              ].map((b) => (
                <button
                  key={b.id}
                  type="button"
                  data-btn-raw="true"
                  tabIndex={-1}
                  onClick={() => triggerRemoteSignal(b.id, '点击')}
                  className={`h-5 rounded-[3px] border text-[9px] cursor-pointer ${
                    activeRemoteBtn === b.id
                      ? 'border-indigo-300 bg-indigo-500/40 text-white'
                      : 'border-slate-700 bg-[#080d18] text-slate-300'
                  }`}
                >
                  {b.text}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Spatial Focus Ring Preview & Remote Key Status */}
        <div className="space-y-2">
          <div className="px-2 py-1.5 rounded-xs border border-slate-800 bg-[#070b14] font-mono-tabular text-[10px] text-indigo-200">
            {lastSignalText}
          </div>

          <div className="rounded-xs border border-slate-800 bg-[#070b14] p-2 space-y-1.5">
            <div className="flex items-center justify-between text-[9.5px] text-slate-400">
              <span>空间焦点环实战模拟 ({resolved.focusRing ? '已开启高亮环' : '无外框模式'})</span>
              <span className="font-mono-tabular text-indigo-300">步进速率 {resolved.dpadSensitivity.toFixed(1)}×</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {REMOTE_TEST_TILES.map((tile, idx) => {
                const focused = focusIdx === idx;
                return (
                  <button
                    key={tile}
                    type="button"
                    data-btn-raw="true"
                    tabIndex={-1}
                    onClick={() => {
                      setFocusIdx(idx);
                      triggerRemoteSignal('ok', tile);
                    }}
                    className={`h-9 rounded-xs border text-[10px] flex items-center justify-center gap-1 cursor-pointer transition-all ${
                      focused
                        ? resolved.focusRing
                          ? `border-cyan-300 bg-cyan-950/70 text-white ring-2 ring-cyan-400/70 ${
                              okConfirmPulse ? 'scale-95' : 'scale-100'
                            }`
                          : 'border-slate-600 bg-slate-800 text-white'
                        : 'border-slate-800 bg-[#050810] text-slate-400'
                    }`}
                  >
                    {focused && okConfirmPulse && <Check className="w-3 h-3 text-emerald-300" />}
                    <span>{tile}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="text-[9.5px] text-slate-400">
            支持方向键（↑↓←→）、Enter（OK）、Esc/退格（返回）、F10（菜单）与点按遥控器模型。
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 5. TOUCH MULTI-POINT & STYLUS PRESSURE HARDWARE TESTERS
// ============================================================================

interface TouchHardwareTesterProps {
  touchCfg: Required<TouchAdaptationConfig>;
}

interface ActiveTouchDot {
  id: number;
  x: number;
  y: number;
  pointerType: string;
  pressure: number;
}

export const TouchHardwareTester: React.FC<TouchHardwareTesterProps> = ({ touchCfg }) => {
  const resolved = useMemo(() => resolveTouchConfig(touchCfg), [touchCfg]);
  const [contacts, setContacts] = useState<ActiveTouchDot[]>([]);
  const [gestureLabel, setGestureLabel] = useState('等待触控点压入测试区...');
  const [tapCount, setTapCount] = useState(0);

  const updateContacts = (next: ActiveTouchDot[]) => {
    setContacts(next);
    if (next.length >= 2) {
      const dx = next[0].x - next[1].x;
      const dy = next[0].y - next[1].y;
      setGestureLabel(classifyTouchTestGesture(next.length, Math.hypot(dx, dy)));
    } else {
      setGestureLabel(classifyTouchTestGesture(next.length, 0));
    }
  };

  return (
    <div
      data-testid="touch-hardware-tester"
      className="rounded-sm border border-slate-700/80 bg-[#050810] p-2.5 space-y-2"
    >
      <div className="flex items-center justify-between text-[10.5px]">
        <span className="flex items-center gap-1.5 font-semibold text-white">
          <Hand className="w-3.5 h-3.5 text-purple-400" />
          <span>多点触控实时指示板</span>
        </span>
        <span className="font-mono-tabular text-purple-300">
          在线触点: {contacts.length} · 累计触击: {tapCount}
        </span>
      </div>

      <div
        onPointerDown={(e) => {
          e.stopPropagation();
          const rect = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
          const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }
          if (resolved.hapticFeedback && typeof navigator !== 'undefined') {
            navigator.vibrate?.(10);
          }
          setTapCount((c) => c + 1);
          updateContacts([
            ...contacts.filter((c) => c.id !== e.pointerId),
            { id: e.pointerId, x, y, pointerType: e.pointerType, pressure: e.pressure || 0.5 },
          ]);
        }}
        onPointerMove={(e) => {
          if (!contacts.some((c) => c.id === e.pointerId)) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100));
          const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100));
          updateContacts(
            contacts.map((c) =>
              c.id === e.pointerId ? { ...c, x, y, pressure: e.pressure || 0.5 } : c,
            ),
          );
        }}
        onPointerUp={(e) => {
          updateContacts(contacts.filter((c) => c.id !== e.pointerId));
        }}
        onPointerCancel={(e) => {
          updateContacts(contacts.filter((c) => c.id !== e.pointerId));
        }}
        style={{ touchAction: 'none' }}
        className="relative h-28 rounded-xs border border-purple-500/35 bg-[#070b14] overflow-hidden cursor-crosshair select-none"
      >
        {contacts.map((c) => (
          <div
            key={c.id}
            style={{ left: `${c.x}%`, top: `${c.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center"
          >
            <div className="w-8 h-8 rounded-full border-2 border-purple-400 bg-purple-500/25 shadow-[0_0_12px_rgba(192,132,252,0.5)] animate-pulse" />
            <span className="mt-0.5 px-1 rounded-[2px] bg-slate-950/90 text-[8px] font-mono-tabular text-purple-200 whitespace-nowrap">
              #{c.id % 100} ({Math.round(c.x)}%,{Math.round(c.y)}%)
            </span>
          </div>
        ))}
        <div className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between text-[9.5px] font-mono-tabular pointer-events-none">
          <span className="text-purple-200">{gestureLabel}</span>
          <span className="text-slate-400">
            布局: {resolved.layout === 'left_handed' ? '左手镜像' : resolved.layout === 'compact' ? '紧凑' : '标准'} · 缩放 {resolved.padScale.toFixed(2)}×
          </span>
        </div>
      </div>
    </div>
  );
};

interface StylusHardwareTesterProps {
  pressureSensitivity: number;
  palmRejection: boolean;
}

export const StylusHardwareTester: React.FC<StylusHardwareTesterProps> = ({
  pressureSensitivity,
  palmRejection,
}) => {
  const [strokePts, setStrokePts] = useState<Array<{ x: number; y: number; p: number }>>([]);
  const [drawing, setDrawing] = useState(false);
  const [lastPenStats, setLastPenStats] = useState({
    type: 'pen',
    rawPressure: 0,
    effectivePressure: 0,
    tiltX: 0,
    tiltY: 0,
    rejectedPalm: false,
  });

  const samplePen = (e: React.PointerEvent<HTMLDivElement>) => {
    const isRejected = palmRejection && e.pointerType === 'touch';
    const rawP = e.pressure > 0 ? e.pressure : 0.5;
    const effP = Math.min(1, rawP * pressureSensitivity);
    setLastPenStats({
      type: e.pointerType || 'mouse',
      rawPressure: rawP,
      effectivePressure: effP,
      tiltX: e.tiltX ?? 0,
      tiltY: e.tiltY ?? 0,
      rejectedPalm: isRejected,
    });
    if (isRejected) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(200, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 200));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100));
    setStrokePts((prev) => [...prev.slice(-36), { x, y, p: effP }]);
  };

  return (
    <div
      data-testid="stylus-hardware-tester"
      className="rounded-sm border border-slate-700/80 bg-[#050810] p-2.5 space-y-2"
    >
      <div className="flex items-center justify-between text-[10.5px]">
        <span className="flex items-center gap-1.5 font-semibold text-white">
          <PenTool className="w-3.5 h-3.5 text-pink-400" />
          <span>压感笔迹与倾角实时画板</span>
        </span>
        <span className="font-mono-tabular text-pink-300">
          {lastPenStats.rejectedPalm
            ? '已拦截防误触手掌输入'
            : `类型:${lastPenStats.type} · 有效压感 ${Math.round(lastPenStats.effectivePressure * 100)}%`}
        </span>
      </div>

      {/* Live Pressure Gauge Bar */}
      <div className="h-2 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-pink-500 to-rose-400 transition-all duration-75"
          style={{ width: `${Math.round(lastPenStats.effectivePressure * 100)}%` }}
        />
      </div>

      <div
        onPointerDown={(e) => {
          e.stopPropagation();
          setDrawing(true);
          setStrokePts([]);
          samplePen(e);
        }}
        onPointerMove={(e) => {
          if (!drawing) return;
          samplePen(e);
        }}
        onPointerUp={() => setDrawing(false)}
        onPointerCancel={() => setDrawing(false)}
        style={{ touchAction: 'none' }}
        className="relative h-24 rounded-xs border border-pink-500/35 bg-[#070b14] overflow-hidden cursor-crosshair select-none"
      >
        <svg viewBox="0 0 200 100" className="w-full h-full pointer-events-none">
          {strokePts.map((pt, idx) => {
            if (idx === 0) return null;
            const prev = strokePts[idx - 1];
            return (
              <line
                key={idx}
                x1={prev.x}
                y1={prev.y}
                x2={pt.x}
                y2={pt.y}
                stroke="#f472b6"
                strokeWidth={Math.max(1.2, pt.p * 7)}
                strokeLinecap="round"
              />
            );
          })}
        </svg>
        <div className="absolute bottom-1 left-2 right-2 flex items-center justify-between text-[9px] font-mono-tabular text-slate-400 pointer-events-none">
          <span>按下并滑动测试压感粗细笔迹</span>
          <span>
            倾角 ({lastPenStats.tiltX}°, {lastPenStats.tiltY}°)
          </span>
        </div>
      </div>
    </div>
  );
};
