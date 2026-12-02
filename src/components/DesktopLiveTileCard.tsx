import React, { useEffect, useMemo, useState } from 'react';
import {
  Axis3d,
  BookOpen,
  Check,
  Clock,
  Copy,
  Cpu,
  Dices,
  Droplets,
  ExternalLink,
  Footprints,
  KeyRound,
  LayoutGrid,
  Maximize2,
  Pencil,
  Play,
  Sliders,
  Star,
  Trash2,
  Wind,
} from 'lucide-react';
import { formatPlayerScaleLabel } from '../engine/cameraMath';
import {
  LOCOMOTION_MODES,
  PlayerLocomotionMode,
  UiLayoutMode,
} from '../engine/locomotion';
import { BackendDiagnosticInfo } from '../engine/perfMonitor';
import { PlanetSaveSummary } from '../engine/persistence';
import { RenderQualityPreset } from '../engine/renderQuality';
import {
  clampTileSpan,
  computeTilePlanetPreview,
  PlanetTileItem,
} from '../engine/seedTiles';
import {
  decodeSeedCode,
  DEFAULT_SEED_CONFIG,
  encodeSeedCode,
  PlanetSeedConfig,
} from '../engine/voxelPlanet';
import { AppUpdateControl } from './AppUpdateControl';
import { OfflineIndicator } from './OfflineIndicator';
import { PWAInstallButton } from './PWAInstallButton';

export const PlanetPreviewDisc: React.FC<{
  config: PlanetSeedConfig;
  size?: number;
}> = ({ config, size = 56 }) => {
  const preview = useMemo(() => computeTilePlanetPreview(config), [config]);
  const clipId = useMemo(
    () =>
      `planet-clip-${Math.abs(config.seed)}-${Math.round(config.radius * 10)}-${Math.round(config.waterFill * 100)}-${size}`,
    [config.radius, config.seed, config.waterFill, size],
  );

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className="shrink-0"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="32" cy="32" r="22" />
        </clipPath>
        <radialGradient id={`${clipId}-shade`} cx="35%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="65%" stopColor="#050810" stopOpacity="0.0" />
          <stop offset="100%" stopColor="#02040a" stopOpacity="0.65" />
        </radialGradient>
      </defs>

      <circle
        cx="32"
        cy="32"
        r="24.5"
        fill="none"
        stroke={preview.atmoColor}
        strokeWidth="1.2"
        strokeOpacity="0.42"
      />

      {config.hasArch && (
        <path
          d="M 43 13 A 9 9 0 0 1 51 22"
          fill="none"
          stroke="#cbd5e1"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      )}

      <g clipPath={`url(#${clipId})`}>
        <circle cx="32" cy="32" r="22" fill={preview.landColor} />

        {preview.waterOpacity > 0.02 && (
          <>
            <ellipse
              cx={26 + preview.continentShiftX * 0.4}
              cy={34 + preview.continentShiftY * 0.3}
              rx={16 * Math.min(1.2, 0.5 + config.waterFill * 0.35)}
              ry={12 * Math.min(1.2, 0.5 + config.waterFill * 0.3)}
              fill={preview.oceanColor}
              opacity={preview.waterOpacity}
            />
            <ellipse
              cx={42 - preview.continentShiftX * 0.3}
              cy={24 - preview.continentShiftY * 0.25}
              rx="11"
              ry="8"
              fill={preview.oceanColor}
              opacity={preview.waterOpacity * 0.9}
            />
          </>
        )}

        <path
          d={`M 10 ${32 + preview.continentShiftY * 0.4} Q 28 ${18 - config.ridgeAmp * 1.6}, 54 ${35 - preview.continentShiftY * 0.4}`}
          fill="none"
          stroke={preview.ridgeColor}
          strokeWidth={Math.min(6, Math.max(1.5, config.ridgeAmp * 1.15))}
          strokeLinecap="round"
          opacity="0.72"
        />

        <ellipse cx="32" cy="11" rx="15" ry="5" fill="#e0f2fe" opacity={preview.iceOpacity} />
        <ellipse cx="32" cy="53" rx="14" ry="4.5" fill="#e0f2fe" opacity={preview.iceOpacity * 0.85} />

        {preview.craters.map((cr, idx) => (
          <circle
            key={idx}
            cx={cr.cx}
            cy={cr.cy}
            r={cr.r}
            fill="#090d18"
            fillOpacity="0.35"
            stroke="#94a3b8"
            strokeOpacity="0.45"
            strokeWidth="0.9"
          />
        ))}

        {config.crystalRichness > 0.45 && (
          <circle cx="24" cy="40" r="1.8" fill={preview.crystalGlow} opacity="0.85" />
        )}

        <circle cx="32" cy="32" r="22" fill={`url(#${clipId}-shade)`} />
      </g>
    </svg>
  );
};

