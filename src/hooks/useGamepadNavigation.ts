import { useEffect, useRef, useState } from 'react';
import {
  findGamepadButtonIdsForRole,
  GamepadAdaptationConfig,
  pickNextSpatialFocusIndex,
  readPrimaryGamepadSnapshot,
  resolveGamepadConfig,
  SpatialNavDirection,
  triggerGamepadVibration,
} from '../engine/inputDevices';
import { RadialMenuGroup } from '../engine/radialMenu';
import { RadialMenuState } from './useBrowserPrecisionAdapt';

const RADIAL_GROUP_ORDER: ReadonlyArray<RadialMenuGroup> = [
  'ui_hub',
  'tools',
  'panels',
  'modals',
  'workspace',
  'camera',
  'locomotion',
  'overlay',
  'render_style',
];

const FOCUS_SELECTOR = [
  'button:not(:disabled)',
  'input:not(:disabled):not([type="hidden"])',
  'select:not(:disabled)',
  'a[href]',
  '[role="button"]:not([aria-disabled="true"])',
  '[role="tab"]:not([aria-disabled="true"])',
].join(', ');

function isVisibleFocusable(el: HTMLElement): boolean {
  if (el.getAttribute('aria-hidden') === 'true') return false;
  if (el.closest('[aria-hidden="true"]')) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') {
    return false;
  }
  if (parseFloat(style.opacity || '1') <= 0.02) return false;
  const rect = el.getBoundingClientRect();
  if (rect.width < 4 || rect.height < 4) return false;
  // Ignore elements completely outside viewport unless inside a scrollable container
  const scrollParent = el.closest('.overflow-y-auto, .overflow-auto, .overflow-x-auto');
  if (!scrollParent) {
    if (
      rect.bottom <= 0 ||
      rect.right <= 0 ||
      rect.top >= window.innerHeight ||
      rect.left >= window.innerWidth
    ) {
      return false;
    }
  }
  return true;
}

function getActiveFocusRoot(modalOpen: boolean): HTMLElement {
  if (modalOpen) {
    const dialogs = Array.from(
      document.querySelectorAll<HTMLElement>(
        '[role="dialog"], [data-testid="radial-marking-menu"], [data-testid="seed-modal"], [data-testid="share-modal"], [data-ui-viewport-shield="true"]',
      ),
    ).filter((el) => {
      if (el.getAttribute('data-testid') === 'radial-backdrop') return false;
      const r = el.getBoundingClientRect();
      return r.width > 20 && r.height > 20;
    });
    if (dialogs.length > 0) {
      return dialogs[dialogs.length - 1];
    }
  }
  return document.getElementById('root') ?? document.body;
}

function queryFocusableElements(root: HTMLElement): HTMLElement[] {
  const nodes = Array.from(root.querySelectorAll<HTMLElement>(FOCUS_SELECTOR));
  return nodes.filter((el) => {
    // Skip SVG-less invisible backdrop overlays
    if (el.dataset.testid === 'radial-backdrop') return false;
    return isVisibleFocusable(el);
  });
}

