import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Compass,
  Cpu,
  Crosshair,
  Eye,
  EyeOff,
  Flame,
  Hammer,
  Layers,
  MousePointer,
  MousePointer2,
  Orbit,
  RefreshCw,
  RotateCcw,
  Sliders,
  Sparkles,
  StepForward,
  Terminal,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import {
  createEmptyUiOverride,
  filterPointerPresetsByCategoryTags,
  getPointerPresetTags,
  isUiOverrideModified,
  POINTER_CATEGORY_TAG_MAP,
  POINTER_CATEGORY_TAGS,
  POINTER_PRESET_MAP,
  POINTER_PRESETS,
  PointerCategoryTag,
  PointerPrefs,
  PointerPresetDef,
  PointerPresetId,
  UI_CURSOR_STYLES,
  UiDebugTargetInfo,
  UiElementOverride,
} from '../engine/pointerSystem';
import {
  BlockyRenderAlgorithm,
  BLOCKY_RENDER_ALGORITHM_OPTIONS,
  clampDdaMaxSteps,
  clampRenderResolutionScale,
  FLUID_RENDER_STYLE_OPTIONS,
  FluidRenderStyle,
  SMOOTH_MESH_ALGORITHM_OPTIONS,
  SmoothMeshAlgorithm,
} from '../engine/renderStyle';
import { buildRenderQualityConfig, RayTracingMode } from '../engine/renderQuality';
import { PlanetToolDef } from '../engine/toolRegistry';
import { MATERIAL_NAMES } from '../engine/voxelPlanet';
import { SandboxConfig, SandboxTelemetry } from '../engine/webgpuScene';
import { FullArtUiIcon, POINTER_PRESET_FULL_ART_MAP } from './FullArtUiIcon';

export function PointerPresetIcon({
  presetId,
  className = 'w-3.5 h-3.5',
}: {
  presetId: PointerPresetId;
  className?: string;
}): React.ReactElement {
  let fallback: React.ReactElement;
  switch (presetId) {
    case 'ui_cursor':
      fallback = <MousePointer2 className={className} />;
      break;
    case 'browser_native':
      fallback = <MousePointer className={className} />;
      break;
    case 'camera_orbit':
    case 'camera_focus':
      fallback = <Camera className={className} />;
      break;
    case 'destroy_blast':
      fallback = <Flame className={className} />;
      break;
    case 'destroy_cosmic':
      fallback = <Crosshair className={className} />;
      break;
    case 'survey_probe':
      fallback = <Compass className={className} />;
      break;
    case 'create_sculpt':
      fallback = <Hammer className={className} />;
      break;
    case 'cosmos_astro':
      fallback = <Orbit className={className} />;
      break;
    case 'debug_inspector':
      fallback = <Terminal className={className} />;
      break;
    case 'auto_tool':
    default:
      fallback = <Sparkles className={className} />;
      break;
  }

  return (
    <FullArtUiIcon
      id={POINTER_PRESET_FULL_ART_MAP[presetId] ?? 'ui_ptr_auto_tool'}
      fallback={fallback}
      className={className}
    />
  );
}

interface PointerSelectorPopoverProps {
  prefs: PointerPrefs;
  activeTool: PlanetToolDef;
  onSelectPreset: (preset: PointerPresetDef) => void;
  onUpdatePrefs: (partial: Partial<PointerPrefs>) => void;
  onOpenDebugInspector: () => void;
  onClose?: () => void;
}