function fmtVoxelCount(v: number): string {
  if (v >= 1e8) return `${Number((v / 1e8).toFixed(1))}亿`;
  if (v >= 1e6) return `${Number((v / 1e6).toFixed(1))}M`;
  if (v >= 1000) return `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k`;
  return String(Math.round(v));
}

export interface DesktopLiveTileCardProps {
  tile: PlanetTileItem;
  maxCols: number;
  unitPx: number;
  gapPx: number;
  isSelected: boolean;
  isDragging: boolean;
  isDragTarget: boolean;
  isEditingLayout: boolean;
  isRenaming: boolean;
  isGenerating: boolean;
  canDelete: boolean;
  selectedPlanetConfig: PlanetSeedConfig;
  selectedLaunchUrl: string;
  saves: PlanetSaveSummary[];
  backendInfo?: BackendDiagnosticInfo;
  uiLayoutMode: UiLayoutMode;
  locomotionMode: PlayerLocomotionMode;
  gravityScale: number;
  playerScale: number;
  qualityTier: RenderQualityPreset;
  iconOnlyMode?: boolean;
  onSelect: () => void;
  onLaunchPlanet: (cfg: PlanetSeedConfig, openCompanion?: boolean) => void;
  onUpdateSelectedPlanetConfig: (partial: Partial<PlanetSeedConfig>) => void;
  onUpdateTile: (updater: (t: PlanetTileItem) => PlanetTileItem) => void;
  onStartRename: () => void;
  onStopRename: () => void;
  onTogglePin: () => void;
  onClone: () => void;
  onDelete: () => void;
  onCycleSize: () => void;
  onLoadSaveSlot: (slotId: string) => void;
  onChangeUiLayoutMode?: (mode: UiLayoutMode) => void;
  onChangeLocomotionMode?: (mode: PlayerLocomotionMode) => void;
  onChangeGravityScale?: (g: number) => void;
  onChangePlayerScale?: (scale: number) => void;
  onChangeQualityTier?: (tier: RenderQualityPreset) => void;
  onPointerDragStart: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerResizeStart: (e: React.PointerEvent<HTMLButtonElement>) => void;
  resizePreviewSpan?: { colSpan: number; rowSpan: number } | null;
}

