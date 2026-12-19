/**
 * Unified Peripheral Adaptation Engine
 * - Keyboard keymap definitions, presets, conflict resolution & 65% mechanical visual layout
 * - Mouse curve & wheel transform helpers
 * - Gamepad radial deadzone math, button remap & haptic trigger helper
 * - Smart TV / STB Remote layout & key-to-remote matcher
 * - Touch overlay adaptation & multi-touch gesture classification
 */

export type KeyBindingActionCategory = 'movement' | 'camera' | 'system';

export interface KeyBindingActionMeta {
  readonly id: string;
  readonly label: string;
  readonly shortLabel: string;
  readonly defaultCode: string;
  readonly category: KeyBindingActionCategory;
  readonly fallbackCodes?: ReadonlyArray<string>;
}

export const KEY_BINDING_ACTIONS: ReadonlyArray<KeyBindingActionMeta> = [
  {
    id: 'forward',
    label: '向前移动',
    shortLabel: '前进',
    defaultCode: 'KeyW',
    category: 'movement',
    fallbackCodes: ['ArrowUp'],
  },
  {
    id: 'backward',
    label: '向后移动',
    shortLabel: '后退',
    defaultCode: 'KeyS',
    category: 'movement',
    fallbackCodes: ['ArrowDown'],
  },
  {
    id: 'left',
    label: '向左平移',
    shortLabel: '左移',
    defaultCode: 'KeyA',
    category: 'movement',
    fallbackCodes: ['ArrowLeft'],
  },
  {
    id: 'right',
    label: '向右平移',
    shortLabel: '右移',
    defaultCode: 'KeyD',
    category: 'movement',
    fallbackCodes: ['ArrowRight'],
  },
  {
    id: 'jump',
    label: '跳跃 / 爬升推进',
    shortLabel: '跳跃',
    defaultCode: 'Space',
    category: 'movement',
  },
  {
    id: 'descend',
    label: '下降 / 俯冲',
    shortLabel: '下降',
    defaultCode: 'ControlLeft',
    category: 'movement',
    fallbackCodes: ['ControlRight', 'KeyZ'],
  },
  {
    id: 'sprint',
    label: '喷气 / 冲刺加速',
    shortLabel: '冲刺',
    defaultCode: 'ShiftLeft',
    category: 'movement',
    fallbackCodes: ['ShiftRight'],
  },
  {
    id: 'interact',
    label: '交互 / 视角旋转辅助',
    shortLabel: '交互',
    defaultCode: 'KeyE',
    category: 'camera',
  },
  {
    id: 'cameraMode',
    label: '切换相机视角模式',
    shortLabel: '视角',
    defaultCode: 'Tab',
    category: 'camera',
  },
  {
    id: 'focus',
    label: '聚焦光标瞄准点',
    shortLabel: '聚焦',
    defaultCode: 'KeyF',
    category: 'camera',
  },
  {
    id: 'levelHorizon',
    label: '一键平视归正地平线',
    shortLabel: '归正',
    defaultCode: 'Backslash',
    category: 'camera',
  },
  {
    id: 'pause',
    label: '暂停 / 恢复游戏',
    shortLabel: '暂停',
    defaultCode: 'KeyP',
    category: 'system',
  },
];

export const DEFAULT_KEY_BINDINGS: Record<string, string> = KEY_BINDING_ACTIONS.reduce(
  (acc, item) => {
    acc[item.id] = item.defaultCode;
    return acc;
  },
  {} as Record<string, string>,
);

export interface KeyboardBindingPreset {
  readonly id: string;
  readonly label: string;
  readonly desc: string;
  readonly bindings: Record<string, string>;
}

