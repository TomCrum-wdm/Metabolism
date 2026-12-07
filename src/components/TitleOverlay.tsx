import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  EyeOff,
  Grid,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Move,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  RotateCcw,
  Save,
  Share2,
  Shuffle,
  SlidersHorizontal,
  Star,
  Trash2,
} from 'lucide-react';
import { FullscreenRuntimeMode } from '../engine/browserAdapt';
import { PlayerLocomotionMode, UiLayoutMode } from '../engine/locomotion';
import { BackendDiagnosticInfo } from '../engine/perfMonitor';
import {
  buildNewTabLaunchUrl,
  loadStoredPrefs,
  PlanetSaveSummary,
  saveStoredPrefs,
} from '../engine/persistence';
import { RenderQualityPreset } from '../engine/renderQuality';
import {
  clampTileSpan,
  computeTileBoardColumns,
  createCustomSeedTile,
  createFeatureTile,
  cycleTileSizeSpan,
  DesktopTileKind,
  FEATURE_TILE_TEMPLATES,
  loadSeedTiles,
  PlanetTileItem,
  reorderDesktopTiles,
  resetStarterTiles,
  saveSeedTiles,
  TILE_ACCENT_PALETTE,
  TILE_SPAN_PRESETS,
} from '../engine/seedTiles';
import {
  decodeSeedCode,
  DEFAULT_SEED_CONFIG,
  encodeSeedCode,
  hashSeedString,
  PlanetSeedConfig,
} from '../engine/voxelPlanet';
import { AppUpdateControl } from './AppUpdateControl';
import {
  DesktopLiveTileCard,
  PlanetPreviewDisc,
} from './DesktopLiveTileCard';
import { NumericCadInput } from './NumericCadInput';
import { OfflineIndicator } from './OfflineIndicator';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleOverlayProps {
  saves: PlanetSaveSummary[];
  initialSeedConfig?: PlanetSeedConfig;
  isGenerating: boolean;
  backendInfo?: BackendDiagnosticInfo;
  uiLayoutMode?: UiLayoutMode;
  locomotionMode?: PlayerLocomotionMode;
  gravityScale?: number;
  playerScale?: number;
  qualityTier?: RenderQualityPreset;
  iconOnlyMode?: boolean;
  fullscreenMode?: FullscreenRuntimeMode;
  onGenerateAndEnter: (seedConfig: PlanetSeedConfig, openCompanion?: boolean) => void;
  onLoadSaveSlot: (slotId: string) => void;
  onDeleteSaveSlot: (slotId: string) => void;
  onChangeUiLayoutMode?: (mode: UiLayoutMode) => void;
  onChangeLocomotionMode?: (mode: PlayerLocomotionMode) => void;
  onChangeGravityScale?: (g: number) => void;
  onChangePlayerScale?: (scale: number) => void;
  onChangeQualityTier?: (tier: RenderQualityPreset) => void;
  onToggleIconOnlyMode?: () => void;
  onToggleFullscreen?: () => void;
  onOpenShare?: () => void;
}

type TileTab = 'all' | 'pinned' | 'widgets' | 'saves';