export const DesktopLiveTileCard: React.FC<DesktopLiveTileCardProps> = ({
  tile,
  maxCols,
  unitPx,
  isSelected,
  isDragging,
  isDragTarget,
  isEditingLayout,
  isRenaming,
  isGenerating,
  canDelete,
  selectedPlanetConfig,
  selectedLaunchUrl,
  saves,
  backendInfo,
  uiLayoutMode,
  locomotionMode,
  gravityScale,
  playerScale,
  qualityTier,
  iconOnlyMode = false,
  onSelect,
  onLaunchPlanet,
  onUpdateSelectedPlanetConfig,
  onUpdateTile,
  onStartRename,
  onStopRename,
  onTogglePin,
  onClone,
  onDelete,
  onCycleSize,
  onLoadSaveSlot,
  onChangeUiLayoutMode,
  onChangeLocomotionMode,
  onChangeGravityScale,
  onChangePlayerScale,
  onChangeQualityTier,
  onPointerDragStart,
  onPointerResizeStart,
  resizePreviewSpan,
}) => {
  const kind = tile.kind ?? 'planet';
  const rawSpan = resizePreviewSpan ?? {
    colSpan: tile.colSpan ?? 2,
    rowSpan: tile.rowSpan ?? 2,
  };
  const { colSpan, rowSpan } = clampTileSpan(rawSpan.colSpan, rawSpan.rowSpan, maxCols);
  const isMini = colSpan === 1 && rowSpan === 1;
  const isWide = colSpan >= 3;
  const isHorizontalStrip = colSpan >= 2 && rowSpan === 1;

  // Interactive widget internal state
  const [diceConfig, setDiceConfig] = useState<PlanetSeedConfig>(() => ({
    ...DEFAULT_SEED_CONFIG,
    seed: 420815,
    waterFill: 0.92,
    ridgeAmp: 2.3,
  }));
  const [nowClock, setNowClock] = useState(() => new Date());
  const [ts3Text, setTs3Text] = useState(() => encodeSeedCode(selectedPlanetConfig));
  const [ts3Copied, setTs3Copied] = useState(false);

  useEffect(() => {
    if (kind !== 'saves_clock') return;
    const id = window.setInterval(() => setNowClock(new Date()), 15000);
    return () => window.clearInterval(id);
  }, [kind]);

  useEffect(() => {
    if (kind === 'ts3_codec') {
      setTs3Text(encodeSeedCode(selectedPlanetConfig));
    }
  }, [kind, selectedPlanetConfig]);

  const rollRandomPlanet = () => {
    const seed = Math.floor(100000 + Math.random() * 899999);
    const radius = [8, 13, 18, 26, 40][seed % 5];
    const waterFill = Number((((seed % 18) / 10) + 0.15).toFixed(2));
    const ridgeAmp = Number((1.1 + ((seed >> 4) % 24) / 10).toFixed(1));
    const craterCount = (seed >> 8) % 18;
    const crystalRichness = Number((0.2 + ((seed >> 11) % 12) / 10).toFixed(2));
    const nextCfg: PlanetSeedConfig = {
      ...DEFAULT_SEED_CONFIG,
      seed,
      radius,
      waterFill,
      ridgeAmp,
      craterCount,
      crystalRichness,
      hasArch: seed % 3 === 0,
    };
    setDiceConfig(nextCfg);
  };

  const tileTitleLine = (
    <div className="flex items-center justify-between gap-1 min-w-0">
      {isRenaming ? (
        <input
          type="text"
          autoFocus
          data-no-drag="true"
          value={tile.title}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => {
            const v = e.target.value;
            onUpdateTile((t) => ({ ...t, title: v }));
          }}
          onBlur={onStopRename}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === 'Escape') onStopRename();
          }}
          className="w-full h-5 rounded-xs border border-sky-400 bg-[#050810] px-1 text-[11px] font-semibold text-white focus:outline-none"
        />
      ) : (
        <span className="font-display text-xs font-semibold text-white truncate">
          {tile.title || '未命名磁贴'}
        </span>
      )}
      {tile.pinned && (
        <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
      )}
    </div>
  );

  const renderTileBody = () => {
    if (kind === 'planet') {
      if (isMini) {
        return (
          <div className="h-full flex flex-col items-center justify-between py-0.5 text-center">
            <PlanetPreviewDisc
              config={tile.config}
              size={Math.max(32, Math.round(unitPx * 0.48))}
            />
            <span className="text-[10px] font-semibold text-white truncate w-full leading-tight">
              {tile.title}
            </span>
          </div>
        );
      }

      if (isHorizontalStrip) {
        return (
          <div className="h-full flex items-center gap-2 min-w-0">
            <PlanetPreviewDisc config={tile.config} size={Math.min(48, Math.round(unitPx * 0.54))} />
            <div className="flex-1 min-w-0">
              {tileTitleLine}
              <div className="font-mono-tabular text-[10px] text-sky-300/90 truncate">
                #{tile.config.seed} · R={tile.config.radius}m · {fmtVoxelCount(tile.config.voxelRadius)}块
              </div>
            </div>
            <button
              type="button"
              data-no-drag="true"
              disabled={isGenerating}
              onClick={(e) => {
                e.stopPropagation();
                onLaunchPlanet(tile.config);
              }}
              aria-label={`生成并进入 ${tile.title}`}
              className={`h-7 ${iconOnlyMode ? 'w-7 px-0 justify-center' : 'px-2'} rounded-xs bg-sky-500/90 hover:bg-sky-400 text-slate-950 font-semibold text-[10px] flex items-center gap-1 shrink-0 cursor-pointer`}
              title="直接生成并进入此星球"
            >
              <Play className="w-3 h-3" />
              {!iconOnlyMode && <span>进入</span>}
            </button>
          </div>
        );
      }

      const discSize = isWide
        ? Math.min(68, Math.round(unitPx * 0.72))
        : Math.min(54, Math.round(unitPx * 0.58));

      return (
        <div className="h-full flex flex-col justify-between min-w-0">
          <div className="flex items-start gap-2 min-w-0">
            <PlanetPreviewDisc config={tile.config} size={discSize} />
            <div className="flex-1 min-w-0">
              {tileTitleLine}
              <div className="font-mono-tabular text-[10px] text-sky-300/90 mt-0.5 truncate">
                #{tile.config.seed} · R={tile.config.radius}m
              </div>
              <div className="font-mono-tabular text-[10px] text-slate-400 truncate">
                {fmtVoxelCount(tile.config.voxelRadius)}块 · 水{Math.round(tile.config.waterFill * 100)}%
              </div>
              {isWide && (
                <p className="text-[10.5px] text-slate-300/90 mt-1 line-clamp-2 leading-snug">
                  {tile.notes}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-slate-800/75 text-[10px] font-mono-tabular">
            <span className="text-slate-400 truncate">
              坑{tile.config.craterCount} · {tile.config.hasArch ? '岩拱' : '无拱'}
            </span>
            <button
              type="button"
              data-no-drag="true"
              disabled={isGenerating}
              onClick={(e) => {
                e.stopPropagation();
                onLaunchPlanet(tile.config);
              }}
              title="生成并进入此星球"
              aria-label={`进入 ${tile.title}`}
              className={`h-6 ${iconOnlyMode ? 'w-6 px-0 justify-center' : 'px-2'} rounded-xs bg-sky-500/90 hover:bg-sky-400 text-slate-950 font-semibold text-[10px] flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap`}
            >
              <Play className="w-2.5 h-2.5" />
              {!iconOnlyMode && <span>进入</span>}
            </button>
          </div>
        </div>
      );
    }

    if (kind === 'dice') {
      if (isMini) {
        return (
          <button
            type="button"
            data-no-drag="true"
            onClick={(e) => {
              e.stopPropagation();
              rollRandomPlanet();
            }}
            className="w-full h-full flex flex-col items-center justify-center gap-1 text-cyan-200 cursor-pointer"
          >
            <Dices className="w-5 h-5 text-cyan-400" />
            <span className="text-[10px] font-medium">随机星</span>
          </button>
        );
      }

      return (
        <div className="h-full flex flex-col justify-between min-w-0">
          {tileTitleLine}
          <div className="flex items-center gap-2 min-w-0">
            <PlanetPreviewDisc config={diceConfig} size={42} />
            <div className="min-w-0 font-mono-tabular text-[10px] leading-snug">
              <div className="text-cyan-300 truncate">#{diceConfig.seed}</div>
              <div className="text-slate-400 truncate">
                R={diceConfig.radius}m · 水{Math.round(diceConfig.waterFill * 100)}%
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1 pt-1 border-t border-slate-800/75">
            <button
              type="button"
              data-no-drag="true"
              onClick={(e) => {
                e.stopPropagation();
                rollRandomPlanet();
              }}
              title="随机生成星球种子"
              aria-label="随机生成星球种子"
              className="h-6 px-1.5 rounded-xs border border-cyan-500/50 bg-cyan-950/50 hover:bg-cyan-900/60 text-[10px] text-cyan-200 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Dices className="w-3 h-3" />
              {!iconOnlyMode && <span>摇一摇</span>}
            </button>
            <button
              type="button"
              data-no-drag="true"
              disabled={isGenerating}
              onClick={(e) => {
                e.stopPropagation();
                onLaunchPlanet(diceConfig);
              }}
              title="生成此随机星球并进入"
              aria-label="启程"
              className="h-6 px-1.5 rounded-xs bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-[10px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3 h-3" />
              {!iconOnlyMode && <span>启程</span>}
            </button>
          </div>
        </div>
      );
    }

    if (kind === 'saves_clock') {
      const hh = String(nowClock.getHours()).padStart(2, '0');
      const mm = String(nowClock.getMinutes()).padStart(2, '0');
      const latest = saves[0];
      if (isMini) {
        return (
          <div className="h-full flex flex-col items-center justify-center text-center font-mono-tabular">
            <div className="text-sm font-bold text-white">
              {hh}:{mm}
            </div>
            <div className="text-[9.5px] text-emerald-300">存档 {saves.length}</div>
          </div>
        );
      }

      return (
        <div className="h-full flex flex-col justify-between min-w-0">
          <div className="flex items-center justify-between gap-1">
            {tileTitleLine}
            <Clock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          </div>
          <div className="flex items-baseline justify-between gap-2 font-mono-tabular">
            <span className="text-xl font-bold text-white leading-none">
              {hh}:{mm}
            </span>
            <span className="text-[10px] text-emerald-300 truncate">
              存档 {saves.length} 份
            </span>
          </div>
          {latest ? (
            <button
              type="button"
              data-no-drag="true"
              disabled={isGenerating}
              onClick={(e) => {
                e.stopPropagation();
                onLoadSaveSlot(latest.id);
              }}
              className="h-6 px-2 rounded-xs bg-emerald-500/90 hover:bg-emerald-400 text-slate-950 font-semibold text-[10px] truncate cursor-pointer text-center"
            >
              续玩: {latest.name}
            </button>
          ) : (
            <div className="text-[10px] text-slate-400 truncate">
              暂无本地存档 · 进入世界可自动保存
            </div>
          )}
        </div>
      );
    }

    if (kind === 'scale_gravity') {
      if (isMini || isHorizontalStrip) {
        return (
          <div className="h-full flex items-center justify-between gap-2 min-w-0">
            <div className="min-w-0">
              {tileTitleLine}
              <div className="font-mono-tabular text-[10px] text-sky-300 truncate">
                {formatPlayerScaleLabel(playerScale)}× · {gravityScale}g
              </div>
            </div>
            <Sliders className="w-4 h-4 text-sky-400 shrink-0" />
          </div>
        );
      }
      return (
        <div className="h-full flex flex-col justify-between min-w-0">
          {tileTitleLine}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono-tabular">
              <span>初始角色比例</span>
              <span className="text-cyan-300">{formatPlayerScaleLabel(playerScale)}×</span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {[
                { l: '10⁻⁷×', v: 1e-7 },
                { l: '0.35×', v: 0.35 },
                { l: '10³×', v: 1000 },
                { l: '10⁶×', v: 1e6 },
              ].map((s) => {
                const active =
                  Math.abs(
                    Math.log10(Math.max(1e-12, playerScale)) - Math.log10(s.v),
                  ) < 0.09;
                return (
                  <button
                    key={s.l}
                    type="button"
                    data-no-drag="true"
                    onClick={(e) => {
                      e.stopPropagation();
                      onChangePlayerScale?.(s.v);
                    }}
                    className={`h-6 rounded-xs border font-mono-tabular text-[9.5px] cursor-pointer ${
                      active
                        ? 'border-cyan-400 bg-cyan-950/80 text-white'
                        : 'border-slate-800 bg-[#070b15] text-slate-400 hover:text-white'
                    }`}
                  >
                    {s.l}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono-tabular">
              <span>行星引力</span>
              <span className="text-sky-300">{gravityScale}g</span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {[
                { l: '0g失重', v: 0 },
                { l: '0.16g', v: 0.16 },
                { l: '1.0g', v: 1.0 },
                { l: '2.5g', v: 2.5 },
              ].map((g) => (
                <button
                  key={g.l}
                  type="button"
                  data-no-drag="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    onChangeGravityScale?.(g.v);
                  }}
                  className={`h-6 rounded-xs border font-mono-tabular text-[9.5px] cursor-pointer ${
                    Math.abs(gravityScale - g.v) < 0.03
                      ? 'border-sky-400 bg-sky-950/80 text-white'
                      : 'border-slate-800 bg-[#070b15] text-slate-400 hover:text-white'
                  }`}
                >
                  {g.l}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (kind === 'theme_loco') {
      if (isMini) {
        return (
          <button
            type="button"
            data-no-drag="true"
            onClick={(e) => {
              e.stopPropagation();
              onChangeUiLayoutMode?.(uiLayoutMode === 'spore' ? 'workstation' : 'spore');
            }}
            className="w-full h-full flex flex-col items-center justify-center gap-1 cursor-pointer"
          >
            <LayoutGrid className="w-4 h-4 text-purple-300" />
            <span className="text-[10px] text-white">
              {uiLayoutMode === 'spore' ? 'Spore' : '工作台'}
            </span>
          </button>
        );
      }
      return (
        <div className="h-full flex flex-col justify-between min-w-0">
          {tileTitleLine}
          <div className="grid grid-cols-2 gap-1">
            {(
              [
                { id: 'workstation', label: '工作台' },
                { id: 'spore', label: 'SporeHUD' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                data-no-drag="true"
                onClick={(e) => {
                  e.stopPropagation();
                  onChangeUiLayoutMode?.(mode.id);
                }}
                className={`h-6 rounded-xs border text-[10px] cursor-pointer ${
                  uiLayoutMode === mode.id
                    ? 'border-purple-400 bg-purple-950/75 text-white'
                    : 'border-slate-800 bg-[#070b15] text-slate-400 hover:text-white'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-1">
            {LOCOMOTION_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                data-no-drag="true"
                onClick={(e) => {
                  e.stopPropagation();
                  onChangeLocomotionMode?.(m.id);
                }}
                className={`h-7 px-1 rounded-xs border text-[9px] flex flex-col items-center justify-center cursor-pointer ${
                  locomotionMode === m.id
                    ? 'border-cyan-400 bg-cyan-950/75 text-white'
                    : 'border-slate-800 bg-[#070b15] text-slate-400 hover:text-white'
                }`}
              >
                {m.id === 'walk_jetpack' ? (
                  <Footprints className="w-2.5 h-2.5" />
                ) : m.id === 'vector_flight' ? (
                  <Wind className="w-2.5 h-2.5" />
                ) : (
                  <Axis3d className="w-2.5 h-2.5" />
                )}
                <span className="truncate max-w-full">{m.shortLabel}</span>
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (kind === 'thermal_hydro') {
      if (isMini || isHorizontalStrip) {
        return (
          <div className="h-full flex items-center justify-between gap-2 min-w-0">
            <div className="min-w-0">
              {tileTitleLine}
              <div className="font-mono-tabular text-[10px] text-amber-300 truncate">
                水{Math.round(selectedPlanetConfig.waterFill * 100)}% · {fmtVoxelCount(selectedPlanetConfig.voxelRadius)}块
              </div>
            </div>
            <Droplets className="w-4 h-4 text-amber-400 shrink-0" />
          </div>
        );
      }
      return (
        <div className="h-full flex flex-col justify-between min-w-0">
          {tileTitleLine}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono-tabular">
              <span>当前星球初始海洋</span>
              <span className="text-sky-300">
                {Math.round(selectedPlanetConfig.waterFill * 100)}%
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {[
                { l: '干旱0%', v: 0 },
                { l: '海盆85%', v: 0.85 },
                { l: '深海1.5×', v: 1.5 },
                { l: '全水2.4×', v: 2.4 },
              ].map((w) => (
                <button
                  key={w.l}
                  type="button"
                  data-no-drag="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateSelectedPlanetConfig({ waterFill: w.v });
                  }}
                  className={`h-6 rounded-xs border text-[9.5px] font-mono-tabular cursor-pointer ${
                    Math.abs(selectedPlanetConfig.waterFill - w.v) < 0.08
                      ? 'border-amber-400 bg-amber-950/70 text-amber-100'
                      : 'border-slate-800 bg-[#070b15] text-slate-400 hover:text-white'
                  }`}
                >
                  {w.l}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono-tabular">
              <span>体素阶梯</span>
              <span className="text-amber-300">{fmtVoxelCount(selectedPlanetConfig.voxelRadius)}块</span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {[18, 64, 512, 500000000].map((res) => (
                <button
                  key={res}
                  type="button"
                  data-no-drag="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateSelectedPlanetConfig({ voxelRadius: res });
                  }}
                  className={`h-6 rounded-xs border text-[9.5px] font-mono-tabular cursor-pointer ${
                    Math.round(selectedPlanetConfig.voxelRadius) === res
                      ? 'border-sky-400 bg-sky-950/75 text-sky-200'
                      : 'border-slate-800 bg-[#070b15] text-slate-400 hover:text-white'
                  }`}
                >
                  {fmtVoxelCount(res)}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (kind === 'companion') {
      return (
        <div className="h-full flex items-center justify-between gap-2 min-w-0">
          <div className="min-w-0">
            {tileTitleLine}
            {!isMini && (
              <div className="text-[10px] text-rose-200/80 truncate">
                护眼安全锁 · 科普绘本
              </div>
            )}
          </div>
          <button
            type="button"
            data-no-drag="true"
            data-testid="tile-companion-enter-btn"
            disabled={isGenerating}
            onClick={(e) => {
              e.stopPropagation();
              onLaunchPlanet(selectedPlanetConfig, true);
            }}
            title="进入亲子陪娃探索舱"
            aria-label="进入亲子陪娃探索舱"
            className={`h-7 ${iconOnlyMode || isMini ? 'w-7 px-0 justify-center' : 'px-2'} rounded-xs border border-amber-400/70 bg-amber-950/60 hover:bg-amber-900/70 text-[10px] text-amber-100 flex items-center gap-1 shrink-0 cursor-pointer`}
          >
            <BookOpen className="w-3 h-3 text-amber-300" />
            {!isMini && !iconOnlyMode && <span>进入</span>}
          </button>
        </div>
      );
    }

    if (kind === 'gpu_quality') {
      const tiers: ReadonlyArray<{ id: RenderQualityPreset; label: string }> = [
        { id: 'performance', label: '性能' },
        { id: 'balanced', label: '均衡' },
        { id: 'high', label: '高画质' },
        { id: 'cinematic', label: '光追' },
      ];
      return (
        <div className="h-full flex flex-col justify-between gap-1 min-w-0">
          <div className="flex items-center justify-between gap-1 min-w-0">
            <div className="min-w-0 flex items-center gap-1">
              <Cpu className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="font-mono-tabular text-[10.5px] font-semibold text-emerald-300 truncate">
                {backendInfo?.isDowngraded
                  ? 'WebGL2 降级'
                  : backendInfo?.backend ?? 'WebGPU'}
              </span>
            </div>
          </div>
          {!isMini && (
            <div className="grid grid-cols-4 gap-0.5">
              {tiers.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  data-no-drag="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    onChangeQualityTier?.(t.id);
                  }}
                  className={`h-6 rounded-xs border text-[9px] cursor-pointer ${
                    qualityTier === t.id
                      ? 'border-emerald-400 bg-emerald-950/75 text-white'
                      : 'border-slate-800 bg-[#070b15] text-slate-400 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (kind === 'ts3_codec') {
      return (
        <div className="h-full flex flex-col justify-between gap-1 min-w-0">
          <div className="flex items-center justify-between gap-1">
            {tileTitleLine}
            <KeyRound className="w-3 h-3 text-sky-400 shrink-0" />
          </div>
          {!isMini && (
            <div className="flex items-center gap-1">
              <input
                type="text"
                data-no-drag="true"
                value={ts3Text}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => setTs3Text(e.target.value)}
                className="flex-1 min-w-0 h-6 rounded-xs border border-slate-700 bg-[#050810] px-1.5 text-[10px] font-mono-tabular text-sky-300"
              />
              <button
                type="button"
                data-no-drag="true"
                title="应用 TS3 种子编码"
                aria-label="应用 TS3 种子编码"
                onClick={(e) => {
                  e.stopPropagation();
                  const decoded = decodeSeedCode(ts3Text);
                  if (decoded) onUpdateSelectedPlanetConfig(decoded);
                }}
                className="h-6 px-1.5 rounded-xs border border-slate-700 bg-[#0d1322] text-[9.5px] text-slate-200 flex items-center justify-center gap-0.5 cursor-pointer shrink-0"
              >
                <Check className="w-3 h-3 text-sky-400" />
                {!iconOnlyMode && <span>应用</span>}
              </button>
              <button
                type="button"
                data-no-drag="true"
                onClick={(e) => {
                  e.stopPropagation();
                  void navigator.clipboard?.writeText(ts3Text);
                  setTs3Copied(true);
                  window.setTimeout(() => setTs3Copied(false), 1200);
                }}
                className="h-6 w-6 rounded-xs border border-slate-700 bg-[#0d1322] flex items-center justify-center text-slate-300 cursor-pointer shrink-0"
                title="复制编码"
                aria-label="复制编码"
              >
                {ts3Copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
          )}
        </div>
      );
    }

    if (kind === 'pwa_update') {
      return (
        <div className="h-full flex flex-col justify-between gap-1 min-w-0">
          {tileTitleLine}
          <div className="grid grid-cols-3 gap-1" data-no-drag="true" onClick={(e) => e.stopPropagation()}>
            <OfflineIndicator iconOnly={iconOnlyMode} />
            <AppUpdateControl compact iconOnly={iconOnlyMode} launchUrl={selectedLaunchUrl} />
            <PWAInstallButton compact iconOnly={iconOnlyMode} launchUrl={selectedLaunchUrl} />
          </div>
        </div>
      );
    }

    // new_tab
    return (
      <a
        href={selectedLaunchUrl}
        target="_blank"
        rel="noopener noreferrer"
        data-no-drag="true"
        title="在新标签页打开当前星球"
        aria-label="在新标签页打开当前星球"
        onClick={(e) => e.stopPropagation()}
        className="h-full flex flex-col items-center justify-center gap-1 text-center text-slate-200 hover:text-sky-300"
      >
        <ExternalLink className="w-4 h-4 text-sky-400" />
        {!iconOnlyMode && (
          <span className="text-[10px] font-medium truncate w-full">新标签页</span>
        )}
      </a>
    );
  };

  return (
    <div
      data-testid={`seed-tile-${tile.id}`}
      data-tile-id={tile.id}
      onPointerDown={onPointerDragStart}
      onClick={onSelect}
      onDoubleClick={() => {
        if (kind === 'planet') onLaunchPlanet(tile.config);
      }}
      style={{
        gridColumn: `span ${colSpan} / span ${colSpan}`,
        gridRow: `span ${rowSpan} / span ${rowSpan}`,
        borderTopWidth: '2px',
        borderTopColor: tile.accent,
        touchAction: 'none',
      }}
      className={`group relative rounded-xs border bg-[#0a101d]/92 p-2.5 select-none overflow-hidden transition-[transform,opacity,border-color] duration-150 cursor-grab active:cursor-grabbing ${
        isDragging
          ? 'opacity-45 scale-[0.97] border-cyan-400'
          : isDragTarget
            ? 'border-amber-400 ring-2 ring-amber-400/40 bg-[#10192d]'
            : isSelected
              ? 'border-sky-400 ring-1 ring-sky-400/35 bg-[#0e172a]'
              : 'border-slate-800 hover:border-slate-600'
      }`}
    >
      {renderTileBody()}

      {/* Top-Right Hover / Edit Tile Toolbar (Size Cycle, Rename, Pin, Clone, Delete) */}
      <div
        data-no-drag="true"
        onClick={(e) => e.stopPropagation()}
        className={`absolute top-1 right-1 z-10 flex items-center gap-0.5 rounded-xs border border-slate-700/80 bg-[#050810]/92 px-1 py-0.5 transition-opacity ${
          isEditingLayout || isSelected
            ? 'opacity-100'
            : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
        }`}
      >
        <button
          type="button"
          data-no-drag="true"
          data-testid={`tile-size-${tile.id}`}
          title="切换磁贴宽高尺寸（也可拖曳右下角自由拉拽）"
          onClick={onCycleSize}
          className="h-4 px-1 rounded-xs text-[9px] font-mono-tabular text-cyan-300 hover:bg-slate-800 cursor-pointer"
        >
          {colSpan}×{rowSpan}
        </button>

        {kind === 'planet' && (
          <button
            type="button"
            data-no-drag="true"
            title="重命名磁贴"
            data-testid={`tile-rename-${tile.id}`}
            onClick={onStartRename}
            className="w-4 h-4 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
          >
            <Pencil className="w-2.5 h-2.5" />
          </button>
        )}

        <button
          type="button"
          data-no-drag="true"
          title={tile.pinned ? '取消收藏' : '收藏磁贴'}
          data-testid={`tile-pin-${tile.id}`}
          onClick={onTogglePin}
          className={`w-4 h-4 flex items-center justify-center cursor-pointer ${
            tile.pinned ? 'text-amber-400' : 'text-slate-400 hover:text-amber-300'
          }`}
        >
          <Star className="w-2.5 h-2.5" />
        </button>

        {kind === 'planet' && (
          <button
            type="button"
            data-no-drag="true"
            title="复制拓展为新磁贴"
            data-testid={`tile-clone-${tile.id}`}
            onClick={onClone}
            className="w-4 h-4 flex items-center justify-center text-slate-400 hover:text-sky-300 cursor-pointer"
          >
            <Copy className="w-2.5 h-2.5" />
          </button>
        )}

        {canDelete && (
          <button
            type="button"
            data-no-drag="true"
            title="移除磁贴"
            data-testid={`tile-delete-${tile.id}`}
            onClick={onDelete}
            className="w-4 h-4 flex items-center justify-center text-slate-500 hover:text-rose-300 cursor-pointer"
          >
            <Trash2 className="w-2.5 h-2.5" />
          </button>
        )}
      </div>

      {/* Bottom-Right Drag-to-Resize Handle */}
      <button
        type="button"
        data-no-drag="true"
        data-testid={`tile-resize-${tile.id}`}
        aria-label={`拖拽调整 ${tile.title} 磁贴大小`}
        title="按住斜向拖拽自由调整磁贴宽度和高度"
        onPointerDown={(e) => {
          e.stopPropagation();
          onPointerResizeStart(e);
        }}
        className={`absolute bottom-0.5 right-0.5 z-10 w-4 h-4 flex items-end justify-end p-0.5 cursor-nwse-resize text-slate-500 hover:text-cyan-300 transition-opacity ${
          isEditingLayout || isSelected
            ? 'opacity-90'
            : 'opacity-0 group-hover:opacity-80'
        }`}
      >
        <Maximize2 className="w-2.5 h-2.5 rotate-90" />
      </button>

      {/* Live Resize Dimension Badge while actively dragging corner */}
      {resizePreviewSpan && (
        <div className="absolute inset-0 z-20 pointer-events-none bg-cyan-950/45 border-2 border-cyan-400 flex items-center justify-center">
          <span className="px-2 py-0.5 rounded-xs bg-[#050810] border border-cyan-400 font-mono-tabular text-xs font-bold text-cyan-200">
            {colSpan} × {rowSpan}
          </span>
        </div>
      )}
    </div>
  );
};