export const KEYBOARD_BINDING_PRESETS: ReadonlyArray<KeyboardBindingPreset> = [
  {
    id: 'wasd_standard',
    label: '标准 WASD',
    desc: '经典左手移动 + 空格跳跃 + 左Ctrl下降',
    bindings: { ...DEFAULT_KEY_BINDINGS },
  },
  {
    id: 'esdf_pro',
    label: '探险 ESDF',
    desc: '整体右移一格，释放更多左侧快捷键空间',
    bindings: {
      forward: 'KeyE',
      backward: 'KeyD',
      left: 'KeyS',
      right: 'KeyF',
      jump: 'Space',
      descend: 'KeyA',
      sprint: 'ShiftLeft',
      interact: 'KeyR',
      cameraMode: 'Tab',
      focus: 'KeyG',
      levelHorizon: 'Backslash',
      pause: 'KeyP',
    },
  },
  {
    id: 'arrows_right',
    label: '右手方向键',
    desc: '方向键控位 + 右Shift冲刺 + Enter跳跃',
    bindings: {
      forward: 'ArrowUp',
      backward: 'ArrowDown',
      left: 'ArrowLeft',
      right: 'ArrowRight',
      jump: 'Space',
      descend: 'ControlRight',
      sprint: 'ShiftRight',
      interact: 'Enter',
      cameraMode: 'Tab',
      focus: 'KeyF',
      levelHorizon: 'Backslash',
      pause: 'KeyP',
    },
  },
  {
    id: 'ijkl_compact',
    label: '右手 IJKL',
    desc: '适合左手鼠标/触控板玩家反手操作',
    bindings: {
      forward: 'KeyI',
      backward: 'KeyK',
      left: 'KeyJ',
      right: 'KeyL',
      jump: 'Space',
      descend: 'KeyN',
      sprint: 'ShiftRight',
      interact: 'KeyO',
      cameraMode: 'KeyU',
      focus: 'KeyH',
      levelHorizon: 'Backslash',
      pause: 'KeyP',
    },
  },
];

export function resolveKeyBindings(raw?: Record<string, string> | null): Record<string, string> {
  const merged: Record<string, string> = { ...DEFAULT_KEY_BINDINGS };
  if (raw && typeof raw === 'object') {
    for (const key of Object.keys(DEFAULT_KEY_BINDINGS)) {
      const val = raw[key];
      if (typeof val === 'string' && val.trim().length > 0) {
        merged[key] = val.trim();
      }
    }
  }
  return merged;
}

export function assignKeyBinding(
  current: Record<string, string> | undefined,
  actionId: string,
  newCode: string,
): { bindings: Record<string, string>; swappedActionId: string | null } {
  const base = resolveKeyBindings(current);
  if (!newCode || !(actionId in base)) {
    return { bindings: base, swappedActionId: null };
  }
  const previousCode = base[actionId];
  let swappedActionId: string | null = null;
  for (const [otherId, otherCode] of Object.entries(base)) {
    if (otherId !== actionId && otherCode === newCode) {
      base[otherId] = previousCode;
      swappedActionId = otherId;
      break;
    }
  }
  base[actionId] = newCode;
  return { bindings: base, swappedActionId };
}

export function matchesActionKey(
  keysHeld: ReadonlySet<string>,
  keyBindings: Record<string, string> | undefined,
  actionId: string,
  extraCodes: ReadonlyArray<string> = [],
): boolean {
  const resolved = keyBindings ?? DEFAULT_KEY_BINDINGS;
  const bound = resolved[actionId] ?? DEFAULT_KEY_BINDINGS[actionId];
  if (bound && keysHeld.has(bound)) return true;
  for (const code of extraCodes) {
    if (keysHeld.has(code)) return true;
  }
  return false;
}

export function matchesSingleKeyEvent(
  code: string,
  keyBindings: Record<string, string> | undefined,
  actionId: string,
): boolean {
  const bound = keyBindings?.[actionId] ?? DEFAULT_KEY_BINDINGS[actionId];
  return Boolean(bound && code === bound);
}

