import React, { useState } from 'react';
import { Box, ChevronDown, ChevronRight, Droplets, Layers, SlidersHorizontal, Sparkles } from 'lucide-react';
import {
  BLOCKY_RENDER_ALGORITHM_OPTIONS,
  clampDdaDensityThreshold,
  clampDdaMaxSteps,
  clampFluidSmoothScale,
  clampIsoSurfaceLevel,
  clampMetaballIsoLevel,
  clampRenderResolutionScale,
  clampSsfrBlurRadius,
  clampSurfaceNetsRelaxation,
  clampVoxelEdgeWidth,
  DEFAULT_DDA_DENSITY_THRESHOLD,
  DEFAULT_DDA_MAX_STEPS,
  DEFAULT_ISO_SURFACE_LEVEL,
  DEFAULT_METABALL_ISO_LEVEL,
  DEFAULT_RENDER_RESOLUTION_SCALE,
  DEFAULT_SSFR_BLUR_RADIUS,
  DEFAULT_SURFACE_NETS_RELAXATION,
  DEFAULT_VOXEL_EDGE_WIDTH,
  FLUID_RENDER_STYLE_OPTIONS,
  formatRenderStyleSummary,
  formatResolutionScalePct,
  getBlockyRenderMeta,
  getFluidRenderMeta,
  getSmoothMeshMeta,
  RENDER_RESOLUTION_PRESETS,
  resolveBlockyRenderAlgorithm,
  resolveFluidRenderStyle,
  resolveSmoothMeshAlgorithm,
  SMOOTH_MESH_ALGORITHM_OPTIONS,
} from '../engine/renderStyle';
import {
  getVisualStyleMeta,
  resolveVisualStyleMode,
  VISUAL_STYLE_OPTIONS,
} from '../engine/macroPlanetShell';
import {
  resolveSseLodPreset,
  SSE_LOD_PRESETS,
} from '../engine/asyncChunkMesher';
import { SandboxConfig } from '../engine/webgpuScene';
import { NumericCadInput } from './NumericCadInput';
import { SmartRangeSlider } from './SmartRangeSlider';

interface RenderStyleControlsProps {
  config: SandboxConfig;
  onUpdateConfig: (partial: Partial<SandboxConfig>) => void;
  compact?: boolean;
  testIdPrefix?: string;
}

