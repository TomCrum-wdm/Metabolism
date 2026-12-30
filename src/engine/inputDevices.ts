/**
 * Unified Peripheral Adaptation Engine
 * - Keyboard keymap definitions, presets, conflict resolution & 65% mechanical visual layout
 * - Mouse curve & wheel transform helpers
 * - Gamepad radial deadzone math, button remap & haptic trigger helper
 * - Smart TV / STB Remote layout & key-to-remote matcher
 * - Touch overlay adaptation & multi-touch gesture classification
 */

import {
  DEFAULT_GAMEPAD_MOVEMENT_SCHEME,
  GamepadMovementSchemeId,
  resolveGamepadMovementScheme,
} from './gamepadMovementControl';
import {
  DetectedStickAxisIndices,
  detectHardwareStickAxesLatched,
  IDLE_STICK_SAMPLE,
  normalizeStickVector,
  StickAxisPreset,
  StickSample,
} from './stickCameraControl';

export type KeyBindingActionCategory =
  | 'movement'
  | 'camera'
  | 'workspace'
  | 'panels'
  | 'tools'
  | 'render'
  | 'system';

export const KEY_BINDING_CATEGORY_META: ReadonlyArray<{
  readonly id: KeyBindingActionCategory;
  readonly label: string;
  readonly shortLabel: string;
}> = [
  { id: 'workspace', label: '工作台切换', shortLabel: '工作台' },
  { id: 'movement', label: '移动操控', shortLabel: '移动' },
  { id: 'camera', label: '视角调度', shortLabel: '视角' },
  { id: 'panels', label: '面板与窗口', shortLabel: '面板' },
  { id: 'tools', label: '工具快捷槽', shortLabel: '工具' },
  { id: 'render', label: '渲染与模拟', shortLabel: '渲染' },
  { id: 'system', label: '系统与编辑', shortLabel: '系统' },
];

export interface KeyBindingActionMeta {
  readonly id: string;
  readonly label: string;
  readonly shortLabel: string;
  readonly defaultCode: string;
  readonly category: KeyBindingActionCategory;
  readonly fallbackCodes?: ReadonlyArray<string>;
  /** True when the action naturally binds to a standalone modifier key (e.g. Left Ctrl / Left Shift). */
  readonly allowStandaloneModifier?: boolean;
}