const KEY_CODE_LABEL_MAP: Record<string, string> = {
  Escape: 'ESC',
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  Backspace: 'BKSP',
  Tab: 'TAB',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  CapsLock: 'CAPS',
  Semicolon: ';',
  Quote: "'",
  Enter: 'ENTER',
  ShiftLeft: 'L-SHIFT',
  ShiftRight: 'R-SHIFT',
  Comma: ',',
  Period: '.',
  Slash: '/',
  ControlLeft: 'CTRL',
  ControlRight: 'R-CTRL',
  AltLeft: 'ALT',
  AltRight: 'R-ALT',
  MetaLeft: 'WIN',
  MetaRight: 'R-WIN',
  Space: 'SPACE',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
};

export function formatKeyCodeShort(code: string): string {
  if (!code) return '?';
  if (KEY_CODE_LABEL_MAP[code]) return KEY_CODE_LABEL_MAP[code];
  if (code.startsWith('Key') && code.length === 4) return code.slice(3);
  if (code.startsWith('Digit') && code.length === 6) return code.slice(5);
  if (code.startsWith('Numpad')) return `NUM${code.slice(6)}`;
  return code.toUpperCase();
}

export interface VirtualKeyCapSpec {
  readonly code: string;
  readonly label: string;
  readonly widthU: number;
}

export const KEYBOARD_VISUAL_ROWS: ReadonlyArray<ReadonlyArray<VirtualKeyCapSpec>> = [
  [
    { code: 'Escape', label: 'ESC', widthU: 1 },
    { code: 'Digit1', label: '1', widthU: 1 },
    { code: 'Digit2', label: '2', widthU: 1 },
    { code: 'Digit3', label: '3', widthU: 1 },
    { code: 'Digit4', label: '4', widthU: 1 },
    { code: 'Digit5', label: '5', widthU: 1 },
    { code: 'Digit6', label: '6', widthU: 1 },
    { code: 'Digit7', label: '7', widthU: 1 },
    { code: 'Digit8', label: '8', widthU: 1 },
    { code: 'Digit9', label: '9', widthU: 1 },
    { code: 'Digit0', label: '0', widthU: 1 },
    { code: 'Minus', label: '-', widthU: 1 },
    { code: 'Equal', label: '=', widthU: 1 },
    { code: 'Backspace', label: '⌫', widthU: 1.75 },
  ],
  [
    { code: 'Tab', label: 'TAB', widthU: 1.45 },
    { code: 'KeyQ', label: 'Q', widthU: 1 },
    { code: 'KeyW', label: 'W', widthU: 1 },
    { code: 'KeyE', label: 'E', widthU: 1 },
    { code: 'KeyR', label: 'R', widthU: 1 },
    { code: 'KeyT', label: 'T', widthU: 1 },
    { code: 'KeyY', label: 'Y', widthU: 1 },
    { code: 'KeyU', label: 'U', widthU: 1 },
    { code: 'KeyI', label: 'I', widthU: 1 },
    { code: 'KeyO', label: 'O', widthU: 1 },
    { code: 'KeyP', label: 'P', widthU: 1 },
    { code: 'BracketLeft', label: '[', widthU: 1 },
    { code: 'BracketRight', label: ']', widthU: 1 },
    { code: 'Backslash', label: '\\', widthU: 1.3 },
  ],
  [
    { code: 'CapsLock', label: 'CAPS', widthU: 1.75 },
    { code: 'KeyA', label: 'A', widthU: 1 },
    { code: 'KeyS', label: 'S', widthU: 1 },
    { code: 'KeyD', label: 'D', widthU: 1 },
    { code: 'KeyF', label: 'F', widthU: 1 },
    { code: 'KeyG', label: 'G', widthU: 1 },
    { code: 'KeyH', label: 'H', widthU: 1 },
    { code: 'KeyJ', label: 'J', widthU: 1 },
    { code: 'KeyK', label: 'K', widthU: 1 },
    { code: 'KeyL', label: 'L', widthU: 1 },
    { code: 'Semicolon', label: ';', widthU: 1 },
    { code: 'Quote', label: "'", widthU: 1 },
    { code: 'Enter', label: 'ENTER', widthU: 2.0 },
  ],
  [
    { code: 'ShiftLeft', label: 'SHIFT', widthU: 2.1 },
    { code: 'KeyZ', label: 'Z', widthU: 1 },
    { code: 'KeyX', label: 'X', widthU: 1 },
    { code: 'KeyC', label: 'C', widthU: 1 },
    { code: 'KeyV', label: 'V', widthU: 1 },
    { code: 'KeyB', label: 'B', widthU: 1 },
    { code: 'KeyN', label: 'N', widthU: 1 },
    { code: 'KeyM', label: 'M', widthU: 1 },
    { code: 'Comma', label: ',', widthU: 1 },
    { code: 'Period', label: '.', widthU: 1 },
    { code: 'Slash', label: '/', widthU: 1 },
    { code: 'ArrowUp', label: '↑', widthU: 1 },
    { code: 'ShiftRight', label: 'R-SHF', widthU: 1.65 },
  ],
  [
    { code: 'ControlLeft', label: 'CTRL', widthU: 1.35 },
    { code: 'MetaLeft', label: 'SYS', widthU: 1.15 },
    { code: 'AltLeft', label: 'ALT', widthU: 1.25 },
    { code: 'Space', label: 'SPACE', widthU: 5.5 },
    { code: 'AltRight', label: 'ALT', widthU: 1.15 },
    { code: 'ControlRight', label: 'R-CTL', widthU: 1.35 },
    { code: 'ArrowLeft', label: '←', widthU: 1 },
    { code: 'ArrowDown', label: '↓', widthU: 1 },
    { code: 'ArrowRight', label: '→', widthU: 1 },
  ],
];

