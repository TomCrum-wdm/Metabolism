import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  Cpu,
  Droplets,
  ExternalLink,
  Eye,
  EyeOff,
  HelpCircle,
  Layers,
  LayoutGrid,
  Maximize2,
  Menu,
  Minimize2,
  Moon,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  Share2,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Star,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CURRENT_VERSION_INFO } from '../engine/appVersion';
import { BottomOverscrollSanctuary } from './BottomOverscrollSanctuary';
import { resolveTileViewportFit } from '../engine/viewportTileFit';
import {
  BrowserAdaptConfig,
  BrowserCapabilities,
  copyTextReliable,
  DEFAULT_BROWSER_ADAPT_CONFIG,
  detectBrowserCapabilities,
  FullscreenRuntimeMode,
  resolveBrowserAdaptConfig,
} from '../engine/browserAdapt';
import {
  getUiLayoutLabel,
  LOCOMOTION_MODES,
  PlayerLocomotionMode,
  UI_LAYOUT_MODE_META,
  UiLayoutMode,
} from '../engine/locomotion';
import {
  buildSectionStops,
  clampTileIndex,
  computeContentProgress,
  computeContentProgressMaxScroll,
  computeFixedPageStops,
  computeFixedPixelStepOffset,
  computePagedScrollMetrics,
  computeScrollJumpCue,
  computeTileIndexProgress,
  measureOverscrollTailSpanPx,
  resolveActiveSectionIndex,
  resolveActiveTileIndexFromOffsets,
  resolveDirectionalSnapOffset,
  resolveJumpTrackingRule,
  resolveTileIndexFromFraction,
  ScrollJumpCue,
} from '../engine/customScrollbar';
import {
  BackendDiagnosticInfo,
  resolveSimSubsystems,
  SimulationSubsystemId,
} from '../engine/perfMonitor';
import { buildSelfArchitectureSnapshot } from '../engine/selfArchitectureModel';
import {
  buildNewTabLaunchUrl,
  PlanetSaveSummary,
} from '../engine/persistence';
import { RenderQualityPreset } from '../engine/renderQuality';
import {
  createCustomSeedTile,
  loadSeedTiles,
  loadTitleAppearanceMode,
  loadTitleDensityMode,
  MAIN_LAUNCHER_TILE_SPECS,
  PlanetTileItem,
  resetStarterTiles,
  saveSeedTiles,
  saveTitleAppearanceMode,
  saveTitleDensityMode,
  START_COLOR_BLOCK_THEMES,
  StartColorBlockId,
  StartColorBlockTheme,
  TITLE_UI_STYLE_SPECS,
  TitleAppearanceMode,
  TitleStartDensityMode,
  TitleSubmenuId,
} from '../engine/seedTiles';
import {
  decodeSeedCode,
  DEFAULT_SEED_CONFIG,
  encodeSeedCode,
  hashSeedString,
  PLANET_SEED_PARAM_LIMITS,
  PlanetSeedConfig,
} from '../engine/voxelPlanet';
import { CameraMode, SandboxConfig } from '../engine/webgpuScene';
import { useAppUpdate } from '../pwa/useAppUpdate';
import { TutorialActionId } from '../engine/beginnerTutorial';
import { AppUpdateControl } from './AppUpdateControl';
import { ArchitectureObservatoryModal } from './ArchitectureObservatoryModal';
import { PlanetPreviewDisc } from './DesktopLiveTileCard';
import { NumericCadInput } from './NumericCadInput';
import {
  DockablePrecisionScrubber,
  SCRUBBER_DOCK_OPTIONS,
  SCRUBBER_STRATEGY_OPTIONS,
  useScrubberRailPrefs,
} from './DockablePrecisionScrubber';
import {
  PagedScrollBridge,
  ScrollContinuitySeamLine,
  useSimulatedSmoothScroll,
  useUiScrollMode,
} from './PagedScrollbar';
import { PWAInstallButton } from './PWAInstallButton';
import type { SettingsHeaderBridgeState } from './SystemSettingsPanel';
import { ChronometerWideLauncher } from './ChronometerWideLauncher';
import { TitleBrowserAdaptView } from './TitleBrowserAdaptView';
import { TitleHelpView } from './TitleHelpView';
import { TitleUiStyleViews } from './TitleUiStyleViews';

interface TitleOverlayProps {
  saves: PlanetSaveSummary[];
  initialSeedConfig?: PlanetSeedConfig;
  isGenerating: boolean;
  config?: SandboxConfig;
  browserCaps?: BrowserCapabilities;
  browserZoomScale?: number;
  manualUiZoomScale?: number;
  uiZoomDisplayScale?: number;
  backendInfo?: BackendDiagnosticInfo;
  uiLayoutMode?: UiLayoutMode;
  locomotionMode?: PlayerLocomotionMode;
  gravityScale?: number;
  playerScale?: number;
  qualityTier?: RenderQualityPreset;
  iconOnlyMode?: boolean;
  fullscreenMode?: FullscreenRuntimeMode;
  zenViewport?: boolean;
  onGenerateAndEnter: (seedConfig: PlanetSeedConfig, openCompanion?: boolean) => void;
  onLoadSaveSlot: (slotId: string) => void;
  onDeleteSaveSlot: (slotId: string) => void;
  onUpdateConfig?: (partial: Partial<SandboxConfig>) => void;
  renderSystemSettings?: (
    onBack: () => void,
    fusedBridge?: {
      fusedMobileHeader: boolean;
      onHeaderBridgeChange: (state: SettingsHeaderBridgeState | null) => void;
    },
  ) => React.ReactNode;
  onChangeUiLayoutMode?: (mode: UiLayoutMode) => void;
  onChangeLocomotionMode?: (mode: PlayerLocomotionMode) => void;
  onChangeGravityScale?: (g: number) => void;
  onChangePlayerScale?: (scale: number) => void;
  onChangeQualityTier?: (tier: RenderQualityPreset) => void;
  onToggleIconOnlyMode?: () => void;
  onToggleFullscreen?: () => void;
  onToggleZenViewport?: () => void;
  onSetManualUiZoomScale?: (scale: number) => void;
  onResetUiZoom?: () => void;
  onOpenShare?: () => void;
}

type WorldsSubTab = 'saves' | 'presets';

const START_THEME_MAP: Record<StartColorBlockId, StartColorBlockTheme> =
  Object.fromEntries(
    START_COLOR_BLOCK_THEMES.map((t) => [t.id, t]),
  ) as Record<StartColorBlockId, StartColorBlockTheme>;

const GRAVITY_QUICK_PRESETS: ReadonlyArray<{ label: string; value: number }> = [
  { label: '0g', value: 0 },
  { label: '0.16g', value: 0.16 },
  { label: '0.38g', value: 0.38 },
  { label: '1.0g', value: 1.0 },
  { label: '2.5g', value: 2.5 },
];

const SCALE_QUICK_PRESETS: ReadonlyArray<{ label: string; value: number }> = [
  { label: '10⁻⁷×', value: 1e-7 },
  { label: '0.35×', value: 0.35 },
  { label: '1.0×', value: 1.0 },
  { label: '10³×', value: 1e3 },
  { label: '10⁶×', value: 1e6 },
];

const RADIUS_QUICK_PRESETS = [6, 13, 26, 60] as const;
const WATER_QUICK_PRESETS = [0, 0.55, 1.0, 2.2] as const;
const VOXEL_QUICK_PRESETS = [18, 64, 512, 20000, 500000000] as const;

const CAMERA_MODE_QUICK_OPTIONS: ReadonlyArray<{ id: CameraMode; label: string }> = [
  { id: 'explorer', label: '自由探索' },
  { id: 'firstPerson', label: '第一人称' },
  { id: 'orbit', label: '球面轨道' },
  { id: 'perspective', label: '广角透视' },
  { id: 'compoundEye', label: '生物复眼' },
];

const QUALITY_QUICK_OPTIONS: ReadonlyArray<{ id: RenderQualityPreset; label: string }> = [
  { id: 'performance', label: '性能' },
  { id: 'balanced', label: '均衡' },
  { id: 'high', label: '高画质' },
  { id: 'cinematic', label: '电影光追' },
  { id: 'offline_raytraced', label: '离线光追' },
];

function fmtVoxelCount(v: number): string {
  if (v >= 1e8) return `${Number((v / 1e8).toFixed(1))}亿`;
  if (v >= 1e6) return `${Number((v / 1e6).toFixed(1))}M`;
  if (v >= 1000) return `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k`;
  return String(Math.round(v));
}

