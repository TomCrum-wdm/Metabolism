import React from 'react';
import {
  Box,
  ChevronUp,
  Compass,
  Crosshair,
  Eye,
  Globe2,
  Lock,
  Orbit,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Sun,
  Unlock,
  Wand2,
  X,
} from 'lucide-react';
import {
  GravitySandboxSnapshot,
  PLANET_ARCHETYPE_PRESETS,
  PlanetArchetype,
  SPECTRAL_CLASS_PRESETS,
  SpectralClass,
} from '../engine/gravitySandbox';
import { PlanetToolDef } from '../engine/toolRegistry';
import { SandboxConfig } from '../engine/webgpuScene';

export interface CosmosLeftToolbarProps {
  config: SandboxConfig;
  tools: ReadonlyArray<PlanetToolDef>;
  activeTool: PlanetToolDef;
  onSelectToolById: (toolId: string) => void;
  onUpdateConfig: (partial: Partial<SandboxConfig>) => void;
  onRebuildMassGrid?: () => void;
  onClearSandbox?: () => void;
  onOpenProperties?: () => void;
}

const COSMOS_TOOL_BTNS: ReadonlyArray<{
  id: string;
  label: string;
  hint: string;
  accent: string;
}> = [
  { id: 'manipulateBody', label: '星体操控', hint: '左键拖拽挪动星体位置，Shift+拖拽拉伸速度动量矢', accent: '#22d3ee' },
  { id: 'launchStar', label: '点亮恒星', hint: '点击太空轨道生成恒星 / 白矮星 / 中子星', accent: '#fde047' },
  { id: 'launchPlanet', label: '创生行星', hint: '点击轨道创生岩态 / 海洋 / 熔岩 / 气态行星', accent: '#38bdf8' },
  { id: 'launchMoon', label: '发射卫星', hint: '沿母星切向轨道投射体素化卫星', accent: '#93c5fd' },
  { id: 'launchComet', label: '洛希彗星', hint: '向洛希极限投放冰彗星观察潮汐解体环', accent: '#67e8f9' },
  { id: 'accretionSwarm', label: '吸积星云', hint: '释放自引力碎屑云团碰撞吸积成新星', accent: '#34d399' },
  { id: 'repulsorWell', label: '白洞斥力', hint: '布设负引力斥力井推开周围轨道路线', accent: '#2dd4bf' },
  { id: 'gravityWell', label: '引力奇点', hint: '投放高密度引力奇点弯曲区域时空势阱', accent: '#a78bfa' },
];