// ---- Mouse Config & Helpers ----

export interface MouseAdaptationConfig {
  sensitivity: number;
  invertY: boolean;
  smoothScroll: boolean;
  wheelZoomSpeed?: number;
  invertScroll?: boolean;
}

export const DEFAULT_MOUSE_CONFIG: Required<MouseAdaptationConfig> = {
  sensitivity: 1.0,
  invertY: false,
  smoothScroll: true,
  wheelZoomSpeed: 1.0,
  invertScroll: false,
};

export function resolveMouseConfig(
  raw?: Partial<MouseAdaptationConfig> | null,
): Required<MouseAdaptationConfig> {
  return {
    sensitivity:
      typeof raw?.sensitivity === 'number' && Number.isFinite(raw.sensitivity)
        ? Math.max(0.2, Math.min(3.5, raw.sensitivity))
        : DEFAULT_MOUSE_CONFIG.sensitivity,
    invertY: Boolean(raw?.invertY),
    smoothScroll: raw?.smoothScroll ?? DEFAULT_MOUSE_CONFIG.smoothScroll,
    wheelZoomSpeed:
      typeof raw?.wheelZoomSpeed === 'number' && Number.isFinite(raw.wheelZoomSpeed)
        ? Math.max(0.3, Math.min(3.0, raw.wheelZoomSpeed))
        : DEFAULT_MOUSE_CONFIG.wheelZoomSpeed,
    invertScroll: Boolean(raw?.invertScroll),
  };
}

export function applyMouseLookAdaptation(
  dx: number,
  dy: number,
  raw?: Partial<MouseAdaptationConfig> | null,
): { dx: number; dy: number } {
  const cfg = resolveMouseConfig(raw);
  return {
    dx: dx * cfg.sensitivity,
    dy: (cfg.invertY ? -dy : dy) * cfg.sensitivity,
  };
}

export function applyMouseWheelAdaptation(
  deltaY: number,
  raw?: Partial<MouseAdaptationConfig> | null,
): number {
  const cfg = resolveMouseConfig(raw);
  const signed = cfg.invertScroll ? -deltaY : deltaY;
  const speed = cfg.wheelZoomSpeed * (cfg.smoothScroll ? 1.0 : 1.35);
  return signed * speed;
}

// ---- Gamepad Config & Helpers ----

export interface GamepadAdaptationConfig {
  deadzone: number;
  vibration: boolean;
  sensitivity: number;
  invertY?: boolean;
  buttonMap?: Record<string, string>;
}