function setNativeInputValue(input: HTMLInputElement, value: string): void {
  const proto = Object.getPrototypeOf(input);
  const desc = Object.getOwnPropertyDescriptor(proto, 'value');
  if (desc?.set) {
    desc.set.call(input, value);
  } else {
    input.value = value;
  }
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function stepRangeOrSelect(el: HTMLElement, dir: 'left' | 'right'): boolean {
  if (el instanceof HTMLInputElement && el.type === 'range') {
    const min = parseFloat(el.min || '0');
    const max = parseFloat(el.max || '100');
    const rawStep = parseFloat(el.step || '0');
    const step = rawStep > 0 && Number.isFinite(rawStep) ? rawStep : (max - min) / 20;
    const cur = parseFloat(el.value || '0');
    const next = Math.max(min, Math.min(max, cur + (dir === 'right' ? step : -step)));
    if (Math.abs(next - cur) > 1e-9) {
      setNativeInputValue(el, String(next));
      return true;
    }
    return true;
  }
  if (el instanceof HTMLSelectElement) {
    const nextIdx =
      dir === 'right'
        ? (el.selectedIndex + 1) % el.options.length
        : (el.selectedIndex - 1 + el.options.length) % el.options.length;
    el.selectedIndex = nextIdx;
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }
  return false;
}

function activateFocusedElement(el: HTMLElement): void {
  if (el instanceof HTMLInputElement && el.type === 'checkbox') {
    el.click();
    return;
  }
  if (el instanceof HTMLSelectElement) {
    if (el.options.length > 0) {
      const nextIdx = (el.selectedIndex + 1) % el.options.length;
      el.selectedIndex = nextIdx;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return;
  }
  if (el instanceof HTMLInputElement && (el.type === 'text' || el.type === 'number')) {
    el.focus();
    el.select?.();
    return;
  }
  el.click();
}

export interface UseGamepadNavigationOptions {
  enabled?: boolean;
  gamepadConfig?: GamepadAdaptationConfig;
  phase: 'title' | 'playing' | 'paused';
  hasBlockingOverlay: boolean;
  hasAnyPanelOpen: boolean;
  radialMenu: RadialMenuState | null;
  onOpenRadialMenu: (group: RadialMenuGroup, x?: number, y?: number) => void;
  onUpdateRadialPointer: (x: number, y: number) => void;
  onSwitchRadialGroup: (group: RadialMenuGroup) => void;
  onConfirmRadialSector: () => boolean;
  onCloseRadialMenu: () => void;
  onTogglePause: () => void;
  onNextCameraMode: () => void;
  onCycleTool: (delta: number) => void;
  onLevelHorizon: () => void;
  onCloseTopOverlay: () => boolean;
  onSetEngineUiBlocked: (blocked: boolean) => void;
  onNotify?: (msg: string) => void;
}

export interface GamepadNavigationStatus {
  connected: boolean;
  gamepadId: string;
  uiFocusActive: boolean;
  focusedLabel: string;
}

export function useGamepadNavigation(opts: UseGamepadNavigationOptions): GamepadNavigationStatus {
  const optsRef = useRef(opts);
  optsRef.current = opts;

  const [status, setStatus] = useState<GamepadNavigationStatus>({
    connected: false,
    gamepadId: '',
    uiFocusActive: false,
    focusedLabel: '',
  });

  const uiFocusActiveRef = useRef(false);
  const focusedElRef = useRef<HTMLElement | null>(null);
  const prevButtonsRef = useRef<Record<string, boolean>>({});
  const lastConnectedRef = useRef(false);
  const lastGamepadIdRef = useRef('');
  const lastNavDirRef = useRef<SpatialNavDirection | null>(null);
  const nextRepeatAtRef = useRef(0);
  const radialAngleRef = useRef(-Math.PI / 2);
  const radialRingLayerRef = useRef(0);
  const prevLtPressedRef = useRef(false);
  const ltHoldStartedAtRef = useRef(0);
  const ltOpenedRadialRef = useRef(false);
  const radialAimedRef = useRef(false);
  const lbRbChordConsumedRef = useRef(false);

  useEffect(() => {
    if (opts.enabled === false) return;

    const clearFocusVisual = () => {
      if (focusedElRef.current) {
        focusedElRef.current.removeAttribute('data-gp-focused');
        focusedElRef.current = null;
      }
      if (typeof document !== 'undefined') {
        delete document.documentElement.dataset.gpUiFocus;
      }
    };

    const applyFocusEl = (el: HTMLElement | null) => {
      if (focusedElRef.current && focusedElRef.current !== el) {
        focusedElRef.current.removeAttribute('data-gp-focused');
      }
      focusedElRef.current = el;
      if (el) {
        el.setAttribute('data-gp-focused', 'true');
        if (typeof el.scrollIntoView === 'function') {
          el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
        const label =
          el.getAttribute('aria-label') ||
          el.getAttribute('title') ||
          el.textContent?.trim().slice(0, 18) ||
          el.tagName.toLowerCase();
        setStatus((prev) =>
          prev.focusedLabel === label ? prev : { ...prev, focusedLabel: label },
        );
      } else {
        setStatus((prev) => (prev.focusedLabel === '' ? prev : { ...prev, focusedLabel: '' }));
      }
    };

    const setUiFocusMode = (active: boolean, silent = false) => {
      if (uiFocusActiveRef.current === active) return;
      uiFocusActiveRef.current = active;
      if (active) {
        document.documentElement.dataset.gpUiFocus = 'true';
        const o = optsRef.current;
        const root = getActiveFocusRoot(o.hasBlockingOverlay || o.phase !== 'playing');
        const list = queryFocusableElements(root);
        applyFocusEl(list[0] ?? null);
        if (!silent) {
          o.onNotify?.('手柄 UI 焦点模式：十字键/左摇杆选按钮 · [A]确认 · [B]返回');
        }
      } else {
        clearFocusVisual();
        setStatus((prev) => (prev.focusedLabel === '' ? prev : { ...prev, focusedLabel: '' }));
      }
      optsRef.current.onSetEngineUiBlocked(
        active || optsRef.current.hasBlockingOverlay || Boolean(optsRef.current.radialMenu),
      );
      setStatus((prev) => (prev.uiFocusActive === active ? prev : { ...prev, uiFocusActive: active }));
    };

    // Hide focus highlight if the user switches back to pointer clicking
    const handlePointerDown = () => {
      if (uiFocusActiveRef.current && !optsRef.current.hasBlockingOverlay && optsRef.current.phase === 'playing') {
        setUiFocusMode(false, true);
      }
    };
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });

    let rafId = 0;

    const tick = (now: number) => {
      const o = optsRef.current;
      const gCfg = resolveGamepadConfig(o.gamepadConfig);
      const snap = readPrimaryGamepadSnapshot(gCfg);

      if (snap.connected !== lastConnectedRef.current || snap.id !== lastGamepadIdRef.current) {
        lastConnectedRef.current = snap.connected;
        lastGamepadIdRef.current = snap.id;
        setStatus((prev) => ({
          ...prev,
          connected: snap.connected,
          gamepadId: snap.connected ? snap.id : '',
        }));
      }

      if (!snap.connected) {
        prevButtonsRef.current = {};
        prevLtPressedRef.current = false;
        ltOpenedRadialRef.current = false;
        radialAimedRef.current = false;
        lbRbChordConsumedRef.current = false;
        if (uiFocusActiveRef.current) {
          setUiFocusMode(false, true);
        } else {
          o.onSetEngineUiBlocked(false);
        }
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const prevBtns = prevButtonsRef.current;
      const curBtns = snap.buttons;
      const ltPressed = Boolean(curBtns.LT || snap.lt > 0.45);
      const ltJustPressed = ltPressed && !prevLtPressedRef.current;
      const ltReleased = !ltPressed && snap.lt < 0.22 && prevLtPressedRef.current;
      const justPressed = (btnId: string) =>
        btnId === 'LT' ? ltJustPressed : Boolean(curBtns[btnId] && !prevBtns[btnId]);
      const roleJustPressed = (roleLabel: string, fallback: string[]) => {
        const mapped = findGamepadButtonIdsForRole(gCfg.buttonMap, roleLabel);
        const list = mapped.length > 0 ? mapped : fallback;
        return list.some((id) => justPressed(id));
      };

      const radialMappedIds = findGamepadButtonIdsForRole(gCfg.buttonMap, '呼出环形轮盘');
      const ltMappedToRadial = radialMappedIds.includes('LT');
      const lbRbHeld = Boolean(curBtns.LB && curBtns.RB);
      const lbRbChordJustTriggered = lbRbHeld && !lbRbChordConsumedRef.current;
      if (!curBtns.LB && !curBtns.RB) {
        lbRbChordConsumedRef.current = false;
      }
      const lbRbJustPressed = lbRbChordJustTriggered;

      const savePrevState = () => {
        prevButtonsRef.current = { ...curBtns };
        prevLtPressedRef.current = ltPressed || (prevLtPressedRef.current && snap.lt >= 0.22);
      };

      // Reset LT hold state if radial wheel was closed externally (e.g., mouse click)
      if (!o.radialMenu && ltOpenedRadialRef.current) {
        ltOpenedRadialRef.current = false;
        radialAimedRef.current = false;
      }

      // Directional intent from D-Pad or Left Stick
      let dir: SpatialNavDirection | null = null;
      if (curBtns.DUp) dir = 'up';
      else if (curBtns.DDown) dir = 'down';
      else if (curBtns.DLeft) dir = 'left';
      else if (curBtns.DRight) dir = 'right';
      else if (Math.abs(snap.leftStick.x) > 0.45 || Math.abs(snap.leftStick.y) > 0.45) {
        if (Math.abs(snap.leftStick.x) > Math.abs(snap.leftStick.y)) {
          dir = snap.leftStick.x > 0 ? 'right' : 'left';
        } else {
          dir = snap.leftStick.y > 0 ? 'down' : 'up';
        }
      }

      const dirTriggered = (() => {
        if (!dir) {
          lastNavDirRef.current = null;
          return null;
        }
        if (dir !== lastNavDirRef.current) {
          lastNavDirRef.current = dir;
          nextRepeatAtRef.current = now + 310;
          return dir;
        }
        if (now >= nextRepeatAtRef.current) {
          nextRepeatAtRef.current = now + 115;
          return dir;
        }
        return null;
      })();

      // 1) RADIAL MARKING MENU MODE (highest priority)
      if (o.radialMenu) {
        o.onSetEngineUiBlocked(true);

        // Aim radial selector smoothly via Left Stick, Right Stick, or D-Pad across ring layers
        if (justPressed('X')) {
          radialRingLayerRef.current = (radialRingLayerRef.current + 1) % 3;
          const layerRadii = [65, 122, 184];
          const aimR = layerRadii[radialRingLayerRef.current] ?? 65;
          o.onUpdateRadialPointer(
            o.radialMenu.centerX + Math.cos(radialAngleRef.current) * aimR,
            o.radialMenu.centerY + Math.sin(radialAngleRef.current) * aimR,
          );
          radialAimedRef.current = true;
        }
        const sx =
          Math.abs(snap.rightStick.x) > 0.2
            ? snap.rightStick.x
            : Math.abs(snap.leftStick.x) > 0.2
              ? snap.leftStick.x
              : (curBtns.DRight ? 1 : 0) - (curBtns.DLeft ? 1 : 0);
        const sy =
          Math.abs(snap.rightStick.y) > 0.2
            ? snap.rightStick.y
            : Math.abs(snap.leftStick.y) > 0.2
              ? snap.leftStick.y
              : (curBtns.DDown ? 1 : 0) - (curBtns.DUp ? 1 : 0);

        if (Math.hypot(sx, sy) > 0.22) {
          radialAimedRef.current = true;
          const layerRadii = [65, 122, 184];
          const aimR = layerRadii[radialRingLayerRef.current % layerRadii.length] ?? 65;
          const norm = Math.hypot(sx, sy);
          const nx = sx / norm;
          const ny = sy / norm;
          radialAngleRef.current = Math.atan2(ny, nx);
          o.onUpdateRadialPointer(
            o.radialMenu.centerX + nx * aimR,
            o.radialMenu.centerY + ny * aimR,
          );
        }

        // LB+RB chord closes radial wheel cleanly without cycling groups
        if (lbRbJustPressed) {
          lbRbChordConsumedRef.current = true;
          ltOpenedRadialRef.current = false;
          radialAimedRef.current = false;
          o.onCloseRadialMenu();
          savePrevState();
          rafId = window.requestAnimationFrame(tick);
          return;
        }

        // LT hold-to-aim, release-to-confirm (quick tap without aiming pins wheel open)
        if (ltOpenedRadialRef.current && ltReleased) {
          const heldMs = now - ltHoldStartedAtRef.current;
          const aimed = radialAimedRef.current;
          ltOpenedRadialRef.current = false;
          radialAimedRef.current = false;
          if (aimed) {
            const confirmed = o.onConfirmRadialSector();
            if (confirmed) {
              void triggerGamepadVibration(gCfg.vibration, 45, 0.35, 0.25);
            } else {
              o.onCloseRadialMenu();
            }
          } else if (heldMs >= 260) {
            o.onCloseRadialMenu();
          }
          // Otherwise quick tap (<260ms, no aim) keeps the wheel pinned open for stick + A selection!
          savePrevState();
          rafId = window.requestAnimationFrame(tick);
          return;
        }

        if (!lbRbHeld && justPressed('LB')) {
          const curIdx = RADIAL_GROUP_ORDER.indexOf(o.radialMenu.group);
          const nextGroup =
            RADIAL_GROUP_ORDER[(curIdx - 1 + RADIAL_GROUP_ORDER.length) % RADIAL_GROUP_ORDER.length];
          o.onSwitchRadialGroup(nextGroup);
        } else if (!lbRbHeld && justPressed('RB')) {
          const curIdx = RADIAL_GROUP_ORDER.indexOf(o.radialMenu.group);
          const nextGroup = RADIAL_GROUP_ORDER[(curIdx + 1) % RADIAL_GROUP_ORDER.length];
          o.onSwitchRadialGroup(nextGroup);
        } else if (justPressed('A')) {
          ltOpenedRadialRef.current = false;
          radialAimedRef.current = false;
          const confirmed = o.onConfirmRadialSector();
          if (confirmed) {
            void triggerGamepadVibration(gCfg.vibration, 45, 0.35, 0.25);
          }
        } else if (
          justPressed('B') ||
          radialMappedIds.some((id) => id !== 'LT' && justPressed(id)) ||
          (ltJustPressed && !ltOpenedRadialRef.current && (ltMappedToRadial || snap.lt > 0.5))
        ) {
          ltOpenedRadialRef.current = false;
          radialAimedRef.current = false;
          o.onCloseRadialMenu();
        }

        savePrevState();
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      // 2) GLOBAL RADIAL MENU TRIGGER: LB+RB chord (universal), LT hold/tap, Select, or any custom mapped button
      const nonLtRadialPressed = radialMappedIds.some((id) => id !== 'LT' && justPressed(id));
      const selectFallbackPressed = !radialMappedIds.length && justPressed('Select');
      const ltRadialPressed = ltJustPressed && (ltMappedToRadial || !radialMappedIds.length);
      if (lbRbJustPressed || ltRadialPressed || nonLtRadialPressed || selectFallbackPressed) {
        if (lbRbJustPressed) {
          lbRbChordConsumedRef.current = true;
        }
        if (ltRadialPressed && !lbRbJustPressed && !nonLtRadialPressed) {
          ltOpenedRadialRef.current = true;
          ltHoldStartedAtRef.current = now;
        } else {
          ltOpenedRadialRef.current = false;
        }
        radialAimedRef.current = false;
        setUiFocusMode(false, true);
        o.onOpenRadialMenu('ui_hub', window.innerWidth * 0.5, window.innerHeight * 0.5);
        void triggerGamepadVibration(gCfg.vibration, 50, 0.35, 0.2);
        savePrevState();
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      // 3) AUTO UI NAVIGATION when title/pause/modal is open OR user toggled UI Focus Mode
      const autoModalNav = o.phase !== 'playing' || o.hasBlockingOverlay;
      const inUiNav = autoModalNav || uiFocusActiveRef.current;

      // Toggle UI Focus Mode with RS (Right Stick click) or mapped button (ignore accidental click during hard stick steering)
      if (!autoModalNav && snap.rightPower < 0.25 && roleJustPressed('切换 UI 焦点', ['RS'])) {
        setUiFocusMode(!uiFocusActiveRef.current);
        void triggerGamepadVibration(gCfg.vibration, 35, 0.25, 0.15);
        savePrevState();
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      if (inUiNav) {
        o.onSetEngineUiBlocked(true);
        if (autoModalNav && !uiFocusActiveRef.current) {
          document.documentElement.dataset.gpUiFocus = 'true';
        }

        const root = getActiveFocusRoot(o.hasBlockingOverlay);
        const list = queryFocusableElements(root);
        let curIdx = focusedElRef.current ? list.indexOf(focusedElRef.current) : -1;
        if (curIdx === -1 && list.length > 0) {
          applyFocusEl(list[0]);
          curIdx = 0;
        }

        if (dirTriggered && list.length > 0) {
          const curEl = curIdx >= 0 ? list[curIdx] : null;
          const adjusted =
            curEl && (dirTriggered === 'left' || dirTriggered === 'right')
              ? stepRangeOrSelect(curEl, dirTriggered)
              : false;
          if (!adjusted) {
            const rects = list.map((el) => el.getBoundingClientRect());
            const nextIdx = pickNextSpatialFocusIndex(rects, curIdx, dirTriggered);
            if (nextIdx >= 0 && list[nextIdx]) {
              applyFocusEl(list[nextIdx]);
            }
          }
        }

        // LB / RB cycles smoothly across all buttons in linear order so even edge buttons are 100% reachable
        if (!lbRbHeld && (justPressed('LB') || justPressed('RB')) && list.length > 0) {
          const delta = justPressed('RB') ? 1 : -1;
          const base = curIdx >= 0 ? curIdx : 0;
          const nextIdx = (base + delta + list.length) % list.length;
          applyFocusEl(list[nextIdx]);
        }

        if (justPressed('A')) {
          const target =
            focusedElRef.current && list.includes(focusedElRef.current)
              ? focusedElRef.current
              : list[0] ?? null;
          if (target) {
            activateFocusedElement(target);
            void triggerGamepadVibration(gCfg.vibration, 30, 0.25, 0.2);
          }
        } else if (justPressed('B')) {
          if (o.hasBlockingOverlay || o.hasAnyPanelOpen) {
            const closed = o.onCloseTopOverlay();
            if (!closed && uiFocusActiveRef.current) {
              setUiFocusMode(false, true);
            }
          } else if (o.phase === 'paused') {
            o.onTogglePause();
          } else if (uiFocusActiveRef.current) {
            setUiFocusMode(false, true);
          }
        } else if (roleJustPressed('暂停菜单', ['Start'])) {
          o.onTogglePause();
        }

        savePrevState();
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      // 4) PURE GAMEPLAY MODE: engine handles continuous Left Stick / D-Pad movement & Right Stick camera
      o.onSetEngineUiBlocked(false);

      if (roleJustPressed('暂停菜单', ['Start'])) {
        o.onTogglePause();
      } else if (roleJustPressed('切换相机视角', ['Y'])) {
        o.onNextCameraMode();
      } else if (!lbRbHeld && roleJustPressed('上一个工具', ['LB'])) {
        o.onCycleTool(-1);
      } else if (!lbRbHeld && roleJustPressed('下一个工具', ['RB'])) {
        o.onCycleTool(1);
      } else if (roleJustPressed('平视归正地平线', ['Home'])) {
        o.onLevelHorizon();
      } else if (justPressed('B') && o.hasAnyPanelOpen) {
        o.onCloseTopOverlay();
      }

      savePrevState();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointerdown', handlePointerDown);
      clearFocusVisual();
      optsRef.current.onSetEngineUiBlocked(false);
    };
  }, [opts.enabled]);

  return status;
}
