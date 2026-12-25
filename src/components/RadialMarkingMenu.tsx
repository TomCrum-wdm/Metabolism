import React, { useEffect, useMemo, useRef } from 'react';
import {
  Aperture,
  Axis3d,
  Box,
  Camera,
  ChevronLeft,
  Compass,
  Droplets,
  Flame,
  Focus,
  Footprints,
  Globe2,
  Hammer,
  Layers,
  Lock,
  Magnet,
  Maximize2,
  Minimize2,
  MousePointerClick,
  Navigation,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Thermometer,
  Wind,
  X,
} from 'lucide-react';
import { PlayerLocomotionMode } from '../engine/locomotion';
import {
  buildCameraRadialSectors,
  buildLocomotionRadialSectors,
  buildOverlayRadialSectors,
  buildRadialWedgePath,
  buildRenderStyleRadialSectors,
  buildToolsRadialSectors,
  buildUiHubRadialSectors,
  computeRadialSectorAngle,
  RadialMenuGroup,
  RadialSectorItem,
  resolveRadialSelection,
} from '../engine/radialMenu';
import { TerrainOverlayMode, TerrainRenderMode } from '../engine/voxelPlanet';
import { CameraMode } from '../engine/webgpuScene';
import {
  BlockyRenderAlgorithm,
  FluidRenderStyle,
  SmoothMeshAlgorithm,
} from '../engine/renderStyle';
import {
  RadialGestureCallbacks,
  RadialMenuState,
} from '../hooks/useBrowserPrecisionAdapt';

interface RadialMarkingMenuProps {
  state: RadialMenuState | null;
  cameraMode: CameraMode;
  locomotionMode: PlayerLocomotionMode;
  terrainOverlay: TerrainOverlayMode;
  activeToolId: string;
  simPaused: boolean;
  isFullscreen: boolean;
  iconOnlyMode: boolean;
  fluidRadialDrag: boolean;
  onSelectCameraMode: (mode: CameraMode) => void;
  onSelectLocomotionMode: (mode: PlayerLocomotionMode) => void;
  onSelectTerrainOverlay: (mode: TerrainOverlayMode) => void;
  onSelectToolId: (toolId: string) => void;
  onLevelHorizon: () => void;
  onToggleOrbitUnlock: () => void;
  onOpenSmartShare: () => void;
  onToggleFullscreen: () => void;
  onToggleSimPause: () => void;
  onShowNativeBrowserMenu: (x: number, y: number) => void;
  onToggleFluidRadialDrag: () => void;
  terrainRenderMode: TerrainRenderMode;
  smoothMeshAlgorithm: SmoothMeshAlgorithm;
  blockyRenderAlgorithm: BlockyRenderAlgorithm;
  fluidRenderStyle: FluidRenderStyle;
  onCycleSmoothMeshAlgorithm: () => void;
  onCycleBlockyRenderAlgorithm: () => void;
  onSelectFluidRenderStyle: (style: FluidRenderStyle) => void;
  onSwitchGroup: (
    group: RadialMenuGroup,
    opts?: { keepGestureActive?: boolean; recenterAtPointer?: boolean },
  ) => void;
  onRegisterGestureCallbacks?: (cbs: RadialGestureCallbacks | null) => void;
  onRegisterGamepadConfirm?: (fn: (() => boolean) | null) => void;
  onReleaseGesturePin: () => void;
  onClose: () => void;
}

const GROUP_TITLE: Record<RadialMenuGroup, string> = {
  camera: '相机模式圆环',
  locomotion: '运动模式圆环',
  overlay: '物理场着色圆环',
  tools: '快捷工具圆环',
  render_style: '渲染风格圆环',
  ui_hub: 'UI 多功能圆盘',
};

const OUTER_R = 134;
const INNER_R = 36;
const LABEL_R = 88;
const DEADZONE_R = 22;
const FLUID_DEADZONE_R = 14;

