import React, { useMemo, useState } from 'react';
import {
  Aperture,
  Axis3d,
  Box,
  Camera,
  ChevronRight,
  Clapperboard,
  Cloud,
  Compass,
  ExternalLink,
  Eye,
  EyeOff,
  FlaskConical,
  Footprints,
  Globe2,
  Grid,
  Hammer,
  Hand,
  HeartHandshake,
  LayoutGrid,
  Magnet,
  Map as MapIcon,
  Menu,
  Pause,
  Play,
  Plus,
  Redo2,
  Sliders,
  SlidersHorizontal,
  Square,
  Terminal,
  Thermometer,
  Undo2,
  Volume2,
  VolumeX,
  Wind,
  Wrench,
  X,
} from 'lucide-react';
import { COORD_SYSTEM_SPECS, CoordSystemId } from '../engine/coordinates';
import {
  DEFAULT_PLAYER_SCALE,
  formatPlayerScaleLabel,
  MAX_PLAYER_SCALE,
  MIN_PLAYER_SCALE,
} from '../engine/cameraMath';
import { SurveyBenchmark } from '../engine/geologySurvey';
import {
  formatSpeedMetric,
  LOCOMOTION_MODES,
  PlayerLocomotionMode,
  UiLayoutMode,
} from '../engine/locomotion';
import { PlanetToolDef, ToolGroup } from '../engine/toolRegistry';
import { TerrainOverlayMode } from '../engine/voxelPlanet';
import { CameraMode, SandboxConfig, SandboxTelemetry } from '../engine/webgpuScene';
import { AppUpdateControl } from './AppUpdateControl';
import { EDITOR_MATERIALS } from './LeftToolPalette';
import { NumericCadInput } from './NumericCadInput';
import { OfflineIndicator } from './OfflineIndicator';
import { PWAInstallButton } from './PWAInstallButton';
import { RightInspectorTab } from './RightInspectorDock';
import { SmartRangeSlider } from './SmartRangeSlider';
import { ToolIcon } from './ToolIcon';

export type MobileSheetKind =
  | null
  | 'menu'
  | 'tools'
  | 'params'
  | 'inspector';

type MenuTabId = 'camera' | 'geo' | 'modules' | 'system';

const CAMERA_LABEL: Record<CameraMode, string> = {
  explorer: '探索',
  firstPerson: '第一人称',
  orbit: '轨道',
  detail: '细节',
  fps: 'FPS自由',
  landing: '降落FPS',
  perspective: '透视',
};

const CAMERA_MODES: ReadonlyArray<{
  id: CameraMode;
  label: string;
  desc: string;
}> = [
  { id: 'explorer', label: '探索视角', desc: '地表第三人称角色跟随' },
  { id: 'firstPerson', label: '第一人称视角', desc: '角色眼睛地表漫游' },
  { id: 'orbit', label: '轨道视角', desc: '环绕行星全局俯瞰' },
  { id: 'detail', label: '细节摄像机', desc: '锁定体素区域安全放大' },
  { id: 'fps', label: '自由 FPS 摄像机', desc: '无约束 6DoF 自由飞行' },
  { id: 'landing', label: '降落摄像机', desc: '选址着陆 + 地表行走' },
  { id: 'perspective', label: '透视摄像机', desc: '可调 FOV 透视相机' },
];

const NEXT_CAMERA_MODE: Record<CameraMode, CameraMode> = {
  explorer: 'firstPerson',
  firstPerson: 'orbit',
  orbit: 'detail',
  detail: 'fps',
  fps: 'landing',
  landing: 'perspective',
  perspective: 'explorer',
};

const OVERLAY_OPTIONS: ReadonlyArray<{
  id: TerrainOverlayMode;
  label: string;
}> = [
  { id: 'material', label: '岩性材质' },
  { id: 'temperature', label: '三维温度场' },
  { id: 'pressure', label: '静水/围压' },
  { id: 'density', label: '径向层析' },
  { id: 'metabolism', label: '耗散代谢场' },
  { id: 'lod', label: 'LOD网格' },
];

const TOOL_GROUPS: ReadonlyArray<{
  id: 'all' | ToolGroup;
  label: string;
}> = [
  { id: 'all', label: '全部' },
  { id: 'inspect', label: '勘探' },
  { id: 'pierce', label: '射线' },
  { id: 'cataclysm', label: '天灾' },
  { id: 'sculpt', label: '塑形' },
  { id: 'paint', label: '流霜' },
  { id: 'custom', label: '自定义' },
];

const QUICK_SCALE_CHIPS: ReadonlyArray<{ label: string; value: number }> = [
  { label: '10⁻⁷', value: 1e-7 },
  { label: '10⁻⁴', value: 1e-4 },
  { label: '0.35', value: DEFAULT_PLAYER_SCALE },
  { label: '1', value: 1 },
  { label: '10³', value: 1000 },
  { label: '10⁶', value: 1e6 },
];

const INSPECTOR_TABS: ReadonlyArray<{
  id: RightInspectorTab;
  label: string;
  shortLabel: string;
  desc: string;
  accent: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'system',
    label: '系统设置 [F2]',
    shortLabel: '系统',
    desc: '光追画质、LOD与工作区偏好',
    accent: 'border-sky-400 bg-sky-950/75 text-sky-200',
    icon: <SlidersHorizontal className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'metabolism',
    label: '耗散代谢 [J]',
    shortLabel: '代谢',
    desc: '欧拉通量场与反应超图',
    accent: 'border-emerald-400 bg-emerald-950/75 text-emerald-200',
    icon: <FlaskConical className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'atmos',
    label: '大气与云温 [C]',
    shortLabel: '大气',
    desc: '大气散射、积云与热力学场',
    accent: 'border-sky-400 bg-sky-950/75 text-sky-200',
    icon: <Cloud className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'survey',
    label: '地质测绘 [U]',
    shortLabel: '测绘',
    desc: '控制网基准点、剖面与多坐标系',
    accent: 'border-teal-400 bg-teal-950/75 text-teal-200',
    icon: <Compass className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'debug',
    label: '性能与体素探针 [F3]',
    shortLabel: '性能',
    desc: 'GPU 耗时、DrawCalls 与实时体素探针',
    accent: 'border-emerald-400 bg-emerald-950/75 text-emerald-200',
    icon: <Terminal className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'studio',
    label: '工具属性工坊',
    shortLabel: '工坊',
    desc: '自定义工具半径/强度/热力曲线',
    accent: 'border-amber-400 bg-amber-950/75 text-amber-200',
    icon: <Wrench className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'companion',
    label: '亲子陪娃探索舱 [F6]',
    shortLabel: '陪娃',
    desc: '防破坏安全锁、护眼锁、绘本与寻宝',
    accent: 'border-amber-400 bg-amber-950/75 text-amber-200',
    icon: <HeartHandshake className="w-4 h-4 shrink-0" />,
  },
];