const TILE_UNIT_STORAGE_KEY = 'terrasphere_tile_unit_px_v1';

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  saves,
  initialSeedConfig,
  isGenerating,
  backendInfo,
  uiLayoutMode: propUiLayoutMode,
  locomotionMode: propLocomotionMode,
  gravityScale: propGravityScale,
  playerScale: propPlayerScale,
  qualityTier: propQualityTier,
  iconOnlyMode: propIconOnlyMode,
  fullscreenMode = 'off',
  onGenerateAndEnter,
  onLoadSaveSlot,
  onDeleteSaveSlot,
  onChangeUiLayoutMode,
  onChangeLocomotionMode,
  onChangeGravityScale,
  onChangePlayerScale,
  onChangeQualityTier,
  onToggleIconOnlyMode,
  onToggleFullscreen,
  onOpenShare,
}) => {
  const [tiles, setTiles] = useState<PlanetTileItem[]>(() => {
    const loaded = loadSeedTiles();
    if (initialSeedConfig) {
      const code = encodeSeedCode(initialSeedConfig);
      const match = loaded.find(
        (t) => (t.kind ?? 'planet') === 'planet' && encodeSeedCode(t.config) === code,
      );
      if (!match) {
        const injected = createCustomSeedTile(
          initialSeedConfig,
          `链接方案 #${initialSeedConfig.seed}`,
          '来自 URL 种子参数，可直接编辑与保存',
        );
        return [injected, ...loaded];
      }
    }
    return loaded;
  });

  const [selectedId, setSelectedId] = useState<string>(() => tiles[0]?.id ?? '');
  const [lastPlanetId, setLastPlanetId] = useState<string>(() => {
    const firstPlanet = tiles.find((t) => (t.kind ?? 'planet') === 'planet');
    return firstPlanet?.id ?? tiles[0]?.id ?? '';
  });
  const [activeTab, setActiveTab] = useState<TileTab>('all');
  const [inlineRenameId, setInlineRenameId] = useState<string | null>(null);
  const [isEditingLayout, setIsEditingLayout] = useState(false);
  const [widgetMenuOpen, setWidgetMenuOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [seedText, setSeedText] = useState<string>('');
  const [codeInput, setCodeInput] = useState<string>('');
  const [codeNotice, setCodeNotice] = useState<string | null>(null);

  // Local fallback prefs if rendered standalone without App props
  const [localPrefs, setLocalPrefs] = useState(() => loadStoredPrefs());
  const uiLayoutMode: UiLayoutMode = propUiLayoutMode ?? localPrefs.uiLayoutMode ?? 'workstation';
  const locomotionMode: PlayerLocomotionMode =
    propLocomotionMode ?? localPrefs.locomotionMode ?? 'walk_jetpack';
  const gravityScale = propGravityScale ?? localPrefs.gravityScale ?? 1.0;
  const playerScale = propPlayerScale ?? localPrefs.playerScale ?? 1.0;
  const qualityTier: RenderQualityPreset = propQualityTier ?? 'high';
  const iconOnlyMode = propIconOnlyMode ?? localPrefs.iconOnlyMode ?? false;

  const handleToggleIconOnly = () => {
    setLocalPrefs((p) => {
      const next = { ...p, iconOnlyMode: !(p.iconOnlyMode ?? false) };
      saveStoredPrefs(next);
      return next;
    });
    onToggleIconOnlyMode?.();
  };

  const handleUiLayoutChange = (mode: UiLayoutMode) => {
    setLocalPrefs((p) => {
      const next = { ...p, uiLayoutMode: mode };
      saveStoredPrefs(next);
      return next;
    });
    onChangeUiLayoutMode?.(mode);
  };

  const handleLocomotionChange = (mode: PlayerLocomotionMode) => {
    setLocalPrefs((p) => {
      const next = { ...p, locomotionMode: mode };
      saveStoredPrefs(next);
      return next;
    });
    onChangeLocomotionMode?.(mode);
  };

  const handleGravityChange = (g: number) => {
    setLocalPrefs((p) => {
      const next = { ...p, gravityScale: g };
      saveStoredPrefs(next);
      return next;
    });
    onChangeGravityScale?.(g);
  };

  const handlePlayerScaleChange = (s: number) => {
    setLocalPrefs((p) => {
      const next = { ...p, playerScale: s };
      saveStoredPrefs(next);
      return next;
    });
    onChangePlayerScale?.(s);
  };

  // Global Metro base tile size preference (bounds tile widths cleanly in landscape & portrait)
  const [tileUnitPref, setTileUnitPref] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(TILE_UNIT_STORAGE_KEY));
      if (Number.isFinite(saved) && saved >= 64 && saved <= 116) return saved;
    } catch {
      // ignore
    }
    return 84;
  });

  useEffect(() => {
    try {
      localStorage.setItem(TILE_UNIT_STORAGE_KEY, String(tileUnitPref));
    } catch {
      // ignore
    }
  }, [tileUnitPref]);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const [boardWidth, setBoardWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? Math.max(320, window.innerWidth - 400) : 780,
  );

  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const updateWidth = () => {
      const w = el.clientWidth;
      if (w > 0) setBoardWidth(w);
    };
    updateWidth();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, [inspectorOpen, activeTab]);

  const gapPx = 8;
  const { unitPx, cols } = useMemo(
    () => computeTileBoardColumns(boardWidth, tileUnitPref, gapPx),
    [boardWidth, tileUnitPref],
  );
  const maxCols = Math.min(4, cols);

  // Persist tile board layout + configs
  useEffect(() => {
    saveSeedTiles(tiles);
  }, [tiles]);

  const selectedTile = useMemo(
    () => tiles.find((t) => t.id === selectedId) ?? tiles[0] ?? null,
    [selectedId, tiles],
  );

  const activePlanetTile = useMemo(() => {
    if (selectedTile && (selectedTile.kind ?? 'planet') === 'planet') {
      return selectedTile;
    }
    return (
      tiles.find((t) => t.id === lastPlanetId && (t.kind ?? 'planet') === 'planet') ??
      tiles.find((t) => (t.kind ?? 'planet') === 'planet') ??
      selectedTile
    );
  }, [lastPlanetId, selectedTile, tiles]);

  const selectTile = (tile: PlanetTileItem) => {
    setSelectedId(tile.id);
    if ((tile.kind ?? 'planet') === 'planet') {
      setLastPlanetId(tile.id);
    }
  };

  useEffect(() => {
    if (!activePlanetTile) return;
    setSeedText(String(activePlanetTile.config.seed));
    setCodeInput(encodeSeedCode(activePlanetTile.config));
    setCodeNotice(null);
  }, [activePlanetTile?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!activePlanetTile) return;
    setCodeInput(encodeSeedCode(activePlanetTile.config));
  }, [activePlanetTile?.config]); // eslint-disable-line react-hooks/exhaustive-deps

  const updateTileById = (
    targetId: string,
    updater: (tile: PlanetTileItem) => PlanetTileItem,
  ) => {
    setTiles((prev) =>
      prev.map((t) =>
        t.id === targetId ? { ...updater(t), updatedAt: Date.now() } : t,
      ),
    );
  };

  const updateSelectedTile = (updater: (tile: PlanetTileItem) => PlanetTileItem) => {
    if (!selectedTile) return;
    updateTileById(selectedTile.id, updater);
  };

  const updateActivePlanetConfig = (partial: Partial<PlanetSeedConfig>) => {
    if (!activePlanetTile) return;
    updateTileById(activePlanetTile.id, (tile) => ({
      ...tile,
      config: { ...tile.config, ...partial },
    }));
  };

  // Drag-and-drop reordering & Corner drag-to-resize state (pointer events work reliably inside iframes + touch)
  const [dragState, setDragState] = useState<{
    tileId: string;
    overId: string | null;
  } | null>(null);
  const [resizePreview, setResizePreview] = useState<{
    tileId: string;
    colSpan: number;
    rowSpan: number;
  } | null>(null);

  const lastSwapTimeRef = useRef(0);

  const handlePointerDragStart = (
    tile: PlanetTileItem,
    e: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (
      target?.closest(
        'button, input, select, textarea, a, [data-no-drag="true"]',
      )
    ) {
      return;
    }

    const startX = e.clientX;
    const startY = e.clientY;
    let activeDrag = false;
    let currentOverId: string | null = null;

    const onMove = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
      if (!activeDrag) {
        if (dist < 6) return;
        activeDrag = true;
        setDragState({ tileId: tile.id, overId: null });
      }
      const hits = document.elementsFromPoint(ev.clientX, ev.clientY);
      const hitEl = hits.find((el) =>
        el instanceof HTMLElement && Boolean(el.dataset.tileId),
      ) as HTMLElement | undefined;
      const overId = hitEl?.dataset.tileId ?? null;
      if (overId && overId !== tile.id && overId !== currentOverId) {
        const now = performance.now();
        currentOverId = overId;
        setDragState({ tileId: tile.id, overId });
        if (now - lastSwapTimeRef.current >= 140) {
          lastSwapTimeRef.current = now;
          setTiles((prev) => reorderDesktopTiles(prev, tile.id, overId));
        }
      } else if (!overId && currentOverId !== null) {
        currentOverId = null;
        setDragState({ tileId: tile.id, overId: null });
      }
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (activeDrag && currentOverId && currentOverId !== tile.id) {
        setTiles((prev) => reorderDesktopTiles(prev, tile.id, currentOverId!));
      }
      setDragState(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const handlePointerResizeStart = (
    tile: PlanetTileItem,
    e: React.PointerEvent<HTMLButtonElement>,
  ) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const baseSpan = clampTileSpan(tile.colSpan ?? 2, tile.rowSpan ?? 2, maxCols);
    let latestSpan = baseSpan;

    setResizePreview({ tileId: tile.id, ...baseSpan });

    const onMove = (ev: PointerEvent) => {
      const step = unitPx + gapPx;
      const dCols = Math.round((ev.clientX - startX) / step);
      const dRows = Math.round((ev.clientY - startY) / step);
      latestSpan = clampTileSpan(
        baseSpan.colSpan + dCols,
        baseSpan.rowSpan + dRows,
        maxCols,
      );
      setResizePreview({ tileId: tile.id, ...latestSpan });
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      setResizePreview(null);
      updateTileById(tile.id, (t) => ({
        ...t,
        colSpan: latestSpan.colSpan,
        rowSpan: latestSpan.rowSpan,
      }));
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const handleAddTile = () => {
    const newTile = createCustomSeedTile(
      activePlanetTile
        ? {
            ...activePlanetTile.config,
            seed: Math.floor(100000 + Math.random() * 899999),
          }
        : undefined,
    );
    setTiles((prev) => [...prev, newTile]);
    selectTile(newTile);
    if (activeTab === 'saves' || activeTab === 'widgets') {
      setActiveTab('all');
    }
  };

  const handleAddFeatureTile = (kind: Exclude<DesktopTileKind, 'planet'>) => {
    const created = createFeatureTile(kind);
    setTiles((prev) => [...prev, created]);
    selectTile(created);
    setWidgetMenuOpen(false);
    if (activeTab === 'saves') {
      setActiveTab('all');
    }
  };

  const handleDuplicateTile = (source: PlanetTileItem) => {
    const clone = createCustomSeedTile(
      { ...source.config },
      `${source.title} · 副本`,
      source.notes,
      source.accent,
      source.colSpan ?? 2,
      source.rowSpan ?? 2,
    );
    setTiles((prev) => {
      const idx = prev.findIndex((t) => t.id === source.id);
      if (idx === -1) return [...prev, clone];
      const next = [...prev];
      next.splice(idx + 1, 0, clone);
      return next;
    });
    selectTile(clone);
  };

  const handleTogglePin = (id: string) => {
    setTiles((prev) =>
      prev.map((t) => (t.id === id ? { ...t, pinned: !t.pinned } : t)),
    );
  };

  const handleDeleteTile = (id: string) => {
    setTiles((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((t) => t.id !== id);
      if (selectedId === id) {
        setSelectedId(next[0]?.id ?? '');
      }
      return next;
    });
  };

  const handleResetPresets = () => {
    const fresh = resetStarterTiles();
    setTiles(fresh);
    setSelectedId(fresh[0]?.id ?? '');
    const p = fresh.find((t) => (t.kind ?? 'planet') === 'planet');
    if (p) setLastPlanetId(p.id);
    setActiveTab('all');
  };

  const handleApplyCode = () => {
    const decoded = decodeSeedCode(codeInput);
    if (!decoded) {
      setCodeNotice('种子编码无效（支持 TS3|... / TS2|... / TS1-...）');
      return;
    }
    updateActivePlanetConfig(decoded);
    setSeedText(String(decoded.seed));
    setCodeNotice('已将编码参数写入当前星球磁贴');
  };

  const handleRandomSeed = () => {
    const nextSeed = Math.floor(100000 + Math.random() * 899999);
    setSeedText(String(nextSeed));
    updateActivePlanetConfig({ seed: nextSeed });
  };

  const filteredTiles = useMemo(() => {
    if (activeTab === 'pinned') return tiles.filter((t) => t.pinned);
    if (activeTab === 'widgets') {
      return tiles.filter((t) => (t.kind ?? 'planet') !== 'planet');
    }
    return tiles;
  }, [activeTab, tiles]);

  const planetConfigForLaunch = activePlanetTile?.config ?? DEFAULT_SEED_CONFIG;

  const selectedLaunchUrl = useMemo(
    () => buildNewTabLaunchUrl(planetConfigForLaunch),
    [planetConfigForLaunch],
  );

  const latestSave = saves[0];

  return (
    <div
      data-testid="title-launcher"
      className="fixed inset-0 z-20 flex flex-col bg-[#050810]/78 backdrop-blur-[2px] text-slate-200 overflow-hidden"
    >
      {/* Subtle CAD coordinate grid */}
      <div
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(56,189,248,0.09) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.09) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      {/* Top Engineering & Metro Desktop Command Strip */}
      <header className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-3 md:px-5 py-2.5 border-b border-slate-800/90 bg-[#090d18]/94">
        {/* Left: Brand & Backend */}
        <div className="flex items-center gap-2.5 min-w-0">
          <svg
            viewBox="0 0 56 56"
            className="w-7 h-7 shrink-0"
            aria-hidden="true"
          >
            <circle
              cx="28"
              cy="28"
              r="18"
              fill="#0c192c"
              stroke="#38bdf8"
              strokeWidth="2"
            />
            <path
              d="M12 24 C19 18, 28 21, 35 16 C40 13, 44 17, 45 22"
              fill="none"
              stroke="#34d399"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <ellipse
              cx="28"
              cy="28"
              rx="25"
              ry="8"
              transform="rotate(-22 28 28)"
              fill="none"
              stroke="#f97316"
              strokeWidth="1.6"
              strokeDasharray="4 3"
            />
          </svg>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-base md:text-lg font-bold tracking-tight text-white leading-none">
                TerraSphere Start
              </h1>
              {backendInfo && (
                <span
                  data-testid="title-backend-badge"
                  title={backendInfo.downgradeReason || backendInfo.adapterLabel}
                  className={`px-1.5 py-0.5 rounded-xs border text-[10px] font-mono-tabular font-semibold inline-flex items-center gap-1 ${
                    backendInfo.isDowngraded
                      ? backendInfo.downgradeSeverity === 'critical'
                        ? 'border-rose-500/80 bg-rose-950/70 text-rose-200'
                        : 'border-amber-500/80 bg-amber-950/70 text-amber-200'
                      : backendInfo.downgradeSeverity === 'warn'
                        ? 'border-amber-500/70 bg-amber-950/60 text-amber-200'
                        : 'border-emerald-500/50 bg-emerald-950/50 text-emerald-300'
                  }`}
                >
                  {(backendInfo.isDowngraded || backendInfo.downgradeSeverity !== 'none') && (
                    <AlertTriangle className="w-3 h-3 shrink-0" />
                  )}
                  <span>
                    {backendInfo.isDowngraded
                      ? 'WebGL2 降级'
                      : backendInfo.isSoftwareRenderer
                        ? 'WebGPU 软光栅'
                        : backendInfo.backend}
                  </span>
                </span>
              )}
            </div>
            <p className="text-[10.5px] text-slate-400 font-mono-tabular mt-0.5 truncate hidden sm:block">
              动态磁贴桌面 · 按住磁贴随意拖拽排布 · 拖拽右下角自由缩放磁贴宽高
            </p>
          </div>
        </div>

        {/* Center: Tabs & Tile Desktop Arrangement Tools (Compact Grid Groups) */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="grid grid-cols-4 gap-1">
            {(
              [
                {
                  id: 'all',
                  label: `全部 (${tiles.length})`,
                  count: tiles.length,
                  icon: <Grid className="w-3 h-3 shrink-0" />,
                },
                {
                  id: 'pinned',
                  label: `收藏 (${tiles.filter((t) => t.pinned).length})`,
                  count: tiles.filter((t) => t.pinned).length,
                  icon: <Star className="w-3 h-3 shrink-0" />,
                },
                {
                  id: 'widgets',
                  label: `功能 (${tiles.filter((t) => (t.kind ?? 'planet') !== 'planet').length})`,
                  count: tiles.filter((t) => (t.kind ?? 'planet') !== 'planet').length,
                  icon: <LayoutGrid className="w-3 h-3 shrink-0" />,
                },
                {
                  id: 'saves',
                  label: `存档 (${saves.length})`,
                  count: saves.length,
                  icon: <Save className="w-3 h-3 shrink-0" />,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-testid={`tile-tab-${tab.id}`}
                title={tab.label}
                aria-label={tab.label}
                onClick={() => setActiveTab(tab.id)}
                className={`h-7 px-2 rounded-xs border text-[11px] font-medium whitespace-nowrap flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                  activeTab === tab.id
                    ? 'border-sky-400 bg-sky-950/70 text-sky-200'
                    : 'border-slate-800 bg-[#0d1322] text-slate-400 hover:text-white'
                }`}
              >
                {iconOnlyMode ? (
                  <>
                    {tab.icon}
                    <span className="font-mono-tabular text-[10px]">{tab.count}</span>
                  </>
                ) : (
                  <span>{tab.label}</span>
                )}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-4 gap-1">
            <button
              type="button"
              data-testid="add-seed-tile-top-btn"
              title="新建星球磁贴"
              aria-label="新建星球磁贴"
              onClick={handleAddTile}
              className={`h-7 ${iconOnlyMode ? 'w-7 px-0 justify-center' : 'px-2'} rounded-xs border border-emerald-500/60 bg-emerald-950/40 hover:bg-emerald-900/50 text-emerald-200 text-[11px] font-medium flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors`}
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              {!iconOnlyMode && <span>新建星球</span>}
            </button>

            {/* Add Feature Live Tile Popover */}
            <div className="relative">
              <button
                type="button"
                data-testid="add-feature-tile-btn"
                title="添加功能磁贴"
                aria-label="添加功能磁贴"
                onClick={() => setWidgetMenuOpen((v) => !v)}
                className={`h-7 ${iconOnlyMode ? 'w-7 px-0 justify-center' : 'px-2'} rounded-xs border text-[11px] font-medium flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  widgetMenuOpen
                    ? 'border-cyan-400 bg-cyan-950/70 text-cyan-100'
                    : 'border-cyan-500/50 bg-[#0d1322] hover:border-cyan-400 text-cyan-200'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                {!iconOnlyMode && <span>加功能贴</span>}
              </button>

              {widgetMenuOpen && (
                <div
                  data-testid="feature-tile-menu"
                  className="absolute left-0 top-8 z-40 w-64 rounded-xs border border-slate-700 bg-[#090d18]/98 shadow-2xl p-1.5 space-y-1"
                >
                  <div className="px-1.5 py-1 text-[10px] font-mono-tabular text-slate-400 border-b border-slate-800 flex items-center justify-between">
                    <span>选择功能磁贴添加到桌面</span>
                    <button
                      type="button"
                      onClick={() => setWidgetMenuOpen(false)}
                      className="text-slate-500 hover:text-white cursor-pointer"
                    >
                      关闭
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto grid grid-cols-2 gap-1 pr-0.5">
                    {FEATURE_TILE_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.kind}
                        type="button"
                        data-testid={`add-widget-${tpl.kind}`}
                        onClick={() => handleAddFeatureTile(tpl.kind)}
                        className="w-full text-left px-1.5 py-1.5 rounded-xs border border-slate-800/90 hover:border-cyan-400/70 bg-[#0d1322] hover:bg-[#11192e] transition-colors cursor-pointer"
                        style={{ borderLeftWidth: '2px', borderLeftColor: tpl.accent }}
                      >
                        <div className="flex items-center justify-between text-[10.5px] font-semibold text-white">
                          <span className="truncate">{tpl.title}</span>
                          <span className="font-mono-tabular text-[9px] text-cyan-300 shrink-0">
                            {tpl.colSpan}×{tpl.rowSpan}
                          </span>
                        </div>
                        <div className="text-[9.5px] text-slate-400 truncate">
                          {tpl.notes}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              data-testid="toggle-edit-layout-btn"
              onClick={() => setIsEditingLayout((v) => !v)}
              title="常驻显示所有磁贴尺寸切换按钮与右下角拖拽缩放手柄"
              aria-label="整理桌面"
              className={`h-7 ${iconOnlyMode ? 'w-7 px-0 justify-center' : 'px-2'} rounded-xs border text-[11px] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isEditingLayout
                  ? 'border-amber-400 bg-amber-950/60 text-amber-200'
                  : 'border-slate-800 bg-[#0d1322] text-slate-300 hover:border-slate-600'
              }`}
            >
              <Move className="w-3 h-3 shrink-0" />
              {!iconOnlyMode && <span>{isEditingLayout ? '完成排布' : '整理桌面'}</span>}
            </button>

            <button
              type="button"
              data-testid="reset-desktop-tiles-btn"
              onClick={handleResetPresets}
              title="恢复内置初始磁贴与默认桌面排列"
              aria-label="重置桌面"
              className={`h-7 ${iconOnlyMode ? 'w-7 px-0 justify-center' : 'px-2'} rounded-xs border border-slate-800 bg-[#0d1322] hover:border-slate-600 text-slate-400 hover:text-slate-200 text-[11px] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors`}
            >
              <RotateCcw className="w-3 h-3 shrink-0" />
              {!iconOnlyMode && <span className="hidden md:inline">重置桌面</span>}
            </button>
          </div>

          {/* Bounded Tile Unit Width Slider */}
          <label
            title="全局调节磁贴基准单元宽度（始终保持多列紧凑排布，横屏不撑满）"
            className="hidden sm:flex items-center gap-1.5 h-7 px-2 rounded-xs border border-slate-800 bg-[#0d1322] text-[10.5px] text-slate-300"
          >
            <Grid className="w-3 h-3 text-sky-400 shrink-0" />
            {!iconOnlyMode && <span>宽</span>}
            <input
              type="range"
              aria-label="磁贴基准单元宽度"
              data-testid="tile-unit-width-slider"
              min={64}
              max={116}
              step={4}
              value={tileUnitPref}
              onChange={(e) => setTileUnitPref(Number(e.target.value))}
              className="w-16 accent-sky-400 cursor-pointer"
            />
            <span className="font-mono-tabular text-[10px] text-sky-300 w-7 text-right">
              {unitPx}
            </span>
          </label>
        </div>

        {/* Right: Quick System / Companion / Icon-Only / Inspector Drawer Toggle */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="hidden xl:flex items-center gap-1">
            <OfflineIndicator iconOnly={iconOnlyMode} />
            <AppUpdateControl compact iconOnly={iconOnlyMode} launchUrl={selectedLaunchUrl} />
            <PWAInstallButton compact iconOnly={iconOnlyMode} launchUrl={selectedLaunchUrl} />
          </div>

          <button
            type="button"
            data-testid="title-enter-companion-btn"
            disabled={isGenerating}
            title="陪娃模式"
            aria-label="陪娃模式"
            onClick={() => onGenerateAndEnter(planetConfigForLaunch, true)}
            className={`h-7 ${iconOnlyMode ? 'w-7 px-0 justify-center' : 'px-2'} rounded-xs border border-amber-500/70 bg-amber-950/55 hover:bg-amber-900/65 text-[11px] font-medium text-amber-100 transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer`}
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            {!iconOnlyMode && <span>陪娃模式</span>}
          </button>

          {onOpenShare && (
            <button
              type="button"
              data-testid="title-share-btn"
              onClick={onOpenShare}
              title="智能分享链接 / 复制安装链接"
              aria-label="智能分享链接"
              className={`h-7 ${iconOnlyMode ? 'w-7 px-0 justify-center' : 'px-2'} rounded-xs border border-sky-500/65 bg-sky-950/55 hover:bg-sky-900/65 text-[11px] font-medium text-sky-100 transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer`}
            >
              <Share2 className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              {!iconOnlyMode && <span>分享</span>}
            </button>
          )}

          {onToggleFullscreen && (
            <button
              type="button"
              data-testid="title-fullscreen-btn"
              onClick={onToggleFullscreen}
              title={
                fullscreenMode !== 'off'
                  ? `退出全屏 (${fullscreenMode === 'software' ? '软件强制全屏' : '原生全屏'})`
                  : '强制全屏沉浸视口'
              }
              aria-label={fullscreenMode !== 'off' ? '退出全屏' : '强制全屏'}
              className={`h-7 ${iconOnlyMode ? 'w-7 px-0 justify-center' : 'px-2'} rounded-xs border text-[11px] font-medium transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                fullscreenMode !== 'off'
                  ? 'border-emerald-400 bg-emerald-950/70 text-emerald-100'
                  : 'border-slate-700/90 bg-[#0d1322] text-slate-200 hover:border-emerald-400/80'
              }`}
            >
              {fullscreenMode !== 'off' ? (
                <Minimize2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              )}
              {!iconOnlyMode && <span>{fullscreenMode !== 'off' ? '退全屏' : '全屏'}</span>}
            </button>
          )}

          <a
            href={selectedLaunchUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="在新标签页打开"
            aria-label="在新标签页打开"
            className={`hidden sm:flex h-7 ${iconOnlyMode ? 'w-7 px-0 justify-center' : 'px-2'} rounded-xs border border-slate-700/90 bg-[#0d1322] hover:border-sky-400/80 text-[11px] font-medium text-slate-200 hover:text-white transition-colors items-center gap-1 whitespace-nowrap shrink-0`}
          >
            <ExternalLink className="w-3 h-3 text-sky-400 shrink-0" />
            {!iconOnlyMode && <span>新标签页</span>}
          </a>

          <button
            type="button"
            data-testid="title-icon-only-btn"
            onClick={handleToggleIconOnly}
            title={iconOnlyMode ? '切回图标+文字模式 [F8]' : '无字仅图标模式 [F8]'}
            aria-label={iconOnlyMode ? '切回图标+文字模式' : '无字仅图标模式'}
            className={`h-7 ${iconOnlyMode ? 'w-7 px-0 justify-center' : 'px-2'} rounded-xs border text-[11px] font-medium flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              iconOnlyMode
                ? 'border-cyan-400 bg-cyan-950/75 text-cyan-200'
                : 'border-slate-700 bg-[#0d1322] text-slate-300 hover:text-white'
            }`}
          >
            {iconOnlyMode ? (
              <Eye className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            ) : (
              <EyeOff className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            )}
            {!iconOnlyMode && <span>无字模式</span>}
          </button>

          <button
            type="button"
            data-testid="toggle-title-inspector-btn"
            title={inspectorOpen ? '收起参数台' : '展开参数台'}
            aria-label={inspectorOpen ? '收起参数台' : '展开参数台'}
            onClick={() => setInspectorOpen((v) => !v)}
            className={`h-7 ${iconOnlyMode ? 'w-7 px-0 justify-center' : 'px-2'} rounded-xs border text-[11px] font-medium flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              inspectorOpen
                ? 'border-sky-400/80 bg-sky-950/60 text-sky-200'
                : 'border-slate-700 bg-[#0d1322] text-slate-300 hover:text-white'
            }`}
          >
            {inspectorOpen ? (
              <PanelRightClose className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <PanelRightOpen className="w-3.5 h-3.5 shrink-0" />
            )}
            {!iconOnlyMode && <span>{inspectorOpen ? '收起参数台' : '展开参数台'}</span>}
          </button>
        </div>
      </header>

      {backendInfo && (backendInfo.isDowngraded || backendInfo.downgradeSeverity !== 'none') && (
        <div
          data-testid="title-downgrade-warning"
          role="alert"
          className={`relative z-10 px-4 py-1 border-b text-[11px] font-mono-tabular flex flex-wrap items-center gap-2 ${
            backendInfo.downgradeSeverity === 'critical'
              ? 'border-rose-500/70 bg-rose-950/60 text-rose-100'
              : 'border-amber-500/70 bg-amber-950/50 text-amber-100'
          }`}
        >
          <AlertTriangle
            className={`w-3.5 h-3.5 shrink-0 ${
              backendInfo.downgradeSeverity === 'critical' ? 'text-rose-400' : 'text-amber-400'
            }`}
          />
          <span className="font-semibold">
            {backendInfo.isDowngraded
              ? '警告：当前图形后端已从 WebGPU 降级至 WebGL2'
              : '警告：当前 WebGPU 运行在兼容/软光栅模式'}
          </span>
          <span className="text-[10px] opacity-90">{backendInfo.downgradeReason}</span>
          <span className="ml-auto text-[10px] opacity-80">
            适配器: {backendInfo.adapterLabel}
          </span>
        </div>
      )}

      {/* Main Content: Wide Windows Start Metro Desktop + Collapsible Side Inspector */}
      <div className="relative z-10 flex-1 min-h-0 w-full px-3 md:px-5 py-3 flex flex-col lg:flex-row gap-3 overflow-hidden">
        {/* Left / Main: Dense Metro Tile Desktop */}
        <section
          ref={boardRef}
          data-testid="desktop-tile-board"
          className="flex-1 min-w-0 min-h-0 overflow-y-auto overflow-x-hidden pr-1"
        >
          {activeTab === 'saves' ? (
            <div
              className="grid gap-2.5 pb-4"
              style={{
                gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 280px))',
              }}
            >
              {saves.length === 0 ? (
                <div className="col-span-full rounded-xs border border-slate-800 bg-[#090d18]/90 p-8 text-center text-xs text-slate-400">
                  暂无 IndexedDB 本地存档。选择磁贴生成世界后，可随时自动或手动保存地形进度。
                </div>
              ) : (
                saves.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-xs border border-slate-800 bg-[#090d18]/92 border-t-2 border-t-emerald-400 p-3 flex flex-col justify-between gap-2.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-semibold text-white truncate">
                          {s.isAutosave ? '自动 · ' : ''}
                          {s.name}
                        </span>
                        <span className="font-mono-tabular text-[10px] text-emerald-300 shrink-0">
                          #{s.seed}
                        </span>
                      </div>
                      <div className="font-mono-tabular text-[11px] text-slate-400 mt-1">
                        R₀={s.radius}m · 流体={s.waterParticles}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        {new Date(s.updatedAt).toLocaleString('zh-CN')}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1 border-t border-slate-800/80">
                      <button
                        type="button"
                        disabled={isGenerating}
                        onClick={() => onLoadSaveSlot(s.id)}
                        className="flex-1 h-7 rounded-xs bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold text-xs whitespace-nowrap cursor-pointer"
                      >
                        载入进入
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSaveSlot(s.id)}
                        className="h-7 px-2 rounded-xs border border-slate-700 hover:border-rose-500/70 text-slate-400 hover:text-rose-300 text-xs cursor-pointer"
                        aria-label={`删除存档 ${s.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="space-y-2 pb-4">
              {/* Mobile unit-width strip */}
              <div className="flex sm:hidden items-center justify-between gap-2 px-1 text-[10.5px] text-slate-400">
                <span>拖动磁贴重排 · 拖右下角调整宽高 ({cols}列)</span>
                <input
                  type="range"
                  aria-label="移动端磁贴基准宽度"
                  min={64}
                  max={116}
                  step={4}
                  value={tileUnitPref}
                  onChange={(e) => setTileUnitPref(Number(e.target.value))}
                  className="w-24 accent-sky-400"
                />
              </div>

              {/* Dense Fixed-Unit Metro Grid: Multiple compact columns on landscape */}
              <div
                data-testid="desktop-tile-grid"
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${cols}, ${unitPx}px)`,
                  gridAutoRows: `${unitPx}px`,
                  gridAutoFlow: 'dense',
                  gap: `${gapPx}px`,
                  alignContent: 'start',
                  justifyContent: 'start',
                }}
              >
                {filteredTiles.map((tile) => {
                  const previewSpan =
                    resizePreview?.tileId === tile.id
                      ? { colSpan: resizePreview.colSpan, rowSpan: resizePreview.rowSpan }
                      : null;
                  return (
                    <DesktopLiveTileCard
                      key={tile.id}
                      tile={tile}
                      maxCols={maxCols}
                      unitPx={unitPx}
                      gapPx={gapPx}
                      isSelected={selectedTile?.id === tile.id}
                      isDragging={dragState?.tileId === tile.id}
                      isDragTarget={dragState?.overId === tile.id}
                      isEditingLayout={isEditingLayout}
                      isRenaming={inlineRenameId === tile.id}
                      isGenerating={isGenerating}
                      canDelete={tiles.length > 1}
                      selectedPlanetConfig={planetConfigForLaunch}
                      selectedLaunchUrl={selectedLaunchUrl}
                      saves={saves}
                      backendInfo={backendInfo}
                      uiLayoutMode={uiLayoutMode}
                      locomotionMode={locomotionMode}
                      gravityScale={gravityScale}
                      playerScale={playerScale}
                      qualityTier={qualityTier}
                      iconOnlyMode={iconOnlyMode}
                      onSelect={() => selectTile(tile)}
                      onLaunchPlanet={(cfg, openComp) =>
                        onGenerateAndEnter(cfg, openComp)
                      }
                      onUpdateSelectedPlanetConfig={updateActivePlanetConfig}
                      onUpdateTile={(updater) => updateTileById(tile.id, updater)}
                      onStartRename={() => {
                        selectTile(tile);
                        setInlineRenameId(tile.id);
                      }}
                      onStopRename={() => setInlineRenameId(null)}
                      onTogglePin={() => handleTogglePin(tile.id)}
                      onClone={() => handleDuplicateTile(tile)}
                      onDelete={() => handleDeleteTile(tile.id)}
                      onCycleSize={() => {
                        const cur = clampTileSpan(
                          tile.colSpan ?? 2,
                          tile.rowSpan ?? 2,
                          maxCols,
                        );
                        const next = cycleTileSizeSpan(
                          cur.colSpan,
                          cur.rowSpan,
                          maxCols,
                        );
                        updateTileById(tile.id, (t) => ({
                          ...t,
                          colSpan: next.colSpan,
                          rowSpan: next.rowSpan,
                        }));
                      }}
                      onLoadSaveSlot={onLoadSaveSlot}
                      onChangeUiLayoutMode={handleUiLayoutChange}
                      onChangeLocomotionMode={handleLocomotionChange}
                      onChangeGravityScale={handleGravityChange}
                      onChangePlayerScale={handlePlayerScaleChange}
                      onChangeQualityTier={onChangeQualityTier}
                      onPointerDragStart={(e) => handlePointerDragStart(tile, e)}
                      onPointerResizeStart={(e) => handlePointerResizeStart(tile, e)}
                      resizePreviewSpan={previewSpan}
                    />
                  );
                })}

                {/* Compact 2x2 "+ New Custom Planet Tile" */}
                {activeTab !== 'widgets' && (
                  <button
                    type="button"
                    data-testid="add-seed-tile-btn"
                    onClick={handleAddTile}
                    style={{
                      gridColumn: `span ${Math.min(2, maxCols)} / span ${Math.min(2, maxCols)}`,
                      gridRow: 'span 2 / span 2',
                    }}
                    className="rounded-xs border border-dashed border-slate-700 hover:border-sky-400/80 bg-[#090d18]/45 hover:bg-[#0d1322]/85 p-3 flex flex-col items-center justify-center gap-1.5 text-slate-400 hover:text-sky-300 transition-colors cursor-pointer text-center"
                  >
                    <Plus className="w-5 h-5" />
                    <span className="font-display text-xs font-semibold">
                      拓展星球磁贴
                    </span>
                    <span className="text-[10px] text-slate-500">
                      自定种子与分辨率
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Right: Compact Collapsible Tile Layout & Planet CAD Workbench */}
        {inspectorOpen && (
          <aside
            data-testid="title-inspector-drawer"
            className="w-full lg:w-[336px] xl:w-[356px] shrink-0 max-h-[48vh] lg:max-h-none flex flex-col min-h-0 rounded-xs border border-slate-800 bg-[#090d18]/96 overflow-hidden"
          >
            {selectedTile && activePlanetTile ? (
              <>
                <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5">
                  {/* Selected Tile Appearance & Size Designer */}
                  <div className="rounded-xs border border-slate-800/90 bg-[#070b15] p-2.5 space-y-2">
                    <div className="flex items-center justify-between text-[10.5px] font-mono-tabular text-slate-400">
                      <span className="flex items-center gap-1 text-cyan-300 font-semibold">
                        <SlidersHorizontal className="w-3 h-3" />
                        选中磁贴排版与外观
                      </span>
                      <span>
                        {clampTileSpan(
                          selectedTile.colSpan ?? 2,
                          selectedTile.rowSpan ?? 2,
                          maxCols,
                        ).colSpan}
                        ×
                        {clampTileSpan(
                          selectedTile.colSpan ?? 2,
                          selectedTile.rowSpan ?? 2,
                          maxCols,
                        ).rowSpan}
                      </span>
                    </div>

                    <div className="flex items-start gap-2.5">
                      {(selectedTile.kind ?? 'planet') === 'planet' && (
                        <PlanetPreviewDisc config={selectedTile.config} size={48} />
                      )}
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <input
                          type="text"
                          aria-label="磁贴名称"
                          data-testid="tile-title-input"
                          value={selectedTile.title}
                          onChange={(e) =>
                            updateSelectedTile((t) => ({
                              ...t,
                              title: e.target.value,
                            }))
                          }
                          placeholder="输入磁贴名称..."
                          className="w-full h-7 rounded-xs border border-slate-700 bg-[#050810] px-2 font-display text-xs font-semibold text-white focus:border-sky-400 focus:outline-none"
                        />
                        <input
                          type="text"
                          aria-label="磁贴备注"
                          data-testid="tile-notes-input"
                          value={selectedTile.notes}
                          onChange={(e) =>
                            updateSelectedTile((t) => ({
                              ...t,
                              notes: e.target.value,
                            }))
                          }
                          placeholder="添加备注说明..."
                          className="w-full h-6 rounded-xs border border-slate-800 bg-[#050810] px-2 text-[11px] text-slate-300 focus:border-sky-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Tile Size Presets + Accent Palette */}
                    <div className="space-y-1.5 pt-1 border-t border-slate-800/70">
                      <div className="grid grid-cols-4 gap-1">
                        {TILE_SPAN_PRESETS.filter((p) => p.colSpan <= maxCols).map(
                          (preset) => {
                            const cur = clampTileSpan(
                              selectedTile.colSpan ?? 2,
                              selectedTile.rowSpan ?? 2,
                              maxCols,
                            );
                            const active =
                              cur.colSpan === preset.colSpan &&
                              cur.rowSpan === preset.rowSpan;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                data-testid={`inspector-size-${preset.id}`}
                                onClick={() =>
                                  updateSelectedTile((t) => ({
                                    ...t,
                                    colSpan: preset.colSpan,
                                    rowSpan: preset.rowSpan,
                                  }))
                                }
                                className={`h-6 px-1 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                                  active
                                    ? 'border-cyan-400 bg-cyan-950/70 text-cyan-100'
                                    : 'border-slate-800 bg-[#0b1120] text-slate-400 hover:text-white'
                                }`}
                              >
                                {preset.colSpan}×{preset.rowSpan}
                              </button>
                            );
                          },
                        )}
                      </div>

                      <div className="grid grid-cols-8 gap-1 justify-items-center">
                        {TILE_ACCENT_PALETTE.map((col) => (
                          <button
                            key={col}
                            type="button"
                            aria-label={`色标 ${col}`}
                            onClick={() =>
                              updateSelectedTile((t) => ({ ...t, accent: col }))
                            }
                            className={`w-4 h-4 rounded-xs cursor-pointer transition-transform ${
                              selectedTile.accent === col
                                ? 'ring-2 ring-white scale-110'
                                : 'opacity-70 hover:opacity-100'
                            }`}
                            style={{ backgroundColor: col }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Active Planet Seed CAD Section */}
                  <div className="rounded-xs border border-slate-800 bg-[#070b15] p-2.5 space-y-2">
                    <div className="flex items-center justify-between text-[10.5px] font-mono-tabular text-sky-300">
                      <span className="truncate font-semibold">
                        星球方案：{activePlanetTile.title}
                      </span>
                      <span className="text-slate-400 shrink-0">
                        #{activePlanetTile.config.seed}
                      </span>
                    </div>

                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">
                        主种子 (数字或文本哈希)
                      </label>
                      <div className="flex gap-1">
                        <input
                          type="text"
                          data-testid="title-seed-input"
                          value={seedText}
                          onChange={(e) => {
                            const v = e.target.value;
                            setSeedText(v);
                            updateActivePlanetConfig({
                              seed: hashSeedString(v || '1'),
                            });
                          }}
                          className="flex-1 min-w-0 h-7 rounded-xs border border-slate-700 bg-[#050810] px-2 text-xs font-mono-tabular text-white focus:border-sky-400 focus:outline-none"
                        />
                        <button
                          type="button"
                          data-testid="title-random-seed-btn"
                          onClick={handleRandomSeed}
                          className="h-7 px-2 rounded-xs border border-slate-700 hover:border-sky-400 text-[11px] text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Shuffle className="w-3 h-3 text-sky-400" />
                          <span>随机</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="flex flex-col gap-1">
                        <span className="text-[10.5px] text-slate-400">星球半径 R₀</span>
                        <NumericCadInput
                          value={activePlanetTile.config.radius}
                          minValid={0.05}
                          unit="m"
                          ariaLabel="星球半径"
                          testId="title-radius-input"
                          sliderScale="log"
                          sliderMin={1}
                          sliderMax={20000}
                          onChangeValue={(v) => updateActivePlanetConfig({ radius: v })}
                        />
                      </label>

                      <label className="flex flex-col gap-1">
                        <span className="text-[10.5px] text-slate-400">初始水体倍率</span>
                        <NumericCadInput
                          value={activePlanetTile.config.waterFill}
                          minValid={0}
                          unit="x"
                          ariaLabel="初始水体倍率"
                          testId="title-water-input"
                          sliderMin={0}
                          sliderMax={3}
                          sliderStep={0.05}
                          onChangeValue={(v) =>
                            updateActivePlanetConfig({ waterFill: v })
                          }
                        />
                      </label>
                    </div>

                    {/* Voxel Resolution */}
                    <div className="pt-1.5 border-t border-slate-800/80 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[10px]">
                        <span className="text-sky-300 font-medium">
                          体素分辨率 (360°全量)
                        </span>
                        <span className="font-mono-tabular text-slate-400">
                          单块{' '}
                          {(
                            activePlanetTile.config.radius /
                            Math.max(4, activePlanetTile.config.voxelRadius)
                          ).toPrecision(3)}
                          m
                        </span>
                      </div>

                      <NumericCadInput
                        value={activePlanetTile.config.voxelRadius}
                        minValid={4}
                        integer
                        unit="块"
                        ariaLabel="体素方块半径"
                        testId="title-voxel-res-input"
                        sliderScale="log"
                        sliderMin={6}
                        sliderMax={500000000}
                        onChangeValue={(v) =>
                          updateActivePlanetConfig({ voxelRadius: v })
                        }
                      />

                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 pt-0.5">
                        {[18, 64, 512, 20000, 5000000, 500000000].map((res) => (
                          <button
                            key={res}
                            type="button"
                            onClick={() =>
                              updateActivePlanetConfig({ voxelRadius: res })
                            }
                            className={`px-1 py-0.5 rounded-xs border text-[10px] font-mono-tabular cursor-pointer transition-colors ${
                              Math.round(activePlanetTile.config.voxelRadius) === res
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
                  </div>

                  {/* Advanced Geology & TS3 Code */}
                  <div className="rounded-xs border border-slate-800 bg-[#070b15]">
                    <button
                      type="button"
                      data-testid="toggle-advanced-seed-btn"
                      onClick={() => setAdvancedOpen((v) => !v)}
                      className="w-full px-2.5 py-1.5 flex items-center justify-between text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer"
                    >
                      <span>高级地质、洞穴与 TS3 编码</span>
                      {advancedOpen ? (
                        <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </button>

                    {advancedOpen && (
                      <div className="px-2.5 pb-2.5 pt-1 border-t border-slate-800/80 space-y-2">
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <label className="flex flex-col gap-1">
                            <span className="text-[10px] text-slate-400">大陆起伏</span>
                            <NumericCadInput
                              value={activePlanetTile.config.continentAmp}
                              sliderMin={0}
                              sliderMax={8}
                              sliderStep={0.1}
                              onChangeValue={(v) =>
                                updateActivePlanetConfig({ continentAmp: v })
                              }
                            />
                          </label>
                          <label className="flex flex-col gap-1">
                            <span className="text-[10px] text-slate-400">山脊崎岖</span>
                            <NumericCadInput
                              value={activePlanetTile.config.ridgeAmp}
                              sliderMin={0}
                              sliderMax={8}
                              sliderStep={0.1}
                              onChangeValue={(v) =>
                                updateActivePlanetConfig({ ridgeAmp: v })
                              }
                            />
                          </label>
                          <label className="flex flex-col gap-1">
                            <span className="text-[10px] text-slate-400">山脉频率</span>
                            <NumericCadInput
                              value={activePlanetTile.config.ridgeFreq}
                              sliderMin={0.4}
                              sliderMax={10}
                              sliderStep={0.1}
                              onChangeValue={(v) =>
                                updateActivePlanetConfig({ ridgeFreq: v })
                              }
                            />
                          </label>
                          <label className="flex flex-col gap-1">
                            <span className="text-[10px] text-slate-400">陨石坑数</span>
                            <NumericCadInput
                              value={activePlanetTile.config.craterCount}
                              minValid={0}
                              integer
                              sliderMin={0}
                              sliderMax={48}
                              sliderStep={1}
                              onChangeValue={(v) =>
                                updateActivePlanetConfig({ craterCount: v })
                              }
                            />
                          </label>
                          <label className="flex flex-col gap-1">
                            <span className="text-[10px] text-slate-400">地下洞穴</span>
                            <NumericCadInput
                              value={activePlanetTile.config.caveDensity}
                              minValid={0}
                              sliderMin={0}
                              sliderMax={3}
                              sliderStep={0.05}
                              onChangeValue={(v) =>
                                updateActivePlanetConfig({ caveDensity: v })
                              }
                            />
                          </label>
                          <label className="flex flex-col gap-1">
                            <span className="text-[10px] text-slate-400">晶矿丰度</span>
                            <NumericCadInput
                              value={activePlanetTile.config.crystalRichness}
                              sliderMin={0}
                              sliderMax={3}
                              sliderStep={0.05}
                              onChangeValue={(v) =>
                                updateActivePlanetConfig({ crystalRichness: v })
                              }
                            />
                          </label>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            updateActivePlanetConfig({
                              hasArch: !activePlanetTile.config.hasArch,
                            })
                          }
                          className={`w-full h-7 px-2 rounded-xs border text-[11px] cursor-pointer ${
                            activePlanetTile.config.hasArch
                              ? 'border-emerald-400 bg-emerald-950/50 text-emerald-200'
                              : 'border-slate-700 bg-[#050810] text-slate-400'
                          }`}
                        >
                          岩拱地标: {activePlanetTile.config.hasArch ? '开启' : '关闭'}
                        </button>

                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">
                            复合种子编码 (TS3)
                          </label>
                          <div className="flex gap-1">
                            <input
                              type="text"
                              value={codeInput}
                              onChange={(e) => setCodeInput(e.target.value)}
                              className="flex-1 min-w-0 h-7 rounded-xs border border-slate-700 bg-[#050810] px-2 text-[10.5px] font-mono-tabular text-sky-300 focus:border-sky-400 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={handleApplyCode}
                              className="h-7 px-2 rounded-xs border border-slate-700 hover:border-emerald-400 text-[11px] text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              解析
                            </button>
                          </div>
                          {codeNotice && (
                            <p className="text-[10px] text-sky-300 mt-1">{codeNotice}</p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Primary Launch Action Footer */}
                <div className="p-3 border-t border-slate-800 bg-[#0d1322] space-y-1.5">
                  <button
                    type="button"
                    data-start="true"
                    data-testid="enter-selected-world-btn"
                    disabled={isGenerating}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onGenerateAndEnter(activePlanetTile.config);
                    }}
                    className="w-full h-9 rounded-xs bg-sky-500 hover:bg-sky-400 active:bg-sky-600 disabled:opacity-50 text-slate-950 font-display font-bold text-xs tracking-wide transition-colors cursor-pointer whitespace-nowrap"
                  >
                    生成并进入星球 · #{activePlanetTile.config.seed}
                  </button>

                  {latestSave && (
                    <button
                      type="button"
                      data-testid="continue-saved-btn"
                      disabled={isGenerating}
                      onClick={() => onLoadSaveSlot(latestSave.id)}
                      className="w-full h-7 rounded-xs border border-emerald-500/50 bg-emerald-950/35 hover:bg-emerald-900/45 disabled:opacity-50 text-emerald-200 text-[11px] font-medium transition-colors cursor-pointer truncate px-2"
                    >
                      续玩最近存档 · {latestSave.name} (#{latestSave.seed})
                    </button>
                  )}
                </div>
              </>
            ) : null}
          </aside>
        )}
      </div>

      {/* Bottom Desktop Status & Launch Strip when inspector collapsed */}
      <footer className="relative z-10 px-3 md:px-5 py-1.5 border-t border-slate-800/80 bg-[#090d18]/92 text-[10.5px] text-slate-400 font-mono-tabular flex flex-wrap items-center justify-between gap-2">
        <span>
          当前 {cols} 列布局 ({unitPx}px/格) · 拖拽磁贴互换排布 · 拖拽右下角自由调整磁贴尺寸
        </span>
        {!inspectorOpen && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => onGenerateAndEnter(planetConfigForLaunch)}
              className="h-6 px-2.5 rounded-xs bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-[11px] cursor-pointer"
            >
              进入 #{planetConfigForLaunch.seed}
            </button>
          </div>
        )}
      </footer>
    </div>
  );
};
