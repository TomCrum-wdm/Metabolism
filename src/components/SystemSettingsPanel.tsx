import React, { useRef, useState } from 'react';
import {
  Globe,
  Keyboard,
  Gamepad2,
  MousePointer,
  Smartphone,
  PenTool,
  Tv,
  SlidersHorizontal,
  RotateCcw,
  X,
  Check,
  Volume2,
  Shield,
  Sparkles,
  Layers,
  UserCheck,
  Flame,
  Orbit,
  Menu,
} from 'lucide-react';
import { TOOL_ICON_MAP, ToolIcon } from './ToolIcon';
import {
  ADAPTIVE_PREVIEW_SAMPLES,
  AdaptiveSciFiIcon,
} from './AdaptiveSciFiIcon';
import {
  ADAPTIVE_ICON_DENSITIES,
  ADAPTIVE_ICON_SHAPE_PREFS,
  AdaptiveIconDensity,
  AdaptiveIconShapePref,
  UI_BUTTON_DISPLAY_MODES,
  UI_ICON_STYLES,
  UiButtonDisplayMode,
  UiIconStyle,
} from '../engine/persistence';
import {
  buildExplicitButtonMarkerProps,
  typesToMarkerColors,
} from '../engine/buttonColorMarkers';
import { PagedScrollBridge, PagedScrollContainer, useUiScrollMode } from './PagedScrollbar';
import {
  PIXEL_STEP_PRESETS,
  SCRUBBER_DOCK_OPTIONS,
  SCRUBBER_JUMP_TRACKING_OPTIONS,
  SCRUBBER_STRATEGY_OPTIONS,
  SCRUBBER_VARIANT_OPTIONS,
  useScrubberRailPrefs,
} from './DockablePrecisionScrubber';
import {
  MAX_SCRUBBER_STEP_PX,
  MIN_SCRUBBER_STEP_PX,
  resolveJumpTrackingRule,
} from '../engine/customScrollbar';
import { RenderStyleControls } from './RenderStyleControls';
import { CompoundEyeControls } from './CompoundEyeControls';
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
  DEFAULT_RADIAL_LAYER_SLOT_COUNTS,
  MAX_RADIAL_LAYERS,
  MAX_RADIAL_SLOTS_PER_LAYER,
  MIN_RADIAL_LAYERS,
  MIN_RADIAL_SLOTS_PER_LAYER,
  normalizeRadialLayerCount,
  normalizeRadialLayerSlotCounts,
  RADIAL_LAYOUT_PRESETS,
} from '../engine/radialMenu';
import { formatShortBuildStamp } from '../engine/appVersion';
import { useAppUpdate } from '../pwa/useAppUpdate';
import { PWAInstallButton } from './PWAInstallButton';
import {
  DEFAULT_GLOBAL_SLIDER_PREFS,
  getGlobalSliderPrefs,
  subscribeGlobalSliderPrefs,
} from '../engine/smartSlider';
import { SmartRangeSlider } from './SmartRangeSlider';
import { COORD_SYSTEM_SPECS, CoordSystemId } from '../engine/coordinates';
import {
  computeCharacterScaleMetrics,
  DEFAULT_PLAYER_SCALE,
  formatPlayerScaleLabel,
  MAX_PLAYER_SCALE,
  MIN_PLAYER_SCALE,
} from '../engine/cameraMath';
import {
  buildRenderQualityConfig,
  DEFAULT_RENDER_QUALITY,
  RayTracingMode,
  RenderQualityConfig,
  RenderQualityPreset,
  ShadowQualityLevel,
} from '../engine/renderQuality';
import { DEFAULT_PLANET_RADIUS } from '../engine/gravity';
import { TerrainOverlayMode, TerrainRenderMode } from '../engine/voxelPlanet';
import {
  PlayerLocomotionMode,
  UiLayoutMode,
} from '../engine/locomotion';
import { SandboxConfig, SandboxTelemetry } from '../engine/webgpuScene';
import { NumericCadInput } from './NumericCadInput';
import {
  POINTER_PRESETS,
  PointerPrefs,
  PointerPresetDef,
  UI_CURSOR_ACCENT_SWATCHES,
  UI_CURSOR_STYLES,
} from '../engine/pointerSystem';
import { UiCursorGlyph } from './UiCursorGlyph';
import {
  assignKeyBinding,
  DEFAULT_KEY_BINDINGS,
  GamepadRuntimeDiagnostics,
  resolveGamepadConfig,
  resolveKeyBindings,
  resolveMouseConfig,
  resolveRemoteConfig,
  resolveTouchConfig,
} from '../engine/inputDevices';
import {
  GamepadHardwareTester,
  KeyboardHardwareTester,
  MouseHardwareTester,
  RemoteHardwareTester,
  StylusHardwareTester,
  TouchHardwareTester,
} from './InputHardwareTester';

export type SettingsCategory =
  | 'general'
  | 'keyboard'
  | 'gamepad'
  | 'mouse'
  | 'touch'
  | 'stylus'
  | 'remote'
  | 'engine';

export interface SettingsHeaderBridgeState {
  activeCategoryLabel: string;
  activeCategoryIcon: React.ReactNode;
  mobileNavOpen: boolean;
  toggleMobileNav: () => void;
  resetDefaults: () => void;
  scrollBridge: PagedScrollBridge | null;
}

interface SystemSettingsPanelProps {
  config: SandboxConfig;
  telemetry: SandboxTelemetry;
  autoSaveEnabled: boolean;
  touchEnabled: boolean;
  leftDockOpen: boolean;
  bottomDockOpen: boolean;
  workspaceDensity: 'compact' | 'standard';
  uiLayoutMode: UiLayoutMode;
  iconOnlyMode?: boolean;
  buttonDisplayMode?: UiButtonDisplayMode;
  onChangeButtonDisplayMode?: (mode: UiButtonDisplayMode) => void;
  iconStyle?: UiIconStyle;
  onChangeIconStyle?: (style: UiIconStyle) => void;
  adaptiveIconShape?: AdaptiveIconShapePref;
  onChangeAdaptiveIconShape?: (pref: AdaptiveIconShapePref) => void;
  adaptiveIconDensity?: AdaptiveIconDensity;
  onChangeAdaptiveIconDensity?: (density: AdaptiveIconDensity) => void;
  newTabUrl?: string;
  browserCaps?: BrowserCapabilities;
  fullscreenMode?: FullscreenRuntimeMode;
  zenViewport?: boolean;
  /** When true, < md hides inner mobile toolbar & bottom floating scrubber so parent top bar fuses them into one row */
  fusedMobileHeader?: boolean;
  onHeaderBridgeChange?: (state: SettingsHeaderBridgeState | null) => void;
  onUpdateConfig: (partial: Partial<SandboxConfig>) => void;
  onChangeLocomotionMode: (mode: PlayerLocomotionMode) => void;
  onChangeUiLayoutMode: (mode: UiLayoutMode) => void;
  onToggleIconOnlyMode?: () => void;
  onOpenCompanion?: () => void;
  onToggleFullscreen?: () => void;
  onToggleZenViewport?: () => void;
  onOpenShareModal?: () => void;
  onToggleAutoSave: (enabled: boolean) => void;
  onToggleTouch: () => void;
  onToggleLeftDock: () => void;
  onToggleBottomDock: () => void;
  onChangeDensity: (density: 'compact' | 'standard') => void;
  onResetAllDefaults: () => void;
  onLevelHorizon?: () => void;
  onTogglePointerLock?: () => void;
  pointerPrefs?: PointerPrefs;
  onUpdatePointerPrefs?: (partial: Partial<PointerPrefs>) => void;
  onSelectPointerPreset?: (preset: PointerPresetDef) => void;
  getGamepadDiagnostics?: () => GamepadRuntimeDiagnostics | null;
  onResetGamepadDiagnostics?: () => void;
  onClose: () => void;
}

const I18N_DICT: Record<string, Record<string, string>> = {
  zh_CN: {
    title: '全局系统设置与设备适配',
    subtitle: '多语言本地化 · 全外设按键绑定 · 引擎标定',
    general: '通用与多语言',
    keyboard: '键盘按键绑定',
    gamepad: '游戏手柄适配',
    mouse: '鼠标与触控板',
    touch: '触屏虚拟按键',
    stylus: '触控笔与手写',
    remote: '遥控器与电视盒',
    engine: '引擎与渲染画质',
    language: '系统显示语言',
    resetDefaults: '恢复默认',
    saveSuccess: '已自动同步至本地配置',
    pressKeyToRebind: '请按任意键绑定...',
  },
  en_US: {
    title: 'Global Settings & Device Adaptation',
    subtitle: 'Multi-language Localization · Key Bindings · Engine Calibration',
    general: 'General & Localization',
    keyboard: 'Keyboard Bindings',
    gamepad: 'Gamepad Controller',
    mouse: 'Mouse & Trackpad',
    touch: 'On-Screen Touch',
    stylus: 'Stylus & Pen',
    remote: 'Remote Control',
    engine: 'Engine & Quality',
    language: 'Display Language',
    resetDefaults: 'Reset Defaults',
    saveSuccess: 'Auto-saved to local config',
    pressKeyToRebind: 'Press any key to rebind...',
  },
  zh_TW: {
    title: '全域系統設定與設備適配',
    subtitle: '多語言在地化 · 全外設按鍵繫結 · 引擎標定',
    general: '通用與多語言',
    keyboard: '鍵盤按鍵繫結',
    gamepad: '遊戲手把適配',
    mouse: '滑鼠與觸控板',
    touch: '觸控螢幕虛擬按鍵',
    stylus: '觸控筆與手寫',
    remote: '遙控器與電視盒',
    engine: '引擎與渲染畫質',
    language: '系統顯示語言',
    resetDefaults: '恢復預設',
    saveSuccess: '已自動同步至本機設定',
    pressKeyToRebind: '請按任意鍵繫結...',
  },
  ja_JP: {
    title: 'システム設定とデバイス対応',
    subtitle: '多言語ローカライズ · キー割り当て · エンジン調整',
    general: '一般・言語',
    keyboard: 'キーボード割り当て',
    gamepad: 'ゲームパッド',
    mouse: 'マウス・トラックパッド',
    touch: 'タッチ操作ボタン',
    stylus: 'スタイラスペン',
    remote: 'リモコン対応',
    engine: 'エンジン・画質',
    language: '表示言語',
    resetDefaults: '初期化',
    saveSuccess: 'ローカル設定に保存されました',
    pressKeyToRebind: 'キーを押して割り当て...',
  },
  es_ES: {
    title: 'Configuración Global y Adaptación',
    subtitle: 'Localización · Atajos de Teclado · Calibración del Motor',
    general: 'General y Localización',
    keyboard: 'Atajos de Teclado',
    gamepad: 'Mando / Gamepad',
    mouse: 'Ratón y Trackpad',
    touch: 'Controles Táctiles',
    stylus: 'Lápiz / Stylus',
    remote: 'Control Remoto',
    engine: 'Motor y Calidad',
    language: 'Idioma de Pantalla',
    resetDefaults: 'Restaurar',
    saveSuccess: 'Guardado en config local',
    pressKeyToRebind: 'Pulsa una tecla para reasignar...',
  },
};

const CATEGORIES: ReadonlyArray<{ id: SettingsCategory; labelKey: string; icon: React.ReactNode }> = [
  { id: 'general', labelKey: 'general', icon: <Globe className="w-4 h-4 text-sky-400" /> },
  { id: 'keyboard', labelKey: 'keyboard', icon: <Keyboard className="w-4 h-4 text-cyan-400" /> },
  { id: 'gamepad', labelKey: 'gamepad', icon: <Gamepad2 className="w-4 h-4 text-amber-400" /> },
  { id: 'mouse', labelKey: 'mouse', icon: <MousePointer className="w-4 h-4 text-emerald-400" /> },
  { id: 'touch', labelKey: 'touch', icon: <Smartphone className="w-4 h-4 text-purple-400" /> },
  { id: 'stylus', labelKey: 'stylus', icon: <PenTool className="w-4 h-4 text-pink-400" /> },
  { id: 'remote', labelKey: 'remote', icon: <Tv className="w-4 h-4 text-indigo-400" /> },
  { id: 'engine', labelKey: 'engine', icon: <SlidersHorizontal className="w-4 h-4 text-rose-400" /> },
];