export const CosmosLeftToolbar: React.FC<CosmosLeftToolbarProps> = ({
  config,
  tools,
  activeTool,
  onSelectToolById,
  onUpdateConfig,
  onRebuildMassGrid,
  onClearSandbox,
  onOpenProperties,
}) => {
  const availableToolIds = React.useMemo(() => new Set(tools.map((t) => t.id)), [tools]);
  const voxelMode = config.celestialVoxelMode ?? 'all_voxels';
  const voxelRes = config.celestialVoxelResolution ?? 14;
  const speedMult = config.gravityLaunchSpeedMult ?? 1.0;
  const timeScale = config.gravityTimeScale ?? 1.0;

  return (
    <aside
      data-testid="cosmos-left-toolbar"
      className="w-[218px] shrink-0 h-full border-r border-[#1E293B] bg-[#07090E] text-slate-200 flex flex-col min-h-0 select-none z-10"
    >
      {/* Top Header */}
      <div className="px-2.5 py-2 border-b border-[#1E293B] bg-[#0B0E17] flex items-center justify-between gap-1.5 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Orbit className="w-3.5 h-3.5 text-[#06B6D4] shrink-0" />
          <span className="text-[11px] font-semibold tracking-tight text-slate-100 truncate">
            轨道与天体操控栏
          </span>
        </div>
        {onOpenProperties && (
          <button
            type="button"
            tabIndex={-1}
            title="打开/聚焦右侧生成器"
            onClick={onOpenProperties}
            className="px-1.5 py-0.5 rounded-xs border border-[#1E293B] bg-[#07090E] text-[9.5px] text-cyan-300 hover:border-[#06B6D4] cursor-pointer shrink-0"
          >
            生成器
          </button>
        )}
      </div>

      {/* Scrollable Controls */}
      <div className="flex-1 min-h-0 overflow-y-auto px-2 py-2 space-y-2.5 text-[10px]">
        {/* 1. Interactive 3D Viewport Tools */}
        <section className="space-y-1">
          <div className="flex items-center justify-between text-[9.5px] uppercase tracking-wider text-slate-400 font-mono-tabular">
            <span className="flex items-center gap-1">
              <Wand2 className="w-3 h-3 text-[#06B6D4]" />
              视口交互工具
            </span>
            <span className="text-cyan-300 truncate max-w-[82px]">{activeTool.name}</span>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {COSMOS_TOOL_BTNS.filter((item) => availableToolIds.has(item.id)).map((btn) => {
              const selected = activeTool.id === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  tabIndex={-1}
                  data-testid={`cosmos-tool-${btn.id}`}
                  title={btn.hint}
                  aria-pressed={selected}
                  onClick={() => onSelectToolById(btn.id)}
                  className={`h-7 px-1.5 rounded-xs border text-left flex items-center gap-1.5 cursor-pointer transition-colors ${
                    selected
                      ? 'border-[#06B6D4] bg-cyan-950/65 text-white font-semibold'
                      : 'border-[#1E293B] bg-[#0B0E17] text-slate-300 hover:border-slate-600 hover:text-white'
                  }`}
                >
                  <span
                    className="w-1.5 h-3.5 rounded-[1px] shrink-0"
                    style={{ backgroundColor: btn.accent }}
                    aria-hidden="true"
                  />
                  <span className="truncate text-[10px]">{btn.label}</span>
                </button>
              );
            })}
          </div>
          <div className="px-1.5 py-1 rounded-xs border border-[#1E293B] bg-[#0B0E17] text-[9.5px] font-mono-tabular text-slate-400 leading-snug">
            {activeTool.id === 'manipulateBody'
              ? '左键点拖星体改坐标 · Shift+拖拽改速度/动量矢'
              : '在 3D 太空视图中点击目标轨道平面即刻发射入轨'}
          </div>
        </section>

        {/* 2. Quick Launch Archetype & Voxelization */}
        <section className="space-y-1.5 pt-2 border-t border-[#1E293B]">
          <div className="text-[9.5px] uppercase tracking-wider text-slate-400 font-mono-tabular flex items-center gap-1">
            <Box className="w-3 h-3 text-emerald-400" />
            发射预设 · 天体体素化
          </div>

          {activeTool.id === 'launchStar' && (
            <label className="block space-y-0.5">
              <span className="text-[9.5px] text-amber-300 block">恒星光谱型</span>
              <select
                value={config.gravityLaunchSpectral ?? 'G'}
                onChange={(e) =>
                  onUpdateConfig({ gravityLaunchSpectral: e.target.value as SpectralClass })
                }
                className="w-full h-6 px-1.5 rounded-xs border border-[#1E293B] bg-[#0B0E17] text-[10px] text-slate-100"
              >
                {(Object.keys(SPECTRAL_CLASS_PRESETS) as SpectralClass[]).map((sc) => (
                  <option key={sc} value={sc}>
                    {SPECTRAL_CLASS_PRESETS[sc].label}
                  </option>
                ))}
              </select>
            </label>
          )}

          {activeTool.id === 'launchPlanet' && (
            <div className="space-y-1">
              <select
                aria-label="行星原型"
                value={config.gravityLaunchPlanetType ?? 'rocky'}
                onChange={(e) => {
                  const pt = e.target.value as PlanetArchetype;
                  onUpdateConfig({
                    gravityLaunchPlanetType: pt,
                    gravityLaunchHasRing: PLANET_ARCHETYPE_PRESETS[pt].defaultRing,
                  });
                }}
                className="w-full h-6 px-1.5 rounded-xs border border-[#1E293B] bg-[#0B0E17] text-[10px] text-slate-100"
              >
                {(Object.keys(PLANET_ARCHETYPE_PRESETS) as PlanetArchetype[]).map((pt) => (
                  <option key={pt} value={pt}>
                    {PLANET_ARCHETYPE_PRESETS[pt].label}
                  </option>
                ))}
              </select>
              <label className="flex items-center justify-between px-1.5 py-1 rounded-xs border border-[#1E293B] bg-[#0B0E17] text-[9.5px] text-slate-300 cursor-pointer">
                <span>行星环系统</span>
                <input
                  type="checkbox"
                  checked={Boolean(config.gravityLaunchHasRing)}
                  onChange={(e) => onUpdateConfig({ gravityLaunchHasRing: e.target.checked })}
                  className="accent-[#06B6D4]"
                />
              </label>
            </div>
          )}

          <label className="block space-y-0.5 font-mono-tabular">
            <div className="flex items-center justify-between text-[9.5px] text-slate-400">
              <span>入轨切向速率</span>
              <span className="text-cyan-300">{speedMult.toFixed(2)}×v_c</span>
            </div>
            <input
              type="range"
              min={0.25}
              max={1.55}
              step={0.05}
              value={speedMult}
              onChange={(e) => onUpdateConfig({ gravityLaunchSpeedMult: Number(e.target.value) })}
              className="w-full accent-[#06B6D4]"
            />
          </label>

          <div className="grid grid-cols-3 gap-1">
            {(
              [
                { id: 'all_voxels', label: '全天体素' },
                { id: 'solid_voxels', label: '岩星体素' },
                { id: 'smooth', label: '平滑球面' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                tabIndex={-1}
                onClick={() => onUpdateConfig({ celestialVoxelMode: m.id })}
                className={`h-6 px-1 rounded-xs border text-[9.5px] cursor-pointer whitespace-nowrap ${
                  voxelMode === m.id
                    ? 'border-[#06B6D4] bg-cyan-950/60 text-cyan-200 font-semibold'
                    : 'border-[#1E293B] bg-[#0B0E17] text-slate-400 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <label className="block space-y-0.5 font-mono-tabular">
            <div className="flex items-center justify-between text-[9.5px] text-slate-400">
              <span>体素晶格密度</span>
              <span className="text-cyan-300">{voxelRes}³</span>
            </div>
            <input
              type="range"
              min={8}
              max={20}
              step={2}
              value={voxelRes}
              onChange={(e) =>
                onUpdateConfig({ celestialVoxelResolution: Number(e.target.value) })
              }
              className="w-full accent-[#06B6D4]"
            />
          </label>
        </section>

        {/* 3. Spatial & Reference Frame Overlays */}
        <section className="space-y-1.5 pt-2 border-t border-[#1E293B]">
          <div className="text-[9.5px] uppercase tracking-wider text-slate-400 font-mono-tabular flex items-center gap-1">
            <Compass className="w-3 h-3 text-cyan-400" />
            空间观测与坐标叠加
          </div>
          <div className="grid grid-cols-2 gap-1">
            {[
              {
                label: '坐标系三轴',
                active: config.showFrameAxes ?? true,
                onClick: () => onUpdateConfig({ showFrameAxes: !(config.showFrameAxes ?? true) }),
              },
              {
                label: '开普勒轨迹',
                active: config.showKeplerOrbits ?? true,
                onClick: () =>
                  onUpdateConfig({ showKeplerOrbits: !(config.showKeplerOrbits ?? true) }),
              },
              {
                label: '实时尾迹',
                active: config.showOrbitTrails ?? true,
                onClick: () =>
                  onUpdateConfig({ showOrbitTrails: !(config.showOrbitTrails ?? true) }),
              },
              {
                label: '引力等势线',
                active: Boolean(config.showEquipotentials),
                onClick: () =>
                  onUpdateConfig({ showEquipotentials: !config.showEquipotentials }),
              },
              {
                label: '洛希双环',
                active: config.showRocheRings ?? true,
                onClick: () =>
                  onUpdateConfig({ showRocheRings: !(config.showRocheRings ?? true) }),
              },
              {
                label: 'L1-L5 平衡点',
                active: config.showLagrangePoints ?? true,
                onClick: () =>
                  onUpdateConfig({ showLagrangePoints: !(config.showLagrangePoints ?? true) }),
              },
              {
                label: '三维场矢量',
                active: config.showGravityVectors,
                onClick: () =>
                  onUpdateConfig({ showGravityVectors: !config.showGravityVectors }),
              },
            ].map((ov) => (
              <button
                key={ov.label}
                type="button"
                tabIndex={-1}
                onClick={ov.onClick}
                className={`h-6 px-1.5 rounded-xs border text-[9.5px] flex items-center gap-1 cursor-pointer ${
                  ov.active
                    ? 'border-[#06B6D4] bg-cyan-950/55 text-cyan-100'
                    : 'border-[#1E293B] bg-[#0B0E17] text-slate-400 hover:text-white'
                }`}
              >
                <Eye className="w-2.5 h-2.5 shrink-0" />
                <span className="truncate">{ov.label}</span>
              </button>
            ))}
          </div>
        </section>

        {/* 4. Simulation Time & Field Controls */}
        <section className="space-y-1.5 pt-2 border-t border-[#1E293B]">
          <div className="flex items-center justify-between text-[9.5px] font-mono-tabular text-slate-400">
            <span>宇宙时间倍率</span>
            <span className="text-amber-300">{config.simPaused ? '已暂停' : `${timeScale.toFixed(1)}×`}</span>
          </div>
          <div className="grid grid-cols-5 gap-1">
            <button
              type="button"
              tabIndex={-1}
              title="暂停 / 继续物理积分"
              onClick={() => onUpdateConfig({ simPaused: !config.simPaused })}
              className={`h-6 rounded-xs border flex items-center justify-center cursor-pointer ${
                config.simPaused
                  ? 'border-amber-400 bg-amber-950/60 text-amber-200'
                  : 'border-[#1E293B] bg-[#0B0E17] text-emerald-300 hover:border-emerald-400'
              }`}
            >
              {config.simPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            </button>
            {[0.2, 1.0, 2.0, 3.5].map((ts) => (
              <button
                key={ts}
                type="button"
                tabIndex={-1}
                onClick={() => onUpdateConfig({ gravityTimeScale: ts, simPaused: false })}
                className={`h-6 rounded-xs border font-mono-tabular text-[9.5px] cursor-pointer ${
                  !config.simPaused && Math.abs(timeScale - ts) < 0.08
                    ? 'border-amber-400 bg-amber-950/55 text-amber-100'
                    : 'border-[#1E293B] bg-[#0B0E17] text-slate-400 hover:text-white'
                }`}
              >
                {ts}×
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-1 pt-0.5">
            {onRebuildMassGrid && (
              <button
                type="button"
                tabIndex={-1}
                onClick={onRebuildMassGrid}
                className="h-6 px-1.5 rounded-xs border border-[#1E293B] bg-[#0B0E17] hover:border-[#06B6D4] text-[9.5px] text-cyan-300 flex items-center justify-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-2.5 h-2.5" />
                <span>畸变场重建</span>
              </button>
            )}
            {onClearSandbox && (
              <button
                type="button"
                tabIndex={-1}
                onClick={onClearSandbox}
                className="h-6 px-1.5 rounded-xs border border-[#1E293B] bg-[#0B0E17] hover:border-rose-400 text-[9.5px] text-rose-300 flex items-center justify-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>清空宇宙</span>
              </button>
            )}
          </div>
        </section>
      </div>
    </aside>
  );
};

export interface CosmosFrameOutlinerProps {
  snapshot: GravitySandboxSnapshot;
  config: SandboxConfig;
  isMobileUi: boolean;
  onSelectBody: (id: string | null) => void;
  onFocusBody: (id: string | null) => void;
  onLockFrame: (bodyId: string | null, corotating?: boolean) => void;
  onSelectGravityTab: () => void;
  onCollapseOutliner: () => void;
  onCloseMobileDrawer?: () => void;
}

export const CosmosFrameOutliner: React.FC<CosmosFrameOutlinerProps> = ({
  snapshot,
  config,
  isMobileUi,
  onSelectBody,
  onFocusBody,
  onLockFrame,
  onSelectGravityTab,
  onCollapseOutliner,
  onCloseMobileDrawer,
}) => {
  const lockedId = snapshot.frame.bodyId;
  const isCorot = snapshot.frame.corotating;

  return (
    <div
      data-testid="studio-cosmos-outliner-pane"
      className="h-[208px] shrink-0 border-b border-[#1E293B] flex flex-col min-h-0 bg-[#07090E]"
    >
      {/* Header */}
      <div className="px-2.5 py-1.5 border-b border-[#1E293B] bg-[#0B0E17] flex items-center justify-between gap-1.5 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Compass className="w-3.5 h-3.5 text-[#06B6D4] shrink-0" />
          <span className="text-[11px] font-semibold text-slate-100 truncate">
            星系大纲 · 坐标系锁
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {lockedId !== null && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="cosmos-outliner-corot-toggle"
              title={isCorot ? '当前：随星体公转的共转参考系（点击切平动系）' : '当前：以星体为原点的平动参考系（点击切共转系）'}
              onClick={() => onLockFrame(lockedId, !isCorot)}
              className={`px-1.5 py-0.5 rounded-xs border text-[9px] font-mono-tabular cursor-pointer ${
                isCorot
                  ? 'border-amber-400 bg-amber-950/60 text-amber-200'
                  : 'border-[#06B6D4] bg-cyan-950/60 text-cyan-200'
              }`}
            >
              {isCorot ? '共转系' : '平动系'}
            </button>
          )}
          <span className="font-mono-tabular text-[9.5px] text-slate-400">
            {snapshot.bodies.length}体
          </span>
          <button
            type="button"
            tabIndex={-1}
            title="收起天体大纲"
            onClick={onCollapseOutliner}
            className="w-5 h-5 rounded-xs text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <ChevronUp className="w-3 h-3" />
          </button>
          {isMobileUi && onCloseMobileDrawer && (
            <button
              type="button"
              tabIndex={-1}
              title="关闭抽屉"
              onClick={onCloseMobileDrawer}
              className="w-5 h-5 rounded-xs text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Hierarchy Tree */}
      <div className="flex-1 min-h-0 overflow-y-auto px-1.5 py-1 space-y-0.5 text-[10.5px]">
        {/* Root Origin: TerraSphere */}
        <div
          className={`flex items-center justify-between gap-1 px-1.5 py-1 rounded-xs border ${
            lockedId === null
              ? 'border-[#06B6D4]/75 bg-cyan-950/30 text-cyan-100'
              : 'border-transparent hover:bg-slate-800/45 text-slate-300'
          }`}
        >
          <button
            type="button"
            tabIndex={-1}
            onClick={() => {
              onFocusBody(null);
              onSelectGravityTab();
            }}
            className="flex items-center gap-1.5 flex-1 min-w-0 text-left cursor-pointer"
          >
            <Globe2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span className="truncate font-medium">TerraSphere</span>
            <span className="text-[9px] font-mono-tabular text-slate-400 shrink-0">[原点基准]</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            data-testid="cosmos-lock-frame-terrasphere"
            title="锁定坐标系原点至 TerraSphere"
            onClick={() => onLockFrame(null, false)}
            className={`px-1.5 py-0.5 rounded-xs border text-[9px] font-mono-tabular flex items-center gap-0.5 cursor-pointer shrink-0 ${
              lockedId === null
                ? 'border-[#06B6D4] bg-cyan-950/70 text-cyan-200'
                : 'border-[#1E293B] bg-[#0B0E17] text-slate-400 hover:border-cyan-400 hover:text-white'
            }`}
          >
            {lockedId === null ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
            <span>{lockedId === null ? '已锁定' : '锁原点'}</span>
          </button>
        </div>

        {/* All Celestial Bodies */}
        {snapshot.bodies.length === 0 ? (
          <div className="px-2 py-3 text-center text-[10px] text-slate-500 font-mono-tabular">
            暂无轨道天体 · 请使用右侧「一键生成星系」或左侧工具发射
          </div>
        ) : (
          snapshot.bodies.map((b) => {
            const isSel = snapshot.selectedBodyId === b.id;
            const isLocked = lockedId === b.id;
            const isFocused = config.gravityFocusBodyId === b.id;
            const isSubOrbit = Boolean(b.orbitalParentId);
            return (
              <div
                key={b.id}
                className={`flex items-center justify-between gap-1 px-1.5 py-1 rounded-xs border ${
                  isLocked
                    ? 'border-amber-400/80 bg-amber-950/30 text-amber-100'
                    : isSel
                      ? 'border-[#06B6D4]/70 bg-cyan-950/25 text-white'
                      : 'border-transparent hover:bg-slate-800/45 text-slate-300'
                }`}
              >
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => {
                    onSelectBody(b.id);
                    onSelectGravityTab();
                  }}
                  className={`flex items-center gap-1.5 flex-1 min-w-0 text-left cursor-pointer ${
                    isSubOrbit ? 'pl-3' : ''
                  }`}
                >
                  {b.kind === 'star' ? (
                    <Sun className="w-3 h-3 text-amber-300 shrink-0" />
                  ) : (
                    <Sparkles
                      className="w-3 h-3 shrink-0"
                      style={{ color: b.colorHex || '#38bdf8' }}
                    />
                  )}
                  <span className="truncate">{b.name}</span>
                  <span className="font-mono-tabular text-[9px] text-slate-500 shrink-0">
                    {b.kind === 'star' ? '恒星' : b.kind === 'planet' ? '行星' : '卫星'}
                  </span>
                </button>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    tabIndex={-1}
                    title={isFocused ? '取消镜头追踪' : '聚焦镜头'}
                    onClick={() => onFocusBody(isFocused ? null : b.id)}
                    className={`p-1 rounded-xs border cursor-pointer ${
                      isFocused
                        ? 'border-sky-400 bg-sky-950/60 text-sky-200'
                        : 'border-[#1E293B] bg-[#0B0E17] text-slate-400 hover:text-white'
                    }`}
                  >
                    <Crosshair className="w-2.5 h-2.5" />
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid={`cosmos-lock-frame-${b.id}`}
                    title={isLocked ? '点击解除此星球坐标系锁定' : `将坐标系与参考点锁定至 ${b.name}`}
                    onClick={() =>
                      onLockFrame(isLocked ? null : b.id, isLocked ? false : isCorot)
                    }
                    className={`px-1.5 py-0.5 rounded-xs border text-[9px] font-mono-tabular flex items-center gap-0.5 cursor-pointer ${
                      isLocked
                        ? 'border-amber-400 bg-amber-950/75 text-amber-200 font-semibold'
                        : 'border-[#1E293B] bg-[#0B0E17] text-slate-300 hover:border-amber-400 hover:text-amber-200'
                    }`}
                  >
                    {isLocked ? (
                      <Lock className="w-2.5 h-2.5" />
                    ) : (
                      <Compass className="w-2.5 h-2.5" />
                    )}
                    <span>{isLocked ? '已锁' : '锁系'}</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