export const KEY_BINDING_ACTIONS: ReadonlyArray<KeyBindingActionMeta> = [
  // ---- Movement (7) ----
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
    allowStandaloneModifier: true,
  },
  {
    id: 'sprint',
    label: '喷气 / 冲刺加速',
    shortLabel: '冲刺',
    defaultCode: 'ShiftLeft',
    category: 'movement',
    fallbackCodes: ['ShiftRight'],
    allowStandaloneModifier: true,
  },

  // ---- Camera (7) ----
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
    id: 'locomotionCycle',
    label: '轮换移动操控模式',
    shortLabel: '移控',
    defaultCode: 'KeyH',
    category: 'camera',
  },
  {
    id: 'orbitUnlock',
    label: '解锁/锁定 360° 极点环绕',
    shortLabel: '极点',
    defaultCode: 'KeyO',
    category: 'camera',
  },
  {
    id: 'toggleGyro',
    label: '显示/隐藏三维陀螺仪',
    shortLabel: '陀螺',
    defaultCode: 'F7',
    category: 'camera',
  },

  // ---- Workspace & Layout Switching (12) ----
  {
    id: 'layoutCycle',
    label: '轮换 UI 布局工作台',
    shortLabel: '换布局',
    defaultCode: 'F4',
    category: 'workspace',
  },
  {
    id: 'layoutObservatory',
    label: '切换至：天文台布局',
    shortLabel: '天文台',
    defaultCode: 'Ctrl+Digit1',
    category: 'workspace',
  },
  {
    id: 'layoutWorkstation',
    label: '切换至：经典工作站布局',
    shortLabel: '工作站',
    defaultCode: 'Ctrl+Digit2',
    category: 'workspace',
  },
  {
    id: 'layoutSpore',
    label: '切换至：孢子紧凑布局',
    shortLabel: '孢子版',
    defaultCode: 'Ctrl+Digit3',
    category: 'workspace',
  },
  {
    id: 'layoutStudioPro',
    label: '切换至：专业工作台布局',
    shortLabel: '专业台',
    defaultCode: 'Ctrl+Digit4',
    category: 'workspace',
  },
  {
    id: 'wsGame',
    label: '工作台：游戏探索',
    shortLabel: '探索台',
    defaultCode: 'Alt+Digit1',
    category: 'workspace',
  },
  {
    id: 'wsModeling',
    label: '工作台：体素建模',
    shortLabel: '建模台',
    defaultCode: 'Alt+Digit2',
    category: 'workspace',
  },
  {
    id: 'wsRendering',
    label: '工作台：渲染着色',
    shortLabel: '渲染台',
    defaultCode: 'Alt+Digit3',
    category: 'workspace',
  },
  {
    id: 'wsVideo',
    label: '工作台：导演剪辑',
    shortLabel: '导演台',
    defaultCode: 'Alt+Digit4',
    category: 'workspace',
  },
  {
    id: 'wsGeology',
    label: '工作台：地质勘测',
    shortLabel: '勘测台',
    defaultCode: 'Alt+Digit5',
    category: 'workspace',
  },
  {
    id: 'wsMetabolism',
    label: '工作台：生态代谢',
    shortLabel: '生态台',
    defaultCode: 'Alt+Digit6',
    category: 'workspace',
  },
  {
    id: 'wsCosmos',
    label: '工作台：宇宙引力',
    shortLabel: '宇宙台',
    defaultCode: 'Alt+Digit7',
    category: 'workspace',
  },

  // ---- Panels, Docks & Modals (15) ----
  {
    id: 'panelSurvey',
    label: '打开/关闭：地质勘测面板',
    shortLabel: '勘测',
    defaultCode: 'KeyU',
    category: 'panels',
  },
  {
    id: 'panelSystem',
    label: '打开/关闭：系统设置面板',
    shortLabel: '设置',
    defaultCode: 'F2',
    category: 'panels',
  },
  {
    id: 'panelDebug',
    label: '打开/关闭：调试探测面板',
    shortLabel: '调试',
    defaultCode: 'F3',
    category: 'panels',
  },
  {
    id: 'panelArchitecture',
    label: '打开/关闭：架构观测台',
    shortLabel: '架构',
    defaultCode: 'F8',
    category: 'panels',
  },
  {
    id: 'panelCompanion',
    label: '打开/关闭：亲子伴学面板',
    shortLabel: '伴学',
    defaultCode: 'F6',
    category: 'panels',
  },
  {
    id: 'panelGravity',
    label: '打开/关闭：宇宙引力面板',
    shortLabel: '引力',
    defaultCode: 'F9',
    category: 'panels',
  },
  {
    id: 'panelAtmos',
    label: '打开/关闭：大气热力面板',
    shortLabel: '大气',
    defaultCode: 'KeyC',
    category: 'panels',
  },
  {
    id: 'panelMetabolism',
    label: '打开/关闭：生态代谢面板',
    shortLabel: '代谢',
    defaultCode: 'KeyJ',
    category: 'panels',
  },
  {
    id: 'panelStudio',
    label: '打开/关闭：工具工坊面板',
    shortLabel: '工坊',
    defaultCode: 'Alt+KeyS',
    category: 'panels',
  },
  {
    id: 'panelObservatory',
    label: '打开/关闭：行星观测台面板',
    shortLabel: '观测',
    defaultCode: 'Alt+KeyO',
    category: 'panels',
  },
  {
    id: 'modalSeed',
    label: '打开/关闭：世界种子与存档',
    shortLabel: '种子',
    defaultCode: 'KeyB',
    category: 'panels',
  },
  {
    id: 'modalMaps',
    label: '打开/关闭：地图总览窗口',
    shortLabel: '地图',
    defaultCode: 'KeyN',
    category: 'panels',
  },
  {
    id: 'modalDirector',
    label: '打开/关闭：导演摄影棚',
    shortLabel: '导演',
    defaultCode: 'Alt+KeyD',
    category: 'panels',
  },
  {
    id: 'toggleLeftDock',
    label: '显示/隐藏左侧工具栏',
    shortLabel: '左栏',
    defaultCode: 'BracketLeft',
    category: 'panels',
  },
  {
    id: 'toggleBottomDock',
    label: '显示/隐藏底部参数栏',
    shortLabel: '底栏',
    defaultCode: 'BracketRight',
    category: 'panels',
  },

  // ---- Tool Quick Slots (13) ----
  {
    id: 'toolProbe',
    label: '工具：探测仪',
    shortLabel: '探测',
    defaultCode: 'KeyI',
    category: 'tools',
  },
  {
    id: 'toolCarve',
    label: '工具：雕刻铲',
    shortLabel: '雕刻',
    defaultCode: 'Digit1',
    category: 'tools',
  },
  {
    id: 'toolTunnel',
    label: '工具：钻洞掘进',
    shortLabel: '钻洞',
    defaultCode: 'Digit2',
    category: 'tools',
  },
  {
    id: 'toolLaser',
    label: '工具：脉冲激光',
    shortLabel: '激光',
    defaultCode: 'Digit3',
    category: 'tools',
  },
  {
    id: 'toolContinuousLaser',
    label: '工具：连续激光',
    shortLabel: '连激',
    defaultCode: 'Digit4',
    category: 'tools',
  },
  {
    id: 'toolMegaLaser',
    label: '工具：超级巨炮激光',
    shortLabel: '巨炮',
    defaultCode: 'Digit5',
    category: 'tools',
  },
  {
    id: 'toolExplosion',
    label: '工具：常规爆破',
    shortLabel: '爆破',
    defaultCode: 'Digit6',
    category: 'tools',
  },
  {
    id: 'toolNuke',
    label: '工具：核弹冲击',
    shortLabel: '核弹',
    defaultCode: 'Digit7',
    category: 'tools',
  },
  {
    id: 'toolBurn',
    label: '工具：烈焰焚烧',
    shortLabel: '焚烧',
    defaultCode: 'Digit8',
    category: 'tools',
  },
  {
    id: 'toolMagma',
    label: '工具：倾泻岩浆',
    shortLabel: '岩浆',
    defaultCode: 'Digit9',
    category: 'tools',
  },
  {
    id: 'toolWater',
    label: '工具：注水造海',
    shortLabel: '注水',
    defaultCode: 'Digit0',
    category: 'tools',
  },
  {
    id: 'toolDrain',
    label: '工具：抽水排空',
    shortLabel: '抽水',
    defaultCode: 'KeyX',
    category: 'tools',
  },
  {
    id: 'toolTractorBeam',
    label: '工具：牵引光束',
    shortLabel: '牵引',
    defaultCode: 'KeyY',
    category: 'tools',
  },

  // ---- Render & Simulation (7) ----
  {
    id: 'toggleRenderMode',
    label: '切换体素 / 平滑渲染',
    shortLabel: '渲染态',
    defaultCode: 'KeyV',
    category: 'render',
  },
  {
    id: 'cycleOverlay',
    label: '切换叠加视图（材质/温压/密度）',
    shortLabel: '叠加层',
    defaultCode: 'KeyT',
    category: 'render',
  },
  {
    id: 'toggleSimPause',
    label: '暂停 / 继续物理模拟',
    shortLabel: '冻模拟',
    defaultCode: 'KeyK',
    category: 'render',
  },
  {
    id: 'toggleGravityVectors',
    label: '显示/隐藏引力矢量',
    shortLabel: '引力线',
    defaultCode: 'KeyG',
    category: 'render',
  },
  {
    id: 'toggleMetabolismLock',
    label: '切换代谢体素锁定',
    shortLabel: '代谢锁',
    defaultCode: 'KeyL',
    category: 'render',
  },
  {
    id: 'reselectLanding',
    label: '重选降落点（着陆模式）',
    shortLabel: '重着陆',
    defaultCode: 'KeyR',
    category: 'render',
  },
  {
    id: 'toggleSemanticMesh',
    label: '切换语义网格总览',
    shortLabel: '语义网',
    defaultCode: 'Ctrl+KeyK',
    category: 'render',
  },

  // ---- System & Editing (8) ----
  {
    id: 'pause',
    label: '暂停 / 恢复游戏',
    shortLabel: '暂停',
    defaultCode: 'KeyP',
    category: 'system',
  },
  {
    id: 'undo',
    label: '撤销上一步',
    shortLabel: '撤销',
    defaultCode: 'Ctrl+KeyZ',
    category: 'system',
  },
  {
    id: 'redo',
    label: '重做下一步',
    shortLabel: '重做',
    defaultCode: 'Ctrl+KeyY',
    category: 'system',
  },
  {
    id: 'maximizeArea',
    label: '全屏单个模块（Blender 模式）',
    shortLabel: '全模块',
    defaultCode: 'Ctrl+Space',
    category: 'system',
  },
  {
    id: 'screenshot',
    label: '快速截图',
    shortLabel: '截图',
    defaultCode: 'F10',
    category: 'system',
  },
  {
    id: 'toggleFullscreen',
    label: '浏览器全屏切换',
    shortLabel: '全屏',
    defaultCode: 'F11',
    category: 'system',
  },
  {
    id: 'toggleMute',
    label: '静音 / 开启音效',
    shortLabel: '静音',
    defaultCode: 'KeyM',
    category: 'system',
  },
  {
    id: 'toggleIconOnly',
    label: '纯图标显示模式切换',
    shortLabel: '纯图标',
    defaultCode: 'Shift+F8',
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
    desc: '经典左手移动 + 空格跳跃 + 左Ctrl下降 + 全套工作台/工具快捷键',
    bindings: { ...DEFAULT_KEY_BINDINGS },
  },
  {
    id: 'esdf_pro',
    label: '探险 ESDF',
    desc: '整体右移一格，释放更多左侧快捷键空间',
    bindings: {
      ...DEFAULT_KEY_BINDINGS,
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
      toggleGravityVectors: 'KeyW',
      reselectLanding: 'KeyZ',
    },
  },
  {
    id: 'arrows_right',
    label: '右手方向键',
    desc: '方向键控位 + 右Shift冲刺 + Enter交互',
    bindings: {
      ...DEFAULT_KEY_BINDINGS,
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
      ...DEFAULT_KEY_BINDINGS,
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
      toolProbe: 'KeyQ',
      toggleSimPause: 'KeyZ',
      toggleMetabolismLock: 'Comma',
      orbitUnlock: 'Period',
      panelSurvey: 'Semicolon',
      panelMetabolism: 'KeyE',
      locomotionCycle: 'Quote',
      modalMaps: 'Slash',
    },
  },
];