export interface MobileWorkspaceShellProps {
  telemetry: SandboxTelemetry;
  config: SandboxConfig;
  tools: ReadonlyArray<PlanetToolDef>;
  activeTool: PlanetToolDef;
  benchmarks: ReadonlyArray<SurveyBenchmark>;
  rightTab: RightInspectorTab | null;
  touchEnabled: boolean;
  uiLayoutMode: UiLayoutMode;
  iconOnlyMode?: boolean;
  studioOpen: boolean;
  mapsOpen: boolean;
  directorOpen: boolean;
  directorPreviewing: boolean;
  kidSafeGuard: boolean;
  newTabUrl: string;
  activeSheet: MobileSheetKind;
  onChangeActiveSheet: (sheet: MobileSheetKind) => void;
  onSelectRightTab: (tab: RightInspectorTab | null) => void;
  onSelectTool: (tool: PlanetToolDef) => void;
  onUpdateConfig: (partial: Partial<SandboxConfig>) => void;
  onChangeLocomotionMode: (mode: PlayerLocomotionMode) => void;
  onVirtualOrthoChange: (x: number, y: number, z: number) => void;
  onChangeUiLayoutMode: (mode: UiLayoutMode) => void;
  onToggleIconOnlyMode?: () => void;
  onToggleDirector: () => void;
  onQuickScreenshot: () => void;
  onPrepareNewTab: () => void;
  onOpenSeedModal: () => void;
  onToggleMaps: () => void;
  onToggleTouch: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onClearWater: () => void;
  onResetPlanet: () => void;
  onPause: () => void;
  onReselectLanding: () => void;
  onFocusCamera: () => void;
  onStopDirectorPreview: () => void;
  legendNode?: React.ReactNode;
  inspectorContent?: React.ReactNode;
}

export const MobileCompactTopBar: React.FC<
  Pick<
    MobileWorkspaceShellProps,
    | 'telemetry'
    | 'config'
    | 'kidSafeGuard'
    | 'directorPreviewing'
    | 'activeSheet'
    | 'iconOnlyMode'
    | 'onToggleIconOnlyMode'
    | 'onChangeActiveSheet'
    | 'onSelectRightTab'
    | 'onUpdateConfig'
    | 'onOpenSeedModal'
    | 'onUndo'
    | 'onRedo'
    | 'onStopDirectorPreview'
  >
> = ({
  telemetry,
  config,
  kidSafeGuard,
  directorPreviewing,
  activeSheet,
  iconOnlyMode = false,
  onToggleIconOnlyMode,
  onChangeActiveSheet,
  onSelectRightTab,
  onUpdateConfig,
  onOpenSeedModal,
  onUndo,
  onRedo,
  onStopDirectorPreview,
}) => {
  const isDowngraded =
    telemetry.backendInfo.isDowngraded || telemetry.backend === 'WebGL2';

  return (
    <header
      data-testid="mobile-compact-top-bar"
      className="shrink-0 w-full h-9 px-2 border-b border-slate-800 bg-[#080c15] flex items-center justify-between gap-1.5 z-20"
    >
      <div className="flex items-center gap-1.5 min-w-0 font-mono-tabular text-[10.5px]">
        <button
          type="button"
          tabIndex={-1}
          onClick={() => onOpenSeedModal()}
          className="flex items-center gap-1 text-white font-display font-semibold truncate cursor-pointer"
          title="点击切换星球种子与存档"
        >
          <Globe2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span className="truncate">#{telemetry.seed}</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={() => {
            onSelectRightTab('debug');
            onChangeActiveSheet('inspector');
          }}
          className={`px-1 py-0.5 rounded-xs border text-[9px] shrink-0 cursor-pointer ${
            isDowngraded
              ? 'border-amber-500/70 bg-amber-950/60 text-amber-200'
              : 'border-emerald-500/50 bg-emerald-950/45 text-emerald-300'
          }`}
        >
          {isDowngraded ? 'WebGL2' : 'WebGPU'}
        </button>

        <span
          className={`shrink-0 ${
            telemetry.fps >= 55
              ? 'text-emerald-300'
              : telemetry.fps >= 30
                ? 'text-amber-300'
                : 'text-rose-300'
          }`}
        >
          {Math.round(telemetry.fps)}FPS
        </span>

        {config.simPaused && (
          <span className="px-1 py-0.5 rounded-xs border border-amber-500/60 bg-amber-950/60 text-[9px] text-amber-200 shrink-0">
            冻结
          </span>
        )}
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {onToggleIconOnlyMode && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="mobile-icon-only-btn"
            aria-pressed={iconOnlyMode}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleIconOnlyMode();
            }}
            title={iconOnlyMode ? '恢复文字标签 [F8]' : '无字仅图标模式 [F8]'}
            aria-label="无字仅图标模式"
            className={`w-7 h-7 rounded-xs border flex items-center justify-center cursor-pointer ${
              iconOnlyMode
                ? 'border-cyan-400 bg-cyan-950/80 text-cyan-200'
                : 'border-slate-700 bg-[#0d1322] text-slate-300'
            }`}
          >
            {iconOnlyMode ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          </button>
        )}

        {directorPreviewing && (
          <button
            type="button"
            tabIndex={-1}
            onClick={onStopDirectorPreview}
            title="停止预览"
            aria-label="停止预览"
            className={`h-7 rounded-xs border border-rose-500/70 bg-rose-950/75 text-[10px] text-rose-100 flex items-center justify-center gap-1 cursor-pointer ${
              iconOnlyMode ? 'w-7 px-0' : 'px-1.5'
            }`}
          >
            <Square className="w-2.5 h-2.5" />
            {!iconOnlyMode && <span>停播</span>}
          </button>
        )}

        <button
          type="button"
          tabIndex={-1}
          data-testid="mobile-camera-cycle-btn"
          onClick={(e) => {
            e.currentTarget.blur();
            onUpdateConfig({ cameraMode: NEXT_CAMERA_MODE[config.cameraMode] });
          }}
          className={`h-7 rounded-xs border border-slate-700/80 bg-[#0d1322] text-[10px] text-slate-200 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
            iconOnlyMode ? 'w-7 px-0' : 'px-1.5'
          }`}
          title={`切换摄像机视角：${CAMERA_LABEL[config.cameraMode]}`}
          aria-label={`摄像机视角：${CAMERA_LABEL[config.cameraMode]}`}
        >
          <Camera className="w-3 h-3 text-sky-400 shrink-0" />
          {!iconOnlyMode && <span>{CAMERA_LABEL[config.cameraMode]}</span>}
        </button>

        <button
          type="button"
          tabIndex={-1}
          disabled={!telemetry.canUndo}
          onClick={onUndo}
          aria-label="撤销"
          className={`w-7 h-7 rounded-xs border flex items-center justify-center ${
            telemetry.canUndo
              ? 'border-slate-700 bg-[#0d1322] text-slate-200 cursor-pointer'
              : 'border-slate-800/60 bg-[#090d18] text-slate-600 cursor-not-allowed'
          }`}
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          tabIndex={-1}
          disabled={!telemetry.canRedo}
          onClick={onRedo}
          aria-label="重做"
          className={`w-7 h-7 rounded-xs border flex items-center justify-center ${
            telemetry.canRedo
              ? 'border-slate-700 bg-[#0d1322] text-slate-200 cursor-pointer'
              : 'border-slate-800/60 bg-[#090d18] text-slate-600 cursor-not-allowed'
          }`}
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="mobile-secondary-menu-btn"
          aria-expanded={activeSheet === 'menu'}
          aria-label="功能菜单"
          title="全功能二级菜单"
          onClick={(e) => {
            e.currentTarget.blur();
            onChangeActiveSheet(activeSheet === 'menu' ? null : 'menu');
          }}
          className={`h-7 rounded-xs border text-[10.5px] font-medium flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
            iconOnlyMode ? 'w-7 px-0' : 'px-2'
          } ${
            activeSheet === 'menu'
              ? 'border-cyan-400 bg-cyan-950/80 text-white'
              : 'border-slate-700 bg-[#0d1322] text-slate-100 hover:border-cyan-400/70'
          }`}
        >
          <Menu className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          {!iconOnlyMode && <span>功能菜单</span>}
          {(kidSafeGuard || config.showCoordGrid || config.showGravityVectors) && (
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
          )}
        </button>
      </div>
    </header>
  );
};