export const PointerSelectorPopover: React.FC<PointerSelectorPopoverProps> = ({
  prefs,
  activeTool,
  onSelectPreset,
  onUpdatePrefs,
  onOpenDebugInspector,
  onClose,
}) => {
  const [selectedTags, setSelectedTags] = useState<PointerCategoryTag[]>([]);
  const [matchMode, setMatchMode] = useState<'all' | 'any'>('all');

  const tagCounts = useMemo(() => {
    const counts = new Map<PointerCategoryTag, number>();
    for (const tag of POINTER_CATEGORY_TAGS) {
      counts.set(tag.id, 0);
    }
    for (const preset of POINTER_PRESETS) {
      for (const tid of getPointerPresetTags(preset, activeTool)) {
        counts.set(tid, (counts.get(tid) ?? 0) + 1);
      }
    }
    return counts;
  }, [activeTool]);

  const filteredPresets = useMemo(
    () => filterPointerPresetsByCategoryTags(POINTER_PRESETS, selectedTags, matchMode, activeTool),
    [activeTool, matchMode, selectedTags],
  );

  const toggleTag = (tagId: PointerCategoryTag) => {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((item) => item !== tagId) : [...prev, tagId],
    );
  };

  return (
    <div
      data-testid="pointer-selector-popover"
      data-ui-debug-ignore="true"
      className="w-[348px] max-w-[94vw] border border-slate-700 bg-[#080c16] text-slate-200 shadow-2xl p-2.5 space-y-2.5 text-[11px] select-none"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800">
        <div className="flex items-center gap-1.5 min-w-0">
          <MousePointer2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span className="font-semibold text-white whitespace-nowrap truncate">
            多功能指针指示器 &amp; 组合分类
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            data-testid="pointer-popover-open-debug-btn"
            onClick={onOpenDebugInspector}
            className="h-5 px-1.5 rounded-xs border border-[#E879F9]/70 bg-[#E879F9]/15 hover:bg-[#E879F9]/30 text-[10px] text-[#F5D0FE] cursor-pointer whitespace-nowrap"
          >
            UI/GPU调试台
          </button>
          {onClose && (
            <button
              type="button"
              tabIndex={-1}
              aria-label="关闭指针面板"
              onClick={onClose}
              className="w-5 h-5 rounded-xs border border-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Combinable 8-Tag Filter Matrix */}
      <div data-testid="pointer-tag-filters" className="space-y-1.5">
        <div className="flex items-center justify-between gap-1 text-[9.5px]">
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setSelectedTags([])}
            className={`h-5 px-1.5 rounded-xs border font-mono tabular-nums cursor-pointer whitespace-nowrap ${
              selectedTags.length === 0
                ? 'border-cyan-400 bg-cyan-950/70 text-cyan-100 font-semibold'
                : 'border-slate-800 bg-[#0c1220] text-slate-400 hover:text-white'
            }`}
          >
            全部 ({filteredPresets.length}/{POINTER_PRESETS.length})
          </button>
          <span className="text-[9px] text-slate-500">组合标签与工具栏重合</span>
          <button
            type="button"
            tabIndex={-1}
            data-testid="pointer-match-mode-btn"
            onClick={() => setMatchMode((m) => (m === 'all' ? 'any' : 'all'))}
            className={`h-5 px-1.5 rounded-xs border font-mono tabular-nums cursor-pointer whitespace-nowrap ${
              matchMode === 'all'
                ? 'border-sky-500/60 bg-sky-950/55 text-sky-200'
                : 'border-amber-500/60 bg-amber-950/50 text-amber-200'
            }`}
          >
            {matchMode === 'all' ? '交集·且' : '并集·或'}
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1">
          {POINTER_CATEGORY_TAGS.map((tag) => {
            const active = selectedTags.includes(tag.id);
            const count = tagCounts.get(tag.id) ?? 0;
            return (
              <button
                key={tag.id}
                type="button"
                tabIndex={-1}
                data-testid={`pointer-tag-${tag.id}`}
                aria-pressed={active}
                title={`${tag.label} · ${tag.desc}`}
                onClick={() => toggleTag(tag.id)}
                style={{
                  borderColor: active ? tag.colorHex : undefined,
                  backgroundColor: active ? `${tag.colorHex}26` : undefined,
                }}
                className={`h-6 px-1.5 rounded-xs border flex items-center justify-between gap-1 cursor-pointer transition-colors min-w-0 ${
                  active
                    ? 'text-white font-semibold'
                    : 'border-slate-800 bg-[#0c1220] text-slate-300 hover:border-slate-600 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-1 min-w-0">
                  <span
                    className="w-2 h-2 rounded-[1px] shrink-0"
                    style={{ backgroundColor: tag.colorHex }}
                    aria-hidden="true"
                  />
                  <span className="text-[9.5px] truncate">{tag.shortLabel}</span>
                </span>
                <span className="font-mono tabular-nums text-[8.5px] text-slate-400 shrink-0">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Matching Pointer Modes List */}
      <div className="max-h-[210px] overflow-y-auto space-y-1 pr-0.5">
        {filteredPresets.length === 0 ? (
          <div className="p-2 border border-slate-800 bg-[#0c1220] text-center text-[10px] text-slate-400 space-y-1.5">
            <div>当前组合交集暂无对应指针</div>
            <div className="flex items-center justify-center gap-1.5">
              {matchMode === 'all' && selectedTags.length > 1 && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setMatchMode('any')}
                  className="h-5 px-2 rounded-xs border border-amber-500/60 bg-amber-950/40 text-amber-200 cursor-pointer"
                >
                  切为并集(或)
                </button>
              )}
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setSelectedTags([])}
                className="h-5 px-2 rounded-xs border border-cyan-500/60 bg-cyan-950/40 text-cyan-200 cursor-pointer"
              >
                重置标签
              </button>
            </div>
          </div>
        ) : (
          filteredPresets.map((preset) => {
            const active = prefs.presetId === preset.id;
            const tags = getPointerPresetTags(preset, activeTool);
            return (
              <button
                key={preset.id}
                type="button"
                tabIndex={-1}
                data-testid={`pointer-preset-${preset.id}`}
                aria-pressed={active}
                onClick={() => onSelectPreset(preset)}
                style={{
                  borderColor: active ? preset.primaryColor : undefined,
                  backgroundColor: active ? `${preset.primaryColor}20` : undefined,
                }}
                className={`relative w-full p-1.5 pl-2 rounded-xs border text-left flex items-start justify-between gap-2 cursor-pointer transition-colors overflow-hidden ${
                  active
                    ? 'text-white'
                    : 'border-slate-800/90 bg-[#0c1220] text-slate-300 hover:border-slate-600 hover:bg-[#11192b]'
                }`}
              >
                <span
                  className="absolute left-0 top-0 bottom-0 w-[3px]"
                  style={{ backgroundColor: preset.primaryColor }}
                  aria-hidden="true"
                />
                <div className="flex items-start gap-2 min-w-0">
                  <span
                    className="w-6 h-6 rounded-xs border border-slate-700/80 bg-[#070b14] flex items-center justify-center shrink-0 mt-0.5"
                    style={{ color: preset.primaryColor }}
                  >
                    <PointerPresetIcon presetId={preset.id} className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-[10.5px] truncate">{preset.label}</span>
                      {active && <Check className="w-3 h-3 text-cyan-300 shrink-0" />}
                    </div>
                    <div className="text-[9px] text-slate-400 line-clamp-2 leading-snug">
                      {preset.desc}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 shrink-0 pt-1">
                  {tags.slice(0, 5).map((tid) => (
                    <span
                      key={tid}
                      title={POINTER_CATEGORY_TAG_MAP[tid].label}
                      className="w-1.5 h-1.5 rounded-[1px]"
                      style={{ backgroundColor: POINTER_CATEGORY_TAG_MAP[tid].colorHex }}
                    />
                  ))}
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Reticle Visual & Overlay Controls */}
      <div className="pt-2 border-t border-slate-800 space-y-1.5 text-[10px]">
        <div className="grid grid-cols-2 gap-1.5">
          <label className="flex items-center justify-between px-1.5 py-1 rounded-xs border border-slate-800 bg-[#0c1220] cursor-pointer">
            <span>启用指针指示器</span>
            <input
              type="checkbox"
              checked={prefs.enabled}
              onChange={(e) => onUpdatePrefs({ enabled: e.target.checked })}
              className="accent-cyan-400"
            />
          </label>
          <label className="flex items-center justify-between px-1.5 py-1 rounded-xs border border-slate-800 bg-[#0c1220] cursor-pointer">
            <span>使用浏览器原生指针</span>
            <input
              type="checkbox"
              data-testid="pointer-use-native-checkbox"
              checked={prefs.presetId === 'browser_native'}
              onChange={(e) =>
                onSelectPreset(
                  e.target.checked
                    ? POINTER_PRESET_MAP.browser_native
                    : POINTER_PRESET_MAP.auto_tool,
                )
              }
              className="accent-cyan-400"
            />
          </label>
          <label className="flex items-center justify-between px-1.5 py-1 rounded-xs border border-slate-800 bg-[#0c1220] cursor-pointer">
            <span>显示分类彩色外弧</span>
            <input
              type="checkbox"
              checked={prefs.showTagArcs}
              onChange={(e) => onUpdatePrefs({ showTagArcs: e.target.checked })}
              className="accent-cyan-400"
            />
          </label>
          <label className="flex items-center justify-between px-1.5 py-1 rounded-xs border border-slate-800 bg-[#0c1220] cursor-pointer">
            <span>指针旁实时读数</span>
            <input
              type="checkbox"
              checked={prefs.showReadout}
              onChange={(e) => onUpdatePrefs({ showReadout: e.target.checked })}
              className="accent-cyan-400"
            />
          </label>
          <label className="col-span-2 flex items-center justify-between px-1.5 py-1 rounded-xs border border-slate-800 bg-[#0c1220] cursor-pointer">
            <span>悬停UI自动切换常规指针</span>
            <input
              type="checkbox"
              data-testid="pointer-auto-ui-switch-checkbox"
              checked={prefs.autoSwitchUiOnHover}
              onChange={(e) => onUpdatePrefs({ autoSwitchUiOnHover: e.target.checked })}
              className="accent-cyan-400"
            />
          </label>
          <label className="col-span-2 flex items-center justify-between px-1.5 py-1 rounded-xs border border-slate-800 bg-[#0c1220] cursor-pointer">
            <span>点击波纹脉冲反馈</span>
            <input
              type="checkbox"
              checked={prefs.clickRipple}
              onChange={(e) => onUpdatePrefs({ clickRipple: e.target.checked })}
              className="accent-cyan-400"
            />
          </label>
        </div>

        <div className="space-y-1">
          <div className="text-[9.5px] text-slate-400">UI光标外观样式（设置中可调色）</div>
          <div className="grid grid-cols-3 gap-1">
            {UI_CURSOR_STYLES.map((st) => {
              const active = prefs.uiCursorStyle === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  tabIndex={-1}
                  data-testid={`pointer-popover-style-${st.id}`}
                  onClick={() => onUpdatePrefs({ uiCursorStyle: st.id, enabled: true })}
                  style={{
                    borderColor: active ? prefs.accentColor : undefined,
                    backgroundColor: active ? `${prefs.accentColor}22` : undefined,
                  }}
                  className={`h-5 px-1 rounded-xs border text-[9px] truncate cursor-pointer ${
                    active
                      ? 'text-white font-semibold'
                      : 'border-slate-800 bg-[#0c1220] text-slate-300 hover:border-slate-600'
                  }`}
                  title={st.desc}
                >
                  {st.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 font-mono tabular-nums">
          <label className="block space-y-0.5">
            <div className="flex items-center justify-between text-[9.5px] text-slate-400">
              <span>准星大小</span>
              <span className="text-cyan-300">{prefs.scale.toFixed(2)}×</span>
            </div>
            <input
              type="range"
              min={0.6}
              max={2.0}
              step={0.05}
              value={prefs.scale}
              onChange={(e) => onUpdatePrefs({ scale: Number(e.target.value) })}
              className="w-full accent-cyan-400"
            />
          </label>
          <label className="block space-y-0.5">
            <div className="flex items-center justify-between text-[9.5px] text-slate-400">
              <span>准星透明度</span>
              <span className="text-cyan-300">{Math.round(prefs.opacity * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.25}
              max={1.0}
              step={0.05}
              value={prefs.opacity}
              onChange={(e) => onUpdatePrefs({ opacity: Number(e.target.value) })}
              className="w-full accent-cyan-400"
            />
          </label>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// Floating UI & WebGPU Debug Inspector Panel (Driven by Debug Pointer)
// ============================================================================

interface PointerDebugInspectorProps {
  open: boolean;
  pickModeActive: boolean;
  selectedTarget: UiDebugTargetInfo | null;
  overrides: Record<string, UiElementOverride>;
  config: SandboxConfig;
  telemetry: SandboxTelemetry;
  onTogglePickMode: () => void;
  onSelectTargetByKey: (selectorKey: string) => void;
  onUpdateOverride: (selectorKey: string, label: string, partial: Partial<UiElementOverride>) => void;
  onResetOverride: (selectorKey: string) => void;
  onClearAllOverrides: () => void;
  onUpdateConfig: (partial: Partial<SandboxConfig>) => void;
  onDebugRebuildWebGpu: () => void;
  onStepOnce: () => void;
  onToggleCutaway: () => void;
  onOpenFullDebugTab?: () => void;
  onClose: () => void;
}

const COLOR_SWATCHES = [
  '#06B6D4',
  '#38BDF8',
  '#F43F5E',
  '#10B981',
  '#F59E0B',
  '#A855F7',
  '#E879F9',
  '#FFFFFF',
  '#07090E',
];

export const PointerDebugInspector: React.FC<PointerDebugInspectorProps> = ({
  open,
  pickModeActive,
  selectedTarget,
  overrides,
  config,
  telemetry,
  onTogglePickMode,
  onSelectTargetByKey,
  onUpdateOverride,
  onResetOverride,
  onClearAllOverrides,
  onUpdateConfig,
  onDebugRebuildWebGpu,
  onStepOnce,
  onToggleCutaway,
  onOpenFullDebugTab,
  onClose,
}) => {
  const [tab, setTab] = useState<'ui' | 'webgpu'>('ui');
  const [panelPos, setPanelPos] = useState<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const overrideList = useMemo(
    () => Object.values(overrides).filter(isUiOverrideModified),
    [overrides],
  );

  const activeOverride: UiElementOverride | null = useMemo(() => {
    if (!selectedTarget) return null;
    return (
      overrides[selectedTarget.selectorKey] ??
      createEmptyUiOverride(selectedTarget.selectorKey, selectedTarget.label)
    );
  }, [overrides, selectedTarget]);

  if (!open) return null;

  const startDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const panelEl = e.currentTarget.parentElement;
    if (!panelEl) return;
    const rect = panelEl.getBoundingClientRect();
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: rect.left,
      origY: rect.top,
    };
    const onMove = (ev: PointerEvent) => {
      const dr = dragRef.current;
      if (!dr) return;
      const nx = Math.max(8, Math.min(window.innerWidth - 260, dr.origX + (ev.clientX - dr.startX)));
      const ny = Math.max(8, Math.min(window.innerHeight - 120, dr.origY + (ev.clientY - dr.startY)));
      setPanelPos({ x: nx, y: ny });
    };
    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const patchTarget = (partial: Partial<UiElementOverride>) => {
    if (!selectedTarget) return;
    onUpdateOverride(selectedTarget.selectorKey, selectedTarget.label, partial);
  };

  const curWidth = activeOverride?.widthPx ?? selectedTarget?.computed.widthPx ?? 120;
  const curHeight = activeOverride?.heightPx ?? selectedTarget?.computed.heightPx ?? 32;
  const curFontSize = activeOverride?.fontSizePx ?? selectedTarget?.computed.fontSizePx ?? 12;
  const curRadius = activeOverride?.borderRadiusPx ?? selectedTarget?.computed.borderRadiusPx ?? 2;
  const curTextColor = activeOverride?.textColor ?? selectedTarget?.computed.textColor ?? '#e2e8f0';
  const curBgColor = activeOverride?.bgColor ?? selectedTarget?.computed.bgColor ?? '#0b101d';
  const curBorderColor = activeOverride?.borderColor ?? selectedTarget?.computed.borderColor ?? '#38bdf8';

  const probe = telemetry.hoveredProbe;
  const resScale = clampRenderResolutionScale(config.renderResolutionScale);
  const ddaSteps = clampDdaMaxSteps(config.ddaMaxSteps);
  const rtMode = config.renderQuality?.rayTracingMode ?? 'off';

  return (
    <aside
      data-testid="pointer-debug-inspector"
      data-ui-debug-ignore="true"
      style={
        panelPos
          ? { left: `${panelPos.x}px`, top: `${panelPos.y}px`, right: 'auto', bottom: 'auto' }
          : undefined
      }
      className={`fixed ${
        panelPos ? '' : 'right-4 bottom-12'
      } z-[9950] w-[368px] max-w-[95vw] max-h-[80vh] flex flex-col border border-[#E879F9]/75 bg-[#07090E]/97 text-slate-200 shadow-[0_14px_45px_rgba(0,0,0,0.8)] text-[11px] select-none`}
    >
      {/* Draggable Header */}
      <div
        onPointerDown={startDrag}
        className="px-2.5 py-2 border-b border-slate-800 bg-[#0B0E17] flex items-center justify-between gap-2 cursor-move shrink-0"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <Terminal className="w-3.5 h-3.5 text-[#E879F9] shrink-0" />
          <span className="font-semibold text-white whitespace-nowrap truncate">
            调试指针工作台 (UI + WebGPU)
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            data-testid="pointer-debug-pick-toggle"
            onClick={onTogglePickMode}
            className={`h-6 px-2 rounded-xs border text-[10px] font-medium cursor-pointer whitespace-nowrap ${
              pickModeActive
                ? 'border-[#E879F9] bg-[#E879F9]/25 text-white'
                : 'border-slate-700 bg-[#07090E] text-slate-300 hover:border-[#E879F9]'
            }`}
          >
            {pickModeActive ? '拾取激活中' : '激活拾取'}
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="关闭调试工作台"
            onClick={onClose}
            className="w-6 h-6 rounded-xs border border-slate-800 hover:border-slate-600 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="grid grid-cols-2 border-b border-slate-800 bg-[#090d16] shrink-0 text-[10.5px]">
        <button
          type="button"
          tabIndex={-1}
          data-testid="pointer-debug-tab-ui"
          onClick={() => setTab('ui')}
          className={`py-1.5 flex items-center justify-center gap-1.5 cursor-pointer border-b-2 transition-colors ${
            tab === 'ui'
              ? 'border-[#E879F9] bg-[#E879F9]/12 text-white font-semibold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sliders className="w-3 h-3" />
          <span>UI 元素修改 ({overrideList.length})</span>
        </button>
        <button
          type="button"
          tabIndex={-1}
          data-testid="pointer-debug-tab-webgpu"
          onClick={() => setTab('webgpu')}
          className={`py-1.5 flex items-center justify-center gap-1.5 cursor-pointer border-b-2 transition-colors ${
            tab === 'webgpu'
              ? 'border-[#06B6D4] bg-cyan-950/35 text-cyan-100 font-semibold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Cpu className="w-3 h-3" />
          <span>WebGPU 实时调试</span>
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2.5">
        {tab === 'ui' ? (
          <>
            {selectedTarget && activeOverride ? (
              <div className="space-y-2">
                {/* Selected Target Banner */}
                <div className="p-2 border border-[#E879F9]/50 bg-[#0d1220] space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#F5D0FE] truncate">
                      {selectedTarget.label}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        tabIndex={-1}
                        data-testid="pointer-debug-hide-btn"
                        onClick={() => patchTarget({ hidden: !activeOverride.hidden })}
                        className={`h-6 px-2 rounded-xs border text-[10px] flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                          activeOverride.hidden
                            ? 'border-rose-400 bg-rose-950/75 text-rose-100 font-semibold'
                            : 'border-slate-700 bg-[#07090E] text-slate-200 hover:border-rose-400'
                        }`}
                      >
                        {activeOverride.hidden ? (
                          <>
                            <Eye className="w-3 h-3" />
                            <span>取消隐藏</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3 h-3" />
                            <span>隐藏该 UI</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => onResetOverride(selectedTarget.selectorKey)}
                        title="恢复该 UI 元素默认样式"
                        className="h-6 px-1.5 rounded-xs border border-slate-700 bg-[#07090E] text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <div className="font-mono tabular-nums text-[9px] text-slate-400 truncate">
                    {selectedTarget.tagName} · {selectedTarget.selectorKey}
                  </div>
                </div>

                {/* Size, Scale, Font & Padding */}
                <div className="p-2 border border-slate-800 bg-[#0B0E17] space-y-2 font-mono tabular-nums">
                  <div className="text-[10px] font-sans font-semibold text-slate-200 flex items-center justify-between">
                    <span>尺寸、比例与圆角</span>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        patchTarget({
                          widthPx: null,
                          heightPx: null,
                          scale: 1,
                          fontSizePx: null,
                          borderRadiusPx: null,
                          paddingPx: null,
                        })
                      }
                      className="text-[9px] font-sans text-cyan-300 hover:underline cursor-pointer"
                    >
                      恢复默认尺寸
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="block space-y-0.5">
                      <div className="flex items-center justify-between text-[9.5px] text-slate-400">
                        <span>宽度 Width</span>
                        <span className="text-cyan-300">
                          {activeOverride.widthPx === null ? `自动(${curWidth})` : `${curWidth}px`}
                        </span>
                      </div>
                      <input
                        type="range"
                        data-testid="pointer-debug-width-slider"
                        min={20}
                        max={520}
                        step={2}
                        value={Math.min(520, Math.max(20, curWidth))}
                        onChange={(e) => patchTarget({ widthPx: Number(e.target.value) })}
                        className="w-full accent-[#E879F9]"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <div className="flex items-center justify-between text-[9.5px] text-slate-400">
                        <span>高度 Height</span>
                        <span className="text-cyan-300">
                          {activeOverride.heightPx === null ? `自动(${curHeight})` : `${curHeight}px`}
                        </span>
                      </div>
                      <input
                        type="range"
                        data-testid="pointer-debug-height-slider"
                        min={16}
                        max={320}
                        step={2}
                        value={Math.min(320, Math.max(16, curHeight))}
                        onChange={(e) => patchTarget({ heightPx: Number(e.target.value) })}
                        className="w-full accent-[#E879F9]"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <div className="flex items-center justify-between text-[9.5px] text-slate-400">
                        <span>整体缩放 Scale</span>
                        <span className="text-cyan-300">{activeOverride.scale.toFixed(2)}×</span>
                      </div>
                      <input
                        type="range"
                        data-testid="pointer-debug-scale-slider"
                        min={0.4}
                        max={2.0}
                        step={0.05}
                        value={activeOverride.scale}
                        onChange={(e) => patchTarget({ scale: Number(e.target.value) })}
                        className="w-full accent-[#E879F9]"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <div className="flex items-center justify-between text-[9.5px] text-slate-400">
                        <span>不透明度 Opacity</span>
                        <span className="text-cyan-300">{Math.round(activeOverride.opacity * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0.05}
                        max={1.0}
                        step={0.05}
                        value={activeOverride.opacity}
                        onChange={(e) => patchTarget({ opacity: Number(e.target.value) })}
                        className="w-full accent-[#E879F9]"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <div className="flex items-center justify-between text-[9.5px] text-slate-400">
                        <span>字号 Font</span>
                        <span className="text-cyan-300">{curFontSize}px</span>
                      </div>
                      <input
                        type="range"
                        min={8}
                        max={28}
                        step={1}
                        value={Math.min(28, Math.max(8, curFontSize))}
                        onChange={(e) => patchTarget({ fontSizePx: Number(e.target.value) })}
                        className="w-full accent-[#E879F9]"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <div className="flex items-center justify-between text-[9.5px] text-slate-400">
                        <span>圆角 Radius</span>
                        <span className="text-cyan-300">{curRadius}px</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={24}
                        step={1}
                        value={Math.min(24, Math.max(0, curRadius))}
                        onChange={(e) => patchTarget({ borderRadiusPx: Number(e.target.value) })}
                        className="w-full accent-[#E879F9]"
                      />
                    </label>
                  </div>
                </div>

                {/* Live Color Overrides */}
                <div className="p-2 border border-slate-800 bg-[#0B0E17] space-y-2">
                  <div className="text-[10px] font-semibold text-slate-200 flex items-center justify-between">
                    <span>文字 / 背景 / 边框 / 发光颜色</span>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        patchTarget({
                          textColor: null,
                          bgColor: null,
                          borderColor: null,
                          glowColor: null,
                        })
                      }
                      className="text-[9px] text-cyan-300 hover:underline cursor-pointer"
                    >
                      恢复默认颜色
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                    <label className="flex items-center justify-between px-1.5 py-1 border border-slate-800 bg-[#07090E]">
                      <span>文字色</span>
                      <input
                        type="color"
                        data-testid="pointer-debug-color-text"
                        value={curTextColor}
                        onChange={(e) => patchTarget({ textColor: e.target.value })}
                        className="w-6 h-4 bg-transparent border-0 cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center justify-between px-1.5 py-1 border border-slate-800 bg-[#07090E]">
                      <span>背景色</span>
                      <input
                        type="color"
                        data-testid="pointer-debug-color-bg"
                        value={curBgColor}
                        onChange={(e) => patchTarget({ bgColor: e.target.value })}
                        className="w-6 h-4 bg-transparent border-0 cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center justify-between px-1.5 py-1 border border-slate-800 bg-[#07090E]">
                      <span>边框色</span>
                      <input
                        type="color"
                        data-testid="pointer-debug-color-border"
                        value={curBorderColor}
                        onChange={(e) => patchTarget({ borderColor: e.target.value })}
                        className="w-6 h-4 bg-transparent border-0 cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center justify-between px-1.5 py-1 border border-slate-800 bg-[#07090E]">
                      <span>发光描边</span>
                      <input
                        type="color"
                        value={activeOverride.glowColor ?? '#e879f9'}
                        onChange={(e) => patchTarget({ glowColor: e.target.value })}
                        className="w-6 h-4 bg-transparent border-0 cursor-pointer"
                      />
                    </label>
                  </div>

                  {/* Quick BG/Border Color Swatches */}
                  <div className="flex items-center gap-1 flex-wrap pt-0.5">
                    <span className="text-[9px] text-slate-400 mr-1">快捷主色:</span>
                    {COLOR_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        tabIndex={-1}
                        title={`设为背景与边框主题色 ${hex}`}
                        onClick={() =>
                          patchTarget({
                            bgColor: `${hex}38`,
                            borderColor: hex,
                            glowColor: hex,
                          })
                        }
                        className="w-4 h-4 rounded-[2px] border border-white/25 cursor-pointer hover:scale-110 transition-transform"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-3 border border-dashed border-slate-700 bg-[#0B0E17] text-center space-y-1.5">
                <div className="text-[#F5D0FE] font-medium">
                  请使用「调试指针」点击画面上的任意 UI 控件
                </div>
                <div className="text-[10px] text-slate-400">
                  点击按钮、菜单、面板后即可在这里实时调整它的宽高、缩放、隐藏状态、透明度与文字/背景/边框颜色。
                </div>
              </div>
            )}

            {/* Customized & Hidden UI Elements Recovery List */}
            <div className="p-2 border border-slate-800 bg-[#0B0E17] space-y-1.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-semibold text-slate-200">
                  已修改 / 已隐藏 UI ({overrideList.length})
                </span>
                {overrideList.length > 0 && (
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="pointer-debug-clear-all"
                    onClick={onClearAllOverrides}
                    className="text-rose-300 hover:text-rose-200 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>恢复全部</span>
                  </button>
                )}
              </div>

              {overrideList.length === 0 ? (
                <div className="text-[9.5px] text-slate-500">
                  暂无已修改的 UI 元素
                </div>
              ) : (
                <div className="max-h-28 overflow-y-auto space-y-1">
                  {overrideList.map((item) => (
                    <div
                      key={item.selectorKey}
                      className={`px-1.5 py-1 border flex items-center justify-between gap-1.5 text-[9.5px] ${
                        selectedTarget?.selectorKey === item.selectorKey
                          ? 'border-[#E879F9] bg-[#E879F9]/15 text-white'
                          : 'border-slate-800 bg-[#07090E] text-slate-300'
                      }`}
                    >
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => onSelectTargetByKey(item.selectorKey)}
                        className="truncate text-left flex-1 cursor-pointer hover:text-white"
                      >
                        {item.hidden ? '[隐藏] ' : ''}
                        {item.label}
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          tabIndex={-1}
                          title={item.hidden ? '取消隐藏' : '隐藏'}
                          onClick={() =>
                            onUpdateOverride(item.selectorKey, item.label, {
                              hidden: !item.hidden,
                            })
                          }
                          className="w-5 h-5 border border-slate-700 hover:border-cyan-400 flex items-center justify-center cursor-pointer"
                        >
                          {item.hidden ? (
                            <Eye className="w-3 h-3 text-emerald-300" />
                          ) : (
                            <EyeOff className="w-3 h-3 text-slate-400" />
                          )}
                        </button>
                        <button
                          type="button"
                          tabIndex={-1}
                          title="还原该元素"
                          onClick={() => onResetOverride(item.selectorKey)}
                          className="w-5 h-5 border border-slate-700 hover:border-rose-400 flex items-center justify-center cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3 text-rose-300" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          /* Tab 2: Live WebGPU Pipeline & Voxel Probe Debugger */
          <div className="space-y-2 font-mono tabular-nums">
            <div className="grid grid-cols-2 gap-1.5 text-[9.5px]">
              <div className="p-1.5 border border-slate-800 bg-[#0B0E17]">
                <div className="text-slate-400 text-[8.5px]">渲染后端 &amp; GPU</div>
                <div className="text-cyan-300 truncate font-semibold">
                  {telemetry.backendInfo.backend} · {telemetry.backendInfo.gpuTier}
                </div>
                <div className="text-slate-400 truncate text-[8.5px]">
                  {telemetry.backendInfo.adapterLabel || 'Default Adapter'}
                </div>
              </div>
              <div className="p-1.5 border border-slate-800 bg-[#0B0E17]">
                <div className="text-slate-400 text-[8.5px]">帧耗时 &amp; DrawCalls</div>
                <div className="text-emerald-300 font-semibold">
                  {Math.round(telemetry.fps)} FPS · {telemetry.frameTimeMs.toFixed(1)} ms
                </div>
                <div className="text-slate-400 text-[8.5px]">
                  DC {telemetry.perf.drawCalls} · 三角形 {(telemetry.perf.triangles / 1000).toFixed(1)}k
                </div>
              </div>
              <div className="p-1.5 border border-slate-800 bg-[#0B0E17]">
                <div className="text-slate-400 text-[8.5px]">画布采样 &amp; 缓冲</div>
                <div className="text-amber-300">
                  {telemetry.perf.canvasWidth}×{telemetry.perf.canvasHeight} @{telemetry.perf.pixelRatio.toFixed(2)}x
                </div>
              </div>
              <div className="p-1.5 border border-slate-800 bg-[#0B0E17]">
                <div className="text-slate-400 text-[8.5px]">GPU 对象 &amp; 显存</div>
                <div className="text-slate-200">
                  G:{telemetry.perf.geometriesCount} · T:{telemetry.perf.texturesCount} · {(telemetry.perf.gpuMemoryBytes / (1024 * 1024)).toFixed(1)}MB
                </div>
              </div>
            </div>

            {/* Live Pipeline Flags */}
            <div className="p-2 border border-slate-800 bg-[#0B0E17] space-y-1.5 font-sans">
              <div className="text-[10px] font-semibold text-cyan-300">
                WebGPU 实时几何与着色开关
              </div>
              <div className="grid grid-cols-3 gap-1 text-[9.5px]">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => onUpdateConfig({ wireframe: !config.wireframe })}
                  className={`h-6 px-1.5 border cursor-pointer ${
                    config.wireframe
                      ? 'border-purple-400 bg-purple-950/60 text-white'
                      : 'border-slate-800 bg-[#07090E] text-slate-300'
                  }`}
                >
                  线框拓扑
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => onUpdateConfig({ voxelEdges: !config.voxelEdges })}
                  className={`h-6 px-1.5 border cursor-pointer ${
                    config.voxelEdges
                      ? 'border-cyan-400 bg-cyan-950/60 text-white'
                      : 'border-slate-800 bg-[#07090E] text-slate-300'
                  }`}
                >
                  体素棱边
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => onUpdateConfig({ showChunkBounds: !config.showChunkBounds })}
                  className={`h-6 px-1.5 border cursor-pointer ${
                    config.showChunkBounds
                      ? 'border-amber-400 bg-amber-950/60 text-white'
                      : 'border-slate-800 bg-[#07090E] text-slate-300'
                  }`}
                >
                  区块包围盒
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => onUpdateConfig({ showCoordGrid: !config.showCoordGrid })}
                  className={`h-6 px-1.5 border cursor-pointer ${
                    config.showCoordGrid
                      ? 'border-teal-400 bg-teal-950/60 text-white'
                      : 'border-slate-800 bg-[#07090E] text-slate-300'
                  }`}
                >
                  经纬坐标网
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => onUpdateConfig({ showGravityVectors: !config.showGravityVectors })}
                  className={`h-6 px-1.5 border cursor-pointer ${
                    config.showGravityVectors
                      ? 'border-emerald-400 bg-emerald-950/60 text-white'
                      : 'border-slate-800 bg-[#07090E] text-slate-300'
                  }`}
                >
                  矢量引力场
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={onToggleCutaway}
                  className={`h-6 px-1.5 border cursor-pointer ${
                    telemetry.interiorCutawayEnabled
                      ? 'border-rose-400 bg-rose-950/60 text-white'
                      : 'border-slate-800 bg-[#07090E] text-slate-300'
                  }`}
                >
                  内部剖面
                </button>
              </div>
            </div>

            {/* Algorithm & Resolution Controls */}
            <div className="p-2 border border-slate-800 bg-[#0B0E17] space-y-2 text-[9.5px]">
              <div className="grid grid-cols-2 gap-1.5 font-sans">
                <label className="space-y-0.5">
                  <span className="text-slate-400 block">地形模式 / 算法</span>
                  <select
                    value={config.terrainRenderMode}
                    onChange={(e) =>
                      onUpdateConfig({
                        terrainRenderMode: e.target.value as SandboxConfig['terrainRenderMode'],
                      })
                    }
                    className="w-full h-6 px-1 border border-slate-700 bg-[#07090E] text-slate-100"
                  >
                    <option value="smooth">平滑曲面 Smooth</option>
                    <option value="blocky">立方体素 Blocky</option>
                  </select>
                </label>

                {config.terrainRenderMode === 'blocky' ? (
                  <label className="space-y-0.5">
                    <span className="text-slate-400 block">方块算法</span>
                    <select
                      value={config.blockyRenderAlgorithm}
                      onChange={(e) =>
                        onUpdateConfig({
                          blockyRenderAlgorithm: e.target.value as BlockyRenderAlgorithm,
                        })
                      }
                      className="w-full h-6 px-1 border border-slate-700 bg-[#07090E] text-slate-100"
                    >
                      {BLOCKY_RENDER_ALGORITHM_OPTIONS.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.shortLabel}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <label className="space-y-0.5">
                    <span className="text-slate-400 block">等值面算法</span>
                    <select
                      value={config.smoothMeshAlgorithm}
                      onChange={(e) =>
                        onUpdateConfig({
                          smoothMeshAlgorithm: e.target.value as SmoothMeshAlgorithm,
                        })
                      }
                      className="w-full h-6 px-1 border border-slate-700 bg-[#07090E] text-slate-100"
                    >
                      {SMOOTH_MESH_ALGORITHM_OPTIONS.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.shortLabel}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <label className="space-y-0.5">
                  <span className="text-slate-400 block">流体渲染风格</span>
                  <select
                    value={config.fluidRenderStyle}
                    onChange={(e) =>
                      onUpdateConfig({
                        fluidRenderStyle: e.target.value as FluidRenderStyle,
                      })
                    }
                    className="w-full h-6 px-1 border border-slate-700 bg-[#07090E] text-slate-100"
                  >
                    {FLUID_RENDER_STYLE_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.shortLabel}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-0.5">
                  <span className="text-slate-400 block">光线追踪阶段</span>
                  <select
                    value={rtMode}
                    onChange={(e) => {
                      const nextMode = e.target.value as RayTracingMode;
                      const baseQ =
                        config.renderQuality ??
                        buildRenderQualityConfig('high', telemetry.backendInfo.isSoftwareRenderer);
                      onUpdateConfig({
                        renderQuality: { ...baseQ, rayTracingMode: nextMode },
                      });
                    }}
                    className="w-full h-6 px-1 border border-slate-700 bg-[#07090E] text-slate-100"
                  >
                    <option value="off">关闭</option>
                    <option value="ssr">SSR 屏幕反射</option>
                    <option value="ssgi_ssr">SSGI + SSR 全局</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-0.5">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="font-sans">内部渲染分辨率</span>
                  <span className="text-cyan-300">{Math.round(resScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={1.0}
                  step={0.05}
                  value={resScale}
                  onChange={(e) =>
                    onUpdateConfig({ renderResolutionScale: Number(e.target.value) })
                  }
                  className="w-full accent-cyan-400"
                />
              </label>

              <label className="block space-y-0.5">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="font-sans">DDA 光线步进上限</span>
                  <span className="text-amber-300">{ddaSteps} 步</span>
                </div>
                <input
                  type="range"
                  min={16}
                  max={256}
                  step={8}
                  value={ddaSteps}
                  onChange={(e) => onUpdateConfig({ ddaMaxSteps: Number(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </label>
            </div>

            {/* Live Voxel & Spatial Raycast Readout */}
            <div className="p-2 border border-slate-800 bg-[#0B0E17] space-y-1 text-[9.5px]">
              <div className="text-slate-300 font-sans font-semibold flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Layers className="w-3 h-3 text-emerald-400" />
                  射线体素格 &amp; 着色实时探针
                </span>
                <span className="text-[8.5px] text-slate-500">悬停/点击 3D 画布采样</span>
              </div>
              {probe ? (
                <div className="grid grid-cols-2 gap-1 text-[9px]">
                  <div className="text-emerald-300">
                    材质: {MATERIAL_NAMES[probe.centerMaterial]} (#{probe.centerMaterial})
                  </div>
                  <div className="text-cyan-300">
                    体素 IJK: [{probe.cell[0]}, {probe.cell[1]}, {probe.cell[2]}]
                  </div>
                  <div className="text-slate-300">
                    密度: {probe.centerDensity.toFixed(3)} · 三角: {probe.triangleCount}
                  </div>
                  <div className="text-amber-300">
                    {probe.fvmControlVolume
                      ? `T=${(probe.fvmControlVolume.temperatureK - 273.15).toFixed(1)}°C`
                      : `区块: [${probe.chunk[0]}, ${probe.chunk[1]}, ${probe.chunk[2]}]`}
                  </div>
                </div>
              ) : (
                <div className="text-[9px] text-slate-500 font-sans">
                  将调试指针移到 3D 行星表面可实时读取体素 IJK 与场数据
                </div>
              )}
            </div>

            {/* WebGPU Actions */}
            <div className="grid grid-cols-3 gap-1.5 font-sans text-[10px]">
              <button
                type="button"
                tabIndex={-1}
                data-testid="pointer-debug-rebuild-gpu"
                onClick={onDebugRebuildWebGpu}
                className="h-7 px-1.5 border border-cyan-500/60 bg-cyan-950/45 hover:bg-cyan-900/60 text-cyan-100 flex items-center justify-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>重构管线</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={onStepOnce}
                className="h-7 px-1.5 border border-slate-700 bg-[#0B0E17] hover:border-amber-400 text-slate-200 flex items-center justify-center gap-1 cursor-pointer"
              >
                <StepForward className="w-3 h-3 text-amber-300" />
                <span>单步帧</span>
              </button>
              {onOpenFullDebugTab && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={onOpenFullDebugTab}
                  className="h-7 px-1.5 border border-slate-700 bg-[#0B0E17] hover:border-emerald-400 text-slate-200 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Wrench className="w-3 h-3 text-emerald-300" />
                  <span>性能面板</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