export function isModifierKeyCode(code: string): boolean {
  return (
    code === 'ControlLeft' ||
    code === 'ControlRight' ||
    code === 'AltLeft' ||
    code === 'AltRight' ||
    code === 'ShiftLeft' ||
    code === 'ShiftRight' ||
    code === 'MetaLeft' ||
    code === 'MetaRight'
  );
}

/**
 * Canonicalizes a keybinding string (single physical code like "KeyW" or combo like "Ctrl+Alt+Digit1").
 */
export function normalizeKeyCombo(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (!trimmed.includes('+')) return trimmed;
  const parts = trimmed.split('+').map((p) => p.trim()).filter(Boolean);
  let ctrl = false;
  let alt = false;
  let shift = false;
  let meta = false;
  let baseCode = '';
  for (const part of parts) {
    const low = part.toLowerCase();
    if (low === 'ctrl' || low === 'control') ctrl = true;
    else if (low === 'alt' || low === 'option') alt = true;
    else if (low === 'shift') shift = true;
    else if (low === 'meta' || low === 'cmd' || low === 'win' || low === 'super') meta = true;
    else baseCode = part;
  }
  if (!baseCode) return trimmed;
  const out: string[] = [];
  if (ctrl) out.push('Ctrl');
  if (alt) out.push('Alt');
  if (shift) out.push('Shift');
  if (meta) out.push('Meta');
  out.push(baseCode);
  return out.join('+');
}