export const MobileCompactBottomDock: React.FC<
  Pick<
    MobileWorkspaceShellProps,
    | 'config'
    | 'activeTool'
    | 'rightTab'
    | 'activeSheet'
    | 'iconOnlyMode'
    | 'onChangeActiveSheet'
    | 'onSelectRightTab'
    | 'onUpdateConfig'
  >
> = ({
  config,
  activeTool,
  rightTab,
  activeSheet,
  iconOnlyMode = false,
  onChangeActiveSheet,
  onSelectRightTab,
  onUpdateConfig,
}) => {
  const matSpec =
    EDITOR_MATERIALS.find((m) => m.id === config.material) ?? EDITOR_MATERIALS[0];

  return (
    <footer
      data-testid="mobile-compact-bottom-dock"
      className="shrink-0 w-full h-11 px-2 border-t border-slate-800 bg-[#080c15] flex items-center justify-between gap-1.5 z-20"
    >
      {/* Active Tool & Material Launcher */}
      <button
        type="button"
        tabIndex={-1}
        data-testid="mobile-tools-sheet-btn"
        title={`工具：${activeTool.name} · 材质：${matSpec.label}`}
        aria-label={`工具：${activeTool.name}`}
        onClick={(e) => {
          e.currentTarget.blur();
          onChangeActiveSheet(activeSheet === 'tools' ? null : 'tools');
        }}
        className={`h-8 px-2 rounded-xs border flex items-center justify-between gap-1.5 cursor-pointer ${
          iconOnlyMode ? 'shrink-0 gap-2' : 'flex-1 min-w-0'
        } ${
          activeSheet === 'tools'
            ? 'border-amber-400 bg-amber-950/70 text-white'
            : 'border-slate-700/80 bg-[#0d1322] text-slate-200'
        }`}
      >
        <span className="flex items-center gap-1.5 min-w-0">
          <span
            className="w-4 h-4 flex items-center justify-center shrink-0"
            style={{ color: activeTool.attributes.colorHex }}
          >
            <ToolIcon iconName={activeTool.iconName} className="w-3.5 h-3.5" />
          </span>
          {!iconOnlyMode && (
            <span className="text-[11px] font-medium truncate">{activeTool.name}</span>
          )}
        </span>
        <span
          className="w-2.5 h-2.5 rounded-xs shrink-0 border border-slate-600"
          style={{ backgroundColor: matSpec.swatch }}
          title={`材质：${matSpec.label}`}
        />
      </button>

      {/* Parameter Bench Sheet Launcher */}
      <button
        type="button"
        tabIndex={-1}
        data-testid="mobile-params-sheet-btn"
        title="笔刷与世界参数台"
        aria-label="参数台"
        onClick={(e) => {
          e.currentTarget.blur();
          onChangeActiveSheet(activeSheet === 'params' ? null : 'params');
        }}
        className={`h-8 px-2 rounded-xs border font-mono-tabular text-[10px] flex items-center gap-1.5 cursor-pointer shrink-0 ${
          activeSheet === 'params'
            ? 'border-sky-400 bg-sky-950/75 text-white'
            : 'border-slate-700/80 bg-[#0d1322] text-slate-200'
        }`}
      >
        <Sliders className="w-3.5 h-3.5 text-sky-400 shrink-0" />
        <span className="whitespace-nowrap">
          {(config.brushRadius * activeTool.attributes.radiusMult).toPrecision(2)}m · {formatPlayerScaleLabel(config.playerScale)}×
        </span>
      </button>

      {/* Blocky Quick Toggle */}
      <button
        type="button"
        tabIndex={-1}
        data-testid="mobile-blocky-btn"
        aria-label="方块化切换"
        onClick={(e) => {
          e.currentTarget.blur();
          onUpdateConfig({
            terrainRenderMode:
              config.terrainRenderMode === 'blocky' ? 'smooth' : 'blocky',
          });
        }}
        className={`h-8 rounded-xs border text-[10.5px] flex items-center justify-center gap-1 cursor-pointer shrink-0 ${
          iconOnlyMode ? 'w-8 px-0' : 'px-2'
        } ${
          config.terrainRenderMode === 'blocky'
            ? 'border-emerald-400 bg-emerald-950/75 text-emerald-200'
            : 'border-slate-700/80 bg-[#0d1322] text-slate-300'
        }`}
        title="切换方块化/平滑地形 [V]"
      >
        <Box className="w-3.5 h-3.5 shrink-0" />
        {!iconOnlyMode && <span className="hidden sm:inline">方块</span>}
      </button>

      {/* Inspector Panels Launcher */}
      <button
        type="button"
        tabIndex={-1}
        data-testid="mobile-inspector-sheet-btn"
        title="打开科学检查器面板"
        aria-label="面板"
        onClick={(e) => {
          e.currentTarget.blur();
          if (activeSheet === 'inspector') {
            onChangeActiveSheet(null);
          } else {
            if (!rightTab) onSelectRightTab('system');
            onChangeActiveSheet('inspector');
          }
        }}
        className={`h-8 rounded-xs border text-[10.5px] flex items-center justify-center gap-1 cursor-pointer shrink-0 ${
          iconOnlyMode ? 'w-8 px-0' : 'px-2'
        } ${
          activeSheet === 'inspector' || rightTab !== null
            ? 'border-teal-400 bg-teal-950/75 text-teal-100'
            : 'border-slate-700/80 bg-[#0d1322] text-slate-200'
        }`}
      >
        <FlaskConical className="w-3.5 h-3.5 text-teal-400 shrink-0" />
        {!iconOnlyMode && <span>面板</span>}
      </button>
    </footer>
  );
};