function renderSectorIcon(id: string) {
  switch (id) {
    case 'cam:explorer':
      return <Globe2 className="w-3.5 h-3.5" />;
    case 'cam:firstPerson':
      return <Footprints className="w-3.5 h-3.5" />;
    case 'cam:orbit':
      return <Orbit className="w-3.5 h-3.5" />;
    case 'cam:detail':
      return <Focus className="w-3.5 h-3.5" />;
    case 'cam:fps':
      return <Navigation className="w-3.5 h-3.5" />;
    case 'cam:landing':
      return <Compass className="w-3.5 h-3.5" />;
    case 'cam:perspective':
      return <Camera className="w-3.5 h-3.5" />;
    case 'loco:walk_jetpack':
      return <Footprints className="w-3.5 h-3.5" />;
    case 'loco:vector_flight':
      return <Wind className="w-3.5 h-3.5" />;
    case 'loco:xyz_ortho':
      return <Axis3d className="w-3.5 h-3.5" />;
    case 'action:level_horizon':
      return <RotateCcw className="w-3.5 h-3.5" />;
    case 'action:toggle_orbit_unlock':
      return <Lock className="w-3.5 h-3.5" />;
    case 'overlay:material':
      return <Layers className="w-3.5 h-3.5" />;
    case 'overlay:temperature':
      return <Thermometer className="w-3.5 h-3.5" />;
    case 'overlay:pressure':
      return <Box className="w-3.5 h-3.5" />;
    case 'overlay:density':
      return <Aperture className="w-3.5 h-3.5" />;
    case 'overlay:lod':
      return <Sparkles className="w-3.5 h-3.5" />;
    case 'overlay:metabolism':
      return <Droplets className="w-3.5 h-3.5" />;
    case 'tool:carve':
    case 'tool:build':
    case 'tool:smooth':
    case 'tool:hammer':
      return <Hammer className="w-3.5 h-3.5" />;
    case 'tool:water':
      return <Droplets className="w-3.5 h-3.5" />;
    case 'tool:magma':
    case 'tool:megaLaser':
      return <Flame className="w-3.5 h-3.5" />;
    case 'tool:tractorBeam':
      return <Magnet className="w-3.5 h-3.5" />;
    case 'sub:camera':
      return <Camera className="w-3.5 h-3.5" />;
    case 'sub:locomotion':
      return <Wind className="w-3.5 h-3.5" />;
    case 'sub:overlay':
      return <Thermometer className="w-3.5 h-3.5" />;
    case 'sub:tools':
      return <Hammer className="w-3.5 h-3.5" />;
    case 'sub:render_style':
    case 'terrain_algo:smooth_cycle':
    case 'terrain_algo:blocky_cycle':
      return <Sparkles className="w-3.5 h-3.5" />;
    case 'fluid:hybrid_surface':
    case 'fluid:eulerian_mesh':
    case 'fluid:ssfr':
    case 'fluid:metaball':
    case 'fluid:spheres':
    case 'fluid:polyhedra':
      return <Droplets className="w-3.5 h-3.5" />;
    case 'action:share':
      return <Share2 className="w-3.5 h-3.5" />;
    case 'action:fullscreen':
      return <Maximize2 className="w-3.5 h-3.5" />;
    case 'action:sim_pause':
      return <Pause className="w-3.5 h-3.5" />;
    case 'action:native_context_once':
      return <MousePointerClick className="w-3.5 h-3.5" />;
    default:
      return <Sparkles className="w-3.5 h-3.5" />;
  }
}

