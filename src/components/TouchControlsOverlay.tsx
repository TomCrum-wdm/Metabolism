import React, { useCallback, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Axis3d,
  Compass,
  Eye,
  Footprints,
  Hammer,
  Hand,
  Lock,
  Rocket,
  RotateCcw,
  Unlock,
  Wind,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PlayerLocomotionMode, UiLayoutMode } from '../engine/locomotion';
import { CameraMode } from '../engine/webgpuScene';

interface TouchControlsOverlayProps {
  cameraMode: CameraMode;
  locomotionMode: PlayerLocomotionMode;
  uiLayoutMode?: UiLayoutMode;
  isCompactMobile?: boolean;
  /** Offset from left edge in mobile landscape so touch controls stay inside the right 3D viewport */
  leftInsetPx?: number;
  iconOnlyMode?: boolean;
  touchActionMode: 'sculpt' | 'look';
  dockOpen: boolean;
  orbitCameraUnlocked?: boolean;
  onChangeTouchActionMode: (mode: 'sculpt' | 'look') => void;
  onJoystickMove: (x: number, y: number) => void;
  onLookDelta?: (dxPx: number, dyPx: number) => void;
  onLevelHorizon?: () => void;
  onToggleOrbitUnlock?: () => void;
  onVerticalChange: (up: boolean, down: boolean) => void;
  onOrthoMove?: (x: number, y: number, z: number) => void;
  onJump: () => void;
  onZoomDelta?: (delta: number) => void;
  onCycleLocomotion?: () => void;
}

const JOYSTICK_RADIUS = 40;