export const MobileWorkspaceSheets: React.FC<MobileWorkspaceShellProps> = ({
  telemetry,
  config,
  tools,
  activeTool,
  benchmarks,
  rightTab,
  touchEnabled,
  uiLayoutMode,
  iconOnlyMode = false,
  mapsOpen,
  directorOpen,
  directorPreviewing,
  kidSafeGuard,
  newTabUrl,
  activeSheet,
  onChangeActiveSheet,
  onSelectRightTab,
  onSelectTool,
  onUpdateConfig,
  onChangeLocomotionMode,
  onVirtualOrthoChange,
  onChangeUiLayoutMode,
  onToggleIconOnlyMode,
  onToggleDirector,
  onQuickScreenshot,
  onPrepareNewTab,
  onOpenSeedModal,
  onToggleMaps,
  onToggleTouch,
  onClearWater,
  onResetPlanet,
  onPause,
  onReselectLanding,
  onFocusCamera,
  onStopDirectorPreview,
  legendNode,
  inspectorContent,
}) => {
  const [menuTab, setMenuTab] = useState<MenuTabId>('camera');
  const [toolFilter, setToolFilter] = useState<'all' | ToolGroup>('all');

  const customCount = useMemo(
    () => tools.filter((t) => t.group === 'custom').length,
    [tools],
  );

  const filteredTools = useMemo(() => {
    if (toolFilter === 'all') return tools;
    return tools.filter((t) => t.group === toolFilter);
  }, [toolFilter, tools]);

  // If a rightTab was triggered via keyboard shortcut (e.g., F2/F3/C/J/U/F6) while mobile mode is active, show inspector drawer!
  const effectiveSheet: MobileSheetKind =
    activeSheet ?? (rightTab !== null ? 'inspector' : null);

  if (!effectiveSheet) return null;

  const closeSheet = () => {
    if (effectiveSheet === 'inspector') {
      onSelectRightTab(null);
    }
    onChangeActiveSheet(null);
  };

  return (
    <div
      data-testid="mobile-secondary-drawer-backdrop"
      className="fixed inset-0 z-40 bg-black/55 backdrop-blur-[2px] flex flex-col justify-end"
      onClick={closeSheet}
    >
      <div
        data-testid={`mobile-sheet-${effectiveSheet}`}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-h-[84dvh] rounded-t-xl border-t border-slate-700 bg-[#080c15] text-slate-200 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Sheet Header */}
        <div className="shrink-0 h-11 px-3 border-b border-slate-800 bg-[#0b101d] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {effectiveSheet === 'menu' && (
              <>
                <Menu className="w-4 h-4 text-cyan-400 shrink-0" />
                <span className="font-display text-sm font-semibold text-white">
                  全功能二级菜单
                </span>
              </>
            )}
            {effectiveSheet === 'tools' && (
              <>
                <Hammer className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="font-display text-sm font-semibold text-white">
                  工具箱与地质材质 ({tools.length})
                </span>
              </>
            )}
            {effectiveSheet === 'params' && (
              <>
                <Sliders className="w-4 h-4 text-sky-400 shrink-0" />
                <span className="font-display text-sm font-semibold text-white">
                  参数台与比例尺
                </span>
              </>
            )}
            {effectiveSheet === 'inspector' && (
              <>
                <FlaskConical className="w-4 h-4 text-teal-400 shrink-0" />
                <span className="font-display text-sm font-semibold text-white">
                  科学模块与检查器
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            tabIndex={-1}
            data-testid="mobile-sheet-close-btn"
            onClick={closeSheet}
            className="min-h-9 px-3 rounded-xs border border-slate-700 bg-[#080c15] text-xs text-slate-200 hover:text-white flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>收起</span>
          </button>
        </div>

        {/* SHEET 1: FULL SECONDARY MENU (Zero Feature Loss) */}
        {effectiveSheet === 'menu' && (
          <>
            <div className="shrink-0 grid grid-cols-4 gap-1 p-2 border-b border-slate-800 bg-[#070b14]">
              {(
                [
                  { id: 'camera', label: '视角/机动' },
                  { id: 'geo', label: '地质/物理' },
                  { id: 'modules', label: '科学模块' },
                  { id: 'system', label: '录制/系统' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  tabIndex={-1}
                  data-testid={`mobile-menu-tab-${tab.id}`}
                  onClick={() => setMenuTab(tab.id)}
                  className={`min-h-10 px-2 rounded-xs border text-xs font-medium cursor-pointer transition-colors ${
                    menuTab === tab.id
                      ? 'border-cyan-400 bg-cyan-950/80 text-white'
                      : 'border-slate-800 bg-[#0b101d] text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-4">
              {menuTab === 'camera' && (
                <>
                  {/* Camera Context Actions */}
                  {(directorPreviewing ||
                    config.cameraMode === 'perspective' ||
                    config.cameraMode === 'detail' ||
                    config.cameraMode === 'landing' ||
                    config.cameraMode === 'firstPerson') && (
                    <div className="rounded-xs border border-slate-800 bg-[#0b101d] p-2.5 space-y-2">
                      {directorPreviewing && (
                        <button
                          type="button"
                          onClick={onStopDirectorPreview}
                          className="w-full min-h-10 px-3 rounded-xs border border-rose-500/70 bg-rose-950/70 text-xs text-rose-100 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Square className="w-3.5 h-3.5" />
                          <span>停止导演预览 [Esc]</span>
                        </button>
                      )}
                      {config.cameraMode === 'perspective' && (
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-indigo-300 shrink-0">透视 FOV</span>
                          <SmartRangeSlider
                            value={config.perspectiveFov}
                            min={18}
                            max={115}
                            step={1}
                            integer
                            title="透视视场角 FOV"
                            unit="°"
                            accentColor="#818cf8"
                            className="flex-1"
                            presets={[
                              { label: '24°长焦', value: 24 },
                              { label: '35°电影', value: 35 },
                              { label: '52°默认', value: 52 },
                              { label: '75°广角', value: 75 },
                              { label: '105°超广', value: 105 },
                            ]}
                            onChangeValue={(v) => onUpdateConfig({ perspectiveFov: v })}
                          />
                          <span className="font-mono-tabular text-indigo-200 w-9 text-right">
                            {Math.round(config.perspectiveFov)}°
                          </span>
                        </div>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {(config.cameraMode === 'detail' ||
                          config.cameraMode === 'perspective') && (
                          <button
                            type="button"
                            onClick={() => {
                              onFocusCamera();
                              closeSheet();
                            }}
                            className="flex-1 min-h-10 px-3 rounded-xs border border-cyan-500/60 bg-cyan-950/60 text-xs text-cyan-200 cursor-pointer"
                          >
                            锁定/重置聚焦 [F]
                          </button>
                        )}
                        {config.cameraMode === 'landing' && (
                          <button
                            type="button"
                            onClick={() => {
                              onReselectLanding();
                              closeSheet();
                            }}
                            className="flex-1 min-h-10 px-3 rounded-xs border border-emerald-500/60 bg-emerald-950/60 text-xs text-emerald-200 cursor-pointer"
                          >
                            重选降落点 [R]
                          </button>
                        )}
                        {config.cameraMode === 'firstPerson' && (
                          <button
                            type="button"
                            onClick={() => onUpdateConfig({ cameraMode: 'explorer' })}
                            className="flex-1 min-h-10 px-3 rounded-xs border border-sky-500/60 bg-sky-950/60 text-xs text-sky-200 cursor-pointer"
                          >
                            切回第三人称
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* All 7 Camera Modes */}
                  <section className="space-y-2">
                    <h3 className="text-[11px] font-semibold text-slate-400">
                      摄像机模式 [Tab]
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5">
                      {CAMERA_MODES.map((m) => {
                        const active = config.cameraMode === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => onUpdateConfig({ cameraMode: m.id })}
                            className={`min-h-11 p-2 rounded-xs border text-left flex flex-col justify-center cursor-pointer ${
                              active
                                ? 'border-sky-400 bg-sky-950/75 text-white'
                                : 'border-slate-800 bg-[#0d1322] text-slate-300'
                            }`}
                          >
                            <span className="text-xs font-medium">{m.label}</span>
                            {!iconOnlyMode && (
                              <span className="text-[10px] text-slate-400 truncate">
                                {m.desc}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* All 3 Locomotion Modes + XYZ Ortho Pad */}
                  <section className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[11px] font-semibold text-slate-400">
                        角色机动模式 [H]
                      </h3>
                      <span className="text-[11px] font-mono-tabular text-emerald-300">
                        {formatSpeedMetric(telemetry.playerSpeedMs)}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {LOCOMOTION_MODES.map((m) => {
                        const active = (config.locomotionMode ?? 'walk_jetpack') === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => onChangeLocomotionMode(m.id)}
                            className={`min-h-11 px-2 py-1.5 rounded-xs border text-xs flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                              active
                                ? 'border-cyan-400 bg-cyan-950/80 text-white'
                                : 'border-slate-800 bg-[#0d1322] text-slate-300'
                            }`}
                          >
                            {m.id === 'walk_jetpack' ? (
                              <Footprints className="w-3.5 h-3.5" />
                            ) : m.id === 'vector_flight' ? (
                              <Wind className="w-3.5 h-3.5" />
                            ) : (
                              <Axis3d className="w-3.5 h-3.5" />
                            )}
                            <span>{m.shortLabel}</span>
                          </button>
                        );
                      })}
                    </div>

                    {(config.locomotionMode ?? 'walk_jetpack') === 'xyz_ortho' && (
                      <div className="grid grid-cols-6 gap-1 pt-1">
                        {(
                          [
                            { label: '-X', v: [-1, 0, 0] },
                            { label: '+X', v: [1, 0, 0] },
                            { label: '-Y', v: [0, -1, 0] },
                            { label: '+Y', v: [0, 1, 0] },
                            { label: '-Z', v: [0, 0, -1] },
                            { label: '+Z', v: [0, 0, 1] },
                          ] as const
                        ).map((ax) => (
                          <button
                            key={ax.label}
                            type="button"
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              onVirtualOrthoChange(ax.v[0], ax.v[1], ax.v[2]);
                            }}
                            onPointerUp={() => onVirtualOrthoChange(0, 0, 0)}
                            onPointerLeave={() => onVirtualOrthoChange(0, 0, 0)}
                            className="min-h-10 rounded-xs border border-amber-500/50 bg-amber-950/35 text-xs font-mono-tabular text-amber-200 cursor-pointer"
                          >
                            {ax.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Player Scale */}
                  <section className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">无限角色大小 (10⁻⁷× ~ 10⁶×)</span>
                      <span className="font-mono-tabular text-cyan-300">
                        {formatPlayerScaleLabel(config.playerScale)}×
                      </span>
                    </div>
                    <NumericCadInput
                      value={config.playerScale}
                      minValid={MIN_PLAYER_SCALE}
                      maxValid={MAX_PLAYER_SCALE}
                      unit="×"
                      ariaLabel="角色大小"
                      sliderScale="log"
                      sliderMin={1e-7}
                      sliderMax={1e6}
                      presets={QUICK_SCALE_CHIPS}
                      className="w-full"
                      onChangeValue={(v) => onUpdateConfig({ playerScale: v })}
                    />
                  </section>
                </>
              )}

              {menuTab === 'geo' && (
                <>
                  {/* Telemetry Readout */}
                  <section className="rounded-xs border border-slate-800 bg-[#0b101d] p-2.5 space-y-1.5 text-[11px] font-mono-tabular">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">坐标系</span>
                      <select
                        value={config.coordSystem}
                        onChange={(e) =>
                          onUpdateConfig({ coordSystem: e.target.value as CoordSystemId })
                        }
                        className="bg-[#080c15] border border-slate-700 rounded-xs px-2 py-1 text-cyan-300"
                      >
                        {COORD_SYSTEM_SPECS.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.code} · {s.shortName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">玩家坐标</span>
                      <span className="text-slate-100">{telemetry.playerCoord.compact}</span>
                    </div>
                    {telemetry.hoveredCoord && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">准星指针</span>
                        <span className="text-teal-300">{telemetry.hoveredCoord.compact}</span>
                      </div>
                    )}
                    <div className="grid grid-cols-4 gap-1.5 pt-1 border-t border-slate-800 text-center">
                      <div>
                        <span className="text-slate-500 block text-[9.5px]">海拔</span>
                        <span>{telemetry.altitude.toFixed(1)}m</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9.5px]">温度</span>
                        <span className="text-amber-300">{telemetry.localTempC.toFixed(1)}°C</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9.5px]">气压</span>
                        <span className="text-cyan-200">{telemetry.localPressureAtm.toFixed(2)}atm</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9.5px]">水/熔/汽</span>
                        <span className="text-cyan-300">
                          {Math.round(telemetry.waterParticles)}/{Math.round(telemetry.magmaParticles)}/{Math.round(telemetry.steamParticles)}
                        </span>
                      </div>
                    </div>
                  </section>

                  {/* Simulation & Render Toggles */}
                  <section
                    className={`grid gap-2 ${
                      iconOnlyMode
                        ? 'grid-cols-4'
                        : 'grid-cols-2 sm:grid-cols-4'
                    }`}
                  >
                    <button
                      type="button"
                      title="方块化体素 [V]"
                      aria-label="方块化体素"
                      onClick={() =>
                        onUpdateConfig({
                          terrainRenderMode:
                            config.terrainRenderMode === 'blocky' ? 'smooth' : 'blocky',
                        })
                      }
                      className={`min-h-10 px-2 rounded-xs border text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                        config.terrainRenderMode === 'blocky'
                          ? 'border-emerald-400 bg-emerald-950/70 text-emerald-100'
                          : 'border-slate-800 bg-[#0d1322] text-slate-200'
                      }`}
                    >
                      <Box className="w-4 h-4 shrink-0" />
                      {!iconOnlyMode && <span className="truncate">方块化 [V]</span>}
                    </button>

                    <button
                      type="button"
                      title={config.simPaused ? '恢复模拟 [K]' : '冻结模拟 [K]'}
                      aria-label={config.simPaused ? '恢复模拟' : '冻结模拟'}
                      onClick={() => onUpdateConfig({ simPaused: !config.simPaused })}
                      className={`min-h-10 px-2 rounded-xs border text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                        config.simPaused
                          ? 'border-amber-400 bg-amber-950/70 text-amber-100'
                          : 'border-slate-800 bg-[#0d1322] text-slate-200'
                      }`}
                    >
                      {config.simPaused ? (
                        <Play className="w-4 h-4 shrink-0" />
                      ) : (
                        <Pause className="w-4 h-4 shrink-0" />
                      )}
                      {!iconOnlyMode && (
                        <span className="truncate">
                          {config.simPaused ? '恢复 [K]' : '冻结 [K]'}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      title="牛顿引力场 [G]"
                      aria-label="牛顿引力场"
                      onClick={() =>
                        onUpdateConfig({ showGravityVectors: !config.showGravityVectors })
                      }
                      className={`min-h-10 px-2 rounded-xs border text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                        config.showGravityVectors
                          ? 'border-sky-400 bg-sky-950/70 text-sky-100'
                          : 'border-slate-800 bg-[#0d1322] text-slate-200'
                      }`}
                    >
                      <Magnet className="w-4 h-4 shrink-0" />
                      {!iconOnlyMode && <span className="truncate">引力场 [G]</span>}
                    </button>

                    <button
                      type="button"
                      title="三维经纬网"
                      aria-label="三维经纬网"
                      onClick={() =>
                        onUpdateConfig({ showCoordGrid: !config.showCoordGrid })
                      }
                      className={`min-h-10 px-2 rounded-xs border text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                        config.showCoordGrid
                          ? 'border-cyan-400 bg-cyan-950/70 text-cyan-100'
                          : 'border-slate-800 bg-[#0d1322] text-slate-200'
                      }`}
                    >
                      <Grid className="w-4 h-4 shrink-0" />
                      {!iconOnlyMode && <span className="truncate">经纬网</span>}
                    </button>
                  </section>

                  {/* Terrain Overlay Field */}
                  <section className="space-y-2">
                    <h3 className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
                      <Thermometer className="w-3.5 h-3.5 text-amber-400" />
                      <span>地形表面着色场 [T]</span>
                    </h3>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                      {OVERLAY_OPTIONS.map((ov) => (
                        <button
                          key={ov.id}
                          type="button"
                          onClick={() => onUpdateConfig({ terrainOverlay: ov.id })}
                          className={`min-h-10 px-2 rounded-xs border text-xs cursor-pointer ${
                            config.terrainOverlay === ov.id
                              ? 'border-amber-400 bg-amber-950/70 text-amber-100'
                              : 'border-slate-800 bg-[#0d1322] text-slate-300'
                          }`}
                        >
                          {ov.label}
                        </button>
                      ))}
                    </div>
                  </section>

                  {/* World Actions */}
                  <section className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClearWater();
                        closeSheet();
                      }}
                      className="min-h-11 px-3 rounded-xs border border-slate-700 bg-[#0d1322] text-xs text-cyan-200 cursor-pointer"
                    >
                      排空水体
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onResetPlanet();
                        closeSheet();
                      }}
                      className="min-h-11 px-3 rounded-xs border border-slate-700 bg-[#0d1322] text-xs text-amber-200 cursor-pointer"
                    >
                      随机重置星球
                    </button>
                  </section>
                </>
              )}

              {menuTab === 'modules' && (
                <section
                  className={`grid gap-1.5 ${
                    iconOnlyMode
                      ? 'grid-cols-4 sm:grid-cols-8'
                      : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
                  }`}
                >
                  <button
                    type="button"
                    title="全景地图与星球剖面 [N] · 多投影地质图、等高线、温度图与横剖面"
                    aria-label="全景地图与星球剖面"
                    onClick={() => {
                      onChangeActiveSheet(null);
                      onToggleMaps();
                    }}
                    className={`min-h-12 p-2.5 rounded-xs border flex items-center cursor-pointer ${
                      iconOnlyMode ? 'justify-center' : 'justify-between gap-2 text-left'
                    } ${
                      mapsOpen
                        ? 'border-cyan-400 bg-cyan-950/75 text-cyan-100'
                        : 'border-slate-800 bg-[#0d1322] text-slate-200 hover:border-cyan-400/70'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <MapIcon className="w-4 h-4 text-cyan-400 shrink-0" />
                      {!iconOnlyMode && (
                        <div className="min-w-0">
                          <div className="text-xs font-medium truncate">全景地图 [N]</div>
                          <div className="text-[10px] text-slate-400 truncate">
                            多投影与横剖面
                          </div>
                        </div>
                      )}
                    </div>
                    {!iconOnlyMode && <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />}
                  </button>

                  {INSPECTOR_TABS.map((item) => {
                    const active = rightTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        title={`${item.label} · ${item.desc}`}
                        aria-label={item.label}
                        onClick={() => {
                          onSelectRightTab(item.id);
                          onChangeActiveSheet('inspector');
                        }}
                        className={`min-h-12 p-2.5 rounded-xs border flex items-center cursor-pointer ${
                          iconOnlyMode ? 'justify-center relative' : 'justify-between gap-2 text-left'
                        } ${
                          active
                            ? item.accent
                            : 'border-slate-800 bg-[#0d1322] text-slate-200 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {item.icon}
                          {!iconOnlyMode && (
                            <div className="min-w-0">
                              <div className="text-xs font-medium truncate">
                                {item.shortLabel}
                                {item.id === 'survey' && benchmarks.length > 0
                                  ? ` (${benchmarks.length})`
                                  : ''}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {item.desc}
                              </div>
                            </div>
                          )}
                        </div>
                        {!iconOnlyMode && <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />}
                      </button>
                    );
                  })}
                </section>
              )}

              {menuTab === 'system' && (
                <section className="space-y-3">
                  <div
                    className={`grid gap-2 ${
                      iconOnlyMode
                        ? 'grid-cols-4 sm:grid-cols-8'
                        : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
                    }`}
                  >
                    {onToggleIconOnlyMode && (
                      <button
                        type="button"
                        title={iconOnlyMode ? '关闭无字模式 [F8]' : '开启无字仅图标模式 [F8]'}
                        aria-label="无字仅图标模式"
                        onClick={onToggleIconOnlyMode}
                        className={`min-h-11 px-2.5 rounded-xs border text-xs flex items-center justify-center gap-2 cursor-pointer ${
                          iconOnlyMode
                            ? 'border-cyan-400 bg-cyan-950/75 text-cyan-100'
                            : 'border-slate-800 bg-[#0d1322] text-slate-200'
                        }`}
                      >
                        {iconOnlyMode ? <Eye className="w-4 h-4 shrink-0" /> : <EyeOff className="w-4 h-4 shrink-0" />}
                        {!iconOnlyMode && <span className="truncate">无字模式 [F8]</span>}
                      </button>
                    )}

                    <button
                      type="button"
                      title={uiLayoutMode === 'spore' ? '切至工作台 [F4]' : 'Spore 视图 [F4]'}
                      aria-label="切换视图主题"
                      onClick={() => {
                        onChangeUiLayoutMode(
                          uiLayoutMode === 'spore' ? 'workstation' : 'spore',
                        );
                        closeSheet();
                      }}
                      className="min-h-11 px-2.5 rounded-xs border border-cyan-500/60 bg-cyan-950/60 text-xs text-cyan-100 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <LayoutGrid className="w-4 h-4 shrink-0" />
                      {!iconOnlyMode && (
                        <span className="truncate">
                          {uiLayoutMode === 'spore' ? '切工作台 [F4]' : 'Spore [F4]'}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      title="导演录制 [F9]"
                      aria-label="导演录制"
                      onClick={() => {
                        closeSheet();
                        onToggleDirector();
                      }}
                      className={`min-h-11 px-2.5 rounded-xs border text-xs flex items-center justify-center gap-2 cursor-pointer ${
                        directorOpen
                          ? 'border-rose-400 bg-rose-950/70 text-rose-100'
                          : 'border-slate-800 bg-[#0d1322] text-slate-200'
                      }`}
                    >
                      <Clapperboard className="w-4 h-4 text-rose-400 shrink-0" />
                      {!iconOnlyMode && <span className="truncate">导演录制 [F9]</span>}
                    </button>

                    <button
                      type="button"
                      title="纯净截屏 [F10]"
                      aria-label="纯净截屏"
                      onClick={() => {
                        closeSheet();
                        onQuickScreenshot();
                      }}
                      className="min-h-11 px-2.5 rounded-xs border border-slate-800 bg-[#0d1322] text-xs text-slate-200 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Aperture className="w-4 h-4 text-sky-400 shrink-0" />
                      {!iconOnlyMode && <span className="truncate">截屏 [F10]</span>}
                    </button>

                    <button
                      type="button"
                      title="种子与存档 [B]"
                      aria-label="种子与存档"
                      onClick={() => {
                        closeSheet();
                        onOpenSeedModal();
                      }}
                      className="min-h-11 px-2.5 rounded-xs border border-slate-800 bg-[#0d1322] text-xs text-slate-200 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Sliders className="w-4 h-4 text-emerald-400 shrink-0" />
                      {!iconOnlyMode && <span className="truncate">种子存档 [B]</span>}
                    </button>

                    <button
                      type="button"
                      title={`触屏摇杆：${touchEnabled ? '开' : '关'}`}
                      aria-label="触屏摇杆"
                      onClick={onToggleTouch}
                      className={`min-h-11 px-2.5 rounded-xs border text-xs flex items-center justify-center gap-2 cursor-pointer ${
                        touchEnabled
                          ? 'border-cyan-400 bg-cyan-950/70 text-cyan-100'
                          : 'border-slate-800 bg-[#0d1322] text-slate-200'
                      }`}
                    >
                      <Hand className="w-4 h-4 shrink-0" />
                      {!iconOnlyMode && <span className="truncate">触屏:{touchEnabled ? '开' : '关'}</span>}
                    </button>

                    <button
                      type="button"
                      title={config.muted ? '已静音 [M]' : '声音开 [M]'}
                      aria-label="声音开关"
                      onClick={() => onUpdateConfig({ muted: !config.muted })}
                      className="min-h-11 px-2.5 rounded-xs border border-slate-800 bg-[#0d1322] text-xs text-slate-200 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {config.muted ? (
                        <VolumeX className="w-4 h-4 shrink-0" />
                      ) : (
                        <Volume2 className="w-4 h-4 shrink-0" />
                      )}
                      {!iconOnlyMode && <span className="truncate">{config.muted ? '静音' : '声音'}</span>}
                    </button>

                    <a
                      href={newTabUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="新标签页打开"
                      aria-label="新标签页打开"
                      onPointerDown={onPrepareNewTab}
                      onClick={onPrepareNewTab}
                      className="min-h-11 px-2.5 rounded-xs border border-slate-800 bg-[#0d1322] text-xs text-slate-200 flex items-center justify-center gap-2"
                    >
                      <ExternalLink className="w-4 h-4 text-sky-400 shrink-0" />
                      {!iconOnlyMode && <span className="truncate">新标签页</span>}
                    </a>

                    <button
                      type="button"
                      title="暂停菜单 [P]"
                      aria-label="暂停菜单"
                      onClick={() => {
                        closeSheet();
                        onPause();
                      }}
                      className="min-h-11 px-2.5 rounded-xs border border-slate-800 bg-[#0d1322] text-xs text-slate-200 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Pause className="w-4 h-4 shrink-0" />
                      {!iconOnlyMode && <span className="truncate">暂停 [P]</span>}
                    </button>
                  </div>

                  {/* PWA Install, Update Check & Offline Indicator */}
                  <div className="rounded-xs border border-slate-800 bg-[#0b101d] p-2.5 grid grid-cols-2 sm:grid-cols-3 gap-2 items-center">
                    <OfflineIndicator iconOnly={iconOnlyMode} />
                    <AppUpdateControl iconOnly={iconOnlyMode} launchUrl={newTabUrl} />
                    <PWAInstallButton iconOnly={iconOnlyMode} launchUrl={newTabUrl} />
                  </div>
                </section>
              )}
            </div>
          </>
        )}

        {/* SHEET 2: TOOLS & MATERIALS DRAWER */}
        {effectiveSheet === 'tools' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
            {/* Group filter in responsive multi-column grid */}
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1">
              {TOOL_GROUPS.map((grp) => {
                if (grp.id === 'custom' && customCount === 0) return null;
                const active = toolFilter === grp.id;
                return (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() => setToolFilter(grp.id)}
                    className={`min-h-9 px-2 rounded-xs border text-xs whitespace-nowrap cursor-pointer ${
                      active
                        ? 'border-amber-400 bg-amber-950/70 text-amber-100'
                        : 'border-slate-800 bg-[#0d1322] text-slate-400'
                    }`}
                  >
                    {grp.label}
                  </button>
                );
              })}
              <button
                type="button"
                title="工具工坊"
                aria-label="工具工坊"
                onClick={() => {
                  onSelectRightTab('studio');
                  onChangeActiveSheet('inspector');
                }}
                className="min-h-9 px-2 rounded-xs border border-sky-500/60 bg-sky-950/60 text-xs text-sky-200 flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                {!iconOnlyMode && <span>工坊</span>}
              </button>
            </div>

            {/* Tools Grid */}
            <div
              className={`grid gap-1.5 ${
                iconOnlyMode
                  ? 'grid-cols-5 sm:grid-cols-8'
                  : 'grid-cols-3 sm:grid-cols-5'
              }`}
            >
              {filteredTools.map((tool) => {
                const active = config.tool === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    title={`${tool.name} · ${tool.desc}`}
                    aria-label={tool.name}
                    onClick={() => {
                      onSelectTool(tool);
                      closeSheet();
                    }}
                    className={`min-h-11 p-2 rounded-xs border flex items-center cursor-pointer ${
                      iconOnlyMode ? 'justify-center' : 'gap-2 text-left'
                    } ${
                      active
                        ? 'border-amber-400 bg-amber-950/70 text-white'
                        : 'border-slate-800 bg-[#0d1322] text-slate-300'
                    }`}
                  >
                    <span
                      className="w-4 h-4 flex items-center justify-center shrink-0"
                      style={{ color: tool.attributes.colorHex }}
                    >
                      <ToolIcon iconName={tool.iconName} className="w-4 h-4" />
                    </span>
                    {!iconOnlyMode && (
                      <span className="text-[11px] font-medium leading-tight truncate">
                        {tool.name}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Material Swatches */}
            <div className="pt-2 border-t border-slate-800 space-y-1.5">
              <div className="text-[11px] text-slate-400 font-medium">地质体素材质</div>
              <div
                className={`grid gap-1.5 ${
                  iconOnlyMode ? 'grid-cols-7' : 'grid-cols-4 sm:grid-cols-7'
                }`}
              >
                {EDITOR_MATERIALS.map((mat) => {
                  const active = config.material === mat.id;
                  return (
                    <button
                      key={mat.id}
                      type="button"
                      title={mat.label}
                      aria-label={mat.label}
                      onClick={() => onUpdateConfig({ material: mat.id })}
                      className={`min-h-10 px-2 rounded-xs border flex items-center text-xs cursor-pointer ${
                        iconOnlyMode ? 'justify-center px-0' : 'gap-1.5'
                      } ${
                        active
                          ? 'border-emerald-400 bg-slate-800 text-white'
                          : 'border-slate-800 bg-[#0d1322] text-slate-300'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-xs shrink-0"
                        style={{ backgroundColor: mat.swatch }}
                      />
                      {!iconOnlyMode && <span className="truncate">{mat.label}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* SHEET 3: PARAMETERS BENCH */}
        {effectiveSheet === 'params' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <span style={{ color: activeTool.attributes.colorHex }}>
                  <ToolIcon iconName={activeTool.iconName} className="w-4 h-4" />
                </span>
                <span className="font-semibold text-white">{activeTool.name}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onSelectRightTab('studio');
                  onChangeActiveSheet('inspector');
                }}
                className="min-h-8 px-2.5 rounded-xs border border-sky-500/60 bg-sky-950/60 text-sky-200 text-[11px] cursor-pointer"
              >
                属性/自定义
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="text-slate-400 block">笔刷半径</span>
                <NumericCadInput
                  value={config.brushRadius}
                  minValid={1e-9}
                  unit="m"
                  ariaLabel="笔刷半径"
                  sliderScale="log"
                  sliderMin={Math.max(
                    1e-8,
                    Number((telemetry.nativeVoxelSize * 1.5).toPrecision(2)),
                  )}
                  sliderMax={Math.max(10, Number((telemetry.planetRadius * 0.6).toFixed(1)))}
                  presets={[
                    { value: 0.5 },
                    { value: 1.0 },
                    { value: 1.9 },
                    { value: 3.5 },
                    { value: 6.0 },
                  ]}
                  className="w-full"
                  onChangeValue={(v) => onUpdateConfig({ brushRadius: v })}
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-slate-400 block">笔刷强度</span>
                <NumericCadInput
                  value={config.brushStrength}
                  minValid={0.01}
                  ariaLabel="笔刷强度"
                  sliderMin={0.1}
                  sliderMax={6}
                  sliderStep={0.05}
                  presets={[
                    { value: 0.5 },
                    { value: 1.0 },
                    { value: 1.85 },
                    { value: 3.0 },
                    { value: 5.0 },
                  ]}
                  className="w-full"
                  onChangeValue={(v) => onUpdateConfig({ brushStrength: v })}
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-slate-400 block">引力系数 (g)</span>
                <NumericCadInput
                  value={config.gravityScale}
                  unit="g"
                  ariaLabel="引力系数"
                  sliderMin={0}
                  sliderMax={4}
                  sliderStep={0.05}
                  presets={[
                    { label: '0g失重', value: 0 },
                    { label: '0.16g月', value: 0.16 },
                    { label: '0.38g火', value: 0.38 },
                    { label: '1.0g地', value: 1.0 },
                    { label: '2.5g超重', value: 2.5 },
                  ]}
                  className="w-full"
                  onChangeValue={(v) => onUpdateConfig({ gravityScale: v })}
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-slate-400 block">太阳高度角 (°)</span>
                <NumericCadInput
                  value={config.sunElevationDeg}
                  unit="°"
                  ariaLabel="太阳高度角"
                  sliderMin={-90}
                  sliderMax={90}
                  sliderStep={1}
                  integer
                  presets={[
                    { label: '-90°极夜', value: -90 },
                    { label: '0°晨昏', value: 0 },
                    { label: '28°斜照', value: 28 },
                    { label: '45°', value: 45 },
                    { label: '90°直射', value: 90 },
                  ]}
                  className="w-full"
                  onChangeValue={(v) => onUpdateConfig({ sunElevationDeg: v })}
                />
              </label>
            </div>

            <div className="space-y-1.5 pt-1 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">角色大小</span>
                <span className="font-mono-tabular text-cyan-300">
                  {formatPlayerScaleLabel(config.playerScale)}×
                </span>
              </div>
              <NumericCadInput
                value={config.playerScale}
                minValid={MIN_PLAYER_SCALE}
                maxValid={MAX_PLAYER_SCALE}
                unit="×"
                ariaLabel="角色大小"
                sliderScale="log"
                sliderMin={1e-7}
                sliderMax={1e6}
                presets={QUICK_SCALE_CHIPS}
                className="w-full"
                onChangeValue={(v) => onUpdateConfig({ playerScale: v })}
              />
              <div className="grid grid-cols-6 gap-1">
                {QUICK_SCALE_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => onUpdateConfig({ playerScale: chip.value })}
                    className="min-h-8 rounded-xs border border-slate-800 bg-[#0d1322] text-[10px] font-mono-tabular text-slate-300 cursor-pointer"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  onSelectRightTab('system');
                  onChangeActiveSheet('inspector');
                }}
                className="min-h-10 rounded-xs border border-slate-700 bg-[#0d1322] text-slate-200 cursor-pointer"
              >
                全局设置
              </button>
              <button
                type="button"
                onClick={onClearWater}
                className="min-h-10 rounded-xs border border-slate-700 bg-[#0d1322] text-cyan-200 cursor-pointer"
              >
                排空水体
              </button>
              <button
                type="button"
                onClick={onResetPlanet}
                className="min-h-10 rounded-xs border border-slate-700 bg-[#0d1322] text-amber-200 cursor-pointer"
              >
                随机重置
              </button>
            </div>
          </div>
        )}

        {/* SHEET 4: ACTIVE INSPECTOR DRAWER */}
        {effectiveSheet === 'inspector' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* Responsive Multi-Column Grid Across All 7 Inspectors */}
            <div className="shrink-0 grid grid-cols-4 sm:grid-cols-7 gap-1 p-2 border-b border-slate-800 bg-[#070b14]">
              {INSPECTOR_TABS.map((t) => {
                const active = rightTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    title={t.label}
                    aria-label={t.label}
                    onClick={() => onSelectRightTab(t.id)}
                    className={`min-h-9 px-1.5 rounded-xs border text-xs flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer ${
                      active
                        ? t.accent
                        : 'border-slate-800 bg-[#0d1322] text-slate-400'
                    }`}
                  >
                    {t.icon}
                    {!iconOnlyMode && <span className="truncate">{t.shortLabel}</span>}
                  </button>
                );
              })}
            </div>
            <div className="flex-1 min-h-0 flex flex-col overflow-y-auto">
              {inspectorContent}
            </div>
            {legendNode && (
              <div className="shrink-0 max-h-40 overflow-y-auto border-t border-slate-800">
                {legendNode}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
