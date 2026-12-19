import React, { useState } from 'react';
import {
  Activity,
  Box,
  ChevronUp,
  Compass,
  Crosshair,
  Eye,
  Flame,
  Globe2,
  Lock,
  Orbit,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  StepForward,
  Sun,
  Target,
  Unlock,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import {
  BodyComposition,
  BodyStatePatch,
  GravitySandboxSnapshot,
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

const COSMOS_QUICK_POINTER_IDS: ReadonlyArray<PointerPresetId> = [
  'ui_cursor',
  'auto_tool',
  'camera_orbit',
  'cosmos_astro',
  'survey_probe',
  'debug_inspector',
  'browser_native',
];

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
}

const COMPOSITIONS: ReadonlyArray<{ id: BodyComposition; label: string }> = [
  { id: 'iron', label: '铁核' },
  { id: 'silicate', label: '硅岩' },
  { id: 'icy', label: '水冰' },
  { id: 'gas', label: '气态' },
  { id: 'plasma', label: '等离子' },
];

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
}) => {
  const [rtnDeltaV, setRtnDeltaV] = useState<number>(0.5);
  const [shatterYield, setShatterYield] = useState<number>(26);
  const [selectedTags, setSelectedTags] = useState<ToolCategoryTag[]>(['cosmos_scale']);
  const [matchMode, setMatchMode] = useState<'all' | 'any'>('all');

  const tagCounts = React.useMemo(() => {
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

  const filteredTools = React.useMemo(
    () => filterToolsByCategoryTags(tools, selectedTags, matchMode),
    [matchMode, selectedTags, tools],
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

  const selectedBody =
    snapshot.bodies.find((b) => b.id === snapshot.selectedBodyId) ??
    snapshot.bodies[0] ??
    null;

  const selSpeed = selectedBody
    ? Math.hypot(selectedBody.vx, selectedBody.vy, selectedBody.vz)
    : 0;
  const selDist = selectedBody
    ? Math.hypot(selectedBody.x, selectedBody.y, selectedBody.z)
    : snapshot.planetRadius;

  return (
    <aside
      data-testid="cosmos-left-toolbar"
      className="w-[264px] max-w-[46vw] sm:max-w-none shrink-0 h-full border-r border-[#1E293B] bg-[#07090E] text-[#F8FAFC] flex flex-col min-h-0 select-none z-10"
    >
      {/* Instrument Header */}
      <div className="px-2.5 py-2 border-b border-[#1E293B] bg-[#0B0E17] flex items-center justify-between gap-1.5 shrink-0">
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

      {/* Scrollable Mission Control Modules */}
      <div className="flex-1 min-h-0 overflow-y-auto px-1 py-1 space-y-1.5 text-[10px]">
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

          {/* Delta-V Magnitude Step Presets */}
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

          {/* 3-Axis R/T/N Thrust Buttons */}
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

          {/* Compact 3D Field Overlay Matrix */}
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

          {/* Selected Body Material Strata & Temperature */}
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

          {/* Giant Impact Shatter Trigger */}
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

          <div className="grid grid-cols-2 gap-0 pt-0.5">
            {onRebuildMassGrid && (
              <button
                type="button"
                tabIndex={-1}
                onClick={onRebuildMassGrid}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['cosmos_scale', 'probe']))}
                className="h-6 px-1.5 border border-[#1E293B] bg-[#0B0E17] hover:border-[#06B6D4] text-[9.5px] text-[#06B6D4] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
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
                className="h-6 px-1.5 border border-[#1E293B] bg-[#0B0E17] hover:border-[#F43F5E] text-[9.5px] text-[#F43F5E] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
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
  const hasLagrange = snapshot.synodic.lagrangePoints.length > 0;

  return (
    <div
      data-testid="studio-cosmos-outliner-pane"
      className="h-[234px] shrink-0 border-b border-[#1E293B] flex flex-col min-h-0 bg-[#07090E]"
    >
      {/* Header */}
      <div className="px-2.5 py-1.5 border-b border-[#1E293B] bg-[#0B0E17] flex items-center justify-between gap-1.5 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Compass className="w-3.5 h-3.5 text-[#06B6D4] shrink-0" />
          <span className="text-[11px] font-semibold text-slate-100 truncate">
            多目标参考系大纲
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
              {isCorot ? '共转 [同步]' : '平动 [惯性]'}
            </button>
          )}
          <span className="font-mono tabular-nums text-[9.5px] text-[#94A3B8]">
            {snapshot.bodies.length}体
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

        {/* L1-L5 Lagrange Point Lock Bar */}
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

      {/* Scrollable Hierarchy Tree */}
      <div className="flex-1 min-h-0 overflow-y-auto px-1.5 py-1 space-y-0.5 text-[10.5px]">
        {snapshot.bodies.length === 0 ? (
          <div className="px-2 py-3 text-center text-[10px] text-[#94A3B8] font-mono tabular-nums">
            暂无轨道天体 · 使用左侧工具或右侧观测台创建星系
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
                className={`flex items-center justify-between gap-1 px-1.5 py-1 border ${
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
                  className={`flex items-center gap-1.5 flex-1 min-w-0 text-left cursor-pointer ${
                    isSubOrbit ? 'pl-3' : ''
                  }`}
                >
                  {b.kind === 'star' ? (
                    <Sun className="w-3 h-3 text-[#F59E0B] shrink-0" />
                  ) : (
                    <Sparkles
                      className="w-3 h-3 shrink-0"
                      style={{ color: b.colorHex || '#38BDF8' }}
                    />
                  )}
                  <span className="truncate">{b.name}</span>
                  <span className="font-mono tabular-nums text-[9px] text-[#94A3B8] shrink-0">
                    {b.kind === 'star' ? '恒星' : b.kind === 'planet' ? '行星' : '卫星'}
                  </span>
                </button>

                <div className="flex items-center gap-0 shrink-0">
                  <button
                    type="button"
                    tabIndex={-1}
                    title={isFocused ? '取消镜头追踪' : '聚焦镜头'}
                    onClick={() => onFocusBody(isFocused ? null : b.id)}
                    className={`p-1 border cursor-pointer ${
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
                    title={isLocked ? '点击解除此星球坐标系锁定' : `将坐标系与参考点锁定至 ${b.name}`}
                    onClick={() =>
                      onLockFrame(isLocked ? null : b.id, isLocked ? false : isCorot)
                    }
                    className={`px-1.5 py-0.5 border text-[9px] font-mono tabular-nums flex items-center gap-0.5 cursor-pointer whitespace-nowrap ${
                      isLocked
                        ? 'border-[#F59E0B] bg-amber-950/75 text-amber-200 font-semibold'
                        : 'border-[#1E293B] bg-[#0B0E17] text-slate-300 hover:border-[#F59E0B] hover:text-amber-200'
                    }`}
                  >
                    {isLocked ? (
                      <Lock className="w-2.5 h-2.5" />
                    ) : (
                      <Unlock className="w-2.5 h-2.5" />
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