export const DEFAULT_GAMEPAD_BUTTON_MAP: Record<string, string> = {
  A: '跳跃 / 确认',
  B: '下降 / 取消',
  X: '主工具雕刻',
  Y: '切换相机视角',
  LB: '上一个工具',
  RB: '下一个工具',
  LT: '精细瞄准 / 悬停',
  RT: '高速推进 / 连发',
  Start: '暂停菜单',
  Select: '平视归正地平线',
};

export const DEFAULT_GAMEPAD_CONFIG: Required<GamepadAdaptationConfig> = {
  deadzone: 0.15,
  vibration: true,
  sensitivity: 1.2,
  invertY: false,
  buttonMap: { ...DEFAULT_GAMEPAD_BUTTON_MAP },
};

export function resolveGamepadConfig(
  raw?: Partial<GamepadAdaptationConfig> | null,
): Required<GamepadAdaptationConfig> {
  return {
    deadzone:
      typeof raw?.deadzone === 'number' && Number.isFinite(raw.deadzone)
        ? Math.max(0.03, Math.min(0.45, raw.deadzone))
        : DEFAULT_GAMEPAD_CONFIG.deadzone,
    vibration: raw?.vibration ?? DEFAULT_GAMEPAD_CONFIG.vibration,
    sensitivity:
      typeof raw?.sensitivity === 'number' && Number.isFinite(raw.sensitivity)
        ? Math.max(0.4, Math.min(3.5, raw.sensitivity))
        : DEFAULT_GAMEPAD_CONFIG.sensitivity,
    invertY: Boolean(raw?.invertY),
    buttonMap: {
      ...DEFAULT_GAMEPAD_BUTTON_MAP,
      ...(raw?.buttonMap ?? {}),
    },
  };
}

export interface RadialDeadzoneResult {
  x: number;
  y: number;
  rawMag: number;
  normMag: number;
  inDeadzone: boolean;
}

export function applyRadialDeadzone(
  rawX: number,
  rawY: number,
  deadzone: number,
  curveExponent = 1.25,
): RadialDeadzoneResult {
  const dz = Math.max(0.01, Math.min(0.85, deadzone));
  const rawMag = Math.min(1, Math.hypot(rawX, rawY));
  if (rawMag <= dz || rawMag < 1e-6) {
    return { x: 0, y: 0, rawMag, normMag: 0, inDeadzone: true };
  }
  const linear = (rawMag - dz) / (1 - dz);
  const curved = Math.pow(Math.min(1, Math.max(0, linear)), curveExponent);
  const invRaw = 1 / rawMag;
  return {
    x: rawX * invRaw * curved,
    y: rawY * invRaw * curved,
    rawMag,
    normMag: curved,
    inDeadzone: false,
  };
}

export interface StandardGamepadSnapshot {
  connected: boolean;
  id: string;
  leftStick: { x: number; y: number };
  rightStick: { x: number; y: number };
  lt: number;
  rt: number;
  buttons: Record<string, boolean>;
}

export const EMPTY_GAMEPAD_SNAPSHOT: StandardGamepadSnapshot = {
  connected: false,
  id: '未检测到物理手柄 (支持点击测试模拟)',
  leftStick: { x: 0, y: 0 },
  rightStick: { x: 0, y: 0 },
  lt: 0,
  rt: 0,
  buttons: {},
};

const GAMEPAD_BUTTON_INDEX_NAMES: ReadonlyArray<string> = [
  'A',
  'B',
  'X',
  'Y',
  'LB',
  'RB',
  'LT',
  'RT',
  'Select',
  'Start',
  'LS',
  'RS',
  'DUp',
  'DDown',
  'DLeft',
  'DRight',
  'Home',
];