export const TouchControlsOverlay: React.FC<TouchControlsOverlayProps> = ({
  cameraMode,
  locomotionMode,
  uiLayoutMode = 'workstation',
  isCompactMobile = false,
  leftInsetPx = 0,
  iconOnlyMode = false,
  touchActionMode,
  dockOpen,
  orbitCameraUnlocked = false,
  onChangeTouchActionMode,
  onJoystickMove,
  onLookDelta,
  onLevelHorizon,
  onToggleOrbitUnlock,
  onVerticalChange,
  onOrthoMove,
  onJump,
  onZoomDelta,
  onCycleLocomotion,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const lookPointerId = useRef<number | null>(null);
  const lookLastPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [lookNub, setLookNub] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [upHeld, setUpHeld] = useState(false);
  const [downHeld, setDownHeld] = useState(false);
  const [activeOrtho, setActiveOrtho] = useState<string | null>(null);

  const updateStickFromClient = useCallback(
    (clientX: number, clientY: number) => {
      const el = padRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > JOYSTICK_RADIUS) {
        const s = JOYSTICK_RADIUS / dist;
        dx *= s;
        dy *= s;
      }
      setKnobOffset({ x: dx, y: dy });
      // Screen +Y is down, so forward movement is -dy / JOYSTICK_RADIUS
      onJoystickMove(dx / JOYSTICK_RADIUS, -dy / JOYSTICK_RADIUS);
    },
    [onJoystickMove],
  );

  const releaseStick = useCallback(() => {
    activePointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  }, [onJoystickMove]);

  const releaseLookPad = useCallback(() => {
    lookPointerId.current = null;
    setLookNub({ x: 0, y: 0, active: false });
  }, []);

  const isLandscapeInset = leftInsetPx > 0;
  const bottomOffset = isLandscapeInset
    ? 'bottom-3'
    : isCompactMobile
      ? 'bottom-13'
      : uiLayoutMode === 'spore'
        ? 'bottom-56 sm:bottom-52'
        : dockOpen
          ? 'bottom-36 sm:bottom-28'
          : 'bottom-10';

  const isFreeFlight =
    cameraMode === 'fps' ||
    locomotionMode === 'vector_flight' ||
    locomotionMode === 'xyz_ortho';

  const triggerOrtho = (label: string, x: number, y: number, z: number) => {
    setActiveOrtho(label);
    onOrthoMove?.(x, y, z);
  };
  const clearOrtho = () => {
    setActiveOrtho(null);
    onOrthoMove?.(0, 0, 0);
  };

  const stickSizeClass = isCompactMobile ? 'w-24 h-24 left-3' : 'w-28 h-28 left-4';

  return (
    <div
      data-testid="touch-controls-overlay"
      style={isLandscapeInset ? { left: `${leftInsetPx}px` } : undefined}
      className="fixed top-0 right-0 bottom-0 left-0 z-[15] pointer-events-none select-none"
    >
      {/* Bottom-Left: Virtual Analog Joystick */}
      <div
        ref={padRef}
        data-testid="touch-joystick"
        onPointerDown={(e) => {
          e.stopPropagation();
          if (activePointerId.current !== null) return;
          activePointerId.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStickFromClient(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointerId.current !== e.pointerId) return;
          e.stopPropagation();
          updateStickFromClient(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (activePointerId.current !== e.pointerId) return;
          e.stopPropagation();
          releaseStick();
        }}
        onPointerCancel={(e) => {
          if (activePointerId.current !== e.pointerId) return;
          releaseStick();
        }}
        style={{
          touchAction: 'none',
          backgroundColor: 'rgba(9, 13, 24, 0.72)',
        }}
        className={`pointer-events-auto absolute ${stickSizeClass} ${bottomOffset} rounded-full border border-sky-400/50 flex items-center justify-center transition-all`}
        aria-label="虚拟摇杆移动"
      >
        {/* Crosshair guides */}
        <div className="absolute inset-3 rounded-full border border-slate-700/60 pointer-events-none" />
        <div className="w-px h-full bg-slate-700/40 absolute pointer-events-none" />
        <div className="h-px w-full bg-slate-700/40 absolute pointer-events-none" />
        {/* Thumb knob */}
        <div
          className="w-10 h-10 rounded-full border border-sky-300 bg-sky-500/45 pointer-events-none"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>

      {/* Bottom-Right: Compact High-Density Touch Cluster */}
      <div
        className={`pointer-events-auto absolute ${isCompactMobile ? 'right-3' : 'right-4'} ${bottomOffset} flex flex-col items-end gap-1.5 transition-all`}
        style={{ touchAction: 'none' }}
      >
        {/* Dedicated Right-Thumb Look Trackpad (always active regardless of sculpt/look toggle) */}
        {onLookDelta && (
          <div
            data-testid="touch-look-pad"
            aria-label="右拇指视角转向触控盘"
            title="拖动此区域自由上下抬头/低头并左右转向"
            onPointerDown={(e) => {
              e.stopPropagation();
              if (lookPointerId.current !== null) return;
              lookPointerId.current = e.pointerId;
              lookLastPos.current = { x: e.clientX, y: e.clientY };
              e.currentTarget.setPointerCapture(e.pointerId);
              setLookNub({ x: 0, y: 0, active: true });
            }}
            onPointerMove={(e) => {
              if (lookPointerId.current !== e.pointerId) return;
              e.stopPropagation();
              const dx = e.clientX - lookLastPos.current.x;
              const dy = e.clientY - lookLastPos.current.y;
              lookLastPos.current = { x: e.clientX, y: e.clientY };
              onLookDelta(dx * 1.45, dy * 1.45);
              setLookNub((prev) => ({
                active: true,
                x: Math.max(-18, Math.min(18, prev.x + dx * 0.4)),
                y: Math.max(-14, Math.min(14, prev.y + dy * 0.4)),
              }));
            }}
            onPointerUp={(e) => {
              if (lookPointerId.current !== e.pointerId) return;
              e.stopPropagation();
              releaseLookPad();
            }}
            onPointerCancel={(e) => {
              if (lookPointerId.current !== e.pointerId) return;
              releaseLookPad();
            }}
            style={{ touchAction: 'none' }}
            className={`relative w-24 h-16 rounded-sm border flex flex-col items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing ${
              lookNub.active
                ? 'border-cyan-400 bg-cyan-950/75'
                : 'border-slate-700/80 bg-[#090d18]/78'
            }`}
          >
            <div className="w-px h-full bg-slate-700/35 absolute pointer-events-none" />
            <div className="h-px w-full bg-slate-700/35 absolute pointer-events-none" />
            <div
              className="flex items-center gap-1 text-[10px] text-cyan-200/90 pointer-events-none"
              style={{
                transform: `translate(${lookNub.x}px, ${lookNub.y}px)`,
              }}
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              {!iconOnlyMode && <span>转视角</span>}
            </div>
          </div>
        )}

        {/* Top Micro Row: Quick Orbit Unlock + Horizon Level + Planet Zoom + Locomotion + Action Mode */}
        <div className="flex items-center gap-1">
          {onLevelHorizon && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="touch-level-horizon-btn"
              title="一键平视归正"
              aria-label="平视归正"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.currentTarget.blur();
                onLevelHorizon();
              }}
              className="w-10 h-10 rounded-sm border border-slate-700/80 bg-[#090d18]/85 hover:border-emerald-400 text-emerald-300 flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}

          {onToggleOrbitUnlock && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="touch-orbit-unlock-btn"
              aria-pressed={orbitCameraUnlocked}
              title={
                orbitCameraUnlocked
                  ? '极点环绕已解锁 (点击恢复锁定)'
                  : '解锁环绕极点限制 (允许360°无限越极环绕)'
              }
              aria-label="环绕极点解锁"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleOrbitUnlock();
              }}
              className={`w-10 h-10 rounded-sm border flex items-center justify-center cursor-pointer ${
                orbitCameraUnlocked
                  ? 'border-cyan-400 bg-cyan-950/85 text-cyan-200'
                  : 'border-slate-700/80 bg-[#090d18]/85 text-slate-300'
              }`}
            >
              {orbitCameraUnlocked ? (
                <Unlock className="w-4 h-4" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
            </button>
          )}

          {onZoomDelta && (
            <>
              <button
                type="button"
                tabIndex={-1}
                data-testid="touch-zoom-out-btn"
                title="拉远星球视角"
                aria-label="拉远视角"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onZoomDelta(2.2);
                }}
                className="w-10 h-10 rounded-sm border border-slate-700/80 bg-[#090d18]/85 hover:border-cyan-400 text-slate-200 flex items-center justify-center cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="touch-zoom-in-btn"
                title="拉近放大星球"
                aria-label="放大视角"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onZoomDelta(-2.2);
                }}
                className="w-10 h-10 rounded-sm border border-slate-700/80 bg-[#090d18]/85 hover:border-cyan-400 text-cyan-300 flex items-center justify-center cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </>
          )}

          {onCycleLocomotion && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="touch-locomotion-btn"
              title={`切换机动模式：${locomotionMode}`}
              aria-label="切换机动模式"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.currentTarget.blur();
                onCycleLocomotion();
              }}
              className="w-10 h-10 rounded-sm border border-emerald-500/50 bg-[#090d18]/85 hover:border-emerald-400 text-emerald-300 flex items-center justify-center cursor-pointer"
            >
              {locomotionMode === 'walk_jetpack' ? (
                <Footprints className="w-4 h-4" />
              ) : locomotionMode === 'vector_flight' ? (
                <Wind className="w-4 h-4" />
              ) : (
                <Axis3d className="w-4 h-4" />
              )}
            </button>
          )}

          <button
            type="button"
            tabIndex={-1}
            data-testid="touch-action-mode-btn"
            title={touchActionMode === 'sculpt' ? '当前触屏模式：雕刻/注水 (点击切换旋转)' : '当前触屏模式：旋转视角 (点击切换雕刻)'}
            aria-label={touchActionMode === 'sculpt' ? '触屏雕刻模式' : '触屏旋转视角模式'}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.currentTarget.blur();
              onChangeTouchActionMode(
                touchActionMode === 'sculpt' ? 'look' : 'sculpt',
              );
            }}
            className={`rounded-sm border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
              iconOnlyMode ? 'w-10 h-10 px-0' : 'min-h-10 px-2.5'
            } ${
              touchActionMode === 'sculpt'
                ? 'border-orange-400 bg-orange-950/75 text-orange-100'
                : 'border-sky-400 bg-sky-950/75 text-sky-100'
            }`}
          >
            {touchActionMode === 'sculpt' ? (
              <>
                <Hammer className="w-4 h-4 shrink-0" />
                {!iconOnlyMode && <span>触屏: 雕刻/注水</span>}
              </>
            ) : (
              <>
                <Compass className="w-4 h-4 shrink-0" />
                {!iconOnlyMode && <span>触屏: 旋转视角</span>}
              </>
            )}
          </button>
        </div>

        {locomotionMode === 'xyz_ortho' && cameraMode !== 'fps' ? (
          <div className="grid grid-cols-3 gap-1" data-testid="touch-xyz-ortho-pad">
            {[
              { id: '+X', x: 1, y: 0, z: 0, color: 'text-rose-200 border-rose-500/50' },
              { id: '+Y', x: 0, y: 1, z: 0, color: 'text-emerald-200 border-emerald-500/50' },
              { id: '+Z', x: 0, y: 0, z: 1, color: 'text-sky-200 border-sky-500/50' },
              { id: '-X', x: -1, y: 0, z: 0, color: 'text-rose-200 border-rose-500/50' },
              { id: '-Y', x: 0, y: -1, z: 0, color: 'text-emerald-200 border-emerald-500/50' },
              { id: '-Z', x: 0, y: 0, z: -1, color: 'text-sky-200 border-sky-500/50' },
            ].map((axis) => (
              <button
                key={axis.id}
                type="button"
                tabIndex={-1}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  triggerOrtho(axis.id, axis.x, axis.y, axis.z);
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  clearOrtho();
                }}
                onPointerCancel={clearOrtho}
                onPointerLeave={() => {
                  if (activeOrtho === axis.id) clearOrtho();
                }}
                className={`w-10 h-9 rounded-sm border font-mono-tabular text-xs font-semibold cursor-pointer ${
                  activeOrtho === axis.id
                    ? 'bg-amber-600/80 text-white border-amber-300'
                    : `bg-[#090d18]/85 ${axis.color}`
                }`}
              >
                {axis.id}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            {isFreeFlight ? (
              <>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="touch-descend-btn"
                  title={locomotionMode === 'vector_flight' ? '俯冲下降' : '下降'}
                  aria-label="下降"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setDownHeld(true);
                    onVerticalChange(upHeld, true);
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    setDownHeld(false);
                    onVerticalChange(upHeld, false);
                  }}
                  onPointerLeave={() => {
                    if (downHeld) {
                      setDownHeld(false);
                      onVerticalChange(upHeld, false);
                    }
                  }}
                  className={`rounded-sm border flex flex-col items-center justify-center text-[10px] font-medium cursor-pointer ${
                    iconOnlyMode ? 'w-11 h-11' : 'w-14 h-12'
                  } ${
                    downHeld
                      ? 'border-sky-400 bg-sky-900/70 text-white'
                      : 'border-slate-700 bg-[#090d18]/85 text-slate-200'
                  }`}
                >
                  <ArrowDown className="w-4 h-4" />
                  {!iconOnlyMode && (
                    <span>{locomotionMode === 'vector_flight' ? '俯冲' : '下降'}</span>
                  )}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="touch-ascend-btn"
                  title={locomotionMode === 'vector_flight' ? '矢量爬升' : '上升'}
                  aria-label="上升"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setUpHeld(true);
                    onVerticalChange(true, downHeld);
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    setUpHeld(false);
                    onVerticalChange(false, downHeld);
                  }}
                  onPointerLeave={() => {
                    if (upHeld) {
                      setUpHeld(false);
                      onVerticalChange(false, downHeld);
                    }
                  }}
                  className={`rounded-sm border flex flex-col items-center justify-center text-[10px] font-medium cursor-pointer ${
                    iconOnlyMode ? 'w-11 h-11' : 'w-14 h-12'
                  } ${
                    upHeld
                      ? 'border-emerald-400 bg-emerald-900/70 text-white'
                      : 'border-slate-700 bg-[#090d18]/85 text-slate-200'
                  }`}
                >
                  <ArrowUp className="w-4 h-4" />
                  {!iconOnlyMode && (
                    <span>{locomotionMode === 'vector_flight' ? '矢量升' : '上升'}</span>
                  )}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="touch-jetpack-btn"
                  title="长按喷气推进"
                  aria-label="喷气"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setUpHeld(true);
                    onVerticalChange(true, false);
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    setUpHeld(false);
                    onVerticalChange(false, false);
                  }}
                  onPointerLeave={() => {
                    if (upHeld) {
                      setUpHeld(false);
                      onVerticalChange(false, false);
                    }
                  }}
                  className={`rounded-sm border flex flex-col items-center justify-center text-[10px] font-medium cursor-pointer ${
                    iconOnlyMode ? 'w-11 h-11' : 'w-14 h-12'
                  } ${
                    upHeld
                      ? 'border-amber-400 bg-amber-900/70 text-white'
                      : 'border-slate-700 bg-[#090d18]/85 text-slate-200'
                  }`}
                >
                  <Rocket className="w-4 h-4" />
                  {!iconOnlyMode && <span>喷气</span>}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="touch-jump-btn"
                  title="跳跃"
                  aria-label="跳跃"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onJump();
                  }}
                  className={`rounded-sm border border-sky-500/70 bg-sky-950/80 active:bg-sky-800/80 text-sky-100 flex flex-col items-center justify-center text-[10px] font-semibold cursor-pointer ${
                    iconOnlyMode ? 'w-11 h-11' : 'w-14 h-12'
                  }`}
                >
                  <Hand className="w-4 h-4" />
                  {!iconOnlyMode && <span>跳跃</span>}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