export const RadialMarkingMenu: React.FC<RadialMarkingMenuProps> = ({
  state,
  cameraMode,
  locomotionMode,
  terrainOverlay,
  activeToolId,
  simPaused,
  isFullscreen,
  iconOnlyMode,
  fluidRadialDrag,
  onSelectCameraMode,
  onSelectLocomotionMode,
  onSelectTerrainOverlay,
  onSelectToolId,
  onLevelHorizon,
  onToggleOrbitUnlock,
  onOpenSmartShare,
  onToggleFullscreen,
  onToggleSimPause,
  onShowNativeBrowserMenu,
  onToggleFluidRadialDrag,
  onSwitchGroup,
  onRegisterGestureCallbacks,
  onRegisterGamepadConfirm,
  onReleaseGesturePin,
  terrainRenderMode,
  smoothMeshAlgorithm,
  blockyRenderAlgorithm,
  fluidRenderStyle,
  onCycleSmoothMeshAlgorithm,
  onCycleBlockyRenderAlgorithm,
  onSelectFluidRenderStyle,
  onClose,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const groupKey = state?.group ?? null;

  const sectors = useMemo<RadialSectorItem[]>(() => {
    if (!groupKey) return [];
    switch (groupKey) {
      case 'camera':
        return buildCameraRadialSectors(cameraMode);
      case 'locomotion':
        return buildLocomotionRadialSectors(locomotionMode);
      case 'overlay':
        return buildOverlayRadialSectors(terrainOverlay);
      case 'tools':
        return buildToolsRadialSectors(activeToolId);
      case 'render_style':
        return buildRenderStyleRadialSectors({
          terrainRenderMode,
          smoothMeshAlgorithm,
          blockyRenderAlgorithm,
          fluidRenderStyle,
        });
      case 'ui_hub':
      default:
        return buildUiHubRadialSectors({
          simPaused,
          isFullscreen,
          iconOnlyMode,
        });
    }
  }, [
    activeToolId,
    blockyRenderAlgorithm,
    cameraMode,
    fluidRenderStyle,
    groupKey,
    iconOnlyMode,
    isFullscreen,
    locomotionMode,
    simPaused,
    smoothMeshAlgorithm,
    terrainOverlay,
    terrainRenderMode,
  ]);

  const activeDeadzone = state?.trigger === 'fluid_drag' ? FLUID_DEADZONE_R : DEADZONE_R;

  const selection = useMemo(() => {
    if (!state) {
      return { index: -1, dist: 0, angleRad: 0, inDeadzone: true };
    }
    return resolveRadialSelection(
      state.pointerX,
      state.pointerY,
      state.centerX,
      state.centerY,
      sectors.length,
      activeDeadzone,
    );
  }, [activeDeadzone, sectors.length, state]);

  const executeSectorRef = useRef<(item: RadialSectorItem) => void>(() => {});
  executeSectorRef.current = (item: RadialSectorItem) => {
    const [kind, value] = item.id.split(':');
    if (kind === 'sub') {
      onSwitchGroup(value as RadialMenuGroup);
      return;
    }
    if (kind === 'cam') {
      onSelectCameraMode(value as CameraMode);
      onClose();
      return;
    }
    if (kind === 'loco') {
      onSelectLocomotionMode(value as PlayerLocomotionMode);
      onClose();
      return;
    }
    if (kind === 'overlay') {
      onSelectTerrainOverlay(value as TerrainOverlayMode);
      onClose();
      return;
    }
    if (kind === 'tool') {
      onSelectToolId(value);
      onClose();
      return;
    }
    if (kind === 'terrain_algo') {
      if (value === 'smooth_cycle') {
        onCycleSmoothMeshAlgorithm();
      } else if (value === 'blocky_cycle') {
        onCycleBlockyRenderAlgorithm();
      }
      onClose();
      return;
    }
    if (kind === 'fluid') {
      onSelectFluidRenderStyle(value as FluidRenderStyle);
      onClose();
      return;
    }
    if (kind === 'action') {
      if (value === 'level_horizon') onLevelHorizon();
      else if (value === 'toggle_orbit_unlock') onToggleOrbitUnlock();
      else if (value === 'share') onOpenSmartShare();
      else if (value === 'fullscreen') onToggleFullscreen();
      else if (value === 'sim_pause') onToggleSimPause();
      else if (value === 'native_context_once') {
        onShowNativeBrowserMenu(
          state ? state.centerX - 138 : 120,
          state ? state.centerY - 120 : 120,
        );
      }
      onClose();
    }
  };

  const latestRef = useRef({
    state,
    sectors,
    onReleaseGesturePin,
    activeDeadzone,
  });
  latestRef.current = {
    state,
    sectors,
    onReleaseGesturePin,
    activeDeadzone,
  };

  // Register synchronous window-capture release callback once so even 1ms flick-and-release never misses pointerup
  useEffect(() => {
    if (!onRegisterGestureCallbacks) return;
    onRegisterGestureCallbacks({
      onRelease: (clientX, clientY, pointerId) => {
        const { state: s, sectors: list, onReleaseGesturePin: pin, activeDeadzone: dz } =
          latestRef.current;
        if (!s || !s.gestureActive) return;
        if (s.activePointerId !== null && pointerId !== s.activePointerId) return;
        const res = resolveRadialSelection(
          clientX,
          clientY,
          s.centerX,
          s.centerY,
          list.length,
          dz,
        );
        if (res.index >= 0 && list[res.index]) {
          executeSectorRef.current(list[res.index]);
        } else {
          pin();
        }
      },
      onCancel: (pointerId) => {
        const { state: s, onReleaseGesturePin: pin } = latestRef.current;
        if (!s || !s.gestureActive) return;
        if (s.activePointerId !== null && pointerId !== s.activePointerId) return;
        pin();
      },
    });
    return () => onRegisterGestureCallbacks(null);
  }, [onRegisterGestureCallbacks]);

  useEffect(() => {
    if (!onRegisterGamepadConfirm) return;
    onRegisterGamepadConfirm(() => {
      const { state: s, sectors: list, activeDeadzone: dz } = latestRef.current;
      if (!s || list.length === 0) return false;
      const res = resolveRadialSelection(
        s.pointerX,
        s.pointerY,
        s.centerX,
        s.centerY,
        list.length,
        dz,
      );
      if (res.index >= 0 && list[res.index]) {
        executeSectorRef.current(list[res.index]);
        return true;
      }
      return false;
    });
    return () => onRegisterGamepadConfirm(null);
  }, [onRegisterGamepadConfirm]);

  // Continuous fluid sub-ring drill-down: sweep across outer rim or dwell 220ms on a `sub:*` sector without releasing
  const hoveredSectorId = selection.index >= 0 ? sectors[selection.index]?.id ?? null : null;
  const isGestureActive = Boolean(state?.gestureActive);
  const isOuterRimCross = selection.dist >= OUTER_R - 6;
  useEffect(() => {
    if (!isGestureActive || !hoveredSectorId || !hoveredSectorId.startsWith('sub:')) {
      return;
    }
    const subGroup = hoveredSectorId.split(':')[1] as RadialMenuGroup;
    if (isOuterRimCross) {
      onSwitchGroup(subGroup, { keepGestureActive: true, recenterAtPointer: true });
      return;
    }
    const timer = window.setTimeout(() => {
      onSwitchGroup(subGroup, { keepGestureActive: true, recenterAtPointer: true });
    }, 220);
    return () => window.clearTimeout(timer);
  }, [hoveredSectorId, isGestureActive, isOuterRimCross, onSwitchGroup]);

  // Dismiss on outside pointerdown when pinned/open without active drag
  const shouldListenOutsideDismiss = Boolean(state && !state.gestureActive);
  useEffect(() => {
    if (!shouldListenOutsideDismiss) return;
    const handleOutside = (e: PointerEvent) => {
      if (hostRef.current && !hostRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    window.addEventListener('pointerdown', handleOutside, { capture: true });
    return () => window.removeEventListener('pointerdown', handleOutside, true);
  }, [onClose, shouldListenOutsideDismiss]);

  if (!state || sectors.length === 0) return null;

  const size = OUTER_R * 2 + 16;
  const svgCenter = size * 0.5;
  const activeSector = selection.index >= 0 ? sectors[selection.index] : null;
  const rayClampedDist = Math.min(OUTER_R - 6, selection.dist);
  const rayEndX = svgCenter + Math.cos(selection.angleRad) * rayClampedDist;
  const rayEndY = svgCenter + Math.sin(selection.angleRad) * rayClampedDist;

  return (
    <>
      <div
        data-testid="radial-backdrop"
        data-ui-viewport-shield="true"
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!state.gestureActive) {
            onClose();
          }
        }}
        onPointerMove={(e) => {
          e.stopPropagation();
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
        }}
        onWheel={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onTouchStart={(e) => e.stopPropagation()}
        onTouchMove={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        className="fixed inset-0 z-[49] bg-slate-950/15 touch-none pointer-events-auto select-none"
      />
      <div
        ref={hostRef}
        data-testid="radial-marking-menu"
        data-ui-viewport-shield="true"
        data-radial-group-open={state.group}
        onContextMenu={(e) => {
          if (
            e.target instanceof Element &&
            e.target.closest('[data-native-context-target="true"]')
          ) {
            return;
          }
          e.preventDefault();
        }}
        onPointerDown={(e) => e.stopPropagation()}
        onPointerMove={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
        onWheel={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onTouchMove={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        style={{
          left: `${state.centerX - size * 0.5}px`,
          top: `${state.centerY - size * 0.5}px`,
          width: `${size}px`,
          height: `${size}px`,
        }}
        className="fixed z-50 select-none touch-none pointer-events-auto"
      >
        {/* Concentric CAD Radial Ring SVG */}
        <svg
          width={size}
          height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="absolute inset-0 overflow-visible drop-shadow-[0_12px_32px_rgba(0,0,0,0.85)]"
      >
        {/* Subtle Backdrop Disc */}
        <circle
          cx={svgCenter}
          cy={svgCenter}
          r={OUTER_R + 4}
          fill="rgba(6, 10, 19, 0.92)"
          stroke="rgba(56, 189, 248, 0.32)"
          strokeWidth="1.2"
        />

        {/* Annular Sector Wedges */}
        {sectors.map((item, idx) => {
          const isHovered = selection.index === idx;
          const path = buildRadialWedgePath(
            svgCenter,
            svgCenter,
            INNER_R,
            OUTER_R,
            idx,
            sectors.length,
            0.04,
          );
          return (
            <path
              key={item.id}
              d={path}
              data-testid={`radial-wedge-${item.id}`}
              onClick={() => executeSectorRef.current(item)}
              fill={
                isHovered
                  ? `${item.accentHex}38`
                  : item.active
                    ? `${item.accentHex}20`
                    : 'rgba(13, 20, 36, 0.85)'
              }
              stroke={
                isHovered
                  ? item.accentHex
                  : item.active
                    ? `${item.accentHex}aa`
                    : 'rgba(51, 65, 85, 0.65)'
              }
              strokeWidth={isHovered ? 2 : 1}
              className="cursor-pointer transition-colors"
            />
          );
        })}

        {/* Directional Vector Ray from Hub Center to Active Pointer */}
        {!selection.inDeadzone && activeSector && (
          <g className="pointer-events-none">
            <line
              x1={svgCenter}
              y1={svgCenter}
              x2={rayEndX}
              y2={rayEndY}
              stroke={activeSector.accentHex}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeOpacity="0.9"
            />
            <circle
              cx={rayEndX}
              cy={rayEndY}
              r="4.5"
              fill={activeSector.accentHex}
              stroke="#050810"
              strokeWidth="1.5"
            />
          </g>
        )}

        {/* Inner Hub Dead-Zone Ring */}
        <circle
          cx={svgCenter}
          cy={svgCenter}
          r={INNER_R - 3}
          fill="rgba(9, 14, 26, 0.96)"
          stroke={activeSector ? activeSector.accentHex : 'rgba(100, 116, 139, 0.6)'}
          strokeWidth="1.4"
        />
      </svg>

      {/* Sector Labels & Icons Positioned Polar-wise */}
      {sectors.map((item, idx) => {
        const angle = computeRadialSectorAngle(idx, sectors.length);
        const lx = svgCenter + Math.cos(angle) * LABEL_R;
        const ly = svgCenter + Math.sin(angle) * LABEL_R;
        const isHovered = selection.index === idx;
        return (
          <button
            key={`lbl-${item.id}`}
            type="button"
            data-testid={`radial-item-${item.id}`}
            data-native-context-target={
              item.id === 'action:native_context_once' ? 'true' : undefined
            }
            onClick={(e) => {
              e.stopPropagation();
              executeSectorRef.current(item);
            }}
            style={{
              left: `${lx}px`,
              top: `${ly}px`,
              transform: 'translate(-50%, -50%)',
              color: isHovered ? '#ffffff' : item.active ? item.accentHex : '#cbd5e1',
            }}
            className="absolute flex flex-col items-center justify-center gap-0.5 pointer-events-auto cursor-pointer px-1 py-0.5 leading-none"
          >
            <span style={{ color: item.accentHex }}>
              {item.id === 'action:sim_pause' && simPaused ? (
                <Play className="w-3.5 h-3.5" />
              ) : item.id === 'action:fullscreen' && isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                renderSectorIcon(item.id)
              )}
            </span>
            <span className="text-[10px] font-medium whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              {item.shortLabel}
            </span>
            {item.active && (
              <span
                className="w-1.5 h-1.5 rounded-xs"
                style={{ backgroundColor: item.accentHex }}
              />
            )}
          </button>
        );
      })}

      {/* Center Hub Status & Cancel / Back */}
      <div
        style={{
          left: `${svgCenter}px`,
          top: `${svgCenter}px`,
          width: `${(INNER_R - 6) * 2}px`,
          height: `${(INNER_R - 6) * 2}px`,
          transform: 'translate(-50%, -50%)',
        }}
        className="absolute rounded-full flex flex-col items-center justify-center text-center px-1 pointer-events-auto"
      >
        {activeSector ? (
          <>
            <span
              className="text-[10px] font-semibold leading-tight truncate max-w-[62px]"
              style={{ color: activeSector.accentHex }}
            >
              {activeSector.shortLabel}
            </span>
            <span className="text-[8.5px] text-slate-400 leading-tight mt-0.5">
              {state.gestureActive ? '松手确认' : '点击确认'}
            </span>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center gap-0.5">
            {state.group !== 'ui_hub' && (
              <button
                type="button"
                title="返回总圆盘"
                onClick={(e) => {
                  e.stopPropagation();
                  onSwitchGroup('ui_hub');
                }}
                className="text-[9px] text-sky-300 hover:text-white flex items-center gap-0.5 cursor-pointer"
              >
                <ChevronLeft className="w-2.5 h-2.5" />
                <span>总盘</span>
              </button>
            )}
            <button
              type="button"
              data-testid="radial-close-btn"
              title="关闭圆盘"
              aria-label="关闭圆盘"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              className="w-6 h-6 rounded-xs border border-slate-700/80 bg-[#0d1424] text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* Floating Group Header Caption + Optional Fluid Mode Quick Toggle */}
      <div
        style={{
          left: `${svgCenter}px`,
          top: `-24px`,
          transform: 'translateX(-50%)',
        }}
        className={`absolute px-2 py-0.5 rounded-xs border border-cyan-500/45 bg-[#080d18]/95 text-[10px] font-mono-tabular text-cyan-200 whitespace-nowrap shadow-md flex items-center gap-1.5 ${
          state.gestureActive ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
      >
        <span>
          {activeSector
            ? state.trigger === 'gamepad'
              ? `${GROUP_TITLE[state.group]} · ${activeSector.label} ([A] 确认)`
              : `${GROUP_TITLE[state.group]} · ${activeSector.label}`
            : state.trigger === 'gamepad'
              ? `${GROUP_TITLE[state.group]} · 摇杆/十字键选区 · [A]确认 [B]关闭 [LB/RB]切盘`
              : state.trigger === 'fluid_drag'
                ? `${GROUP_TITLE[state.group]} · 流畅拖向目标松手即生效`
                : `${GROUP_TITLE[state.group]}（滑动松手或点选）`}
        </span>
        {!state.gestureActive && (
          <button
            type="button"
            data-testid="radial-fluid-toggle-btn"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFluidRadialDrag();
            }}
            className={`px-1 py-0.25 rounded-xs border text-[9px] cursor-pointer ${
              fluidRadialDrag
                ? 'border-cyan-400/70 bg-cyan-950/70 text-cyan-200'
                : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            {fluidRadialDrag ? '流畅拖出:开' : '流畅拖出:关'}
          </button>
        )}
      </div>
      </div>
    </>
  );
};