export function readPrimaryGamepadSnapshot(): StandardGamepadSnapshot {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return EMPTY_GAMEPAD_SNAPSHOT;
  }
  const pads = navigator.getGamepads();
  const pad = Array.from(pads).find((p): p is Gamepad => Boolean(p && p.connected));
  if (!pad) return EMPTY_GAMEPAD_SNAPSHOT;

  const buttons: Record<string, boolean> = {};
  pad.buttons.forEach((btn, idx) => {
    const name = GAMEPAD_BUTTON_INDEX_NAMES[idx] ?? `B${idx}`;
    buttons[name] = Boolean(btn?.pressed || (btn?.value ?? 0) > 0.35);
  });

  return {
    connected: true,
    id: pad.id || 'Standard Gamepad',
    leftStick: { x: pad.axes[0] ?? 0, y: pad.axes[1] ?? 0 },
    rightStick: { x: pad.axes[2] ?? 0, y: pad.axes[3] ?? 0 },
    lt: pad.buttons[6]?.value ?? 0,
    rt: pad.buttons[7]?.value ?? 0,
    buttons,
  };
}

export async function triggerGamepadVibration(
  enabled: boolean,
  durationMs = 180,
  strongMagnitude = 0.65,
  weakMagnitude = 0.35,
): Promise<boolean> {
  if (!enabled || typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return false;
  }
  const pads = navigator.getGamepads();
  for (const pad of pads) {
    if (!pad || !pad.connected) continue;
    const actuator = (pad as Gamepad & {
      vibrationActuator?: {
        playEffect?: (
          type: string,
          params: {
            startDelay?: number;
            duration: number;
            weakMagnitude: number;
            strongMagnitude: number;
          },
        ) => Promise<string>;
      };
    }).vibrationActuator;
    if (actuator?.playEffect) {
      try {
        await actuator.playEffect('dual-rumble', {
          startDelay: 0,
          duration: durationMs,
          weakMagnitude,
          strongMagnitude,
        });
        return true;
      } catch {
        return false;
      }
    }
  }
  return false;
}

// ---- Remote Control Config & Hardware Keys ----

export interface RemoteAdaptationConfig {
  dpadSensitivity: number;
  focusRing: boolean;
  okLongPressAction?: 'radial' | 'pause' | 'interact';
  autoHideTouchOnRemote?: boolean;
}

export const DEFAULT_REMOTE_CONFIG: Required<RemoteAdaptationConfig> = {
  dpadSensitivity: 1.0,
  focusRing: true,
  okLongPressAction: 'radial',
  autoHideTouchOnRemote: false,
};

export function resolveRemoteConfig(
  raw?: Partial<RemoteAdaptationConfig> | null,
): Required<RemoteAdaptationConfig> {
  return {
    dpadSensitivity:
      typeof raw?.dpadSensitivity === 'number' && Number.isFinite(raw.dpadSensitivity)
        ? Math.max(0.4, Math.min(2.5, raw.dpadSensitivity))
        : DEFAULT_REMOTE_CONFIG.dpadSensitivity,
    focusRing: raw?.focusRing ?? DEFAULT_REMOTE_CONFIG.focusRing,
    okLongPressAction:
      raw?.okLongPressAction === 'pause' || raw?.okLongPressAction === 'interact'
        ? raw.okLongPressAction
        : 'radial',
    autoHideTouchOnRemote: Boolean(raw?.autoHideTouchOnRemote),
  };
}

export interface RemoteButtonDef {
  readonly id: string;
  readonly label: string;
  readonly matchCodes: ReadonlyArray<string>;
  readonly actionDesc: string;
}

