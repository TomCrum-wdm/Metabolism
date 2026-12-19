import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  buildCursorDeclarationList,
  buildDynamicCursorStylesheet,
  buildIBeamCursorSvg,
  buildReticleCursorSvg,
  buildUiCursorSvg,
  ensureHiDpiCursorPngSet,
  getCachedHiDpiCursorSet,
} from '../engine/cursorAssetBuilder';
import {
  deriveUiDebugTargetInfo,
  ensureGlobalPointerTrackerInstalled,
  getLastGlobalTouchAt,
  pickInspectableUiElement,
  POINTER_CATEGORY_TAG_MAP,
  PointerPrefs,
  resolveEffectivePointerVisual,
  UiDebugTargetInfo,
} from '../engine/pointerSystem';
import { PlanetToolDef } from '../engine/toolRegistry';
import { MATERIAL_NAMES } from '../engine/voxelPlanet';
import { SandboxConfig, SandboxTelemetry } from '../engine/webgpuScene';

interface PointerIndicatorOverlayProps {
  prefs: PointerPrefs;
  activeTool: PlanetToolDef;
  config: SandboxConfig;
  telemetry: SandboxTelemetry;
  selectedUiKey?: string | null;
  pickModeActive?: boolean;
  /** True when the user opened the native browser menu or armed native right-click pass-through */
  nativeMenuActive?: boolean;
}

interface ClickRipple {
  id: number;
  x: number;
  y: number;
  color: string;
}

const STYLE_ELEMENT_ID = 'ts-dynamic-cursor-style';

function classifyOnCanvas(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const insideCanvasMount = Boolean(
    target.tagName === 'CANVAS' || target.closest?.('[data-testid="planet-canvas-mount"]'),
  );
  const insideUiChrome = Boolean(
    target.closest?.(
      'button, a, input, select, textarea, label, [role="button"], [role="dialog"], [data-ui-viewport-shield="true"], header, aside, nav, [data-ui-debug-ignore="true"]',
    ),
  );
  return insideCanvasMount && !insideUiChrome;
}

function getOrCreateCursorStyleEl(): HTMLStyleElement | null {
  if (typeof document === 'undefined' || !document.head) return null;
  let el = document.getElementById(STYLE_ELEMENT_ID) as HTMLStyleElement | null;
  if (!el) {
    el = document.createElement('style');
    el.id = STYLE_ELEMENT_ID;
    document.head.appendChild(el);
  }
  return el;
}

/**
 * Native CSS cursor-backed pointer system:
 * - Zero `cursor: none` anywhere: impossible to get trapped with no cursor or double cursors.
 * - Zero click/long-press requirement: the browser/OS compositor draws our custom SVG/PNG cursor
 *   immediately on first hover across Desktop and Android (Chrome/Edge/WebView/DeX/Firefox/Safari).
 * - Only optional auxiliary HUD elements (debug highlight frame, click ripple, offset telemetry pill)
 *   are rendered in the DOM portal.
 */