export const SystemSettingsPanel: React.FC<SystemSettingsPanelProps> = ({
  config,
  telemetry,
  autoSaveEnabled,
  touchEnabled,
  leftDockOpen,
  bottomDockOpen,
  workspaceDensity,
  uiLayoutMode,
  iconOnlyMode = false,
  buttonDisplayMode = 'both',
  onChangeButtonDisplayMode,
  iconStyle = 'outline',
  onChangeIconStyle,
  adaptiveIconShape = 'auto',
  onChangeAdaptiveIconShape,
  adaptiveIconDensity = 'standard',
  onChangeAdaptiveIconDensity,
  newTabUrl,
  browserCaps,
  fullscreenMode = 'off',
  zenViewport = false,
  fusedMobileHeader = false,
  onHeaderBridgeChange,
  onUpdateConfig,
  onChangeLocomotionMode,
  onChangeUiLayoutMode,
  onToggleIconOnlyMode,
  onOpenCompanion,
  onToggleFullscreen,
  onToggleZenViewport,
  onOpenShareModal,
  onToggleAutoSave,
  onToggleTouch,
  onToggleLeftDock,
  onToggleBottomDock,
  onChangeDensity,
  onResetAllDefaults,
  onLevelHorizon,
  onTogglePointerLock,
  pointerPrefs,
  onUpdatePointerPrefs,
  onSelectPointerPreset,
  getGamepadDiagnostics,
  onResetGamepadDiagnostics,
  onClose,
}) => {
  const [activeCategory, setActiveCategory] = useState<SettingsCategory>('general');
  const [adaptiveSampleIdx, setAdaptiveSampleIdx] = useState<number>(0);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [scrollBridge, setScrollBridge] = useState<PagedScrollBridge | null>(null);
  const uiScrollModeState = useUiScrollMode();
  const scrubberRailState = useScrubberRailPrefs();
  const jumpTrackingRule = resolveJumpTrackingRule(scrubberRailState.prefs.jumpTrackingMode);
  const [settingsJumpSlide, setSettingsJumpSlide] = useState<{
    direction: 'forward' | 'backward';
    seq: number;
  } | null>(null);
  const lastSettingsJumpTsRef = useRef<number>(0);
  const settingsJumpTimerRef = useRef<number | null>(null);
  const [bindingKeyId, setBindingKeyId] = useState<string | null>(null);
  const [sliderPrefs, setSliderPrefs] = useState(getGlobalSliderPrefs);
  const settingsScrollRef = useRef<HTMLDivElement | null>(null);
  const resetDefaultsRef = useRef(onResetAllDefaults);
  resetDefaultsRef.current = onResetAllDefaults;

  React.useEffect(() => {
    const cue = scrollBridge?.jumpCue;
    if (!cue || cue.direction === 'none' || !jumpTrackingRule.animateLeftAnchorOnly) return;
    if (cue.timestamp === lastSettingsJumpTsRef.current) return;
    lastSettingsJumpTsRef.current = cue.timestamp;
    setSettingsJumpSlide((prev) => ({
      direction: cue.direction === 'backward' ? 'backward' : 'forward',
      seq: (prev?.seq ?? 0) + 1,
    }));
    if (settingsJumpTimerRef.current !== null) {
      window.clearTimeout(settingsJumpTimerRef.current);
    }
    settingsJumpTimerRef.current = window.setTimeout(() => {
      setSettingsJumpSlide(null);
      settingsJumpTimerRef.current = null;
    }, 600);
  }, [jumpTrackingRule.animateLeftAnchorOnly, scrollBridge?.jumpCue]);

  React.useEffect(() => {
    return () => {
      if (settingsJumpTimerRef.current !== null) {
        window.clearTimeout(settingsJumpTimerRef.current);
      }
    };
  }, []);

  const toggleMobileNav = React.useCallback(() => {
    setMobileNavOpen((v) => !v);
  }, []);

  const triggerResetDefaults = React.useCallback(() => {
    resetDefaultsRef.current();
  }, []);

  React.useEffect(() => subscribeGlobalSliderPrefs(() => setSliderPrefs(getGlobalSliderPrefs())), []);

  React.useEffect(() => {
    if (!mobileNavOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setMobileNavOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [mobileNavOpen]);

  const handleSelectCategory = (catId: SettingsCategory) => {
    setActiveCategory(catId);
    setMobileNavOpen(false);
    if (settingsScrollRef.current) {
      settingsScrollRef.current.scrollTop = 0;
    }
  };

  const activeCategoryMeta = CATEGORIES.find((c) => c.id === activeCategory) ?? CATEGORIES[0];

  const lang = config.language ?? 'zh_CN';
  const dict = I18N_DICT[lang] ?? I18N_DICT['zh_CN'];
  const t = (key: string) => dict[key] ?? I18N_DICT['zh_CN'][key] ?? key;

  const activeCategoryLabel = t(activeCategoryMeta.labelKey);

  React.useEffect(() => {
    if (!onHeaderBridgeChange) return;
    onHeaderBridgeChange({
      activeCategoryLabel,
      activeCategoryIcon: activeCategoryMeta.icon,
      mobileNavOpen,
      toggleMobileNav,
      resetDefaults: triggerResetDefaults,
      scrollBridge,
    });
  }, [
    activeCategoryLabel,
    activeCategoryMeta.icon,
    mobileNavOpen,
    onHeaderBridgeChange,
    scrollBridge,
    toggleMobileNav,
    triggerResetDefaults,
  ]);

  React.useEffect(() => {
    if (!onHeaderBridgeChange) return;
    return () => {
      onHeaderBridgeChange(null);
    };
  }, [onHeaderBridgeChange]);

  const keyBindings = resolveKeyBindings(config.keyBindings);
  const gamepadCfg = resolveGamepadConfig(config.gamepadConfig);
  const mouseCfg = resolveMouseConfig({
    ...(config.mouseConfig ?? {}),
    sensitivity: config.mouseConfig?.sensitivity ?? config.mouseSensitivity ?? 1.0,
  });
  const touchCfg = resolveTouchConfig(config.touchOverlayConfig);
  const stylusCfg = config.stylusConfig ?? { pressureSensitivity: 1.0, palmRejection: true };
  const remoteCfg = resolveRemoteConfig(config.remoteConfig);

  const rq: RenderQualityConfig = config.renderQuality ?? DEFAULT_RENDER_QUALITY;
  const planetScale = telemetry.planetRadius / DEFAULT_PLANET_RADIUS;
  const charMetrics = computeCharacterScaleMetrics(
    planetScale,
    config.playerScale,
    config.gravityScale,
    telemetry.nativeVoxelSize,
  );

  const padClass = workspaceDensity === 'compact' ? 'p-0.5 space-y-0.5' : 'p-1 space-y-1';

  return (
    <section
      data-testid="system-settings-panel"
      data-jump-tracking={scrubberRailState.prefs.jumpTrackingMode}
      data-jump-slide={
        settingsJumpSlide && jumpTrackingRule.animateLeftAnchorOnly
          ? `${settingsJumpSlide.direction}-${settingsJumpSlide.seq % 2}`
          : undefined
      }
      className="flex-1 min-h-0 flex flex-col bg-[#080c15] text-slate-200 overflow-hidden"
    >
      {/* Panel Header: hidden on <md when fused into parent top bar; full header always visible on md:+ */}
      <div
        className={`px-2 md:px-3 py-1.5 md:py-2 border-b border-slate-800 bg-[#0b101d] items-center justify-between gap-2 shrink-0 ${
          fusedMobileHeader ? 'hidden md:flex' : 'flex'
        } ${scrubberRailState.prefs.dockSide === 'right' ? 'md:flex-row-reverse' : ''}`}
      >
        {/* Mobile Compact Left (standalone only): [☰ 分类] + Active Category */}
        <div className="flex md:hidden items-center gap-1.5 min-w-0">
          <button
            type="button"
            tabIndex={-1}
            data-testid="settings-mobile-nav-toggle"
            aria-expanded={mobileNavOpen}
            aria-controls="settings-mobile-drawer"
            aria-label="展开或收起设置分类"
            title="分类"
            onClick={() => setMobileNavOpen((v) => !v)}
            className={`h-7 rounded-xs border text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              iconOnlyMode ? 'w-7 px-0' : 'px-2'
            } ${
              mobileNavOpen
                ? 'border-sky-400 bg-sky-950/75 text-sky-100'
                : 'border-slate-700 bg-[#080c15] hover:border-sky-400/80 text-slate-200'
            }`}
          >
            <Menu className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            {!iconOnlyMode && <span>分类</span>}
          </button>
          <div className="flex items-center gap-1.5 min-w-0 text-[11px] font-semibold text-white">
            <span className="shrink-0 flex items-center">{activeCategoryMeta.icon}</span>
            {!iconOnlyMode && <span className="truncate">{activeCategoryLabel}</span>}
          </div>
        </div>

        {/* Desktop Full Header Title & Subtitle (md:+) */}
        <div
          className={`hidden md:flex items-center gap-2 min-w-0 ${
            scrubberRailState.prefs.dockSide === 'right' ? 'flex-row-reverse text-right' : ''
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display text-xs font-semibold text-white truncate">
              {t('title')}
            </h2>
            <p className="text-[10px] font-mono-tabular text-slate-400 truncate">
              {t('subtitle')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onResetAllDefaults();
            }}
            aria-label={t('resetDefaults')}
            title="清空自定义偏好并恢复全局默认设置"
            className={`h-7 md:h-6 rounded-xs border border-slate-700 bg-[#080c15] hover:border-amber-400/80 text-[10px] text-slate-300 hover:text-amber-200 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              iconOnlyMode ? 'w-7 md:w-auto px-0 md:px-2' : 'px-2'
            }`}
          >
            <RotateCcw className="w-3 h-3 shrink-0" />
            <span className={iconOnlyMode ? 'hidden md:inline' : ''}>{t('resetDefaults')}</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={onClose}
            aria-label="关闭系统设置"
            className="w-7 h-7 md:w-6 md:h-6 rounded-xs border border-slate-800 bg-[#080c15] hover:border-slate-500 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Body: Collapsible Drawer on <md + Permanent Sidebar on md:+ (shifts side to follow dockSide) */}
      <div
        className={`relative flex-1 min-h-0 flex overflow-hidden ${
          scrubberRailState.prefs.dockSide === 'right' ? 'md:flex-row-reverse' : ''
        }`}
      >
        {/* Desktop Permanent Category Sidebar (md:+) */}
        <nav
          aria-label="设置分类"
          className={`hidden md:flex w-44 bg-[#070a13] border-slate-800 flex-col py-2 px-1.5 gap-1 shrink-0 overflow-y-auto no-scrollbar ${
            scrubberRailState.prefs.dockSide === 'right' ? 'border-l' : 'border-r'
          }`}
        >
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                tabIndex={-1}
                onClick={() => handleSelectCategory(cat.id)}
                className={`h-8 px-2.5 rounded-xs flex items-center gap-2 text-[11px] font-medium transition-colors cursor-pointer ${
                  scrubberRailState.prefs.dockSide === 'right' ? 'flex-row-reverse text-right' : ''
                } ${
                  active
                    ? 'bg-sky-950/70 border border-sky-500/50 text-sky-100 font-semibold'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white border border-transparent'
                }`}
              >
                {cat.icon}
                <span className="truncate">{t(cat.labelKey)}</span>
              </button>
            );
          })}
        </nav>

        {/* Mobile Collapsible Drawer Backdrop (< md) */}
        <div
          aria-hidden="true"
          onClick={() => setMobileNavOpen(false)}
          className={`md:hidden absolute inset-0 z-30 bg-black/55 backdrop-blur-[1px] transition-opacity duration-200 ${
            mobileNavOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        />

        {/* Mobile Collapsible Category Drawer (< md, follows left/right dockSide) */}
        <aside
          id="settings-mobile-drawer"
          data-testid="settings-mobile-drawer"
          aria-label="设置分类抽屉"
          aria-hidden={!mobileNavOpen}
          className={`md:hidden absolute inset-y-0 z-40 w-56 max-w-[80vw] bg-[#070a13]/98 border-sky-500/35 shadow-2xl flex flex-col transition-transform duration-200 ease-out ${
            scrubberRailState.prefs.dockSide === 'right' ? 'right-0 border-l' : 'left-0 border-r'
          } ${
            mobileNavOpen
              ? 'translate-x-0'
              : scrubberRailState.prefs.dockSide === 'right'
                ? 'translate-x-full pointer-events-none'
                : '-translate-x-full pointer-events-none'
          }`}
        >
          <div className="px-2.5 py-2 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
            <span className="text-[11px] font-semibold text-sky-200 flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" />
              <span>设置分类</span>
            </span>
            <button
              type="button"
              tabIndex={mobileNavOpen ? 0 : -1}
              aria-label="收起分类菜单"
              onClick={() => setMobileNavOpen(false)}
              className="w-6 h-6 rounded-xs border border-slate-700 bg-[#0c111d] text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <nav className="flex-1 min-h-0 flex flex-col py-2 px-1.5 gap-1 overflow-y-auto no-scrollbar">
            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  tabIndex={mobileNavOpen ? 0 : -1}
                  data-testid={`settings-mobile-cat-${cat.id}`}
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`h-9 px-2.5 rounded-xs flex items-center gap-2 text-[11.5px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-sky-950/80 border border-sky-500/60 text-sky-100 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800/60 hover:text-white border border-transparent'
                  }`}
                >
                  <span className="shrink-0">{cat.icon}</span>
                  <span className="truncate">{t(cat.labelKey)}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Content Area (publishes bridge universally; obeys global scrollStrategy & stepPx) */}
        <PagedScrollContainer
          outwardSide={scrubberRailState.prefs.dockSide === 'right' ? 'right' : 'left'}
          pagerPlacement={fusedMobileHeader ? 'none' : 'footer'}
          mobileFloatingScrubber
          hideMobileFloatingScrubber={fusedMobileHeader}
          sectionSelector="[data-scrub-section]"
          scrollStrategy={scrubberRailState.prefs.scrollStrategy}
          stepPx={scrubberRailState.prefs.stepPx}
          onMetricsBridgeChange={setScrollBridge}
          scrollRefExternal={settingsScrollRef}
          testId="system-settings-scroller"
          bottomOverscroll
          className="flex-1 min-h-0"
          viewportClassName={`text-[11px] ${padClass} ${
            fusedMobileHeader ? 'pb-1 md:pb-0.5' : 'pb-9 md:pb-0.5'
          }`}
        >
          {/* CATEGORY 1: GENERAL & LOCALIZATION */}
          {activeCategory === 'general' && (
            <div className="space-y-1">
              <div
                data-scrub-section="01·多语言"
                className="rounded-xs border border-slate-800 bg-[#0c111d] p-1 space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-1 border-b border-slate-800/80 pb-0.5">
                  <div className="flex items-center gap-1.5 font-semibold text-white">
                    <span
                      data-jump-left-anchor="true"
                      className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-sky-400/60 bg-sky-950/80 text-sky-200 shadow-xs shrink-0"
                    >
                      01
                    </span>
                    <Globe className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span>多语言与本地化 (Localization)</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-0.5">
                  {[
                    { id: 'zh_CN', label: '简体中文 (Chinese)' },
                    { id: 'en_US', label: 'English (US)' },
                    { id: 'zh_TW', label: '繁體中文 (Traditional)' },
                    { id: 'ja_JP', label: '日本語 (Japanese)' },
                    { id: 'es_ES', label: 'Español (Spanish)' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      tabIndex={-1}
                      onClick={() => onUpdateConfig({ language: item.id as any })}
                      className={`h-7 px-2 rounded-xs border text-[11px] font-medium flex items-center justify-between cursor-pointer transition-colors ${
                        lang === item.id
                          ? 'border-sky-400 bg-sky-950/60 text-sky-100'
                          : 'border-slate-800 bg-[#070a13] text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span>{item.label}</span>
                      {lang === item.id && <Check className="w-3.5 h-3.5 text-sky-400" />}
                    </button>
                  ))}
                </div>
              </div>

              <div
                data-scrub-section="02·持久化"
                className="rounded-xs border border-slate-800 bg-[#0c111d] p-1 space-y-1"
              >
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-0.5">
                  <div className="flex items-center gap-1.5 font-semibold text-white">
                    <span
                      data-jump-left-anchor="true"
                      className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-emerald-400/60 bg-emerald-950/80 text-emerald-200 shadow-xs shrink-0"
                    >
                      02
                    </span>
                    <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>云端与本地持久化</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-1 py-0.5">
                  <span>自动实时云存档与状态同步</span>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => onToggleAutoSave(!autoSaveEnabled)}
                    className={`h-6 px-2 rounded-xs border text-[10px] font-mono-tabular whitespace-nowrap shrink-0 cursor-pointer ${
                      autoSaveEnabled
                        ? 'border-emerald-500 bg-emerald-950/60 text-emerald-100'
                        : 'border-slate-700 bg-[#070a13] text-slate-400'
                    }`}
                  >
                    {autoSaveEnabled ? '已启用 [自动保存]' : '已停用'}
                  </button>
                </div>
              </div>

              {/* UI Button Icon Style & Display Mode */}
              <div
                data-testid="settings-icon-style-section"
                data-scrub-section="03·图标风格"
                className="rounded-xs border border-slate-800 bg-[#0c111d] p-1 space-y-1"
              >
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-0.5">
                  <div className="flex items-center gap-1.5 font-semibold text-white">
                    <span
                      data-jump-left-anchor="true"
                      className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-purple-400/60 bg-purple-950/80 text-purple-200 shadow-xs shrink-0"
                    >
                      03
                    </span>
                    <Sparkles className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                    <span>按钮图标风格与文字显隐 (Button Icon Style)</span>
                  </div>
                </div>

                {onChangeIconStyle && (
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                      {UI_ICON_STYLES.map((st) => {
                        const active = iconStyle === st.id;
                        const isCadEng = st.id === 'cad_eng';
                        const isCadEngLight = st.id === 'cad_eng_light';
                        const isGeoSquare = st.id === 'geo_square';
                        const isStainedGlass = st.id === 'stained_glass';
                        const isFullArt = st.id === 'full_art_tile';
                        const isGouache = st.id === 'gouache_print';
                        const isConstruct = st.id === 'constructivist';
                        const isAdaptive = st.id === 'adaptive_hud';
                        const isSolid = st.id === 'square_solid';
                        const previewColors = typesToMarkerColors(
                          isCadEng || isCadEngLight
                            ? ['camera', 'probe', 'sim']
                            : isGeoSquare
                              ? ['destroy', 'create', 'camera']
                              : isStainedGlass
                                ? ['camera', 'sim', 'create']
                                : isFullArt
                                  ? ['sim', 'destroy', 'create']
                                  : isGouache
                                    ? ['sim', 'create', 'destroy']
                                    : isConstruct
                                      ? ['system', 'destroy']
                                      : isAdaptive
                                        ? ['camera', 'render', 'history']
                                        : isSolid
                                          ? ['render', 'destroy', 'create']
                                          : ['layout', 'camera'],
                        );
                        return (
                          <button
                            key={st.id}
                            type="button"
                            tabIndex={-1}
                            data-testid={`settings-icon-style-${st.id}`}
                            aria-pressed={active}
                            data-active={active || undefined}
                            {...buildExplicitButtonMarkerProps(previewColors)}
                            onClick={() => onChangeIconStyle(st.id)}
                            className={`p-1.5 rounded-xs border text-left flex flex-col gap-1 cursor-pointer transition-colors ${
                              active
                                ? isCadEng
                                  ? 'bg-[#14171D] border-[#38BDF8] text-[#E6EDF7]'
                                  : isCadEngLight
                                    ? 'bg-[#F3F6FA] border-[#0284C7] text-[#0F172A]'
                                    : isGeoSquare
                                    ? 'bg-[#0B1E36]/85 border-[#38BDF8] text-[#E0F2FE]'
                                    : isStainedGlass
                                      ? 'bg-[#0B4F6C]/80 border-[#FFF8E6] text-[#FFF8E6]'
                                      : isFullArt
                                        ? 'bg-[#3B2618]/75 border-[#F5E6C8] text-[#F5E6C8]'
                                        : isGouache
                                          ? 'bg-[#C9A66B]/20 border-[#EFE9DD] text-[#EFE9DD]'
                                          : isAdaptive
                                            ? 'bg-cyan-950/30 border-cyan-400/80 text-white'
                                            : 'bg-purple-950/35 text-white'
                                : 'border-slate-800 bg-[#070a13] text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[11px] font-semibold truncate">{st.label}</span>
                              {active && (
                                <Check
                                  className={`w-3.5 h-3.5 shrink-0 ${
                                    isCadEng
                                      ? 'text-[#38BDF8]'
                                      : isCadEngLight
                                        ? 'text-[#0284C7]'
                                        : isGeoSquare
                                        ? 'text-[#38BDF8]'
                                        : isStainedGlass
                                          ? 'text-[#FFF8E6]'
                                          : isFullArt
                                            ? 'text-[#F5E6C8]'
                                            : isGouache
                                              ? 'text-[#EFE9DD]'
                                              : isAdaptive
                                                ? 'text-cyan-300'
                                                : 'text-purple-300'
                                  }`}
                                />
                              )}
                            </div>

                            {isCadEng ? (
                              <div
                                data-icon-style-preview="cad_eng"
                                className="grid grid-cols-5 gap-0 border border-[#2C3442] bg-[#14171D] overflow-hidden"
                              >
                                <ToolIcon
                                  iconName="crosshair"
                                  iconStyleOverride="cad_eng"
                                  className="w-full aspect-square"
                                />
                                <ToolIcon
                                  iconName="trees"
                                  iconStyleOverride="cad_eng"
                                  className="w-full aspect-square"
                                />
                                <ToolIcon
                                  iconName="sun"
                                  iconStyleOverride="cad_eng"
                                  className="w-full aspect-square"
                                />
                                <ToolIcon
                                  iconName="compass"
                                  iconStyleOverride="cad_eng"
                                  className="w-full aspect-square"
                                />
                                <ToolIcon
                                  iconName="radar"
                                  iconStyleOverride="cad_eng"
                                  className="w-full aspect-square"
                                />
                              </div>
                            ) : isCadEngLight ? (
                              <div
                                data-icon-style-preview="cad_eng_light"
                                className="grid grid-cols-5 gap-0 border border-[#CBD5E1] bg-[#F3F6FA] overflow-hidden"
                              >
                                <ToolIcon
                                  iconName="crosshair"
                                  iconStyleOverride="cad_eng_light"
                                  className="w-full aspect-square"
                                />
                                <ToolIcon
                                  iconName="trees"
                                  iconStyleOverride="cad_eng_light"
                                  className="w-full aspect-square"
                                />
                                <ToolIcon
                                  iconName="sun"
                                  iconStyleOverride="cad_eng_light"
                                  className="w-full aspect-square"
                                />
                                <ToolIcon
                                  iconName="compass"
                                  iconStyleOverride="cad_eng_light"
                                  className="w-full aspect-square"
                                />
                                <ToolIcon
                                  iconName="radar"
                                  iconStyleOverride="cad_eng_light"
                                  className="w-full aspect-square"
                                />
                              </div>
                            ) : isGeoSquare ? (
                              <div
                                data-icon-style-preview="geo_square"
                                className="grid grid-cols-5 gap-0 border border-[#38BDF8]/40 bg-[#060B14] overflow-hidden"
                              >
                                <ToolIcon
                                  iconName="flame"
                                  iconStyleOverride="geo_square"
                                  className="w-full aspect-square"
                                />
                                <ToolIcon
                                  iconName="trees"
                                  iconStyleOverride="geo_square"
                                  className="w-full aspect-square"
                                />
                                <ToolIcon
                                  iconName="sun"
                                  iconStyleOverride="geo_square"
                                  className="w-full aspect-square"
                                />
                                <ToolIcon
                                  iconName="orbit"
                                  iconStyleOverride="geo_square"
                                  className="w-full aspect-square"
                                />
                                <ToolIcon
                                  iconName="radar"
                                  iconStyleOverride="geo_square"
                                  className="w-full aspect-square"
                                />
                              </div>
                            ) : isStainedGlass ? (
                              <div
                                data-icon-style-preview="stained_glass"
                                className="grid grid-cols-5 gap-0 border border-[#FFF8E6]/40 bg-[#0B192C] overflow-hidden"
                              >
                                <ToolIcon
                                  iconName="flame"
                                  iconStyleOverride="stained_glass"
                                  className="w-full aspect-square"
                                />
                                <ToolIcon
                                  iconName="trees"
                                  iconStyleOverride="stained_glass"
                                  className="w-full aspect-square"
                                />
                                <ToolIcon
                                  iconName="sun"
                                  iconStyleOverride="stained_glass"
                                  className="w-full aspect-square"
                                />
                                <ToolIcon
                                  iconName="orbit"
                                  iconStyleOverride="stained_glass"
                                  className="w-full aspect-square"
                                />
                                <ToolIcon
                                  iconName="radar"
                                  iconStyleOverride="stained_glass"
                                  className="w-full aspect-square"
                                />
                              </div>
                            ) : isFullArt ? (
                              <div
                                data-icon-style-preview="full_art_tile"
                                className="grid grid-cols-5 gap-0 border border-[#F5E6C8]/30 bg-[#14110E] overflow-hidden"
                              >
                                <ToolIcon
                                  iconName="flame"
                                  iconStyleOverride="full_art_tile"
                                  className="w-full aspect-square"
                                />
                                <ToolIcon
                                  iconName="trees"
                                  iconStyleOverride="full_art_tile"
                                  className="w-full aspect-square"
                                />
                                <ToolIcon
                                  iconName="droplets"
                                  iconStyleOverride="full_art_tile"
                                  className="w-full aspect-square"
                                />
                                <ToolIcon
                                  iconName="orbit"
                                  iconStyleOverride="full_art_tile"
                                  className="w-full aspect-square"
                                />
                                <ToolIcon
                                  iconName="compass"
                                  iconStyleOverride="full_art_tile"
                                  className="w-full aspect-square"
                                />
                              </div>
                            ) : isGouache ? (
                              <div
                                data-icon-style-preview="gouache_print"
                                className="flex items-center justify-between gap-1.5 py-1 px-1.5 rounded-[8px] border border-[#EFE9DD]/20 bg-[#1C1B1A] overflow-hidden"
                              >
                                <ToolIcon
                                  iconName="flame"
                                  iconStyleOverride="gouache_print"
                                  semanticGroup="destroy"
                                  className="w-7 h-7 shrink-0"
                                />
                                <ToolIcon
                                  iconName="trees"
                                  iconStyleOverride="gouache_print"
                                  semanticGroup="create"
                                  className="w-7 h-7 shrink-0"
                                />
                                <ToolIcon
                                  iconName="sun"
                                  iconStyleOverride="gouache_print"
                                  semanticGroup="sim"
                                  className="w-7 h-7 shrink-0"
                                />
                                <ToolIcon
                                  iconName="orbit"
                                  iconStyleOverride="gouache_print"
                                  semanticGroup="nav"
                                  className="w-7 h-7 shrink-0"
                                />
                                <ToolIcon
                                  iconName="compass"
                                  iconStyleOverride="gouache_print"
                                  semanticGroup="probe"
                                  className="w-7 h-7 shrink-0"
                                />
                              </div>
                            ) : isAdaptive ? (
                              <div
                                data-icon-style-preview="adaptive_hud"
                                className="flex items-center gap-1.5 py-1 px-1.5 border border-slate-800/80 bg-[#050810] overflow-hidden"
                              >
                                <AdaptiveSciFiIcon
                                  shape="square"
                                  icon={TOOL_ICON_MAP.flame}
                                  accentColor="#F43F5E"
                                  secondaryColor="#F59E0B"
                                  code="THR"
                                  progress={0.78}
                                  density="standard"
                                  size="xs"
                                />
                                <AdaptiveSciFiIcon
                                  shape="circle"
                                  icon={TOOL_ICON_MAP.zap}
                                  accentColor="#38BDF8"
                                  secondaryColor="#F59E0B"
                                  code="LAS"
                                  progress={0.86}
                                  density="standard"
                                  size="xs"
                                />
                                <AdaptiveSciFiIcon
                                  shape="wheel"
                                  icon={TOOL_ICON_MAP.orbit}
                                  accentColor="#A855F7"
                                  secondaryColor="#38BDF8"
                                  code="ORB"
                                  progress={0.64}
                                  density="standard"
                                  size="xs"
                                />
                                <AdaptiveSciFiIcon
                                  shape="rect"
                                  icon={TOOL_ICON_MAP.trees}
                                  accentColor="#10B981"
                                  secondaryColor="#38BDF8"
                                  code="BIO"
                                  metric="LV.3"
                                  progress={0.85}
                                  density="detailed"
                                  size="xs"
                                  className="flex-1 min-w-0"
                                />
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 py-1 px-1.5 border border-slate-800/80 bg-[#050810]">
                                <div
                                  data-icon-style-preview={st.id}
                                  data-btn-has-text="false"
                                  style={{
                                    color: '#F43F5E',
                                    borderWidth: '1.5px',
                                    borderStyle: 'solid',
                                    borderImageSource:
                                      'linear-gradient(135deg, #F43F5E 0%, #F43F5E 50%, #F59E0B 50%, #F59E0B 100%)',
                                    borderImageSlice: 1,
                                  }}
                                  className="w-7 h-7 bg-[#0c1220] flex items-center justify-center shrink-0"
                                >
                                  <span
                                    className={
                                      isSolid
                                        ? 'w-full h-full flex items-center justify-center'
                                        : 'w-3.5 h-3.5 flex items-center justify-center'
                                    }
                                  >
                                    <ToolIcon
                                      iconName="flame"
                                      iconStyleOverride={st.id}
                                      className={isSolid ? 'w-full h-full' : 'w-3.5 h-3.5'}
                                    />
                                  </span>
                                </div>

                                <div
                                  data-icon-style-preview={st.id}
                                  data-btn-has-text="false"
                                  style={
                                    {
                                      borderWidth: '1.5px',
                                      borderStyle: 'solid',
                                      borderImageSource:
                                        'linear-gradient(135deg, #38BDF8 0%, #38BDF8 50%, #A855F7 50%, #A855F7 100%)',
                                      borderImageSlice: 1,
                                      '--btn-primary-color': '#38BDF8',
                                    } as React.CSSProperties
                                  }
                                  className="w-7 h-7 bg-[#0c1220] flex items-center justify-center shrink-0"
                                >
                                  {isSolid ? (
                                    <Orbit className="w-full h-full text-sky-400" />
                                  ) : (
                                    <Orbit className="w-3.5 h-3.5 text-sky-400" />
                                  )}
                                </div>

                                <div
                                  data-icon-style-preview={st.id}
                                  data-btn-has-text="true"
                                  style={
                                    {
                                      borderWidth: '1.5px',
                                      borderStyle: 'solid',
                                      borderImageSource:
                                        'linear-gradient(135deg, #10B981 0%, #10B981 50%, #38BDF8 50%, #38BDF8 100%)',
                                      borderImageSlice: 1,
                                      '--btn-primary-color': '#10B981',
                                    } as React.CSSProperties
                                  }
                                  className="h-7 flex-1 bg-[#0c1220] flex items-center gap-1 pr-1.5 min-w-0"
                                >
                                  <span
                                    className={
                                      isSolid
                                        ? 'h-full aspect-square flex items-center justify-center text-emerald-400 shrink-0'
                                        : 'w-3.5 h-3.5 ml-1.5 flex items-center justify-center text-emerald-400 shrink-0'
                                    }
                                  >
                                    <ToolIcon
                                      iconName="trees"
                                      iconStyleOverride={st.id}
                                      className={isSolid ? 'w-full h-full' : 'w-3.5 h-3.5'}
                                    />
                                  </span>
                                  <span className="text-[10px] text-slate-200 truncate">示例按钮</span>
                                </div>
                              </div>
                            )}

                            <span className="text-[9.5px] text-slate-400 leading-snug">{st.desc}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Interactive Adaptive Sci-Fi 4-Shape Gallery & Customization */}
                    {iconStyle === 'adaptive_hud' && (() => {
                      const sample =
                        ADAPTIVE_PREVIEW_SAMPLES[adaptiveSampleIdx % ADAPTIVE_PREVIEW_SAMPLES.length];
                      const SampleIcon = TOOL_ICON_MAP[sample.iconName];
                      return (
                        <div
                          data-testid="adaptive-icon-studio"
                          className="border border-slate-800 bg-[#050810] p-2 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[10.5px] font-semibold text-cyan-200">
                              多形态自适应预览
                              <span className="font-normal text-slate-400 ml-1.5">
                                {sample.code} · {sample.label} · {sample.metric}
                              </span>
                            </span>
                            <div className="flex items-center gap-1">
                              {ADAPTIVE_PREVIEW_SAMPLES.map((s, idx) => (
                                <button
                                  key={s.id}
                                  type="button"
                                  data-btn-raw="true"
                                  onClick={() => setAdaptiveSampleIdx(idx)}
                                  className={`px-1.5 py-0.5 text-[9.5px] border transition-colors cursor-pointer whitespace-nowrap ${
                                    idx === adaptiveSampleIdx
                                      ? 'border-cyan-400/80 bg-cyan-950/60 text-cyan-100'
                                      : 'border-slate-800 bg-[#0a101d] text-slate-400 hover:text-slate-200'
                                  }`}
                                >
                                  {s.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Live 4-Shape Showcase Grid */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 pb-0.5">
                            <div className="flex flex-col items-center gap-1.5 py-2 px-1 border border-slate-800/70 bg-[#080d18]">
                              <AdaptiveSciFiIcon
                                shape="square"
                                icon={SampleIcon}
                                accentColor={sample.accentColor}
                                secondaryColor={sample.secondaryColor}
                                code={sample.code}
                                metric={sample.metric}
                                progress={sample.progress}
                                density={adaptiveIconDensity}
                                active
                                size="lg"
                              />
                              <span className="text-[9.5px] text-slate-400">切角正方形</span>
                            </div>

                            <div className="flex flex-col items-center gap-1.5 py-2 px-1 border border-slate-800/70 bg-[#080d18]">
                              <AdaptiveSciFiIcon
                                shape="circle"
                                icon={SampleIcon}
                                accentColor={sample.accentColor}
                                secondaryColor={sample.secondaryColor}
                                code={sample.code}
                                metric={sample.metric}
                                progress={sample.progress}
                                density={adaptiveIconDensity}
                                active
                                size="lg"
                              />
                              <span className="text-[9.5px] text-slate-400">光学刻度圆</span>
                            </div>

                            <div className="flex flex-col items-center gap-1.5 py-2 px-1 border border-slate-800/70 bg-[#080d18]">
                              <AdaptiveSciFiIcon
                                shape="wheel"
                                icon={SampleIcon}
                                accentColor={sample.accentColor}
                                secondaryColor={sample.secondaryColor}
                                code={sample.code}
                                metric={sample.metric}
                                progress={sample.progress}
                                density={adaptiveIconDensity}
                                active
                                size="lg"
                              />
                              <span className="text-[9.5px] text-slate-400">星仪轮盘形</span>
                            </div>

                            <div className="flex flex-col items-center justify-center gap-1.5 py-2 px-2 border border-slate-800/70 bg-[#080d18]">
                              <AdaptiveSciFiIcon
                                shape="rect"
                                icon={SampleIcon}
                                accentColor={sample.accentColor}
                                secondaryColor={sample.secondaryColor}
                                code={sample.code}
                                label={sample.label}
                                metric={sample.metric}
                                progress={sample.progress}
                                density={adaptiveIconDensity}
                                active
                                size="lg"
                                className="w-full"
                              />
                              <span className="text-[9.5px] text-slate-400">遥测长方形</span>
                            </div>
                          </div>

                          {/* Shape Preference & Info Density Selectors */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-slate-800/80">
                            {onChangeAdaptiveIconShape && (
                              <div className="space-y-1">
                                <div className="text-[10px] text-slate-400">默认形态倾向</div>
                                <div className="grid grid-cols-5 gap-0.5">
                                  {ADAPTIVE_ICON_SHAPE_PREFS.map((p) => {
                                    const isSel = adaptiveIconShape === p.id;
                                    return (
                                      <button
                                        key={p.id}
                                        type="button"
                                        data-btn-raw="true"
                                        data-testid={`settings-icon-shape-${p.id}`}
                                        aria-pressed={isSel}
                                        title={p.desc}
                                        onClick={() => onChangeAdaptiveIconShape(p.id)}
                                        className={`h-6 text-[10px] border transition-colors cursor-pointer whitespace-nowrap ${
                                          isSel
                                            ? 'border-cyan-400/80 bg-cyan-950/65 text-cyan-100 font-semibold'
                                            : 'border-slate-800 bg-[#0a101d] text-slate-400 hover:text-slate-100'
                                        }`}
                                      >
                                        {p.shortLabel}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {onChangeAdaptiveIconDensity && (
                              <div className="space-y-1">
                                <div className="text-[10px] text-slate-400">信息密度</div>
                                <div className="grid grid-cols-3 gap-0.5">
                                  {ADAPTIVE_ICON_DENSITIES.map((d) => {
                                    const isSel = adaptiveIconDensity === d.id;
                                    return (
                                      <button
                                        key={d.id}
                                        type="button"
                                        data-btn-raw="true"
                                        data-testid={`settings-icon-density-${d.id}`}
                                        aria-pressed={isSel}
                                        title={d.desc}
                                        onClick={() => onChangeAdaptiveIconDensity(d.id)}
                                        className={`h-6 text-[10px] border transition-colors cursor-pointer whitespace-nowrap ${
                                          isSel
                                            ? 'border-amber-400/80 bg-amber-950/50 text-amber-100 font-semibold'
                                            : 'border-slate-800 bg-[#0a101d] text-slate-400 hover:text-slate-100'
                                        }`}
                                      >
                                        {d.label}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {onChangeButtonDisplayMode && (
                  <div className="space-y-1">
                    <div className="text-[10px] text-slate-400">按钮图标与文字显示模式</div>
                    <div className="grid grid-cols-3 gap-0">
                      {UI_BUTTON_DISPLAY_MODES.map((m) => {
                        const active = buttonDisplayMode === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            tabIndex={-1}
                            data-testid={`settings-button-display-${m.id}`}
                            aria-pressed={active}
                            data-active={active || undefined}
                            {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout']))}
                            onClick={() => onChangeButtonDisplayMode(m.id)}
                            className={`h-7 px-2 text-[10.5px] flex items-center justify-center cursor-pointer ${
                              active
                                ? 'bg-cyan-950/75 text-cyan-100 font-semibold'
                                : 'bg-[#070a13] text-slate-300 hover:text-white'
                            }`}
                          >
                            {m.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CATEGORY 2: KEYBOARD BINDINGS */}
          {activeCategory === 'keyboard' && (
            <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-1 space-y-1">
              <KeyboardHardwareTester
                keyBindings={keyBindings}
                bindingKeyId={bindingKeyId}
                onSelectBindTarget={(id) => setBindingKeyId(id)}
                onAssignBinding={(actionId, code) => {
                  const res = assignKeyBinding(keyBindings, actionId, code);
                  onUpdateConfig({ keyBindings: res.bindings });
                  return { swappedActionId: res.swappedActionId };
                }}
                onApplyPreset={(bindings) =>
                  onUpdateConfig({ keyBindings: resolveKeyBindings(bindings) })
                }
                onResetBindings={() =>
                  onUpdateConfig({ keyBindings: { ...DEFAULT_KEY_BINDINGS } })
                }
              />
            </div>
          )}

          {/* CATEGORY 3: GAMEPAD / CONTROLLER */}
          {activeCategory === 'gamepad' && (
            <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-1 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-1 border-b border-slate-800/80 pb-0.5">
                <span className="flex items-center gap-1 font-semibold text-white min-w-0">
                  <Gamepad2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>游戏手柄与摇杆适配 (Gamepad / Controller)</span>
                </span>
                <span className="text-[10px] text-amber-300 font-mono-tabular whitespace-nowrap shrink-0">XInput / DualSense 兼容</span>
              </div>
              <GamepadHardwareTester
                gamepadCfg={gamepadCfg}
                onUpdateGamepad={(next) => onUpdateConfig({ gamepadConfig: next })}
                getGamepadDiagnostics={getGamepadDiagnostics}
                onResetGamepadDiagnostics={onResetGamepadDiagnostics}
              />
              <div data-scrub-section="05·摇杆参数" className="space-y-1">
                <div className="flex items-center gap-1.5 pb-0.5 border-b border-slate-800/80">
                  <span
                    data-jump-left-anchor="true"
                    className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-amber-400/60 bg-amber-950/80 text-amber-200 shadow-xs shrink-0"
                  >
                    05
                  </span>
                  <span className="text-[10px] font-semibold text-slate-200">摇杆灵敏度与死区微调</span>
                </div>
                <div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 mb-0.5">
                    <span>摇杆死区阈值 (Deadzone)</span>
                    <span className="font-mono-tabular text-amber-300">{(gamepadCfg.deadzone * 100).toFixed(0)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.05"
                    max="0.40"
                    step="0.01"
                    value={gamepadCfg.deadzone}
                    onChange={(e) =>
                      onUpdateConfig({
                        gamepadConfig: { ...gamepadCfg, deadzone: parseFloat(e.target.value) },
                      })
                    }
                    className="w-full accent-amber-400"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 mb-0.5">
                    <span>摇杆灵敏度 (Sensitivity)</span>
                    <span className="font-mono-tabular text-amber-300">{gamepadCfg.sensitivity.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="3.0"
                    step="0.1"
                    value={gamepadCfg.sensitivity}
                    onChange={(e) =>
                      onUpdateConfig({
                        gamepadConfig: { ...gamepadCfg, sensitivity: parseFloat(e.target.value) },
                      })
                    }
                    className="w-full accent-amber-400"
                  />
                </div>
              </div>
              <div data-scrub-section="06·手柄开关" className="space-y-1">
                <div className="flex items-center gap-1.5 pb-0.5 border-b border-slate-800/80">
                  <span
                    data-jump-left-anchor="true"
                    className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-amber-400/60 bg-amber-950/80 text-amber-200 shadow-xs shrink-0"
                  >
                    06
                  </span>
                  <span className="text-[10px] font-semibold text-slate-200">手柄硬件开关与震动</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                  <div className="flex items-center justify-between py-0.5 px-1.5 rounded-xs border border-slate-800 bg-[#070a13]">
                    <span>手柄震动反馈</span>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        onUpdateConfig({
                          gamepadConfig: { ...gamepadCfg, vibration: !gamepadCfg.vibration },
                        })
                      }
                      className={`h-6 px-2 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                        gamepadCfg.vibration
                          ? 'border-amber-500 bg-amber-950/60 text-amber-100'
                          : 'border-slate-700 bg-[#070a13] text-slate-400'
                      }`}
                    >
                      {gamepadCfg.vibration ? '已启用' : '已关闭'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between py-0.5 px-1.5 rounded-xs border border-slate-800 bg-[#070a13]">
                    <span>右摇杆 Y 轴反转</span>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        onUpdateConfig({
                          gamepadConfig: { ...gamepadCfg, invertY: !gamepadCfg.invertY },
                        })
                      }
                      className={`h-6 px-2 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                        gamepadCfg.invertY
                          ? 'border-amber-500 bg-amber-950/60 text-amber-100'
                          : 'border-slate-700 bg-[#070a13] text-slate-400'
                      }`}
                    >
                      {gamepadCfg.invertY ? '已反转' : '标准'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between py-0.5 px-1.5 rounded-xs border border-slate-800 bg-[#070a13]">
                    <span>右摇杆 X 轴反转</span>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        onUpdateConfig({
                          gamepadConfig: {
                            ...gamepadCfg,
                            invertRightX: !gamepadCfg.invertRightX,
                          },
                        })
                      }
                      className={`h-6 px-2 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                        gamepadCfg.invertRightX
                          ? 'border-amber-500 bg-amber-950/60 text-amber-100'
                          : 'border-slate-700 bg-[#070a13] text-slate-400'
                      }`}
                    >
                      {gamepadCfg.invertRightX ? '已反转' : '标准'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between py-0.5 px-1.5 rounded-xs border border-slate-800 bg-[#070a13]">
                    <span>左摇杆前后反转</span>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        onUpdateConfig({
                          gamepadConfig: {
                            ...gamepadCfg,
                            invertMoveY: !gamepadCfg.invertMoveY,
                          },
                        })
                      }
                      className={`h-6 px-2 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                        gamepadCfg.invertMoveY
                          ? 'border-amber-500 bg-amber-950/60 text-amber-100'
                          : 'border-slate-700 bg-[#070a13] text-slate-400'
                      }`}
                    >
                      {gamepadCfg.invertMoveY ? '已反转' : '标准'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CATEGORY 4: MOUSE & TRACKPAD */}
          {activeCategory === 'mouse' && (
            <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-1 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-1 border-b border-slate-800/80 pb-0.5">
                <span className="flex items-center gap-1 font-semibold text-white">
                  <MousePointer className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>鼠标与触控板适配 (Mouse & Trackpad)</span>
                </span>
              </div>
              <div data-scrub-section="01·鼠标测试" className="space-y-1">
                <div className="flex items-center gap-1.5 pb-0.5 border-b border-slate-800/80">
                  <span
                    data-jump-left-anchor="true"
                    className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-emerald-400/60 bg-emerald-950/80 text-emerald-200 shadow-xs shrink-0"
                  >
                    01
                  </span>
                  <span className="text-[10px] font-semibold text-slate-200">鼠标硬件响应与滚轮测试</span>
                </div>
                <MouseHardwareTester mouseCfg={mouseCfg} />
              </div>
              <div data-scrub-section="02·鼠标参数" className="space-y-1">
                <div className="flex items-center gap-1.5 pb-0.5 border-b border-slate-800/80">
                  <span
                    data-jump-left-anchor="true"
                    className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-emerald-400/60 bg-emerald-950/80 text-emerald-200 shadow-xs shrink-0"
                  >
                    02
                  </span>
                  <span className="text-[10px] font-semibold text-slate-200">鼠标观察灵敏度与反转参数</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                  <div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-0.5">
                      <span>鼠标观察灵敏度 (Mouse Sensitivity)</span>
                      <span className="font-mono-tabular text-emerald-300">{mouseCfg.sensitivity.toFixed(2)}×</span>
                    </div>
                    <input
                      type="range"
                      min="0.2"
                      max="3.0"
                      step="0.05"
                      value={mouseCfg.sensitivity}
                      onChange={(e) =>
                        onUpdateConfig({
                          mouseConfig: { ...mouseCfg, sensitivity: parseFloat(e.target.value) },
                        })
                      }
                      className="w-full accent-emerald-400"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-0.5">
                      <span>滚轮缩放倍率 (Wheel Zoom Speed)</span>
                      <span className="font-mono-tabular text-emerald-300">{mouseCfg.wheelZoomSpeed.toFixed(2)}×</span>
                    </div>
                    <input
                      type="range"
                      min="0.3"
                      max="3.0"
                      step="0.05"
                      value={mouseCfg.wheelZoomSpeed}
                      onChange={(e) =>
                        onUpdateConfig({
                          mouseConfig: { ...mouseCfg, wheelZoomSpeed: parseFloat(e.target.value) },
                        })
                      }
                      className="w-full accent-emerald-400"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <div className="flex items-center justify-between py-0.5 px-1.5 rounded-xs border border-slate-800 bg-[#070a13]">
                    <span className="text-[10.5px]">垂直视角反转</span>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        onUpdateConfig({
                          mouseConfig: { ...mouseCfg, invertY: !mouseCfg.invertY },
                        })
                      }
                      className={`h-6 px-2 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                        mouseCfg.invertY
                          ? 'border-emerald-500 bg-emerald-950/60 text-emerald-100'
                          : 'border-slate-700 bg-[#070a13] text-slate-400'
                      }`}
                    >
                      {mouseCfg.invertY ? '已反转' : '标准'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between py-0.5 px-1.5 rounded-xs border border-slate-800 bg-[#070a13]">
                    <span className="text-[10.5px]">平滑惯性滚动</span>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        onUpdateConfig({
                          mouseConfig: { ...mouseCfg, smoothScroll: !mouseCfg.smoothScroll },
                        })
                      }
                      className={`h-6 px-2 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                        mouseCfg.smoothScroll
                          ? 'border-emerald-500 bg-emerald-950/60 text-emerald-100'
                          : 'border-slate-700 bg-[#070a13] text-slate-400'
                      }`}
                    >
                      {mouseCfg.smoothScroll ? '平滑' : '步进'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between py-0.5 px-1.5 rounded-xs border border-slate-800 bg-[#070a13]">
                    <span className="text-[10.5px]">滚轮缩放反向</span>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        onUpdateConfig({
                          mouseConfig: { ...mouseCfg, invertScroll: !mouseCfg.invertScroll },
                        })
                      }
                      className={`h-6 px-2 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                        mouseCfg.invertScroll
                          ? 'border-emerald-500 bg-emerald-950/60 text-emerald-100'
                          : 'border-slate-700 bg-[#070a13] text-slate-400'
                      }`}
                    >
                      {mouseCfg.invertScroll ? '自然反向' : '传统'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between py-0.5 px-1.5 rounded-xs border border-slate-800 bg-[#070a13]">
                    <span className="text-[10.5px]">界面翻页滚动</span>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="settings-ui-scroll-mode-btn"
                      onClick={uiScrollModeState.toggleMode}
                      title={
                        uiScrollModeState.mode === 'simulated'
                          ? '当前：模拟平滑(加速度/积分)；点击切换为原生平滑'
                          : uiScrollModeState.prefersReducedMotion && uiScrollModeState.mode === 'smooth'
                            ? '系统开启减少动态效果，原生平滑自动回退即时定位'
                            : '点击循环切换：即时定位 → 模拟平滑(加速度/积分) → 原生平滑'
                      }
                      className={`h-6 px-2 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                        uiScrollModeState.mode === 'simulated'
                          ? 'border-emerald-400 bg-emerald-950/60 text-emerald-100'
                          : uiScrollModeState.mode === 'smooth' && !uiScrollModeState.prefersReducedMotion
                            ? 'border-sky-400 bg-sky-950/60 text-sky-100'
                            : 'border-slate-700 bg-[#070a13] text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {uiScrollModeState.mode === 'simulated'
                        ? '模拟平滑'
                        : uiScrollModeState.mode === 'instant'
                          ? '即时(默认)'
                          : uiScrollModeState.prefersReducedMotion
                            ? '即时(减少动态)'
                            : '原生平滑'}
                    </button>
                  </div>
                </div>
                <div className="pt-1.5 border-t border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-slate-300">
                    <span>滑块外观样式、位置与手势切换</span>
                    <span className="font-mono-tabular text-sky-300">
                      {SCRUBBER_DOCK_OPTIONS.find((d) => d.id === scrubberRailState.prefs.dockSide)?.label}侧 ·{' '}
                      {SCRUBBER_VARIANT_OPTIONS.find((v) => v.id === scrubberRailState.prefs.variant)?.label} ·{' '}
                      {scrubberRailState.prefs.scrollStrategy === 'continuous_px'
                        ? `±${scrubberRailState.prefs.stepPx}px`
                        : SCRUBBER_STRATEGY_OPTIONS.find((s) => s.id === scrubberRailState.prefs.scrollStrategy)?.label}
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
                          tabIndex={-1}
                          data-testid={`settings-scrubber-dock-${opt.id}`}
                          onClick={() => scrubberRailState.setDockSide(opt.id)}
                          className={`h-6 px-1 rounded-xs border text-[10px] flex items-center justify-center gap-1 cursor-pointer ${
                            active
                              ? 'border-sky-400 bg-sky-950/70 text-sky-100 font-semibold'
                              : 'border-slate-700 bg-[#070a13] text-slate-400 hover:border-slate-500'
                          }`}
                        >
                          <Icon className="w-3 h-3 shrink-0" />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {SCRUBBER_VARIANT_OPTIONS.map((opt) => {
                      const Icon = opt.Icon;
                      const active = scrubberRailState.prefs.variant === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          tabIndex={-1}
                          data-testid={`settings-scrubber-variant-${opt.id}`}
                          title={opt.desc}
                          onClick={() => scrubberRailState.setVariant(opt.id)}
                          className={`h-6 px-1 rounded-xs border text-[10px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                            active
                              ? 'border-indigo-400 bg-indigo-950/70 text-indigo-100 font-semibold'
                              : 'border-slate-700 bg-[#070a13] text-slate-400 hover:border-slate-500'
                          }`}
                        >
                          <Icon className="w-3 h-3 shrink-0" />
                          <span>{opt.short}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {SCRUBBER_STRATEGY_OPTIONS.map((opt) => {
                      const active = scrubberRailState.prefs.scrollStrategy === opt.id;
                      const activeCls =
                        opt.id === 'snap_tile'
                          ? 'border-sky-400 bg-sky-950/70 text-sky-100 font-semibold'
                          : opt.id === 'continuous_px'
                            ? 'border-emerald-400 bg-emerald-950/70 text-emerald-100 font-semibold'
                            : 'border-fuchsia-400 bg-fuchsia-950/70 text-fuchsia-100 font-semibold';
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          tabIndex={-1}
                          data-testid={`settings-scrubber-strategy-${opt.id}`}
                          onClick={() => scrubberRailState.setStrategy(opt.id)}
                          className={`h-6 px-1 rounded-xs border text-[10px] cursor-pointer whitespace-nowrap ${
                            active
                              ? activeCls
                              : 'border-slate-700 bg-[#070a13] text-slate-400 hover:border-slate-500'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-slate-400 whitespace-nowrap">像素步长</span>
                    <input
                      type="range"
                      min={MIN_SCRUBBER_STEP_PX}
                      max={MAX_SCRUBBER_STEP_PX}
                      step={8}
                      value={scrubberRailState.prefs.stepPx}
                      data-testid="settings-scrubber-step-range"
                      onChange={(e) => scrubberRailState.setStepPx(Number(e.target.value))}
                      className="flex-1 accent-emerald-400 cursor-pointer"
                    />
                    <input
                      type="number"
                      min={MIN_SCRUBBER_STEP_PX}
                      max={MAX_SCRUBBER_STEP_PX}
                      step={8}
                      value={scrubberRailState.prefs.stepPx}
                      aria-label="设置滑块像素步长数值"
                      data-testid="settings-scrubber-step-input"
                      onChange={(e) => {
                        const parsed = Number(e.target.value);
                        if (Number.isFinite(parsed)) {
                          scrubberRailState.setStepPx(parsed);
                        }
                      }}
                      className="w-12 h-5 px-1 rounded-xs border border-slate-700 bg-[#070a13] font-mono-tabular text-[10px] text-sky-200 text-right"
                    />
                    <span className="font-mono-tabular text-[10px] text-slate-400">px</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {PIXEL_STEP_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        tabIndex={-1}
                        onClick={() => scrubberRailState.setStepPx(preset)}
                        className={`flex-1 h-5 rounded-xs border font-mono-tabular text-[9.5px] cursor-pointer ${
                          scrubberRailState.prefs.stepPx === preset
                            ? 'border-emerald-400 bg-emerald-950/70 text-emerald-100 font-semibold'
                            : 'border-slate-800 bg-[#070a13] text-slate-400 hover:border-slate-600'
                        }`}
                      >
                        {preset}px
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        scrubberRailState.updatePrefs({
                          showTileTicks: !scrubberRailState.prefs.showTileTicks,
                        })
                      }
                      className={`h-5.5 px-1 rounded-xs border text-[9.5px] cursor-pointer whitespace-nowrap ${
                        scrubberRailState.prefs.showTileTicks
                          ? 'border-teal-400 bg-teal-950/60 text-teal-100'
                          : 'border-slate-800 bg-[#070a13] text-slate-500'
                      }`}
                    >
                      跨色相磁贴
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        scrubberRailState.updatePrefs({
                          showPercentTicks: !scrubberRailState.prefs.showPercentTicks,
                        })
                      }
                      className={`h-5.5 px-1 rounded-xs border text-[9.5px] cursor-pointer whitespace-nowrap ${
                        scrubberRailState.prefs.showPercentTicks
                          ? 'border-teal-400 bg-teal-950/60 text-teal-100'
                          : 'border-slate-800 bg-[#070a13] text-slate-500'
                      }`}
                    >
                      25/10/2.5%
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        scrubberRailState.updatePrefs({
                          showQuarterLabels: !scrubberRailState.prefs.showQuarterLabels,
                        })
                      }
                      className={`h-5.5 px-1 rounded-xs border text-[9.5px] cursor-pointer whitespace-nowrap ${
                        scrubberRailState.prefs.showQuarterLabels
                          ? 'border-teal-400 bg-teal-950/60 text-teal-100'
                          : 'border-slate-800 bg-[#070a13] text-slate-500'
                      }`}
                    >
                      刻度数字
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="settings-scrubber-gesture-toggle"
                      title="开启后：在滑道上垂直方向拉出（上下栏纵拉/左右栏横拉）或点击滑块模式球，呼出靠近自动放大的模式切换小球"
                      onClick={() =>
                        scrubberRailState.updatePrefs({
                          gestureModeSwitch: !scrubberRailState.prefs.gestureModeSwitch,
                        })
                      }
                      className={`h-5.5 px-1 rounded-xs border text-[9.5px] cursor-pointer whitespace-nowrap ${
                        scrubberRailState.prefs.gestureModeSwitch
                          ? 'border-fuchsia-400 bg-fuchsia-950/60 text-fuchsia-100'
                          : 'border-slate-800 bg-[#070a13] text-slate-500'
                      }`}
                    >
                      垂直拉出选球
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {SCRUBBER_JUMP_TRACKING_OPTIONS.map((opt) => {
                      const active = scrubberRailState.prefs.jumpTrackingMode === opt.id;
                      const activeCls =
                        opt.id === 'left_anchor_slide'
                          ? 'border-amber-400 bg-amber-950/70 text-amber-100 font-semibold'
                          : opt.id === 'seam_banner'
                            ? 'border-violet-400 bg-violet-950/70 text-violet-100 font-semibold'
                            : 'border-slate-500 bg-slate-800/80 text-slate-100 font-semibold';
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          tabIndex={-1}
                          data-testid={`settings-scrubber-jump-${opt.id}`}
                          title={opt.desc}
                          onClick={() =>
                            scrubberRailState.updatePrefs({ jumpTrackingMode: opt.id })
                          }
                          className={`h-5.5 px-1 rounded-xs border text-[9.5px] cursor-pointer whitespace-nowrap ${
                            active
                              ? activeCls
                              : 'border-slate-800 bg-[#070a13] text-slate-400 hover:border-slate-600'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="text-[9.5px] text-slate-400 leading-snug">
                    提示：滑道沿<span className="text-fuchsia-300 font-semibold">垂直方向拉远</span>呼出靠近放大的微缩切换小球；开启<span className="text-amber-300 font-semibold">左标微滑</span>后仅卡片最左侧图标或序号展示滑动。
                  </div>
                </div>
              </div>

              {/* Multi-Layer Radial Marking Menu Configuration */}
              {(() => {
                const adaptCfg = resolveBrowserAdaptConfig(config.browserAdapt);
                const layerCount = normalizeRadialLayerCount(adaptCfg.radialLayerCount);
                const slotCounts = normalizeRadialLayerSlotCounts(adaptCfg.radialLayerSlotCounts);
                const totalCap = slotCounts.slice(0, layerCount).reduce((s, n) => s + n, 0);
                const patchAdapt = (partial: Partial<BrowserAdaptConfig>) =>
                  onUpdateConfig({
                    browserAdapt: resolveBrowserAdaptConfig({ ...adaptCfg, ...partial }),
                  });
                const updateLayerSlots = (layerIdx: number, nextSlots: number) => {
                  const clamped = Math.max(
                    MIN_RADIAL_SLOTS_PER_LAYER,
                    Math.min(MAX_RADIAL_SLOTS_PER_LAYER, Math.round(nextSlots)),
                  );
                  const nextTuple: [number, number, number, number] = [...slotCounts];
                  nextTuple[layerIdx] = clamped;
                  patchAdapt({ radialLayerSlotCounts: nextTuple });
                };
                return (
                  <div
                    data-scrub-section="03·环形菜单"
                    data-testid="settings-radial-menu-config"
                    className="pt-1.5 border-t border-slate-800 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1 pb-0.5 border-b border-slate-800/80">
                      <div className="flex items-center gap-1.5">
                        <span
                          data-jump-left-anchor="true"
                          className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-cyan-400/60 bg-cyan-950/80 text-cyan-200 shadow-xs shrink-0"
                        >
                          03
                        </span>
                        <Orbit className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        <span className="text-[10.5px] font-semibold text-white">
                          多层级全菜单备份圆盘 (Radial Menu)
                        </span>
                      </div>
                      <span className="font-mono-tabular text-[10px] text-cyan-300">
                        {layerCount} 层 · 每页 {totalCap} 按钮
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                      <div className="flex items-center justify-between py-0.5 px-1.5 rounded-xs border border-slate-800 bg-[#070a13]">
                        <span className="text-[10.5px]">视觉布局模式</span>
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            tabIndex={-1}
                            data-testid="settings-radial-mode-concentric"
                            onClick={() => patchAdapt({ radialMenuMode: 'concentric_rings' })}
                            className={`h-6 px-1.5 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                              adaptCfg.radialMenuMode !== 'fisheye_cluster'
                                ? 'border-sky-400 bg-sky-950/70 text-sky-100 font-semibold'
                                : 'border-slate-700 bg-[#0b101d] text-slate-400 hover:text-slate-100'
                            }`}
                          >
                            模式1·扇环
                          </button>
                          <button
                            type="button"
                            tabIndex={-1}
                            data-testid="settings-radial-mode-fisheye"
                            onClick={() => patchAdapt({ radialMenuMode: 'fisheye_cluster' })}
                            className={`h-6 px-1.5 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                              adaptCfg.radialMenuMode === 'fisheye_cluster'
                                ? 'border-cyan-400 bg-cyan-950/75 text-cyan-100 font-semibold'
                                : 'border-slate-700 bg-[#0b101d] text-slate-400 hover:text-slate-100'
                            }`}
                          >
                            模式2·蜂窝
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between py-0.5 px-1.5 rounded-xs border border-slate-800 bg-[#070a13]">
                        <span className="text-[10.5px]">流畅拖拽拉出模式</span>
                        <button
                          type="button"
                          tabIndex={-1}
                          data-testid="settings-radial-fluid-btn"
                          onClick={() => patchAdapt({ fluidRadialDrag: !adaptCfg.fluidRadialDrag })}
                          className={`h-6 px-2 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                            adaptCfg.fluidRadialDrag
                              ? 'border-cyan-400 bg-cyan-950/65 text-cyan-100'
                              : 'border-slate-700 bg-[#070a13] text-slate-400'
                          }`}
                        >
                          {adaptCfg.fluidRadialDrag ? '流畅拖拽' : '经典长按'}
                        </button>
                      </div>
                      <div className="flex items-center justify-between py-0.5 px-1.5 rounded-xs border border-slate-800 bg-[#070a13]">
                        <span className="text-[10.5px] shrink-0 mr-1">蜂窝级数</span>
                        <div className="flex flex-wrap items-center justify-end gap-0.5">
                          {Array.from({ length: MAX_RADIAL_LAYERS }, (_, i) => i + 1).map((cnt) => (
                            <button
                              key={cnt}
                              type="button"
                              tabIndex={-1}
                              data-testid={`settings-radial-layers-${cnt}`}
                              onClick={() => patchAdapt({ radialLayerCount: cnt })}
                              className={`h-6 px-1.5 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                                layerCount === cnt
                                  ? 'border-cyan-400 bg-cyan-950/75 text-cyan-100 font-semibold'
                                  : 'border-slate-700 bg-[#0b101d] text-slate-400 hover:text-slate-100'
                              }`}
                            >
                              {cnt}级
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
                      {[0, 1, 2, 3].map((idx) => {
                        const enabled = idx < layerCount;
                        const val = slotCounts[idx];
                        const layerNames = ['第1层 内环', '第2层 中环', '第3层 外环', '第4层 扩展'];
                        return (
                          <div
                            key={idx}
                            className={`rounded-xs border px-1.5 py-1 flex items-center justify-between gap-1 ${
                              enabled
                                ? 'border-slate-700 bg-[#070a13] text-slate-200'
                                : 'border-slate-800/60 bg-[#050810] text-slate-600 opacity-55'
                            }`}
                          >
                            <span className="text-[9.5px] truncate">{layerNames[idx]}</span>
                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                tabIndex={-1}
                                disabled={!enabled || val <= MIN_RADIAL_SLOTS_PER_LAYER}
                                onClick={() => updateLayerSlots(idx, val - 1)}
                                className="w-5 h-5 rounded-xs border border-slate-700 bg-[#0b101d] text-slate-200 hover:border-cyan-400 disabled:opacity-35 cursor-pointer font-mono-tabular text-[11px]"
                              >
                                -
                              </button>
                              <span
                                data-testid={`settings-radial-slot-val-${idx}`}
                                className="w-6 text-center font-mono-tabular text-[10.5px] text-cyan-200 font-semibold"
                              >
                                {val}
                              </span>
                              <button
                                type="button"
                                tabIndex={-1}
                                disabled={!enabled || val >= MAX_RADIAL_SLOTS_PER_LAYER}
                                onClick={() => updateLayerSlots(idx, val + 1)}
                                className="w-5 h-5 rounded-xs border border-slate-700 bg-[#0b101d] text-slate-200 hover:border-cyan-400 disabled:opacity-35 cursor-pointer font-mono-tabular text-[11px]"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <div className="flex flex-wrap items-center gap-1">
                        {RADIAL_LAYOUT_PRESETS.map((preset) => {
                          const active =
                            layerCount === preset.layerCount &&
                            preset.slotCounts.slice(0, layerCount).every((n, i) => slotCounts[i] === n);
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              tabIndex={-1}
                              data-testid={`settings-radial-preset-${preset.id}`}
                              onClick={() =>
                                patchAdapt({
                                  radialLayerCount: preset.layerCount,
                                  radialLayerSlotCounts: [...preset.slotCounts],
                                })
                              }
                              className={`h-6 px-2 rounded-xs border text-[10px] cursor-pointer whitespace-nowrap ${
                                active
                                  ? 'border-cyan-400 bg-cyan-950/75 text-cyan-100 font-semibold'
                                  : 'border-slate-700 bg-[#070a13] text-slate-300 hover:border-cyan-400/60'
                              }`}
                            >
                              {preset.label} ({preset.slotCounts.slice(0, preset.layerCount).join('/')})
                            </button>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() =>
                          patchAdapt({
                            radialLayerCount: Math.max(MIN_RADIAL_LAYERS, Math.min(MAX_RADIAL_LAYERS, 4)),
                            radialLayerSlotCounts: [...DEFAULT_RADIAL_LAYER_SLOT_COUNTS],
                          })
                        }
                        className="h-6 px-2 rounded-xs border border-slate-700 bg-[#070a13] hover:border-amber-400/70 text-[10px] text-slate-300 cursor-pointer"
                      >
                        恢复4级默认
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Multi-Mode Custom Mouse Pointer & Style Customization */}
              {pointerPrefs && onUpdatePointerPrefs && (
                <div
                  data-testid="settings-pointer-style-section"
                  data-scrub-section="光标样式"
                  className="pt-1 border-t border-slate-800 space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="flex items-center gap-1 font-semibold text-white">
                      <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>自定义鼠标指针样式与模式</span>
                    </span>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="settings-pointer-enabled-btn"
                      onClick={() => onUpdatePointerPrefs({ enabled: !pointerPrefs.enabled })}
                      className={`h-6 px-2.5 rounded-xs border text-[10px] font-mono-tabular whitespace-nowrap shrink-0 cursor-pointer ${
                        pointerPrefs.enabled
                          ? 'border-cyan-500 bg-cyan-950/60 text-cyan-100'
                          : 'border-slate-700 bg-[#070a13] text-slate-400'
                      }`}
                    >
                      {pointerPrefs.enabled ? '自定义已启用' : '浏览器原生'}
                    </button>
                  </div>

                  {/* 6 Visual UI Cursor Style Cards with live SVG previews */}
                  <div className="space-y-1">
                    <div className="text-[10px] text-slate-400">
                      UI 光标外观样式（6 种自定义风格，实时预览）
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                      {UI_CURSOR_STYLES.map((style) => {
                        const active = pointerPrefs.uiCursorStyle === style.id;
                        return (
                          <button
                            key={style.id}
                            type="button"
                            tabIndex={-1}
                            data-testid={`settings-cursor-style-${style.id}`}
                            aria-pressed={active}
                            onClick={() =>
                              onUpdatePointerPrefs({ uiCursorStyle: style.id, enabled: true })
                            }
                            style={{
                              borderColor: active ? pointerPrefs.accentColor : undefined,
                              backgroundColor: active ? `${pointerPrefs.accentColor}1A` : undefined,
                            }}
                            className={`p-1 rounded-xs border text-left flex flex-col gap-1 cursor-pointer transition-colors ${
                              active
                                ? 'text-white'
                                : 'border-slate-800 bg-[#080c15] text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[10.5px] font-medium truncate">
                                {style.label}
                              </span>
                              {active && <Check className="w-3 h-3 text-cyan-300 shrink-0" />}
                            </div>
                            <div className="h-9 rounded-xs border border-slate-800/80 bg-[#050810] flex items-center justify-center overflow-hidden">
                              <UiCursorGlyph
                                styleId={style.id}
                                accentColor={pointerPrefs.accentColor}
                                interactive={active}
                                scale={0.92}
                                centeredPreview
                                idSuffix={`set-${style.id}`}
                              />
                            </div>
                            <span className="text-[9px] text-slate-400 leading-tight line-clamp-2">
                              {style.desc}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Pointer Functional Mode Switcher */}
                  {onSelectPointerPreset && (
                    <div className="space-y-1.5">
                      <div className="text-[10px] text-slate-400">
                        指针功能模式（选择「浏览器原生指针」可完全取消自定义叠加）
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                        {POINTER_PRESETS.map((preset) => {
                          const active = pointerPrefs.presetId === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              tabIndex={-1}
                              data-testid={`settings-pointer-preset-${preset.id}`}
                              aria-pressed={active}
                              onClick={() => onSelectPointerPreset(preset)}
                              style={{
                                borderColor: active ? preset.primaryColor : undefined,
                                backgroundColor: active ? `${preset.primaryColor}22` : undefined,
                              }}
                              className={`h-7 px-2 rounded-xs border text-[10px] flex items-center justify-between gap-1 cursor-pointer transition-colors ${
                                active
                                  ? 'text-white font-semibold'
                                  : 'border-slate-800 bg-[#080c15] text-slate-300 hover:border-slate-600'
                              }`}
                              title={preset.desc}
                            >
                              <span className="truncate">{preset.label}</span>
                              <span
                                className="w-2 h-2 rounded-[1px] shrink-0"
                                style={{ backgroundColor: preset.primaryColor }}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Accent Color Swatches + Custom Color Picker */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>光标主题强调色</span>
                      <span className="font-mono-tabular text-slate-300">
                        {pointerPrefs.accentColor.toUpperCase()}
                      </span>
                    </div>
                    <div className="flex items-center flex-wrap gap-1.5">
                      {UI_CURSOR_ACCENT_SWATCHES.map((sw) => {
                        const active =
                          pointerPrefs.accentColor.toUpperCase() === sw.hex.toUpperCase();
                        return (
                          <button
                            key={sw.hex}
                            type="button"
                            tabIndex={-1}
                            onClick={() => onUpdatePointerPrefs({ accentColor: sw.hex })}
                            className={`h-6 px-2 rounded-xs border text-[10px] flex items-center gap-1 cursor-pointer ${
                              active
                                ? 'border-white bg-slate-800 text-white'
                                : 'border-slate-800 bg-[#080c15] text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-[1px] border border-black/40"
                              style={{ backgroundColor: sw.hex }}
                            />
                            <span>{sw.label}</span>
                          </button>
                        );
                      })}
                      <label className="h-6 px-1.5 rounded-xs border border-slate-700 bg-[#080c15] flex items-center gap-1 text-[10px] text-slate-300 cursor-pointer">
                        <span>自定义</span>
                        <input
                          type="color"
                          value={pointerPrefs.accentColor}
                          onChange={(e) => onUpdatePointerPrefs({ accentColor: e.target.value })}
                          className="w-4 h-4 bg-transparent border-0 cursor-pointer p-0"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Size & Opacity Sliders */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                        <span>指针大小</span>
                        <span className="font-mono-tabular text-cyan-300">
                          {pointerPrefs.scale.toFixed(2)}×
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0.6"
                        max="2.0"
                        step="0.05"
                        value={pointerPrefs.scale}
                        onChange={(e) =>
                          onUpdatePointerPrefs({ scale: parseFloat(e.target.value) })
                        }
                        className="w-full accent-cyan-400"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                        <span>指针不透明度</span>
                        <span className="font-mono-tabular text-cyan-300">
                          {Math.round(pointerPrefs.opacity * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0.3"
                        max="1.0"
                        step="0.05"
                        value={pointerPrefs.opacity}
                        onChange={(e) =>
                          onUpdatePointerPrefs({ opacity: parseFloat(e.target.value) })
                        }
                        className="w-full accent-cyan-400"
                      />
                    </div>
                  </div>

                  {/* Behavior Toggles */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[10.5px]">
                    <label className="flex items-center justify-between px-1.5 py-0.5 rounded-xs border border-slate-800 bg-[#080c15] cursor-pointer">
                      <span>悬停UI自动切换为常规光标</span>
                      <input
                        type="checkbox"
                        checked={pointerPrefs.autoSwitchUiOnHover}
                        onChange={(e) =>
                          onUpdatePointerPrefs({ autoSwitchUiOnHover: e.target.checked })
                        }
                        className="accent-cyan-400"
                      />
                    </label>
                    <label className="flex items-center justify-between px-1.5 py-0.5 rounded-xs border border-slate-800 bg-[#080c15] cursor-pointer">
                      <span>点击波纹脉冲反馈</span>
                      <input
                        type="checkbox"
                        checked={pointerPrefs.clickRipple}
                        onChange={(e) => onUpdatePointerPrefs({ clickRipple: e.target.checked })}
                        className="accent-cyan-400"
                      />
                    </label>
                    <label className="flex items-center justify-between px-1.5 py-0.5 rounded-xs border border-slate-800 bg-[#080c15] cursor-pointer">
                      <span>显示分类彩色外弧</span>
                      <input
                        type="checkbox"
                        checked={pointerPrefs.showTagArcs}
                        onChange={(e) => onUpdatePointerPrefs({ showTagArcs: e.target.checked })}
                        className="accent-cyan-400"
                      />
                    </label>
                    <label className="flex items-center justify-between px-1.5 py-0.5 rounded-xs border border-slate-800 bg-[#080c15] cursor-pointer">
                      <span>准星旁实时遥测读数</span>
                      <input
                        type="checkbox"
                        checked={pointerPrefs.showReadout}
                        onChange={(e) => onUpdatePointerPrefs({ showReadout: e.target.checked })}
                        className="accent-cyan-400"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* CATEGORY 5: ON-SCREEN TOUCH CONTROLS */}
          {activeCategory === 'touch' && (
            <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-1 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-1 border-b border-slate-800/80 pb-0.5">
                <span className="flex items-center gap-1 font-semibold text-white">
                  <Smartphone className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span>触屏虚拟按键与多点测试 (On-Screen Touch)</span>
                </span>
              </div>
              <div data-scrub-section="01·触屏测试" className="space-y-1">
                <div className="flex items-center gap-1.5 pb-0.5 border-b border-slate-800/80">
                  <span
                    data-jump-left-anchor="true"
                    className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-purple-400/60 bg-purple-950/80 text-purple-200 shadow-xs shrink-0"
                  >
                    01
                  </span>
                  <span className="text-[10px] font-semibold text-slate-200">触屏虚拟按键与多点触控测试</span>
                </div>
                <TouchHardwareTester touchCfg={touchCfg} />
              </div>
              <div data-scrub-section="02·触屏参数" className="space-y-1">
                <div className="flex items-center gap-1.5 pb-0.5 border-b border-slate-800/80">
                  <span
                    data-jump-left-anchor="true"
                    className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-purple-400/60 bg-purple-950/80 text-purple-200 shadow-xs shrink-0"
                  >
                    02
                  </span>
                  <span className="text-[10px] font-semibold text-slate-200">虚拟摇杆尺寸与触控震动参数</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                  <div className="flex items-center justify-between py-0.5 px-1.5 rounded-xs border border-slate-800 bg-[#070a13]">
                    <span>显示屏幕虚拟摇杆与按钮</span>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        onUpdateConfig({
                          touchOverlayConfig: { ...touchCfg, showVirtualPad: !touchCfg.showVirtualPad },
                        })
                      }
                      className={`h-6 px-2 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                        touchCfg.showVirtualPad
                          ? 'border-purple-500 bg-purple-950/60 text-purple-100'
                          : 'border-slate-700 bg-[#070a13] text-slate-400'
                      }`}
                    >
                      {touchCfg.showVirtualPad ? '显示' : '隐藏'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between py-0.5 px-1.5 rounded-xs border border-slate-800 bg-[#070a13]">
                    <span>触觉振动反馈 (Haptics)</span>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        onUpdateConfig({
                          touchOverlayConfig: { ...touchCfg, hapticFeedback: !touchCfg.hapticFeedback },
                        })
                      }
                      className={`h-6 px-2 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                        touchCfg.hapticFeedback
                          ? 'border-purple-500 bg-purple-950/60 text-purple-100'
                          : 'border-slate-700 bg-[#070a13] text-slate-400'
                      }`}
                    >
                      {touchCfg.hapticFeedback ? '已开启' : '关闭'}
                    </button>
                  </div>
                </div>

                {/* Touch Overlay Layout Switcher */}
                <div className="space-y-1">
                  <div className="text-[10px] text-slate-400">虚拟摇杆布局排列 (Touch Pad Layout)</div>
                  <div className="grid grid-cols-3 gap-1">
                    {([
                      { id: 'standard', label: '标准右手' },
                      { id: 'left_handed', label: '左手镜像' },
                      { id: 'compact', label: '紧凑迷你' },
                    ] as const).map((opt) => {
                      const active = touchCfg.layout === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          tabIndex={-1}
                          onClick={() =>
                            onUpdateConfig({
                              touchOverlayConfig: { ...touchCfg, layout: opt.id },
                            })
                          }
                          className={`h-7 px-2 rounded-xs border text-[10.5px] cursor-pointer ${
                            active
                              ? 'border-purple-400 bg-purple-950/75 text-purple-100 font-semibold'
                              : 'border-slate-700 bg-[#070a13] text-slate-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                      <span>虚拟按键透明度 (Opacity)</span>
                      <span className="font-mono-tabular text-purple-300">{(touchCfg.opacity * 100).toFixed(0)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0.3"
                      max="1.0"
                      step="0.05"
                      value={touchCfg.opacity}
                      onChange={(e) =>
                        onUpdateConfig({
                          touchOverlayConfig: { ...touchCfg, opacity: parseFloat(e.target.value) },
                        })
                      }
                      className="w-full accent-purple-400"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                      <span>摇杆与按键缩放比例 (Scale)</span>
                      <span className="font-mono-tabular text-purple-300">{touchCfg.padScale.toFixed(2)}×</span>
                    </div>
                    <input
                      type="range"
                      min="0.75"
                      max="1.35"
                      step="0.05"
                      value={touchCfg.padScale}
                      onChange={(e) =>
                        onUpdateConfig({
                          touchOverlayConfig: { ...touchCfg, padScale: parseFloat(e.target.value) },
                        })
                      }
                      className="w-full accent-purple-400"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CATEGORY 6: STYLUS & PEN */}
          {activeCategory === 'stylus' && (
            <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-1 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-1 border-b border-slate-800/80 pb-0.5">
                <span className="flex items-center gap-1 font-semibold text-white">
                  <PenTool className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                  <span>触控笔与压感手写适配 (Stylus & Pen)</span>
                </span>
              </div>
              <div data-scrub-section="01·笔迹测试" className="space-y-1">
                <div className="flex items-center gap-1.5 pb-0.5 border-b border-slate-800/80">
                  <span
                    data-jump-left-anchor="true"
                    className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-pink-400/60 bg-pink-950/80 text-pink-200 shadow-xs shrink-0"
                  >
                    01
                  </span>
                  <span className="text-[10px] font-semibold text-slate-200">手写笔压感与轨迹实时测试</span>
                </div>
                <StylusHardwareTester
                  pressureSensitivity={stylusCfg.pressureSensitivity}
                  palmRejection={stylusCfg.palmRejection}
                />
              </div>
              <div data-scrub-section="02·压感防误触" className="space-y-1">
                <div className="flex items-center gap-1.5 pb-0.5 border-b border-slate-800/80">
                  <span
                    data-jump-left-anchor="true"
                    className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-pink-400/60 bg-pink-950/80 text-pink-200 shadow-xs shrink-0"
                  >
                    02
                  </span>
                  <span className="text-[10px] font-semibold text-slate-200">笔尖压感灵敏度与掌托防误触</span>
                </div>
                <div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 mb-0.5">
                    <span>笔尖压感灵敏度曲线 (Pressure Sensitivity)</span>
                    <span className="font-mono-tabular text-pink-300">{stylusCfg.pressureSensitivity.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="2.5"
                    step="0.1"
                    value={stylusCfg.pressureSensitivity}
                    onChange={(e) =>
                      onUpdateConfig({
                        stylusConfig: { ...stylusCfg, pressureSensitivity: parseFloat(e.target.value) },
                      })
                    }
                    className="w-full accent-pink-400"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 py-1">
                  <span>防误触掌托过滤 (Palm Rejection)</span>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() =>
                      onUpdateConfig({
                        stylusConfig: { ...stylusCfg, palmRejection: !stylusCfg.palmRejection },
                      })
                    }
                    className={`h-6 px-3 rounded-xs border text-[10px] font-mono-tabular whitespace-nowrap shrink-0 cursor-pointer ${
                      stylusCfg.palmRejection
                        ? 'border-pink-500 bg-pink-950/60 text-pink-100'
                        : 'border-slate-700 bg-[#070a13] text-slate-400'
                    }`}
                  >
                    {stylusCfg.palmRejection ? '已启用 [防误触]' : '已关闭'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* CATEGORY 7: REMOTE CONTROL */}
          {activeCategory === 'remote' && (
            <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-1 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-1 border-b border-slate-800/80 pb-0.5">
                <span className="flex items-center gap-1 font-semibold text-white">
                  <Tv className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>电视盒子与遥控器适配 (Remote Control)</span>
                </span>
              </div>
              <div data-scrub-section="01·遥控测试" className="space-y-1">
                <div className="flex items-center gap-1.5 pb-0.5 border-b border-slate-800/80">
                  <span
                    data-jump-left-anchor="true"
                    className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-indigo-400/60 bg-indigo-950/80 text-indigo-200 shadow-xs shrink-0"
                  >
                    01
                  </span>
                  <span className="text-[10px] font-semibold text-slate-200">红外/蓝牙遥控器响应测试</span>
                </div>
                <RemoteHardwareTester remoteCfg={remoteCfg} />
              </div>
              <div data-scrub-section="02·遥控参数" className="space-y-1">
                <div className="flex items-center gap-1.5 pb-0.5 border-b border-slate-800/80">
                  <span
                    data-jump-left-anchor="true"
                    className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-indigo-400/60 bg-indigo-950/80 text-indigo-200 shadow-xs shrink-0"
                  >
                    02
                  </span>
                  <span className="text-[10px] font-semibold text-slate-200">遥控器方向键速率与按键映射</span>
                </div>
                <div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 mb-0.5">
                    <span>方向键浏览步进速率 (D-Pad Sensitivity)</span>
                    <span className="font-mono-tabular text-indigo-300">{remoteCfg.dpadSensitivity.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    min="0.4"
                    max="2.5"
                    step="0.1"
                    value={remoteCfg.dpadSensitivity}
                    onChange={(e) =>
                      onUpdateConfig({
                        remoteConfig: { ...remoteCfg, dpadSensitivity: parseFloat(e.target.value) },
                      })
                    }
                    className="w-full accent-indigo-400"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                  <div className="flex items-center justify-between py-0.5 px-1.5 rounded-xs border border-slate-800 bg-[#070a13]">
                    <span>空间焦点高亮环</span>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        onUpdateConfig({
                          remoteConfig: { ...remoteCfg, focusRing: !remoteCfg.focusRing },
                        })
                      }
                      className={`h-6 px-2 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                        remoteCfg.focusRing
                          ? 'border-indigo-500 bg-indigo-950/60 text-indigo-100'
                          : 'border-slate-700 bg-[#070a13] text-slate-400'
                      }`}
                    >
                      {remoteCfg.focusRing ? '已启用' : '关闭'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between py-0.5 px-1.5 rounded-xs border border-slate-800 bg-[#070a13]">
                    <span>遥控操作自动隐藏触屏</span>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        onUpdateConfig({
                          remoteConfig: {
                            ...remoteCfg,
                            autoHideTouchOnRemote: !remoteCfg.autoHideTouchOnRemote,
                          },
                        })
                      }
                      className={`h-6 px-2 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                        remoteCfg.autoHideTouchOnRemote
                          ? 'border-indigo-500 bg-indigo-950/60 text-indigo-100'
                          : 'border-slate-700 bg-[#070a13] text-slate-400'
                      }`}
                    >
                      {remoteCfg.autoHideTouchOnRemote ? '自动隐藏' : '保持'}
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-1 py-0.5 px-1.5 rounded-xs border border-slate-800 bg-[#070a13]">
                  <span>长按 OK 确认键快捷动作</span>
                  <select
                    value={remoteCfg.okLongPressAction}
                    onChange={(e) =>
                      onUpdateConfig({
                        remoteConfig: {
                          ...remoteCfg,
                          okLongPressAction: e.target.value as 'radial' | 'pause' | 'interact',
                        },
                      })
                    }
                    className="h-6 px-2 rounded-xs border border-slate-700 bg-[#0c111d] text-[10px] text-indigo-200 shrink-0"
                  >
                    <option value="radial">呼出环形轮盘</option>
                    <option value="pause">暂停 / 恢复模拟</option>
                    <option value="interact">执行主交互动作</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* CATEGORY 8: ENGINE & RENDER QUALITY */}
          {activeCategory === 'engine' && (
            <div className="space-y-1">
              <div
                data-scrub-section="01·角色多尺度"
                className="rounded-xs border border-slate-800 bg-[#0c111d] p-1 space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-1 border-b border-slate-800/80 pb-0.5">
                  <div className="flex items-center gap-1.5 font-semibold text-white">
                    <span
                      data-jump-left-anchor="true"
                      className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-cyan-400/60 bg-cyan-950/80 text-cyan-200 shadow-xs shrink-0"
                    >
                      01
                    </span>
                    <UserCheck className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span>角色多尺度比例标定</span>
                  </div>
                  <span className="font-mono-tabular text-[10.5px] text-cyan-300 font-semibold whitespace-nowrap shrink-0">
                    {formatPlayerScaleLabel(config.playerScale)}×
                  </span>
                </div>
                <div className="space-y-1">
                  <NumericCadInput
                    value={config.playerScale}
                    minValid={MIN_PLAYER_SCALE}
                    maxValid={MAX_PLAYER_SCALE}
                    unit="×"
                    ariaLabel="全局角色大小倍率"
                    testId="system-player-scale-input"
                    sliderScale="log"
                    sliderMin={1e-7}
                    sliderMax={1e6}
                    onChangeValue={(v) => onUpdateConfig({ playerScale: v })}
                  />
                </div>
              </div>
              <div
                data-scrub-section="02·渲染与精密LOD"
                className="rounded-xs border border-slate-800 bg-[#0c111d] p-2 space-y-1.5"
              >
                <div className="flex items-center gap-1.5 border-b border-slate-800/80 pb-1 font-semibold text-white">
                  <span
                    data-jump-left-anchor="true"
                    className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-sky-400/60 bg-sky-950/80 text-sky-200 shadow-xs shrink-0"
                  >
                    02
                  </span>
                  <Layers className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span>WebGPU 渲染管线与 16 项精密 LOD 参数</span>
                </div>
                <RenderStyleControls
                  config={config}
                  onUpdateConfig={onUpdateConfig}
                  planetRadius={telemetry.planetRadius}
                  testIdPrefix="settings-render"
                />
              </div>
            </div>
          )}
        </PagedScrollContainer>
      </div>
    </section>
  );
};