export const REMOTE_BUTTON_DEFS: ReadonlyArray<RemoteButtonDef> = [
  { id: 'power', label: '电源/暂停', matchCodes: ['Power', 'KeyP'], actionDesc: '切换暂停状态' },
  { id: 'up', label: '向上 (↑)', matchCodes: ['ArrowUp'], actionDesc: '前移 / 焦点上移' },
  { id: 'down', label: '向下 (↓)', matchCodes: ['ArrowDown'], actionDesc: '后移 / 焦点下移' },
  { id: 'left', label: '向左 (←)', matchCodes: ['ArrowLeft'], actionDesc: '左移 / 焦点左移' },
  { id: 'right', label: '向右 (→)', matchCodes: ['ArrowRight'], actionDesc: '右移 / 焦点右移' },
  { id: 'ok', label: '确认 (OK)', matchCodes: ['Enter', 'NumpadEnter', 'Select'], actionDesc: '点击交互 / 激活控件' },
  { id: 'back', label: '返回 (BACK)', matchCodes: ['Backspace', 'Escape', 'BrowserBack'], actionDesc: '关闭面板 / 返回上一级' },
  { id: 'home', label: '主页 (HOME)', matchCodes: ['Home', 'KeyH'], actionDesc: '聚焦相机到星球地平线' },
  { id: 'menu', label: '菜单 (MENU)', matchCodes: ['ContextMenu', 'F2'], actionDesc: '呼出系统菜单' },
  { id: 'vol_up', label: '缩放+ / Vol+', matchCodes: ['AudioVolumeUp', 'Equal', 'NumpadAdd'], actionDesc: '拉近相机视距' },
  { id: 'vol_down', label: '缩放- / Vol-', matchCodes: ['AudioVolumeDown', 'Minus', 'NumpadSubtract'], actionDesc: '拉远相机视距' },
  { id: 'media', label: '播放 / 暂停', matchCodes: ['MediaPlayPause', 'Space'], actionDesc: '暂停 / 恢复物理模拟' },
];

export function matchRemoteButtonFromCode(code: string): string | null {
  for (const def of REMOTE_BUTTON_DEFS) {
    if (def.matchCodes.includes(code)) {
      return def.id;
    }
  }
  return null;
}

// ---- Touch Adaptation Config & Gesture Recognizer ----

export type TouchOverlayLayoutMode = 'standard' | 'left_handed' | 'compact';

export interface TouchAdaptationConfig {
  showVirtualPad: boolean;
  opacity: number;
  layout: string;
  padScale?: number;
  hapticFeedback?: boolean;
}

export const DEFAULT_TOUCH_CONFIG: Required<TouchAdaptationConfig> = {
  showVirtualPad: true,
  opacity: 0.75,
  layout: 'standard',
  padScale: 1.0,
  hapticFeedback: true,
};

export function resolveTouchConfig(
  raw?: Partial<TouchAdaptationConfig> | null,
): Required<TouchAdaptationConfig> {
  const layout: TouchOverlayLayoutMode =
    raw?.layout === 'left_handed' || raw?.layout === 'compact' ? raw.layout : 'standard';
  return {
    showVirtualPad: raw?.showVirtualPad ?? DEFAULT_TOUCH_CONFIG.showVirtualPad,
    opacity:
      typeof raw?.opacity === 'number' && Number.isFinite(raw.opacity)
        ? Math.max(0.25, Math.min(1.0, raw.opacity))
        : DEFAULT_TOUCH_CONFIG.opacity,
    layout,
    padScale:
      typeof raw?.padScale === 'number' && Number.isFinite(raw.padScale)
        ? Math.max(0.75, Math.min(1.35, raw.padScale))
        : DEFAULT_TOUCH_CONFIG.padScale,
    hapticFeedback: raw?.hapticFeedback ?? DEFAULT_TOUCH_CONFIG.hapticFeedback,
  };
}

export function classifyTouchTestGesture(params: {
  pointerCount: number;
  movedPx: number;
  durationMs: number;
  pinchDeltaPx?: number;
}): string {
  const { pointerCount, movedPx, durationMs, pinchDeltaPx = 0 } = params;
  if (pointerCount >= 3) return `${pointerCount} 指多点同步触控`;
  if (pointerCount === 2) {
    if (Math.abs(pinchDeltaPx) > 8) {
      return pinchDeltaPx > 0 ? '双指张开放大 (Pinch-Out)' : '双指捏合缩小 (Pinch-In)';
    }
    return '双指平移旋转 (2-Finger Pan)';
  }
  if (durationMs > 460 && movedPx < 10) return '长按触发径向轮盘 (Long-Press)';
  if (movedPx >= 10) return '单指滑动雕刻 / 转向 (Drag)';
  return '单指精准点击 (Tap)';
}
