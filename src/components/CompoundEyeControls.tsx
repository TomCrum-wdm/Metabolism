import React from 'react';
import { Eye, RotateCcw } from 'lucide-react';
import {
  clampCompoundEyeConfig,
  COMPOUND_EYE_PRESETS,
  CompoundEyeConfig,
  DEFAULT_COMPOUND_EYE_CONFIG,
} from '../engine/compoundEye';
import { SandboxTelemetry } from '../engine/webgpuScene';
import { SmartRangeSlider } from './SmartRangeSlider';

export interface CompoundEyeControlsProps {
  value?: Partial<CompoundEyeConfig>;
  telemetry?: SandboxTelemetry;
  compact?: boolean;
  onChange: (next: CompoundEyeConfig) => void;
}

export const CompoundEyeControls: React.FC<CompoundEyeControlsProps> = ({
  value,
  telemetry,
  compact = false,
  onChange,
}) => {
  const ce = clampCompoundEyeConfig(value);

  const patch = (partial: Partial<CompoundEyeConfig>) => {
    onChange(clampCompoundEyeConfig({ ...ce, ...partial }));
  };

  const actualFacets = telemetry?.compoundEyeActualFacets ?? ce.ommatidiaCount;
  const effectiveCellRes = telemetry?.compoundEyeCellRes ?? ce.cellResolution;
  const atlasSize = telemetry?.compoundEyeAtlasSize;

  return (
    <div
      data-testid="compound-eye-controls"
      className={`space-y-2 rounded-xs border border-amber-500/35 bg-[#060a14] ${
        compact ? 'p-2' : 'p-2.5'
      } text-[10.5px] text-slate-200`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-1.5">
        <div className="flex items-center gap-1.5 text-amber-200 font-semibold whitespace-nowrap">
          <Eye className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>真实多视点生物复眼光学参数</span>
        </div>
        <button
          type="button"
          tabIndex={-1}
          title="恢复默认复眼参数"
          onClick={() => onChange({ ...DEFAULT_COMPOUND_EYE_CONFIG })}
          className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-amber-300 cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3 h-3" />
          <span>重置</span>
        </button>
      </div>

      {/* Live Multi-View Atlas Telemetry */}
      <div className="grid grid-cols-3 gap-1 font-mono-tabular text-[9.5px]">
        <div className="rounded-xs border border-slate-800 bg-[#080d1a] px-1.5 py-1">
          <div className="text-slate-500">独立小眼数</div>
          <div className="text-amber-300 font-semibold">{actualFacets} 个视点</div>
        </div>
        <div className="rounded-xs border border-slate-800 bg-[#080d1a] px-1.5 py-1">
          <div className="text-slate-500">单眼微像素</div>
          <div className="text-cyan-300 font-semibold">
            {effectiveCellRes}×{effectiveCellRes} px
          </div>
        </div>
        <div className="rounded-xs border border-slate-800 bg-[#080d1a] px-1.5 py-1">
          <div className="text-slate-500">图集总缓冲</div>
          <div className="text-emerald-300 font-semibold">
            {atlasSize ? `${atlasSize[0]}×${atlasSize[1]}` : '待渲染'}
          </div>
        </div>
      </div>

      {/* Biological Presets */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
        {COMPOUND_EYE_PRESETS.map((preset) => {
          const active =
            ce.ommatidiaCount === preset.config.ommatidiaCount &&
            ce.cellResolution === preset.config.cellResolution &&
            Math.abs(ce.interOmmatidialAngleDeg - preset.config.interOmmatidialAngleDeg) < 0.05;
          return (
            <button
              key={preset.id}
              type="button"
              tabIndex={-1}
              data-testid={`compound-preset-${preset.id}`}
              title={preset.desc}
              onClick={() => onChange({ ...preset.config })}
              className={`h-6 px-1.5 rounded-xs border text-[9.5px] cursor-pointer truncate ${
                active
                  ? 'border-amber-400 bg-amber-950/80 text-amber-100 font-semibold'
                  : 'border-slate-800 bg-[#0b111f] text-slate-300 hover:border-amber-500/60 hover:text-white'
              }`}
            >
              {preset.label.split(' ')[0]}
            </button>
          );
        })}
      </div>

      {/* Primary Optical & Geometric Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-2.5 gap-y-1.5">
        <div className="space-y-0.5">
          <div className="flex items-center justify-between text-[9.5px]">
            <span className="text-slate-300">小眼数量 (Ommatidia)</span>
            <span className="font-mono-tabular text-amber-200">{ce.ommatidiaCount} 个</span>
          </div>
          <SmartRangeSlider
            value={ce.ommatidiaCount}
            min={7}
            max={217}
            step={2}
            integer
            unit="个"
            title="调节复眼网格中的独立小眼数量 (越多越细腻)"
            ariaLabel="小眼数量"
            testId="compound-count-slider"
            accentColor="#fbbf24"
            presets={[
              { label: '19个', value: 19 },
              { label: '37个', value: 37 },
              { label: '61个', value: 61 },
              { label: '91个', value: 91 },
              { label: '127个', value: 127 },
              { label: '199个', value: 199 },
            ]}
            onChangeValue={(v) => patch({ ommatidiaCount: Math.round(v) })}
          />
        </div>

        <div className="space-y-0.5">
          <div className="flex items-center justify-between text-[9.5px]">
            <span className="text-slate-300">单个小眼分辨率</span>
            <span className="font-mono-tabular text-cyan-200">
              {ce.cellResolution}×{ce.cellResolution} px
            </span>
          </div>
          <SmartRangeSlider
            value={ce.cellResolution}
            min={4}
            max={64}
            step={2}
            integer
            unit="px"
            title="每个小眼独立拍下的低分辨率小像边长像素数"
            ariaLabel="单眼分辨率"
            testId="compound-res-slider"
            accentColor="#22d3ee"
            presets={[
              { label: '6px超低', value: 6 },
              { label: '12px虫眼', value: 12 },
              { label: '20px标准', value: 20 },
              { label: '32px清晰', value: 32 },
              { label: '48px高清', value: 48 },
            ]}
            onChangeValue={(v) => patch({ cellResolution: Math.round(v) })}
          />
        </div>

        <div className="space-y-0.5">
          <div className="flex items-center justify-between text-[9.5px]">
            <span className="text-slate-300">小眼夹角/发散角</span>
            <span className="font-mono-tabular text-amber-200">
              {ce.interOmmatidialAngleDeg.toFixed(1)}°
            </span>
          </div>
          <SmartRangeSlider
            value={ce.interOmmatidialAngleDeg}
            min={0.2}
            max={14.0}
            step={0.1}
            unit="°"
            title="相邻小眼微视角光轴之间的偏转角度"
            ariaLabel="小眼发散角"
            testId="compound-angle-slider"
            accentColor="#f59e0b"
            presets={[
              { label: '1.2°窄拼', value: 1.2 },
              { label: '3.4°标准', value: 3.4 },
              { label: '6.5°广角', value: 6.5 },
              { label: '11°环视', value: 11.0 },
            ]}
            onChangeValue={(v) => patch({ interOmmatidialAngleDeg: v })}
          />
        </div>

        <div className="space-y-0.5">
          <div className="flex items-center justify-between text-[9.5px]">
            <span className="text-slate-300">单个小眼视场角 FOV</span>
            <span className="font-mono-tabular text-indigo-200">{ce.perEyeFovDeg}°</span>
          </div>
          <SmartRangeSlider
            value={ce.perEyeFovDeg}
            min={12}
            max={88}
            step={1}
            integer
            unit="°"
            title="每个微透镜小眼独立的张角 FOV"
            ariaLabel="单眼视场角"
            testId="compound-fov-slider"
            accentColor="#818cf8"
            presets={[
              { label: '18°长焦', value: 18 },
              { label: '34°标准', value: 34 },
              { label: '55°重叠', value: 55 },
              { label: '78°超广', value: 78 },
            ]}
            onChangeValue={(v) => patch({ perEyeFovDeg: Math.round(v) })}
          />
        </div>

        <div className="space-y-0.5">
          <div className="flex items-center justify-between text-[9.5px]">
            <span className="text-slate-300">角膜立体视差基线</span>
            <span className="font-mono-tabular text-emerald-200">
              {ce.parallaxBaseline.toFixed(2)}×
            </span>
          </div>
          <SmartRangeSlider
            value={ce.parallaxBaseline}
            min={0.0}
            max={4.0}
            step={0.05}
            unit="×"
            title="小眼在半球角膜上的空间间距偏移，决定前景与远景的真实视差错位"
            ariaLabel="视差基线"
            testId="compound-parallax-slider"
            accentColor="#34d399"
            presets={[
              { label: '0无视差', value: 0 },
              { label: '1.25×自然', value: 1.25 },
              { label: '2.8×强视差', value: 2.8 },
              { label: '4.0×极端', value: 4.0 },
            ]}
            onChangeValue={(v) => patch({ parallaxBaseline: v })}
          />
        </div>

        <div className="space-y-0.5">
          <div className="flex items-center justify-between text-[9.5px]">
            <span className="text-slate-300">复眼覆盖范围</span>
            <span className="font-mono-tabular text-sky-200">{ce.coveragePct}%</span>
          </div>
          <SmartRangeSlider
            value={ce.coveragePct}
            min={25}
            max={100}
            step={1}
            integer
            unit="%"
            title="复眼穹顶占视口画面的覆盖比例 (100% 铺满全屏，较低时呈现生物眼穹边缘)"
            ariaLabel="覆盖范围"
            testId="compound-coverage-slider"
            accentColor="#38bdf8"
            presets={[
              { label: '45%穹顶', value: 45 },
              { label: '72%眼廓', value: 72 },
              { label: '92%宽域', value: 92 },
              { label: '100%全屏', value: 100 },
            ]}
            onChangeValue={(v) => patch({ coveragePct: Math.round(v) })}
          />
        </div>

        <div className="space-y-0.5">
          <div className="flex items-center justify-between text-[9.5px]">
            <span className="text-slate-300">单眼微透镜畸变</span>
            <span className="font-mono-tabular text-pink-200">
              {ce.lensDistortion.toFixed(2)}
            </span>
          </div>
          <SmartRangeSlider
            value={ce.lensDistortion}
            min={0.0}
            max={0.75}
            step={0.02}
            title="每个六边形小眼内部的径向桶形弯曲畸变"
            ariaLabel="单眼畸变"
            testId="compound-distortion-slider"
            accentColor="#f472b6"
            onChangeValue={(v) => patch({ lensDistortion: v })}
          />
        </div>

        <div className="space-y-0.5">
          <div className="flex items-center justify-between text-[9.5px]">
            <span className="text-slate-300">小眼亮度感光差 & 隔膜</span>
            <span className="font-mono-tabular text-amber-200">
              ±{Math.round(ce.brightnessVariance * 100)}%
            </span>
          </div>
          <SmartRangeSlider
            value={ce.brightnessVariance}
            min={0.0}
            max={0.45}
            step={0.01}
            title="不同小眼感官灵敏度造成的细微亮度与色温差异"
            ariaLabel="亮度差"
            testId="compound-variance-slider"
            accentColor="#fb923c"
            onChangeValue={(v) => patch({ brightnessVariance: v })}
          />
        </div>
      </div>

      <div className="space-y-0.5 pt-0.5">
        <div className="flex items-center justify-between text-[9.5px]">
          <span className="text-slate-400">甲壳几丁质隔膜厚度 & 边缘暗角</span>
          <span className="font-mono-tabular text-slate-300">
            {ce.septumWidth.toFixed(3)}
          </span>
        </div>
        <SmartRangeSlider
          value={ce.septumWidth}
          min={0.02}
          max={0.28}
          step={0.005}
          title="六边形小眼之间的深色生物隔膜线宽及透镜边缘渐晕衰减"
          ariaLabel="隔膜宽度"
          testId="compound-septum-slider"
          accentColor="#94a3b8"
          onChangeValue={(v) => patch({ septumWidth: v })}
        />
      </div>
    </div>
  );
};