export const RenderStyleControls: React.FC<RenderStyleControlsProps> = ({
  config,
  onUpdateConfig,
  compact = false,
  testIdPrefix = 'render-style',
}) => {
  const [algoTuningOpen, setAlgoTuningOpen] = useState(!compact);
  const isBlocky = config.terrainRenderMode === 'blocky';
  const smoothAlgo = resolveSmoothMeshAlgorithm(config.smoothMeshAlgorithm);
  const blockyAlgo = resolveBlockyRenderAlgorithm(config.blockyRenderAlgorithm);
  const fluidStyle = resolveFluidRenderStyle(config.fluidRenderStyle);
  const smoothScale = clampFluidSmoothScale(config.fluidSmoothScale);
  const resScale = clampRenderResolutionScale(config.renderResolutionScale);
  const ddaMaxSteps = clampDdaMaxSteps(config.ddaMaxSteps);
  const ddaThreshold = clampDdaDensityThreshold(config.ddaDensityThreshold);
  const voxelEdgeWidth = clampVoxelEdgeWidth(config.voxelEdgeWidth);
  const snRelax = clampSurfaceNetsRelaxation(config.surfaceNetsRelaxation);
  const isoLevel = clampIsoSurfaceLevel(config.isoSurfaceLevel);
  const ssfrBlur = clampSsfrBlurRadius(config.ssfrBlurRadius);
  const metaballIso = clampMetaballIsoLevel(config.metaballIsoLevel);

  const activeSmoothMeta = getSmoothMeshMeta(smoothAlgo);
  const activeBlockyMeta = getBlockyRenderMeta(blockyAlgo);
  const activeFluidMeta = getFluidRenderMeta(fluidStyle);
  const visualStyle = resolveVisualStyleMode(config.visualStyle);
  const activeVisualMeta = getVisualStyleMeta(visualStyle);
  const macroShellEnabled = config.macroShellEnabled !== false;
  const ssePreset = resolveSseLodPreset(config.sseLodPreset);
  const lodHeatmapOn = Boolean(config.lodHeatmapEnabled) || config.terrainOverlay === 'lod';

  const btnH = compact ? 'h-6 text-[9.5px]' : 'h-7 text-[10px]';

  return (
    <div
      data-testid={`${testIdPrefix}-controls`}
      className={compact ? 'space-y-2 text-[10px]' : 'space-y-2.5 text-[10.5px]'}
    >
      {/* Header Summary */}
      <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-800/90">
        <span className="font-semibold text-white flex items-center gap-1.5 whitespace-nowrap">
          <Layers className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span>显式渲染风格与算法</span>
        </span>
        <span className="font-mono-tabular text-[9.5px] text-cyan-300 whitespace-nowrap truncate">
          {formatRenderStyleSummary({
            terrainRenderMode: config.terrainRenderMode,
            smoothMeshAlgorithm: smoothAlgo,
            blockyRenderAlgorithm: blockyAlgo,
            fluidRenderStyle: fluidStyle,
          })}
        </span>
      </div>

      {/* Unified 4-Pipeline WebGPU Rendering Mode + Macro Shell Switcher */}
      <div className="space-y-1 pb-1.5 border-b border-slate-800/80">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[9.5px] text-slate-300 flex items-center gap-1 whitespace-nowrap">
            <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
            <span>WebGPU 渲染管线</span>
          </span>
          <span className="text-[9px] font-mono-tabular text-amber-300 truncate">
            {activeVisualMeta.pipelineTag}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {VISUAL_STYLE_OPTIONS.map((opt) => {
            const active = visualStyle === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                tabIndex={-1}
                data-testid={`${testIdPrefix}-visual-${opt.id}`}
                aria-pressed={active}
                title={`${opt.label} — ${opt.desc}`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUpdateConfig({ visualStyle: opt.id });
                }}
                className={`${btnH} px-1 rounded-xs border transition-colors cursor-pointer whitespace-nowrap truncate ${
                  active
                    ? 'border-amber-400 bg-amber-950/75 text-amber-100 font-semibold'
                    : 'border-slate-800 bg-[#080c15] text-slate-300 hover:border-slate-600'
                }`}
              >
                {opt.shortLabel}
              </button>
            );
          })}
        </div>
        <p className="text-[8.5px] text-slate-400 leading-snug">
          {activeVisualMeta.desc}
        </p>
        <button
          type="button"
          tabIndex={-1}
          data-testid={`${testIdPrefix}-macro-shell-toggle`}
          aria-pressed={macroShellEnabled}
          title="远景自动切换为单次绘制高精烘焙宏观行星壳层，消除缩放卡顿与简陋 LOD 跳变"
          onClick={(e) => {
            e.currentTarget.blur();
            onUpdateConfig({ macroShellEnabled: !macroShellEnabled });
          }}
          className={`w-full ${btnH} px-2 rounded-xs border flex items-center justify-between transition-colors cursor-pointer ${
            macroShellEnabled
              ? 'border-emerald-500/70 bg-emerald-950/55 text-emerald-100'
              : 'border-slate-800 bg-[#080c15] text-slate-400 hover:border-slate-600'
          }`}
        >
          <span className="truncate">远景高精宏观壳层</span>
          <span className="font-mono-tabular text-[9px] shrink-0">
            {macroShellEnabled ? '已启用' : '已关闭'}
          </span>
        </button>

        {/* Uniform SSE Screen-Space Error LOD Presets & Heatmap Debug */}
        <div className="pt-1 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[9.5px] text-slate-300 whitespace-nowrap">
              SSE 均匀分级 LOD
            </span>
            <span className="text-[9px] font-mono tabular-nums text-cyan-300">
              {SSE_LOD_PRESETS.find((p) => p.id === ssePreset)?.targetPx.toFixed(1)} px
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {SSE_LOD_PRESETS.map((p) => {
              const active = ssePreset === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  tabIndex={-1}
                  data-testid={`${testIdPrefix}-sse-${p.id}`}
                  aria-pressed={active}
                  title={p.desc}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUpdateConfig({ sseLodPreset: p.id, sseTargetPx: p.targetPx });
                  }}
                  className={`${btnH} px-1 rounded-xs border transition-colors cursor-pointer whitespace-nowrap truncate ${
                    active
                      ? 'border-cyan-400 bg-cyan-950/75 text-cyan-100 font-semibold'
                      : 'border-slate-800 bg-[#080c15] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
            <button
              type="button"
              tabIndex={-1}
              data-testid={`${testIdPrefix}-lod-heatmap`}
              aria-pressed={lodHeatmapOn}
              title="按八叉树层级着色（青1x/绿2x/黄4x/橙8x/红16x），验证无中心靶心圈"
              onClick={(e) => {
                e.currentTarget.blur();
                const next = !lodHeatmapOn;
                onUpdateConfig({
                  lodHeatmapEnabled: next,
                  ...(config.terrainOverlay === 'lod' && !next
                    ? { terrainOverlay: 'material' }
                    : {}),
                });
              }}
              className={`${btnH} px-1 rounded-xs border transition-colors cursor-pointer whitespace-nowrap truncate ${
                lodHeatmapOn
                  ? 'border-emerald-400 bg-emerald-950/80 text-emerald-100 font-semibold'
                  : 'border-slate-800 bg-[#080c15] text-slate-300 hover:border-slate-600'
              }`}
            >
              热力
            </button>
          </div>
        </div>
      </div>

      {/* Terrain Base Mode Switch */}
      <div className="space-y-1">
        <span className="text-[9.5px] text-slate-400 flex items-center gap-1">
          <Box className="w-3 h-3 text-emerald-400 shrink-0" />
          <span>地形几何模式 [V]</span>
        </span>
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            tabIndex={-1}
            data-testid={`${testIdPrefix}-mode-smooth`}
            aria-pressed={!isBlocky}
            onClick={(e) => {
              e.currentTarget.blur();
              onUpdateConfig({ terrainRenderMode: 'smooth' });
            }}
            className={`${btnH} px-2 rounded-xs border transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center ${
              !isBlocky
                ? 'border-emerald-400 bg-emerald-950/75 text-emerald-100 font-semibold'
                : 'border-slate-800 bg-[#080c15] text-slate-300 hover:border-slate-600'
            }`}
          >
            平滑等值面曲面
          </button>
          <button
            type="button"
            tabIndex={-1}
            data-testid={`${testIdPrefix}-mode-blocky`}
            aria-pressed={isBlocky}
            onClick={(e) => {
              e.currentTarget.blur();
              onUpdateConfig({ terrainRenderMode: 'blocky' });
            }}
            className={`${btnH} px-2 rounded-xs border transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center ${
              isBlocky
                ? 'border-sky-400 bg-sky-950/75 text-sky-100 font-semibold'
                : 'border-slate-800 bg-[#080c15] text-slate-300 hover:border-slate-600'
            }`}
          >
            方块体素网格
          </button>
        </div>
      </div>

      {/* Smooth Isosurface Algorithms */}
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[9.5px] text-slate-400 whitespace-nowrap">
            平滑等值面算法
          </span>
          <span className="text-[9px] text-emerald-300/90 truncate">
            {!isBlocky ? activeSmoothMeta.label : `预设: ${activeSmoothMeta.shortLabel}`}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {SMOOTH_MESH_ALGORITHM_OPTIONS.map((opt) => {
            const selected = smoothAlgo === opt.id;
            const active = !isBlocky && selected;
            return (
              <button
                key={opt.id}
                type="button"
                tabIndex={-1}
                data-testid={`${testIdPrefix}-smooth-${opt.id}`}
                aria-pressed={selected}
                title={opt.desc}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUpdateConfig({
                    terrainRenderMode: 'smooth',
                    smoothMeshAlgorithm: opt.id,
                  });
                }}
                className={`${btnH} px-1.5 rounded-xs border transition-colors cursor-pointer whitespace-nowrap truncate ${
                  active
                    ? 'border-emerald-400 bg-emerald-950/80 text-emerald-100 font-semibold'
                    : selected
                      ? 'border-emerald-500/45 bg-[#0b1518] text-emerald-200/85 hover:border-emerald-400'
                      : 'border-slate-800 bg-[#080c15] text-slate-300 hover:border-slate-600'
                }`}
              >
                {opt.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Blocky Voxel Algorithms */}
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[9.5px] text-slate-400 whitespace-nowrap">
            方块体素算法
          </span>
          <span className="text-[9px] text-sky-300/90 truncate">
            {isBlocky ? activeBlockyMeta.label : `预设: ${activeBlockyMeta.shortLabel}`}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {BLOCKY_RENDER_ALGORITHM_OPTIONS.map((opt) => {
            const selected = blockyAlgo === opt.id;
            const active = isBlocky && selected;
            return (
              <button
                key={opt.id}
                type="button"
                tabIndex={-1}
                data-testid={`${testIdPrefix}-blocky-${opt.id}`}
                aria-pressed={selected}
                title={opt.desc}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUpdateConfig({
                    terrainRenderMode: 'blocky',
                    blockyRenderAlgorithm: opt.id,
                  });
                }}
                className={`${btnH} px-1.5 rounded-xs border transition-colors cursor-pointer whitespace-nowrap truncate ${
                  active
                    ? 'border-sky-400 bg-sky-950/80 text-sky-100 font-semibold'
                    : selected
                      ? 'border-sky-500/45 bg-[#0a1322] text-sky-200/85 hover:border-sky-400'
                      : 'border-slate-800 bg-[#080c15] text-slate-300 hover:border-slate-600'
                }`}
              >
                {opt.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Fluid Render Style (All 6 modes) */}
      <div className="space-y-1 pt-1 border-t border-slate-800/80">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[9.5px] text-slate-400 flex items-center gap-1 whitespace-nowrap">
            <Droplets className="w-3 h-3 text-cyan-400 shrink-0" />
            <span>水体与熔岩流体渲染</span>
          </span>
          <span className="text-[9px] text-cyan-300 truncate">
            {activeFluidMeta.shortLabel}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {FLUID_RENDER_STYLE_OPTIONS.map((opt) => {
            const active = fluidStyle === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                tabIndex={-1}
                data-testid={`${testIdPrefix}-fluid-${opt.id}`}
                aria-pressed={active}
                title={opt.desc}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUpdateConfig({ fluidRenderStyle: opt.id });
                }}
                className={`${btnH} px-1.5 rounded-xs border transition-colors cursor-pointer whitespace-nowrap truncate ${
                  active
                    ? 'border-cyan-400 bg-cyan-950/80 text-cyan-100 font-semibold'
                    : 'border-slate-800 bg-[#080c15] text-slate-300 hover:border-slate-600'
                }`}
              >
                {opt.shortLabel}
              </button>
            );
          })}
        </div>
        <p className="text-[9px] text-slate-400 leading-snug">
          {activeFluidMeta.desc}
        </p>
      </div>

      {/* Fluid Smoothness / Particle Radius Multiplier */}
      <div className="space-y-1 pt-0.5">
        <div className="flex items-center justify-between text-[9.5px]">
          <span className="text-slate-400 flex items-center gap-1 whitespace-nowrap">
            <Sparkles className="w-3 h-3 text-teal-400 shrink-0" />
            <span>流体核半径与平滑系数</span>
          </span>
          <span className="font-mono-tabular text-cyan-300">
            {smoothScale.toFixed(2)}×
          </span>
        </div>
        <SmartRangeSlider
          value={smoothScale}
          min={0.5}
          max={2.0}
          step={0.05}
          unit="×"
          title="调节液面等值面平滑半径与粒子外观缩放"
          ariaLabel="流体核半径与平滑系数"
          testId={`${testIdPrefix}-smooth-scale`}
          accentColor="#22d3ee"
          onChangeValue={(v) =>
            onUpdateConfig({ fluidSmoothScale: clampFluidSmoothScale(v) })
          }
        />
      </div>

      {/* Expandable Specific Algorithm & Resolution Parameters */}
      <div className="pt-1 border-t border-slate-800/80 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setAlgoTuningOpen((v) => !v)}
            className="flex items-center gap-1 text-[10px] font-medium text-slate-200 hover:text-cyan-300 cursor-pointer whitespace-nowrap"
          >
            {algoTuningOpen ? (
              <ChevronDown className="w-3 h-3 text-cyan-400 shrink-0" />
            ) : (
              <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
            )}
            <SlidersHorizontal className="w-3 h-3 text-cyan-400 shrink-0" />
            <span>渲染分辨率与算法微调参数</span>
          </button>
          {algoTuningOpen && (
            <button
              type="button"
              tabIndex={-1}
              onClick={() =>
                onUpdateConfig({
                  renderResolutionScale: DEFAULT_RENDER_RESOLUTION_SCALE,
                  ddaMaxSteps: DEFAULT_DDA_MAX_STEPS,
                  ddaDensityThreshold: DEFAULT_DDA_DENSITY_THRESHOLD,
                  voxelEdgeWidth: DEFAULT_VOXEL_EDGE_WIDTH,
                  surfaceNetsRelaxation: DEFAULT_SURFACE_NETS_RELAXATION,
                  isoSurfaceLevel: DEFAULT_ISO_SURFACE_LEVEL,
                  ssfrBlurRadius: DEFAULT_SSFR_BLUR_RADIUS,
                  metaballIsoLevel: DEFAULT_METABALL_ISO_LEVEL,
                })
              }
              className="text-[9px] text-slate-400 hover:text-white underline cursor-pointer whitespace-nowrap shrink-0"
            >
              恢复默认
            </button>
          )}
        </div>

        {algoTuningOpen && (
          <div className="space-y-2 rounded-xs border border-slate-800/90 bg-[#070b14] p-2">
            {/* Resolution Scale Presets (0.001% .. 200%) + Logarithmic Input */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[9.5px]">
                <span className="text-slate-400">内部渲染分辨率比例</span>
                <span className="font-mono-tabular text-sky-300">
                  {formatResolutionScalePct(resScale)}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {RENDER_RESOLUTION_PRESETS.map((p) => {
                  const isNear =
                    Math.abs(Math.log10(Math.max(1e-6, resScale)) - Math.log10(p.scale)) < 0.08;
                  return (
                    <button
                      key={p.scale}
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        onUpdateConfig({ renderResolutionScale: p.scale })
                      }
                      className={`h-5 rounded-xs border text-[9px] font-mono-tabular cursor-pointer whitespace-nowrap ${
                        isNear
                          ? 'border-sky-400 bg-sky-950/80 text-sky-100 font-semibold'
                          : 'border-slate-800 bg-[#0b101d] text-slate-400 hover:text-white'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
              <NumericCadInput
                value={Number((resScale * 100).toPrecision(6))}
                minValid={0.0001}
                maxValid={200}
                sliderMin={0.001}
                sliderMax={200}
                sliderScale="log"
                unit="%"
                ariaLabel="内部渲染分辨率百分比"
                testId={`${testIdPrefix}-res-pct`}
                onChangeValue={(pct) =>
                  onUpdateConfig({ renderResolutionScale: clampRenderResolutionScale(pct / 100) })
                }
              />
            </div>

            {/* DDA Specific Params */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[9.5px]">
                <span className="text-slate-400">DDA 光线最大步数</span>
                <span className="font-mono-tabular text-pink-300">{ddaMaxSteps} 步</span>
              </div>
              <SmartRangeSlider
                value={ddaMaxSteps}
                min={16}
                max={256}
                step={4}
                unit="步"
                title="GPU 3D DDA 数字微分最大步进迭代上限"
                ariaLabel="DDA光线最大步数"
                testId={`${testIdPrefix}-dda-steps`}
                accentColor="#f472b6"
                onChangeValue={(v) =>
                  onUpdateConfig({ ddaMaxSteps: clampDdaMaxSteps(v) })
                }
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[9px]">
                  <span className="text-slate-400 truncate">DDA 密度阈值</span>
                  <span className="font-mono-tabular text-pink-200">{ddaThreshold.toFixed(2)}</span>
                </div>
                <SmartRangeSlider
                  value={ddaThreshold}
                  min={-0.25}
                  max={0.25}
                  step={0.01}
                  title="调节 DDA 实体判定截断阈值"
                  ariaLabel="DDA密度阈值"
                  testId={`${testIdPrefix}-dda-threshold`}
                  accentColor="#f472b6"
                  onChangeValue={(v) =>
                    onUpdateConfig({ ddaDensityThreshold: clampDdaDensityThreshold(v) })
                  }
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[9px]">
                  <span className="text-slate-400 truncate">体素棱边宽</span>
                  <span className="font-mono-tabular text-sky-200">{voxelEdgeWidth.toFixed(3)}</span>
                </div>
                <SmartRangeSlider
                  value={voxelEdgeWidth}
                  min={0.0}
                  max={0.18}
                  step={0.004}
                  title="方块表面棱边倒角轮廓线宽度"
                  ariaLabel="体素棱边宽度"
                  testId={`${testIdPrefix}-voxel-edge-width`}
                  accentColor="#38bdf8"
                  onChangeValue={(v) =>
                    onUpdateConfig({ voxelEdgeWidth: clampVoxelEdgeWidth(v) })
                  }
                />
              </div>
            </div>

            {/* Smooth Surface Nets / Iso Params */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[9px]">
                  <span className="text-slate-400 truncate">SN 质心松弛</span>
                  <span className="font-mono-tabular text-emerald-300">{snRelax.toFixed(2)}</span>
                </div>
                <SmartRangeSlider
                  value={snRelax}
                  min={0.0}
                  max={0.5}
                  step={0.02}
                  title="Surface Nets 对偶顶点质心松弛平滑因子"
                  ariaLabel="Surface Nets质心松弛"
                  testId={`${testIdPrefix}-sn-relax`}
                  accentColor="#22d3ee"
                  onChangeValue={(v) =>
                    onUpdateConfig({ surfaceNetsRelaxation: clampSurfaceNetsRelaxation(v) })
                  }
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[9px]">
                  <span className="text-slate-400 truncate">等值面阈值</span>
                  <span className="font-mono-tabular text-emerald-200">{isoLevel.toFixed(2)}</span>
                </div>
                <SmartRangeSlider
                  value={isoLevel}
                  min={-0.2}
                  max={0.2}
                  step={0.01}
                  title="MC / SN / MT 地形等值面提取偏移阈值"
                  ariaLabel="等值面阈值"
                  testId={`${testIdPrefix}-iso-level`}
                  accentColor="#34d399"
                  onChangeValue={(v) =>
                    onUpdateConfig({ isoSurfaceLevel: clampIsoSurfaceLevel(v) })
                  }
                />
              </div>
            </div>

            {/* Fluid SSFR / Metaball Params */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[9px]">
                  <span className="text-slate-400 truncate">SSFR 滤波半径</span>
                  <span className="font-mono-tabular text-teal-300">{ssfrBlur} px</span>
                </div>
                <SmartRangeSlider
                  value={ssfrBlur}
                  min={1}
                  max={8}
                  step={1}
                  unit="px"
                  title="屏幕空间流体渲染保边双边滤波核半径"
                  ariaLabel="SSFR滤波半径"
                  testId={`${testIdPrefix}-ssfr-radius`}
                  accentColor="#2dd4bf"
                  onChangeValue={(v) =>
                    onUpdateConfig({ ssfrBlurRadius: clampSsfrBlurRadius(v) })
                  }
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[9px]">
                  <span className="text-slate-400 truncate">Metaball阈值</span>
                  <span className="font-mono-tabular text-orange-300">{metaballIso.toFixed(2)}</span>
                </div>
                <SmartRangeSlider
                  value={metaballIso}
                  min={-0.18}
                  max={0.25}
                  step={0.01}
                  title="流体密度场高斯核融合等值面截断阈值"
                  ariaLabel="Metaball融合阈值"
                  testId={`${testIdPrefix}-metaball-iso`}
                  accentColor="#f97316"
                  onChangeValue={(v) =>
                    onUpdateConfig({ metaballIsoLevel: clampMetaballIsoLevel(v) })
                  }
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
