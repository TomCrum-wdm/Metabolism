import React, { useMemo, useState } from 'react';
import {
  Activity,
  Anchor,
  Box,
  ChevronUp,
  Compass,
  Copy,
  Crosshair,
  Disc3,
  Eye,
  EyeOff,
  Flame,
  Globe2,
  Layers,
  Lock,
  Orbit,
  Pause,
  Pin,
  PinOff,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  StepForward,
  Sun,
  Target,
  Trash2,
  Unlock,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import {
  BodyComposition,
  BodyStatePatch,
  COSMOS_SNAPSHOT_PRESETS,
  CosmosSnapshotCategory,
  DebrisBelt,
  DebrisBeltStyle,
  GravitySandboxSnapshot,
  GravityScenarioId,
  LagrangianBody,
  PLANET_ARCHETYPE_PRESETS,
  PlanetArchetype,
  SPECTRAL_CLASS_PRESETS,
  SpectralClass,
} from '../engine/gravitySandbox';
import {
  filterToolsByCategoryTags,
  getToolCategoryTags,
  PlanetToolDef,
  TOOL_CATEGORY_TAG_MAP,
  TOOL_CATEGORY_TAGS,
  ToolCategoryTag,
} from '../engine/toolRegistry';
import { SandboxConfig } from '../engine/webgpuScene';
import { ToolIcon } from './ToolIcon';
import {
  POINTER_CATEGORY_TAG_MAP,
  POINTER_PRESET_MAP,
  PointerPrefs,
  PointerPresetDef,
  PointerPresetId,
} from '../engine/pointerSystem';
import { PointerPresetIcon } from './PointerDebugInspector';
import {
  buildExplicitButtonMarkerProps,
  getPointerButtonMarkerColors,
  getToolButtonMarkerColors,
  typesToMarkerColors,
} from '../engine/buttonColorMarkers';
import {
  CelestialSnapshotCard,
  GALAXY_SCENARIO_PRESETS,
} from './CosmosSnapshotLibrary';

const COSMOS_QUICK_POINTER_IDS: ReadonlyArray<PointerPresetId> = [
  'ui_cursor',
  'auto_tool',
  'camera_orbit',
  'cosmos_astro',
  'survey_probe',
  'debug_inspector',
  'browser_native',
];

export type CosmosFormationKind = 'belt' | 'concentric' | 'spiral' | 'trojans';

export interface CosmosFormationParams {
  innerR?: number;
  outerR?: number;
  count?: number;
  style?: DebrisBeltStyle;
  inclinationDeg?: number;
  tierCount?: number;
  spacingRatio?: number;
  withMoons?: boolean;
  armCount?: number;
}

export interface CosmosLeftToolbarProps {
  snapshot: GravitySandboxSnapshot;
  config: SandboxConfig;
  tools: ReadonlyArray<PlanetToolDef>;
  activeTool: PlanetToolDef;
  onSelectToolById: (toolId: string) => void;
  onUpdateConfig: (partial: Partial<SandboxConfig>) => void;
  onUpdateBodyState?: (id: string, patch: BodyStatePatch) => void;
  onApplyRTNImpulse?: (id: string, dvT: number, dvN: number, dvR: number) => void;
  onCircularizeBody?: (id: string) => void;
  onTriggerBodyShatter?: (id: string, intensityMult?: number, yieldCount?: number) => void;
  onStepOnce?: () => void;
  onRebuildMassGrid?: () => void;
  onClearSandbox?: () => void;
  onOpenProperties?: () => void;
  pointerPrefs?: PointerPrefs;
  onSelectPointerPreset?: (preset: PointerPresetDef) => void;
  // Upgraded Cosmos Workbench actions
  onBeginSnapshotDrag?: (presetId: string, clientX: number, clientY: number) => void;
  onLoadScenario?: (scenario: GravityScenarioId) => void;
  onSetPrimaryOriginLocked?: (locked: boolean, resetToOrigin?: boolean) => void;
  onSpawnFormation?: (
    kind: CosmosFormationKind,
    hostBodyId: string | null,
    params?: CosmosFormationParams,
  ) => void;
  onRemoveDebrisBelt?: (id: string) => void;
}

const COMPOSITIONS: ReadonlyArray<{ id: BodyComposition; label: string }> = [
  { id: 'iron', label: '铁核' },
  { id: 'silicate', label: '硅岩' },
  { id: 'icy', label: '水冰' },
  { id: 'gas', label: '气态' },
  { id: 'plasma', label: '等离子' },
];

const SNAPSHOT_CATEGORIES: ReadonlyArray<{ id: 'all' | CosmosSnapshotCategory; label: string }> = [
  { id: 'all', label: '全部' },
  { id: 'compact', label: '致密' },
  { id: 'star', label: '恒星' },
  { id: 'planet', label: '行星' },
  { id: 'minor', label: '小天体' },
];

const BELT_STYLES: ReadonlyArray<{ id: DebrisBeltStyle; label: string; colorHex: string }> = [
  { id: 'rocky', label: '岩石带', colorHex: '#94A3B8' },
  { id: 'icy', label: '冰晶环', colorHex: '#38BDF8' },
  { id: 'dust', label: '星尘盘', colorHex: '#A78BFA' },
  { id: 'accretion', label: '吸积盘', colorHex: '#F59E0B' },
];

type CosmosTabId = 'snapshots' | 'formation' | 'tools';

export const CosmosLeftToolbar: React.FC<CosmosLeftToolbarProps> = ({
  snapshot,
  config,
  tools,
  activeTool,
  onSelectToolById,
  onUpdateConfig,
  onUpdateBodyState,
  onApplyRTNImpulse,
  onCircularizeBody,
  onTriggerBodyShatter,
  onStepOnce,
  onRebuildMassGrid,
  onClearSandbox,
  onOpenProperties,
  pointerPrefs,
  onSelectPointerPreset,
  onBeginSnapshotDrag,
  onLoadScenario,
  onSetPrimaryOriginLocked,
  onSpawnFormation,
  onRemoveDebrisBelt,
}) => {
  const [activeTab, setActiveTab] = useState<CosmosTabId>('snapshots');
  const [snapCategory, setSnapCategory] = useState<'all' | CosmosSnapshotCategory>('all');
  const [selectedSnapshotId, setSelectedSnapshotId] = useState<string | null>(null);

  // Formation generator states
  const [formationHostId, setFormationHostId] = useState<string>('__selected__');
  const [beltStyle, setBeltStyle] = useState<DebrisBeltStyle>('rocky');
  const [beltCount, setBeltCount] = useState<number>(360);
  const [beltInclination, setBeltInclination] = useState<number>(5);
  const [concentricTiers, setConcentricTiers] = useState<number>(4);
  const [concentricMoons, setConcentricMoons] = useState<boolean>(true);
  const [spiralArms, setSpiralArms] = useState<number>(2);
  const [spiralCount, setSpiralCount] = useState<number>(12);

  // Precision tools states (preserved intact)
  const [rtnDeltaV, setRtnDeltaV] = useState<number>(0.5);
  const [shatterYield, setShatterYield] = useState<number>(26);
  const [selectedTags, setSelectedTags] = useState<ToolCategoryTag[]>(['cosmos_scale']);
  const [matchMode, setMatchMode] = useState<'all' | 'any'>('all');

  const tagCounts = useMemo(() => {
    const counts = new Map<ToolCategoryTag, number>();
    for (const tag of TOOL_CATEGORY_TAGS) {
      counts.set(tag.id, 0);
    }
    for (const tool of tools) {
      for (const tag of getToolCategoryTags(tool)) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return counts;
  }, [tools]);

  const filteredTools = useMemo(
    () => filterToolsByCategoryTags(tools, selectedTags, matchMode),
    [matchMode, selectedTags, tools],
  );

  const filteredSnapshots = useMemo(
    () =>
      snapCategory === 'all'
        ? COSMOS_SNAPSHOT_PRESETS
        : COSMOS_SNAPSHOT_PRESETS.filter((p) => p.category === snapCategory),
    [snapCategory],
  );

  const toggleTag = React.useCallback((tagId: ToolCategoryTag) => {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((item) => item !== tagId) : [...prev, tagId],
    );
  }, []);

  const voxelMode = config.celestialVoxelMode ?? 'all_voxels';
  const voxelRes = config.celestialVoxelResolution ?? 14;
  const speedMult = config.gravityLaunchSpeedMult ?? 1.0;
  const timeScale = config.gravityTimeScale ?? 1.0;
  const substeps = config.gravitySubsteps ?? 2;
  const primaryLocked = snapshot.primaryOriginLocked ?? true;
  const primaryPos = snapshot.primaryPos ?? [0, 0, 0];
  const primaryDist = Math.hypot(primaryPos[0], primaryPos[1], primaryPos[2]);
  const debrisBelts = snapshot.debrisBelts ?? [];

  const selectedBody =
    snapshot.bodies.find((b) => b.id === snapshot.selectedBodyId) ??
    snapshot.bodies[0] ??
    null;

  const resolvedFormationHostId: string | null =
    formationHostId === '__terra__'
      ? null
      : formationHostId === '__selected__'
        ? snapshot.selectedBodyId ?? null
        : snapshot.bodies.some((b) => b.id === formationHostId)
          ? formationHostId
          : null;

  const selSpeed = selectedBody
    ? Math.hypot(selectedBody.vx, selectedBody.vy, selectedBody.vz)
    : 0;
  const selDist = selectedBody
    ? Math.hypot(selectedBody.x, selectedBody.y, selectedBody.z)
    : snapshot.planetRadius;

  const nebulaIntensity = config.cosmosNebulaIntensity ?? 1.0;
  const showDust = config.cosmosShowDust ?? true;
  const showApsides = config.showOrbitApsides ?? true;
  const moveWithChildren = config.cosmosMoveWithChildren ?? false;

  return (
    <aside
      data-testid="cosmos-left-toolbar"
      className="w-[264px] max-w-[46vw] sm:max-w-none shrink-0 h-full border-r border-[#1E293B] bg-[#07090E] text-[#F8FAFC] flex flex-col min-h-0 select-none z-10"
    >
      {/* Instrument Header */}
      <div className="px-2 py-1.5 border-b border-[#1E293B] bg-[#0B0E17] flex items-center justify-between gap-1 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Orbit className="w-3.5 h-3.5 text-[#06B6D4] shrink-0" />
          <span className="text-[11px] font-semibold tracking-wider text-slate-100 truncate">
            测控与轨道推力台
          </span>
        </div>
        {onOpenProperties && (
          <button
            type="button"
            tabIndex={-1}
            title="聚焦右侧精密观测工坊"
            onClick={onOpenProperties}
            className="px-1.5 py-0.5 border border-[#1E293B] bg-[#07090E] text-[9.5px] font-mono tabular-nums text-[#06B6D4] hover:border-[#06B6D4] cursor-pointer shrink-0 whitespace-nowrap"
          >
            观测台
          </button>
        )}
      </div>

      {/* Compact 3-Tab Switcher */}
      <div
        data-testid="cosmos-left-tabs"
        className="grid grid-cols-3 border-b border-[#1E293B] bg-[#090D15] shrink-0 text-[10px] font-medium"
      >
        {(
          [
            { id: 'snapshots', label: '快照造星' },
            { id: 'formation', label: '星系编队' },
            { id: 'tools', label: '精密工具' },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              tabIndex={-1}
              data-testid={`cosmos-tab-${tab.id}`}
              aria-pressed={active}
              onClick={() => setActiveTab(tab.id)}
              className={`h-7 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'border-[#06B6D4] bg-cyan-950/35 text-cyan-100 font-semibold'
                  : 'border-transparent text-[#94A3B8] hover:text-white hover:bg-slate-900/40'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto px-1.5 py-1.5 space-y-2 text-[10px]">
        {/* ==================== TAB 1: SNAPSHOT BUILDER ==================== */}
        {activeTab === 'snapshots' && (
          <>
            {/* Primary TerraSphere Free-Gravity / Origin Lock Bar */}
            <section
              data-testid="cosmos-primary-lock-panel"
              className="border border-[#1E293B] bg-[#0B0E17] p-1.5 space-y-1"
            >
              <div className="flex items-center justify-between gap-1 text-[9.5px] font-mono tabular-nums">
                <span className="flex items-center gap-1 text-slate-200 font-semibold truncate">
                  <Globe2 className="w-3 h-3 text-[#06B6D4] shrink-0" />
                  主星 TerraSphere
                </span>
                <span className={primaryLocked ? 'text-[#10B981]' : 'text-[#F59E0B]'}>
                  {primaryLocked ? '原点锁定' : `偏移 ${primaryDist.toFixed(1)}m`}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="cosmos-toggle-primary-lock"
                  onClick={() => onSetPrimaryOriginLocked?.(!primaryLocked, false)}
                  className={`flex-1 h-6 px-1.5 border text-[9.5px] font-medium flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    primaryLocked
                      ? 'border-[#10B981]/80 bg-emerald-950/45 text-emerald-200 hover:bg-emerald-900/50'
                      : 'border-[#F59E0B]/80 bg-amber-950/50 text-amber-200 hover:bg-amber-900/55'
                  }`}
                >
                  {primaryLocked ? (
                    <>
                      <Unlock className="w-3 h-3 shrink-0" />
                      <span>主星: 锁定原点 (点击释放)</span>
                    </>
                  ) : (
                    <>
                      <Anchor className="w-3 h-3 shrink-0" />
                      <span>主星: 自由引力 (点击锁定)</span>
                    </>
                  )}
                </button>
                {!primaryLocked && (
                  <button
                    type="button"
                    tabIndex={-1}
                    title="将主星归位并锁定至惯性原点"
                    onClick={() => onSetPrimaryOriginLocked?.(true, true)}
                    className="h-6 px-1.5 border border-[#1E293B] bg-[#07090E] hover:border-[#06B6D4] text-[9.5px] text-cyan-200 cursor-pointer whitespace-nowrap"
                  >
                    归位
                  </button>
                )}
              </div>
              {!primaryLocked && (
                <label className="flex items-center justify-between text-[9px] text-[#94A3B8] cursor-pointer pt-0.5">
                  <span>拖动主星时同步携带子天体</span>
                  <input
                    type="checkbox"
                    checked={moveWithChildren}
                    onChange={(e) => onUpdateConfig({ cosmosMoveWithChildren: e.target.checked })}
                    className="accent-[#06B6D4]"
                  />
                </label>
              )}
            </section>

            {/* Draggable Celestial Snapshot Library */}
            <section className="space-y-1">
              <div className="flex items-center justify-between text-[9.5px] text-[#94A3B8] font-mono tabular-nums">
                <span className="flex items-center gap-1 text-slate-200 font-semibold">
                  <Sparkles className="w-3 h-3 text-[#06B6D4]" />
                  天体快照库 ({filteredSnapshots.length})
                </span>
                <span className="text-[8.5px] text-[#06B6D4]">拖入视口放置</span>
              </div>

              <div className="grid grid-cols-5 gap-0 text-[9px]">
                {SNAPSHOT_CATEGORIES.map((cat) => {
                  const active = snapCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      tabIndex={-1}
                      onClick={() => setSnapCategory(cat.id)}
                      className={`h-5 border cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-[#06B6D4] bg-cyan-950/60 text-cyan-100 font-semibold'
                          : 'border-[#1E293B] bg-[#0B0E17] text-[#94A3B8] hover:text-white'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              <div
                data-testid="cosmos-snapshot-grid"
                data-radial-ignore="true"
                data-no-context-menu="true"
                className="grid grid-cols-3 gap-1"
              >
                {filteredSnapshots.map((preset) => (
                  <CelestialSnapshotCard
                    key={preset.id}
                    preset={preset}
                    active={selectedSnapshotId === preset.id}
                    onSelectSnapshot={(p) => setSelectedSnapshotId(p.id)}
                    onDragStartSnapshot={(p, cx, cy) => {
                      setSelectedSnapshotId(p.id);
                      onBeginSnapshotDrag?.(p.id, cx, cy);
                    }}
                  />
                ))}
              </div>
              <div className="px-1 py-1 border border-[#1E293B] bg-[#0B0E17] text-[9px] text-[#94A3B8] leading-snug">
                操作：左键拖出快照 → 滚轮/边缘环调大小 → 单击切入拉箭 → 拖动定速（自动磁吸圆轨）→ 再击发射。
              </div>
            </section>

            {/* Multi-level Galaxy Scenario Presets */}
            <section className="space-y-1 pt-1.5 border-t border-[#1E293B]">
              <div className="flex items-center justify-between text-[9.5px] text-[#94A3B8] font-mono tabular-nums">
                <span className="flex items-center gap-1 text-slate-200 font-semibold">
                  <Layers className="w-3 h-3 text-[#F59E0B]" />
                  多级星系预设
                </span>
                <span className="text-[8.5px]">
                  {snapshot.bodies.length}/{snapshot.maxBodies ?? 128}体
                </span>
              </div>
              <div
                data-testid="cosmos-galaxy-presets-grid"
                className="grid grid-cols-2 gap-1"
              >
                {GALAXY_SCENARIO_PRESETS.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    tabIndex={-1}
                    data-testid={`cosmos-scenario-${sc.id}`}
                    onClick={() => onLoadScenario?.(sc.id)}
                    className="p-1.5 border border-[#1E293B] bg-[#0B0E17] hover:border-[#06B6D4] text-left cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-semibold text-slate-100 truncate">
                        {sc.label}
                      </span>
                      <span
                        className="w-1.5 h-1.5 shrink-0"
                        style={{ backgroundColor: sc.accentHex }}
                      />
                    </div>
                    <div className="text-[8.5px] text-[#94A3B8] truncate mt-0.5">
                      {sc.shortDesc}
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Luminous Orbits & Deep Space Overlays */}
            <section className="space-y-1 pt-1.5 border-t border-[#1E293B]">
              <div className="flex items-center justify-between text-[9.5px] text-[#94A3B8]">
                <span className="flex items-center gap-1 text-slate-200 font-semibold">
                  <Eye className="w-3 h-3 text-[#06B6D4]" />
                  深空与光带轨道
                </span>
                <span className="font-mono tabular-nums text-[9px] text-[#06B6D4]">
                  {debrisBelts.length} 环带
                </span>
              </div>
              <div className="grid grid-cols-2 gap-0">
                {[
                  {
                    label: '发光彗尾',
                    active: config.showOrbitTrails ?? true,
                    onClick: () =>
                      onUpdateConfig({ showOrbitTrails: !(config.showOrbitTrails ?? true) }),
                  },
                  {
                    label: '虚线预测',
                    active: config.showKeplerOrbits ?? true,
                    onClick: () =>
                      onUpdateConfig({ showKeplerOrbits: !(config.showKeplerOrbits ?? true) }),
                  },
                  {
                    label: '拱点标 Pe·Ap',
                    active: showApsides,
                    onClick: () => onUpdateConfig({ showOrbitApsides: !showApsides }),
                  },
                  {
                    label: '视差星尘',
                    active: showDust,
                    onClick: () => onUpdateConfig({ cosmosShowDust: !showDust }),
                  },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    tabIndex={-1}
                    onClick={item.onClick}
                    className={`h-6 px-1.5 border text-[9.5px] flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                      item.active
                        ? 'border-[#06B6D4] bg-cyan-950/55 text-cyan-100'
                        : 'border-[#1E293B] bg-[#0B0E17] text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    <Eye className="w-2.5 h-2.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                ))}
              </div>
              <label className="block space-y-0.5 font-mono tabular-nums">
                <div className="flex items-center justify-between text-[9px] text-[#94A3B8]">
                  <span>星云带辉度</span>
                  <span className="text-[#06B6D4]">{Math.round(nebulaIntensity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.05}
                  value={nebulaIntensity}
                  onChange={(e) =>
                    onUpdateConfig({ cosmosNebulaIntensity: Number(e.target.value) })
                  }
                  className="w-full accent-[#06B6D4]"
                />
              </label>
            </section>
          </>
        )}

        {/* ==================== TAB 2: FORMATION GENERATORS ==================== */}
        {activeTab === 'formation' && (
          <>
            <section className="border border-[#1E293B] bg-[#0B0E17] p-1.5 space-y-1">
              <div className="text-[9.5px] text-[#94A3B8] font-semibold">宿主引力中心</div>
              <select
                aria-label="编队宿主天体"
                value={formationHostId}
                onChange={(e) => setFormationHostId(e.target.value)}
                className="w-full h-6 px-1.5 border border-[#1E293B] bg-[#07090E] text-[10px] text-slate-100"
              >
                <option value="__selected__">
                  当前选中 ({selectedBody ? selectedBody.name : 'TerraSphere'})
                </option>
                <option value="__terra__">TerraSphere 原始主星</option>
                {snapshot.bodies.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.kind === 'star' ? '恒星' : b.kind === 'planet' ? '行星' : '卫星'})
                  </option>
                ))}
              </select>
            </section>

            {/* Debris Belt Generator */}
            <section className="border border-[#1E293B] bg-[#0B0E17] p-1.5 space-y-1.5">
              <div className="flex items-center justify-between text-[9.5px] text-slate-100 font-semibold">
                <span className="flex items-center gap-1">
                  <Disc3 className="w-3 h-3 text-[#06B6D4]" />
                  小行星 / 碎屑环带
                </span>
                <span className="font-mono tabular-nums text-[9px] text-[#06B6D4]">
                  {beltCount} 颗
                </span>
              </div>
              <div className="grid grid-cols-4 gap-0 text-[9px]">
                {BELT_STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    tabIndex={-1}
                    onClick={() => setBeltStyle(st.id)}
                    className={`h-5 border cursor-pointer whitespace-nowrap ${
                      beltStyle === st.id
                        ? 'border-[#06B6D4] bg-cyan-950/60 text-white font-semibold'
                        : 'border-[#1E293B] bg-[#07090E] text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
              <label className="block space-y-0.5 font-mono tabular-nums">
                <div className="flex justify-between text-[9px] text-[#94A3B8]">
                  <span>环带颗粒密度</span>
                  <span className="text-slate-200">{beltCount}</span>
                </div>
                <input
                  type="range"
                  min={120}
                  max={640}
                  step={40}
                  value={beltCount}
                  onChange={(e) => setBeltCount(Number(e.target.value))}
                  className="w-full accent-[#06B6D4]"
                />
              </label>
              <label className="block space-y-0.5 font-mono tabular-nums">
                <div className="flex justify-between text-[9px] text-[#94A3B8]">
                  <span>轨道倾角</span>
                  <span className="text-slate-200">{beltInclination}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={45}
                  step={1}
                  value={beltInclination}
                  onChange={(e) => setBeltInclination(Number(e.target.value))}
                  className="w-full accent-[#06B6D4]"
                />
              </label>
              <button
                type="button"
                tabIndex={-1}
                data-testid="cosmos-gen-belt-btn"
                onClick={() =>
                  onSpawnFormation?.('belt', resolvedFormationHostId, {
                    count: beltCount,
                    style: beltStyle,
                    inclinationDeg: beltInclination,
                  })
                }
                className="w-full h-6 border border-[#06B6D4]/80 bg-cyan-950/50 hover:bg-cyan-900/60 text-[10px] font-semibold text-cyan-100 cursor-pointer"
              >
                生成环带
              </button>
            </section>

            {/* Concentric Planetary System Generator */}
            <section className="border border-[#1E293B] bg-[#0B0E17] p-1.5 space-y-1.5">
              <div className="flex items-center justify-between text-[9.5px] text-slate-100 font-semibold">
                <span className="flex items-center gap-1">
                  <Orbit className="w-3 h-3 text-[#10B981]" />
                  同心多层行星系
                </span>
                <span className="font-mono tabular-nums text-[9px] text-[#10B981]">
                  {concentricTiers} 层
                </span>
              </div>
              <label className="block space-y-0.5 font-mono tabular-nums">
                <input
                  type="range"
                  min={2}
                  max={7}
                  step={1}
                  value={concentricTiers}
                  onChange={(e) => setConcentricTiers(Number(e.target.value))}
                  className="w-full accent-[#10B981]"
                />
              </label>
              <label className="flex items-center justify-between text-[9px] text-[#94A3B8] cursor-pointer">
                <span>自动为外层巨行星附带卫星</span>
                <input
                  type="checkbox"
                  checked={concentricMoons}
                  onChange={(e) => setConcentricMoons(e.target.checked)}
                  className="accent-[#10B981]"
                />
              </label>
              <button
                type="button"
                tabIndex={-1}
                data-testid="cosmos-gen-concentric-btn"
                onClick={() =>
                  onSpawnFormation?.('concentric', resolvedFormationHostId, {
                    tierCount: concentricTiers,
                    withMoons: concentricMoons,
                  })
                }
                className="w-full h-6 border border-[#10B981]/80 bg-emerald-950/50 hover:bg-emerald-900/60 text-[10px] font-semibold text-emerald-100 cursor-pointer"
              >
                生成同心星系
              </button>
            </section>

            {/* Spiral Protoplanetary Disk Generator */}
            <section className="border border-[#1E293B] bg-[#0B0E17] p-1.5 space-y-1.5">
              <div className="flex items-center justify-between text-[9.5px] text-slate-100 font-semibold">
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-[#F59E0B]" />
                  螺旋原行星编队
                </span>
                <span className="font-mono tabular-nums text-[9px] text-[#F59E0B]">
                  {spiralArms} 臂 · {spiralCount} 体
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 font-mono tabular-nums">
                <label className="space-y-0.5">
                  <span className="text-[8.5px] text-[#94A3B8]">旋臂数 {spiralArms}</span>
                  <input
                    type="range"
                    min={2}
                    max={4}
                    step={1}
                    value={spiralArms}
                    onChange={(e) => setSpiralArms(Number(e.target.value))}
                    className="w-full accent-[#F59E0B]"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[8.5px] text-[#94A3B8]">数量 {spiralCount}</span>
                  <input
                    type="range"
                    min={6}
                    max={24}
                    step={2}
                    value={spiralCount}
                    onChange={(e) => setSpiralCount(Number(e.target.value))}
                    className="w-full accent-[#F59E0B]"
                  />
                </label>
              </div>
              <button
                type="button"
                tabIndex={-1}
                data-testid="cosmos-gen-spiral-btn"
                onClick={() =>
                  onSpawnFormation?.('spiral', resolvedFormationHostId, {
                    armCount: spiralArms,
                    count: spiralCount,
                  })
                }
                className="w-full h-6 border border-[#F59E0B]/80 bg-amber-950/50 hover:bg-amber-900/60 text-[10px] font-semibold text-amber-100 cursor-pointer"
              >
                生成螺旋星团
              </button>
            </section>

            {/* L4/L5 Trojan Pair Generator */}
            <section className="border border-[#1E293B] bg-[#0B0E17] p-1.5 space-y-1">
              <div className="flex items-center justify-between text-[9.5px] text-slate-100 font-semibold">
                <span className="flex items-center gap-1">
                  <Target className="w-3 h-3 text-sky-400" />
                  L4 / L5 特洛伊共轨对
                </span>
              </div>
              <button
                type="button"
                tabIndex={-1}
                data-testid="cosmos-gen-trojans-btn"
                disabled={!resolvedFormationHostId}
                onClick={() =>
                  resolvedFormationHostId &&
                  onSpawnFormation?.('trojans', resolvedFormationHostId)
                }
                className="w-full h-6 border border-sky-500/70 bg-sky-950/50 hover:bg-sky-900/60 disabled:opacity-40 text-[10px] font-semibold text-sky-100 cursor-pointer"
              >
                {resolvedFormationHostId
                  ? '在选中轨道生成 ±60° 特洛伊群'
                  : '请先选中一颗绕行天体'}
              </button>
            </section>

            {/* Active Debris Belts Manager */}
            <section className="space-y-1 pt-1.5 border-t border-[#1E293B]">
              <div className="flex items-center justify-between text-[9.5px] font-mono tabular-nums text-[#94A3B8]">
                <span>已生成环带 ({debrisBelts.length})</span>
              </div>
              {debrisBelts.length === 0 ? (
                <div className="border border-[#1E293B] bg-[#0B0E17] p-2 text-center text-[9px] text-[#94A3B8]">
                  暂无碎屑环带
                </div>
              ) : (
                <div className="space-y-1">
                  {debrisBelts.map((belt) => {
                    const hostName = belt.hostBodyId
                      ? snapshot.bodies.find((b) => b.id === belt.hostBodyId)?.name ?? '已移除'
                      : 'TerraSphere';
                    return (
                      <div
                        key={belt.id}
                        className="flex items-center justify-between gap-1 px-1.5 py-1 border border-[#1E293B] bg-[#0B0E17] text-[9.5px]"
                      >
                        <div className="min-w-0">
                          <div className="text-slate-100 font-medium truncate">
                            {BELT_STYLES.find((s) => s.id === belt.style)?.label ?? belt.style} ·{' '}
                            <span className="font-mono tabular-nums text-[#06B6D4]">
                              {belt.count}
                            </span>
                          </div>
                          <div className="text-[8.5px] text-[#94A3B8] truncate font-mono tabular-nums">
                            宿主: {hostName} · R {belt.innerRadius.toFixed(0)}-{belt.outerRadius.toFixed(0)}m
                          </div>
                        </div>
                        <button
                          type="button"
                          tabIndex={-1}
                          title="移除此环带"
                          onClick={() => onRemoveDebrisBelt?.(belt.id)}
                          className="p-1 border border-[#1E293B] hover:border-[#F43F5E] text-[#94A3B8] hover:text-[#F43F5E] cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {/* ==================== TAB 3: PRECISION TOOLS (ALL PRESERVED) ==================== */}
        {activeTab === 'tools' && (
          <>
            {/* MODULE A: 3D Interaction Matrix & Tidal Gradient Probe */}
            <section className="space-y-0.5">
              <div className="flex items-center justify-between text-[9.5px] uppercase tracking-wider text-[#94A3B8] font-mono tabular-nums px-0.5">
                <span className="flex items-center gap-1">
                  <Wand2 className="w-3 h-3 text-[#06B6D4]" />
                  多标签交互与天体工具 ({filteredTools.length}/{tools.length})
                </span>
                <span className="text-[#06B6D4] truncate max-w-[78px]">{activeTool.name}</span>
              </div>

              {pointerPrefs && onSelectPointerPreset && (
                <div
                  data-testid="cosmos-pointer-switcher"
                  className="grid grid-cols-3 gap-0"
                >
                  {COSMOS_QUICK_POINTER_IDS.map((pid) => {
                    const preset = POINTER_PRESET_MAP[pid];
                    const active = pointerPrefs.presetId === pid;
                    const tagColor =
                      POINTER_CATEGORY_TAG_MAP[preset.tags[0]]?.colorHex ?? preset.primaryColor;
                    const markerProps = buildExplicitButtonMarkerProps(
                      getPointerButtonMarkerColors(preset),
                    );
                    return (
                      <button
                        key={pid}
                        type="button"
                        tabIndex={-1}
                        data-testid={`cosmos-pointer-${pid}`}
                        aria-pressed={active}
                        data-active={active}
                        title={`${preset.label} · ${preset.desc}`}
                        onClick={() => onSelectPointerPreset(preset)}
                        {...markerProps}
                        style={{
                          ...markerProps.style,
                          backgroundColor: active ? `${preset.primaryColor}26` : undefined,
                        }}
                        className={`${
                          pid === 'browser_native' ? 'col-span-3 h-5.5' : 'h-6'
                        } flex items-center justify-center gap-1 cursor-pointer transition-colors min-w-0 ${
                          active
                            ? 'text-white font-semibold'
                            : 'bg-[#0B0E17] text-slate-300 hover:text-white'
                        }`}
                      >
                        <span
                          className="shrink-0"
                          style={{ color: active ? preset.primaryColor : tagColor }}
                        >
                          <PointerPresetIcon presetId={pid} className="w-3 h-3" />
                        </span>
                        <span className="text-[8.5px] truncate">
                          {pid === 'browser_native' ? preset.label : preset.shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Overlapping combinable category tags */}
              <div data-testid="cosmos-left-tag-filters" className="space-y-0">
                <div className="grid grid-cols-2 gap-0 text-[9px] font-mono tabular-nums">
                  <button
                    type="button"
                    tabIndex={-1}
                    data-active={selectedTags.length === 0}
                    {...buildExplicitButtonMarkerProps(['#0EA5E9', '#A855F7'])}
                    onClick={() => setSelectedTags([])}
                    className={`h-5 cursor-pointer whitespace-nowrap ${
                      selectedTags.length === 0
                        ? 'bg-cyan-950/60 text-cyan-100 font-semibold'
                        : 'bg-[#0B0E17] text-slate-400 hover:text-white'
                    }`}
                  >
                    全部 ({tools.length})
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-active={matchMode === 'any'}
                    {...buildExplicitButtonMarkerProps([
                      matchMode === 'all' ? '#38BDF8' : '#F59E0B',
                      '#A855F7',
                    ])}
                    onClick={() => setMatchMode((m) => (m === 'all' ? 'any' : 'all'))}
                    className={`h-5 cursor-pointer whitespace-nowrap ${
                      matchMode === 'all'
                        ? 'bg-sky-950/45 text-sky-200'
                        : 'bg-amber-950/45 text-amber-200'
                    }`}
                  >
                    {matchMode === 'all' ? '交集·且' : '并集·或'}
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-0">
                  {TOOL_CATEGORY_TAGS.map((tag) => {
                    const active = selectedTags.includes(tag.id);
                    const count = tagCounts.get(tag.id) ?? 0;
                    const markerProps = buildExplicitButtonMarkerProps([tag.colorHex]);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        tabIndex={-1}
                        data-testid={`cosmos-left-tag-${tag.id}`}
                        aria-pressed={active}
                        data-active={active}
                        title={`${tag.label} (${count}) · ${tag.desc}`}
                        onClick={() => toggleTag(tag.id)}
                        {...markerProps}
                        style={{
                          ...markerProps.style,
                          backgroundColor: active ? `${tag.colorHex}26` : undefined,
                        }}
                        className={`h-5 flex items-center justify-between gap-0.5 cursor-pointer transition-colors min-w-0 ${
                          active
                            ? 'text-white font-semibold'
                            : 'bg-[#0B0E17] text-slate-300 hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-0.5 min-w-0 pl-0.5">
                          <span className="text-[9px] truncate">{tag.shortLabel}</span>
                        </span>
                        <span className="font-mono tabular-nums text-[8px] text-slate-400 shrink-0 pr-0.5">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredTools.length === 0 ? (
                <div className="p-0 border border-[#1E293B] bg-[#0B0E17] text-[9px] text-slate-400 text-center space-y-0">
                  <div className="py-1">当前标签交集无匹配工具</div>
                  <div className="flex items-center justify-center gap-0">
                    {matchMode === 'all' && selectedTags.length > 1 && (
                      <button
                        type="button"
                        tabIndex={-1}
                        {...buildExplicitButtonMarkerProps(['#F59E0B', '#0EA5E9'])}
                        onClick={() => setMatchMode('any')}
                        className="h-5 flex-1 bg-amber-950/40 text-amber-200 cursor-pointer"
                      >
                        切为并集(或)
                      </button>
                    )}
                    <button
                      type="button"
                      tabIndex={-1}
                      {...buildExplicitButtonMarkerProps(['#38BDF8', '#22C55E'])}
                      onClick={() => setSelectedTags([])}
                      className="h-5 flex-1 bg-cyan-950/40 text-cyan-200 cursor-pointer"
                    >
                      显示全部
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-0 max-h-[168px] overflow-y-auto">
                  {filteredTools.map((tool) => {
                    const selected = activeTool.id === tool.id;
                    const tags = getToolCategoryTags(tool);
                    const markerProps = buildExplicitButtonMarkerProps(
                      getToolButtonMarkerColors(tool),
                    );
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        tabIndex={-1}
                        data-testid={`cosmos-tool-${tool.id}`}
                        title={`${tool.name} · ${tags
                          .map((tid) => TOOL_CATEGORY_TAG_MAP[tid].label)
                          .join(' / ')} · ${tool.desc}`}
                        aria-pressed={selected}
                        data-active={selected}
                        onClick={() => onSelectToolById(tool.id)}
                        {...markerProps}
                        style={{
                          ...markerProps.style,
                          backgroundColor: selected ? `${tool.attributes.colorHex}26` : undefined,
                        }}
                        className={`relative h-6 text-left flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap min-w-0 ${
                          selected
                            ? 'text-white font-semibold'
                            : 'bg-[#0B0E17] text-slate-300 hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-1 min-w-0 px-0.5">
                          <span
                            className="w-3 h-3 flex items-center justify-center shrink-0"
                            style={{ color: tool.attributes.colorHex }}
                          >
                            <ToolIcon iconName={tool.iconName} className="w-3 h-3" />
                          </span>
                          <span className="truncate text-[9.5px]">{tool.name}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Launch Preset inline config for Star / Planet */}
              {activeTool.id === 'launchStar' && (
                <label className="block space-y-0.5">
                  <span className="text-[9.5px] text-[#F59E0B] block">恒星光谱型</span>
                  <select
                    value={config.gravityLaunchSpectral ?? 'G'}
                    onChange={(e) =>
                      onUpdateConfig({ gravityLaunchSpectral: e.target.value as SpectralClass })
                    }
                    className="w-full h-6 px-1.5 border border-[#1E293B] bg-[#0B0E17] text-[10px] text-slate-100"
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
                    className="w-full h-6 px-1.5 border border-[#1E293B] bg-[#0B0E17] text-[10px] text-slate-100"
                  >
                    {(Object.keys(PLANET_ARCHETYPE_PRESETS) as PlanetArchetype[]).map((pt) => (
                      <option key={pt} value={pt}>
                        {PLANET_ARCHETYPE_PRESETS[pt].label}
                      </option>
                    ))}
                  </select>
                  <label className="flex items-center justify-between px-1.5 py-1 border border-[#1E293B] bg-[#0B0E17] text-[9.5px] text-slate-300 cursor-pointer">
                    <span>附带行星环系统</span>
                    <input
                      type="checkbox"
                      checked={Boolean(config.gravityLaunchHasRing)}
                      onChange={(e) => onUpdateConfig({ gravityLaunchHasRing: e.target.checked })}
                      className="accent-[#06B6D4]"
                    />
                  </label>
                </div>
              )}

              <label className="block space-y-0.5 font-mono tabular-nums">
                <div className="flex items-center justify-between text-[9.5px] text-[#94A3B8]">
                  <span>入轨切向速率</span>
                  <span className="text-[#06B6D4]">{speedMult.toFixed(2)}×v_c</span>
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

              {/* Tidal Gradient Probe Readout */}
              <div
                data-testid="cosmos-tidal-probe"
                className="border border-[#1E293B] bg-[#0B0E17] p-1.5 space-y-1 font-mono tabular-nums"
              >
                <div className="flex items-center justify-between text-[9px] text-[#94A3B8] border-b border-[#1E293B] pb-0.5">
                  <span className="flex items-center gap-1">
                    <Activity className="w-2.5 h-2.5 text-[#06B6D4]" />
                    引力摄动与潮汐张量探针
                  </span>
                  <span className="text-slate-200 truncate max-w-[90px]">
                    {selectedBody ? selectedBody.name : 'TerraSphere'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1 text-[9.5px]">
                  <div className="bg-[#07090E] border border-[#1E293B] px-1.5 py-0.5">
                    <span className="text-[#94A3B8] block text-[8.5px]">地心距 / 速率</span>
                    <span className="text-cyan-300">
                      {selDist.toFixed(1)}m · {selSpeed.toFixed(2)}m/s
                    </span>
                  </div>
                  <div className="bg-[#07090E] border border-[#1E293B] px-1.5 py-0.5">
                    <span className="text-[#94A3B8] block text-[8.5px]">潮汐梯度张量 T_ij</span>
                    <span className="text-[#F59E0B]">
                      {selectedBody ? selectedBody.tidalStretchAccel.toFixed(3) : '0.000'} s⁻²
                    </span>
                  </div>
                  <div className="bg-[#07090E] border border-[#1E293B] px-1.5 py-0.5">
                    <span className="text-[#94A3B8] block text-[8.5px]">洛希比 r/d_R</span>
                    <span
                      className={
                        selectedBody && selectedBody.rocheRigidRatio <= 1.05
                          ? 'text-[#F43F5E] font-semibold'
                          : 'text-emerald-300'
                      }
                    >
                      {selectedBody ? selectedBody.rocheFluidRatio.toFixed(2) : '1.00'}×
                    </span>
                  </div>
                  <div className="bg-[#07090E] border border-[#1E293B] px-1.5 py-0.5">
                    <span className="text-[#94A3B8] block text-[8.5px]">离心率 e / 半长轴</span>
                    <span className="text-slate-200">
                      {selectedBody ? `${selectedBody.eccentricity.toFixed(3)}` : '0.000'}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* MODULE B: 3-Axis RTN Impulse Thrusters & Circularizer */}
            <section
              data-testid="cosmos-rtn-thrusters"
              className="space-y-1.5 pt-2 border-t border-[#1E293B]"
            >
              <div className="flex items-center justify-between text-[9.5px] uppercase tracking-wider text-[#94A3B8] font-mono tabular-nums">
                <span className="flex items-center gap-1">
                  <Zap className="w-3 h-3 text-[#F59E0B]" />
                  RTN 三轴脉冲推力器
                </span>
                <span className="text-[#F59E0B] truncate max-w-[96px]">
                  {selectedBody ? selectedBody.name : '未选天体'}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-0 font-mono tabular-nums">
                {[0.2, 0.5, 1.5, 3.0].map((dv) => (
                  <button
                    key={dv}
                    type="button"
                    tabIndex={-1}
                    onClick={() => setRtnDeltaV(dv)}
                    data-active={Math.abs(rtnDeltaV - dv) < 1e-3 || undefined}
                    {...buildExplicitButtonMarkerProps(typesToMarkerColors(['cosmos_scale', 'play']))}
                    className={`h-5 border text-[9.5px] cursor-pointer whitespace-nowrap ${
                      Math.abs(rtnDeltaV - dv) < 1e-3
                        ? 'border-[#F59E0B] bg-amber-950/60 text-amber-200 font-semibold'
                        : 'border-[#1E293B] bg-[#0B0E17] text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    ±{dv}m/s
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-0 font-mono tabular-nums">
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="rtn-prograde-btn"
                  disabled={!selectedBody || !onApplyRTNImpulse}
                  onClick={() => selectedBody && onApplyRTNImpulse?.(selectedBody.id, rtnDeltaV, 0, 0)}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['cosmos_scale', 'play']))}
                  className="h-6 px-1.5 border border-[#1E293B] bg-[#0B0E17] hover:border-[#06B6D4] disabled:opacity-40 text-[#06B6D4] text-[9.5px] cursor-pointer whitespace-nowrap"
                >
                  顺行 +Δv_T
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="rtn-retrograde-btn"
                  disabled={!selectedBody || !onApplyRTNImpulse}
                  onClick={() => selectedBody && onApplyRTNImpulse?.(selectedBody.id, -rtnDeltaV, 0, 0)}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['cosmos_scale', 'sim']))}
                  className="h-6 px-1.5 border border-[#1E293B] bg-[#0B0E17] hover:border-[#F59E0B] disabled:opacity-40 text-[#F59E0B] text-[9.5px] cursor-pointer whitespace-nowrap"
                >
                  逆行 -Δv_T
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="rtn-normal-btn"
                  disabled={!selectedBody || !onApplyRTNImpulse}
                  onClick={() => selectedBody && onApplyRTNImpulse?.(selectedBody.id, 0, rtnDeltaV, 0)}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['cosmos_scale', 'create']))}
                  className="h-6 px-1.5 border border-[#1E293B] bg-[#0B0E17] hover:border-emerald-400 disabled:opacity-40 text-emerald-300 text-[9.5px] cursor-pointer whitespace-nowrap"
                >
                  法向 +Δv_N
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="rtn-antinormal-btn"
                  disabled={!selectedBody || !onApplyRTNImpulse}
                  onClick={() => selectedBody && onApplyRTNImpulse?.(selectedBody.id, 0, -rtnDeltaV, 0)}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['cosmos_scale', 'create']))}
                  className="h-6 px-1.5 border border-[#1E293B] bg-[#0B0E17] hover:border-emerald-400 disabled:opacity-40 text-emerald-200/80 text-[9.5px] cursor-pointer whitespace-nowrap"
                >
                  反法 -Δv_N
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="rtn-radial-out-btn"
                  disabled={!selectedBody || !onApplyRTNImpulse}
                  onClick={() => selectedBody && onApplyRTNImpulse?.(selectedBody.id, 0, 0, rtnDeltaV)}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['cosmos_scale', 'planet_scale']))}
                  className="h-6 px-1.5 border border-[#1E293B] bg-[#0B0E17] hover:border-sky-400 disabled:opacity-40 text-sky-300 text-[9.5px] cursor-pointer whitespace-nowrap"
                >
                  径外 +Δv_R
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="rtn-radial-in-btn"
                  disabled={!selectedBody || !onApplyRTNImpulse}
                  onClick={() => selectedBody && onApplyRTNImpulse?.(selectedBody.id, 0, 0, -rtnDeltaV)}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['cosmos_scale', 'planet_scale']))}
                  className="h-6 px-1.5 border border-[#1E293B] bg-[#0B0E17] hover:border-sky-400 disabled:opacity-40 text-sky-200/80 text-[9.5px] cursor-pointer whitespace-nowrap"
                >
                  径内 -Δv_R
                </button>
              </div>

              <div className="grid grid-cols-3 gap-0">
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="rtn-circularize-btn"
                  disabled={!selectedBody || !onCircularizeBody}
                  onClick={() => selectedBody && onCircularizeBody?.(selectedBody.id)}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['cosmos_scale', 'probe']))}
                  className="h-6 px-1 border border-[#06B6D4]/70 bg-cyan-950/50 hover:bg-cyan-900/60 disabled:opacity-40 text-[9.5px] text-cyan-100 cursor-pointer whitespace-nowrap"
                >
                  圆轨化
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  disabled={!selectedBody || !onUpdateBodyState}
                  onClick={() =>
                    selectedBody && onUpdateBodyState?.(selectedBody.id, { reverseOrbit: true })
                  }
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['cosmos_scale', 'history']))}
                  className="h-6 px-1 border border-[#1E293B] bg-[#0B0E17] hover:border-[#F59E0B] disabled:opacity-40 text-[9.5px] text-[#F59E0B] cursor-pointer whitespace-nowrap"
                >
                  逆转 -v
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  disabled={!selectedBody || !onUpdateBodyState}
                  onClick={() =>
                    selectedBody && onUpdateBodyState?.(selectedBody.id, { zeroVelocity: true })
                  }
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['cosmos_scale', 'danger']))}
                  className="h-6 px-1 border border-[#1E293B] bg-[#0B0E17] hover:border-[#F43F5E] disabled:opacity-40 text-[9.5px] text-slate-300 cursor-pointer whitespace-nowrap"
                >
                  悬停 v=0
                </button>
              </div>
            </section>

            {/* MODULE C: Symplectic Stepper, Substeps & Viewport Overlays */}
            <section className="space-y-1.5 pt-2 border-t border-[#1E293B]">
              <div className="flex items-center justify-between text-[9.5px] font-mono tabular-nums text-[#94A3B8]">
                <span>辛积分步进器与时间倍率</span>
                <span className="text-[#F59E0B]">
                  {config.simPaused ? '已暂停' : `${timeScale.toFixed(2)}×`}
                </span>
              </div>

              <div className="grid grid-cols-6 gap-0 font-mono tabular-nums">
                <button
                  type="button"
                  tabIndex={-1}
                  title="暂停 / 继续物理积分"
                  onClick={() => onUpdateConfig({ simPaused: !config.simPaused })}
                  className={`h-6 border flex items-center justify-center cursor-pointer ${
                    config.simPaused
                      ? 'border-[#F59E0B] bg-amber-950/60 text-[#F59E0B]'
                      : 'border-[#1E293B] bg-[#0B0E17] text-[#10B981] hover:border-[#10B981]'
                  }`}
                >
                  {config.simPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                </button>
                {onStepOnce && (
                  <button
                    type="button"
                    tabIndex={-1}
                    title="单微步辛积分推进"
                    onClick={onStepOnce}
                    className="h-6 border border-[#1E293B] bg-[#0B0E17] hover:border-[#06B6D4] text-cyan-300 flex items-center justify-center cursor-pointer"
                  >
                    <StepForward className="w-3 h-3" />
                  </button>
                )}
                {[0.2, 1.0, 3.5, 8.0].map((ts) => (
                  <button
                    key={ts}
                    type="button"
                    tabIndex={-1}
                    onClick={() => onUpdateConfig({ gravityTimeScale: ts, simPaused: false })}
                    className={`h-6 border text-[9px] cursor-pointer whitespace-nowrap ${
                      !config.simPaused && Math.abs(timeScale - ts) < 0.08
                        ? 'border-[#F59E0B] bg-amber-950/55 text-amber-100 font-semibold'
                        : 'border-[#1E293B] bg-[#0B0E17] text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    {ts}×
                  </button>
                ))}
              </div>

              <label className="block space-y-0.5 font-mono tabular-nums">
                <div className="flex items-center justify-between text-[9.5px] text-[#94A3B8]">
                  <span>Velocity-Verlet 子步数</span>
                  <span className="text-[#06B6D4]">{substeps} 步/帧</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={16}
                  step={1}
                  data-testid="cosmos-substeps-slider"
                  value={substeps}
                  onChange={(e) => onUpdateConfig({ gravitySubsteps: Number(e.target.value) })}
                  className="w-full accent-[#06B6D4]"
                />
              </label>

              <div className="grid grid-cols-2 gap-0">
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
                    label: '拱点标 Pe·Ap',
                    active: showApsides,
                    onClick: () => onUpdateConfig({ showOrbitApsides: !showApsides }),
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
                    className={`h-6 px-1.5 border text-[9.5px] flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                      ov.active
                        ? 'border-[#06B6D4] bg-cyan-950/55 text-cyan-100'
                        : 'border-[#1E293B] bg-[#0B0E17] text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    <Eye className="w-2.5 h-2.5 shrink-0" />
                    <span className="truncate">{ov.label}</span>
                  </button>
                ))}
              </div>
            </section>

            {/* MODULE D: Voxel Strata Sculptor & Giant Impact Shatter Console */}
            <section className="space-y-1.5 pt-2 border-t border-[#1E293B]">
              <div className="flex items-center justify-between text-[9.5px] uppercase tracking-wider text-[#94A3B8] font-mono tabular-nums">
                <span className="flex items-center gap-1">
                  <Box className="w-3 h-3 text-[#10B981]" />
                  体素分层与巨撞碎裂台
                </span>
                <span className="text-[#06B6D4]">{voxelRes}³</span>
              </div>

              <div className="grid grid-cols-3 gap-0">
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
                    className={`h-6 px-1 border text-[9.5px] cursor-pointer whitespace-nowrap ${
                      voxelMode === m.id
                        ? 'border-[#06B6D4] bg-cyan-950/60 text-cyan-200 font-semibold'
                        : 'border-[#1E293B] bg-[#0B0E17] text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <input
                aria-label="天体体素分辨率"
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

              {selectedBody && onUpdateBodyState && (
                <div className="space-y-1.5 border border-[#1E293B] bg-[#0B0E17] p-1.5">
                  <div className="flex items-center justify-between text-[9px] font-mono tabular-nums text-[#94A3B8]">
                    <span>目标体素材质分层</span>
                    <span className="text-slate-200 truncate max-w-[90px]">{selectedBody.name}</span>
                  </div>
                  <div className="grid grid-cols-5 gap-0">
                    {COMPOSITIONS.map((comp) => (
                      <button
                        key={comp.id}
                        type="button"
                        tabIndex={-1}
                        onClick={() =>
                          onUpdateBodyState(selectedBody.id, { composition: comp.id })
                        }
                        className={`h-5 border text-[9px] cursor-pointer whitespace-nowrap ${
                          selectedBody.composition === comp.id
                            ? 'border-[#06B6D4] bg-cyan-950/70 text-cyan-100 font-semibold'
                            : 'border-[#1E293B] bg-[#07090E] text-[#94A3B8] hover:text-white'
                        }`}
                      >
                        {comp.label}
                      </button>
                    ))}
                  </div>
                  <label className="block space-y-0.5 font-mono tabular-nums">
                    <div className="flex items-center justify-between text-[9px] text-[#94A3B8]">
                      <span>表面热力学温度</span>
                      <span className="text-[#F59E0B]">{selectedBody.temperatureK.toFixed(0)} K</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={12000}
                      step={50}
                      value={Math.min(12000, selectedBody.temperatureK)}
                      onChange={(e) =>
                        onUpdateBodyState(selectedBody.id, { temperatureK: Number(e.target.value) })
                      }
                      className="w-full accent-[#F59E0B]"
                    />
                  </label>
                </div>
              )}

              <div className="flex items-center gap-1 font-mono tabular-nums">
                <select
                  aria-label="碎裂产出碎片数"
                  value={shatterYield}
                  onChange={(e) => setShatterYield(Number(e.target.value))}
                  className="h-6 px-1 border border-[#1E293B] bg-[#0B0E17] text-[9.5px] text-slate-200"
                >
                  <option value={16}>16 碎屑</option>
                  <option value={26}>26 碎屑</option>
                  <option value={40}>40 碎屑</option>
                </select>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="cosmos-shatter-impact-btn"
                  disabled={!selectedBody || !onTriggerBodyShatter}
                  onClick={() =>
                    selectedBody && onTriggerBodyShatter?.(selectedBody.id, 1.7, shatterYield)
                  }
                  {...buildExplicitButtonMarkerProps(
                    typesToMarkerColors(['destroy', 'cosmos_scale', 'danger']),
                  )}
                  className="flex-1 h-6 px-1.5 border border-[#F43F5E]/80 bg-rose-950/60 hover:bg-rose-900/70 disabled:opacity-40 text-[9.5px] font-semibold text-rose-100 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Flame className="w-3 h-3 text-[#F43F5E]" />
                  <span>触发高能巨撞碎裂</span>
                </button>
              </div>
            </section>
          </>
        )}
      </div>

      {/* Pinned Utility Footer */}
      <div className="grid grid-cols-2 gap-0 border-t border-[#1E293B] bg-[#0B0E17] shrink-0">
        {onRebuildMassGrid && (
          <button
            type="button"
            tabIndex={-1}
            onClick={onRebuildMassGrid}
            {...buildExplicitButtonMarkerProps(typesToMarkerColors(['cosmos_scale', 'probe']))}
            className="h-6 px-1.5 border-r border-[#1E293B] hover:bg-cyan-950/40 text-[9.5px] text-[#06B6D4] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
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
            {...buildExplicitButtonMarkerProps(typesToMarkerColors(['danger', 'cosmos_scale']))}
            className="h-6 px-1.5 hover:bg-rose-950/40 text-[9.5px] text-[#F43F5E] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-2.5 h-2.5" />
            <span>清空宇宙</span>
          </button>
        )}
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
  // Upgraded hierarchy controls
  onSetPrimaryOriginLocked?: (locked: boolean, resetToOrigin?: boolean) => void;
  onSetBodyParent?: (id: string, parentId: string | null) => void;
  onDuplicateBody?: (id: string) => void;
  onToggleBodyFrozen?: (id: string) => void;
  onToggleBodyOrbit?: (id: string) => void;
  onRemoveBody?: (id: string) => void;
  onRemoveDebrisBelt?: (id: string) => void;
}

type SnapshotBody = Omit<LagrangianBody, 'trail'>;

interface HierarchyRow {
  body: SnapshotBody;
  depth: number;
}

function buildHierarchyRows(bodies: ReadonlyArray<SnapshotBody>): HierarchyRow[] {
  const byId = new Map<string, SnapshotBody>();
  const childrenMap = new Map<string, SnapshotBody[]>();
  const roots: SnapshotBody[] = [];

  for (const b of bodies) byId.set(b.id, b);
  for (const b of bodies) {
    if (b.orbitalParentId && byId.has(b.orbitalParentId) && b.orbitalParentId !== b.id) {
      const list = childrenMap.get(b.orbitalParentId);
      if (list) list.push(b);
      else childrenMap.set(b.orbitalParentId, [b]);
    } else {
      roots.push(b);
    }
  }

  const out: HierarchyRow[] = [];
  const visited = new Set<string>();
  const walk = (node: SnapshotBody, depth: number) => {
    if (visited.has(node.id) || depth > 5) return;
    visited.add(node.id);
    out.push({ body: node, depth });
    const kids = childrenMap.get(node.id);
    if (kids) {
      for (const k of kids) walk(k, depth + 1);
    }
  };

  for (const r of roots) walk(r, 0);
  // Fallback for any disconnected cycle
  for (const b of bodies) {
    if (!visited.has(b.id)) walk(b, 0);
  }
  return out;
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
  onSetPrimaryOriginLocked,
  onSetBodyParent,
  onDuplicateBody,
  onToggleBodyFrozen,
  onToggleBodyOrbit,
  onRemoveBody,
  onRemoveDebrisBelt,
}) => {
  const lockedId = snapshot.frame.bodyId;
  const isCorot = snapshot.frame.corotating;
  const hasLagrange = snapshot.synodic.lagrangePoints.length > 0;
  const primaryLocked = snapshot.primaryOriginLocked ?? true;
  const belts: ReadonlyArray<DebrisBelt> = snapshot.debrisBelts ?? [];

  const rows = useMemo(() => buildHierarchyRows(snapshot.bodies), [snapshot.bodies]);

  const beltsByHost = useMemo(() => {
    const map = new Map<string, DebrisBelt[]>();
    for (const belt of belts) {
      const key = belt.hostBodyId ?? '__terra__';
      const arr = map.get(key);
      if (arr) arr.push(belt);
      else map.set(key, [belt]);
    }
    return map;
  }, [belts]);

  const terraBelts = beltsByHost.get('__terra__') ?? [];

  const renderBeltRow = (belt: DebrisBelt, depth: number) => {
    const styleMeta = BELT_STYLES.find((s) => s.id === belt.style);
    return (
      <div
        key={belt.id}
        style={{ paddingLeft: `${8 + depth * 12}px` }}
        className="flex items-center justify-between gap-1 pr-1.5 py-0.5 text-[9.5px] text-[#94A3B8] hover:bg-slate-800/40"
      >
        <div className="flex items-center gap-1 min-w-0 truncate">
          <Disc3
            className="w-2.5 h-2.5 shrink-0"
            style={{ color: styleMeta?.colorHex ?? '#94A3B8' }}
          />
          <span className="truncate">{styleMeta?.label ?? '碎屑环'}</span>
          <span className="font-mono tabular-nums text-[8.5px] text-slate-500">
            ×{belt.count}
          </span>
        </div>
        {onRemoveDebrisBelt && (
          <button
            type="button"
            tabIndex={-1}
            title="删除环带"
            onClick={() => onRemoveDebrisBelt(belt.id)}
            className="p-0.5 text-slate-500 hover:text-[#F43F5E] cursor-pointer shrink-0"
          >
            <Trash2 className="w-2.5 h-2.5" />
          </button>
        )}
      </div>
    );
  };

  return (
    <div
      data-testid="studio-cosmos-outliner-pane"
      className="h-[268px] shrink-0 border-b border-[#1E293B] flex flex-col min-h-0 bg-[#07090E]"
    >
      {/* Header */}
      <div className="px-2.5 py-1.5 border-b border-[#1E293B] bg-[#0B0E17] flex items-center justify-between gap-1.5 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Compass className="w-3.5 h-3.5 text-[#06B6D4] shrink-0" />
          <span className="text-[11px] font-semibold text-slate-100 truncate">
            星系层级与参考系大纲
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {lockedId !== null && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="cosmos-outliner-corot-toggle"
              title={
                isCorot
                  ? '当前：随星体公转的共转同步系（点击切平动惯性系）'
                  : '当前：以锁定目标为原点的平动系（点击切共转同步系）'
              }
              onClick={() => onLockFrame(lockedId, !isCorot)}
              className={`px-1.5 py-0.5 border text-[9px] font-mono tabular-nums cursor-pointer whitespace-nowrap ${
                isCorot
                  ? 'border-[#F59E0B] bg-amber-950/60 text-amber-200 font-semibold'
                  : 'border-[#06B6D4] bg-cyan-950/60 text-cyan-200'
              }`}
            >
              {isCorot ? '共转' : '平动'}
            </button>
          )}
          <span className="font-mono tabular-nums text-[9.5px] text-[#94A3B8]">
            {snapshot.bodies.length}体·{belts.length}环
          </span>
          <button
            type="button"
            tabIndex={-1}
            title="收起参考系大纲"
            onClick={onCollapseOutliner}
            className="w-5 h-5 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <ChevronUp className="w-3 h-3" />
          </button>
          {isMobileUi && onCloseMobileDrawer && (
            <button
              type="button"
              tabIndex={-1}
              title="关闭抽屉"
              onClick={onCloseMobileDrawer}
              className="w-5 h-5 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Quick Synodic Virtual Frame Locks: TerraSphere / Barycenter / L1-L5 */}
      <div className="p-0 border-b border-[#1E293B] bg-[#090D15] space-y-0 shrink-0">
        <div className="grid grid-cols-2 gap-0 text-[9.5px] font-mono tabular-nums">
          <button
            type="button"
            tabIndex={-1}
            data-testid="cosmos-lock-frame-terrasphere"
            onClick={() => onLockFrame(null, false)}
            data-active={lockedId === null || undefined}
            {...buildExplicitButtonMarkerProps(typesToMarkerColors(['planet_scale', 'camera']))}
            className={`h-6 px-1.5 border flex items-center justify-between gap-1 cursor-pointer whitespace-nowrap ${
              lockedId === null
                ? 'border-[#06B6D4] bg-cyan-950/55 text-cyan-100 font-semibold'
                : 'border-[#1E293B] bg-[#0B0E17] text-slate-300 hover:border-[#06B6D4]'
            }`}
          >
            <span className="flex items-center gap-1 truncate">
              <Globe2 className="w-3 h-3 text-[#06B6D4] shrink-0" />
              TerraSphere 原点
            </span>
            {lockedId === null && <Lock className="w-2.5 h-2.5 text-[#06B6D4] shrink-0" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="cosmos-lock-frame-barycenter"
            onClick={() => onLockFrame('barycenter', isCorot)}
            data-active={lockedId === 'barycenter' || undefined}
            {...buildExplicitButtonMarkerProps(typesToMarkerColors(['cosmos_scale', 'camera']))}
            className={`h-6 px-1.5 border flex items-center justify-between gap-1 cursor-pointer whitespace-nowrap ${
              lockedId === 'barycenter'
                ? 'border-[#F59E0B] bg-amber-950/55 text-amber-100 font-semibold'
                : 'border-[#1E293B] bg-[#0B0E17] text-slate-300 hover:border-[#F59E0B]'
            }`}
          >
            <span className="flex items-center gap-1 truncate">
              <Target className="w-3 h-3 text-[#F59E0B] shrink-0" />
              双星公共质心
            </span>
            {lockedId === 'barycenter' && <Lock className="w-2.5 h-2.5 text-[#F59E0B] shrink-0" />}
          </button>
        </div>

        <div className="grid grid-cols-5 gap-0 font-mono tabular-nums">
          {(['L1', 'L2', 'L3', 'L4', 'L5'] as const).map((lpId) => {
            const frameKey = `lagrange:${lpId}`;
            const active = lockedId === frameKey;
            return (
              <button
                key={lpId}
                type="button"
                tabIndex={-1}
                data-testid={`cosmos-lock-frame-${lpId}`}
                disabled={!hasLagrange}
                title={
                  hasLagrange
                    ? `将坐标系锁定至拉格朗日平衡点 ${lpId}`
                    : '需至少 1 颗卫星/行星以求解 L1-L5 平衡点'
                }
                onClick={() => onLockFrame(active ? null : frameKey, true)}
                data-active={active || undefined}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['cosmos_scale', 'probe']))}
                className={`h-5 border text-[9.5px] cursor-pointer disabled:opacity-35 whitespace-nowrap ${
                  active
                    ? 'border-[#10B981] bg-emerald-950/65 text-emerald-200 font-semibold'
                    : 'border-[#1E293B] bg-[#0B0E17] text-[#94A3B8] hover:border-[#10B981] hover:text-emerald-200'
                }`}
              >
                锁 {lpId}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Tree Hierarchy */}
      <div className="flex-1 min-h-0 overflow-y-auto px-1 py-1 space-y-0.5 text-[10px]">
        {/* Pinned TerraSphere Primary Row */}
        <div className="border border-[#1E293B] bg-[#0B0E17]">
          <div className="flex items-center justify-between gap-1 px-1.5 py-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <Globe2 className="w-3 h-3 text-[#06B6D4] shrink-0" />
              <span className="font-semibold text-slate-100 truncate">TerraSphere</span>
              <span className="text-[8.5px] font-mono text-[#94A3B8] shrink-0">主星</span>
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                tabIndex={-1}
                title={
                  primaryLocked
                    ? '当前锁定于惯性原点（点击允许自由引力与拖动）'
                    : '当前参与自由引力（点击重新锁定至原点）'
                }
                onClick={() => onSetPrimaryOriginLocked?.(!primaryLocked, false)}
                className={`px-1 py-0.5 border text-[8.5px] font-mono cursor-pointer whitespace-nowrap ${
                  primaryLocked
                    ? 'border-[#10B981]/70 bg-emerald-950/50 text-emerald-200'
                    : 'border-[#F59E0B]/70 bg-amber-950/50 text-amber-200'
                }`}
              >
                {primaryLocked ? '锁定原点' : '自由引力'}
              </button>
              {!primaryLocked && onSetPrimaryOriginLocked && (
                <button
                  type="button"
                  tabIndex={-1}
                  title="归位并锁定至原点"
                  onClick={() => onSetPrimaryOriginLocked(true, true)}
                  className="px-1 py-0.5 border border-[#1E293B] bg-[#07090E] text-[8.5px] text-cyan-200 hover:border-[#06B6D4] cursor-pointer"
                >
                  归位
                </button>
              )}
            </div>
          </div>
          {terraBelts.map((belt) => renderBeltRow(belt, 1))}
        </div>

        {/* Hierarchical N-Body Tree */}
        {rows.length === 0 ? (
          <div className="px-2 py-3 text-center text-[10px] text-[#94A3B8] font-mono tabular-nums">
            暂无轨道天体 · 从左侧「快照造星」拖入创建星系
          </div>
        ) : (
          rows.map(({ body: b, depth }) => {
            const isSel = snapshot.selectedBodyId === b.id;
            const isLocked = lockedId === b.id;
            const isFocused = config.gravityFocusBodyId === b.id;
            const childBelts = beltsByHost.get(b.id) ?? [];

            return (
              <div key={b.id}>
                <div
                  style={{ paddingLeft: `${4 + depth * 12}px` }}
                  className={`flex items-center justify-between gap-1 pr-1 py-0.5 border ${
                    isLocked
                      ? 'border-[#F59E0B] bg-amber-950/30 text-amber-100'
                      : isSel
                        ? 'border-[#06B6D4] bg-cyan-950/25 text-white'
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
                    className="flex items-center gap-1 flex-1 min-w-0 text-left cursor-pointer"
                  >
                    {depth > 0 && (
                      <span className="text-slate-600 font-mono text-[9px] shrink-0">└</span>
                    )}
                    {b.kind === 'star' ? (
                      <Sun className="w-3 h-3 text-[#F59E0B] shrink-0" />
                    ) : (
                      <Sparkles
                        className="w-3 h-3 shrink-0"
                        style={{ color: b.colorHex || '#38BDF8' }}
                      />
                    )}
                    <span className="truncate">{b.name}</span>
                    {b.frozen && (
                      <Pin className="w-2.5 h-2.5 text-[#F59E0B] shrink-0" aria-label="已固定" />
                    )}
                  </button>

                  <div className="flex items-center gap-0 shrink-0">
                    {onSetBodyParent && isSel && (
                      <select
                        aria-label="切换轨道父级"
                        value={b.orbitalParentId ?? ''}
                        onChange={(e) => onSetBodyParent(b.id, e.target.value || null)}
                        className="h-4 max-w-[54px] px-0.5 mr-0.5 border border-[#1E293B] bg-[#07090E] text-[8.5px] text-slate-200"
                        title="切换轨道归属父级"
                      >
                        <option value="">根级</option>
                        {snapshot.bodies
                          .filter((other) => other.id !== b.id)
                          .map((other) => (
                            <option key={other.id} value={other.id}>
                              ↳{other.name}
                            </option>
                          ))}
                      </select>
                    )}
                    {onToggleBodyFrozen && (
                      <button
                        type="button"
                        tabIndex={-1}
                        title={b.frozen ? '解除位置固定' : '固定在当前位置'}
                        onClick={() => onToggleBodyFrozen(b.id)}
                        className={`p-0.5 border cursor-pointer ${
                          b.frozen
                            ? 'border-[#F59E0B] bg-amber-950/60 text-amber-200'
                            : 'border-[#1E293B] bg-[#0B0E17] text-[#94A3B8] hover:text-white'
                        }`}
                      >
                        {b.frozen ? <Pin className="w-2.5 h-2.5" /> : <PinOff className="w-2.5 h-2.5" />}
                      </button>
                    )}
                    {onToggleBodyOrbit && (
                      <button
                        type="button"
                        tabIndex={-1}
                        title={b.hideOrbit ? '显示轨道' : '隐藏轨道'}
                        onClick={() => onToggleBodyOrbit(b.id)}
                        className={`p-0.5 border cursor-pointer ${
                          b.hideOrbit
                            ? 'border-slate-600 bg-[#07090E] text-slate-500'
                            : 'border-[#1E293B] bg-[#0B0E17] text-[#94A3B8] hover:text-white'
                        }`}
                      >
                        {b.hideOrbit ? (
                          <EyeOff className="w-2.5 h-2.5" />
                        ) : (
                          <Eye className="w-2.5 h-2.5" />
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      tabIndex={-1}
                      title={isFocused ? '取消镜头追踪' : '聚焦镜头'}
                      onClick={() => onFocusBody(isFocused ? null : b.id)}
                      className={`p-0.5 border cursor-pointer ${
                        isFocused
                          ? 'border-[#06B6D4] bg-cyan-950/60 text-cyan-200'
                          : 'border-[#1E293B] bg-[#0B0E17] text-[#94A3B8] hover:text-white'
                      }`}
                    >
                      <Crosshair className="w-2.5 h-2.5" />
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid={`cosmos-lock-frame-${b.id}`}
                      title={isLocked ? '解除此星球参考系锁定' : `锁定参考系至 ${b.name}`}
                      onClick={() =>
                        onLockFrame(isLocked ? null : b.id, isLocked ? false : isCorot)
                      }
                      className={`p-0.5 border cursor-pointer ${
                        isLocked
                          ? 'border-[#F59E0B] bg-amber-950/75 text-amber-200'
                          : 'border-[#1E293B] bg-[#0B0E17] text-[#94A3B8] hover:border-[#F59E0B] hover:text-amber-200'
                      }`}
                    >
                      {isLocked ? (
                        <Lock className="w-2.5 h-2.5" />
                      ) : (
                        <Unlock className="w-2.5 h-2.5" />
                      )}
                    </button>
                    {onDuplicateBody && (
                      <button
                        type="button"
                        tabIndex={-1}
                        title="复制此天体"
                        onClick={() => onDuplicateBody(b.id)}
                        className="p-0.5 border border-[#1E293B] bg-[#0B0E17] text-[#94A3B8] hover:border-[#06B6D4] hover:text-cyan-200 cursor-pointer"
                      >
                        <Copy className="w-2.5 h-2.5" />
                      </button>
                    )}
                    {onRemoveBody && (
                      <button
                        type="button"
                        tabIndex={-1}
                        title="移除此天体"
                        onClick={() => onRemoveBody(b.id)}
                        className="p-0.5 border border-[#1E293B] bg-[#0B0E17] text-[#94A3B8] hover:border-[#F43F5E] hover:text-[#F43F5E] cursor-pointer"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                </div>
                {childBelts.map((belt) => renderBeltRow(belt, depth + 1))}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
