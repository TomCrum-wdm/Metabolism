import React, { useState } from 'react';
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
} from 'lucide-react';
import { ToolIcon } from './ToolIcon';
import {
  UI_BUTTON_DISPLAY_MODES,
  UI_ICON_STYLES,
  UiButtonDisplayMode,
  UiIconStyle,
} from '../engine/persistence';
import {
  buildExplicitButtonMarkerProps,
  typesToMarkerColors,
} from '../engine/buttonColorMarkers';
import { PagedScrollContainer } from './PagedScrollbar';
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
import { LodMode, SandboxConfig, SandboxTelemetry } from '../engine/webgpuScene';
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
  newTabUrl?: string;
  browserCaps?: BrowserCapabilities;
  fullscreenMode?: FullscreenRuntimeMode;
  zenViewport?: boolean;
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
  newTabUrl,
  browserCaps,
  fullscreenMode = 'off',
  zenViewport = false,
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
  onClose,
}) => {
  const [activeCategory, setActiveCategory] = useState<SettingsCategory>('general');
  const [bindingKeyId, setBindingKeyId] = useState<string | null>(null);
  const [sliderPrefs, setSliderPrefs] = useState(getGlobalSliderPrefs);
  
  React.useEffect(() => subscribeGlobalSliderPrefs(() => setSliderPrefs(getGlobalSliderPrefs())), []);

  const lang = config.language ?? 'zh_CN';
  const dict = I18N_DICT[lang] ?? I18N_DICT['zh_CN'];
  const t = (key: string) => dict[key] ?? I18N_DICT['zh_CN'][key] ?? key;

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

  const padClass = workspaceDensity === 'compact' ? 'p-2 space-y-2' : 'p-2.5 space-y-2.5';

  return (
    <section
      data-testid="system-settings-panel"
      className="flex-1 min-h-0 flex flex-col bg-[#080c15] text-slate-200 overflow-hidden"
    >
      {/* Panel Header */}
      <div className="px-3 py-2 border-b border-slate-800 bg-[#0b101d] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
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
            title="清空自定义偏好并恢复全局默认设置"
            className="h-6 px-2 rounded-xs border border-slate-700 bg-[#080c15] hover:border-amber-400/80 text-[10px] text-slate-300 hover:text-amber-200 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <RotateCcw className="w-3 h-3 shrink-0" />
            <span>{t('resetDefaults')}</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={onClose}
            aria-label="关闭系统设置"
            className="w-6 h-6 rounded-xs border border-slate-800 bg-[#080c15] hover:border-slate-500 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Body: Left Sidebar Category Nav + Right Content Area */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Category Sidebar */}
        <nav aria-label="设置分类" className="w-44 bg-[#070a13] border-r border-slate-800 flex flex-col py-2 px-1.5 gap-1 shrink-0 overflow-y-auto no-scrollbar">
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                tabIndex={-1}
                onClick={() => setActiveCategory(cat.id)}
                className={`h-8 px-2.5 rounded-xs flex items-center gap-2 text-[11px] font-medium transition-colors cursor-pointer ${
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

        {/* Right Content Area */}
        <PagedScrollContainer
          outwardSide="left"
          pagerPlacement="footer"
          testId="system-settings-scroller"
          className="flex-1 min-h-0"
          viewportClassName={`text-[11px] ${padClass}`}
        >
          {/* CATEGORY 1: GENERAL & LOCALIZATION */}
          {activeCategory === 'general' && (
            <div className="space-y-3">
              <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-2.5 space-y-2">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
                  <span className="flex items-center gap-1.5 font-semibold text-white">
                    <Globe className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span>多语言与本地化 (Localization)</span>
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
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
                      className={`h-8 px-3 rounded-xs border text-[11px] font-medium flex items-center justify-between cursor-pointer transition-colors ${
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

              <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-2.5 space-y-2">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
                  <span className="flex items-center gap-1.5 font-semibold text-white">
                    <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>云端与本地持久化</span>
                  </span>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span>自动实时云存档与状态同步</span>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => onToggleAutoSave(!autoSaveEnabled)}
                    className={`h-6 px-3 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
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
                className="rounded-xs border border-slate-800 bg-[#0c111d] p-2.5 space-y-2.5"
              >
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
                  <span className="flex items-center gap-1.5 font-semibold text-white">
                    <Sparkles className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                    <span>按钮图标风格与文字显隐 (Button Icon Style)</span>
                  </span>
                </div>

                {onChangeIconStyle && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {UI_ICON_STYLES.map((st) => {
                      const active = iconStyle === st.id;
                      const previewColors = typesToMarkerColors(
                        st.id === 'square_solid' ? ['render', 'destroy', 'create'] : ['layout', 'camera'],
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
                          className={`p-2 rounded-xs border text-left flex flex-col gap-1.5 cursor-pointer transition-colors ${
                            active
                              ? 'bg-purple-950/35 text-white'
                              : 'border-slate-800 bg-[#070a13] text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-semibold">{st.label}</span>
                            {active && <Check className="w-3.5 h-3.5 text-purple-300 shrink-0" />}
                          </div>

                          <div className="flex items-center gap-2 py-1 px-1.5 border border-slate-800/80 bg-[#050810]">
                            <div
                              data-icon-style-preview={st.id}
                              data-btn-has-text="false"
                              style={{
                                color: '#F43F5E',
                                borderWidth: '1.5px',
                                borderStyle: 'solid',
                                borderImageSource: 'linear-gradient(135deg, #F43F5E 0%, #F43F5E 50%, #F59E0B 50%, #F59E0B 100%)',
                                borderImageSlice: 1,
                              }}
                              className="w-7 h-7 bg-[#0c1220] flex items-center justify-center shrink-0"
                            >
                              <span
                                className={
                                  st.id === 'square_solid'
                                    ? 'w-full h-full flex items-center justify-center'
                                    : 'w-3.5 h-3.5 flex items-center justify-center'
                                }
                              >
                                <ToolIcon
                                  iconName="flame"
                                  iconStyleOverride={st.id}
                                  className={st.id === 'square_solid' ? 'w-full h-full' : 'w-3.5 h-3.5'}
                                />
                              </span>
                            </div>

                            <div
                              data-icon-style-preview={st.id}
                              data-btn-has-text="false"
                              style={{
                                borderWidth: '1.5px',
                                borderStyle: 'solid',
                                borderImageSource: 'linear-gradient(135deg, #38BDF8 0%, #38BDF8 50%, #A855F7 50%, #A855F7 100%)',
                                borderImageSlice: 1,
                                '--btn-primary-color': '#38BDF8',
                              } as React.CSSProperties}
                              className="w-7 h-7 bg-[#0c1220] flex items-center justify-center shrink-0"
                            >
                              {st.id === 'square_solid' ? (
                                <Orbit className="w-full h-full text-sky-400" />
                              ) : (
                                <Orbit className="w-3.5 h-3.5 text-sky-400" />
                              )}
                            </div>

                            <div
                              data-icon-style-preview={st.id}
                              data-btn-has-text="true"
                              style={{
                                borderWidth: '1.5px',
                                borderStyle: 'solid',
                                borderImageSource: 'linear-gradient(135deg, #10B981 0%, #10B981 50%, #38BDF8 50%, #38BDF8 100%)',
                                borderImageSlice: 1,
                                '--btn-primary-color': '#10B981',
                              } as React.CSSProperties}
                              className="h-7 flex-1 bg-[#0c1220] flex items-center gap-1 pr-1.5 min-w-0"
                            >
                              <span
                                className={
                                  st.id === 'square_solid'
                                    ? 'h-full aspect-square flex items-center justify-center text-emerald-400 shrink-0'
                                    : 'w-3.5 h-3.5 ml-1.5 flex items-center justify-center text-emerald-400 shrink-0'
                                }
                              >
                                <ToolIcon
                                  iconName="trees"
                                  iconStyleOverride={st.id}
                                  className={st.id === 'square_solid' ? 'w-full h-full' : 'w-3.5 h-3.5'}
                                />
                              </span>
                              <span className="text-[10px] text-slate-200 truncate">示例按钮</span>
                            </div>
                          </div>

                          <span className="text-[9.5px] text-slate-400 leading-snug">{st.desc}</span>
                        </button>
                      );
                    })}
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
            <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-2.5 space-y-2.5">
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
            <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-2.5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
                <span className="flex items-center gap-1.5 font-semibold text-white">
                  <Gamepad2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>游戏手柄与摇杆适配 (Gamepad / Controller)</span>
                </span>
                <span className="text-[10px] text-amber-300 font-mono-tabular">XInput / DualSense 兼容</span>
              </div>
              <GamepadHardwareTester
                gamepadCfg={gamepadCfg}
                onUpdateGamepad={(next) => onUpdateConfig({ gamepadConfig: next })}
              />
              <div className="space-y-2.5">
                <div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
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
                  <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  <div className="flex items-center justify-between py-1 px-2 rounded-xs border border-slate-800 bg-[#070a13]">
                    <span>手柄震动反馈</span>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        onUpdateConfig({
                          gamepadConfig: { ...gamepadCfg, vibration: !gamepadCfg.vibration },
                        })
                      }
                      className={`h-6 px-2.5 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                        gamepadCfg.vibration
                          ? 'border-amber-500 bg-amber-950/60 text-amber-100'
                          : 'border-slate-700 bg-[#070a13] text-slate-400'
                      }`}
                    >
                      {gamepadCfg.vibration ? '已启用' : '已关闭'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between py-1 px-2 rounded-xs border border-slate-800 bg-[#070a13]">
                    <span>右摇杆 Y 轴反转</span>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        onUpdateConfig({
                          gamepadConfig: { ...gamepadCfg, invertY: !gamepadCfg.invertY },
                        })
                      }
                      className={`h-6 px-2.5 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                        gamepadCfg.invertY
                          ? 'border-amber-500 bg-amber-950/60 text-amber-100'
                          : 'border-slate-700 bg-[#070a13] text-slate-400'
                      }`}
                    >
                      {gamepadCfg.invertY ? '已反转' : '标准'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CATEGORY 4: MOUSE & TRACKPAD */}
          {activeCategory === 'mouse' && (
            <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-2.5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
                <span className="flex items-center gap-1.5 font-semibold text-white">
                  <MousePointer className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>鼠标与触控板适配 (Mouse & Trackpad)</span>
                </span>
              </div>
              <MouseHardwareTester mouseCfg={mouseCfg} />
              <div className="space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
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
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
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
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  <div className="flex items-center justify-between py-1 px-2 rounded-xs border border-slate-800 bg-[#070a13]">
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
                  <div className="flex items-center justify-between py-1 px-2 rounded-xs border border-slate-800 bg-[#070a13]">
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
                  <div className="flex items-center justify-between py-1 px-2 rounded-xs border border-slate-800 bg-[#070a13]">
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
                </div>
              </div>

              {/* Multi-Mode Custom Mouse Pointer & Style Customization */}
              {pointerPrefs && onUpdatePointerPrefs && (
                <div
                  data-testid="settings-pointer-style-section"
                  className="pt-3 border-t border-slate-800 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-semibold text-white">
                      <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>自定义鼠标指针样式与模式</span>
                    </span>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="settings-pointer-enabled-btn"
                      onClick={() => onUpdatePointerPrefs({ enabled: !pointerPrefs.enabled })}
                      className={`h-6 px-2.5 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                        pointerPrefs.enabled
                          ? 'border-cyan-500 bg-cyan-950/60 text-cyan-100'
                          : 'border-slate-700 bg-[#070a13] text-slate-400'
                      }`}
                    >
                      {pointerPrefs.enabled ? '自定义已启用' : '浏览器原生'}
                    </button>
                  </div>

                  {/* 6 Visual UI Cursor Style Cards with live SVG previews */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] text-slate-400">
                      UI 光标外观样式（6 种自定义风格，实时预览）
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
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
                            className={`p-2 rounded-xs border text-left flex flex-col gap-1.5 cursor-pointer transition-colors ${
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
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10.5px]">
                    <label className="flex items-center justify-between px-2 py-1.5 rounded-xs border border-slate-800 bg-[#080c15] cursor-pointer">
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
                    <label className="flex items-center justify-between px-2 py-1.5 rounded-xs border border-slate-800 bg-[#080c15] cursor-pointer">
                      <span>点击波纹脉冲反馈</span>
                      <input
                        type="checkbox"
                        checked={pointerPrefs.clickRipple}
                        onChange={(e) => onUpdatePointerPrefs({ clickRipple: e.target.checked })}
                        className="accent-cyan-400"
                      />
                    </label>
                    <label className="flex items-center justify-between px-2 py-1.5 rounded-xs border border-slate-800 bg-[#080c15] cursor-pointer">
                      <span>显示分类彩色外弧</span>
                      <input
                        type="checkbox"
                        checked={pointerPrefs.showTagArcs}
                        onChange={(e) => onUpdatePointerPrefs({ showTagArcs: e.target.checked })}
                        className="accent-cyan-400"
                      />
                    </label>
                    <label className="flex items-center justify-between px-2 py-1.5 rounded-xs border border-slate-800 bg-[#080c15] cursor-pointer">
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
            <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-2.5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
                <span className="flex items-center gap-1.5 font-semibold text-white">
                  <Smartphone className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span>触屏虚拟按键与多点测试 (On-Screen Touch)</span>
                </span>
              </div>
              <TouchHardwareTester touchCfg={touchCfg} />
              <div className="space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  <div className="flex items-center justify-between py-1 px-2 rounded-xs border border-slate-800 bg-[#070a13]">
                    <span>显示屏幕虚拟摇杆与按钮</span>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        onUpdateConfig({
                          touchOverlayConfig: { ...touchCfg, showVirtualPad: !touchCfg.showVirtualPad },
                        })
                      }
                      className={`h-6 px-2.5 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                        touchCfg.showVirtualPad
                          ? 'border-purple-500 bg-purple-950/60 text-purple-100'
                          : 'border-slate-700 bg-[#070a13] text-slate-400'
                      }`}
                    >
                      {touchCfg.showVirtualPad ? '显示' : '隐藏'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between py-1 px-2 rounded-xs border border-slate-800 bg-[#070a13]">
                    <span>触觉振动反馈 (Haptics)</span>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        onUpdateConfig({
                          touchOverlayConfig: { ...touchCfg, hapticFeedback: !touchCfg.hapticFeedback },
                        })
                      }
                      className={`h-6 px-2.5 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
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
            <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-2.5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
                <span className="flex items-center gap-1.5 font-semibold text-white">
                  <PenTool className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                  <span>触控笔与压感手写适配 (Stylus & Pen)</span>
                </span>
              </div>
              <StylusHardwareTester
                pressureSensitivity={stylusCfg.pressureSensitivity}
                palmRejection={stylusCfg.palmRejection}
              />
              <div className="space-y-2.5">
                <div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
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
                <div className="flex items-center justify-between py-1">
                  <span>防误触掌托过滤 (Palm Rejection)</span>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() =>
                      onUpdateConfig({
                        stylusConfig: { ...stylusCfg, palmRejection: !stylusCfg.palmRejection },
                      })
                    }
                    className={`h-6 px-3 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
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
            <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-2.5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
                <span className="flex items-center gap-1.5 font-semibold text-white">
                  <Tv className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>电视盒子与遥控器适配 (Remote Control)</span>
                </span>
              </div>
              <RemoteHardwareTester remoteCfg={remoteCfg} />
              <div className="space-y-2.5">
                <div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  <div className="flex items-center justify-between py-1 px-2 rounded-xs border border-slate-800 bg-[#070a13]">
                    <span>空间焦点高亮环</span>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        onUpdateConfig({
                          remoteConfig: { ...remoteCfg, focusRing: !remoteCfg.focusRing },
                        })
                      }
                      className={`h-6 px-2.5 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                        remoteCfg.focusRing
                          ? 'border-indigo-500 bg-indigo-950/60 text-indigo-100'
                          : 'border-slate-700 bg-[#070a13] text-slate-400'
                      }`}
                    >
                      {remoteCfg.focusRing ? '已启用' : '关闭'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between py-1 px-2 rounded-xs border border-slate-800 bg-[#070a13]">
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
                      className={`h-6 px-2.5 rounded-xs border text-[10px] font-mono-tabular cursor-pointer ${
                        remoteCfg.autoHideTouchOnRemote
                          ? 'border-indigo-500 bg-indigo-950/60 text-indigo-100'
                          : 'border-slate-700 bg-[#070a13] text-slate-400'
                      }`}
                    >
                      {remoteCfg.autoHideTouchOnRemote ? '自动隐藏' : '保持'}
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between py-1 px-2 rounded-xs border border-slate-800 bg-[#070a13]">
                  <span>长按 OK 确认键快捷动作</span>
                  <select
                    value={remoteCfg.okLongPressAction}
                    onChange={(e) =>
                      onUpdateConfig({
                        remoteConfig: {
                          ...remoteCfg,
                          okLongPressAction: e.target.value as 'menu' | 'radial' | 'inspect' | 'none',
                        },
                      })
                    }
                    className="h-6 px-2 rounded-xs border border-slate-700 bg-[#0c111d] text-[10px] text-indigo-200"
                  >
                    <option value="menu">呼出主菜单</option>
                    <option value="radial">呼出环形轮盘</option>
                    <option value="inspect">开启物理探针</option>
                    <option value="none">无动作</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* CATEGORY 8: ENGINE & RENDER QUALITY */}
          {activeCategory === 'engine' && (
            <div className="space-y-3">
              <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-2.5 space-y-2">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
                  <span className="flex items-center gap-1.5 font-semibold text-white">
                    <UserCheck className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span>角色多尺度比例标定</span>
                  </span>
                  <span className="font-mono-tabular text-[10.5px] text-cyan-300 font-semibold">
                    {formatPlayerScaleLabel(config.playerScale)}×
                  </span>
                </div>
                <div className="space-y-1.5">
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
            </div>
          )}
        </PagedScrollContainer>
      </div>
    </section>
  );
};
