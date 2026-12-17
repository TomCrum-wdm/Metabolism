import React, { useEffect, useState } from 'react';
import {
  decodeSeedCode,
  DEFAULT_SEED_CONFIG,
  encodeSeedCode,
  hashSeedString,
  PLANET_PRESETS,
  PlanetSeedConfig,
} from '../engine/voxelPlanet';
import {
  GeodynamicPlanetSummary,
  PlanetaryEpochId,
  PlanetGeneratorMode,
} from '../engine/geodynamicPlanetogenesis';
import { getEpochDescriptor, PLANETARY_EPOCHS } from '../engine/planetaryLifecycle';
import {
  evaluateStellarAstrophysics,
  HZ_STATUS_META,
} from '../engine/stellarAstrophysics';
import { PlanetSaveSummary } from '../engine/persistence';
import { NumericCadInput } from './NumericCadInput';

interface WorldSeedModalProps {
  currentSeedConfig: PlanetSeedConfig;
  geodynamicSummary?: GeodynamicPlanetSummary | null;
  saves: PlanetSaveSummary[];
  autoSaveEnabled: boolean;
  onToggleAutoSave: (enabled: boolean) => void;
  onGenerateWithSeed: (seedConfig: PlanetSeedConfig) => void;
  onSaveSlot: (name: string) => Promise<void>;
  onLoadSlot: (id: string) => Promise<void>;
  onDeleteSlot: (id: string) => Promise<void>;
  onClose: () => void;
}