/**
 * Builds a canonical binding string from a physical KeyboardEvent.
 * Standalone modifiers keep their physical side code when no other key is pressed.
 */
export function formatKeyBindingFromEvent(e: {
  code: string;
  ctrlKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  metaKey?: boolean;
}): string {
  if (!e.code) return '';
  if (isModifierKeyCode(e.code)) return e.code;
  const out: string[] = [];
  if (e.ctrlKey) out.push('Ctrl');
  if (e.altKey) out.push('Alt');
  if (e.shiftKey) out.push('Shift');
  if (e.metaKey) out.push('Meta');
  out.push(e.code);
  return out.join('+');
}

export function resolveKeyBindings(raw?: Record<string, string> | null): Record<string, string> {
  const merged: Record<string, string> = { ...DEFAULT_KEY_BINDINGS };
  if (raw && typeof raw === 'object') {
    for (const key of Object.keys(DEFAULT_KEY_BINDINGS)) {
      const val = raw[key];
      if (typeof val === 'string' && val.trim().length > 0) {
        merged[key] = normalizeKeyCombo(val);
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
  const normalized = normalizeKeyCombo(newCode);
  if (!normalized || !(actionId in base)) {
    return { bindings: base, swappedActionId: null };
  }
  const previousCode = base[actionId];
  let swappedActionId: string | null = null;
  for (const [otherId, otherCode] of Object.entries(base)) {
    if (otherId !== actionId && otherCode === normalized) {
      base[otherId] = previousCode;
      swappedActionId = otherId;
      break;
    }
  }
  base[actionId] = normalized;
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
  if (bound && !bound.includes('+') && keysHeld.has(bound)) return true;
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

/**
 * Matches a full KeyboardEvent against either a single physical code ("KeyU", "F4")
 * or a modifier combo ("Ctrl+Digit1", "Alt+Digit2", "Shift+F8", "Ctrl+Space").
 */
export function matchesKeyBindingEvent(
  e: {
    code: string;
    ctrlKey?: boolean;
    altKey?: boolean;
    shiftKey?: boolean;
    metaKey?: boolean;
  },
  keyBindings: Record<string, string> | undefined,
  actionId: string,
): boolean {
  const raw = keyBindings?.[actionId] ?? DEFAULT_KEY_BINDINGS[actionId];
  if (!raw) return false;
  const bound = normalizeKeyCombo(raw);
  if (!bound.includes('+')) {
    if (isModifierKeyCode(bound)) {
      return e.code === bound;
    }
    if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) {
      return false;
    }
    return e.code === bound;
  }
  const parts = bound.split('+');
  const code = parts[parts.length - 1];
  const needCtrl = parts.includes('Ctrl');
  const needAlt = parts.includes('Alt');
  const needShift = parts.includes('Shift');
  const needMeta = parts.includes('Meta');
  return (
    e.code === code &&
    Boolean(e.ctrlKey) === needCtrl &&
    Boolean(e.altKey) === needAlt &&
    Boolean(e.shiftKey) === needShift &&
    Boolean(e.metaKey) === needMeta
  );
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
  Ctrl: 'CTRL',
  Alt: 'ALT',
  Shift: 'SHIFT',
  Meta: 'WIN',
};

export function formatKeyCodeShort(code: string): string {
  if (!code) return '?';
  if (code.includes('+')) {
    return normalizeKeyCombo(code)
      .split('+')
      .map((part) => formatKeyCodeShort(part))
      .join('+');
  }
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
  invertRightX?: boolean;
  invertMoveY?: boolean;
  axisPreset?: StickAxisPreset;
  movementScheme?: GamepadMovementSchemeId;
  buttonMap?: Record<string, string>;
}

export const GAMEPAD_BUTTON_ROLE_OPTIONS: ReadonlyArray<string> = [
  '跳跃 / 确认',
  '下降 / 取消',
  '主工具雕刻',
  '切换相机视角',
  '上一个工具',
  '下一个工具',
  '精细瞄准 / 悬停',
  '高速推进 / 连发',
  '呼出环形轮盘',
  '切换 UI 焦点',
  '暂停菜单',
  '平视归正地平线',
  '锁定焦点视角',
];

export const DEFAULT_GAMEPAD_BUTTON_MAP: Record<string, string> = {
  A: '跳跃 / 确认',
  B: '下降 / 取消',
  X: '主工具雕刻',
  Y: '切换相机视角',
  LB: '上一个工具',
  RB: '下一个工具',
  LT: '呼出环形轮盘',
  RT: '高速推进 / 连发',
  Select: '呼出环形轮盘',
  Start: '暂停菜单',
  RS: '切换 UI 焦点',
  Home: '平视归正地平线',
};

export const DEFAULT_GAMEPAD_CONFIG: Required<GamepadAdaptationConfig> = {
  deadzone: 0.12,
  vibration: true,
  sensitivity: 1.2,
  invertY: false,
  invertRightX: false,
  invertMoveY: false,
  axisPreset: 'auto',
  movementScheme: DEFAULT_GAMEPAD_MOVEMENT_SCHEME,
  buttonMap: { ...DEFAULT_GAMEPAD_BUTTON_MAP },
};

function resolveStickAxisPreset(v: unknown): StickAxisPreset {
  if (v === 'standard' || v === 'bt_34' || v === 'ds_25' || v === 'dual_45') {
    return v;
  }
  return 'auto';
}

export function resolveGamepadConfig(
  raw?: Partial<GamepadAdaptationConfig> | null,
): Required<GamepadAdaptationConfig> {
  const mergedMap: Record<string, string> = {
    ...DEFAULT_GAMEPAD_BUTTON_MAP,
    ...(raw?.buttonMap ?? {}),
  };
  // Migrate legacy persisted maps where no button was bound to open the radial wheel
  const hasRadialBinding = Object.values(mergedMap).includes('呼出环形轮盘');
  if (!hasRadialBinding) {
    if (mergedMap.Select === '平视归正地平线' || !mergedMap.Select) {
      mergedMap.Select = '呼出环形轮盘';
    }
    if (mergedMap.LT === '精细瞄准 / 悬停' || !mergedMap.LT) {
      mergedMap.LT = '呼出环形轮盘';
    }
  }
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
    invertRightX: Boolean(raw?.invertRightX),
    invertMoveY: Boolean(raw?.invertMoveY),
    axisPreset: resolveStickAxisPreset(raw?.axisPreset),
    movementScheme: resolveGamepadMovementScheme(raw?.movementScheme),
    buttonMap: mergedMap,
  };
}

export interface RadialDeadzoneResult {
  x: number;
  y: number;
  rawMag: number;
  normMag: number;
  inDeadzone: boolean;
}

/**
 * Radial deadzone + normalized direction mapping.
 * Uses true unclamped hypotenuse for direction normalization so diagonal inputs never exceed unit length,
 * and defaults to linear curveExponent = 1.0 so stick deflection ("power") maps directly to velocity ratio.
 */
export function applyRadialDeadzone(
  rawX: number,
  rawY: number,
  deadzone: number,
  curveExponent = 1.0,
): RadialDeadzoneResult {
  const dz = Math.max(0.01, Math.min(0.85, deadzone));
  const safeX = Number.isFinite(rawX) ? rawX : 0;
  const safeY = Number.isFinite(rawY) ? rawY : 0;
  const unclampedMag = Math.hypot(safeX, safeY);
  const rawMag = Math.min(1, unclampedMag);
  if (unclampedMag <= dz || unclampedMag < 1e-6) {
    return { x: 0, y: 0, rawMag, normMag: 0, inDeadzone: true };
  }
  const linear = (rawMag - dz) / (1 - dz);
  const curved = Math.pow(Math.min(1, Math.max(0, linear)), curveExponent);
  const dirX = safeX / unclampedMag;
  const dirY = safeY / unclampedMag;
  return {
    x: dirX * curved,
    y: dirY * curved,
    rawMag,
    normMag: curved,
    inDeadzone: false,
  };
}

export interface JoystickVelocityResult {
  /** Normalized direction X (-1..1), 0 when idle */
  dirX: number;
  /** Normalized direction Y (-1..1), 0 when idle */
  dirY: number;
  /** Stick power (0..1) linearly bound to target speed fraction */
  power: number;
  /** Target velocity X in world/camera speed units per second */
  vx: number;
  /** Target velocity Y in world/camera speed units per second */
  vy: number;
  /** True whenever stick power exceeds deadzone */
  active: boolean;
}

/**
 * Pure velocity-bound joystick integrator helper:
 * Always binds stick deflection magnitude ("power") strictly to continuous velocity (speed = power * maxSpeed),
 * never to one-shot displacement distance. Holding the stick straight forward yields steady velocity forever.
 */
export function computeJoystickVelocity(
  rawX: number,
  rawY: number,
  deadzone: number,
  maxSpeed: number,
  curveExponent = 1.0,
): JoystickVelocityResult {
  const res = applyRadialDeadzone(rawX, rawY, deadzone, curveExponent);
  if (res.inDeadzone || res.normMag <= 1e-5) {
    return { dirX: 0, dirY: 0, power: 0, vx: 0, vy: 0, active: false };
  }
  const power = res.normMag;
  const dirX = res.x / power;
  const dirY = res.y / power;
  const safeMax = Math.max(0, Number.isFinite(maxSpeed) ? maxSpeed : 0);
  const speed = power * safeMax;
  return {
    dirX,
    dirY,
    power,
    vx: dirX * speed,
    vy: dirY * speed,
    active: true,
  };
}

export interface StandardGamepadSnapshot {
  connected: boolean;
  index: number;
  id: string;
  /** Gamepad API mapping string (`"standard"` or `""` for DirectInput/custom) */
  mapping: string;
  /** Hardware report timestamp from Gamepad API (`pad.timestamp`) */
  timestamp: number;
  /** Number of currently connected pads reported by `navigator.getGamepads()` */
  connectedPadCount: number;
  /** Live raw axes array from navigator.getGamepads() for hardware diagnostics */
  rawAxes: number[];
  /** Live raw button indices currently pressed (e.g. [0, 6]) */
  pressedButtonIndices: number[];
  /** SVG/screen-space sticks (+Y Down, matching raw Gamepad API) */
  leftStick: { x: number; y: number };
  rightStick: { x: number; y: number };
  /** Canonical 3D-space sticks (+X Right, +Y Up/Forward) with circular clamp & linear power */
  moveStick: StickSample;
  lookStick: StickSample;
  /** Linear stick power magnitudes (0..1) bound to movement/look speed */
  leftPower: number;
  rightPower: number;
  rawLeftStick: { x: number; y: number };
  rawRightStick: { x: number; y: number };
  /** Axis indices selected for left/right sticks (handles non-standard 6-axis Bluetooth pads) */
  axisIndices: DetectedStickAxisIndices;
  lt: number;
  rt: number;
  buttons: Record<string, boolean>;
}

export type GamepadLiveSnapshot = StandardGamepadSnapshot;

export type GamepadBlockedReason =
  | 'none'
  | 'not_playing'
  | 'dom_blocked'
  | 'ui_focus'
  | 'disconnected';

export interface GamepadRuntimeDiagnostics {
  cameraMode: string;
  locomotionMode: string;
  movementScheme: GamepadMovementSchemeId;
  phase: string;
  blockedReason: GamepadBlockedReason;
  lastResetReason: string;
  pollCount: number;
  resetCount: number;
  disconnectBlipCount: number;
  zeroDropCount: number;
  dpadConflictCount: number;
  slotSwitchCount: number;
  gamepadId: string;
  gamepadIndex: number;
  connectedPadCount: number;
  mapping: string;
  lastTimestamp: number;
  tsStallMaxMs: number;
  axisIndices: DetectedStickAxisIndices;
  rawLeftX: number;
  rawLeftY: number;
  rawAxes: number[];
  pressedButtonIndices: number[];
  gamepadMoveX: number;
  gamepadMoveY: number;
  virtualMoveX: number;
  virtualMoveY: number;
  lastActiveMovePower: number;
  playerSpeed: number;
  playerGrounded: boolean;
  simDt: number;
  steadyHoldMaxMs: number;
  minSpeedDuringHold: number;
  recentEvents: string[];
}

const DEFAULT_AXIS_INDICES: DetectedStickAxisIndices = {
  leftX: 0,
  leftY: 1,
  rightX: 2,
  rightY: 3,
  nonStandardFallback: false,
};

export const EMPTY_GAMEPAD_SNAPSHOT: StandardGamepadSnapshot = {
  connected: false,
  index: -1,
  id: '未检测到物理手柄 (支持点击测试模拟)',
  mapping: '',
  timestamp: 0,
  connectedPadCount: 0,
  rawAxes: [],
  pressedButtonIndices: [],
  leftStick: { x: 0, y: 0 },
  rightStick: { x: 0, y: 0 },
  moveStick: IDLE_STICK_SAMPLE,
  lookStick: IDLE_STICK_SAMPLE,
  leftPower: 0,
  rightPower: 0,
  rawLeftStick: { x: 0, y: 0 },
  rawRightStick: { x: 0, y: 0 },
  axisIndices: DEFAULT_AXIS_INDICES,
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

export interface DecodedHatDpad {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

/**
 * Decode DirectInput / Android Bluetooth non-standard HAT switch (typically axes[9])
 * into discrete D-Pad directions. Values outside [-1.05, 1.05] indicate neutral (e.g., 3.285).
 */
export function decodeGamepadHatAxis(hatValue: number | undefined): DecodedHatDpad {
  if (typeof hatValue !== 'number' || !Number.isFinite(hatValue) || hatValue > 1.05 || hatValue < -1.05) {
    return { up: false, down: false, left: false, right: false };
  }
  const near = (target: number) => Math.abs(hatValue - target) <= 0.14;
  return {
    up: near(-1.0) || near(-0.714) || near(1.0),
    right: near(-0.714) || near(-0.429) || near(-0.143),
    down: near(-0.143) || near(0.143) || near(0.429),
    left: near(0.429) || near(0.714) || near(1.0),
  };
}

export interface GamepadLike {
  readonly connected: boolean;
  readonly index: number;
  readonly id?: string;
  readonly mapping?: string;
  readonly axes: ReadonlyArray<number>;
  readonly buttons: ReadonlyArray<{ readonly pressed?: boolean; readonly value?: number } | null | undefined>;
}

function getPadCacheKey(pad: GamepadLike): string {
  return `${pad.index}|${pad.id ?? ''}|${pad.axes.length}`;
}

function isGamepadLikeActive(pad: GamepadLike, deadzone: number): boolean {
  const dz = Math.max(0.12, deadzone);
  const idx = detectHardwareStickAxesLatched(getPadCacheKey(pad), pad.mapping, pad.axes);
  if (Math.hypot(pad.axes[idx.leftX] ?? 0, pad.axes[idx.leftY] ?? 0) > dz) return true;
  if (idx.rightX >= 0 && idx.rightY >= 0) {
    const rx = pad.axes[idx.rightX] ?? 0;
    const ry = pad.axes[idx.rightY] ?? 0;
    // Ignore phantom resting analog triggers pinned at <= -0.92 on non-standard pads
    const isPhantomTrigger =
      pad.mapping !== 'standard' && (rx <= -0.92 || ry <= -0.92) && Math.min(Math.abs(rx), Math.abs(ry)) < 0.08;
    if (!isPhantomTrigger && Math.hypot(rx, ry) > dz) return true;
  }
  const hat = decodeGamepadHatAxis(pad.axes[9]);
  if (hat.up || hat.down || hat.left || hat.right) return true;
  for (let i = 0; i < pad.buttons.length; i++) {
    const b = pad.buttons[i];
    if (b && (b.pressed || (b.value ?? 0) > 0.35)) return true;
  }
  return false;
}

/**
 * Pick the most appropriate connected gamepad:
 * 1. Any connected pad currently reporting input (prevents phantom/virtual idle pad at slot 0 from hijacking input).
 * 2. Previously active preferredIndex if still connected.
 * 3. First connected pad.
 */
export function pickActiveGamepadCandidate<T extends GamepadLike>(
  pads: ArrayLike<T | null | undefined>,
  deadzone = 0.12,
  preferredIndex = -1,
): T | null {
  let firstConnected: T | null = null;
  let preferredConnected: T | null = null;
  let firstActive: T | null = null;
  for (let i = 0; i < pads.length; i++) {
    const p = pads[i];
    if (!p || !p.connected) continue;
    if (!firstConnected) firstConnected = p;
    const active = isGamepadLikeActive(p, deadzone);
    if (p.index === preferredIndex) {
      preferredConnected = p;
      // Keep the actively held controller locked so phantom/secondary pads cannot hijack it mid-motion
      if (active) return p;
    } else if (!firstActive && active) {
      firstActive = p;
    }
  }
  return firstActive ?? preferredConnected ?? firstConnected;
}

let lastActiveGamepadIndex = -1;

export function readPrimaryGamepadSnapshot(
  cfg?: Partial<GamepadAdaptationConfig> | null,
): StandardGamepadSnapshot {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return EMPTY_GAMEPAD_SNAPSHOT;
  }
  const resolved = resolveGamepadConfig(cfg);
  const pads = navigator.getGamepads();
  let connectedPadCount = 0;
  for (let i = 0; i < pads.length; i++) {
    if (pads[i]?.connected) connectedPadCount++;
  }
  const pad = pickActiveGamepadCandidate(pads, resolved.deadzone, lastActiveGamepadIndex);
  if (!pad) {
    lastActiveGamepadIndex = -1;
    return EMPTY_GAMEPAD_SNAPSHOT;
  }
  lastActiveGamepadIndex = pad.index;

  const buttons: Record<string, boolean> = {};
  const pressedButtonIndices: number[] = [];
  for (let idx = 0; idx < pad.buttons.length; idx++) {
    const btn = pad.buttons[idx];
    const name = GAMEPAD_BUTTON_INDEX_NAMES[idx] ?? `B${idx}`;
    const down = Boolean(btn?.pressed || (btn?.value ?? 0) > 0.35);
    buttons[name] = down;
    if (down) pressedButtonIndices.push(idx);
  }

  // Merge non-standard HAT switch D-Pad (DirectInput / Android Bluetooth controllers)
  const hat = decodeGamepadHatAxis(pad.axes[9]);
  if (hat.up) buttons.DUp = true;
  if (hat.down) buttons.DDown = true;
  if (hat.left) buttons.DLeft = true;
  if (hat.right) buttons.DRight = true;

  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
  const rawLt = pad.buttons[6]?.value ?? 0;
  const rawRt = pad.buttons[7]?.value ?? 0;
  const lt = clamp01(rawLt);
  const rt = clamp01(rawRt);
  if (lt > 0.35) buttons.LT = true;
  if (rt > 0.35) buttons.RT = true;

  const mapping = (pad as { mapping?: string }).mapping ?? '';
  const timestampRaw = (pad as { timestamp?: number }).timestamp;
  const timestamp = typeof timestampRaw === 'number' && Number.isFinite(timestampRaw) ? timestampRaw : 0;
  const rawAxes = Array.from(pad.axes, (v) => (Number.isFinite(v) ? v : 0));
  const axisIndices = detectHardwareStickAxesLatched(
    getPadCacheKey(pad),
    mapping,
    rawAxes,
    resolved.axisPreset,
  );
  const rawLX = axisIndices.leftX >= 0 ? (rawAxes[axisIndices.leftX] ?? 0) : 0;
  const rawLY = axisIndices.leftY >= 0 ? (rawAxes[axisIndices.leftY] ?? 0) : 0;
  const rawRX = axisIndices.rightX >= 0 ? (rawAxes[axisIndices.rightX] ?? 0) : 0;
  const rawRY = axisIndices.rightY >= 0 ? (rawAxes[axisIndices.rightY] ?? 0) : 0;

  // Canonical +Y Up/Forward sticks (circular clamp, strictly linear power-to-velocity)
  const moveSignY = resolved.invertMoveY ? 1 : -1;
  const lookSignX = resolved.invertRightX ? -1 : 1;
  const moveStick = normalizeStickVector(rawLX, rawLY * moveSignY, resolved.deadzone, 1.0);
  const lookStick = normalizeStickVector(rawRX * lookSignX, -rawRY, resolved.deadzone, 1.0);

  return {
    connected: true,
    index: pad.index,
    id: pad.id || 'Standard Gamepad',
    mapping,
    timestamp,
    connectedPadCount,
    rawAxes,
    pressedButtonIndices,
    leftStick: { x: moveStick.x, y: -moveStick.y },
    rightStick: { x: lookStick.x, y: -lookStick.y },
    moveStick,
    lookStick,
    leftPower: moveStick.power,
    rightPower: lookStick.power,
    rawLeftStick: { x: rawLX, y: rawLY },
    rawRightStick: { x: rawRX, y: rawRY },
    axisIndices,
    lt,
    rt,
    buttons,
  };
}

export type SpatialNavDirection = 'up' | 'down' | 'left' | 'right';

export interface SpatialNavRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/**
 * Pure 2D spatial directional focus selector used by Gamepad / Remote UI navigation
 * to reach every visible interactive control (even buttons with tabIndex={-1}).
 */
export function pickNextSpatialFocusIndex(
  rects: ReadonlyArray<SpatialNavRect>,
  currentIndex: number,
  direction: SpatialNavDirection,
): number {
  if (rects.length === 0) return -1;
  if (currentIndex < 0 || currentIndex >= rects.length) return 0;

  const cur = rects[currentIndex];
  const cx = cur.left + cur.width * 0.5;
  const cy = cur.top + cur.height * 0.5;

  let bestIdx = -1;
  let bestScore = Infinity;

  for (let i = 0; i < rects.length; i++) {
    if (i === currentIndex) continue;
    const r = rects[i];
    if (r.width <= 0 || r.height <= 0) continue;
    const rx = r.left + r.width * 0.5;
    const ry = r.top + r.height * 0.5;
    const dx = rx - cx;
    const dy = ry - cy;

    let primary = 0;
    let ortho = 0;
    if (direction === 'right') {
      if (dx <= 2) continue;
      primary = dx;
      ortho = Math.abs(dy);
    } else if (direction === 'left') {
      if (dx >= -2) continue;
      primary = -dx;
      ortho = Math.abs(dy);
    } else if (direction === 'down') {
      if (dy <= 2) continue;
      primary = dy;
      ortho = Math.abs(dx);
    } else {
      if (dy >= -2) continue;
      primary = -dy;
      ortho = Math.abs(dx);
    }

    // Weight orthogonal drift higher so horizontal rows / vertical columns feel natural
    const score = primary + ortho * 2.4;
    if (score < bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }

  return bestIdx !== -1 ? bestIdx : currentIndex;
}

/**
 * Resolve the button ID currently mapped to a target role label (if any).
 */
export function findGamepadButtonIdsForRole(
  buttonMap: Record<string, string> | undefined,
  roleLabel: string,
): string[] {
  const map = { ...DEFAULT_GAMEPAD_BUTTON_MAP, ...(buttonMap ?? {}) };
  return Object.entries(map)
    .filter(([, label]) => label === roleLabel)
    .map(([id]) => id);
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