function fmtScaleLabel(s: number): string {
  if (s >= 1e5 || (s > 0 && s < 1e-2)) return `${s.toExponential(0)}×`;
  return `${Number(s.toFixed(2))}×`;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  saves,
  initialSeedConfig,
  isGenerating,
  config,
  browserCaps,
  browserZoomScale,
  manualUiZoomScale,
  uiZoomDisplayScale,
  backendInfo,
  uiLayoutMode = 'workstation',
  locomotionMode = 'walk_jetpack',
  gravityScale = 1.0,
  playerScale = 1.0,
  qualityTier = 'high',
  iconOnlyMode = false,
  fullscreenMode = 'off',
  zenViewport = false,
  onGenerateAndEnter,
  onLoadSaveSlot,
  onDeleteSaveSlot,
  onUpdateConfig,
  renderSystemSettings,
  onChangeUiLayoutMode,
  onChangeLocomotionMode,
  onChangeGravityScale,
  onChangePlayerScale,
  onChangeQualityTier,
  onToggleIconOnlyMode,
  onToggleFullscreen,
  onToggleZenViewport,
  onSetManualUiZoomScale,
  onResetUiZoom,
  onOpenShare,
}) => {
  const [activeSubmenu, setActiveSubmenu] = useState<TitleSubmenuId | null>(null);
  const [densityMode, setDensityMode] = useState<TitleStartDensityMode>(() =>
    loadTitleDensityMode(),
  );
  const [appearanceMode, setAppearanceMode] = useState<TitleAppearanceMode>(() =>
    loadTitleAppearanceMode(),
  );
  const [worldsTab, setWorldsTab] = useState<WorldsSubTab>(() =>
    saves.length > 0 ? 'saves' : 'presets',
  );
  const manualTabPickedRef = useRef(false);

  useEffect(() => {
    saveTitleDensityMode(densityMode);
  }, [densityMode]);

  useEffect(() => {
    saveTitleAppearanceMode(appearanceMode);
  }, [appearanceMode]);

  useEffect(() => {
    if (!manualTabPickedRef.current && saves.length > 0) {
      setWorldsTab('saves');
    }
  }, [saves.length]);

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

  const planetTiles = useMemo(
    () => tiles.filter((t) => (t.kind ?? 'planet') === 'planet'),
    [tiles],
  );

  const [selectedPlanetId, setSelectedPlanetId] = useState<string>(
    () => tiles.find((t) => (t.kind ?? 'planet') === 'planet')?.id ?? tiles[0]?.id ?? '',
  );
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [seedText, setSeedText] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [codeNotice, setCodeNotice] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [architectureModalOpen, setArchitectureModalOpen] = useState(false);
  const [submenuMoreOpen, setSubmenuMoreOpen] = useState(false);
  const [logoMenuOpen, setLogoMenuOpen] = useState(false);
  const [styleDropdownOpen, setStyleDropdownOpen] = useState(false);
  const [isHeaderCompact, setIsHeaderCompact] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1360 : true,
  );
  const [activeMinimalTileIndex, setActiveMinimalTileIndex] = useState(0);
  const [simplifyPrimaryTile, setSimplifyPrimaryTile] = useState(false);
  const [minimalJumpCue, setMinimalJumpCue] = useState<ScrollJumpCue | null>(null);
  const [startScrollProgress, setStartScrollProgress] = useState(0);
  const [submenuScrollProgress, setSubmenuScrollProgress] = useState(0);
  const [minimalScrollStats, setMinimalScrollStats] = useState<{
    scrollPos: number;
    clientSize: number;
    scrollSize: number;
    maxScroll: number;
    progressMaxScroll: number;
    overscrollTailSpanPx: number;
    sections: Array<{ id: string; label: string; offsetPx: number; spanPx: number }>;
  }>({
    scrollPos: 0,
    clientSize: 100,
    scrollSize: 100,
    maxScroll: 0,
    progressMaxScroll: 0,
    overscrollTailSpanPx: 0,
    sections: [],
  });
  const [submenuScrollStats, setSubmenuScrollStats] = useState<{
    scrollPos: number;
    clientSize: number;
    scrollSize: number;
    maxScroll: number;
    progressMaxScroll: number;
    overscrollTailSpanPx: number;
    sections: Array<{ id: string; label: string; offsetPx: number; spanPx: number }>;
  }>({
    scrollPos: 0,
    clientSize: 100,
    scrollSize: 100,
    maxScroll: 0,
    progressMaxScroll: 0,
    overscrollTailSpanPx: 0,
    sections: [],
  });
  const minimalProgressMaxRef = useRef<number>(0);
  const submenuProgressMaxRef = useRef<number>(0);
  const [activeSubmenuSectionIndex, setActiveSubmenuSectionIndex] = useState(0);
  const [submenuJumpCue, setSubmenuJumpCue] = useState<ScrollJumpCue | null>(null);
  const [settingsBridge, setSettingsBridge] = useState<SettingsHeaderBridgeState | null>(null);
  const uiScrollModeState = useUiScrollMode();
  const scrubberRailState = useScrubberRailPrefs();
  const jumpTrackingRule = resolveJumpTrackingRule(scrubberRailState.prefs.jumpTrackingMode);
  const displayMinimalJumpCue = jumpTrackingRule.showSeamAndBannerCues ? minimalJumpCue : null;
  const [startJumpSlide, setStartJumpSlide] = useState<{
    direction: 'forward' | 'backward';
    seq: number;
  } | null>(null);
  const [submenuJumpSlide, setSubmenuJumpSlide] = useState<{
    direction: 'forward' | 'backward';
    seq: number;
  } | null>(null);
  const lastStartJumpTsRef = useRef<number>(0);
  const lastSubmenuJumpTsRef = useRef<number>(0);
  const startJumpSlideTimerRef = useRef<number | null>(null);
  const submenuJumpSlideTimerRef = useRef<number | null>(null);
  const submenuMoreRef = useRef<HTMLDivElement | null>(null);
  const startHeaderRef = useRef<HTMLElement | null>(null);
  const startHeaderMeasureRef = useRef<HTMLDivElement | null>(null);
  const logoMenuRef = useRef<HTMLDivElement | null>(null);
  const styleDropdownRef = useRef<HTMLDivElement | null>(null);
  const minimalScrollRef = useRef<HTMLDivElement | null>(null);
  const submenuBodyScrollRef = useRef<HTMLDivElement | null>(null);
  const minimalSimScroll = useSimulatedSmoothScroll(minimalScrollRef, {
    axis: 'vertical',
    enabled: uiScrollModeState.simulatedActive,
    physics: uiScrollModeState.physics,
    scrollStrategy: scrubberRailState.prefs.scrollStrategy,
    stepPx: scrubberRailState.prefs.stepPx,
    pageOverlapPx: 16,
    wheelBehavior: uiScrollModeState.effectiveBehavior,
    getSectionStops: () => {
      const scroller = minimalScrollRef.current;
      if (!scroller) return [];
      const maxS = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
      if (maxS <= 1) return [0];
      const scrollerRect = scroller.getBoundingClientRect();
      const tileNodes =
        densityMode === 'minimal'
          ? minimalTileRefs.current.filter((n): n is HTMLElement => Boolean(n && n.offsetParent !== null))
          : Array.from(scroller.querySelectorAll<HTMLElement>('[data-scrub-section]')).filter(
              (n) => n.offsetParent !== null,
            );
      if (tileNodes.length === 0) return [];
      return tileNodes.map((node) =>
        Math.max(0, Math.min(maxS, Math.round(node.getBoundingClientRect().top - scrollerRect.top + scroller.scrollTop))),
      );
    },
    onFrameScroll: (pos) => {
      const pMax = minimalProgressMaxRef.current;
      if (pMax > 4) {
        const frac = computeContentProgress(pos, pMax);
        setStartScrollProgress((prev) => (Math.abs(prev - frac) < 0.004 ? prev : frac));
      }
      setMinimalScrollStats((prev) =>
        Math.abs(prev.scrollPos - pos) < 0.1 ? prev : { ...prev, scrollPos: Math.round(pos) },
      );
    },
  });
  const submenuSimScroll = useSimulatedSmoothScroll(submenuBodyScrollRef, {
    axis: 'vertical',
    enabled: uiScrollModeState.simulatedActive && activeSubmenu !== 'settings',
    physics: uiScrollModeState.physics,
    scrollStrategy: activeSubmenu === 'settings' ? 'continuous_px' : scrubberRailState.prefs.scrollStrategy,
    stepPx: scrubberRailState.prefs.stepPx,
    pageOverlapPx: 24,
    wheelBehavior: uiScrollModeState.effectiveBehavior,
    getSectionStops: () => {
      const scroller = submenuBodyScrollRef.current;
      if (!scroller) return [];
      const maxS = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
      if (maxS <= 1) return [0];
      const scrollerRect = scroller.getBoundingClientRect();
      const nodes = Array.from(scroller.querySelectorAll<HTMLElement>('[data-scrub-section]')).filter(
        (n) => n.offsetParent !== null,
      );
      if (nodes.length === 0) return [];
      return nodes.map((node) =>
        Math.max(0, Math.min(maxS, Math.round(node.getBoundingClientRect().top - scrollerRect.top + scroller.scrollTop))),
      );
    },
    onFrameScroll: (pos) => {
      const pMax = submenuProgressMaxRef.current;
      if (pMax > 4) {
        const frac = computeContentProgress(pos, pMax);
        setSubmenuScrollProgress((prev) => (Math.abs(prev - frac) < 0.004 ? prev : frac));
      }
      setSubmenuScrollStats((prev) =>
        Math.abs(prev.scrollPos - pos) < 0.1 ? prev : { ...prev, scrollPos: Math.round(pos) },
      );
    },
  });
  const minimalTileRefs = useRef<Array<HTMLElement | null>>([null, null, null, null, null]);
  const tileZoomMapRef = useRef<WeakMap<HTMLElement, number>>(new WeakMap());
  const programmaticMinimalScrollRef = useRef(false);
  const programmaticScrollTimerRef = useRef<number | null>(null);
  const minimalJumpCueTimerRef = useRef<number | null>(null);
  const programmaticSubmenuScrollRef = useRef(false);
  const programmaticSubmenuScrollTimerRef = useRef<number | null>(null);
  const submenuJumpCueTimerRef = useRef<number | null>(null);
  const { needRefresh: appNeedRefresh, status: appUpdateStatus } = useAppUpdate();
  const hasSubmenuUpdate = appNeedRefresh || appUpdateStatus === 'update-available';

  const minimalTileIndexItems = useMemo(() => {
    const shortMap: Record<string, string> = {
      worlds: '星球',
      settings: '设置',
      browser: '适配',
      help: '帮助',
      fullscreen: '全屏',
    };
    return MAIN_LAUNCHER_TILE_SPECS.map((spec, idx) => ({
      id: spec.id,
      indexNum: spec.indexNum,
      label: shortMap[spec.id] ?? spec.indexNum,
      title: spec.title,
      index: idx,
    }));
  }, []);

  const minimalTileCount = minimalTileIndexItems.length;
  const effectiveHeaderCompact = isHeaderCompact || densityMode === 'minimal';

  const getStartSectionNodes = React.useCallback((): HTMLElement[] => {
    const scroller = minimalScrollRef.current;
    if (!scroller) return [];
    if (densityMode === 'minimal') {
      return minimalTileRefs.current.filter((el): el is HTMLElement => el !== null);
    }
    const list: HTMLElement[] = [];
    scroller.querySelectorAll<HTMLElement>('[data-scrub-section]').forEach((node) => {
      if (node.offsetParent !== null) list.push(node);
    });
    return list;
  }, [densityMode]);

  const fitStartTilesToViewport = React.useCallback(() => {
    const scroller = minimalScrollRef.current;
    if (!scroller) return;
    const clientH = Math.max(0, Math.round(scroller.clientHeight));
    if (clientH <= 0) return;

    const uiZoom = Math.max(1, uiZoomDisplayScale ?? 1);
    const reservePx = clientH < 420 ? 6 : 12;
    const initialFit = resolveTileViewportFit(clientH, 1, reservePx, 0.72, {
      isPrimaryTile: true,
      uiZoomScale: uiZoom,
    });
    scroller.style.setProperty('--ts-scrollport-h', `${clientH}px`);
    scroller.style.setProperty('--ts-tile-max-h', `${initialFit.maxTileHeightPx}px`);
    scroller.setAttribute('data-viewport-fit', initialFit.tier);
    setSimplifyPrimaryTile((prev) =>
      prev === initialFit.simplifyPrimary ? prev : initialFit.simplifyPrimary,
    );

    const nodes = getStartSectionNodes();
    const zoomMap = tileZoomMapRef.current;
    nodes.forEach((node, idx) => {
      const isPrimary = idx === 0;
      if (isPrimary) {
        node.setAttribute('data-tile-primary', 'true');
      } else {
        node.removeAttribute('data-tile-primary');
      }

      const prevZoom = zoomMap.get(node) ?? 1;
      const rectH = node.getBoundingClientRect().height;
      const layoutH = node.offsetHeight;
      const naturalH =
        prevZoom < 0.995 &&
        layoutH > 0 &&
        Math.abs(rectH - layoutH * prevZoom) <= Math.max(4, layoutH * 0.08)
          ? layoutH
          : rectH / (prevZoom > 0.05 ? prevZoom : 1);

      const { zoom: nextZoom, fitted } = resolveTileViewportFit(
        clientH,
        naturalH,
        reservePx,
        0.72,
        { isPrimaryTile: isPrimary, uiZoomScale: uiZoom },
      );
      if (Math.abs(nextZoom - prevZoom) > 0.008 || (!fitted && prevZoom < 0.995)) {
        if (!fitted) {
          zoomMap.delete(node);
          node.style.removeProperty('zoom');
          node.style.removeProperty('align-self');
          node.removeAttribute('data-tile-fitted');
        } else {
          zoomMap.set(node, nextZoom);
          node.style.zoom = String(nextZoom);
          node.style.alignSelf = 'start';
          node.setAttribute('data-tile-fitted', 'true');
        }
      }
    });
  }, [getStartSectionNodes, uiZoomDisplayScale]);

  const measureMinimalTiles = React.useCallback(() => {
    const scroller = minimalScrollRef.current;
    if (!scroller) return;
    const scrollerRect = scroller.getBoundingClientRect();
    const clientSize = Math.max(1, Math.round(scroller.clientHeight));
    const scrollSize = Math.max(clientSize, Math.round(scroller.scrollHeight));
    const maxScroll = Math.max(0, scrollSize - clientSize);
    const scrollPos = Math.max(0, Math.min(maxScroll, Math.round(scroller.scrollTop)));
    const overscrollTailSpanPx = measureOverscrollTailSpanPx(scroller, scrollSize);

    let sections: Array<{ id: string; label: string; offsetPx: number; spanPx: number }>;
    if (densityMode === 'minimal') {
      sections = minimalTileIndexItems.map((item, idx) => {
        const el = minimalTileRefs.current[idx];
        const rect = el?.getBoundingClientRect();
        const offsetPx = rect
          ? Math.max(0, Math.min(maxScroll, Math.round(rect.top - scrollerRect.top + scroller.scrollTop)))
          : 0;
        const spanPx = rect ? Math.max(24, Math.round(rect.height)) : 120;
        return {
          id: item.id,
          label: `${item.indexNum}·${item.label}`,
          offsetPx,
          spanPx,
        };
      });
    } else {
      const nodes = getStartSectionNodes();
      sections = nodes.map((node, idx) => {
        const rect = node.getBoundingClientRect();
        const rawLabel = node.getAttribute('data-scrub-section')?.trim() || `区块 ${idx + 1}`;
        return {
          id: node.id || `start-sec-${idx}-${rawLabel}`,
          label: rawLabel,
          offsetPx: Math.max(0, Math.min(maxScroll, Math.round(rect.top - scrollerRect.top + scroller.scrollTop))),
          spanPx: Math.max(18, Math.round(rect.height)),
        };
      });
    }

    const progressMaxScroll = computeContentProgressMaxScroll({
      clientSize,
      scrollSize,
      overscrollTailSpanPx,
      sectionOffsets: sections.map((s) => s.offsetPx),
    });
    minimalProgressMaxRef.current = progressMaxScroll;
    if (progressMaxScroll > 4) {
      const nextProg = computeContentProgress(scrollPos, progressMaxScroll);
      setStartScrollProgress((prev) => (Math.abs(prev - nextProg) < 0.004 ? prev : nextProg));
    }

    setMinimalScrollStats((prev) => {
      const sectionsSame =
        prev.sections.length === sections.length &&
        prev.sections.every(
          (s, i) =>
            s.id === sections[i].id &&
            s.label === sections[i].label &&
            s.offsetPx === sections[i].offsetPx &&
            s.spanPx === sections[i].spanPx,
        );
      if (
        prev.scrollPos === scrollPos &&
        prev.clientSize === clientSize &&
        prev.scrollSize === scrollSize &&
        prev.maxScroll === maxScroll &&
        prev.progressMaxScroll === progressMaxScroll &&
        prev.overscrollTailSpanPx === overscrollTailSpanPx &&
        sectionsSame
      ) {
        return prev;
      }
      return {
        scrollPos,
        clientSize,
        scrollSize,
        maxScroll,
        progressMaxScroll,
        overscrollTailSpanPx,
        sections: sectionsSame ? prev.sections : sections,
      };
    });
  }, [densityMode, getStartSectionNodes, minimalTileIndexItems]);

  const startSectionCount = Math.max(1, minimalScrollStats.sections.length || minimalTileCount);

  const emitMinimalJumpCue = React.useCallback(
    (fromIdx: number, toIdx: number) => {
      const count = Math.max(1, startSectionCount);
      const cue = computeScrollJumpCue({
        fromIndex: fromIdx,
        toIndex: toIdx,
        fromFraction: computeTileIndexProgress(fromIdx, count),
        toFraction: computeTileIndexProgress(toIdx, count),
        totalCount: count,
      });
      if (!cue) return;
      setMinimalJumpCue(cue);
      if (minimalJumpCueTimerRef.current !== null) {
        window.clearTimeout(minimalJumpCueTimerRef.current);
      }
      minimalJumpCueTimerRef.current = window.setTimeout(() => {
        setMinimalJumpCue(null);
        minimalJumpCueTimerRef.current = null;
      }, 2200);
    },
    [startSectionCount],
  );

  // Sync top-seam scroll progress & section measurement for ALL 12 start-screen styles
  useEffect(() => {
    if (activeSubmenu !== null) return;
    const scroller = minimalScrollRef.current;
    if (!scroller) return;

    const updateProgress = () => {
      const clientSize = Math.max(1, Math.round(scroller.clientHeight));
      const scrollSize = Math.max(clientSize, Math.round(scroller.scrollHeight));
      const maxS = Math.max(0, scrollSize - clientSize);
      const overscrollTailSpanPx = measureOverscrollTailSpanPx(scroller, scrollSize);
      const scrollerRect = scroller.getBoundingClientRect();
      const nodes = getStartSectionNodes();
      const offsets = nodes.map((el) =>
        Math.max(0, Math.min(maxS, Math.round(el.getBoundingClientRect().top - scrollerRect.top + scroller.scrollTop))),
      );
      const progressMax = computeContentProgressMaxScroll({
        clientSize,
        scrollSize,
        overscrollTailSpanPx,
        sectionOffsets: offsets,
      });
      minimalProgressMaxRef.current = progressMax;
      if (progressMax > 4) {
        const nextProg = computeContentProgress(scroller.scrollTop, progressMax);
        setStartScrollProgress((prev) => (Math.abs(prev - nextProg) < 0.004 ? prev : nextProg));
      }
      return { clientSize, scrollSize, maxS, overscrollTailSpanPx, progressMax, offsets };
    };

    const onScroll = () => {
      const { clientSize, scrollSize, maxS, overscrollTailSpanPx, progressMax, offsets } = updateProgress();
      const scrollPos = Math.max(0, Math.min(maxS, Math.round(scroller.scrollTop)));
      setMinimalScrollStats((prev) =>
        prev.scrollPos === scrollPos &&
        prev.clientSize === clientSize &&
        prev.scrollSize === scrollSize &&
        prev.maxScroll === maxS &&
        prev.progressMaxScroll === progressMax &&
        prev.overscrollTailSpanPx === overscrollTailSpanPx
          ? prev
          : {
              ...prev,
              scrollPos,
              clientSize,
              scrollSize,
              maxScroll: maxS,
              progressMaxScroll: progressMax,
              overscrollTailSpanPx,
            },
      );
      if (progressMax <= 4 || offsets.length === 0) return;
      setActiveMinimalTileIndex(resolveActiveTileIndexFromOffsets(offsets, scroller.scrollTop, progressMax));
    };

    const syncFitAndMeasure = () => {
      fitStartTilesToViewport();
      updateProgress();
      measureMinimalTiles();
    };

    syncFitAndMeasure();
    const rafId = window.requestAnimationFrame(() => {
      syncFitAndMeasure();
    });

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            syncFitAndMeasure();
          })
        : null;
    ro?.observe(scroller);
    const mo =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => {
            fitStartTilesToViewport();
            measureMinimalTiles();
          })
        : null;
    mo?.observe(scroller, { childList: true, subtree: true, attributes: false });
    window.addEventListener('resize', syncFitAndMeasure);
    scroller.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      mo?.disconnect();
      window.removeEventListener('resize', syncFitAndMeasure);
      scroller.removeEventListener('scroll', onScroll);
    };
  }, [activeSubmenu, densityMode, fitStartTilesToViewport, getStartSectionNodes, measureMinimalTiles]);

  useEffect(() => {
    setActiveMinimalTileIndex(0);
    setMinimalJumpCue(null);
  }, [densityMode]);

  useEffect(() => {
    return () => {
      if (programmaticScrollTimerRef.current !== null) {
        window.clearTimeout(programmaticScrollTimerRef.current);
      }
      if (minimalJumpCueTimerRef.current !== null) {
        window.clearTimeout(minimalJumpCueTimerRef.current);
      }
      if (programmaticSubmenuScrollTimerRef.current !== null) {
        window.clearTimeout(programmaticSubmenuScrollTimerRef.current);
      }
      if (submenuJumpCueTimerRef.current !== null) {
        window.clearTimeout(submenuJumpCueTimerRef.current);
      }
      if (startJumpSlideTimerRef.current !== null) {
        window.clearTimeout(startJumpSlideTimerRef.current);
      }
      if (submenuJumpSlideTimerRef.current !== null) {
        window.clearTimeout(submenuJumpSlideTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!minimalJumpCue || minimalJumpCue.direction === 'none') return;
    if (!jumpTrackingRule.animateLeftAnchorOnly) return;
    if (minimalJumpCue.timestamp === lastStartJumpTsRef.current) return;
    lastStartJumpTsRef.current = minimalJumpCue.timestamp;
    setStartJumpSlide((prev) => ({
      direction: minimalJumpCue.direction === 'backward' ? 'backward' : 'forward',
      seq: (prev?.seq ?? 0) + 1,
    }));
    if (startJumpSlideTimerRef.current !== null) {
      window.clearTimeout(startJumpSlideTimerRef.current);
    }
    startJumpSlideTimerRef.current = window.setTimeout(() => {
      setStartJumpSlide(null);
      startJumpSlideTimerRef.current = null;
    }, 600);
  }, [jumpTrackingRule.animateLeftAnchorOnly, minimalJumpCue]);

  const markProgrammaticScroll = React.useCallback((durationMs = 120) => {
    programmaticMinimalScrollRef.current = true;
    if (programmaticScrollTimerRef.current !== null) {
      window.clearTimeout(programmaticScrollTimerRef.current);
    }
    programmaticScrollTimerRef.current = window.setTimeout(() => {
      programmaticMinimalScrollRef.current = false;
      programmaticScrollTimerRef.current = null;
    }, durationMs);
  }, []);

  const scrollToMinimalTile = React.useCallback(
    (targetIdx: number, behavior?: ScrollBehavior) => {
      const clamped = clampTileIndex(targetIdx, startSectionCount);
      const prevIdx = activeMinimalTileIndex;
      const effectiveBehavior: ScrollBehavior = behavior ?? uiScrollModeState.effectiveBehavior;
      if (clamped !== prevIdx) {
        emitMinimalJumpCue(prevIdx, clamped);
      }
      setActiveMinimalTileIndex(clamped);
      const scroller = minimalScrollRef.current;
      const nodes = getStartSectionNodes();
      const el = nodes[clamped] ?? minimalTileRefs.current[clamped];
      if (!scroller || !el) return;
      const maxS = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
      const progressMax =
        minimalScrollStats.progressMaxScroll > 4
          ? minimalScrollStats.progressMaxScroll
          : minimalProgressMaxRef.current;
      if (progressMax <= 4) {
        if (maxS > 4 && scroller.scrollTop > 2) {
          minimalSimScroll.cancelMomentum();
          if (effectiveBehavior === 'auto') {
            scroller.scrollTop = 0;
          } else {
            scroller.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }
        const fallbackFrac = computeTileIndexProgress(clamped, startSectionCount);
        setStartScrollProgress(fallbackFrac);
        setMinimalScrollStats((prev) => ({
          ...prev,
          scrollPos: Math.round(fallbackFrac * 1000),
        }));
        return;
      }
      const scrollerRect = scroller.getBoundingClientRect();
      const targetTop = Math.max(
        0,
        Math.min(maxS, Math.round(el.getBoundingClientRect().top - scrollerRect.top + scroller.scrollTop)),
      );
      markProgrammaticScroll(
        effectiveBehavior === 'smooth' || uiScrollModeState.simulatedActive ? 480 : 80,
      );
      if (uiScrollModeState.simulatedActive && behavior !== 'auto') {
        minimalSimScroll.scrollToTarget(targetTop);
      } else if (effectiveBehavior === 'auto') {
        minimalSimScroll.cancelMomentum();
        scroller.scrollTop = targetTop;
        setStartScrollProgress(computeContentProgress(targetTop, progressMax));
        setMinimalScrollStats((prev) => ({ ...prev, scrollPos: targetTop }));
      } else {
        scroller.scrollTo({ top: targetTop, behavior: 'smooth' });
      }
    },
    [
      activeMinimalTileIndex,
      emitMinimalJumpCue,
      getStartSectionNodes,
      markProgrammaticScroll,
      minimalScrollStats.progressMaxScroll,
      minimalSimScroll,
      startSectionCount,
      uiScrollModeState.effectiveBehavior,
      uiScrollModeState.simulatedActive,
    ],
  );

  const stepMinimalByOffset = React.useCallback(
    (nextOffsetPx: number, effectiveMax: number, forceInstant = false, emitJump = false) => {
      const scroller = minimalScrollRef.current;
      const clamped = Math.max(0, Math.min(effectiveMax, nextOffsetPx));
      const effectiveBehavior: ScrollBehavior = forceInstant ? 'auto' : uiScrollModeState.effectiveBehavior;
      if (scroller && minimalScrollStats.progressMaxScroll > 4) {
        markProgrammaticScroll(
          !forceInstant && (effectiveBehavior === 'smooth' || uiScrollModeState.simulatedActive)
            ? 480
            : 80,
        );
        if (forceInstant) {
          minimalSimScroll.cancelMomentum();
          scroller.scrollTop = clamped;
        } else if (uiScrollModeState.simulatedActive) {
          minimalSimScroll.scrollToTarget(clamped);
        } else if (effectiveBehavior === 'auto') {
          scroller.scrollTop = clamped;
        } else {
          scroller.scrollTo({ top: clamped, behavior: 'smooth' });
        }
        const scrollerRect = scroller.getBoundingClientRect();
        const nodes = getStartSectionNodes();
        const offsets = nodes.map((el) =>
          Math.max(0, Math.min(effectiveMax, Math.round(el.getBoundingClientRect().top - scrollerRect.top + clamped))),
        );
        const nextIdx =
          offsets.length > 0
            ? resolveActiveTileIndexFromOffsets(offsets, clamped, effectiveMax)
            : resolveTileIndexFromFraction(effectiveMax > 0 ? clamped / effectiveMax : 0, startSectionCount);
        if (emitJump && nextIdx !== activeMinimalTileIndex) {
          emitMinimalJumpCue(activeMinimalTileIndex, nextIdx);
        }
        setActiveMinimalTileIndex(nextIdx);
        // Only snap scrollPos/progress immediately when NOT driven frame-by-frame by the physics integrator
        if (forceInstant || !uiScrollModeState.simulatedActive) {
          setStartScrollProgress(effectiveMax > 0 ? clamped / effectiveMax : 0);
          setMinimalScrollStats((prev) => ({ ...prev, scrollPos: clamped }));
        }
      } else {
        const frac = effectiveMax > 0 ? clamped / effectiveMax : 0;
        const nextIdx = resolveTileIndexFromFraction(frac, startSectionCount);
        if (emitJump && nextIdx !== activeMinimalTileIndex) {
          emitMinimalJumpCue(activeMinimalTileIndex, nextIdx);
        }
        setActiveMinimalTileIndex(nextIdx);
        setStartScrollProgress(frac);
        setMinimalScrollStats((prev) => ({ ...prev, scrollPos: clamped }));
      }
    },
    [
      activeMinimalTileIndex,
      emitMinimalJumpCue,
      getStartSectionNodes,
      markProgrammaticScroll,
      minimalScrollStats.progressMaxScroll,
      minimalSimScroll,
      startSectionCount,
      uiScrollModeState.effectiveBehavior,
      uiScrollModeState.simulatedActive,
    ],
  );

  const minimalTileBridge = useMemo<PagedScrollBridge>(() => {
    const canScroll = minimalScrollStats.progressMaxScroll > 4;
    const effectiveMax = canScroll ? minimalScrollStats.progressMaxScroll : 1000;
    const strategy = scrubberRailState.prefs.scrollStrategy;
    const stepPx = scrubberRailState.prefs.stepPx;
    const fallbackDefs = minimalTileIndexItems.map((item, idx) => {
      const frac = computeTileIndexProgress(idx, minimalTileCount);
      return {
        id: item.id,
        label: `${item.indexNum}·${item.label}`,
        offsetPx: Math.round(frac * effectiveMax),
        spanPx: idx === 0 ? 180 : 120,
      };
    });
    const activeDefs =
      minimalScrollStats.sections.length > 0 ? minimalScrollStats.sections : fallbackDefs;
    const count = activeDefs.length;
    const contentScrollSize = canScroll
      ? Math.max(
          minimalScrollStats.clientSize + effectiveMax,
          minimalScrollStats.scrollSize - minimalScrollStats.overscrollTailSpanPx,
        )
      : Math.max(1, activeDefs.reduce((acc, s) => acc + s.spanPx, 0));
    const stops = buildSectionStops(
      activeDefs.map((s, idx) => ({
        id: s.id,
        label: s.label,
        offsetPx: canScroll
          ? s.offsetPx
          : Math.round(computeTileIndexProgress(idx, count) * effectiveMax),
        spanPx: s.spanPx,
      })),
      effectiveMax,
      contentScrollSize,
    );

    const activeStopIdx = clampTileIndex(activeMinimalTileIndex, count);
    const activeProg = canScroll
      ? computeContentProgress(minimalScrollStats.scrollPos, minimalScrollStats.progressMaxScroll)
      : startScrollProgress;
    const activeOffsetPx = activeProg * effectiveMax;
    const rawMetrics = computePagedScrollMetrics({
      scrollPos: activeOffsetPx,
      clientSize: canScroll ? minimalScrollStats.clientSize : 250,
      scrollSize: canScroll ? contentScrollSize : 250 + effectiveMax,
    });
    const metrics = {
      ...rawMetrics,
      hasOverflow: true,
      maxScroll: effectiveMax,
      progress: activeProg,
      currentPageIndex: activeStopIdx,
      currentPage: activeStopIdx + 1,
      totalPages: count,
    };

    return {
      metrics,
      sectionStops: stops,
      activeSectionIndex: activeStopIdx,
      activeSectionLabel: activeDefs[activeStopIdx]?.label ?? null,
      usesSections: true,
      jumpCue: minimalJumpCue,
      goToPage: (idx: number) => scrollToMinimalTile(idx),
      stepPage: (delta: number) => {
        const dir: -1 | 1 = delta < 0 ? -1 : 1;
        if (strategy === 'continuous_px') {
          if (uiScrollModeState.simulatedActive && canScroll) {
            markProgrammaticScroll(560);
            minimalSimScroll.applyImpulse(dir * stepPx);
            return;
          }
          const nextOffset = computeFixedPixelStepOffset(
            Math.min(minimalScrollStats.scrollPos, effectiveMax),
            effectiveMax,
            dir,
            stepPx,
          );
          stepMinimalByOffset(nextOffset, effectiveMax);
          return;
        }
        if (strategy === 'page') {
          const pageStops = computeFixedPageStops(
            canScroll ? minimalScrollStats.clientSize : 250,
            effectiveMax,
            16,
          );
          const nextOffset = resolveDirectionalSnapOffset(
            pageStops,
            Math.min(minimalScrollStats.scrollPos, effectiveMax),
            effectiveMax,
            dir,
            4,
          );
          stepMinimalByOffset(nextOffset, effectiveMax, false, true);
          return;
        }
        scrollToMinimalTile(activeStopIdx + dir);
      },
      scrubToFraction: (frac: number) => {
        const clamped = Math.max(0, Math.min(1, frac));
        const nextOffset = clamped * effectiveMax;
        if (strategy === 'continuous_px') {
          stepMinimalByOffset(nextOffset, effectiveMax, true);
          const approxIdx = resolveTileIndexFromFraction(clamped, count);
          return {
            fraction: clamped,
            targetScrollOffset: nextOffset,
            targetPageIndex: approxIdx,
            targetPage: approxIdx + 1,
            progressPercent: Math.round(clamped * 100),
          };
        }
        const nextIdx = canScroll
          ? resolveActiveSectionIndex(stops, nextOffset, effectiveMax)
          : resolveTileIndexFromFraction(clamped, count);
        if (nextIdx !== activeStopIdx) {
          emitMinimalJumpCue(activeStopIdx, nextIdx);
        }
        setActiveMinimalTileIndex(nextIdx);
        setStartScrollProgress(clamped);
        setMinimalScrollStats((prev) => ({ ...prev, scrollPos: nextOffset }));
        const scroller = minimalScrollRef.current;
        if (scroller && canScroll) {
          markProgrammaticScroll(80);
          scroller.scrollTop = nextOffset;
        }
        return {
          fraction: clamped,
          targetScrollOffset: nextOffset,
          targetPageIndex: nextIdx,
          targetPage: nextIdx + 1,
          progressPercent: Math.round(clamped * 100),
        };
      },
    };
  }, [
    activeMinimalTileIndex,
    emitMinimalJumpCue,
    markProgrammaticScroll,
    minimalJumpCue,
    minimalScrollStats,
    minimalSimScroll,
    minimalTileCount,
    minimalTileIndexItems,
    scrollToMinimalTile,
    scrubberRailState.prefs.scrollStrategy,
    scrubberRailState.prefs.stepPx,
    startScrollProgress,
    stepMinimalByOffset,
    uiScrollModeState.simulatedActive,
  ]);

  // Level 2 (worlds / browser / help) section measurement & universal scrubber bridge
  const measureSubmenuSections = React.useCallback(() => {
    if (activeSubmenu === null || activeSubmenu === 'settings') return;
    const scroller = submenuBodyScrollRef.current;
    if (!scroller) return;
    const scrollerRect = scroller.getBoundingClientRect();
    const clientSize = Math.max(1, Math.round(scroller.clientHeight));
    const scrollSize = Math.max(clientSize, Math.round(scroller.scrollHeight));
    const maxScroll = Math.max(0, scrollSize - clientSize);
    const scrollPos = Math.max(0, Math.min(maxScroll, Math.round(scroller.scrollTop)));
    const overscrollTailSpanPx = measureOverscrollTailSpanPx(scroller, scrollSize);

    const sections: Array<{ id: string; label: string; offsetPx: number; spanPx: number }> = [];
    scroller.querySelectorAll<HTMLElement>('[data-scrub-section]').forEach((node, idx) => {
      if (node.offsetParent === null) return;
      const rect = node.getBoundingClientRect();
      const rawLabel = node.getAttribute('data-scrub-section')?.trim() || `板块 ${idx + 1}`;
      sections.push({
        id: node.id || `submenu-sec-${idx}-${rawLabel}`,
        label: rawLabel,
        offsetPx: Math.max(0, Math.min(maxScroll, Math.round(rect.top - scrollerRect.top + scroller.scrollTop))),
        spanPx: Math.max(18, Math.round(rect.height)),
      });
    });

    const progressMaxScroll = computeContentProgressMaxScroll({
      clientSize,
      scrollSize,
      overscrollTailSpanPx,
      sectionOffsets: sections.map((s) => s.offsetPx),
    });
    submenuProgressMaxRef.current = progressMaxScroll;
    if (progressMaxScroll > 4) {
      const nextProg = computeContentProgress(scrollPos, progressMaxScroll);
      setSubmenuScrollProgress((prev) => (Math.abs(prev - nextProg) < 0.004 ? prev : nextProg));
    }

    setSubmenuScrollStats((prev) => {
      const sectionsSame =
        prev.sections.length === sections.length &&
        prev.sections.every(
          (s, i) =>
            s.id === sections[i].id &&
            s.label === sections[i].label &&
            s.offsetPx === sections[i].offsetPx &&
            s.spanPx === sections[i].spanPx,
        );
      if (
        prev.scrollPos === scrollPos &&
        prev.clientSize === clientSize &&
        prev.scrollSize === scrollSize &&
        prev.maxScroll === maxScroll &&
        prev.progressMaxScroll === progressMaxScroll &&
        prev.overscrollTailSpanPx === overscrollTailSpanPx &&
        sectionsSame
      ) {
        return prev;
      }
      return {
        scrollPos,
        clientSize,
        scrollSize,
        maxScroll,
        progressMaxScroll,
        overscrollTailSpanPx,
        sections: sectionsSame ? prev.sections : sections,
      };
    });
  }, [activeSubmenu]);

  useEffect(() => {
    if (activeSubmenu === null || activeSubmenu === 'settings') return;
    const scroller = submenuBodyScrollRef.current;
    if (!scroller) return;
    measureSubmenuSections();
    const rafId = window.requestAnimationFrame(() => measureSubmenuSections());
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => measureSubmenuSections())
        : null;
    ro?.observe(scroller);
    const mo =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => measureSubmenuSections())
        : null;
    mo?.observe(scroller, { childList: true, subtree: true, attributes: false });
    window.addEventListener('resize', measureSubmenuSections);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      mo?.disconnect();
      window.removeEventListener('resize', measureSubmenuSections);
    };
  }, [activeSubmenu, worldsTab, advancedOpen, measureSubmenuSections]);

  const emitSubmenuJumpCue = React.useCallback(
    (fromIdx: number, toIdx: number, fromFrac: number, toFrac: number, total: number) => {
      const cue = computeScrollJumpCue({
        fromIndex: fromIdx,
        toIndex: toIdx,
        fromFraction: fromFrac,
        toFraction: toFrac,
        totalCount: total,
      });
      if (!cue) return;
      setSubmenuJumpCue(cue);
      if (submenuJumpCueTimerRef.current !== null) {
        window.clearTimeout(submenuJumpCueTimerRef.current);
      }
      submenuJumpCueTimerRef.current = window.setTimeout(() => {
        setSubmenuJumpCue(null);
        submenuJumpCueTimerRef.current = null;
      }, 2000);
    },
    [],
  );

  const markProgrammaticSubmenuScroll = React.useCallback((durationMs = 120) => {
    programmaticSubmenuScrollRef.current = true;
    if (programmaticSubmenuScrollTimerRef.current !== null) {
      window.clearTimeout(programmaticSubmenuScrollTimerRef.current);
    }
    programmaticSubmenuScrollTimerRef.current = window.setTimeout(() => {
      programmaticSubmenuScrollRef.current = false;
      programmaticSubmenuScrollTimerRef.current = null;
    }, durationMs);
  }, []);

  const submenuTileBridge = useMemo<PagedScrollBridge | null>(() => {
    if (activeSubmenu === null || activeSubmenu === 'settings') return null;
    const strategy = scrubberRailState.prefs.scrollStrategy;
    const stepPx = scrubberRailState.prefs.stepPx;
    const canScroll = submenuScrollStats.progressMaxScroll > 4;
    const effectiveMax = canScroll ? submenuScrollStats.progressMaxScroll : 1000;
    const rawSections = submenuScrollStats.sections;
    const hasSections = rawSections.length > 1;
    const contentScrollSize = canScroll
      ? Math.max(
          submenuScrollStats.clientSize + effectiveMax,
          submenuScrollStats.scrollSize - submenuScrollStats.overscrollTailSpanPx,
        )
      : Math.max(1, rawSections.reduce((acc, s) => acc + s.spanPx, 0));
    const activeProg = canScroll
      ? computeContentProgress(submenuScrollStats.scrollPos, submenuScrollStats.progressMaxScroll)
      : submenuScrollProgress;
    const activeScrollPos = canScroll
      ? Math.min(submenuScrollStats.scrollPos, effectiveMax)
      : Math.round(activeProg * effectiveMax);
    const metrics = computePagedScrollMetrics({
      scrollPos: activeScrollPos,
      clientSize: canScroll ? submenuScrollStats.clientSize : 250,
      scrollSize: canScroll ? contentScrollSize : 250 + effectiveMax,
    });
    const resolvedMetrics = {
      ...metrics,
      hasOverflow: true,
      maxScroll: effectiveMax,
      progress: activeProg,
    };
    const sectionStops = hasSections
      ? buildSectionStops(
          rawSections.map((s, idx) => ({
            ...s,
            offsetPx: canScroll
              ? s.offsetPx
              : Math.round(computeTileIndexProgress(idx, rawSections.length) * effectiveMax),
          })),
          effectiveMax,
          contentScrollSize,
        )
      : [];
    const activeSecIdx = hasSections
      ? canScroll
        ? resolveActiveSectionIndex(sectionStops, activeScrollPos, effectiveMax)
        : clampTileIndex(activeSubmenuSectionIndex, sectionStops.length)
      : resolvedMetrics.currentPageIndex;

    const scrollSubmenuToOffset = (targetOffset: number, nextIdx: number, forceInstant = false) => {
      const scroller = submenuBodyScrollRef.current;
      const clamped = Math.max(0, Math.min(effectiveMax, targetOffset));
      const effectiveBehavior = forceInstant ? 'auto' : uiScrollModeState.effectiveBehavior;
      const fromFrac = resolvedMetrics.progress;
      const toFrac = effectiveMax > 0 ? clamped / effectiveMax : 0;
      const total = hasSections ? sectionStops.length : resolvedMetrics.totalPages;
      emitSubmenuJumpCue(activeSecIdx, nextIdx, fromFrac, toFrac, total);
      setActiveSubmenuSectionIndex(nextIdx);
      if (forceInstant || !uiScrollModeState.simulatedActive || !canScroll) {
        setSubmenuScrollProgress(toFrac);
        setSubmenuScrollStats((prev) => ({ ...prev, scrollPos: clamped }));
      }
      if (scroller && canScroll) {
        markProgrammaticSubmenuScroll(
          !forceInstant && (effectiveBehavior === 'smooth' || uiScrollModeState.simulatedActive)
            ? 560
            : 80,
        );
        if (forceInstant) {
          submenuSimScroll.cancelMomentum();
          scroller.scrollTop = clamped;
        } else if (uiScrollModeState.simulatedActive) {
          submenuSimScroll.scrollToTarget(clamped);
        } else if (effectiveBehavior === 'auto') {
          scroller.scrollTop = clamped;
        } else {
          scroller.scrollTo({ top: clamped, behavior: 'smooth' });
        }
      }
    };

    return {
      metrics: {
        ...resolvedMetrics,
        currentPageIndex: activeSecIdx,
        currentPage: activeSecIdx + 1,
        totalPages: hasSections ? sectionStops.length : resolvedMetrics.totalPages,
      },
      sectionStops,
      activeSectionIndex: activeSecIdx,
      activeSectionLabel: hasSections ? (sectionStops[activeSecIdx]?.label ?? null) : null,
      usesSections: hasSections,
      jumpCue: submenuJumpCue,
      goToPage: (idx: number) => {
        const count = hasSections ? sectionStops.length : resolvedMetrics.totalPages;
        const targetIdx = clampTileIndex(idx, count);
        const offset = hasSections
          ? (sectionStops[targetIdx]?.offsetPx ?? 0)
          : Math.round(computeTileIndexProgress(targetIdx, count) * effectiveMax);
        scrollSubmenuToOffset(offset, targetIdx);
      },
      stepPage: (delta: number) => {
        const dir: -1 | 1 = delta < 0 ? -1 : 1;
        const count = hasSections ? sectionStops.length : resolvedMetrics.totalPages;
        if (strategy === 'continuous_px') {
          if (uiScrollModeState.simulatedActive && canScroll) {
            markProgrammaticSubmenuScroll(560);
            submenuSimScroll.applyImpulse(dir * stepPx);
            return;
          }
          const offset = computeFixedPixelStepOffset(
            activeScrollPos,
            effectiveMax,
            dir,
            stepPx,
          );
          const nextIdx = hasSections
            ? resolveActiveSectionIndex(sectionStops, offset, effectiveMax)
            : resolveTileIndexFromFraction(effectiveMax > 0 ? offset / effectiveMax : 0, count);
          scrollSubmenuToOffset(offset, nextIdx);
          return;
        }
        if (strategy === 'page' || !hasSections) {
          const pageStops = computeFixedPageStops(
            canScroll ? submenuScrollStats.clientSize : 250,
            effectiveMax,
            24,
          );
          const offset = resolveDirectionalSnapOffset(
            pageStops,
            activeScrollPos,
            effectiveMax,
            dir,
            4,
          );
          const nextIdx = hasSections
            ? resolveActiveSectionIndex(sectionStops, offset, effectiveMax)
            : clampTileIndex(activeSecIdx + dir, count);
          scrollSubmenuToOffset(offset, nextIdx);
          return;
        }
        const targetIdx = clampTileIndex(activeSecIdx + dir, count);
        const offset = sectionStops[targetIdx]?.offsetPx ?? 0;
        scrollSubmenuToOffset(offset, targetIdx);
      },
      scrubToFraction: (frac: number) => {
        const clamped = Math.max(0, Math.min(1, frac));
        const offset = clamped * effectiveMax;
        const count = hasSections ? sectionStops.length : resolvedMetrics.totalPages;
        const nextIdx = hasSections
          ? resolveActiveSectionIndex(sectionStops, offset, effectiveMax)
          : resolveTileIndexFromFraction(clamped, count);
        scrollSubmenuToOffset(offset, nextIdx, true);
        return {
          fraction: clamped,
          targetScrollOffset: offset,
          targetPageIndex: nextIdx,
          targetPage: nextIdx + 1,
          progressPercent: Math.round(clamped * 100),
        };
      },
    };
  }, [
    activeSubmenu,
    activeSubmenuSectionIndex,
    emitSubmenuJumpCue,
    markProgrammaticSubmenuScroll,
    scrubberRailState.prefs.scrollStrategy,
    scrubberRailState.prefs.stepPx,
    submenuJumpCue,
    submenuScrollProgress,
    submenuScrollStats,
    submenuSimScroll,
    uiScrollModeState.effectiveBehavior,
    uiScrollModeState.simulatedActive,
  ]);

  const activeLevel2Bridge: PagedScrollBridge | null =
    activeSubmenu === 'settings' ? (settingsBridge?.scrollBridge ?? null) : submenuTileBridge;
  const displayLevel2JumpCue = jumpTrackingRule.showSeamAndBannerCues
    ? (activeLevel2Bridge?.jumpCue ?? null)
    : null;

  useEffect(() => {
    const cue = activeLevel2Bridge?.jumpCue;
    if (!cue || cue.direction === 'none' || !jumpTrackingRule.animateLeftAnchorOnly) return;
    if (cue.timestamp === lastSubmenuJumpTsRef.current) return;
    lastSubmenuJumpTsRef.current = cue.timestamp;
    setSubmenuJumpSlide((prev) => ({
      direction: cue.direction === 'backward' ? 'backward' : 'forward',
      seq: (prev?.seq ?? 0) + 1,
    }));
    if (submenuJumpSlideTimerRef.current !== null) {
      window.clearTimeout(submenuJumpSlideTimerRef.current);
    }
    submenuJumpSlideTimerRef.current = window.setTimeout(() => {
      setSubmenuJumpSlide(null);
      submenuJumpSlideTimerRef.current = null;
    }, 600);
  }, [activeLevel2Bridge?.jumpCue, jumpTrackingRule.animateLeftAnchorOnly]);

  const handleSettingsBridgeChange = React.useCallback(
    (state: SettingsHeaderBridgeState | null) => {
      setSettingsBridge(state);
    },
    [],
  );

  const handleTutorialAction = React.useCallback((actionId: TutorialActionId) => {
    setLogoMenuOpen(false);
    setStyleDropdownOpen(false);
    setSubmenuMoreOpen(false);
    if (actionId === 'open_worlds') setActiveSubmenu('worlds');
    else if (actionId === 'open_browser') setActiveSubmenu('browser');
    else if (actionId === 'open_settings') setActiveSubmenu('settings');
    else if (actionId === 'open_help') setActiveSubmenu('help');
  }, []);

  useEffect(() => {
    saveSeedTiles(tiles);
  }, [tiles]);

  useEffect(() => {
    setSubmenuMoreOpen(false);
    setLogoMenuOpen(false);
    setStyleDropdownOpen(false);
    setSubmenuScrollProgress(0);
    setActiveSubmenuSectionIndex(0);
    setSubmenuJumpCue(null);
    submenuProgressMaxRef.current = 0;
    setSubmenuScrollStats({
      scrollPos: 0,
      clientSize: 100,
      scrollSize: 100,
      maxScroll: 0,
      progressMaxScroll: 0,
      overscrollTailSpanPx: 0,
      sections: [],
    });
    if (submenuBodyScrollRef.current) {
      submenuBodyScrollRef.current.scrollTop = 0;
    }
    if (activeSubmenu !== 'settings') {
      setSettingsBridge(null);
    }
  }, [activeSubmenu]);

  useEffect(() => {
    if (!isHeaderCompact) {
      setLogoMenuOpen(false);
      setStyleDropdownOpen(false);
    }
  }, [isHeaderCompact]);

  useEffect(() => {
    if (activeSubmenu !== null) return;
    const headerEl = startHeaderRef.current;
    const measureEl = startHeaderMeasureRef.current;
    if (!headerEl || !measureEl) return;

    const evaluate = () => {
      const available = headerEl.clientWidth;
      const required = measureEl.scrollWidth + 24;
      setIsHeaderCompact((prev) => {
        if (available < 768) return true;
        if (prev) {
          return available < required + 28;
        }
        return available < required;
      });
    };

    evaluate();
    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => evaluate()) : null;
    ro?.observe(headerEl);
    window.addEventListener('resize', evaluate);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', evaluate);
    };
  }, [activeSubmenu, iconOnlyMode, appearanceMode, densityMode, config?.muted, zenViewport, hasSubmenuUpdate]);

  useEffect(() => {
    if (!logoMenuOpen && !styleDropdownOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.('[data-app-modal-portal="true"]')) return;
      if (logoMenuOpen && logoMenuRef.current && !logoMenuRef.current.contains(target)) {
        setLogoMenuOpen(false);
      }
      if (
        styleDropdownOpen &&
        styleDropdownRef.current &&
        !styleDropdownRef.current.contains(target)
      ) {
        setStyleDropdownOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [logoMenuOpen, styleDropdownOpen]);

  useEffect(() => {
    if (!submenuMoreOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.('[data-app-modal-portal="true"]')) return;
      if (submenuMoreRef.current && !submenuMoreRef.current.contains(target)) {
        setSubmenuMoreOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [submenuMoreOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.querySelector('[data-app-modal-portal="true"]')) return;
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        if (logoMenuOpen) {
          e.preventDefault();
          setLogoMenuOpen(false);
          return;
        }
        if (styleDropdownOpen) {
          e.preventDefault();
          setStyleDropdownOpen(false);
          return;
        }
        if (!activeSubmenu) return;
        e.preventDefault();
        if (submenuMoreOpen) {
          setSubmenuMoreOpen(false);
          return;
        }
        setActiveSubmenu(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeSubmenu, submenuMoreOpen, logoMenuOpen, styleDropdownOpen]);

  const activePlanetTile = useMemo(
    () =>
      planetTiles.find((t) => t.id === selectedPlanetId) ??
      planetTiles[0] ??
      null,
    [planetTiles, selectedPlanetId],
  );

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

  const updatePlanetById = (
    id: string,
    updater: (tile: PlanetTileItem) => PlanetTileItem,
  ) => {
    setTiles((prev) =>
      prev.map((t) => (t.id === id ? { ...updater(t), updatedAt: Date.now() } : t)),
    );
  };

  const updateActivePlanetConfig = (partial: Partial<PlanetSeedConfig>) => {
    if (!activePlanetTile) return;
    updatePlanetById(activePlanetTile.id, (t) => ({
      ...t,
      config: { ...t.config, ...partial },
    }));
  };

  const handleAddCustomPlanet = () => {
    const created = createCustomSeedTile(
      activePlanetTile
        ? {
            ...activePlanetTile.config,
            seed: Math.floor(100000 + Math.random() * 899999),
          }
        : undefined,
    );
    setTiles((prev) => [created, ...prev]);
    setSelectedPlanetId(created.id);
    setWorldsTab('presets');
  };

  const handleDuplicatePlanet = (source: PlanetTileItem) => {
    const clone = createCustomSeedTile(
      { ...source.config },
      `${source.title} · 副本`,
      source.notes,
      source.accent,
    );
    setTiles((prev) => [clone, ...prev]);
    setSelectedPlanetId(clone.id);
  };

  const handleDeletePlanet = (id: string) => {
    setTiles((prev) => {
      const remainingPlanets = prev.filter(
        (t) => (t.kind ?? 'planet') === 'planet' && t.id !== id,
      );
      if (remainingPlanets.length === 0) return prev;
      if (selectedPlanetId === id) {
        setSelectedPlanetId(remainingPlanets[0].id);
      }
      return prev.filter((t) => t.id !== id);
    });
  };

  const handleResetPlanets = () => {
    const fresh = resetStarterTiles();
    setTiles(fresh);
    const first = fresh.find((t) => (t.kind ?? 'planet') === 'planet');
    if (first) setSelectedPlanetId(first.id);
  };

  const handleRandomSeed = () => {
    const nextSeed = Math.floor(100000 + Math.random() * 899999);
    setSeedText(String(nextSeed));
    updateActivePlanetConfig({ seed: nextSeed });
  };

  const handleApplyCode = () => {
    const decoded = decodeSeedCode(codeInput);
    if (!decoded) {
      setCodeNotice('种子编码无效（支持 TS3|... / TS2|... / TS1-...）');
      return;
    }
    updateActivePlanetConfig(decoded);
    setSeedText(String(decoded.seed));
    setCodeNotice('已将复合编码参数写入当前星球');
  };

  const planetConfigForLaunch = activePlanetTile?.config ?? DEFAULT_SEED_CONFIG;
  const launchUrl = useMemo(
    () => buildNewTabLaunchUrl(planetConfigForLaunch),
    [planetConfigForLaunch],
  );
  const titleArchitectureSnapshot = useMemo(
    () =>
      architectureModalOpen
        ? buildSelfArchitectureSnapshot({
            runtimePhase: 'title',
            seedConfig: planetConfigForLaunch,
            sandboxConfig: config,
            backendInfo,
          })
        : null,
    [architectureModalOpen, backendInfo, config, planetConfigForLaunch],
  );

  const adaptCfg = resolveBrowserAdaptConfig(config?.browserAdapt);
  const resolvedCaps = browserCaps ?? detectBrowserCapabilities();
  const enabledAdaptCount = useMemo(
    () =>
      (Object.keys(DEFAULT_BROWSER_ADAPT_CONFIG) as Array<keyof BrowserAdaptConfig>).filter(
        (k) => adaptCfg[k],
      ).length,
    [adaptCfg],
  );

  const patchBrowserAdapt = (partial: Partial<BrowserAdaptConfig>) => {
    onUpdateConfig?.({
      browserAdapt: { ...adaptCfg, ...partial },
    });
  };

  const latestSave = saves[0] ?? null;

  const qualityLabelMap: Record<RenderQualityPreset, string> = {
    performance: '性能优先',
    balanced: '均衡模式',
    high: '高画质',
    cinematic: '电影级光追',
    offline_raytraced: '离线光追',
  };

  const containerShort = resolvedCaps.isStandalonePwa
    ? 'PWA 独立窗'
    : resolvedCaps.isInIframe
      ? '嵌入框架'
      : resolvedCaps.isMobileEdge
        ? 'Edge 移动'
        : resolvedCaps.isIOS
          ? 'iOS Safari'
          : '桌面标准';

  const submenuMeta: Record<TitleSubmenuId, { num: string; label: string }> = {
    worlds: { num: '01', label: '星球存档与世界启动' },
    settings: { num: '02', label: '全局系统设置' },
    browser: { num: '03', label: '浏览器专项适配' },
    help: { num: '04', label: '系统帮助与指南' },
  };

  const tileWorldSpec = MAIN_LAUNCHER_TILE_SPECS[0];
  const tileSettingsSpec = MAIN_LAUNCHER_TILE_SPECS[1];
  const tileBrowserSpec = MAIN_LAUNCHER_TILE_SPECS[2];
  const tileHelpSpec = MAIN_LAUNCHER_TILE_SPECS[3];
  const tileFullscreenSpec = MAIN_LAUNCHER_TILE_SPECS[4];

  const activeCameraMode: CameraMode = config?.cameraMode ?? 'explorer';
  const activeTerrainMode = config?.terrainRenderMode ?? 'smooth';
  const activeMuted = Boolean(config?.muted);
  const activeCoordGrid = Boolean(config?.showCoordGrid);
  const activeWireframe = Boolean(config?.wireframe);
  const activeOrbitUnlocked = Boolean(config?.orbitCameraUnlocked);
  const gpuBackendName =
    backendInfo?.backend ??
    (typeof navigator !== 'undefined' && 'gpu' in navigator ? 'WebGPU' : 'WebGL2');

  const activeStyleSpec = useMemo(
    () => TITLE_UI_STYLE_SPECS.find((s) => s.id === densityMode) ?? TITLE_UI_STYLE_SPECS[0],
    [densityMode],
  );
  const isLight = appearanceMode === 'light';
  const toggleAppearanceMode = () =>
    setAppearanceMode((prev) => (prev === 'light' ? 'dark' : 'light'));

  const isEditorialLight =
    isLight && (densityMode === 'swiss_editorial' || densityMode === 'constructivism');

  const tileStyle = (id: StartColorBlockId) => {
    const t = START_THEME_MAP[id];
    return {
      surface: isLight ? t.lightSurfaceClass : t.surfaceClass,
      title: isLight ? t.lightTitleClass : t.titleClass,
      index: isLight ? t.lightIndexClass : t.indexClass,
    };
  };

  const rootBgClass =
    activeSubmenu !== null
      ? isLight
        ? 'bg-[#f3f6fb] text-slate-950'
        : 'bg-[#060912] text-slate-100'
      : isLight
        ? densityMode === 'swiss_editorial'
          ? 'bg-[#f4f1ea] text-stone-950'
          : densityMode === 'constructivism'
            ? 'bg-[#ebe5d6] text-neutral-950'
            : densityMode === 'orbital_glass'
              ? 'bg-[#e6f0fa] text-slate-900'
              : densityMode === 'arcade_voxel'
                ? 'bg-[#fdf6d8] text-slate-950'
                : densityMode === 'biolab_console'
                  ? 'bg-[#e9f5ef] text-emerald-950'
                  : densityMode === 'macos_dock'
                    ? 'bg-[#edf2f7] text-slate-900'
                    : densityMode === 'scifi_command'
                      ? 'bg-[#e6f1f8] text-slate-950'
                      : densityMode === 'spore_galaxy'
                        ? 'bg-[#eef2fb] text-slate-900'
                        : densityMode === 'planetary_atlas'
                          ? 'bg-[#e9f0f7] text-slate-900'
                          : densityMode === 'astronomical_codex'
                            ? 'bg-[#f5ebd9] text-stone-950'
                            : 'bg-[#eef3f9] text-slate-950'
        : densityMode === 'swiss_editorial'
          ? 'bg-[#121110] text-stone-100'
          : densityMode === 'constructivism'
            ? 'bg-[#171311] text-stone-100'
            : densityMode === 'biolab_console'
              ? 'bg-[#030d0a] text-emerald-50'
              : densityMode === 'arcade_voxel'
                ? 'bg-[#0b061a] text-slate-100'
                : densityMode === 'scifi_command'
                  ? 'bg-[#030914] text-cyan-50'
                  : densityMode === 'spore_galaxy'
                    ? 'bg-[#050314] text-indigo-50'
                    : densityMode === 'planetary_atlas'
                      ? 'bg-[#040b18] text-slate-100'
                      : densityMode === 'astronomical_codex'
                        ? 'bg-[#0d0a08] text-amber-50'
                        : 'bg-[#060912] text-slate-100';

  const headerChromeClass = isLight
    ? densityMode === 'constructivism'
      ? 'rounded-none border-2 border-neutral-950 bg-[#f6f1e4] text-neutral-950 shadow-[4px_4px_0_#111111]'
      : densityMode === 'swiss_editorial'
        ? 'rounded-none border-2 border-stone-900 bg-white text-stone-950 shadow-[4px_4px_0_#1c1917]'
        : densityMode === 'orbital_glass' ||
            densityMode === 'macos_dock' ||
            densityMode === 'spore_galaxy' ||
            densityMode === 'planetary_atlas'
          ? 'rounded-xl border border-slate-300/90 bg-white/85 backdrop-blur-md text-slate-950 shadow-xs'
          : densityMode === 'arcade_voxel'
            ? 'rounded-none border-2 border-slate-900 bg-[#fffdf2] text-slate-950 shadow-[4px_4px_0_#7c3aed]'
            : densityMode === 'biolab_console'
              ? 'rounded-sm border border-emerald-700/45 bg-white/95 text-emerald-950 shadow-xs'
              : densityMode === 'scifi_command'
                ? 'rounded-xs border border-cyan-700/55 bg-white/95 text-slate-950'
                : densityMode === 'astronomical_codex'
                  ? 'rounded-sm border border-amber-800/45 bg-[#fbf5ea] text-stone-950'
                  : 'rounded-sm border border-slate-300 bg-white/95 text-slate-950 shadow-xs'
    : densityMode === 'constructivism'
      ? 'rounded-none border-2 border-amber-400/60 bg-[#1c1613] text-stone-100 shadow-[4px_4px_0_#dc2626]'
      : densityMode === 'swiss_editorial'
        ? 'rounded-none border-2 border-stone-500/80 bg-[#1a1816] text-stone-100 shadow-[4px_4px_0_#dc2626]'
        : densityMode === 'orbital_glass'
          ? 'rounded-xl border border-cyan-300/25 bg-[#09182d]/65 backdrop-blur-md'
          : densityMode === 'arcade_voxel'
            ? 'rounded-none border-2 border-yellow-300/70 bg-[#120b29] shadow-[4px_4px_0_#2e1065]'
            : densityMode === 'biolab_console'
              ? 'rounded-sm border border-emerald-500/40 bg-[#051b14]/95'
              : densityMode === 'macos_dock' ||
                  densityMode === 'spore_galaxy' ||
                  densityMode === 'planetary_atlas'
                ? 'rounded-xl border border-slate-400/25 bg-[#0a1328]/85 backdrop-blur-md'
                : densityMode === 'scifi_command'
                  ? 'rounded-xs border border-cyan-400/45 bg-[#04101d]/95'
                  : densityMode === 'astronomical_codex'
                    ? 'rounded-sm border border-amber-500/45 bg-[#161009]/95'
                    : 'rounded-sm border border-slate-700/70 bg-[#0b1222]/95';

  const dockSide = scrubberRailState.prefs.dockSide;
  const isSideDocked = dockSide === 'left' || dockSide === 'right';
  const isFullWidthScrubber =
    scrubberRailState.prefs.variant === 'fullwidth' ||
    scrubberRailState.prefs.variant === 'ruler';
  const edgeMarginCls =
    dockSide === 'right'
      ? 'ml-auto mr-0'
      : dockSide === 'left'
        ? 'mr-auto ml-0'
        : 'mx-auto';
  const startRawMaxScroll = minimalScrollStats.progressMaxScroll;
  const startRawScrollPos =
    startRawMaxScroll > 4
      ? Math.min(minimalScrollStats.scrollPos, startRawMaxScroll)
      : minimalScrollStats.scrollPos;
  const startContentScrollSize =
    startRawMaxScroll > 4
      ? Math.max(
          minimalScrollStats.clientSize + startRawMaxScroll,
          minimalScrollStats.scrollSize - minimalScrollStats.overscrollTailSpanPx,
        )
      : minimalScrollStats.clientSize;
  const startViewportSpanFraction =
    startRawMaxScroll > 4
      ? Math.max(0.08, Math.min(1, minimalScrollStats.clientSize / Math.max(1, startContentScrollSize)))
      : 0.25;
  const level2ViewportSpanFraction =
    activeLevel2Bridge && activeLevel2Bridge.metrics.scrollSize > 0
      ? Math.max(0.06, Math.min(1, activeLevel2Bridge.metrics.clientSize / activeLevel2Bridge.metrics.scrollSize))
      : 0.25;
  const level2RawScrollPos = activeLevel2Bridge?.metrics.scrollPos ?? 0;
  const level2RawMaxScroll = activeLevel2Bridge?.metrics.maxScroll ?? 0;

  return (
    <div
      data-testid="title-launcher"
      data-title-screen="true"
      data-ts-ui-zoom-layer="true"
      data-ui-style={densityMode}
      data-appearance={appearanceMode}
      className={`fixed inset-0 z-20 flex flex-col overflow-hidden select-none transition-colors ${rootBgClass}`}
    >
      {/* Lightweight 2D Astrolabe & Meridian Blueprint Backdrop (Zero 3D / Zero GPU Cost) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className={`absolute inset-0 w-full h-full pointer-events-none ${
          isLight ? 'opacity-25' : 'opacity-40'
        }`}
      >
        <defs>
          <radialGradient id="ts-title-sky" cx="30%" cy="42%" r="72%">
            <stop
              offset="0%"
              stopColor={
                isLight
                  ? densityMode === 'constructivism'
                    ? '#d8ccb4'
                    : densityMode === 'spore_galaxy'
                      ? '#c7d2fe'
                      : densityMode === 'astronomical_codex'
                        ? '#e6d3b3'
                        : '#cbd5e1'
                  : densityMode === 'constructivism'
                    ? '#3b1912'
                    : densityMode === 'spore_galaxy'
                      ? '#250e4d'
                      : densityMode === 'astronomical_codex'
                        ? '#2b1b0a'
                        : '#0e223d'
              }
              stopOpacity="0.52"
            />
            <stop offset="55%" stopColor={isLight ? '#e2e8f0' : '#081020'} stopOpacity="0.22" />
            <stop offset="100%" stopColor={isLight ? '#f4f1ea' : '#060912'} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#ts-title-sky)" />
        <g
          stroke={isLight ? 'rgba(28, 25, 23, 0.14)' : 'rgba(148, 163, 184, 0.1)'}
          strokeWidth="1"
          fill="none"
        >
          <circle cx="440" cy="450" r="220" strokeDasharray="3 7" />
          <circle cx="440" cy="450" r="340" />
          <circle cx="440" cy="450" r="470" strokeDasharray="1 9" />
          <ellipse cx="440" cy="450" rx="520" ry="155" transform="rotate(-18 440 450)" />
          <line x1="0" y1="450" x2="1440" y2="450" strokeDasharray="2 8" />
          <line x1="440" y1="0" x2="440" y2="900" strokeDasharray="2 8" />
        </g>
      </svg>

      {/* LEVEL 1: INTERACTIVE START DESKTOP (Zero 3D / Zero GPU Cost) */}
      {activeSubmenu === null && densityMode === 'chronometer_wide' ? (
        <div className="relative z-10 flex-1 min-h-0 w-full overflow-hidden">
          <ChronometerWideLauncher
            appearanceMode={appearanceMode}
            onToggleAppearance={toggleAppearanceMode}
            densityMode={densityMode}
            onChangeDensityMode={setDensityMode}
            planetTiles={planetTiles}
            activePlanetTile={activePlanetTile}
            planetConfigForLaunch={planetConfigForLaunch}
            latestSave={latestSave}
            saves={saves}
            seedText={seedText}
            isGenerating={isGenerating}
            uiLayoutMode={uiLayoutMode}
            gravityScale={gravityScale}
            qualityTier={qualityTier}
            qualityLabel={qualityLabelMap[qualityTier]}
            gpuBackendName={gpuBackendName}
            fullscreenMode={fullscreenMode}
            onSelectPlanetTile={setSelectedPlanetId}
            onChangeSeedText={(v) => {
              setSeedText(v);
              updateActivePlanetConfig({ seed: hashSeedString(v || '1') });
            }}
            onRandomSeed={handleRandomSeed}
            onUpdatePlanetConfig={updateActivePlanetConfig}
            onGenerateAndEnter={onGenerateAndEnter}
            onLoadSaveSlot={onLoadSaveSlot}
            onOpenSubmenu={setActiveSubmenu}
            onChangeUiLayoutMode={onChangeUiLayoutMode}
            onChangeGravityScale={onChangeGravityScale}
            onToggleFullscreen={onToggleFullscreen}
          />
        </div>
      ) : activeSubmenu === null ? (
        <div
          data-scrubber-dock={dockSide}
          data-jump-tracking={scrubberRailState.prefs.jumpTrackingMode}
          data-jump-slide={
            startJumpSlide && jumpTrackingRule.animateLeftAnchorOnly
              ? `${startJumpSlide.direction}-${startJumpSlide.seq % 2}`
              : undefined
          }
          className={`relative z-10 flex-1 min-h-0 flex overflow-hidden ${
            isSideDocked ? 'flex-row' : 'flex-col'
          }`}
        >
          {/* Left Docked Vertical Precision Scrubber Rail (Universal across all 12 styles) */}
          {dockSide === 'left' && (
            <DockablePrecisionScrubber
              bridge={minimalTileBridge}
              prefs={scrubberRailState.prefs}
              onUpdatePrefs={scrubberRailState.updatePrefs}
              viewportSpanFraction={startViewportSpanFraction}
              rawScrollPos={startRawScrollPos}
              rawMaxScroll={startRawMaxScroll}
              jumpCue={minimalJumpCue}
              isLight={isLight}
              testId="minimal-tile-scrubber"
              onDragStateChange={(dragging) => {
                if (dragging) {
                  setLogoMenuOpen(false);
                  setStyleDropdownOpen(false);
                }
              }}
            />
          )}

          {/* Main Column (Header + Independent Scrollable Content + Optional Bottom Scrubber) */}
          <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
          {/* Pinned Single-Row Header Wrapper (stays fixed while content below scrolls independently) */}
          <div
            className={`shrink-0 relative z-30 ${
              densityMode === 'minimal' ? 'px-1 pt-0.5' : 'px-2 sm:px-3 pt-1.5 sm:pt-2'
            }`}
          >
            <div className={`max-w-[1440px] w-full ${edgeMarginCls}`}>
              {/* Single-Row Adaptive Masthead (sibling UI shifts naturally toward docked side rail!) */}
              <header
                ref={startHeaderRef}
                data-header-compact={effectiveHeaderCompact ? 'true' : 'false'}
                data-header-align={dockSide}
                className={`relative z-30 shrink-0 flex flex-nowrap items-center overflow-visible ${
                  dockSide === 'right'
                    ? 'justify-between sm:justify-start sm:flex-row-reverse gap-1.5'
                    : dockSide === 'left'
                      ? 'justify-start gap-1.5'
                      : 'justify-between'
                } ${
                  densityMode === 'minimal'
                    ? 'px-1 py-0.5 gap-1'
                    : 'px-2 sm:px-3 py-1.5 gap-2'
                } ${headerChromeClass}`}
              >
              {/* Hidden single-row natural-width probe (no duplicate live update/PWA hooks) */}
              <div
                ref={startHeaderMeasureRef}
                aria-hidden="true"
                className="pointer-events-none invisible fixed -top-[9999px] left-0 flex flex-nowrap items-center gap-3 whitespace-nowrap text-xs"
              >
                <div className="flex items-center gap-2 shrink-0">
                  <span className="w-7 h-7 inline-block" />
                  <span className="font-display text-lg font-bold tracking-tight">Metabolism</span>
                  <span className="text-[11px]">
                    行星与细胞多尺度耗散体素沙盒 · {activeStyleSpec.label} · {isLight ? '白天' : '黑夜'}
                  </span>
                </div>
                <div className="flex items-center gap-0.5 p-0.5 shrink-0">
                  {TITLE_UI_STYLE_SPECS.map((spec) => (
                    <span key={spec.id} className="h-6 px-2 text-[11px] font-medium inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 inline-block" />
                      <span>{spec.shortLabel}</span>
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="h-7 px-2 text-[11px] inline-flex items-center gap-1">
                    <span className="w-3.5 h-3.5 inline-block" />
                    {!iconOnlyMode && <span>{isLight ? '白天' : '黑夜'}</span>}
                  </span>
                  <span className="h-7 px-2.5 text-[11px] inline-flex items-center gap-1">
                    v{CURRENT_VERSION_INFO.version}{hasSubmenuUpdate ? ' · 有更新' : ''}
                  </span>
                  <span className="h-7 px-2.5 text-[11px] inline-flex items-center gap-1">安装 PWA</span>
                  {onUpdateConfig && (
                    <span className="h-7 px-2 text-[11px] inline-flex items-center gap-1">
                      <span className="w-3.5 h-3.5 inline-block" />
                      {!iconOnlyMode && <span>{activeMuted ? '已静音' : '音效'}</span>}
                    </span>
                  )}
                  {onToggleZenViewport && (
                    <span className="h-7 px-2 text-[11px] inline-flex items-center gap-1">
                      <span className="w-3.5 h-3.5 inline-block" />
                      {!iconOnlyMode && <span>{zenViewport ? '净空已开' : '净空'}</span>}
                    </span>
                  )}
                  {onToggleIconOnlyMode && (
                    <span className="h-7 px-2 text-[11px] inline-flex items-center gap-1">
                      <span className="w-3.5 h-3.5 inline-block" />
                      {!iconOnlyMode && <span>标准标签</span>}
                    </span>
                  )}
                  {onOpenShare && (
                    <span className="h-7 px-2 text-[11px] inline-flex items-center gap-1">
                      <span className="w-3.5 h-3.5 inline-block" />
                      {!iconOnlyMode && <span>分享</span>}
                    </span>
                  )}
                  <span className="h-7 px-2 text-[11px] inline-flex items-center gap-1">
                    <span className="w-3.5 h-3.5 inline-block" />
                    {!iconOnlyMode && <span>架构蓝图</span>}
                  </span>
                </div>
              </div>

              {/* Brand Zone (clickable planet icon becomes secondary actions menu in compact/minimal mode) */}
              <div className="flex items-center gap-1.5 min-w-0 shrink-0">
                {effectiveHeaderCompact ? (
                  <div ref={logoMenuRef} className="relative shrink-0">
                    <button
                      type="button"
                      data-testid="title-logo-menu-btn"
                      aria-expanded={logoMenuOpen}
                      aria-haspopup="menu"
                      aria-label="打开功能与二级操作菜单"
                      title="点击展开外观、更新、安装、音效与工具菜单"
                      onClick={() => {
                        setStyleDropdownOpen(false);
                        setLogoMenuOpen((v) => !v);
                      }}
                      className={`relative h-7 px-0.5 rounded-xs flex items-center gap-0.5 cursor-pointer transition-colors ${
                        logoMenuOpen
                          ? isLight
                            ? 'bg-slate-200/90 ring-1 ring-sky-600/60'
                            : 'bg-slate-800/90 ring-1 ring-sky-400/70'
                          : isLight
                            ? 'hover:bg-slate-200/70'
                            : 'hover:bg-slate-800/70'
                      }`}
                    >
                      <svg viewBox="0 0 48 48" className="w-6 h-6 shrink-0" aria-hidden="true">
                        <circle cx="24" cy="24" r="15" fill="#0b1528" stroke="#38bdf8" strokeWidth="1.6" />
                        <ellipse
                          cx="24"
                          cy="24"
                          rx="21"
                          ry="6.5"
                          transform="rotate(-24 24 24)"
                          fill="none"
                          stroke="#f59e0b"
                          strokeWidth="1.3"
                          strokeDasharray="3 3"
                        />
                        <path
                          d="M12 22 Q22 15, 35 21"
                          fill="none"
                          stroke="#34d399"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                      </svg>
                      <ChevronDown
                        data-inline-icon="true"
                        className={`w-3 h-3 shrink-0 transition-transform ${
                          logoMenuOpen ? 'rotate-180' : ''
                        } ${isLight ? 'text-slate-600' : 'text-slate-300'}`}
                      />
                      {hasSubmenuUpdate && (
                        <span
                          aria-hidden="true"
                          className="absolute top-0.5 left-5 w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.95)]"
                        />
                      )}
                    </button>

                    {logoMenuOpen && (
                      <>
                        <div
                          aria-hidden="true"
                          onClick={() => setLogoMenuOpen(false)}
                          className="fixed inset-0 z-40 bg-black/25"
                        />
                        <div
                          role="menu"
                          data-testid="title-logo-menu"
                          className={`absolute top-full mt-1 z-50 w-[min(308px,calc(100vw-16px))] p-2 space-y-2 shadow-2xl ${
                            dockSide === 'right' ? 'left-0 sm:left-auto sm:right-0' : 'left-0'
                          } ${headerChromeClass}`}
                        >
                          {/* Display & Quick Switches */}
                          <div className="space-y-1">
                            <div className={`text-[10px] font-medium px-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                              显示与开关
                            </div>
                            <div className="grid grid-cols-2 gap-1">
                              <button
                                type="button"
                                data-testid="title-appearance-toggle-btn"
                                onClick={toggleAppearanceMode}
                                title={isLight ? '切换到黑夜模式' : '切换到白天模式'}
                                className={`h-8 px-2 rounded-xs border text-[11px] font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                                  isLight
                                    ? 'border-amber-600/70 bg-amber-100 hover:bg-amber-200 text-amber-950'
                                    : 'border-indigo-400/50 bg-[#101830] hover:border-amber-300/70 text-amber-200'
                                }`}
                              >
                                {isLight ? (
                                  <Sun className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                                ) : (
                                  <Moon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                                )}
                                <span>{isLight ? '白天' : '黑夜'}</span>
                              </button>

                              {onToggleIconOnlyMode && (
                                <button
                                  type="button"
                                  data-testid="title-icon-only-btn"
                                  onClick={onToggleIconOnlyMode}
                                  title={iconOnlyMode ? '切换图标与文字显示' : '切换精简无字模式'}
                                  className={`h-8 px-2 rounded-xs border text-[11px] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                                    isLight
                                      ? 'border-slate-300 bg-slate-50 hover:bg-slate-200 text-slate-900'
                                      : 'border-slate-700 bg-[#0d1425] hover:border-slate-500 text-slate-200'
                                  }`}
                                >
                                  {iconOnlyMode ? (
                                    <Eye className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-teal-700' : 'text-cyan-400'}`} />
                                  ) : (
                                    <EyeOff className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-slate-600' : 'text-slate-400'}`} />
                                  )}
                                  <span>{iconOnlyMode ? '精简图标' : '标准标签'}</span>
                                </button>
                              )}

                              {onUpdateConfig && (
                                <button
                                  type="button"
                                  data-testid="title-mute-btn"
                                  onClick={() => onUpdateConfig({ muted: !activeMuted })}
                                  title={activeMuted ? '开启系统音频' : '静音'}
                                  className={`h-8 px-2 rounded-xs border text-[11px] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                                    activeMuted
                                      ? isLight
                                        ? 'border-rose-700 bg-rose-100 text-rose-900'
                                        : 'border-rose-500/60 bg-rose-950/60 text-rose-200'
                                      : isLight
                                        ? 'border-slate-300 bg-slate-50 hover:bg-slate-200 text-slate-900'
                                        : 'border-slate-700 bg-[#0d1425] hover:border-slate-500 text-slate-200'
                                  }`}
                                >
                                  {activeMuted ? (
                                    <VolumeX className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-rose-700' : 'text-rose-300'}`} />
                                  ) : (
                                    <Volume2 className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-blue-700' : 'text-sky-300'}`} />
                                  )}
                                  <span>{activeMuted ? '已静音' : '音效'}</span>
                                </button>
                              )}

                              {onToggleZenViewport && (
                                <button
                                  type="button"
                                  data-testid="title-zen-btn"
                                  onClick={onToggleZenViewport}
                                  title="进入世界后启用净空无遮挡视口"
                                  className={`h-8 px-2 rounded-xs border text-[11px] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                                    zenViewport
                                      ? isLight
                                        ? 'border-violet-800 bg-violet-100 text-violet-950'
                                        : 'border-violet-400/80 bg-violet-950/70 text-violet-100'
                                      : isLight
                                        ? 'border-slate-300 bg-slate-50 hover:bg-slate-200 text-slate-900'
                                        : 'border-slate-700 bg-[#0d1425] hover:border-violet-400/60 text-slate-200'
                                  }`}
                                >
                                  <Layers className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-violet-700' : 'text-violet-300'}`} />
                                  <span>{zenViewport ? '净空已开' : '净空'}</span>
                                </button>
                              )}
                              <button
                                type="button"
                                data-testid="title-ui-scroll-mode-btn"
                                onClick={uiScrollModeState.toggleMode}
                                title={
                                  uiScrollModeState.mode === 'instant'
                                    ? '当前：即时定位（零动画开销），点击切换为模拟平滑（含加速度与积分）'
                                    : uiScrollModeState.mode === 'simulated'
                                      ? '当前：模拟平滑（鼠标滚轮离散输入经加速度/阻尼积分），点击切换为原生平滑'
                                      : uiScrollModeState.prefersReducedMotion
                                        ? '系统已开启减少动态效果，原生平滑自动回退即时定位'
                                        : '当前：原生平滑滚动，点击切换为即时定位'
                                }
                                className={`col-span-2 h-8 px-2 rounded-xs border text-[11px] font-medium flex items-center justify-between gap-1.5 cursor-pointer whitespace-nowrap ${
                                  uiScrollModeState.mode === 'simulated'
                                    ? isLight
                                      ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                                      : 'border-emerald-400/70 bg-emerald-950/60 text-emerald-100'
                                    : uiScrollModeState.mode === 'smooth' && !uiScrollModeState.prefersReducedMotion
                                      ? isLight
                                        ? 'border-sky-600 bg-sky-50 text-sky-950'
                                        : 'border-sky-400/70 bg-sky-950/60 text-sky-100'
                                      : isLight
                                        ? 'border-slate-300 bg-slate-50 hover:bg-slate-200 text-slate-900'
                                        : 'border-slate-700 bg-[#0d1425] hover:border-slate-500 text-slate-200'
                                }`}
                              >
                                <span className="flex items-center gap-1.5">
                                  <SlidersHorizontal className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-sky-700' : 'text-sky-400'}`} />
                                  <span>翻页滚动模式</span>
                                </span>
                                <span className="font-mono-tabular text-[10px]">
                                  {uiScrollModeState.mode === 'simulated'
                                    ? '模拟平滑'
                                    : uiScrollModeState.mode === 'instant'
                                      ? '即时(低负载)'
                                      : uiScrollModeState.prefersReducedMotion
                                        ? '即时(减少动态)'
                                        : '原生平滑'}
                                </span>
                              </button>
                            </div>

                            {/* Scrubber Dock Side & Scroll Strategy quick controls inside logo menu */}
                            <div className={`pt-1.5 border-t space-y-1 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                              <div className="flex items-center justify-between text-[10px] px-0.5">
                                <span className={isLight ? 'text-slate-500' : 'text-slate-400'}>滑块位置</span>
                                <span className="font-mono-tabular">
                                  {scrubberRailState.prefs.scrollStrategy === 'continuous_px'
                                    ? `±${scrubberRailState.prefs.stepPx}px`
                                    : SCRUBBER_STRATEGY_OPTIONS.find((o) => o.id === scrubberRailState.prefs.scrollStrategy)?.label}
                                </span>
                              </div>
                              <div className="grid grid-cols-4 gap-1">
                                {SCRUBBER_DOCK_OPTIONS.map((opt) => {
                                  const Icon = opt.Icon;
                                  const active = scrubberRailState.prefs.dockSide === opt.id;
                                  return (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      data-testid={`logo-menu-dock-${opt.id}`}
                                      onClick={() => scrubberRailState.setDockSide(opt.id)}
                                      className={`h-7 px-1 rounded-xs border text-[10.5px] font-medium flex items-center justify-center gap-0.5 cursor-pointer ${
                                        active
                                          ? isLight
                                            ? 'bg-sky-700 border-sky-800 text-white'
                                            : 'bg-sky-500/25 border-sky-400 text-sky-100'
                                          : isLight
                                            ? 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-200'
                                            : 'border-slate-700 bg-[#0d1425] text-slate-300 hover:border-slate-500'
                                      }`}
                                    >
                                      <Icon className="w-3 h-3 shrink-0" />
                                      <span>{opt.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                              <div className="grid grid-cols-3 gap-1">
                                {SCRUBBER_STRATEGY_OPTIONS.map((opt) => {
                                  const active = scrubberRailState.prefs.scrollStrategy === opt.id;
                                  return (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      data-testid={`logo-menu-strategy-${opt.id}`}
                                      onClick={() => scrubberRailState.setStrategy(opt.id)}
                                      className={`h-6.5 px-1 rounded-xs border text-[10px] font-medium cursor-pointer whitespace-nowrap ${
                                        active
                                          ? isLight
                                            ? 'bg-amber-600 border-amber-700 text-white'
                                            : 'bg-amber-400/25 border-amber-400 text-amber-100'
                                          : isLight
                                            ? 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-200'
                                            : 'border-slate-700 bg-[#0d1425] text-slate-300 hover:border-slate-500'
                                      }`}
                                    >
                                      {opt.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>

                          {/* Version Update & PWA Install */}
                          <div className={`pt-1.5 border-t space-y-1 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                            <div className={`text-[10px] font-medium px-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                              版本与安装
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <AppUpdateControl
                                compact
                                alwaysShowVersionLabel
                                launchUrl={launchUrl}
                                isLight={isLight}
                                onTutorialAction={handleTutorialAction}
                              />
                              <PWAInstallButton
                                compact
                                alwaysVisible
                                launchUrl={launchUrl}
                              />
                            </div>
                          </div>

                          {/* Share & Architecture Observatory */}
                          <div className={`pt-1.5 border-t grid grid-cols-2 gap-1 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                            {onOpenShare && (
                              <button
                                type="button"
                                data-testid="title-share-btn"
                                onClick={() => {
                                  setLogoMenuOpen(false);
                                  onOpenShare();
                                }}
                                className={`h-8 px-2 rounded-xs border text-[11px] font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                                  isLight
                                    ? 'border-blue-800 bg-blue-700 hover:bg-blue-800 text-white'
                                    : 'border-sky-500/50 bg-sky-950/50 hover:border-sky-300 text-sky-100'
                                }`}
                              >
                                <Share2 className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-white' : 'text-sky-300'}`} />
                                <span>分享</span>
                              </button>
                            )}

                            <button
                              type="button"
                              data-testid="title-architecture-btn"
                              onClick={() => {
                                setLogoMenuOpen(false);
                                setArchitectureModalOpen(true);
                              }}
                              title="打开 Metabolism 自举式引擎架构可视化台（计算机底层 / 精密机械 / 瓶颈热力图）"
                              className={`${onOpenShare ? '' : 'col-span-2'} h-8 px-2 rounded-xs border text-[11px] font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                                isLight
                                  ? 'border-slate-900 bg-slate-900 hover:bg-slate-800 text-white'
                                  : 'border-cyan-400/60 bg-cyan-950/55 hover:border-cyan-300 text-cyan-100'
                              }`}
                            >
                              <Cpu className="w-3.5 h-3.5 shrink-0 text-cyan-300" />
                              <span>架构蓝图</span>
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  <svg viewBox="0 0 48 48" className="w-7 h-7 shrink-0" aria-hidden="true">
                    <circle cx="24" cy="24" r="15" fill="#0b1528" stroke="#38bdf8" strokeWidth="1.6" />
                    <ellipse
                      cx="24"
                      cy="24"
                      rx="21"
                      ry="6.5"
                      transform="rotate(-24 24 24)"
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="1.3"
                      strokeDasharray="3 3"
                    />
                    <path
                      d="M12 22 Q22 15, 35 21"
                      fill="none"
                      stroke="#34d399"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                )}

                <div className={`min-w-0 flex items-baseline gap-2 flex-nowrap ${densityMode === 'minimal' ? 'hidden sm:flex' : ''}`}>
                  <h1
                    className={`font-display text-sm sm:text-base font-bold tracking-tight whitespace-nowrap leading-none truncate ${
                      isLight ? 'text-slate-950' : 'text-white'
                    }`}
                  >
                    Metabolism
                  </h1>
                  {!effectiveHeaderCompact && (
                    <span
                      className={`text-[11px] truncate whitespace-nowrap ${
                        isLight ? 'text-slate-600' : 'text-slate-300'
                      }`}
                    >
                      行星与细胞多尺度耗散体素沙盒 · {activeStyleSpec.label} · {isLight ? '白天' : '黑夜'}
                    </span>
                  )}
                </div>
              </div>

              {/* Center Zone (Universal across all 12 styles when docked TOP; fullwidth variant moves to dedicated edge bar below) */}
              {dockSide === 'top' && !isFullWidthScrubber ? (
                <DockablePrecisionScrubber
                  bridge={minimalTileBridge}
                  prefs={scrubberRailState.prefs}
                  onUpdatePrefs={scrubberRailState.updatePrefs}
                  viewportSpanFraction={startViewportSpanFraction}
                  rawScrollPos={startRawScrollPos}
                  rawMaxScroll={startRawMaxScroll}
                  jumpCue={minimalJumpCue}
                  isLight={isLight}
                  compact={!effectiveHeaderCompact}
                  testId="minimal-tile-scrubber"
                  onDragStateChange={(dragging) => {
                    if (dragging) {
                      setLogoMenuOpen(false);
                      setStyleDropdownOpen(false);
                    }
                  }}
                />
              ) : isFullWidthScrubber && dockSide === 'top' ? (
                <div className="flex-1 min-w-0" />
              ) : null}

              {/* Right Zone: Style Dropdown in compact/minimal mode, OR full single-row strip in spacious mode */}
              {effectiveHeaderCompact ? (
                <div ref={styleDropdownRef} className="relative shrink-0">
                  <button
                    type="button"
                    data-testid="title-style-dropdown-btn"
                    aria-expanded={styleDropdownOpen}
                    aria-haspopup="menu"
                    aria-label={`切换界面风格，当前：${activeStyleSpec.label}`}
                    title={`界面风格：${activeStyleSpec.label}`}
                    onClick={() => {
                      setLogoMenuOpen(false);
                      setStyleDropdownOpen((v) => !v);
                    }}
                    className={`h-7 px-2 rounded-xs border text-[11px] font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      styleDropdownOpen
                        ? isLight
                          ? 'border-slate-950 bg-slate-900 text-white'
                          : 'border-sky-400 bg-sky-950/75 text-sky-100'
                        : isEditorialLight
                          ? 'rounded-none border-stone-900 bg-stone-100 text-stone-950 hover:bg-stone-200'
                          : isLight
                            ? 'border-slate-300 bg-slate-100 text-slate-900 hover:border-slate-500'
                            : 'border-slate-700 bg-[#0b111e] text-slate-100 hover:border-sky-400/75'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: activeStyleSpec.accentHex }}
                    />
                    <span className="max-w-[92px] truncate">{activeStyleSpec.shortLabel}</span>
                    <ChevronDown
                      data-inline-icon="true"
                      className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                        styleDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {styleDropdownOpen && (
                    <>
                      <div
                        aria-hidden="true"
                        onClick={() => setStyleDropdownOpen(false)}
                        className="fixed inset-0 z-40 bg-black/25"
                      />
                      <div
                        role="menu"
                        data-testid="title-style-dropdown-menu"
                        className={`absolute top-full mt-1.5 z-50 w-[min(304px,calc(100vw-20px))] p-2 space-y-1.5 shadow-2xl ${
                          dockSide === 'right' ? 'right-0 sm:right-auto sm:left-0' : 'right-0'
                        } ${headerChromeClass}`}
                      >
                        <div className="flex items-center justify-between gap-2 px-0.5 text-[10px]">
                          <span className={`font-medium ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                            风格化 UI 切换（12 种）
                          </span>
                          <span className={`font-mono-tabular truncate ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                            {activeStyleSpec.shortLabel}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          {TITLE_UI_STYLE_SPECS.map((spec) => {
                            const isActive = densityMode === spec.id;
                            return (
                              <button
                                key={spec.id}
                                type="button"
                                role="menuitemradio"
                                aria-checked={isActive}
                                data-testid={`title-mode-${spec.id}-btn`}
                                title={spec.desc}
                                onClick={() => {
                                  setDensityMode(spec.id);
                                  setStyleDropdownOpen(false);
                                }}
                                className={`h-8 px-2 rounded-xs border text-[11px] font-medium flex items-center justify-between gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                                  isActive
                                    ? isLight
                                      ? 'bg-slate-900 text-white border-slate-950'
                                      : 'bg-slate-800 border-sky-400/80 text-white'
                                    : isLight
                                      ? 'border-slate-200 bg-white/80 text-slate-800 hover:bg-slate-100 hover:border-slate-400'
                                      : 'border-slate-700/80 bg-[#080d1a] text-slate-300 hover:text-white hover:border-slate-500'
                                }`}
                              >
                                <span className="flex items-center gap-1.5 min-w-0">
                                  <span
                                    className="w-2 h-2 rounded-full shrink-0"
                                    style={{ backgroundColor: spec.accentHex }}
                                  />
                                  <span className="truncate">{spec.shortLabel}</span>
                                </span>
                                {isActive && <Check className="w-3 h-3 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div className="flex flex-nowrap items-center gap-1.5 shrink-0 text-xs">
                  {/* 12 Selectable UI Design Styles Switcher */}
                  <div
                    className={`flex flex-nowrap items-center gap-0.5 p-0.5 ${
                      isEditorialLight
                        ? 'rounded-none border border-stone-900 bg-stone-100'
                        : isLight
                          ? 'rounded-xs border border-slate-300 bg-slate-100'
                          : 'rounded-xs border border-slate-700/80 bg-[#070d1b]'
                    }`}
                    role="group"
                    aria-label="开始界面风格切换"
                  >
                    {TITLE_UI_STYLE_SPECS.map((spec) => {
                      const isActive = densityMode === spec.id;
                      return (
                        <button
                          key={spec.id}
                          type="button"
                          data-testid={`title-mode-${spec.id}-btn`}
                          title={spec.desc}
                          onClick={() => setDensityMode(spec.id)}
                          className={`h-6 px-1.5 sm:px-2 rounded-xs text-[11px] font-medium cursor-pointer whitespace-nowrap flex items-center gap-1 transition-colors ${
                            isActive
                              ? isLight
                                ? 'bg-slate-900 text-white border border-slate-950'
                                : 'bg-slate-800/95 border border-slate-400/75 text-white'
                              : isLight
                                ? 'border border-transparent text-slate-700 hover:bg-slate-200 hover:text-slate-950'
                                : 'border border-transparent text-slate-400 hover:text-white'
                          }`}
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: spec.accentHex }}
                          />
                          <span>{spec.shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Unified Light / Dark Appearance Toggle */}
                  <button
                    type="button"
                    data-testid="title-appearance-toggle-btn"
                    onClick={toggleAppearanceMode}
                    title={isLight ? '切换到黑夜模式' : '切换到白天模式'}
                    className={`h-7 px-2 rounded-xs border text-[11px] font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                      isLight
                        ? 'border-amber-600/70 bg-amber-100 hover:bg-amber-200 text-amber-950'
                        : 'border-indigo-400/50 bg-[#101830] hover:border-amber-300/70 text-amber-200'
                    }`}
                  >
                    {isLight ? (
                      <Sun className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    ) : (
                      <Moon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    )}
                    {!iconOnlyMode && <span>{isLight ? '白天' : '黑夜'}</span>}
                  </button>

                  <AppUpdateControl
                    compact
                    alwaysShowVersionLabel
                    launchUrl={launchUrl}
                    isLight={isLight}
                    onTutorialAction={handleTutorialAction}
                  />
                  <PWAInstallButton
                    compact
                    alwaysVisible
                    launchUrl={launchUrl}
                  />
                  {onUpdateConfig && (
                    <button
                      type="button"
                      data-testid="title-mute-btn"
                      onClick={() => onUpdateConfig({ muted: !activeMuted })}
                      title={activeMuted ? '开启系统音频' : '静音'}
                      className={`h-7 px-2 rounded-xs border text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                        activeMuted
                          ? isLight
                            ? 'border-rose-700 bg-rose-100 text-rose-900'
                            : 'border-rose-500/60 bg-rose-950/60 text-rose-200'
                          : isLight
                            ? 'border-slate-300 bg-slate-50 hover:bg-slate-200 text-slate-900'
                            : 'border-slate-700 bg-[#0d1425] hover:border-slate-500 text-slate-200'
                      }`}
                    >
                      {activeMuted ? (
                        <VolumeX className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-rose-700' : 'text-rose-300'}`} />
                      ) : (
                        <Volume2 className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-blue-700' : 'text-sky-300'}`} />
                      )}
                      {!iconOnlyMode && <span>{activeMuted ? '已静音' : '音效'}</span>}
                    </button>
                  )}
                  {onToggleZenViewport && (
                    <button
                      type="button"
                      data-testid="title-zen-btn"
                      onClick={onToggleZenViewport}
                      title="进入世界后启用净空无遮挡视口"
                      className={`h-7 px-2 rounded-xs border text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                        zenViewport
                          ? isLight
                            ? 'border-violet-800 bg-violet-100 text-violet-950'
                            : 'border-violet-400/80 bg-violet-950/70 text-violet-100'
                          : isLight
                            ? 'border-slate-300 bg-slate-50 hover:bg-slate-200 text-slate-900'
                            : 'border-slate-700 bg-[#0d1425] hover:border-violet-400/60 text-slate-200'
                      }`}
                    >
                      <Layers className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-violet-700' : 'text-violet-300'}`} />
                      {!iconOnlyMode && <span>{zenViewport ? '净空已开' : '净空'}</span>}
                    </button>
                  )}
                  {onToggleIconOnlyMode && (
                    <button
                      type="button"
                      data-testid="title-icon-only-btn"
                      onClick={onToggleIconOnlyMode}
                      title={iconOnlyMode ? '切换图标与文字显示' : '切换精简无字模式'}
                      className={`h-7 px-2 rounded-xs border text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                        isLight
                          ? 'border-slate-300 bg-slate-50 hover:bg-slate-200 text-slate-900'
                          : 'border-slate-700 bg-[#0d1425] hover:border-slate-500 text-slate-200'
                      }`}
                    >
                      {iconOnlyMode ? (
                        <Eye className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-teal-700' : 'text-cyan-400'}`} />
                      ) : (
                        <EyeOff className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-slate-600' : 'text-slate-400'}`} />
                      )}
                      {!iconOnlyMode && <span>{iconOnlyMode ? '精简图标' : '标准标签'}</span>}
                    </button>
                  )}
                  {onOpenShare && (
                    <button
                      type="button"
                      data-testid="title-share-btn"
                      onClick={onOpenShare}
                      className={`h-7 px-2 rounded-xs border text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                        isLight
                          ? 'border-blue-800 bg-blue-700 hover:bg-blue-800 text-white'
                          : 'border-sky-500/50 bg-sky-950/50 hover:border-sky-300 text-sky-100'
                      }`}
                    >
                      <Share2 className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-white' : 'text-sky-300'}`} />
                      {!iconOnlyMode && <span>分享</span>}
                    </button>
                  )}
                  <button
                    type="button"
                    data-testid="title-architecture-btn"
                    onClick={() => setArchitectureModalOpen(true)}
                    title="打开 Metabolism 自举式引擎架构可视化台（计算机底层 / 精密机械 / 瓶颈热力图）"
                    className={`h-7 px-2 rounded-xs border text-[11px] font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                      isLight
                        ? 'border-slate-900 bg-slate-900 hover:bg-slate-800 text-white'
                        : 'border-cyan-400/60 bg-cyan-950/55 hover:border-cyan-300 text-cyan-100'
                    }`}
                  >
                    <Cpu className="w-3.5 h-3.5 shrink-0 text-cyan-300" />
                    {!iconOnlyMode && <span>架构蓝图</span>}
                  </button>
                </div>
              )}
              </header>
              {dockSide === 'top' && isFullWidthScrubber && (
                <div className="w-full pt-1">
                  <DockablePrecisionScrubber
                    bridge={minimalTileBridge}
                    prefs={scrubberRailState.prefs}
                    onUpdatePrefs={scrubberRailState.updatePrefs}
                    viewportSpanFraction={startViewportSpanFraction}
                    rawScrollPos={startRawScrollPos}
                    rawMaxScroll={startRawMaxScroll}
                    jumpCue={minimalJumpCue}
                    isLight={isLight}
                    testId="minimal-tile-scrubber"
                    onDragStateChange={(dragging) => {
                      if (dragging) {
                        setLogoMenuOpen(false);
                        setStyleDropdownOpen(false);
                      }
                    }}
                  />
                </div>
              )}
              {/* Low-GPU 2px Continuity Seam Line pinned directly beneath fixed header */}
              <ScrollContinuitySeamLine
                testId="start-header-continuity-seam"
                progress={minimalTileBridge.metrics.progress}
                jumpCue={displayMinimalJumpCue}
                tickFractions={minimalTileBridge.sectionStops.map((s) => s.fraction)}
                activeIndex={activeMinimalTileIndex}
                isLight={isLight}
              />
            </div>
          </div>

          {/* Independent Scrollable Content Viewport below Pinned Header */}
          <div
            ref={minimalScrollRef}
            data-tile-fit-host="true"
            className={`relative flex-1 min-h-0 overflow-y-auto flex flex-col justify-between ${
              isSideDocked ? 'no-scrollbar' : ''
            } ${
              densityMode === 'minimal' ? 'px-1 py-0.5' : 'px-2 sm:px-3 py-1.5 sm:py-2'
            }`}
          >
            <div
              className={`max-w-[1440px] w-full ${edgeMarginCls} shrink-0 min-h-full flex flex-col ${
                densityMode === 'minimal' ? 'gap-1' : 'gap-1.5'
              }`}
            >
            {densityMode === 'minimal' ? (
              /* MINIMALIST MODE: Ultra-Dense 5-Tile Color-Blocked Launcher Indexed 01-05 */
              <div
                className={`flex-1 min-h-0 flex items-start sm:items-center py-0 ${
                  dockSide === 'right'
                    ? 'justify-end'
                    : dockSide === 'left'
                      ? 'justify-start'
                      : 'justify-center'
                }`}
              >
                <div
                  data-testid="main-tile-mosaic"
                  className={`max-w-6xl w-full ${edgeMarginCls} grid grid-cols-1 lg:grid-cols-12 gap-1 items-stretch`}
                >
                  {/* 01 · SKY BLUE BLOCK: 星球存档 · 开始游戏 */}
                  <article
                    ref={(el) => {
                      minimalTileRefs.current[0] = el;
                    }}
                    data-tile-index={0}
                    data-tile-primary="true"
                    data-tile-simplified={simplifyPrimaryTile ? 'true' : undefined}
                    data-tile-active={activeMinimalTileIndex === 0 ? 'true' : 'false'}
                    data-tile-jump-role={
                      displayMinimalJumpCue && displayMinimalJumpCue.toIndex === 0
                        ? 'target'
                        : displayMinimalJumpCue && displayMinimalJumpCue.fromIndex === 0
                          ? 'origin'
                          : undefined
                    }
                    onClick={() => {
                      if (activeMinimalTileIndex !== 0) emitMinimalJumpCue(activeMinimalTileIndex, 0);
                      setActiveMinimalTileIndex(0);
                      setActiveSubmenu('worlds');
                    }}
                    className={`lg:col-span-6 ${dockSide === 'right' ? 'lg:order-2' : ''} group relative rounded-xs border p-2 sm:p-2.5 flex flex-col justify-between gap-1.5 cursor-pointer ${tileStyle('worlds').surface} ${
                      activeMinimalTileIndex === 0
                        ? isLight
                          ? 'ring-1 ring-sky-700 border-sky-700'
                          : 'ring-1 ring-amber-400 border-amber-400'
                        : displayMinimalJumpCue && displayMinimalJumpCue.fromIndex === 0
                          ? isLight
                            ? 'border-dashed border-amber-600'
                            : 'border-dashed border-amber-300/80'
                          : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            data-jump-left-anchor="true"
                            className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border ${
                              activeMinimalTileIndex === 0
                                ? isLight
                                  ? 'bg-sky-700 text-white border-sky-800'
                                  : 'bg-amber-400 text-slate-950 border-amber-300'
                                : isLight
                                  ? 'bg-sky-100 text-sky-900 border-sky-300'
                                  : 'bg-sky-950/80 text-sky-200 border-sky-500/40'
                            }`}
                          >
                            {tileWorldSpec.indexNum}
                          </span>
                          {displayMinimalJumpCue && displayMinimalJumpCue.fromIndex === 0 && displayMinimalJumpCue.toIndex !== 0 && (
                            <span className={`font-mono-tabular text-[9.5px] font-semibold ${isLight ? 'text-amber-800' : 'text-amber-300'}`}>
                              起点→{String(displayMinimalJumpCue.toIndex + 1).padStart(2, '0')}{displayMinimalJumpCue.arrow}
                            </span>
                          )}
                          {displayMinimalJumpCue && displayMinimalJumpCue.toIndex === 0 && (
                            <span className={`font-mono-tabular text-[9.5px] font-semibold ${isLight ? 'text-sky-800' : 'text-cyan-300'}`}>
                              {displayMinimalJumpCue.label}
                            </span>
                          )}
                        </div>
                        {!simplifyPrimaryTile && (
                          <div className={`text-[11px] leading-tight ${isLight ? 'text-sky-800' : 'text-sky-200/80'}`}>
                            存档 {saves.length} 份 · 星系预设 {planetTiles.length} 颗
                          </div>
                        )}
                      </div>
                      {!simplifyPrimaryTile && (
                        <div className="relative shrink-0 flex items-center justify-center w-16 h-16">
                          <svg
                            viewBox="0 0 112 112"
                            className={`absolute inset-0 w-full h-full transition-transform duration-300 group-hover:rotate-12 motion-reduce:transition-none ${
                              isLight ? 'text-sky-700/40' : 'text-sky-300/35'
                            }`}
                            aria-hidden="true"
                          >
                            <circle
                              cx="56"
                              cy="56"
                              r="50"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1"
                              strokeDasharray="4 5"
                            />
                            <circle
                              cx="56"
                              cy="56"
                              r="41"
                              fill="none"
                              stroke="rgba(245, 158, 11, 0.4)"
                              strokeWidth="1"
                            />
                            <line x1="56" y1="2" x2="56" y2="12" stroke="#0284c7" strokeWidth="1.2" />
                            <line x1="56" y1="100" x2="56" y2="110" stroke="#0284c7" strokeWidth="1.2" />
                            <line x1="2" y1="56" x2="12" y2="56" stroke="#0284c7" strokeWidth="1.2" />
                            <line x1="100" y1="56" x2="110" y2="56" stroke="#0284c7" strokeWidth="1.2" />
                          </svg>
                          <PlanetPreviewDisc config={planetConfigForLaunch} size={46} />
                        </div>
                      )}
                    </div>

                    <div className="space-y-0.5">
                      <h2 className={`font-display font-bold tracking-tight leading-snug ${simplifyPrimaryTile ? 'text-2xl sm:text-3xl font-extrabold' : 'text-lg sm:text-xl'} ${tileStyle('worlds').title}`}>
                        {simplifyPrimaryTile ? (activePlanetTile?.title ?? tileWorldSpec.title) : tileWorldSpec.title}
                      </h2>
                      {!simplifyPrimaryTile && (
                        <p className={`text-[11px] sm:text-xs leading-snug max-w-md ${isLight ? 'text-sky-900/90' : 'text-sky-100/80'}`}>
                          {latestSave
                            ? `最近存档「${latestSave.name}」(#${latestSave.seed}) · 进入二级菜单挑选星球、编辑种子或读取进度`
                            : tileWorldSpec.subtitle}
                        </p>
                      )}
                    </div>

                    <div
                      className={`pt-1.5 border-t flex flex-wrap items-center justify-between gap-1 ${
                        dockSide === 'right' ? 'flex-row-reverse' : ''
                      } ${
                        isLight ? 'border-sky-300' : 'border-sky-400/25'
                      }`}
                    >
                      <button
                        type="button"
                        data-testid="main-tile-worlds"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveMinimalTileIndex(0);
                          setActiveSubmenu('worlds');
                        }}
                        className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap cursor-pointer rounded-xs ${
                          isLight ? 'text-sky-800 group-hover:text-sky-950' : 'text-sky-200 group-hover:text-white'
                        }`}
                      >
                        <span>打开星球与存档菜单</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-1" />
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isGenerating}
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveMinimalTileIndex(0);
                            onGenerateAndEnter(planetConfigForLaunch);
                          }}
                          className={`rounded-xs disabled:opacity-50 font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                            simplifyPrimaryTile ? 'h-9 px-3 text-sm' : 'h-7 px-2 text-[11px]'
                          } ${
                            isLight
                              ? 'bg-sky-600 hover:bg-sky-700 text-white'
                              : 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                          }`}
                        >
                          <Play className={`${simplifyPrimaryTile ? 'w-4 h-4' : 'w-3 h-3'} fill-current shrink-0`} />
                          <span>立即进入</span>
                        </button>
                        {latestSave && (
                          <button
                            type="button"
                            data-testid="main-quick-continue-btn"
                            disabled={isGenerating}
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveMinimalTileIndex(0);
                              onLoadSaveSlot(latestSave.id);
                            }}
                            className={`h-7 px-2 rounded-xs text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                              isLight
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                : 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                            }`}
                          >
                            <Play className="w-3 h-3 fill-current shrink-0" />
                            <span>续玩最近存档</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>

                  {/* Right 2x2 Essential Distinct Color-Blocked Minimal Tiles */}
                  <div className={`lg:col-span-6 ${dockSide === 'right' ? 'lg:order-1' : ''} grid grid-cols-1 sm:grid-cols-2 gap-1`}>
                    {/* 02 · INDIGO BLOCK: 系统设置 */}
                    <button
                      ref={(el) => {
                        minimalTileRefs.current[1] = el;
                      }}
                      type="button"
                      data-testid="main-tile-settings"
                      data-tile-index={1}
                      data-tile-active={activeMinimalTileIndex === 1 ? 'true' : 'false'}
                      data-tile-jump-role={
                        displayMinimalJumpCue && displayMinimalJumpCue.toIndex === 1
                          ? 'target'
                          : displayMinimalJumpCue && displayMinimalJumpCue.fromIndex === 1
                            ? 'origin'
                            : undefined
                      }
                      onClick={() => {
                        if (activeMinimalTileIndex !== 1) emitMinimalJumpCue(activeMinimalTileIndex, 1);
                        setActiveMinimalTileIndex(1);
                        setActiveSubmenu('settings');
                      }}
                      className={`group rounded-xs border p-2 flex flex-col justify-between gap-1.5 text-left cursor-pointer ${tileStyle('settings').surface} ${
                        activeMinimalTileIndex === 1
                          ? isLight
                            ? 'ring-1 ring-sky-700 border-sky-700'
                            : 'ring-1 ring-amber-400 border-amber-400'
                          : displayMinimalJumpCue && displayMinimalJumpCue.fromIndex === 1
                            ? isLight
                              ? 'border-dashed border-amber-600'
                              : 'border-dashed border-amber-300/80'
                            : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 w-full">
                        <div className="flex items-center gap-1 min-w-0">
                          <span
                            data-jump-left-anchor="true"
                            className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border ${
                              activeMinimalTileIndex === 1
                                ? isLight
                                  ? 'bg-sky-700 text-white border-sky-800'
                                  : 'bg-amber-400 text-slate-950 border-amber-300'
                                : isLight
                                  ? 'bg-indigo-100 text-indigo-900 border-indigo-300'
                                  : 'bg-indigo-950/80 text-indigo-200 border-indigo-500/40'
                            }`}
                          >
                            {tileSettingsSpec.indexNum}
                          </span>
                          {displayMinimalJumpCue && displayMinimalJumpCue.fromIndex === 1 && displayMinimalJumpCue.toIndex !== 1 && (
                            <span className={`font-mono-tabular text-[9px] font-semibold truncate ${isLight ? 'text-amber-800' : 'text-amber-300'}`}>
                              起点→{String(displayMinimalJumpCue.toIndex + 1).padStart(2, '0')}{displayMinimalJumpCue.arrow}
                            </span>
                          )}
                          {displayMinimalJumpCue && displayMinimalJumpCue.toIndex === 1 && (
                            <span className={`font-mono-tabular text-[9px] font-semibold truncate ${isLight ? 'text-sky-800' : 'text-cyan-300'}`}>
                              {displayMinimalJumpCue.label}
                            </span>
                          )}
                        </div>
                        <SlidersHorizontal className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-indigo-700' : 'text-indigo-300'}`} />
                      </div>
                      <div className="space-y-0.5">
                        <h2 className={`font-display text-sm sm:text-base font-bold leading-snug ${tileStyle('settings').title}`}>
                          {tileSettingsSpec.title}
                        </h2>
                        <p className={`text-[11px] leading-snug ${isLight ? 'text-indigo-900/80' : 'text-indigo-200/80'}`}>
                          {gravityScale}g · {getUiLayoutLabel(uiLayoutMode)} ·{' '}
                          {qualityLabelMap[qualityTier]}
                        </p>
                      </div>
                      <div
                        className={`flex items-center justify-between text-[11px] pt-1 border-t w-full ${
                          isLight
                            ? 'text-indigo-900 border-indigo-300'
                            : 'text-indigo-100/90 group-hover:text-white border-indigo-400/25'
                        }`}
                      >
                        <span>打开设置面板</span>
                        <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </button>

                    {/* 03 · FUCHSIA BLOCK: 浏览器专项适配 */}
                    <button
                      ref={(el) => {
                        minimalTileRefs.current[2] = el;
                      }}
                      type="button"
                      data-testid="main-tile-browser"
                      data-tile-index={2}
                      data-tile-active={activeMinimalTileIndex === 2 ? 'true' : 'false'}
                      data-tile-jump-role={
                        displayMinimalJumpCue && displayMinimalJumpCue.toIndex === 2
                          ? 'target'
                          : displayMinimalJumpCue && displayMinimalJumpCue.fromIndex === 2
                            ? 'origin'
                            : undefined
                      }
                      onClick={() => {
                        if (activeMinimalTileIndex !== 2) emitMinimalJumpCue(activeMinimalTileIndex, 2);
                        setActiveMinimalTileIndex(2);
                        setActiveSubmenu('browser');
                      }}
                      className={`group rounded-xs border p-2 flex flex-col justify-between gap-1.5 text-left cursor-pointer ${tileStyle('browser').surface} ${
                        activeMinimalTileIndex === 2
                          ? isLight
                            ? 'ring-1 ring-sky-700 border-sky-700'
                            : 'ring-1 ring-amber-400 border-amber-400'
                          : displayMinimalJumpCue && displayMinimalJumpCue.fromIndex === 2
                            ? isLight
                              ? 'border-dashed border-amber-600'
                              : 'border-dashed border-amber-300/80'
                            : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 w-full">
                        <div className="flex items-center gap-1 min-w-0">
                          <span
                            data-jump-left-anchor="true"
                            className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border ${
                              activeMinimalTileIndex === 2
                                ? isLight
                                  ? 'bg-sky-700 text-white border-sky-800'
                                  : 'bg-amber-400 text-slate-950 border-amber-300'
                                : isLight
                                  ? 'bg-fuchsia-100 text-fuchsia-900 border-fuchsia-300'
                                  : 'bg-fuchsia-950/80 text-fuchsia-200 border-fuchsia-500/40'
                            }`}
                          >
                            {tileBrowserSpec.indexNum}
                          </span>
                          {displayMinimalJumpCue && displayMinimalJumpCue.fromIndex === 2 && displayMinimalJumpCue.toIndex !== 2 && (
                            <span className={`font-mono-tabular text-[9px] font-semibold truncate ${isLight ? 'text-amber-800' : 'text-amber-300'}`}>
                              起点→{String(displayMinimalJumpCue.toIndex + 1).padStart(2, '0')}{displayMinimalJumpCue.arrow}
                            </span>
                          )}
                          {displayMinimalJumpCue && displayMinimalJumpCue.toIndex === 2 && (
                            <span className={`font-mono-tabular text-[9px] font-semibold truncate ${isLight ? 'text-sky-800' : 'text-cyan-300'}`}>
                              {displayMinimalJumpCue.label}
                            </span>
                          )}
                        </div>
                        <ShieldCheck className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-fuchsia-700' : 'text-fuchsia-300'}`} />
                      </div>
                      <div className="space-y-0.5">
                        <h2 className={`font-display text-sm sm:text-base font-bold leading-snug ${tileStyle('browser').title}`}>
                          {tileBrowserSpec.title}
                        </h2>
                        <p className={`text-[11px] leading-snug font-mono-tabular ${isLight ? 'text-fuchsia-900/80' : 'text-fuchsia-200/80'}`}>
                          {containerShort} · {enabledAdaptCount}/7 项防干扰生效
                        </p>
                      </div>
                      <div
                        className={`flex items-center justify-between text-[11px] pt-1 border-t w-full ${
                          isLight
                            ? 'text-fuchsia-900 border-fuchsia-300'
                            : 'text-fuchsia-100/90 group-hover:text-white border-fuchsia-400/25'
                        }`}
                      >
                        <span>浏览器专项配置</span>
                        <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </button>

                    {/* 04 · ORANGE BLOCK: 系统帮助 */}
                    <button
                      ref={(el) => {
                        minimalTileRefs.current[3] = el;
                      }}
                      type="button"
                      data-testid="main-tile-help"
                      data-tile-index={3}
                      data-tile-active={activeMinimalTileIndex === 3 ? 'true' : 'false'}
                      data-tile-jump-role={
                        displayMinimalJumpCue && displayMinimalJumpCue.toIndex === 3
                          ? 'target'
                          : displayMinimalJumpCue && displayMinimalJumpCue.fromIndex === 3
                            ? 'origin'
                            : undefined
                      }
                      onClick={() => {
                        if (activeMinimalTileIndex !== 3) emitMinimalJumpCue(activeMinimalTileIndex, 3);
                        setActiveMinimalTileIndex(3);
                        setActiveSubmenu('help');
                      }}
                      className={`group rounded-xs border p-2 flex flex-col justify-between gap-1.5 text-left cursor-pointer ${tileStyle('help').surface} ${
                        activeMinimalTileIndex === 3
                          ? isLight
                            ? 'ring-1 ring-sky-700 border-sky-700'
                            : 'ring-1 ring-amber-400 border-amber-400'
                          : displayMinimalJumpCue && displayMinimalJumpCue.fromIndex === 3
                            ? isLight
                              ? 'border-dashed border-amber-600'
                              : 'border-dashed border-amber-300/80'
                            : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 w-full">
                        <div className="flex items-center gap-1 min-w-0">
                          <span
                            data-jump-left-anchor="true"
                            className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border ${
                              activeMinimalTileIndex === 3
                                ? isLight
                                  ? 'bg-sky-700 text-white border-sky-800'
                                  : 'bg-amber-400 text-slate-950 border-amber-300'
                                : isLight
                                  ? 'bg-orange-100 text-orange-900 border-orange-300'
                                  : 'bg-orange-950/80 text-orange-200 border-orange-500/40'
                            }`}
                          >
                            {tileHelpSpec.indexNum}
                          </span>
                          {displayMinimalJumpCue && displayMinimalJumpCue.fromIndex === 3 && displayMinimalJumpCue.toIndex !== 3 && (
                            <span className={`font-mono-tabular text-[9px] font-semibold truncate ${isLight ? 'text-amber-800' : 'text-amber-300'}`}>
                              起点→{String(displayMinimalJumpCue.toIndex + 1).padStart(2, '0')}{displayMinimalJumpCue.arrow}
                            </span>
                          )}
                          {displayMinimalJumpCue && displayMinimalJumpCue.toIndex === 3 && (
                            <span className={`font-mono-tabular text-[9px] font-semibold truncate ${isLight ? 'text-sky-800' : 'text-cyan-300'}`}>
                              {displayMinimalJumpCue.label}
                            </span>
                          )}
                        </div>
                        <HelpCircle className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-orange-700' : 'text-orange-300'}`} />
                      </div>
                      <div className="space-y-0.5">
                        <h2 className={`font-display text-sm sm:text-base font-bold leading-snug ${tileStyle('help').title}`}>
                          {tileHelpSpec.title}
                        </h2>
                        <p className={`text-[11px] leading-snug ${isLight ? 'text-orange-900/80' : 'text-orange-200/80'}`}>
                          相机视角 · 径向流畅拖拽 · 工具快捷键
                        </p>
                      </div>
                      <div
                        className={`flex items-center justify-between text-[11px] pt-1 border-t w-full ${
                          isLight
                            ? 'text-orange-900 border-orange-300'
                            : 'text-orange-100/90 group-hover:text-white border-orange-400/25'
                        }`}
                      >
                        <span>查看操作手册</span>
                        <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </button>

                    {/* 05 · TEAL JADE BLOCK: 全屏显示 */}
                    <button
                      ref={(el) => {
                        minimalTileRefs.current[4] = el;
                      }}
                      type="button"
                      data-testid="title-fullscreen-btn"
                      data-tile-index={4}
                      data-tile-active={activeMinimalTileIndex === 4 ? 'true' : 'false'}
                      data-tile-jump-role={
                        displayMinimalJumpCue && displayMinimalJumpCue.toIndex === 4
                          ? 'target'
                          : displayMinimalJumpCue && displayMinimalJumpCue.fromIndex === 4
                            ? 'origin'
                            : undefined
                      }
                      onClick={() => {
                        if (activeMinimalTileIndex !== 4) emitMinimalJumpCue(activeMinimalTileIndex, 4);
                        setActiveMinimalTileIndex(4);
                        onToggleFullscreen?.();
                      }}
                      className={`group rounded-xs border p-2 flex flex-col justify-between gap-1.5 text-left cursor-pointer ${
                        fullscreenMode !== 'off'
                          ? isLight
                            ? 'border-emerald-600 bg-gradient-to-br from-emerald-100 via-emerald-50 to-white'
                            : 'border-emerald-300 bg-gradient-to-br from-[#0b3e2e] via-[#082c21] to-[#061d16]'
                          : tileStyle('fullscreen_pwa').surface
                      } ${
                        activeMinimalTileIndex === 4
                          ? isLight
                            ? 'ring-1 ring-sky-700 border-sky-700'
                            : 'ring-1 ring-amber-400 border-amber-400'
                          : displayMinimalJumpCue && displayMinimalJumpCue.fromIndex === 4
                            ? isLight
                              ? 'border-dashed border-amber-600'
                              : 'border-dashed border-amber-300/80'
                            : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 w-full">
                        <div className="flex items-center gap-1 min-w-0">
                          <span
                            data-jump-left-anchor="true"
                            className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border ${
                              activeMinimalTileIndex === 4
                                ? isLight
                                  ? 'bg-sky-700 text-white border-sky-800'
                                  : 'bg-amber-400 text-slate-950 border-amber-300'
                                : isLight
                                  ? 'bg-teal-100 text-teal-900 border-teal-300'
                                  : 'bg-teal-950/80 text-teal-200 border-teal-500/40'
                            }`}
                          >
                            {tileFullscreenSpec.indexNum}
                          </span>
                          {displayMinimalJumpCue && displayMinimalJumpCue.fromIndex === 4 && displayMinimalJumpCue.toIndex !== 4 && (
                            <span className={`font-mono-tabular text-[9px] font-semibold truncate ${isLight ? 'text-amber-800' : 'text-amber-300'}`}>
                              起点→{String(displayMinimalJumpCue.toIndex + 1).padStart(2, '0')}{displayMinimalJumpCue.arrow}
                            </span>
                          )}
                          {displayMinimalJumpCue && displayMinimalJumpCue.toIndex === 4 && (
                            <span className={`font-mono-tabular text-[9px] font-semibold truncate ${isLight ? 'text-sky-800' : 'text-cyan-300'}`}>
                              {displayMinimalJumpCue.label}
                            </span>
                          )}
                        </div>
                        {fullscreenMode !== 'off' ? (
                          <Minimize2 className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`} />
                        ) : (
                          <Maximize2 className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-teal-700' : 'text-teal-300'}`} />
                        )}
                      </div>
                      <div className="space-y-0.5">
                        <h2 className={`font-display text-sm sm:text-base font-bold leading-snug ${tileStyle('fullscreen_pwa').title}`}>
                          {fullscreenMode !== 'off' ? '退出全屏模式' : tileFullscreenSpec.title}
                        </h2>
                        <p className={`text-[11px] leading-snug ${isLight ? 'text-teal-900/80' : 'text-teal-200/80'}`}>
                          {fullscreenMode === 'native'
                            ? '当前处于浏览器原生全屏'
                            : fullscreenMode === 'software'
                              ? '当前处于强制沉浸全屏视口'
                              : '支持原生及 Edge/iOS 强制视口接管'}
                        </p>
                      </div>
                      <div
                        className={`flex items-center justify-between text-[11px] pt-1 border-t w-full ${
                          isLight
                            ? 'text-teal-900 border-teal-300'
                            : 'text-teal-100/90 group-hover:text-white border-teal-400/25'
                        }`}
                      >
                        <span>{fullscreenMode !== 'off' ? '点击恢复窗口' : '点击立即全屏'}</span>
                        <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            ) : densityMode === 'dense' ? (
              /* DENSE WORKBENCH CONSOLE MODE: 10 Distinct Color-Blocked Interactive Tiles */
              <div
                data-testid="main-tile-mosaic"
                className={`w-full ${edgeMarginCls} grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-1.5 sm:gap-2 items-stretch flex-1`}
              >
              {/* TILE 01 · SKY BLUE BLOCK: 星球档案 · 种子与立即启程 */}
              <section
                data-scrub-section="01·星球"
                data-tile-primary="true"
                data-tile-simplified={simplifyPrimaryTile ? 'true' : undefined}
                className={`md:col-span-6 lg:col-span-5 rounded-sm border flex flex-col justify-between transition-colors ${
                  simplifyPrimaryTile ? 'p-3 gap-2' : 'p-2.5 sm:p-3 gap-2'
                } ${tileStyle('worlds').surface}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 font-mono-tabular text-[11px]">
                      <span
                        data-jump-left-anchor="true"
                        className={`font-mono-tabular font-bold inline-block rounded-xs border shrink-0 ${
                          simplifyPrimaryTile ? 'text-sm px-2 py-0.5' : 'text-xs px-1.5 py-0.5'
                        } ${
                          isLight
                            ? 'bg-sky-100 text-sky-900 border-sky-300'
                            : 'bg-sky-950/80 text-sky-200 border-sky-500/40'
                        }`}
                      >
                        {START_THEME_MAP.worlds.indexNum}
                      </span>
                      {!simplifyPrimaryTile && (
                        <span className={isLight ? 'text-sky-800' : 'text-sky-200/80'}>
                          存档 {saves.length} · 预设 {planetTiles.length}
                        </span>
                      )}
                    </div>
                    <h2 className={`font-display font-bold leading-tight ${simplifyPrimaryTile ? 'text-2xl sm:text-3xl font-extrabold' : 'text-base sm:text-lg'} ${tileStyle('worlds').title}`}>
                      {activePlanetTile?.title ?? tileWorldSpec.title}
                    </h2>
                    {!simplifyPrimaryTile && (
                      <p className={`text-[11px] truncate ${isLight ? 'text-sky-900/80' : 'text-sky-100/75'}`}>
                        {latestSave
                          ? `最近存档「${latestSave.name}」(#${latestSave.seed})`
                          : activePlanetTile?.notes || tileWorldSpec.subtitle}
                      </p>
                    )}
                  </div>

                  {!simplifyPrimaryTile && (
                    <div className="shrink-0 relative flex items-center justify-center w-16 h-16">
                      <PlanetPreviewDisc config={planetConfigForLaunch} size={58} />
                    </div>
                  )}
                </div>

                {/* Preset Strip + Inline Seed Input & Dice (hidden when zoomed in so primary tile stays simplified & large) */}
                {!simplifyPrimaryTile && (
                <div className="space-y-1.5">
                  <div className="flex flex-wrap gap-1">
                    {planetTiles.slice(0, 5).map((pt) => {
                      const isSel = pt.id === activePlanetTile?.id;
                      return (
                        <button
                          key={pt.id}
                          type="button"
                          onClick={() => setSelectedPlanetId(pt.id)}
                          className={`h-6 px-2 rounded-xs border text-[10.5px] font-medium cursor-pointer transition-colors truncate max-w-[116px] ${
                            isSel
                              ? isLight
                                ? 'border-sky-700 bg-sky-600 text-white'
                                : 'border-sky-300 bg-sky-500/35 text-white'
                              : isLight
                                ? 'border-sky-300 bg-white/90 text-sky-900 hover:border-sky-600'
                                : 'border-sky-500/30 bg-[#071529]/80 text-sky-200/80 hover:border-sky-400/70 hover:text-white'
                          }`}
                        >
                          {pt.title}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      aria-label="主世界种子"
                      value={seedText}
                      onChange={(e) => {
                        const v = e.target.value;
                        setSeedText(v);
                        updateActivePlanetConfig({ seed: hashSeedString(v || '1') });
                      }}
                      className={`flex-1 min-w-0 h-7 rounded-xs border px-2 text-xs font-mono-tabular focus:outline-none ${
                        isLight
                          ? 'border-sky-400 bg-white text-slate-950 focus:border-sky-700'
                          : 'border-sky-400/40 bg-[#051020] text-sky-100 focus:border-sky-300'
                      }`}
                      placeholder="输入主种子或地名..."
                    />
                    <button
                      type="button"
                      onClick={handleRandomSeed}
                      title="随机生成新种子"
                      className={`h-7 px-2 rounded-xs border text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                        isLight
                          ? 'border-sky-400 bg-white hover:bg-sky-100 text-sky-900'
                          : 'border-sky-400/50 bg-sky-900/50 hover:bg-sky-800/70 text-sky-100'
                      }`}
                    >
                      <Shuffle className={`w-3.5 h-3.5 ${isLight ? 'text-sky-700' : 'text-sky-300'}`} />
                      <span>随机</span>
                    </button>
                  </div>
                </div>
                )}

                <div
                  className={`pt-1.5 border-t flex flex-wrap items-center gap-1.5 ${
                    dockSide === 'right' ? 'flex-row-reverse' : ''
                  } ${
                    isLight ? 'border-sky-300' : 'border-sky-400/25'
                  }`}
                >
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => onGenerateAndEnter(planetConfigForLaunch)}
                    className={`flex-1 min-w-[120px] px-2.5 rounded-xs disabled:opacity-50 font-bold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                      simplifyPrimaryTile ? 'h-10 text-sm' : 'h-8 text-xs'
                    } ${
                      isLight
                        ? 'bg-sky-600 hover:bg-sky-700 text-white'
                        : 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                    }`}
                  >
                    <Play className={`${simplifyPrimaryTile ? 'w-4 h-4' : 'w-3.5 h-3.5'} fill-current shrink-0`} />
                    <span>{simplifyPrimaryTile ? `进入 #${planetConfigForLaunch.seed}` : `生成进入 #${planetConfigForLaunch.seed}`}</span>
                  </button>

                  {latestSave && (
                    <button
                      type="button"
                      data-testid="main-quick-continue-btn"
                      disabled={isGenerating}
                      onClick={() => onLoadSaveSlot(latestSave.id)}
                      className={`h-8 px-2.5 rounded-xs text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                        isLight
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                      <span>续玩存档</span>
                    </button>
                  )}

                  <button
                    type="button"
                    data-testid="main-tile-worlds"
                    onClick={() => setActiveSubmenu('worlds')}
                    className={`h-8 px-2.5 rounded-xs border text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                      isLight
                        ? 'border-sky-600 bg-white hover:bg-sky-100 text-sky-900'
                        : 'border-sky-300/60 bg-sky-950/70 hover:bg-sky-900/80 text-sky-100'
                    }`}
                  >
                    <span>全部星球</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                </div>
              </section>

              {/* TILE 02 · CYAN BLOCK: 物理尺度 · 行星引力 · 星球半径 */}
              <section
                data-scrub-section="02·重力"
                className={`md:col-span-3 lg:col-span-4 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 transition-colors ${tileStyle('scale_gravity').surface}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      data-jump-left-anchor="true"
                      className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                        isLight
                          ? 'bg-cyan-100 text-cyan-900 border-cyan-300'
                          : 'bg-cyan-950/80 text-cyan-200 border-cyan-500/40'
                      }`}
                    >
                      {START_THEME_MAP.scale_gravity.indexNum}
                    </span>
                    <h2 className={`font-display text-sm font-bold truncate ${tileStyle('scale_gravity').title}`}>
                      {START_THEME_MAP.scale_gravity.label}
                    </h2>
                  </div>
                  <Compass className={`w-4 h-4 shrink-0 ${isLight ? 'text-cyan-700' : 'text-cyan-300'}`} />
                </div>

                <div className="space-y-1.5 text-[11px]">
                  <div className={`flex items-center justify-between ${isLight ? 'text-cyan-900/80' : 'text-cyan-200/80'}`}>
                    <span>重力倍率 (0~10g)</span>
                    <span className={`font-mono-tabular font-semibold ${isLight ? 'text-cyan-950' : 'text-cyan-100'}`}>
                      {gravityScale}g · {fmtScaleLabel(playerScale)}
                    </span>
                  </div>
                  {onChangeGravityScale && (
                    <NumericCadInput
                      value={gravityScale}
                      minValid={0}
                      maxValid={10}
                      unit="g"
                      sliderMin={0}
                      sliderMax={10}
                      sliderStep={0.05}
                      presets={GRAVITY_QUICK_PRESETS}
                      ariaLabel="重力倍率"
                      accentColor="#22d3ee"
                      theme={isLight ? 'light' : 'dark'}
                      onChangeValue={(v) => onChangeGravityScale(v)}
                    />
                  )}

                  <div className={`flex items-center justify-between pt-0.5 ${isLight ? 'text-cyan-900/80' : 'text-cyan-200/80'}`}>
                    <span>角色尺度 (10⁻⁷~10⁶)</span>
                    <span className={`font-mono-tabular ${isLight ? 'text-cyan-950' : 'text-cyan-100'}`}>R₀={planetConfigForLaunch.radius}m</span>
                  </div>
                  {onChangePlayerScale && (
                    <NumericCadInput
                      value={playerScale}
                      minValid={1e-7}
                      maxValid={1e6}
                      unit="×"
                      sliderScale="log"
                      sliderMin={1e-7}
                      sliderMax={1e6}
                      presets={SCALE_QUICK_PRESETS}
                      ariaLabel="角色大小"
                      accentColor="#38bdf8"
                      theme={isLight ? 'light' : 'dark'}
                      onChangeValue={(v) => onChangePlayerScale(v)}
                    />
                  )}

                  <div>
                    <div className={`text-[10px] mb-0.5 ${isLight ? 'text-cyan-900/80' : 'text-cyan-200/80'}`}>
                      星球半径 R₀ (0.5~100km)
                    </div>
                    <NumericCadInput
                      value={planetConfigForLaunch.radius}
                      minValid={PLANET_SEED_PARAM_LIMITS.radius.min}
                      maxValid={PLANET_SEED_PARAM_LIMITS.radius.max}
                      unit="m"
                      sliderScale="log"
                      sliderMin={PLANET_SEED_PARAM_LIMITS.radius.min}
                      sliderMax={PLANET_SEED_PARAM_LIMITS.radius.max}
                      presets={RADIUS_QUICK_PRESETS.map((r) => ({ label: `${r}m`, value: r }))}
                      ariaLabel="星球半径"
                      accentColor="#0ea5e9"
                      theme={isLight ? 'light' : 'dark'}
                      onChangeValue={(v) => updateActivePlanetConfig({ radius: v })}
                    />
                  </div>
                </div>
              </section>

              {/* TILE 03 · AMBER OCHRE BLOCK: 水圈环境 · 体素分辨率 · 地貌 */}
              <section
                data-scrub-section="03·水体"
                className={`md:col-span-3 lg:col-span-3 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 transition-colors ${tileStyle('hydro_voxel').surface}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      data-jump-left-anchor="true"
                      className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                        isLight
                          ? 'bg-amber-100 text-amber-900 border-amber-300'
                          : 'bg-amber-950/80 text-amber-200 border-amber-500/40'
                      }`}
                    >
                      {START_THEME_MAP.hydro_voxel.indexNum}
                    </span>
                    <h2 className={`font-display text-sm font-bold truncate ${tileStyle('hydro_voxel').title}`}>
                      {START_THEME_MAP.hydro_voxel.label}
                    </h2>
                  </div>
                  <Droplets className={`w-4 h-4 shrink-0 ${isLight ? 'text-amber-700' : 'text-amber-300'}`} />
                </div>

                <div className="space-y-1.5 text-[11px]">
                  <div>
                    <div className={`flex items-center justify-between mb-0.5 ${isLight ? 'text-amber-900/85' : 'text-amber-200/85'}`}>
                      <span>水体倍率 (0~5.0×)</span>
                      <span className={`font-mono-tabular font-semibold ${isLight ? 'text-amber-950' : 'text-amber-100'}`}>
                        {Math.round(planetConfigForLaunch.waterFill * 100)}%
                      </span>
                    </div>
                    <NumericCadInput
                      value={planetConfigForLaunch.waterFill}
                      minValid={PLANET_SEED_PARAM_LIMITS.waterFill.min}
                      maxValid={PLANET_SEED_PARAM_LIMITS.waterFill.max}
                      unit="×"
                      sliderMin={PLANET_SEED_PARAM_LIMITS.waterFill.min}
                      sliderMax={PLANET_SEED_PARAM_LIMITS.waterFill.max}
                      sliderStep={0.05}
                      presets={WATER_QUICK_PRESETS.map((wf) => ({ label: `${Math.round(wf * 100)}%`, value: wf }))}
                      ariaLabel="水体倍率"
                      accentColor="#f59e0b"
                      theme={isLight ? 'light' : 'dark'}
                      onChangeValue={(v) => updateActivePlanetConfig({ waterFill: v })}
                    />
                  </div>

                  <div>
                    <div className={`flex items-center justify-between mb-0.5 ${isLight ? 'text-amber-900/85' : 'text-amber-200/85'}`}>
                      <span>体素精度 (6~5亿)</span>
                      <span className={`font-mono-tabular ${isLight ? 'text-amber-950' : 'text-amber-100'}`}>
                        {fmtVoxelCount(planetConfigForLaunch.voxelRadius)}块
                      </span>
                    </div>
                    <NumericCadInput
                      value={planetConfigForLaunch.voxelRadius}
                      integer
                      minValid={PLANET_SEED_PARAM_LIMITS.voxelRadius.min}
                      maxValid={PLANET_SEED_PARAM_LIMITS.voxelRadius.max}
                      unit="块"
                      sliderScale="log"
                      sliderMin={PLANET_SEED_PARAM_LIMITS.voxelRadius.min}
                      sliderMax={PLANET_SEED_PARAM_LIMITS.voxelRadius.max}
                      presets={VOXEL_QUICK_PRESETS.map((vr) => ({ label: fmtVoxelCount(vr), value: vr }))}
                      ariaLabel="体素精度"
                      accentColor="#fbbf24"
                      theme={isLight ? 'light' : 'dark'}
                      onChangeValue={(v) => updateActivePlanetConfig({ voxelRadius: v })}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-1 pt-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateActivePlanetConfig({ hasArch: !planetConfigForLaunch.hasArch })
                      }
                      className={`h-6 rounded-xs border text-[10.5px] cursor-pointer transition-colors ${
                        planetConfigForLaunch.hasArch
                          ? isLight
                            ? 'border-amber-700 bg-amber-600 text-white'
                            : 'border-amber-300 bg-amber-500/35 text-white'
                          : isLight
                            ? 'border-amber-300 bg-white/90 text-amber-900'
                            : 'border-amber-500/30 bg-[#181106]/90 text-amber-200/80'
                      }`}
                    >
                      天然岩拱 {planetConfigForLaunch.hasArch ? '开' : '关'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateActivePlanetConfig({
                          craterCount:
                            planetConfigForLaunch.craterCount === 0
                              ? 12
                              : planetConfigForLaunch.craterCount <= 20
                                ? 48
                                : 0,
                        })
                      }
                      className={`h-6 rounded-xs border text-[10.5px] font-mono-tabular cursor-pointer ${
                        isLight
                          ? 'border-amber-300 bg-white/90 hover:border-amber-600 text-amber-950'
                          : 'border-amber-500/40 bg-[#181106]/90 hover:border-amber-300 text-amber-100'
                      }`}
                    >
                      陨坑 {planetConfigForLaunch.craterCount} 座
                    </button>
                  </div>
                </div>
              </section>

              {/* TILE 04 · VIOLET BLOCK: 界面布局 · 机动 · 镜头模式 */}
              <section
                data-scrub-section="04·布局"
                className={`md:col-span-3 lg:col-span-4 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 transition-colors ${tileStyle('layout_camera').surface}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      data-jump-left-anchor="true"
                      className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                        isLight
                          ? 'bg-violet-100 text-violet-900 border-violet-300'
                          : 'bg-violet-950/80 text-violet-200 border-violet-500/40'
                      }`}
                    >
                      {START_THEME_MAP.layout_camera.indexNum}
                    </span>
                    <h2 className={`font-display text-sm font-bold truncate ${tileStyle('layout_camera').title}`}>
                      {START_THEME_MAP.layout_camera.label}
                    </h2>
                  </div>
                  <LayoutGrid className={`w-4 h-4 shrink-0 ${isLight ? 'text-violet-700' : 'text-violet-300'}`} />
                </div>

                <div className="space-y-1.5 text-[11px]">
                  <div className="grid grid-cols-3 gap-1">
                    {UI_LAYOUT_MODE_META.map((lm) => (
                      <button
                        key={lm.id}
                        type="button"
                        onClick={() => onChangeUiLayoutMode?.(lm.id)}
                        className={`h-6 rounded-xs border text-[10.5px] font-medium cursor-pointer transition-colors ${
                          uiLayoutMode === lm.id
                            ? isLight
                              ? 'border-violet-700 bg-violet-600 text-white'
                              : 'border-violet-300 bg-violet-500/40 text-white'
                            : isLight
                              ? 'border-violet-300 bg-white/90 text-violet-950 hover:border-violet-600'
                              : 'border-violet-500/30 bg-[#120b23]/90 text-violet-200/80 hover:border-violet-300/70'
                        }`}
                      >
                        {lm.shortLabel}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-1">
                    {LOCOMOTION_MODES.map((loc) => (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => onChangeLocomotionMode?.(loc.id)}
                        className={`h-6 rounded-xs border text-[10.5px] cursor-pointer transition-colors ${
                          locomotionMode === loc.id
                            ? isLight
                              ? 'border-violet-700 bg-violet-600 text-white'
                              : 'border-violet-300 bg-violet-500/40 text-white'
                            : isLight
                              ? 'border-violet-300 bg-white/90 text-violet-950 hover:border-violet-600'
                              : 'border-violet-500/30 bg-[#120b23]/90 text-violet-200/80 hover:border-violet-300/70'
                        }`}
                      >
                        {loc.shortLabel}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-1">
                    {CAMERA_MODE_QUICK_OPTIONS.map((cam) => (
                      <button
                        key={cam.id}
                        type="button"
                        onClick={() => onUpdateConfig?.({ cameraMode: cam.id })}
                        className={`h-6 rounded-xs border text-[10.5px] cursor-pointer transition-colors ${
                          activeCameraMode === cam.id
                            ? isLight
                              ? 'border-violet-700 bg-violet-600 text-white font-semibold'
                              : 'border-violet-300 bg-violet-500/40 text-white font-semibold'
                            : isLight
                              ? 'border-violet-300 bg-white/90 text-violet-950 hover:border-violet-600'
                              : 'border-violet-500/30 bg-[#120b23]/90 text-violet-200/80 hover:border-violet-300/70'
                        }`}
                      >
                        {cam.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateConfig?.({ orbitCameraUnlocked: !activeOrbitUnlocked })
                      }
                      className={`h-6 rounded-xs border text-[10.5px] cursor-pointer transition-colors ${
                        activeOrbitUnlocked
                          ? isLight
                            ? 'border-amber-700 bg-amber-600 text-white'
                            : 'border-amber-300/80 bg-amber-500/30 text-amber-100'
                          : isLight
                            ? 'border-violet-300 bg-white/90 text-violet-950 hover:border-violet-600'
                            : 'border-violet-500/30 bg-[#120b23]/90 text-violet-200/80 hover:border-violet-300/70'
                      }`}
                    >
                      {activeOrbitUnlocked ? '极点已解锁' : '地平锁定'}
                    </button>
                  </div>
                </div>
              </section>

              {/* TILE 05 · EMERALD FOREST BLOCK: 渲染管线 · 表面算法 · 画质 */}
              <section
                data-scrub-section="05·画质"
                className={`md:col-span-3 lg:col-span-4 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 transition-colors ${tileStyle('quality_render').surface}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      data-jump-left-anchor="true"
                      className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                        isLight
                          ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                          : 'bg-emerald-950/80 text-emerald-200 border-emerald-500/40'
                      }`}
                    >
                      {START_THEME_MAP.quality_render.indexNum}
                    </span>
                    <h2 className={`font-display text-sm font-bold truncate ${tileStyle('quality_render').title}`}>
                      {START_THEME_MAP.quality_render.label}
                    </h2>
                  </div>
                  <span className={`font-mono-tabular text-[10.5px] flex items-center gap-1 shrink-0 ${isLight ? 'text-emerald-800' : 'text-emerald-200'}`}>
                    <Cpu className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`} />
                    <span>{gpuBackendName}</span>
                  </span>
                </div>

                <div className="space-y-1.5 text-[11px]">
                  <div className="grid grid-cols-5 gap-1">
                    {QUALITY_QUICK_OPTIONS.map((q) => (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => onChangeQualityTier?.(q.id)}
                        className={`h-6 rounded-xs border text-[10px] cursor-pointer transition-colors whitespace-nowrap ${
                          qualityTier === q.id
                            ? isLight
                              ? 'border-emerald-700 bg-emerald-600 text-white font-semibold'
                              : 'border-emerald-300 bg-emerald-500/40 text-white font-semibold'
                            : isLight
                              ? 'border-emerald-300 bg-white/90 text-emerald-950 hover:border-emerald-600'
                              : 'border-emerald-500/30 bg-[#061812]/90 text-emerald-200/80 hover:border-emerald-300/70'
                        }`}
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => onUpdateConfig?.({ terrainRenderMode: 'smooth' })}
                      className={`h-6 rounded-xs border text-[10.5px] cursor-pointer transition-colors ${
                        activeTerrainMode === 'smooth'
                          ? isLight
                            ? 'border-emerald-700 bg-emerald-600 text-white font-semibold'
                            : 'border-emerald-300 bg-emerald-500/40 text-white font-semibold'
                          : isLight
                            ? 'border-emerald-300 bg-white/90 text-emerald-950'
                            : 'border-emerald-500/30 bg-[#061812]/90 text-emerald-200/80'
                      }`}
                    >
                      光滑等值面网格
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateConfig?.({ terrainRenderMode: 'blocky' })}
                      className={`h-6 rounded-xs border text-[10.5px] cursor-pointer transition-colors ${
                        activeTerrainMode === 'blocky'
                          ? isLight
                            ? 'border-emerald-700 bg-emerald-600 text-white font-semibold'
                            : 'border-emerald-300 bg-emerald-500/40 text-white font-semibold'
                          : isLight
                            ? 'border-emerald-300 bg-white/90 text-emerald-950'
                            : 'border-emerald-500/30 bg-[#061812]/90 text-emerald-200/80'
                      }`}
                    >
                      体素方块渲染
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => onUpdateConfig?.({ wireframe: !activeWireframe })}
                      className={`h-6 rounded-xs border text-[10px] cursor-pointer transition-colors ${
                        activeWireframe
                          ? isLight
                            ? 'border-emerald-700 bg-emerald-600 text-white'
                            : 'border-emerald-300 bg-emerald-500/40 text-white'
                          : isLight
                            ? 'border-emerald-300 bg-white/90 text-emerald-950'
                            : 'border-emerald-500/30 bg-[#061812]/90 text-emerald-200/80'
                      }`}
                    >
                      线框拓扑 {activeWireframe ? '开' : '关'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateConfig?.({ showCoordGrid: !activeCoordGrid })}
                      className={`h-6 rounded-xs border text-[10.5px] cursor-pointer transition-colors ${
                        activeCoordGrid
                          ? isLight
                            ? 'border-emerald-700 bg-emerald-600 text-white'
                            : 'border-emerald-300 bg-emerald-500/40 text-white'
                          : isLight
                            ? 'border-emerald-300 bg-white/90 text-emerald-950'
                            : 'border-emerald-500/30 bg-[#061812]/90 text-emerald-200/80'
                      }`}
                    >
                      经纬网格 {activeCoordGrid ? '开' : '关'}
                    </button>
                  </div>
                </div>
              </section>

              {/* TILE 06 · ROSE CRIMSON BLOCK: TS3 编码 · 本地存档 · 陪娃直达 */}
              <section
                data-scrub-section="06·编码"
                className={`md:col-span-3 lg:col-span-4 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 transition-colors ${tileStyle('codec_companion').surface}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      data-jump-left-anchor="true"
                      className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                        isLight
                          ? 'bg-rose-100 text-rose-900 border-rose-300'
                          : 'bg-rose-950/80 text-rose-200 border-rose-500/40'
                      }`}
                    >
                      {START_THEME_MAP.codec_companion.indexNum}
                    </span>
                    <h2 className={`font-display text-sm font-bold truncate ${tileStyle('codec_companion').title}`}>
                      {START_THEME_MAP.codec_companion.label}
                    </h2>
                  </div>
                  <BookOpen className={`w-4 h-4 shrink-0 ${isLight ? 'text-rose-700' : 'text-rose-300'}`} />
                </div>

                <div className="space-y-1.5 text-[11px]">
                  <div className="flex gap-1">
                    <input
                      type="text"
                      aria-label="TS3 星球编码"
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value)}
                      className={`flex-1 min-w-0 h-6 rounded-xs border px-1.5 text-[10.5px] font-mono-tabular focus:outline-none ${
                        isLight
                          ? 'border-rose-300 bg-white text-rose-950 focus:border-rose-600'
                          : 'border-rose-400/40 bg-[#1a070f] text-rose-100 focus:border-rose-300'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={handleApplyCode}
                      className={`h-6 px-2 rounded-xs border text-[10.5px] cursor-pointer shrink-0 ${
                        isLight
                          ? 'border-rose-400 bg-white hover:bg-rose-100 text-rose-900'
                          : 'border-rose-400/50 bg-rose-900/50 hover:bg-rose-800/70 text-rose-100'
                      }`}
                    >
                      解析
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void copyTextReliable(codeInput).then((ok) => {
                          if (ok) {
                            setCopiedCode(true);
                            window.setTimeout(() => setCopiedCode(false), 1500);
                          }
                        });
                      }}
                      className={`h-6 px-2 rounded-xs border text-[10.5px] flex items-center gap-1 cursor-pointer shrink-0 ${
                        isLight
                          ? 'border-rose-300 bg-white hover:border-rose-600 text-rose-900'
                          : 'border-rose-400/40 bg-[#1a070f] hover:border-rose-300 text-rose-100'
                      }`}
                      title="复制当前星球 TS3 编码"
                    >
                      {copiedCode ? (
                        <Check className={`w-3 h-3 ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`} />
                      ) : (
                        <Copy className={`w-3 h-3 ${isLight ? 'text-rose-700' : 'text-rose-300'}`} />
                      )}
                      <span>{copiedCode ? '已复制' : '复制'}</span>
                    </button>
                  </div>
                  {codeNotice && (
                    <div className={`text-[10px] truncate ${isLight ? 'text-rose-800' : 'text-rose-200'}`}>{codeNotice}</div>
                  )}

                  <div className="flex flex-wrap gap-1">
                    {saves.length > 0 ? (
                      saves.slice(0, 2).map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          disabled={isGenerating}
                          onClick={() => onLoadSaveSlot(s.id)}
                          className={`flex-1 min-w-[100px] h-6 px-2 rounded-xs border text-[10.5px] truncate cursor-pointer text-left ${
                            isLight
                              ? 'border-rose-300 bg-white hover:border-rose-600 text-rose-900'
                              : 'border-rose-400/40 bg-[#1a070f]/90 hover:border-rose-300 text-rose-100'
                          }`}
                        >
                          载入：{s.name} #{s.seed}
                        </button>
                      ))
                    ) : (
                      <div className={`text-[10.5px] py-0.5 ${isLight ? 'text-rose-800/80' : 'text-rose-200/75'}`}>
                        暂无存档 · 可直接通过下方按钮开启亲子陪娃护眼舱
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => onGenerateAndEnter(planetConfigForLaunch, true)}
                    className={`w-full h-7 rounded-xs border font-semibold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      isLight
                        ? 'border-rose-700 bg-rose-600 hover:bg-rose-700 text-white'
                        : 'border-rose-300/70 bg-rose-500/35 hover:bg-rose-500/50 text-white'
                    }`}
                  >
                    <BookOpen className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-rose-100' : 'text-rose-200'}`} />
                    <span>亲子陪娃护眼模式进入</span>
                  </button>
                </div>
              </section>

              {/* TILE 07 · INDIGO BLOCK: 全局系统设置 */}
              <section
                data-scrub-section="07·设置"
                onClick={() => setActiveSubmenu('settings')}
                className={`md:col-span-3 lg:col-span-3 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 cursor-pointer transition-colors ${tileStyle('settings').surface}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      isLight
                        ? 'bg-indigo-100 text-indigo-900 border-indigo-300'
                        : 'bg-indigo-950/80 text-indigo-200 border-indigo-500/40'
                    }`}
                  >
                    {START_THEME_MAP.settings.indexNum}
                  </span>
                  <SlidersHorizontal className={`w-4 h-4 shrink-0 ${isLight ? 'text-indigo-700' : 'text-indigo-300'}`} />
                </div>
                <div className="space-y-1">
                  <h2 className={`font-display text-sm font-bold ${tileStyle('settings').title}`}>
                    {tileSettingsSpec.title}
                  </h2>
                  <p className={`text-[11px] leading-snug ${isLight ? 'text-indigo-900/80' : 'text-indigo-200/80'}`}>
                    {gravityScale}g · {getUiLayoutLabel(uiLayoutMode)} · {qualityLabelMap[qualityTier]}
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="main-tile-settings"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveSubmenu('settings');
                  }}
                  className={`h-7 w-full px-2.5 rounded-xs border text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                    isLight
                      ? 'border-indigo-400 bg-white hover:bg-indigo-100 text-indigo-950'
                      : 'border-indigo-400/60 bg-indigo-950/60 hover:bg-indigo-900/75 text-indigo-100'
                  }`}
                >
                  <span>打开系统设置</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </section>

              {/* TILE 08 · FUCHSIA PLUM BLOCK: 浏览器专项防护 + 快速开关 */}
              <section
                data-scrub-section="08·适配"
                onClick={() => setActiveSubmenu('browser')}
                className={`md:col-span-3 lg:col-span-3 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 cursor-pointer transition-colors ${tileStyle('browser').surface}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      isLight
                        ? 'bg-fuchsia-100 text-fuchsia-900 border-fuchsia-300'
                        : 'bg-fuchsia-950/80 text-fuchsia-200 border-fuchsia-500/40'
                    }`}
                  >
                    {START_THEME_MAP.browser.indexNum}
                  </span>
                  <ShieldCheck className={`w-4 h-4 shrink-0 ${isLight ? 'text-fuchsia-700' : 'text-fuchsia-300'}`} />
                </div>
                <div className="space-y-1.5">
                  <h2 className={`font-display text-sm font-bold ${tileStyle('browser').title}`}>
                    {tileBrowserSpec.title}
                  </h2>
                  <p className={`text-[11px] font-mono-tabular ${isLight ? 'text-fuchsia-900/80' : 'text-fuchsia-200/80'}`}>
                    {containerShort} · {enabledAdaptCount}/7 项启用
                  </p>
                  <div className="grid grid-cols-2 gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() =>
                        patchBrowserAdapt(
                          adaptCfg.smoothUiZoom
                            ? { smoothUiZoom: false, disableBrowserZoom: true }
                            : { smoothUiZoom: true, disableBrowserZoom: false },
                        )
                      }
                      className={`h-6 rounded-xs border text-[10px] cursor-pointer ${
                        adaptCfg.smoothUiZoom
                          ? isLight
                            ? 'border-cyan-700 bg-cyan-600 text-white'
                            : 'border-cyan-300 bg-cyan-500/35 text-white'
                          : adaptCfg.disableBrowserZoom
                            ? isLight
                              ? 'border-fuchsia-700 bg-fuchsia-600 text-white'
                              : 'border-fuchsia-300 bg-fuchsia-500/35 text-white'
                            : isLight
                              ? 'border-fuchsia-300 bg-white/90 text-fuchsia-900'
                              : 'border-fuchsia-500/30 bg-[#1a0823] text-fuchsia-200/80'
                      }`}
                    >
                      {adaptCfg.smoothUiZoom
                        ? `平滑缩放 ${Math.round((uiZoomDisplayScale ?? 1) * 100)}%`
                        : adaptCfg.disableBrowserZoom
                          ? '禁缩放 开'
                          : '原生缩放'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        patchBrowserAdapt({
                          blockContextMenuOnSwipe: !adaptCfg.blockContextMenuOnSwipe,
                        })
                      }
                      className={`h-6 rounded-xs border text-[10px] cursor-pointer ${
                        adaptCfg.blockContextMenuOnSwipe
                          ? isLight
                            ? 'border-fuchsia-700 bg-fuchsia-600 text-white'
                            : 'border-fuchsia-300 bg-fuchsia-500/35 text-white'
                          : isLight
                            ? 'border-fuchsia-300 bg-white/90 text-fuchsia-900'
                            : 'border-fuchsia-500/30 bg-[#1a0823] text-fuchsia-200/80'
                      }`}
                    >
                      防误触 {adaptCfg.blockContextMenuOnSwipe ? '开' : '关'}
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="main-tile-browser"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveSubmenu('browser');
                  }}
                  className={`h-7 w-full px-2.5 rounded-xs border text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                    isLight
                      ? 'border-fuchsia-400 bg-white hover:bg-fuchsia-100 text-fuchsia-950'
                      : 'border-fuchsia-400/60 bg-fuchsia-950/60 hover:bg-fuchsia-900/75 text-fuchsia-100'
                  }`}
                >
                  <span>浏览器专项配置</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </section>

              {/* TILE 09 · ORANGE TERRACOTTA BLOCK: 系统帮助与快捷键速查 */}
              <section
                data-scrub-section="09·帮助"
                onClick={() => setActiveSubmenu('help')}
                className={`md:col-span-3 lg:col-span-3 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 cursor-pointer transition-colors ${tileStyle('help').surface}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      isLight
                        ? 'bg-orange-100 text-orange-900 border-orange-300'
                        : 'bg-orange-950/80 text-orange-200 border-orange-500/40'
                    }`}
                  >
                    {START_THEME_MAP.help.indexNum}
                  </span>
                  <HelpCircle className={`w-4 h-4 shrink-0 ${isLight ? 'text-orange-700' : 'text-orange-300'}`} />
                </div>
                <div className="space-y-1.5">
                  <h2 className={`font-display text-sm font-bold ${tileStyle('help').title}`}>
                    {tileHelpSpec.title}
                  </h2>
                  <div className={`grid grid-cols-2 gap-1 text-[10px] font-mono-tabular ${isLight ? 'text-orange-950' : 'text-orange-100/90'}`}>
                    <span className={`rounded-xs border px-1.5 py-0.5 truncate ${isLight ? 'border-orange-300 bg-white/90' : 'border-orange-400/30 bg-[#1a0d05]/80'}`}>
                      Tab 换视角
                    </span>
                    <span className={`rounded-xs border px-1.5 py-0.5 truncate ${isLight ? 'border-orange-300 bg-white/90' : 'border-orange-400/30 bg-[#1a0d05]/80'}`}>
                      F4 换布局
                    </span>
                    <span className={`rounded-xs border px-1.5 py-0.5 truncate ${isLight ? 'border-orange-300 bg-white/90' : 'border-orange-400/30 bg-[#1a0d05]/80'}`}>
                      Esc 暂停台
                    </span>
                    <span className={`rounded-xs border px-1.5 py-0.5 truncate ${isLight ? 'border-orange-300 bg-white/90' : 'border-orange-400/30 bg-[#1a0d05]/80'}`}>
                      F11 全屏
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="main-tile-help"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveSubmenu('help');
                  }}
                  className={`h-7 w-full px-2.5 rounded-xs border text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                    isLight
                      ? 'border-orange-400 bg-white hover:bg-orange-100 text-orange-950'
                      : 'border-orange-400/60 bg-orange-950/60 hover:bg-orange-900/75 text-orange-100'
                  }`}
                >
                  <span>查看操作指南</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </section>

              {/* TILE 10 · TEAL JADE BLOCK: 全屏显示 · 常驻版本 v0.1.0 & PWA 安装 */}
              <section
                data-scrub-section="10·全屏"
                className={`md:col-span-6 lg:col-span-3 rounded-sm border p-2.5 sm:p-3 flex flex-col justify-between gap-2 transition-colors ${tileStyle('fullscreen_pwa').surface}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    data-jump-left-anchor="true"
                    className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                      isLight
                        ? 'bg-teal-100 text-teal-900 border-teal-300'
                        : 'bg-teal-950/80 text-teal-200 border-teal-500/40'
                    }`}
                  >
                    {START_THEME_MAP.fullscreen_pwa.indexNum}
                  </span>
                  <span className={`font-mono-tabular text-[11px] font-semibold ${isLight ? 'text-teal-800' : 'text-teal-200'}`}>
                    Metabolism v{CURRENT_VERSION_INFO.version}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h2 className={`font-display text-sm font-bold ${tileStyle('fullscreen_pwa').title}`}>
                    {fullscreenMode !== 'off' ? '全屏运行中 · PWA 与版本' : `${tileFullscreenSpec.title} · PWA 与版本`}
                  </h2>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <AppUpdateControl
                      compact
                      alwaysShowVersionLabel
                      launchUrl={launchUrl}
                      isLight={isLight}
                      onTutorialAction={handleTutorialAction}
                    />
                    <PWAInstallButton
                      compact
                      alwaysVisible
                      launchUrl={launchUrl}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="title-fullscreen-btn"
                  onClick={() => onToggleFullscreen?.()}
                  className={`h-7 w-full px-2.5 rounded-xs border text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                    fullscreenMode !== 'off'
                      ? isLight
                        ? 'border-emerald-700 bg-emerald-600 text-white'
                        : 'border-emerald-300 bg-emerald-500/35 text-white'
                      : isLight
                        ? 'border-teal-500 bg-white hover:bg-teal-100 text-teal-950'
                        : 'border-teal-400/65 bg-teal-950/65 hover:bg-teal-900/80 text-teal-100'
                  }`}
                >
                  <span>{fullscreenMode !== 'off' ? '退出全屏显示' : '切换全屏视口'}</span>
                  {fullscreenMode !== 'off' ? (
                    <Minimize2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                  )}
                </button>
              </section>
            </div>
            ) : densityMode !== 'chronometer_wide' ? (
              <TitleUiStyleViews
                mode={densityMode}
                appearanceMode={appearanceMode}
                dockSide={dockSide}
                saves={saves}
                planetTiles={planetTiles}
                activePlanetTile={activePlanetTile}
                planetConfigForLaunch={planetConfigForLaunch}
                latestSave={latestSave}
                seedText={seedText}
                isGenerating={isGenerating}
                uiLayoutMode={uiLayoutMode}
                locomotionMode={locomotionMode}
                gravityScale={gravityScale}
                playerScale={playerScale}
                qualityTier={qualityTier}
                qualityLabel={qualityLabelMap[qualityTier]}
                activeCameraMode={activeCameraMode}
                gpuBackendName={gpuBackendName}
                containerShort={containerShort}
                enabledAdaptCount={enabledAdaptCount}
                fullscreenMode={fullscreenMode}
                onSelectPlanetTile={setSelectedPlanetId}
                onChangeSeedText={(v) => {
                  setSeedText(v);
                  updateActivePlanetConfig({ seed: hashSeedString(v || '1') });
                }}
                onRandomSeed={handleRandomSeed}
                onUpdatePlanetConfig={updateActivePlanetConfig}
                onGenerateAndEnter={onGenerateAndEnter}
                onLoadSaveSlot={onLoadSaveSlot}
                onOpenSubmenu={setActiveSubmenu}
                onChangeUiLayoutMode={onChangeUiLayoutMode}
                onChangeLocomotionMode={onChangeLocomotionMode}
                onChangeGravityScale={onChangeGravityScale}
                onChangePlayerScale={onChangePlayerScale}
                onChangeQualityTier={onChangeQualityTier}
                onUpdateConfig={onUpdateConfig}
                onToggleFullscreen={onToggleFullscreen}
                simplifyPrimaryTile={simplifyPrimaryTile}
              />
            ) : null}

            {/* Compact Persistent Footer Bar (Always Displays Version & PWA Install) */}
            <footer
              className={`shrink-0 px-2.5 sm:px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs transition-colors ${
                dockSide === 'right' ? 'flex-row-reverse' : ''
              } ${headerChromeClass}`}
            >
              <div className="flex flex-wrap items-center gap-2 font-mono-tabular">
                <span className={`font-semibold ${isLight ? 'text-slate-950' : 'text-white'}`}>
                  Metabolism v{CURRENT_VERSION_INFO.version}
                </span>
                <span className={`hidden sm:inline ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                  · 静默零三维负载开始界面 · {activeStyleSpec.label} · {isLight ? '白天模式' : '黑夜模式'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <PWAInstallButton
                  compact
                  alwaysVisible
                  launchUrl={launchUrl}
                />
                <button
                  type="button"
                  onClick={() => {
                    setWorldsTab('presets');
                    setActiveSubmenu('worlds');
                  }}
                  className={`cursor-pointer whitespace-nowrap transition-colors ${
                    isLight ? 'text-blue-700 hover:text-blue-900 font-semibold' : 'text-sky-300 hover:text-sky-200'
                  }`}
                >
                  管理预设 #{planetConfigForLaunch.seed}
                </button>
                <a
                  href={launchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                    isLight ? 'text-slate-800 hover:text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <ExternalLink className="w-3 h-3 shrink-0" />
                  <span>新标签页</span>
                </a>
              </div>
            </footer>
            </div>

            <BottomOverscrollSanctuary
              isLight={isLight}
              testId="start-bottom-overscroll"
            />
          </div>

          {/* Bottom Docked Horizontal Precision Scrubber Bar (Universal across all 12 styles) */}
          {dockSide === 'bottom' && (
            <div className={`shrink-0 relative z-30 ${isFullWidthScrubber ? 'px-0 pb-0' : 'px-1 pb-0.5'}`}>
              <div className={`${isFullWidthScrubber ? 'w-full' : `max-w-[1440px] w-full ${edgeMarginCls}`}`}>
                <ScrollContinuitySeamLine
                  testId="start-bottom-continuity-seam"
                  progress={minimalTileBridge.metrics.progress}
                  jumpCue={displayMinimalJumpCue}
                  tickFractions={minimalTileBridge.sectionStops.map((s) => s.fraction)}
                  activeIndex={activeMinimalTileIndex}
                  isLight={isLight}
                />
                <div className="flex items-center gap-1 pt-0.5">
                  <DockablePrecisionScrubber
                    bridge={minimalTileBridge}
                    prefs={scrubberRailState.prefs}
                    onUpdatePrefs={scrubberRailState.updatePrefs}
                    viewportSpanFraction={startViewportSpanFraction}
                    rawScrollPos={startRawScrollPos}
                    rawMaxScroll={startRawMaxScroll}
                    jumpCue={minimalJumpCue}
                    isLight={isLight}
                    testId="minimal-tile-scrubber"
                    onDragStateChange={(dragging) => {
                      if (dragging) {
                        setLogoMenuOpen(false);
                        setStyleDropdownOpen(false);
                      }
                    }}
                  />
                </div>
              </div>
            </div>
          )}
          </div>

          {/* Right Docked Vertical Precision Scrubber Rail (Universal across all 12 styles) */}
          {dockSide === 'right' && (
            <DockablePrecisionScrubber
              bridge={minimalTileBridge}
              prefs={scrubberRailState.prefs}
              onUpdatePrefs={scrubberRailState.updatePrefs}
              viewportSpanFraction={startViewportSpanFraction}
              rawScrollPos={startRawScrollPos}
              rawMaxScroll={startRawMaxScroll}
              jumpCue={minimalJumpCue}
              isLight={isLight}
              testId="minimal-tile-scrubber"
              onDragStateChange={(dragging) => {
                if (dragging) {
                  setLogoMenuOpen(false);
                  setStyleDropdownOpen(false);
                }
              }}
            />
          )}
        </div>
      ) : (
        /* LEVEL 2: DEDICATED SECONDARY MENU WORKSPACE (4-Way Scrubber & Dock Alignment Across All Submenus) */
        <div
          data-scrubber-dock={dockSide}
          data-jump-tracking={scrubberRailState.prefs.jumpTrackingMode}
          data-jump-slide={
            submenuJumpSlide && jumpTrackingRule.animateLeftAnchorOnly
              ? `${submenuJumpSlide.direction}-${submenuJumpSlide.seq % 2}`
              : undefined
          }
          className={`relative z-10 flex-1 min-h-0 flex overflow-hidden ${
            isSideDocked ? 'flex-row' : 'flex-col'
          }`}
        >
          {/* Left Docked Vertical Precision Scrubber Rail (Level 2 Universal) */}
          {dockSide === 'left' && activeLevel2Bridge && (
            <DockablePrecisionScrubber
              bridge={activeLevel2Bridge}
              prefs={scrubberRailState.prefs}
              onUpdatePrefs={scrubberRailState.updatePrefs}
              viewportSpanFraction={level2ViewportSpanFraction}
              rawScrollPos={level2RawScrollPos}
              rawMaxScroll={level2RawMaxScroll}
              jumpCue={activeLevel2Bridge.jumpCue ?? null}
              isLight={isLight}
              testId="submenu-scrubber"
              onDragStateChange={(dragging) => {
                if (dragging) setSubmenuMoreOpen(false);
              }}
            />
          )}

          {/* Level 2 Main Column */}
          <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
          {/* Secondary Navigation Header */}
          <header
            data-header-align={dockSide}
            className={`relative z-30 shrink-0 border-b ${
              activeSubmenu === 'settings'
                ? 'px-1 py-0.5 md:px-2 md:py-1'
                : 'px-2.5 sm:px-3 md:px-5 py-1.5 md:py-2'
            } ${
              isLight ? 'border-slate-300 bg-white/95' : 'border-slate-800 bg-[#080c16]/95'
            }`}
          >
            {/* Mobile / Narrow Single-Row Top Bar (< md) */}
            <div
              className={`flex md:hidden items-center min-h-[30px] ${
                dockSide === 'right'
                  ? 'justify-end gap-0.5 flex-row-reverse'
                  : 'justify-between gap-1'
              }`}
            >
              {/* Merged Return / Close Button */}
              <button
                type="button"
                data-testid="submenu-back-btn-mobile"
                aria-label="返回主界面"
                title="返回主界面"
                onClick={() => setActiveSubmenu(null)}
                className={`h-7 rounded-xs border text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  iconOnlyMode ? 'w-7 px-0' : 'px-1.5'
                } ${
                  isLight
                    ? 'border-slate-300 bg-slate-50 hover:border-sky-600 text-slate-900'
                    : 'border-slate-700 bg-[#0b111e] hover:border-sky-400 text-slate-100'
                }`}
              >
                <ArrowLeft className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-sky-700' : 'text-sky-400'}`} />
                {!iconOnlyMode && <span>返回</span>}
              </button>

              {activeSubmenu === 'settings' ? (
                <>
                  {/* Global Settings Label / Icon (controlled by start screen iconOnlyMode) */}
                  <div
                    data-testid="submenu-settings-title-mobile"
                    title={`全局系统设置 · ${settingsBridge?.activeCategoryLabel ?? ''}`}
                    className={`h-7 rounded-xs flex items-center justify-center gap-1 shrink-0 ${
                      iconOnlyMode ? 'w-6 px-0' : 'px-1'
                    } ${isLight ? 'text-slate-900' : 'text-slate-100'}`}
                  >
                    <SlidersHorizontal className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-sky-700' : 'text-sky-400'}`} />
                    {!iconOnlyMode && (
                      <span className="font-display text-[11px] font-semibold whitespace-nowrap">
                        设置
                      </span>
                    )}
                  </div>

                  {/* Category Drawer Trigger (controlled by start screen iconOnlyMode) */}
                  <button
                    type="button"
                    data-testid="submenu-settings-cat-btn-mobile"
                    aria-expanded={Boolean(settingsBridge?.mobileNavOpen)}
                    aria-controls="settings-mobile-drawer"
                    aria-label={settingsBridge ? `分类：${settingsBridge.activeCategoryLabel}` : '展开设置分类'}
                    title={settingsBridge ? `分类：${settingsBridge.activeCategoryLabel}` : '分类'}
                    onClick={() => settingsBridge?.toggleMobileNav()}
                    className={`h-7 rounded-xs border text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      iconOnlyMode ? 'w-7 px-0' : 'px-1.5'
                    } ${
                      settingsBridge?.mobileNavOpen
                        ? isLight
                          ? 'border-sky-600 bg-sky-600 text-white'
                          : 'border-sky-400 bg-sky-950/80 text-sky-100'
                        : isLight
                          ? 'border-slate-300 bg-slate-50 hover:border-sky-600 text-slate-900'
                          : 'border-slate-700 bg-[#0b111e] hover:border-sky-400 text-slate-100'
                    }`}
                  >
                    <Menu className={`w-3.5 h-3.5 shrink-0 ${settingsBridge?.mobileNavOpen ? 'text-current' : isLight ? 'text-sky-700' : 'text-sky-400'}`} />
                    {!iconOnlyMode && <span>分类</span>}
                  </button>

                  {/* Fused Top-Docked Precision Scrubber (inline for compact/standard/ruler; dedicated fullwidth strip below) */}
                  {dockSide === 'top' && !isFullWidthScrubber && activeLevel2Bridge ? (
                    <DockablePrecisionScrubber
                      bridge={activeLevel2Bridge}
                      prefs={scrubberRailState.prefs}
                      onUpdatePrefs={scrubberRailState.updatePrefs}
                      viewportSpanFraction={level2ViewportSpanFraction}
                      rawScrollPos={level2RawScrollPos}
                      rawMaxScroll={level2RawMaxScroll}
                      jumpCue={activeLevel2Bridge.jumpCue ?? null}
                      isLight={isLight}
                      compact
                      testId="submenu-scrubber"
                      onDragStateChange={(dragging) => {
                        if (dragging) setSubmenuMoreOpen(false);
                      }}
                    />
                  ) : (
                    <div className="flex-1 min-w-0" />
                  )}

                  {/* Reset Defaults (controlled by start screen iconOnlyMode) */}
                  <button
                    type="button"
                    data-testid="submenu-settings-reset-btn-mobile"
                    aria-label="恢复默认设置"
                    title="清空自定义偏好并恢复全局默认设置"
                    onClick={() => settingsBridge?.resetDefaults()}
                    className={`h-7 rounded-xs border text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      iconOnlyMode ? 'w-7 px-0' : 'px-1.5'
                    } ${
                      isLight
                        ? 'border-slate-300 bg-slate-50 hover:border-amber-600 text-slate-800 hover:text-amber-900'
                        : 'border-slate-700 bg-[#0b111e] hover:border-amber-400/80 text-slate-200 hover:text-amber-200'
                    }`}
                  >
                    <RotateCcw className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-amber-700' : 'text-amber-300'}`} />
                    {!iconOnlyMode && <span>恢复</span>}
                  </button>
                </>
              ) : dockSide === 'top' && !isFullWidthScrubber && activeLevel2Bridge ? (
                <DockablePrecisionScrubber
                  bridge={activeLevel2Bridge}
                  prefs={scrubberRailState.prefs}
                  onUpdatePrefs={scrubberRailState.updatePrefs}
                  viewportSpanFraction={level2ViewportSpanFraction}
                  rawScrollPos={level2RawScrollPos}
                  rawMaxScroll={level2RawMaxScroll}
                  jumpCue={activeLevel2Bridge.jumpCue ?? null}
                  isLight={isLight}
                  compact
                  testId="submenu-scrubber"
                  onDragStateChange={(dragging) => {
                    if (dragging) setSubmenuMoreOpen(false);
                  }}
                />
              ) : (
                <div className="flex-1 min-w-0 flex items-baseline justify-center gap-1.5 px-1">
                  <span className={`font-mono-tabular text-[11px] shrink-0 ${isLight ? 'text-sky-700 font-semibold' : 'text-sky-400'}`}>
                    {submenuMeta[activeSubmenu].num}
                  </span>
                  <h2 className={`font-display text-sm font-semibold truncate ${isLight ? 'text-slate-950' : 'text-white'}`}>
                    {submenuMeta[activeSubmenu].label}
                  </h2>
                </div>
              )}

              <div ref={submenuMoreRef} className="relative shrink-0">
                <button
                  type="button"
                  data-testid="submenu-more-btn"
                  aria-expanded={submenuMoreOpen}
                  aria-haspopup="menu"
                  aria-label="更多操作与菜单切换"
                  title="更多操作与菜单切换"
                  onClick={() => setSubmenuMoreOpen((v) => !v)}
                  className={`relative h-7 rounded-xs border text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    iconOnlyMode ? 'w-7 px-0' : 'px-1.5'
                  } ${
                    submenuMoreOpen
                      ? isLight
                        ? 'border-sky-600 bg-sky-600 text-white'
                        : 'border-sky-400 bg-sky-500/25 text-sky-100'
                      : isLight
                        ? 'border-slate-300 bg-slate-50 hover:border-sky-600 text-slate-900'
                        : 'border-slate-700 bg-[#0b111e] hover:border-sky-400 text-slate-100'
                  }`}
                >
                  <MoreHorizontal className="w-4 h-4 shrink-0" />
                  {!iconOnlyMode && <span>更多</span>}
                  {hasSubmenuUpdate && (
                    <span
                      aria-hidden="true"
                      className={`rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.9)] ${
                        iconOnlyMode ? 'w-1.5 h-1.5 absolute top-1 right-1' : 'w-2 h-2'
                      }`}
                    />
                  )}
                </button>

                {submenuMoreOpen && (
                  <>
                    <div
                      aria-hidden="true"
                      onClick={() => setSubmenuMoreOpen(false)}
                      className="fixed inset-0 z-40 bg-black/30"
                    />
                    <div
                      role="menu"
                      data-testid="submenu-more-menu"
                      className={`absolute top-full mt-1.5 z-50 w-[min(312px,calc(100vw-20px))] rounded-sm border p-2.5 space-y-2.5 shadow-2xl ${
                        dockSide === 'right' ? 'left-0 right-auto' : 'right-0'
                      } ${
                        isLight
                          ? 'border-slate-300 bg-white/98 text-slate-900'
                          : 'border-slate-700 bg-[#0a1020]/98 text-slate-100'
                      }`}
                    >
                      {/* Secondary Page Switcher (All 4 Tabs Preserved) */}
                      <div className="space-y-1">
                        <div className={`text-[10px] font-medium px-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                          菜单切换
                        </div>
                        <nav className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              { id: 'worlds', label: '星球与存档' },
                              { id: 'settings', label: '系统设置' },
                              { id: 'browser', label: '浏览器适配' },
                              { id: 'help', label: '系统帮助' },
                            ] as const
                          ).map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              data-testid={`submenu-nav-mobile-${item.id}`}
                              onClick={() => {
                                setActiveSubmenu(item.id);
                                setSubmenuMoreOpen(false);
                              }}
                              className={`h-8 px-2 rounded-xs border text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                                activeSubmenu === item.id
                                  ? isLight
                                    ? 'bg-sky-600 border-sky-700 text-white'
                                    : 'bg-sky-500/20 border-sky-400/70 text-sky-100'
                                  : isLight
                                    ? 'border-slate-300 bg-slate-50 text-slate-700 hover:border-sky-500'
                                    : 'border-slate-800 bg-[#070b14] text-slate-300 hover:border-slate-600 hover:text-white'
                              }`}
                            >
                              {item.label}
                            </button>
                          ))}
                        </nav>
                      </div>

                      {/* Appearance, Icon-Only Toggle & Architecture Actions */}
                      <div className={`grid grid-cols-2 gap-1.5 pt-2 border-t ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                        <button
                          type="button"
                          data-testid="submenu-appearance-toggle-btn-mobile"
                          onClick={toggleAppearanceMode}
                          title={isLight ? '切换到黑夜模式' : '切换到白天模式'}
                          className={`h-8 px-2 rounded-xs border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                            isLight
                              ? 'border-amber-600/70 bg-amber-100 hover:bg-amber-200 text-amber-950'
                              : 'border-indigo-400/50 bg-[#101830] hover:border-amber-300/70 text-amber-200'
                          }`}
                        >
                          {isLight ? (
                            <Sun className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                          ) : (
                            <Moon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                          )}
                          <span>{isLight ? '白天' : '黑夜'}</span>
                        </button>

                        <button
                          type="button"
                          data-testid="submenu-architecture-btn-mobile"
                          onClick={() => {
                            setSubmenuMoreOpen(false);
                            setArchitectureModalOpen(true);
                          }}
                          title="打开 Metabolism 自举式引擎架构可视化台"
                          className={`h-8 px-2 rounded-xs border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                            isLight
                              ? 'border-slate-900 bg-slate-900 hover:bg-slate-800 text-white'
                              : 'border-cyan-400/60 bg-cyan-950/55 hover:border-cyan-300 text-cyan-100'
                          }`}
                        >
                          <Cpu className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                          <span>架构蓝图</span>
                        </button>

                        {onToggleIconOnlyMode && (
                          <button
                            type="button"
                            data-testid="submenu-icon-only-btn-mobile"
                            onClick={onToggleIconOnlyMode}
                            title={iconOnlyMode ? '切换图标与文字显示' : '切换精简无字模式'}
                            className={`col-span-2 h-8 px-2 rounded-xs border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                              iconOnlyMode
                                ? isLight
                                  ? 'border-teal-600 bg-teal-50 text-teal-900'
                                  : 'border-cyan-400/70 bg-cyan-950/50 text-cyan-100'
                                : isLight
                                  ? 'border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-900'
                                  : 'border-slate-700 bg-[#0d1425] hover:border-slate-500 text-slate-200'
                            }`}
                          >
                            {iconOnlyMode ? (
                              <Eye className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-teal-700' : 'text-cyan-400'}`} />
                            ) : (
                              <EyeOff className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-slate-600' : 'text-slate-400'}`} />
                            )}
                            <span>{iconOnlyMode ? '当前：精简图标（点按显示文字）' : '当前：标准标签（点按隐藏文字）'}</span>
                          </button>
                        )}
                      </div>

                      {/* Version Update & PWA Install (All Original Actions Intact) */}
                      <div className={`pt-2 border-t space-y-1.5 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                        <div className={`text-[10px] font-medium px-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                          版本与安装
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <AppUpdateControl
                            compact
                            alwaysShowVersionLabel
                            launchUrl={launchUrl}
                            isLight={isLight}
                            onTutorialAction={handleTutorialAction}
                          />
                          <PWAInstallButton
                            compact
                            alwaysVisible
                            launchUrl={launchUrl}
                          />
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Desktop Full Header (md:+) */}
            <div
              className={`hidden md:flex flex-wrap items-center justify-between gap-2 ${
                dockSide === 'right' ? 'md:flex-row-reverse' : ''
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  data-testid="submenu-back-btn"
                  onClick={() => setActiveSubmenu(null)}
                  className={`h-8 px-2.5 rounded-xs border text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    isLight
                      ? 'border-slate-300 bg-slate-50 hover:border-sky-600 text-slate-900'
                      : 'border-slate-700 bg-[#0b111e] hover:border-sky-400 text-slate-100'
                  }`}
                >
                  <ArrowLeft className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-sky-700' : 'text-sky-400'}`} />
                  <span>返回主界面</span>
                </button>
                <div className="min-w-0 flex items-baseline gap-2">
                  <span className={`font-mono-tabular text-xs shrink-0 ${isLight ? 'text-sky-700 font-semibold' : 'text-sky-400'}`}>
                    {submenuMeta[activeSubmenu].num}
                  </span>
                  <h2 className={`font-display text-sm sm:text-base font-semibold truncate ${isLight ? 'text-slate-950' : 'text-white'}`}>
                    Metabolism · {submenuMeta[activeSubmenu].label}
                  </h2>
                </div>
              </div>

              {dockSide === 'top' && !isFullWidthScrubber && activeLevel2Bridge && (
                <DockablePrecisionScrubber
                  bridge={activeLevel2Bridge}
                  prefs={scrubberRailState.prefs}
                  onUpdatePrefs={scrubberRailState.updatePrefs}
                  viewportSpanFraction={level2ViewportSpanFraction}
                  rawScrollPos={level2RawScrollPos}
                  rawMaxScroll={level2RawMaxScroll}
                  jumpCue={activeLevel2Bridge.jumpCue ?? null}
                  isLight={isLight}
                  compact
                  testId="submenu-scrubber"
                  className="min-w-[160px]"
                  onDragStateChange={(dragging) => {
                    if (dragging) setSubmenuMoreOpen(false);
                  }}
                />
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="submenu-appearance-toggle-btn"
                  onClick={toggleAppearanceMode}
                  title={isLight ? '切换到黑夜模式' : '切换到白天模式'}
                  className={`h-7 px-2 rounded-xs border text-[11px] font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                    isLight
                      ? 'border-amber-600/70 bg-amber-100 hover:bg-amber-200 text-amber-950'
                      : 'border-indigo-400/50 bg-[#101830] hover:border-amber-300/70 text-amber-200'
                  }`}
                >
                  {isLight ? (
                    <Sun className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                  ) : (
                    <Moon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  )}
                  <span>{isLight ? '白天' : '黑夜'}</span>
                </button>

                <AppUpdateControl
                  compact
                  alwaysShowVersionLabel
                  launchUrl={launchUrl}
                  isLight={isLight}
                  onTutorialAction={handleTutorialAction}
                />
                <PWAInstallButton
                  compact
                  alwaysVisible
                  launchUrl={launchUrl}
                />

                <button
                  type="button"
                  data-testid="submenu-architecture-btn"
                  onClick={() => setArchitectureModalOpen(true)}
                  title="打开 Metabolism 自举式引擎架构可视化台"
                  className={`h-7 px-2 rounded-xs border text-[11px] font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                    isLight
                      ? 'border-slate-900 bg-slate-900 hover:bg-slate-800 text-white'
                      : 'border-cyan-400/60 bg-cyan-950/55 hover:border-cyan-300 text-cyan-100'
                  }`}
                >
                  <Cpu className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                  <span>架构蓝图</span>
                </button>

                {/* Clean Single-Line Secondary Switcher */}
                <nav
                  className={`flex items-center gap-1 p-1 rounded-xs border overflow-x-auto ${
                    isLight ? 'border-slate-300 bg-slate-100' : 'border-slate-800 bg-[#0b111e]'
                  }`}
                >
                  {(
                    [
                      { id: 'worlds', label: '星球与存档' },
                      { id: 'settings', label: '系统设置' },
                      { id: 'browser', label: '浏览器适配' },
                      { id: 'help', label: '系统帮助' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`submenu-nav-${item.id}`}
                      onClick={() => setActiveSubmenu(item.id)}
                      className={`h-7 px-2.5 rounded-xs text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        activeSubmenu === item.id
                          ? isLight
                            ? 'bg-sky-600 border border-sky-700 text-white'
                            : 'bg-sky-500/20 border border-sky-400/60 text-sky-100'
                          : isLight
                            ? 'border border-transparent text-slate-600 hover:text-slate-950'
                            : 'border border-transparent text-slate-400 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </nav>
              </div>
            </div>
            {dockSide === 'top' && isFullWidthScrubber && activeLevel2Bridge && (
              <div className="w-full pt-1">
                <DockablePrecisionScrubber
                  bridge={activeLevel2Bridge}
                  prefs={scrubberRailState.prefs}
                  onUpdatePrefs={scrubberRailState.updatePrefs}
                  viewportSpanFraction={level2ViewportSpanFraction}
                  rawScrollPos={level2RawScrollPos}
                  rawMaxScroll={level2RawMaxScroll}
                  jumpCue={activeLevel2Bridge.jumpCue ?? null}
                  isLight={isLight}
                  testId="submenu-scrubber"
                  onDragStateChange={(dragging) => {
                    if (dragging) setSubmenuMoreOpen(false);
                  }}
                />
              </div>
            )}
          </header>
          {activeLevel2Bridge ? (
            <ScrollContinuitySeamLine
              testId={
                activeSubmenu === 'settings'
                  ? 'settings-header-continuity-seam'
                  : 'submenu-header-continuity-seam'
              }
              progress={activeLevel2Bridge.metrics.progress}
              jumpCue={displayLevel2JumpCue}
              tickFractions={
                activeLevel2Bridge.usesSections
                  ? activeLevel2Bridge.sectionStops.map((s) => s.fraction)
                  : []
              }
              activeIndex={
                activeLevel2Bridge.usesSections
                  ? activeLevel2Bridge.activeSectionIndex
                  : activeLevel2Bridge.metrics.currentPageIndex
              }
              isLight={isLight}
            />
          ) : (
            <ScrollContinuitySeamLine
              testId="submenu-header-continuity-seam"
              progress={submenuScrollProgress}
              isLight={isLight}
            />
          )}

          {/* Secondary View Body */}
          <div
            ref={activeSubmenu === 'settings' ? undefined : submenuBodyScrollRef}
            onScroll={
              activeSubmenu === 'settings'
                ? undefined
                : (e) => {
                    const el = e.currentTarget;
                    const clientSize = Math.max(1, Math.round(el.clientHeight));
                    const scrollSize = Math.max(clientSize, Math.round(el.scrollHeight));
                    const maxS = Math.max(0, scrollSize - clientSize);
                    const scrollPos = Math.max(0, Math.min(maxS, Math.round(el.scrollTop)));
                    const overscrollTailSpanPx = measureOverscrollTailSpanPx(el, scrollSize);
                    const scrollerRect = el.getBoundingClientRect();
                    const offsets: number[] = [];
                    el.querySelectorAll<HTMLElement>('[data-scrub-section]').forEach((node) => {
                      if (node.offsetParent === null) return;
                      offsets.push(
                        Math.max(
                          0,
                          Math.min(maxS, Math.round(node.getBoundingClientRect().top - scrollerRect.top + el.scrollTop)),
                        ),
                      );
                    });
                    const progressMax = computeContentProgressMaxScroll({
                      clientSize,
                      scrollSize,
                      overscrollTailSpanPx,
                      sectionOffsets: offsets,
                    });
                    submenuProgressMaxRef.current = progressMax;
                    if (progressMax > 4) {
                      const nextProg = computeContentProgress(scrollPos, progressMax);
                      setSubmenuScrollProgress((prev) =>
                        Math.abs(prev - nextProg) < 0.004 ? prev : nextProg,
                      );
                    }
                    setSubmenuScrollStats((prev) =>
                      prev.scrollPos === scrollPos &&
                      prev.clientSize === clientSize &&
                      prev.scrollSize === scrollSize &&
                      prev.maxScroll === maxS &&
                      prev.progressMaxScroll === progressMax &&
                      prev.overscrollTailSpanPx === overscrollTailSpanPx
                        ? prev
                        : {
                            ...prev,
                            scrollPos,
                            clientSize,
                            scrollSize,
                            maxScroll: maxS,
                            progressMaxScroll: progressMax,
                            overscrollTailSpanPx,
                          },
                    );
                    if (!programmaticSubmenuScrollRef.current && progressMax > 4 && offsets.length > 0) {
                      setActiveSubmenuSectionIndex(
                        resolveActiveTileIndexFromOffsets(offsets, el.scrollTop, progressMax),
                      );
                    }
                  }
            }
            className={
              activeSubmenu === 'settings'
                ? 'flex-1 min-h-0 flex flex-col overflow-hidden p-0 md:p-1'
                : `flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 py-3.5 ${
                    isSideDocked ? 'no-scrollbar' : ''
                  }`
            }
          >
            {activeSubmenu === 'worlds' && (
              <div
                data-testid="submenu-worlds-view"
                className={`max-w-5xl ${edgeMarginCls} w-full grid grid-cols-1 lg:grid-cols-12 gap-5`}
              >
                {/* Left 7 Cols: Saved Worlds & Preset Galaxies */}
                <div
                  data-scrub-section={worldsTab === 'saves' ? '01·存档列表' : '01·星系预设'}
                  className={`lg:col-span-7 ${dockSide === 'left' ? 'lg:order-2' : ''} space-y-4`}
                >
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 pb-2 border-b ${
                      dockSide === 'right' ? 'flex-row-reverse' : ''
                    } ${
                      isLight ? 'border-slate-300' : 'border-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        data-jump-left-anchor="true"
                        className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                          isLight
                            ? 'bg-sky-100 text-sky-900 border-sky-300'
                            : 'bg-sky-950/80 text-sky-200 border-sky-500/40'
                        }`}
                      >
                        01
                      </span>
                      <div
                        className={`flex items-center gap-1 p-1 rounded-xs border ${
                          isLight ? 'border-slate-300 bg-white' : 'border-slate-800 bg-[#0b111e]'
                        }`}
                      >
                      <button
                        type="button"
                        data-testid="worlds-tab-saves"
                        onClick={() => {
                          manualTabPickedRef.current = true;
                          setWorldsTab('saves');
                        }}
                        className={`h-7 px-3 rounded-xs text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                          worldsTab === 'saves'
                            ? isLight
                              ? 'bg-emerald-600 border border-emerald-700 text-white'
                              : 'bg-emerald-500/20 border border-emerald-400/60 text-emerald-200'
                            : isLight
                              ? 'border border-transparent text-slate-600 hover:text-slate-950'
                              : 'border border-transparent text-slate-400 hover:text-white'
                        }`}
                      >
                        <Save data-jump-left-anchor="true" className="w-3.5 h-3.5 shrink-0" />
                        <span>本地存档 ({saves.length})</span>
                      </button>
                      <button
                        type="button"
                        data-testid="worlds-tab-presets"
                        onClick={() => {
                          manualTabPickedRef.current = true;
                          setWorldsTab('presets');
                        }}
                        className={`h-7 px-3 rounded-xs text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                          worldsTab === 'presets'
                            ? isLight
                              ? 'bg-sky-600 border border-sky-700 text-white'
                              : 'bg-sky-500/20 border border-sky-400/60 text-sky-200'
                            : isLight
                              ? 'border border-transparent text-slate-600 hover:text-slate-950'
                              : 'border border-transparent text-slate-400 hover:text-white'
                        }`}
                      >
                        <span>星球预设 ({planetTiles.length})</span>
                      </button>
                      </div>
                    </div>

                    {worldsTab === 'presets' && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          data-testid="add-seed-tile-btn"
                          onClick={handleAddCustomPlanet}
                          className={`h-8 px-2.5 rounded-xs border text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                            isLight
                              ? 'border-sky-600 bg-sky-50 hover:bg-sky-100 text-sky-900'
                              : 'border-sky-500/60 bg-sky-950/45 hover:bg-sky-900/60 text-sky-100'
                          }`}
                        >
                          <Plus className="w-3.5 h-3.5 shrink-0" />
                          <span>新建星球</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleResetPlanets}
                          className={`h-8 px-2.5 rounded-xs border text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                            isLight
                              ? 'border-slate-300 bg-white hover:border-slate-500 text-slate-700'
                              : 'border-slate-700 bg-[#0b111e] hover:border-slate-500 text-slate-300'
                          }`}
                          title="恢复默认内置星系预设"
                        >
                          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                          <span>恢复预设</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {worldsTab === 'saves' ? (
                    saves.length === 0 ? (
                      <div
                        className={`rounded-sm border p-8 text-center space-y-3 ${
                          isLight ? 'border-slate-300 bg-white' : 'border-slate-800 bg-[#0b111e]'
                        }`}
                      >
                        <p className={`text-sm ${isLight ? 'text-slate-800' : 'text-slate-300'}`}>
                          暂无 IndexedDB 本地星球存档
                        </p>
                        <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                          请先选择或自定义一颗星球进入三维世界，即可随时手动或自动保存进度。
                        </p>
                        <button
                          type="button"
                          onClick={() => setWorldsTab('presets')}
                          className={`h-8 px-4 rounded-xs text-xs font-semibold cursor-pointer ${
                            isLight
                              ? 'bg-sky-600 hover:bg-sky-700 text-white'
                              : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                          }`}
                        >
                          浏览星球预设与生成新世界
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {saves.map((s) => (
                          <div
                            key={s.id}
                            data-testid={`save-card-${s.id}`}
                            className={`rounded-sm border p-4 flex flex-col justify-between gap-3 ${
                              isLight ? 'border-slate-300 bg-white shadow-xs' : 'border-slate-800 bg-[#0b111e]'
                            }`}
                          >
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className={`font-display text-sm font-semibold truncate ${isLight ? 'text-slate-950' : 'text-white'}`}>
                                  {s.isAutosave ? '自动 · ' : ''}
                                  {s.name}
                                </span>
                                <span className={`font-mono-tabular text-xs shrink-0 ${isLight ? 'text-emerald-700 font-semibold' : 'text-emerald-300'}`}>
                                  #{s.seed}
                                </span>
                              </div>
                              <div className={`font-mono-tabular text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                                R₀={s.radius}m · 流体={s.waterParticles}
                              </div>
                              <div className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
                                {new Date(s.updatedAt).toLocaleString('zh-CN')}
                              </div>
                            </div>

                            <div className={`flex items-center gap-2 pt-2 border-t ${isLight ? 'border-slate-200' : 'border-slate-800/80'}`}>
                              <button
                                type="button"
                                disabled={isGenerating}
                                onClick={() => onLoadSaveSlot(s.id)}
                                className={`flex-1 h-8 rounded-xs disabled:opacity-50 font-semibold text-xs whitespace-nowrap cursor-pointer ${
                                  isLight
                                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                                }`}
                              >
                                载入进入
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteSaveSlot(s.id)}
                                className={`h-8 w-8 rounded-xs border flex items-center justify-center cursor-pointer ${
                                  isLight
                                    ? 'border-slate-300 hover:border-rose-500 text-slate-500 hover:text-rose-600'
                                    : 'border-slate-700 hover:border-rose-500/70 text-slate-400 hover:text-rose-300'
                                }`}
                                aria-label={`删除存档 ${s.name}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {planetTiles.map((tile) => {
                        const selected = activePlanetTile?.id === tile.id;
                        return (
                          <div
                            key={tile.id}
                            data-testid={`seed-tile-${tile.id}`}
                            onClick={() => setSelectedPlanetId(tile.id)}
                            className={`rounded-sm border p-3.5 flex flex-col justify-between gap-3 cursor-pointer transition-colors ${
                              selected
                                ? isLight
                                  ? 'border-sky-600 bg-sky-50'
                                  : 'border-sky-400 bg-[#0f192d]'
                                : isLight
                                  ? 'border-slate-300 bg-white hover:border-slate-400'
                                  : 'border-slate-800 bg-[#0b111e] hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <PlanetPreviewDisc config={tile.config} size={52} />
                              <div className="flex-1 min-w-0 space-y-1">
                                {renamingId === tile.id ? (
                                  <input
                                    type="text"
                                    autoFocus
                                    value={tile.title}
                                    onClick={(e) => e.stopPropagation()}
                                    onChange={(e) =>
                                      updatePlanetById(tile.id, (t) => ({
                                        ...t,
                                        title: e.target.value,
                                      }))
                                    }
                                    onBlur={() => setRenamingId(null)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' || e.key === 'Escape') {
                                        setRenamingId(null);
                                      }
                                    }}
                                    className={`w-full h-6 rounded-xs border px-1.5 text-xs font-semibold focus:outline-none ${
                                      isLight
                                        ? 'border-sky-600 bg-white text-slate-950'
                                        : 'border-sky-400 bg-[#060912] text-white'
                                    }`}
                                  />
                                ) : (
                                  <div className="flex items-center justify-between gap-1">
                                    <span className={`font-display text-sm font-semibold truncate ${isLight ? 'text-slate-950' : 'text-white'}`}>
                                      {tile.title}
                                    </span>
                                    {tile.pinned && (
                                      <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
                                    )}
                                  </div>
                                )}
                                <div className={`font-mono-tabular text-xs truncate ${isLight ? 'text-sky-700' : 'text-sky-300'}`}>
                                  #{tile.config.seed} · R={tile.config.radius}m ·{' '}
                                  {fmtVoxelCount(tile.config.voxelRadius)}块
                                </div>
                                <p className={`text-[11px] truncate ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                                  {tile.notes}
                                </p>
                              </div>
                            </div>

                            <div className={`flex items-center justify-between gap-1.5 pt-2 border-t ${isLight ? 'border-slate-200' : 'border-slate-800/80'}`}>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  title="重命名"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedPlanetId(tile.id);
                                    setRenamingId(tile.id);
                                  }}
                                  className={`w-7 h-7 rounded-xs border flex items-center justify-center cursor-pointer ${
                                    isLight
                                      ? 'border-slate-300 bg-slate-50 text-slate-600 hover:text-slate-950'
                                      : 'border-slate-800 bg-[#070b14] text-slate-400 hover:text-white'
                                  }`}
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  title="复制方案"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDuplicatePlanet(tile);
                                  }}
                                  className={`w-7 h-7 rounded-xs border flex items-center justify-center cursor-pointer ${
                                    isLight
                                      ? 'border-slate-300 bg-slate-50 text-slate-600 hover:text-sky-700'
                                      : 'border-slate-800 bg-[#070b14] text-slate-400 hover:text-sky-300'
                                  }`}
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                                {planetTiles.length > 1 && (
                                  <button
                                    type="button"
                                    title="移除方案"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeletePlanet(tile.id);
                                    }}
                                    className={`w-7 h-7 rounded-xs border flex items-center justify-center cursor-pointer ${
                                      isLight
                                        ? 'border-slate-300 bg-slate-50 text-slate-600 hover:text-rose-600'
                                        : 'border-slate-800 bg-[#070b14] text-slate-400 hover:text-rose-300'
                                    }`}
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>

                              <button
                                type="button"
                                disabled={isGenerating}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onGenerateAndEnter(tile.config);
                                }}
                                className={`h-7 px-3 rounded-xs text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                                  isLight
                                    ? 'bg-sky-600 hover:bg-sky-700 text-white'
                                    : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                                }`}
                              >
                                <Play className="w-3 h-3 fill-current" />
                                <span>进入</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Right 5 Cols: Active Planet Seed Engineering & Launch Controls */}
                {activePlanetTile && (
                  <aside
                    data-scrub-section="02·种子配置"
                    className={`lg:col-span-5 ${dockSide === 'left' ? 'lg:order-1' : ''} rounded-sm border p-4 flex flex-col justify-between gap-4 ${
                      isLight ? 'border-slate-300 bg-white shadow-xs' : 'border-slate-800 bg-[#0b111e]'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className={`flex items-center justify-between gap-2 pb-2 border-b ${isLight ? 'border-slate-200' : 'border-slate-800/80'}`}>
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            data-jump-left-anchor="true"
                            className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                              isLight
                                ? 'bg-cyan-100 text-cyan-900 border-cyan-300'
                                : 'bg-cyan-950/80 text-cyan-200 border-cyan-500/40'
                            }`}
                          >
                            02
                          </span>
                          <span className="shrink-0 inline-flex">
                            <PlanetPreviewDisc config={activePlanetTile.config} size={44} />
                          </span>
                          <div className="min-w-0">
                            <h3 className={`font-display text-sm font-semibold truncate ${isLight ? 'text-slate-950' : 'text-white'}`}>
                              {activePlanetTile.title}
                            </h3>
                            <div className={`font-mono-tabular text-xs ${isLight ? 'text-sky-700' : 'text-sky-300'}`}>
                              #{activePlanetTile.config.seed} · R₀={activePlanetTile.config.radius}m
                            </div>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className={`block text-xs mb-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                          主种子（数字或文本哈希）
                        </label>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            data-testid="title-seed-input"
                            value={seedText}
                            onChange={(e) => {
                              const v = e.target.value;
                              setSeedText(v);
                              updateActivePlanetConfig({ seed: hashSeedString(v || '1') });
                            }}
                            className={`flex-1 min-w-0 h-8 rounded-xs border px-2.5 text-xs font-mono-tabular focus:outline-none ${
                              isLight
                                ? 'border-slate-300 bg-slate-50 text-slate-950 focus:border-sky-600'
                                : 'border-slate-700 bg-[#060912] text-white focus:border-sky-400'
                            }`}
                          />
                          <button
                            type="button"
                            data-testid="title-random-seed-btn"
                            onClick={handleRandomSeed}
                            className={`h-8 px-2.5 rounded-xs border text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                              isLight
                                ? 'border-slate-300 hover:border-sky-600 text-slate-800'
                                : 'border-slate-700 hover:border-sky-400 text-slate-200'
                            }`}
                          >
                            <Shuffle className={`w-3.5 h-3.5 ${isLight ? 'text-sky-700' : 'text-sky-400'}`} />
                            <span>随机</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <label className="flex flex-col gap-1">
                          <span className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>星球半径 R₀ (0.5~100km)</span>
                          <NumericCadInput
                            value={activePlanetTile.config.radius}
                            minValid={PLANET_SEED_PARAM_LIMITS.radius.min}
                            maxValid={PLANET_SEED_PARAM_LIMITS.radius.max}
                            unit="m"
                            ariaLabel="星球半径"
                            testId="title-radius-input"
                            sliderScale="log"
                            sliderMin={PLANET_SEED_PARAM_LIMITS.radius.min}
                            sliderMax={PLANET_SEED_PARAM_LIMITS.radius.max}
                            theme={isLight ? 'light' : 'dark'}
                            onChangeValue={(v) => updateActivePlanetConfig({ radius: v })}
                          />
                        </label>

                        <label className="flex flex-col gap-1">
                          <span className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>初始水体倍率 (0~5.0×)</span>
                          <NumericCadInput
                            value={activePlanetTile.config.waterFill}
                            minValid={PLANET_SEED_PARAM_LIMITS.waterFill.min}
                            maxValid={PLANET_SEED_PARAM_LIMITS.waterFill.max}
                            unit="x"
                            ariaLabel="初始水体倍率"
                            testId="title-water-input"
                            sliderMin={PLANET_SEED_PARAM_LIMITS.waterFill.min}
                            sliderMax={PLANET_SEED_PARAM_LIMITS.waterFill.max}
                            sliderStep={0.05}
                            theme={isLight ? 'light' : 'dark'}
                            onChangeValue={(v) => updateActivePlanetConfig({ waterFill: v })}
                          />
                        </label>
                      </div>

                      <div className={`space-y-1.5 pt-2 border-t ${isLight ? 'border-slate-200' : 'border-slate-800/80'}`}>
                        <div className="flex items-center justify-between text-xs">
                          <span className={`font-medium ${isLight ? 'text-slate-800' : 'text-slate-300'}`}>体素分辨率 (6~5亿块)</span>
                          <span className={`font-mono-tabular ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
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
                          minValid={PLANET_SEED_PARAM_LIMITS.voxelRadius.min}
                          maxValid={PLANET_SEED_PARAM_LIMITS.voxelRadius.max}
                          integer
                          unit="块"
                          ariaLabel="体素方块半径"
                          testId="title-voxel-res-input"
                          sliderScale="log"
                          sliderMin={PLANET_SEED_PARAM_LIMITS.voxelRadius.min}
                          sliderMax={PLANET_SEED_PARAM_LIMITS.voxelRadius.max}
                          theme={isLight ? 'light' : 'dark'}
                          onChangeValue={(v) => updateActivePlanetConfig({ voxelRadius: v })}
                        />
                        <div className="grid grid-cols-6 gap-1">
                          {[18, 64, 512, 20000, 5000000, 500000000].map((res) => (
                            <button
                              key={res}
                              type="button"
                              onClick={() => updateActivePlanetConfig({ voxelRadius: res })}
                              className={`h-6 rounded-xs border text-[10px] font-mono-tabular cursor-pointer transition-colors ${
                                Math.round(activePlanetTile.config.voxelRadius) === res
                                  ? isLight
                                    ? 'border-sky-600 bg-sky-600 text-white'
                                    : 'border-sky-400 bg-sky-950/70 text-sky-200'
                                  : isLight
                                    ? 'border-slate-300 bg-slate-50 text-slate-700 hover:text-slate-950'
                                    : 'border-slate-800 bg-[#070b14] text-slate-400 hover:text-white'
                              }`}
                            >
                              {fmtVoxelCount(res)}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className={`rounded-xs border ${isLight ? 'border-slate-300 bg-slate-50' : 'border-slate-800 bg-[#070b14]'}`}>
                        <button
                          type="button"
                          data-testid="toggle-advanced-seed-btn"
                          onClick={() => setAdvancedOpen((v) => !v)}
                          className={`w-full px-3 py-2 flex items-center justify-between text-xs cursor-pointer ${
                            isLight ? 'text-slate-800 hover:text-slate-950' : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          <span>高级地质参数与 TS3 编码</span>
                          {advancedOpen ? (
                            <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                          )}
                        </button>

                        {advancedOpen && (
                          <div className={`px-3 pb-3 pt-2 border-t space-y-2.5 ${isLight ? 'border-slate-200' : 'border-slate-800/80'}`}>
                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <label className="flex flex-col gap-1">
                                <span className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>大陆起伏 (0~24)</span>
                                <NumericCadInput
                                  value={activePlanetTile.config.continentAmp}
                                  minValid={PLANET_SEED_PARAM_LIMITS.continentAmp.min}
                                  maxValid={PLANET_SEED_PARAM_LIMITS.continentAmp.max}
                                  sliderMin={PLANET_SEED_PARAM_LIMITS.continentAmp.min}
                                  sliderMax={PLANET_SEED_PARAM_LIMITS.continentAmp.max}
                                  sliderStep={0.1}
                                  theme={isLight ? 'light' : 'dark'}
                                  onChangeValue={(v) =>
                                    updateActivePlanetConfig({ continentAmp: v })
                                  }
                                />
                              </label>
                              <label className="flex flex-col gap-1">
                                <span className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>山脊崎岖 (0~24)</span>
                                <NumericCadInput
                                  value={activePlanetTile.config.ridgeAmp}
                                  minValid={PLANET_SEED_PARAM_LIMITS.ridgeAmp.min}
                                  maxValid={PLANET_SEED_PARAM_LIMITS.ridgeAmp.max}
                                  sliderMin={PLANET_SEED_PARAM_LIMITS.ridgeAmp.min}
                                  sliderMax={PLANET_SEED_PARAM_LIMITS.ridgeAmp.max}
                                  sliderStep={0.1}
                                  theme={isLight ? 'light' : 'dark'}
                                  onChangeValue={(v) =>
                                    updateActivePlanetConfig({ ridgeAmp: v })
                                  }
                                />
                              </label>
                              <label className="flex flex-col gap-1">
                                <span className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>山脊褶皱频率 (0.2~16)</span>
                                <NumericCadInput
                                  value={activePlanetTile.config.ridgeFreq}
                                  minValid={PLANET_SEED_PARAM_LIMITS.ridgeFreq.min}
                                  maxValid={PLANET_SEED_PARAM_LIMITS.ridgeFreq.max}
                                  sliderMin={PLANET_SEED_PARAM_LIMITS.ridgeFreq.min}
                                  sliderMax={PLANET_SEED_PARAM_LIMITS.ridgeFreq.max}
                                  sliderStep={0.1}
                                  theme={isLight ? 'light' : 'dark'}
                                  onChangeValue={(v) =>
                                    updateActivePlanetConfig({ ridgeFreq: v })
                                  }
                                />
                              </label>
                              <label className="flex flex-col gap-1">
                                <span className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>陨石坑数 (0~120)</span>
                                <NumericCadInput
                                  value={activePlanetTile.config.craterCount}
                                  minValid={PLANET_SEED_PARAM_LIMITS.craterCount.min}
                                  maxValid={PLANET_SEED_PARAM_LIMITS.craterCount.max}
                                  integer
                                  sliderMin={PLANET_SEED_PARAM_LIMITS.craterCount.min}
                                  sliderMax={PLANET_SEED_PARAM_LIMITS.craterCount.max}
                                  sliderStep={1}
                                  theme={isLight ? 'light' : 'dark'}
                                  onChangeValue={(v) =>
                                    updateActivePlanetConfig({ craterCount: v })
                                  }
                                />
                              </label>
                              <label className="flex flex-col gap-1">
                                <span className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>陨坑深度 (0~25m)</span>
                                <NumericCadInput
                                  value={activePlanetTile.config.craterDepth}
                                  minValid={PLANET_SEED_PARAM_LIMITS.craterDepth.min}
                                  maxValid={PLANET_SEED_PARAM_LIMITS.craterDepth.max}
                                  unit="m"
                                  sliderMin={PLANET_SEED_PARAM_LIMITS.craterDepth.min}
                                  sliderMax={PLANET_SEED_PARAM_LIMITS.craterDepth.max}
                                  sliderStep={0.2}
                                  theme={isLight ? 'light' : 'dark'}
                                  onChangeValue={(v) =>
                                    updateActivePlanetConfig({ craterDepth: v })
                                  }
                                />
                              </label>
                              <label className="flex flex-col gap-1">
                                <span className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>溶洞密度 (0~6.0×)</span>
                                <NumericCadInput
                                  value={activePlanetTile.config.caveDensity}
                                  minValid={PLANET_SEED_PARAM_LIMITS.caveDensity.min}
                                  maxValid={PLANET_SEED_PARAM_LIMITS.caveDensity.max}
                                  unit="×"
                                  sliderMin={PLANET_SEED_PARAM_LIMITS.caveDensity.min}
                                  sliderMax={PLANET_SEED_PARAM_LIMITS.caveDensity.max}
                                  sliderStep={0.1}
                                  theme={isLight ? 'light' : 'dark'}
                                  onChangeValue={(v) =>
                                    updateActivePlanetConfig({ caveDensity: v })
                                  }
                                />
                              </label>
                              <label className="flex flex-col gap-1">
                                <span className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>晶矿丰度 (0~5.0)</span>
                                <NumericCadInput
                                  value={activePlanetTile.config.crystalRichness}
                                  minValid={PLANET_SEED_PARAM_LIMITS.crystalRichness.min}
                                  maxValid={PLANET_SEED_PARAM_LIMITS.crystalRichness.max}
                                  sliderMin={PLANET_SEED_PARAM_LIMITS.crystalRichness.min}
                                  sliderMax={PLANET_SEED_PARAM_LIMITS.crystalRichness.max}
                                  sliderStep={0.05}
                                  theme={isLight ? 'light' : 'dark'}
                                  onChangeValue={(v) =>
                                    updateActivePlanetConfig({ crystalRichness: v })
                                  }
                                />
                              </label>
                              <div className="flex flex-col gap-1 justify-end">
                                <span className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>奇观地貌</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateActivePlanetConfig({ hasArch: !activePlanetTile.config.hasArch })
                                  }
                                  className={`h-7 px-2.5 rounded-xs border text-xs cursor-pointer ${
                                    activePlanetTile.config.hasArch
                                      ? isLight
                                        ? 'border-amber-600 bg-amber-500 text-white font-semibold'
                                        : 'border-amber-300 bg-amber-500/30 text-amber-100 font-semibold'
                                      : isLight
                                        ? 'border-slate-300 bg-white text-slate-700'
                                        : 'border-slate-700 bg-[#0b111e] text-slate-400'
                                  }`}
                                >
                                  天然岩拱：{activePlanetTile.config.hasArch ? '开启' : '关闭'}
                                </button>
                              </div>
                            </div>

                            <div>
                              <label className={`block text-[11px] mb-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                                复合种子编码 (TS3)
                              </label>
                              <div className="flex gap-1.5">
                                <input
                                  type="text"
                                  value={codeInput}
                                  onChange={(e) => setCodeInput(e.target.value)}
                                  className={`flex-1 min-w-0 h-7 rounded-xs border px-2 text-[11px] font-mono-tabular focus:outline-none ${
                                    isLight
                                      ? 'border-slate-300 bg-white text-sky-800 focus:border-sky-600'
                                      : 'border-slate-700 bg-[#060912] text-sky-300 focus:border-sky-400'
                                  }`}
                                />
                                <button
                                  type="button"
                                  onClick={handleApplyCode}
                                  className={`h-7 px-2.5 rounded-xs border text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                                    isLight
                                      ? 'border-slate-300 hover:border-emerald-600 text-slate-800'
                                      : 'border-slate-700 hover:border-emerald-400 text-slate-200'
                                  }`}
                                >
                                  解析
                                </button>
                              </div>
                              {codeNotice && (
                                <p className={`text-[11px] mt-1 ${isLight ? 'text-sky-700' : 'text-sky-300'}`}>{codeNotice}</p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div
                      data-scrub-section="03·启程操作"
                      className={`space-y-2 pt-3 border-t ${isLight ? 'border-slate-200' : 'border-slate-800'}`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          data-jump-left-anchor="true"
                          className={`font-mono-tabular text-xs font-bold inline-block px-1.5 py-0.5 rounded-xs border shrink-0 ${
                            isLight
                              ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                              : 'bg-emerald-950/80 text-emerald-200 border-emerald-500/40'
                          }`}
                        >
                          03
                        </span>
                        <span className={`text-[11px] font-semibold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                          世界生成与启程
                        </span>
                      </div>
                      <button
                        type="button"
                        data-testid="enter-selected-world-btn"
                        disabled={isGenerating}
                        onClick={() => onGenerateAndEnter(activePlanetTile.config)}
                        className={`w-full h-10 rounded-xs disabled:opacity-50 font-display font-bold text-sm cursor-pointer whitespace-nowrap transition-colors ${
                          isLight
                            ? 'bg-sky-600 hover:bg-sky-700 text-white'
                            : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                        }`}
                      >
                        生成并进入三维世界 · #{activePlanetTile.config.seed}
                      </button>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          data-testid="title-enter-companion-btn"
                          disabled={isGenerating}
                          onClick={() => onGenerateAndEnter(activePlanetTile.config, true)}
                          className={`h-8 px-2.5 rounded-xs border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                            isLight
                              ? 'border-amber-600 bg-amber-100 hover:bg-amber-200 text-amber-950'
                              : 'border-amber-500/60 bg-amber-950/40 hover:bg-amber-900/55 text-amber-100'
                          }`}
                        >
                          <BookOpen className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-amber-700' : 'text-amber-300'}`} />
                          <span>陪娃模式进入</span>
                        </button>

                        <a
                          href={launchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`h-8 px-2.5 rounded-xs border text-xs flex items-center justify-center gap-1.5 whitespace-nowrap ${
                            isLight
                              ? 'border-slate-300 bg-slate-50 hover:border-sky-600 text-slate-800'
                              : 'border-slate-700 bg-[#070b14] hover:border-sky-400/70 text-slate-200'
                          }`}
                        >
                          <ExternalLink className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-sky-700' : 'text-sky-400'}`} />
                          <span>新标签页直开</span>
                        </a>
                      </div>
                    </div>
                  </aside>
                )}
              </div>
            )}

            {activeSubmenu === 'settings' && (
              <div
                data-testid="submenu-settings-view"
                className={`max-w-4xl ${edgeMarginCls} w-full flex-1 min-h-0 rounded-none md:rounded-xs border-0 md:border overflow-hidden flex flex-col ${
                  isLight ? 'border-slate-300 bg-white' : 'border-slate-800'
                }`}
              >
                {renderSystemSettings ? (
                  renderSystemSettings(() => setActiveSubmenu(null), {
                    fusedMobileHeader: true,
                    onHeaderBridgeChange: handleSettingsBridgeChange,
                  })
                ) : (
                  <div className={`p-6 text-sm ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                    系统设置模块已就绪，请从主应用入口打开完整参数台。
                  </div>
                )}
              </div>
            )}

            {activeSubmenu === 'browser' && (
              <TitleBrowserAdaptView
                appearanceMode={appearanceMode}
                dockSide={dockSide}
                browserAdaptConfig={config?.browserAdapt}
                browserCaps={resolvedCaps}
                browserZoomScale={browserZoomScale}
                manualUiZoomScale={manualUiZoomScale}
                uiZoomDisplayScale={uiZoomDisplayScale}
                fullscreenMode={fullscreenMode}
                launchUrl={launchUrl}
                onPatchBrowserAdapt={patchBrowserAdapt}
                onResetBrowserAdapt={() =>
                  onUpdateConfig?.({ browserAdapt: { ...DEFAULT_BROWSER_ADAPT_CONFIG } })
                }
                onSetManualUiZoomScale={onSetManualUiZoomScale}
                onResetUiZoom={onResetUiZoom}
                onToggleFullscreen={onToggleFullscreen}
                onOpenShare={onOpenShare}
              />
            )}

            {activeSubmenu === 'help' && (
              <TitleHelpView
                appearanceMode={appearanceMode}
                dockSide={dockSide}
                onTutorialAction={handleTutorialAction}
              />
            )}

            {activeSubmenu !== 'settings' && (
              <BottomOverscrollSanctuary
                isLight={isLight}
                testId="submenu-bottom-overscroll"
              />
            )}
          </div>

          {/* Bottom Docked Horizontal Precision Scrubber Bar (Level 2 Universal) */}
          {dockSide === 'bottom' && activeLevel2Bridge && (
            <div className={`shrink-0 relative z-30 ${isFullWidthScrubber ? 'px-0 pb-0' : 'px-1 pb-0.5'}`}>
              <div className={`${isFullWidthScrubber ? 'w-full' : `max-w-[1440px] w-full ${edgeMarginCls}`}`}>
                <ScrollContinuitySeamLine
                  testId="submenu-bottom-continuity-seam"
                  progress={activeLevel2Bridge.metrics.progress}
                  jumpCue={displayLevel2JumpCue}
                  tickFractions={
                    activeLevel2Bridge.usesSections
                      ? activeLevel2Bridge.sectionStops.map((s) => s.fraction)
                      : []
                  }
                  activeIndex={
                    activeLevel2Bridge.usesSections
                      ? activeLevel2Bridge.activeSectionIndex
                      : activeLevel2Bridge.metrics.currentPageIndex
                  }
                  isLight={isLight}
                />
                <div className="flex items-center gap-1 pt-0.5">
                  <DockablePrecisionScrubber
                    bridge={activeLevel2Bridge}
                    prefs={scrubberRailState.prefs}
                    onUpdatePrefs={scrubberRailState.updatePrefs}
                    viewportSpanFraction={level2ViewportSpanFraction}
                    rawScrollPos={level2RawScrollPos}
                    rawMaxScroll={level2RawMaxScroll}
                    jumpCue={activeLevel2Bridge.jumpCue ?? null}
                    isLight={isLight}
                    testId="submenu-scrubber"
                    onDragStateChange={(dragging) => {
                      if (dragging) setSubmenuMoreOpen(false);
                    }}
                  />
                </div>
              </div>
            </div>
          )}
          </div>

          {/* Right Docked Vertical Precision Scrubber Rail (Level 2 Universal) */}
          {dockSide === 'right' && activeLevel2Bridge && (
            <DockablePrecisionScrubber
              bridge={activeLevel2Bridge}
              prefs={scrubberRailState.prefs}
              onUpdatePrefs={scrubberRailState.updatePrefs}
              viewportSpanFraction={level2ViewportSpanFraction}
              rawScrollPos={level2RawScrollPos}
              rawMaxScroll={level2RawMaxScroll}
              jumpCue={activeLevel2Bridge.jumpCue ?? null}
              isLight={isLight}
              testId="submenu-scrubber"
              onDragStateChange={(dragging) => {
                if (dragging) setSubmenuMoreOpen(false);
              }}
            />
          )}
        </div>
      )}

      {architectureModalOpen && titleArchitectureSnapshot && (
        <ArchitectureObservatoryModal
          open={architectureModalOpen}
          snapshot={titleArchitectureSnapshot}
          appearanceMode={appearanceMode}
          onToggleSubsystem={
            onUpdateConfig
              ? (id: SimulationSubsystemId) => {
                  const resolved = resolveSimSubsystems(config?.simSubsystems);
                  onUpdateConfig({
                    simSubsystems: { ...resolved, [id]: !resolved[id] },
                  });
                }
              : undefined
          }
          onClose={() => setArchitectureModalOpen(false)}
        />
      )}
    </div>
  );
};