export const WorldSeedModal: React.FC<WorldSeedModalProps> = ({
  currentSeedConfig,
  geodynamicSummary,
  saves,
  autoSaveEnabled,
  onToggleAutoSave,
  onGenerateWithSeed,
  onSaveSlot,
  onLoadSlot,
  onDeleteSlot,
  onClose,
}) => {
  const [draft, setDraft] = useState<PlanetSeedConfig>({ ...currentSeedConfig });
  const [seedText, setSeedText] = useState<string>(String(currentSeedConfig.seed));
  const [codeInput, setCodeInput] = useState<string>(encodeSeedCode(currentSeedConfig));
  const [saveName, setSaveName] = useState<string>(
    `星球 #${currentSeedConfig.seed}`,
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const currentSeedCode = encodeSeedCode(currentSeedConfig);
  useEffect(() => {
    setDraft({ ...currentSeedConfig });
    setSeedText(String(currentSeedConfig.seed));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSeedCode]);

  useEffect(() => {
    setCodeInput(encodeSeedCode(draft));
  }, [draft]);

  const handleSeedInputChange = (val: string) => {
    setSeedText(val);
    setDraft((prev) => ({ ...prev, seed: hashSeedString(val || '1') }));
  };

  const handleApplyCode = () => {
    const decoded = decodeSeedCode(codeInput);
    if (!decoded) {
      setStatusMsg('种子编码格式无效 (支持 TS4|..., TS3|..., TS2|... 或 TS1-...)');
      return;
    }
    setDraft(decoded);
    setSeedText(String(decoded.seed));
    setStatusMsg('已解析复杂种子参数');
  };

  const handleRandomSeed = () => {
    const nextSeed = Math.floor(100000 + Math.random() * 899999);
    setSeedText(String(nextSeed));
    setDraft((prev) => ({ ...prev, seed: nextSeed }));
  };

  const handleQuickSave = async () => {
    const trimmed = saveName.trim() || `星球 #${draft.seed}`;
    await onSaveSlot(trimmed);
    setStatusMsg(`已持久化保存「${trimmed}」至 IndexedDB`);
  };

  const activeGenMode: PlanetGeneratorMode = draft.generatorMode ?? 'geodynamic';
  const activeEpoch: PlanetaryEpochId = draft.initialEpoch ?? 'epoch3_tectonic_metabolism';
  const activeEpochDesc = getEpochDescriptor(activeEpoch);
  const seedAstroSnap = evaluateStellarAstrophysics(draft, activeEpochDesc.ageRangeGa[0], 1.0, 1.0);
  const seedHzMeta = HZ_STATUS_META[seedAstroSnap.hzStatus];

  return (
    <div
      data-testid="world-seed-modal"
      className="fixed inset-0 z-30 flex items-center justify-center p-3"
      style={{ backgroundColor: 'rgba(4, 7, 15, 0.80)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="world-seed-title"
    >
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-sm border border-slate-700/90 bg-[#090d18]/97 overflow-hidden text-slate-200">
        {/* CAD Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800 bg-[#0d1322]">
          <div>
            <h2
              id="world-seed-title"
              className="font-display text-sm font-bold text-white"
            >
              行星构造生成引擎 · 全生命周期参数与持久化存档
            </h2>
            <p className="text-[11px] text-slate-400">
              默认采用球面斐波那契板块 + 欧拉极造山 + 均衡曲率 + 汇水侵蚀物理生成器（同时可选保留经典 FBM 噪点模式）
            </p>
          </div>
          <button
            type="button"
            tabIndex={-1}
            onClick={onClose}
            className="h-7 px-2.5 rounded-xs border border-slate-700 hover:border-slate-500 text-xs text-slate-300 hover:text-white cursor-pointer"
          >
            关闭
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Unrestricted Seed Parameters */}
          <div className="lg:col-span-7 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
              {PLANET_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  tabIndex={-1}
                  onClick={() => {
                    setDraft({ ...p.config });
                    setSeedText(String(p.config.seed));
                    setStatusMsg(`已载入预设「${p.label}」`);
                  }}
                  className="px-2 py-1.5 rounded-xs border border-slate-800 hover:border-sky-400/70 bg-[#0d1322] text-left cursor-pointer transition-colors"
                >
                  <div className="text-[10.5px] font-semibold text-white truncate">{p.label}</div>
                  <div className="text-[9.5px] text-slate-400 truncate">{p.desc}</div>
                </button>
              ))}
            </div>

            {/* Generator Kernel & Starting Lifecycle Epoch */}
            <div className="rounded-sm border border-slate-800 bg-[#0d1322] p-2.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-200">
                  行星底层生成核心
                </span>
                {geodynamicSummary && (
                  <span className="text-[10px] font-mono-tabular text-emerald-300">
                    当前世界：{geodynamicSummary.plateCount} 板块 · 陆地 {(geodynamicSummary.continentalFraction * 100).toFixed(0)}% · 断层带 {geodynamicSummary.faultCorridorCount}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="gen-mode-geodynamic"
                  onClick={() => setDraft((p) => ({ ...p, generatorMode: 'geodynamic' }))}
                  className={`px-2.5 py-1.5 rounded-xs border text-left cursor-pointer transition-colors ${
                    activeGenMode === 'geodynamic'
                      ? 'border-emerald-400 bg-emerald-950/45 text-white'
                      : 'border-slate-800 bg-[#070b15] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="text-[11px] font-semibold">
                    地球物理构造生成（零柏林噪声）
                  </div>
                  <div className="text-[9.5px] text-slate-400">
                    球面板块欧拉运动 · 艾里地壳均衡 · 地幔热柱 · 汇水河网侵蚀
                  </div>
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="gen-mode-classic"
                  onClick={() => setDraft((p) => ({ ...p, generatorMode: 'classic_noise' }))}
                  className={`px-2.5 py-1.5 rounded-xs border text-left cursor-pointer transition-colors ${
                    activeGenMode === 'classic_noise'
                      ? 'border-sky-400 bg-sky-950/45 text-white'
                      : 'border-slate-800 bg-[#070b15] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="text-[11px] font-semibold">
                    经典连续噪点生成（可选项保留）
                  </div>
                  <div className="text-[9.5px] text-slate-400">
                    原版 3D FBM / Ridged 分形噪声 · 样条河流与环形陨坑场
                  </div>
                </button>
              </div>

              {/* Starting Lifecycle Epoch Selector */}
              <div className="pt-1 border-t border-slate-800/80 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] text-slate-300 font-medium">
                    起始行星演化纪元 (Epoch 0–5)
                  </span>
                  <span className="text-[10px] font-mono-tabular text-cyan-300">
                    {activeEpochDesc.ageRangeGa[0].toFixed(2)}–{activeEpochDesc.ageRangeGa[1].toFixed(2)} Ga
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1">
                  {PLANETARY_EPOCHS.map((ep, idx) => {
                    const selected = activeEpoch === ep.id;
                    return (
                      <button
                        key={ep.id}
                        type="button"
                        tabIndex={-1}
                        data-testid={`seed-epoch-${ep.id}`}
                        onClick={() => setDraft((p) => ({ ...p, initialEpoch: ep.id }))}
                        className={`px-1.5 py-1 rounded-xs border text-left cursor-pointer transition-colors ${
                          selected
                            ? 'border-cyan-400 bg-cyan-950/50 text-white'
                            : 'border-slate-800 bg-[#070b15] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <div className="text-[9.5px] font-mono-tabular text-slate-400">E{idx}</div>
                        <div className="text-[10.5px] font-medium truncate">{ep.shortLabel}</div>
                      </button>
                    );
                  })}
                </div>
                <div className="text-[10px] text-slate-400">
                  {activeEpochDesc.label}：{activeEpochDesc.summary}
                </div>
              </div>

              {/* Host Star, Orbital & Tidal Astrophysics */}
              <div className="pt-1.5 border-t border-slate-800/80 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-[10.5px] text-amber-300 font-medium">
                    母恒星与轨道天体物理 ({seedAstroSnap.spectralLabel})
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span
                      data-testid="seed-hz-badge"
                      className={`px-1.5 py-0.5 rounded-xs border text-[9.5px] font-mono-tabular ${seedHzMeta.toneClass}`}
                    >
                      {seedHzMeta.glyph} {seedHzMeta.label} · 潮汐+{seedAstroSnap.tidalHeatTw.toFixed(0)}TW
                    </span>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="seed-binary-toggle"
                      onClick={() => setDraft((p) => ({ ...p, binaryEnabled: !p.binaryEnabled }))}
                      className={`h-5 px-1.5 rounded-xs border text-[9.5px] font-mono-tabular cursor-pointer ${
                        draft.binaryEnabled
                          ? 'border-fuchsia-400 bg-fuchsia-950/60 text-fuchsia-100'
                          : 'border-slate-700 bg-[#070b15] text-slate-400'
                      }`}
                    >
                      双星摄动:{draft.binaryEnabled ? '开' : '关'}
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10.5px]">
                  <label className="flex flex-col gap-0.5">
                    <span className="text-[10px] text-slate-400">恒星质量</span>
                    <NumericCadInput
                      value={draft.starMassSolar ?? 1.0}
                      minValid={0.2}
                      maxValid={2.2}
                      unit="M☉"
                      ariaLabel="恒星质量"
                      testId="seed-star-mass-input"
                      sliderMin={0.25}
                      sliderMax={2.0}
                      sliderStep={0.05}
                      className="w-full"
                      onChangeValue={(v) => setDraft((p) => ({ ...p, starMassSolar: v }))}
                    />
                  </label>
                  <label className="flex flex-col gap-0.5">
                    <span className="text-[10px] text-slate-400">轨道半长轴</span>
                    <NumericCadInput
                      value={draft.orbitAu ?? 1.0}
                      minValid={0.06}
                      maxValid={6.0}
                      unit="AU"
                      ariaLabel="轨道半长轴"
                      testId="seed-orbit-au-input"
                      sliderMin={0.1}
                      sliderMax={3.6}
                      sliderStep={0.05}
                      className="w-full"
                      onChangeValue={(v) => setDraft((p) => ({ ...p, orbitAu: v }))}
                    />
                  </label>
                  <label className="flex flex-col gap-0.5">
                    <span className="text-[10px] text-slate-400">偏心率 e</span>
                    <NumericCadInput
                      value={draft.eccentricity ?? 0.017}
                      minValid={0}
                      maxValid={0.65}
                      ariaLabel="轨道偏心率"
                      testId="seed-eccentricity-input"
                      sliderMin={0}
                      sliderMax={0.45}
                      sliderStep={0.01}
                      className="w-full"
                      onChangeValue={(v) => setDraft((p) => ({ ...p, eccentricity: v }))}
                    />
                  </label>
                  <label className="flex flex-col gap-0.5">
                    <span className="text-[10px] text-slate-400">巨行星共振</span>
                    <NumericCadInput
                      value={draft.giantResonanceStrength ?? 1.0}
                      minValid={0}
                      maxValid={2.0}
                      unit="×"
                      ariaLabel="巨行星弹弓共振"
                      testId="seed-giant-resonance-input"
                      sliderMin={0}
                      sliderMax={2.0}
                      sliderStep={0.05}
                      className="w-full"
                      onChangeValue={(v) => setDraft((p) => ({ ...p, giantResonanceStrength: v }))}
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Seed String & Composite Code */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-sm border border-slate-800 bg-[#0d1322] p-2.5">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  主种子 (任意数字或文本)
                </label>
                <div className="flex gap-1">
                  <input
                    type="text"
                    data-testid="seed-text-input"
                    value={seedText}
                    onChange={(e) => handleSeedInputChange(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        onGenerateWithSeed(draft);
                      }
                    }}
                    className="flex-1 min-w-0 h-7 rounded-xs border border-slate-700 bg-[#050810] px-2 text-xs font-mono-tabular text-white focus:border-sky-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="random-seed-btn"
                    onClick={handleRandomSeed}
                    className="h-7 px-2 rounded-xs border border-slate-700 hover:border-sky-400 text-[11px] text-slate-200 cursor-pointer shrink-0"
                  >
                    随机
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  复合种子编码 (支持分享与 URL 传递)
                </label>
                <div className="flex gap-1">
                  <input
                    type="text"
                    data-testid="seed-code-input"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleApplyCode();
                      }
                    }}
                    className="flex-1 min-w-0 h-7 rounded-xs border border-slate-700 bg-[#050810] px-2 text-[11px] font-mono-tabular text-sky-300 focus:border-sky-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleApplyCode}
                    className="h-7 px-2 rounded-xs border border-slate-700 hover:border-emerald-400 text-[11px] text-slate-200 cursor-pointer shrink-0"
                  >
                    解析
                  </button>
                </div>
              </div>
            </div>

            {/* Unrestricted Parameter Matrix */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 rounded-sm border border-slate-800 bg-[#0d1322] p-3 text-xs">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-slate-400">星球半径 R₀</span>
                <NumericCadInput
                  value={draft.radius}
                  minValid={0.05}
                  unit="m"
                  ariaLabel="星球半径"
                  testId="seed-radius-input"
                  sliderScale="log"
                  sliderMin={1}
                  sliderMax={20000}
                  className="w-full"
                  onChangeValue={(v) => setDraft((p) => ({ ...p, radius: v }))}
                />
              </label>

              <div className="col-span-2 flex flex-col gap-1 rounded-xs border border-sky-500/30 bg-[#070b15] px-2.5 py-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-sky-300 font-medium">
                    体素分辨率 (全量 360° · 支持 &gt;10亿³ 网格)
                  </span>
                  <span className="text-[10px] font-mono-tabular text-slate-400">
                    单块 {(draft.radius / Math.max(4, draft.voxelRadius)).toPrecision(3)}m ·{' '}
                    {(Math.ceil((Math.max(4, draft.voxelRadius) * 2 * 1.54) / 8) * 8).toLocaleString()}³
                  </span>
                </div>
                <NumericCadInput
                  value={draft.voxelRadius}
                  minValid={4}
                  integer
                  unit="块"
                  ariaLabel="体素方块半径"
                  testId="seed-voxel-res-input"
                  sliderScale="log"
                  sliderMin={6}
                  sliderMax={500000000}
                  className="w-full"
                  onChangeValue={(v) => setDraft((p) => ({ ...p, voxelRadius: v }))}
                />
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 pt-0.5">
                  {[18, 64, 512, 20000, 5000000, 500000000].map((res) => (
                    <button
                      key={res}
                      type="button"
                      tabIndex={-1}
                      data-testid={`voxel-res-preset-${res}`}
                      onClick={() => setDraft((p) => ({ ...p, voxelRadius: res }))}
                      className={`px-1 py-0.5 rounded-xs border text-[10px] font-mono-tabular cursor-pointer transition-colors ${
                        Math.round(draft.voxelRadius) === res
                          ? 'border-sky-400 bg-sky-950/70 text-sky-200'
                          : 'border-slate-800 bg-[#0d1322] text-slate-400 hover:text-white'
                      }`}
                    >
                      {res >= 1e8
                        ? `${Number((res / 1e8).toFixed(1))}亿`
                        : res >= 1e6
                          ? `${res / 1e6}M`
                          : res >= 1000
                            ? `${res / 1000}k`
                            : res}
                    </button>
                  ))}
                </div>
              </div>

              {activeGenMode === 'geodynamic' && (
                <>
                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-emerald-300">构造板块数量</span>
                    <NumericCadInput
                      value={draft.plateCount ?? 9}
                      minValid={4}
                      maxValid={24}
                      integer
                      unit="块"
                      ariaLabel="构造板块数量"
                      testId="seed-plate-count-input"
                      sliderMin={4}
                      sliderMax={24}
                      sliderStep={1}
                      className="w-full"
                      onChangeValue={(v) => setDraft((p) => ({ ...p, plateCount: v }))}
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-emerald-300">地幔对流强度</span>
                    <NumericCadInput
                      value={draft.mantleConvection ?? 1.0}
                      minValid={0}
                      maxValid={3}
                      unit="×"
                      ariaLabel="地幔对流强度"
                      testId="seed-mantle-conv-input"
                      sliderMin={0.1}
                      sliderMax={3.0}
                      sliderStep={0.05}
                      className="w-full"
                      onChangeValue={(v) => setDraft((p) => ({ ...p, mantleConvection: v }))}
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-emerald-300">早期轰击密度</span>
                    <NumericCadInput
                      value={draft.bombardmentIntensity ?? 1.0}
                      minValid={0}
                      maxValid={3}
                      unit="×"
                      ariaLabel="早期轰击密度"
                      testId="seed-bombardment-input"
                      sliderMin={0}
                      sliderMax={3.0}
                      sliderStep={0.05}
                      className="w-full"
                      onChangeValue={(v) => setDraft((p) => ({ ...p, bombardmentIntensity: v }))}
                    />
                  </label>
                </>
              )}

              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-slate-400">初始水体倍率</span>
                <NumericCadInput
                  value={draft.waterFill}
                  minValid={0}
                  unit="x"
                  ariaLabel="初始水体倍率"
                  testId="seed-water-input"
                  sliderMin={0}
                  sliderMax={3}
                  sliderStep={0.05}
                  className="w-full"
                  onChangeValue={(v) => setDraft((p) => ({ ...p, waterFill: v }))}
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-slate-400">大陆起伏幅度</span>
                <NumericCadInput
                  value={draft.continentAmp}
                  ariaLabel="大陆起伏幅度"
                  testId="seed-continent-input"
                  sliderMin={0}
                  sliderMax={8}
                  sliderStep={0.1}
                  className="w-full"
                  onChangeValue={(v) => setDraft((p) => ({ ...p, continentAmp: v }))}
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-slate-400">山脊造山幅度</span>
                <NumericCadInput
                  value={draft.ridgeAmp}
                  ariaLabel="山脊造山幅度"
                  testId="seed-ridge-amp-input"
                  sliderMin={0}
                  sliderMax={8}
                  sliderStep={0.1}
                  className="w-full"
                  onChangeValue={(v) => setDraft((p) => ({ ...p, ridgeAmp: v }))}
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-slate-400">
                  {activeGenMode === 'geodynamic' ? '汇水河谷侵蚀系数' : '山脉噪声频率'}
                </span>
                <NumericCadInput
                  value={draft.ridgeFreq}
                  ariaLabel="河谷或山脉频率"
                  testId="seed-ridge-freq-input"
                  sliderMin={0.4}
                  sliderMax={10}
                  sliderStep={0.1}
                  className="w-full"
                  onChangeValue={(v) => setDraft((p) => ({ ...p, ridgeFreq: v }))}
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-slate-400">陨石坑数量</span>
                <NumericCadInput
                  value={draft.craterCount}
                  minValid={0}
                  integer
                  unit="个"
                  ariaLabel="陨石坑数量"
                  testId="seed-crater-count-input"
                  sliderMin={0}
                  sliderMax={48}
                  sliderStep={1}
                  className="w-full"
                  onChangeValue={(v) => setDraft((p) => ({ ...p, craterCount: v }))}
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-slate-400">陨石坑深度</span>
                <NumericCadInput
                  value={draft.craterDepth}
                  unit="m"
                  ariaLabel="陨石坑深度"
                  testId="seed-crater-depth-input"
                  sliderMin={0}
                  sliderMax={12}
                  sliderStep={0.1}
                  className="w-full"
                  onChangeValue={(v) => setDraft((p) => ({ ...p, craterDepth: v }))}
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-slate-400">断层溶洞孔隙率</span>
                <NumericCadInput
                  value={draft.caveDensity}
                  minValid={0}
                  unit="x"
                  ariaLabel="断层溶洞孔隙率"
                  testId="seed-cave-input"
                  sliderMin={0}
                  sliderMax={3}
                  sliderStep={0.05}
                  className="w-full"
                  onChangeValue={(v) => setDraft((p) => ({ ...p, caveDensity: v }))}
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-slate-400">晶矿脉丰度</span>
                <NumericCadInput
                  value={draft.crystalRichness}
                  ariaLabel="晶矿脉丰度"
                  testId="seed-crystal-input"
                  sliderMin={0}
                  sliderMax={3}
                  sliderStep={0.05}
                  className="w-full"
                  onChangeValue={(v) =>
                    setDraft((p) => ({ ...p, crystalRichness: v }))
                  }
                />
              </label>

              <div className="col-span-2 sm:col-span-3 flex items-center justify-between pt-2 border-t border-slate-800/80">
                <span className="text-[11px] text-slate-300">
                  天然岩石拱桥地标 · 体素网格自动缩放至 ±{(draft.radius * 1.54).toFixed(2)}m
                </span>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() =>
                    setDraft((p) => ({ ...p, hasArch: !p.hasArch }))
                  }
                  className={`h-7 px-2.5 rounded-xs border text-[11px] cursor-pointer ${
                    draft.hasArch
                      ? 'border-emerald-400 bg-emerald-950/50 text-emerald-200'
                      : 'border-slate-700 bg-[#050810] text-slate-400'
                  }`}
                >
                  拱桥地标: {draft.hasArch ? '开启' : '关闭'}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                tabIndex={-1}
                data-testid="apply-seed-btn"
                onClick={() => {
                  let targetCfg = draft;
                  const trimmedCode = codeInput.trim();
                  if (trimmedCode && trimmedCode !== encodeSeedCode(draft)) {
                    const decoded = decodeSeedCode(trimmedCode);
                    if (!decoded) {
                      setStatusMsg('复合种子编码格式无效 (支持 TS4|..., TS3|..., TS2|... 或 TS1-...)');
                      return;
                    }
                    targetCfg = decoded;
                    setDraft(decoded);
                    setSeedText(String(decoded.seed));
                  }
                  onGenerateWithSeed(targetCfg);
                  setStatusMsg(`已按种子 #${targetCfg.seed} (R=${targetCfg.radius}m) 生成星球`);
                }}
                className="flex-1 h-8 rounded-xs bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-semibold text-xs cursor-pointer transition-colors"
              >
                应用参数并生成星球
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => {
                  setDraft({ ...DEFAULT_SEED_CONFIG });
                  setSeedText(String(DEFAULT_SEED_CONFIG.seed));
                }}
                className="h-8 px-3 rounded-xs border border-slate-700 hover:border-slate-500 text-xs text-slate-300 cursor-pointer"
              >
                恢复默认
              </button>
            </div>
          </div>

          {/* Right: IndexedDB Persistence & Save Slots */}
          <div className="lg:col-span-5 flex flex-col gap-2.5 border-t lg:border-t-0 lg:border-l border-slate-800 pt-3 lg:pt-0 lg:pl-4">
            <div className="flex items-center justify-between">
              <span className="font-display font-semibold text-xs text-white">
                体素持久化存档 (IndexedDB)
              </span>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => onToggleAutoSave(!autoSaveEnabled)}
                className={`h-6 px-2 rounded-xs border text-[10px] cursor-pointer ${
                  autoSaveEnabled
                    ? 'border-emerald-400/70 bg-emerald-950/50 text-emerald-200'
                    : 'border-slate-700 bg-[#0d1322] text-slate-400'
                }`}
              >
                自动保存: {autoSaveEnabled ? '开' : '关'}
              </button>
            </div>

            <div className="flex gap-1.5">
              <input
                type="text"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                placeholder="输入存档名称..."
                className="flex-1 min-w-0 h-7 rounded-xs border border-slate-700 bg-[#050810] px-2.5 text-xs text-white focus:border-sky-400 focus:outline-none"
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => void handleQuickSave()}
                className="h-7 px-3 rounded-xs bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer shrink-0 transition-colors"
              >
                保存当前星球
              </button>
            </div>

            {statusMsg && (
              <div className="rounded-xs border border-sky-500/40 bg-sky-950/40 px-2.5 py-1.5 text-[11px] text-sky-200">
                {statusMsg}
              </div>
            )}

            <div className="flex-1 min-h-[180px] max-h-[320px] overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 content-start pr-1">
              {saves.length === 0 ? (
                <div className="col-span-full rounded-xs border border-slate-800 bg-[#0d1322] p-4 text-[11px] text-slate-400 text-center">
                  暂无本地存档。点击「保存当前星球」即可把完整体素网格与流体粒子持久化存储。
                </div>
              ) : (
                saves.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-xs border border-slate-800 bg-[#0d1322] p-2 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        {s.isAutosave ? '自动存档 · ' : ''}
                        {s.name}
                      </div>
                      <div className="font-mono-tabular text-[10px] text-slate-400 mt-0.5">
                        #{s.seed} · R={s.radius}m · 水={s.waterParticles}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {new Date(s.updatedAt).toLocaleString('zh-CN')}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => {
                          void onLoadSlot(s.id).then(() =>
                            setStatusMsg(`已加载「${s.name}」`),
                          );
                        }}
                        className="h-6 px-2 rounded-xs border border-sky-500/60 hover:bg-sky-500/20 text-[11px] text-sky-200 cursor-pointer"
                      >
                        加载
                      </button>
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => void onDeleteSlot(s.id)}
                        className="h-6 px-2 rounded-xs border border-slate-700 hover:border-rose-500/70 text-[11px] text-slate-400 hover:text-rose-300 cursor-pointer"
                      >
                        删除
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