export const PointerIndicatorOverlay: React.FC<PointerIndicatorOverlayProps> = ({
  prefs,
  activeTool,
  config,
  telemetry,
  selectedUiKey,
  pickModeActive = false,
  nativeMenuActive = false,
}) => {
  ensureGlobalPointerTrackerInstalled();

  const [rasterVersion, setRasterVersion] = useState(0);
  const [domNativeContextArmed, setDomNativeContextArmed] = useState<boolean>(() =>
    typeof document !== 'undefined'
      ? document.documentElement.dataset.tsNativeContextOnce === 'true'
      : false,
  );
  const [hoveredUiInfo, setHoveredUiInfo] = useState<UiDebugTargetInfo | null>(null);
  const [overCanvas, setOverCanvas] = useState(false);
  const [readoutVisible, setReadoutVisible] = useState(false);
  const [ripples, setRipples] = useState<ClickRipple[]>([]);

  const readoutRef = useRef<HTMLDivElement | null>(null);
  const rippleSeqRef = useRef<number>(1);
  const lastHoveredSelectorRef = useRef<string | null>(null);
  const lastCanvasRef = useRef<boolean>(false);
  const pendingRasterBumpRef = useRef<boolean>(false);

  // Mirror html[data-ts-native-context-once="true"] so native browser menu mode immediately restores auto cursor
  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
    const root = document.documentElement;
    const sync = () => {
      setDomNativeContextArmed(root.dataset.tsNativeContextOnce === 'true');
    };
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(root, { attributes: true, attributeFilter: ['data-ts-native-context-once'] });
    return () => obs.disconnect();
  }, []);

  const visual = useMemo(
    () => resolveEffectivePointerVisual(prefs.presetId, activeTool),
    [activeTool, prefs.presetId],
  );

  const useNativeBrowserCursor =
    !prefs.enabled ||
    visual.interactionRole === 'native' ||
    nativeMenuActive ||
    domNativeContextArmed;

  const isDebugActive =
    !useNativeBrowserCursor && (visual.interactionRole === 'debug' || pickModeActive);
  const isExplicitUiCursor = visual.interactionRole === 'ui';
  const effectiveShape =
    !isDebugActive && isExplicitUiCursor ? 'ui' : visual.shape;

  const effectiveOpacity = Math.min(1, Math.max(0.25, prefs.opacity));
  const uiAccent = prefs.accentColor || '#38BDF8';
  const tagArcKey = prefs.showTagArcs ? visual.tagColors.join(',') : 'none';

  // Build self-contained SVG cursor specs
  const cursorSpecs = useMemo(() => {
    const uiDefault = buildUiCursorSvg(prefs.uiCursorStyle, uiAccent, {
      scale: prefs.scale,
      opacity: effectiveOpacity,
      interactive: false,
    });
    const uiInteractive = buildUiCursorSvg(prefs.uiCursorStyle, uiAccent, {
      scale: prefs.scale,
      opacity: effectiveOpacity,
      interactive: true,
    });
    const uiPressed = buildUiCursorSvg(prefs.uiCursorStyle, uiAccent, {
      scale: prefs.scale,
      opacity: effectiveOpacity,
      interactive: true,
      pressed: true,
    });
    const iBeam = buildIBeamCursorSvg(uiAccent, prefs.scale, effectiveOpacity);
    const reticle =
      effectiveShape === 'ui' || effectiveShape === 'native'
        ? uiDefault
        : buildReticleCursorSvg(
            effectiveShape,
            visual.primaryColor,
            visual.secondaryColor,
            visual.tagColors,
            {
              scale: prefs.scale,
              opacity: effectiveOpacity,
              showTagArcs: prefs.showTagArcs,
            },
          );

    const baseKey = `${prefs.scale.toFixed(2)}|${effectiveOpacity.toFixed(2)}|${uiAccent}|${prefs.uiCursorStyle}`;
    const retKey = `${effectiveShape}|${visual.primaryColor}|${visual.secondaryColor}|${tagArcKey}|${prefs.scale.toFixed(2)}|${effectiveOpacity.toFixed(2)}`;

    return {
      uiDefault: { key: `uid|${baseKey}`, spec: uiDefault },
      uiInteractive: { key: `uii|${baseKey}`, spec: uiInteractive },
      uiPressed: { key: `uip|${baseKey}`, spec: uiPressed },
      iBeam: { key: `ib|${baseKey}`, spec: iBeam },
      primary: { key: `ret|${retKey}`, spec: reticle },
    };
  }, [
    effectiveOpacity,
    effectiveShape,
    prefs.scale,
    prefs.showTagArcs,
    prefs.uiCursorStyle,
    tagArcKey,
    uiAccent,
    visual.primaryColor,
    visual.secondaryColor,
    visual.tagColors,
  ]);

  // Apply dynamic native CSS cursor stylesheet synchronously (SVG URI immediately, PNG once rasterized)
  useLayoutEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const styleEl = getOrCreateCursorStyleEl();

    if (useNativeBrowserCursor) {
      delete root.dataset.tsPointerActive;
      delete root.dataset.tsPointerRole;
      delete root.dataset.tsPointerShape;
      if (styleEl) styleEl.textContent = '';
      return;
    }

    const baseFallback = effectiveShape === 'ui' ? 'default' : 'crosshair';

    const cssText = buildDynamicCursorStylesheet({
      baseCursorDecls: buildCursorDeclarationList(
        cursorSpecs.primary.spec,
        getCachedHiDpiCursorSet(cursorSpecs.primary.key),
        baseFallback,
      ),
      uiDefaultCursorDecls: buildCursorDeclarationList(
        cursorSpecs.uiDefault.spec,
        getCachedHiDpiCursorSet(cursorSpecs.uiDefault.key),
        'default',
      ),
      uiInteractiveCursorDecls: buildCursorDeclarationList(
        cursorSpecs.uiInteractive.spec,
        getCachedHiDpiCursorSet(cursorSpecs.uiInteractive.key),
        'pointer',
      ),
      uiPressedCursorDecls: buildCursorDeclarationList(
        cursorSpecs.uiPressed.spec,
        getCachedHiDpiCursorSet(cursorSpecs.uiPressed.key),
        'pointer',
      ),
      iBeamCursorDecls: buildCursorDeclarationList(
        cursorSpecs.iBeam.spec,
        getCachedHiDpiCursorSet(cursorSpecs.iBeam.key),
        'text',
      ),
      isExplicitUiRole: isExplicitUiCursor,
      isDebugMode: isDebugActive,
      autoSwitchUiOnHover: prefs.autoSwitchUiOnHover,
    });

    if (styleEl && styleEl.textContent !== cssText) {
      styleEl.textContent = cssText;
    }
    root.dataset.tsPointerActive = 'true';
    root.dataset.tsPointerRole = visual.interactionRole;
    root.dataset.tsPointerShape = effectiveShape;

    // Pre-build full 1x/2x/3x/4x+ HiDPI PNG tiers natively from SVG (independent of compute throttling)
    const onPngReady = () => {
      if (pendingRasterBumpRef.current) return;
      pendingRasterBumpRef.current = true;
      window.requestAnimationFrame(() => {
        pendingRasterBumpRef.current = false;
        setRasterVersion((v) => v + 1);
      });
    };
    ensureHiDpiCursorPngSet(cursorSpecs.primary.key, cursorSpecs.primary.spec, onPngReady);
    ensureHiDpiCursorPngSet(cursorSpecs.uiDefault.key, cursorSpecs.uiDefault.spec, onPngReady);
    ensureHiDpiCursorPngSet(cursorSpecs.uiInteractive.key, cursorSpecs.uiInteractive.spec, onPngReady);
    ensureHiDpiCursorPngSet(cursorSpecs.uiPressed.key, cursorSpecs.uiPressed.spec, onPngReady);
    ensureHiDpiCursorPngSet(cursorSpecs.iBeam.key, cursorSpecs.iBeam.spec, onPngReady);
  }, [
    cursorSpecs,
    effectiveShape,
    isDebugActive,
    isExplicitUiCursor,
    prefs.autoSwitchUiOnHover,
    rasterVersion,
    useNativeBrowserCursor,
    visual.interactionRole,
  ]);

  // Clean up dynamic stylesheet & dataset attributes on unmount
  useEffect(() => {
    return () => {
      if (typeof document === 'undefined') return;
      const root = document.documentElement;
      delete root.dataset.tsPointerActive;
      delete root.dataset.tsPointerRole;
      delete root.dataset.tsPointerShape;
      const styleEl = document.getElementById(STYLE_ELEMENT_ID);
      if (styleEl) styleEl.textContent = '';
    };
  }, []);

  // Auxiliary DOM listeners ONLY for optional debug hover box, offset telemetry pill, and click ripples
  const isDebugActiveRef = useRef(isDebugActive);
  isDebugActiveRef.current = isDebugActive;
  const clickRippleRef = useRef(prefs.clickRipple);
  clickRippleRef.current = prefs.clickRipple;
  const accentColorRef = useRef(uiAccent);
  accentColorRef.current = uiAccent;
  const primaryColorRef = useRef(visual.primaryColor);
  primaryColorRef.current = visual.primaryColor;
  const effectiveShapeRef = useRef(effectiveShape);
  effectiveShapeRef.current = effectiveShape;

  useEffect(() => {
    if (useNativeBrowserCursor) {
      setReadoutVisible(false);
      setHoveredUiInfo(null);
      return;
    }

    const updateAuxPosition = (x: number, y: number, target: EventTarget | null) => {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      const onCanvas = classifyOnCanvas(target);
      if (lastCanvasRef.current !== onCanvas) {
        lastCanvasRef.current = onCanvas;
        setOverCanvas(onCanvas);
      }

      const readoutNode = readoutRef.current;
      if (readoutNode) {
        readoutNode.style.transform = `translate3d(${Math.round(x + 24)}px, ${Math.round(y + 24)}px, 0)`;
      }
      setReadoutVisible((prev) => (prev ? prev : true));

      if (isDebugActiveRef.current) {
        const uiTarget = pickInspectableUiElement(target);
        if (uiTarget) {
          const info = deriveUiDebugTargetInfo(uiTarget);
          if (lastHoveredSelectorRef.current !== info.selectorKey) {
            lastHoveredSelectorRef.current = info.selectorKey;
            setHoveredUiInfo(info);
          } else {
            setHoveredUiInfo((prev) =>
              prev &&
              prev.rect.left === info.rect.left &&
              prev.rect.top === info.rect.top &&
              prev.rect.width === info.rect.width &&
              prev.rect.height === info.rect.height
                ? prev
                : info,
            );
          }
        } else if (lastHoveredSelectorRef.current !== null) {
          lastHoveredSelectorRef.current = null;
          setHoveredUiInfo(null);
        }
      } else if (lastHoveredSelectorRef.current !== null) {
        lastHoveredSelectorRef.current = null;
        setHoveredUiInfo(null);
      }
    };

    const isAfterRecentTouch = (): boolean => {
      const latest = getLastGlobalTouchAt();
      if (latest <= 0) return false;
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      return now - latest < 420;
    };

    const hideAux = () => {
      setReadoutVisible(false);
      lastHoveredSelectorRef.current = null;
      setHoveredUiInfo(null);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        hideAux();
        return;
      }
      updateAuxPosition(e.clientX, e.clientY, e.target);
    };

    const onMouseMove = (e: MouseEvent) => {
      if (isAfterRecentTouch()) return;
      updateAuxPosition(e.clientX, e.clientY, e.target);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        hideAux();
        return;
      }
      updateAuxPosition(e.clientX, e.clientY, e.target);
      if (clickRippleRef.current) {
        const id = rippleSeqRef.current++;
        const color =
          effectiveShapeRef.current === 'ui'
            ? accentColorRef.current
            : primaryColorRef.current;
        setRipples((prev) => [...prev.slice(-3), { id, x: e.clientX, y: e.clientY, color }]);
        window.setTimeout(() => {
          setRipples((prev) => prev.filter((item) => item.id !== id));
        }, 360);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { capture: true, passive: true });
    window.addEventListener('mousemove', onMouseMove, { capture: true, passive: true });
    window.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true });
    window.addEventListener('blur', hideAux);
    document.addEventListener('mouseleave', hideAux);

    return () => {
      window.removeEventListener('pointermove', onPointerMove, true);
      window.removeEventListener('mousemove', onMouseMove, true);
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('blur', hideAux);
      document.removeEventListener('mouseleave', hideAux);
    };
  }, [useNativeBrowserCursor]);

  if (useNativeBrowserCursor || typeof document === 'undefined') return null;

  const pCol = visual.primaryColor;
  const probe = telemetry.hoveredProbe;
  const coordText = telemetry.hoveredCoord?.compact;
  const probeMatName = probe ? MATERIAL_NAMES[probe.centerMaterial] : '';
  const probeCellText = probe ? `[${probe.cell[0]},${probe.cell[1]},${probe.cell[2]}]` : '';

  let secondaryLine = '';
  if (isDebugActive) {
    if (hoveredUiInfo) {
      secondaryLine = `UI · ${hoveredUiInfo.label} (${hoveredUiInfo.rect.width}×${hoveredUiInfo.rect.height})`;
    } else if (overCanvas) {
      secondaryLine = `${telemetry.backendInfo.backend} · ${Math.round(telemetry.fps)}fps · ${telemetry.perf.drawCalls}dc${probe ? ` · ${probeCellText} ${probeMatName}` : ''}`;
    } else {
      secondaryLine = '点击UI修改尺寸/隐藏/颜色 · 点击3D调试WebGPU';
    }
  } else if (visual.shape === 'survey') {
    if (probe) {
      secondaryLine = `${probeMatName} · ${probeCellText}${coordText ? ` · ${coordText}` : ''}`;
    } else if (coordText) {
      secondaryLine = coordText;
    } else {
      secondaryLine = '悬停行星表面读取岩性与三维坐标';
    }
  } else if (visual.interactionRole === 'camera') {
    secondaryLine = `${config.cameraMode} · 俯仰 ${telemetry.gyroPitchDeg.toFixed(0)}° · 滚转 ${telemetry.gyroRollDeg.toFixed(0)}°`;
  } else if (probe && overCanvas) {
    secondaryLine = `${probeMatName} · R=${config.brushRadius.toFixed(2)}m`;
  }

  const showReadoutPill =
    prefs.showReadout &&
    effectiveShape !== 'ui' &&
    (isDebugActive || overCanvas) &&
    readoutVisible;

  const auxOverlay = (
    <>
      {/* Live UI Element Hover Frame for Debug Pointer */}
      {isDebugActive && hoveredUiInfo && hoveredUiInfo.rect.width > 0 && (
        <div
          data-testid="pointer-debug-hover-box"
          data-ui-debug-ignore="true"
          className="fixed pointer-events-none border-2 border-dashed border-[#E879F9] bg-[#E879F9]/10 transition-[left,top,width,height] duration-75"
          style={{
            position: 'fixed',
            zIndex: 999980,
            left: `${hoveredUiInfo.rect.left}px`,
            top: `${hoveredUiInfo.rect.top}px`,
            width: `${hoveredUiInfo.rect.width}px`,
            height: `${hoveredUiInfo.rect.height}px`,
          }}
        >
          <div className="absolute -top-5 left-0 px-1.5 py-0.5 bg-[#07090E]/95 border border-[#E879F9] text-[9.5px] font-mono tabular-nums text-[#F0ABFC] whitespace-nowrap shadow-md">
            {hoveredUiInfo.tagName} · {hoveredUiInfo.label} · {hoveredUiInfo.rect.width}×{hoveredUiInfo.rect.height}px
            {selectedUiKey === hoveredUiInfo.selectorKey ? ' · 已选中' : ' · 点击编辑'}
          </div>
        </div>
      )}

      {/* Optional subtle click ripple feedback */}
      {ripples.map((r) => (
        <span
          key={r.id}
          aria-hidden="true"
          data-ui-debug-ignore="true"
          className="fixed pointer-events-none rounded-full animate-ping"
          style={{
            position: 'fixed',
            zIndex: 999985,
            left: `${r.x - 10}px`,
            top: `${r.y - 10}px`,
            width: '20px',
            height: '20px',
            border: `1.5px solid ${r.color}`,
            opacity: 0.7,
            animationDuration: '360ms',
          }}
        />
      ))}

      {/* Offset telemetry badge (NOT a cursor; cursor itself is native CSS url() with 0ms latency) */}
      <div
        ref={readoutRef}
        data-testid="pointer-indicator-overlay"
        data-ui-debug-ignore="true"
        data-pointer-shape={effectiveShape}
        data-pointer-role={visual.interactionRole}
        data-ui-cursor-style={prefs.uiCursorStyle}
        aria-hidden="true"
        className="fixed pointer-events-none will-change-transform select-none"
        style={{
          position: 'fixed',
          left: 0,
          top: 0,
          zIndex: 999990,
          opacity: showReadoutPill ? 0.96 : 0,
        }}
      >
        {showReadoutPill && (
          <div
            className="px-1.5 py-0.5 border bg-[#07090E]/92 text-[9.5px] font-mono tabular-nums whitespace-nowrap shadow-lg flex flex-col gap-0.5"
            style={{ borderColor: pCol }}
          >
            <div className="flex items-center gap-1.5 text-slate-100">
              <span className="font-semibold" style={{ color: pCol }}>
                {visual.statusLabel}
              </span>
              <span className="flex items-center gap-0.5" aria-hidden="true">
                {visual.tagIds.slice(0, 5).map((tid) => (
                  <span
                    key={tid}
                    className="w-1.5 h-1.5 rounded-[1px]"
                    style={{ backgroundColor: POINTER_CATEGORY_TAG_MAP[tid].colorHex }}
                  />
                ))}
              </span>
            </div>
            {secondaryLine && (
              <div className="text-[8.5px] text-slate-300 max-w-[290px] truncate">
                {secondaryLine}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );

  return createPortal(auxOverlay, document.body);
};
