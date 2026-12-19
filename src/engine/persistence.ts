import { BrowserAdaptConfig } from './browserAdapt';
import { GyroscopeStyleId } from './cameraMath';
import { clampCompoundEyeConfig, CompoundEyeConfig } from './compoundEye';
import { CoordSystemId } from './coordinates';
import { FluidSnapshot } from './fluidSim';
import { PlayerLocomotionMode, UiLayoutMode } from './locomotion';
import { SimulationSubsystemsConfig } from './perfMonitor';
import {
  BlockyRenderAlgorithm,
  FluidRenderStyle,
  SmoothMeshAlgorithm,
} from './renderStyle';
import { encodeSeedCode, PlanetSeedConfig, VoxelPlanetSnapshot } from './voxelPlanet';
import { PlanetaryLifecycleState } from './planetaryLifecycle';
import {
  GamepadAdaptationConfig,
  MouseAdaptationConfig,
  RemoteAdaptationConfig,
  resolveGamepadConfig,
  resolveKeyBindings,
  resolveMouseConfig,
  resolveRemoteConfig,
  resolveTouchConfig,
  TouchAdaptationConfig,
} from './inputDevices';

const DB_NAME = 'TerraSphereDB';
const DB_VERSION = 2;
const STORE_NAME = 'planet_saves';
const STORE_META_NAME = 'planet_save_meta';
const PREFS_KEY = 'terrasphere_prefs_v1';
export const AUTOSAVE_SLOT_ID = '__autosave__';
export const HANDOFF_SLOT_PREFIX = '__handoff__';

export interface PlanetSavePayload {
  id: string;
  name: string;
  updatedAt: number;
  planet: VoxelPlanetSnapshot;
  fluid: FluidSnapshot;
  playerPos: [number, number, number];
  playerFwd: [number, number, number];
  gravityScale: number;
  sunElevationDeg: number;
  sunAzimuthDeg: number;
  lifecycle?: PlanetaryLifecycleState;
}

export interface PlanetSaveSummary {
  id: string;
  name: string;
  updatedAt: number;
  seed: number;
  radius: number;
  waterParticles: number;
  isAutosave: boolean;
}

export function extractSaveSummary(s: PlanetSavePayload): PlanetSaveSummary {
  return {
    id: s.id,
    name: s.name,
    updatedAt: s.updatedAt,
    seed: s.planet.seedConfig.seed,
    radius: s.planet.seedConfig.radius,
    waterParticles: s.fluid.activeCount,
    isAutosave: s.id === AUTOSAVE_SLOT_ID,
  };
}

export function upsertSaveSummaryInList(
  prev: PlanetSaveSummary[],
  summary: PlanetSaveSummary,
): PlanetSaveSummary[] {
  if (summary.id.startsWith(HANDOFF_SLOT_PREFIX)) {
    return prev;
  }
  const filtered = prev.filter((item) => item.id !== summary.id);
  filtered.push(summary);
  filtered.sort((a, b) => b.updatedAt - a.updatedAt);
  return filtered;
}

export function computeAutosaveStateKey(params: {
  seed: number;
  voxelRevision: number;
  waterCount: number;
  gravityScale: number;
  sunElevationDeg: number;
  sunAzimuthDeg: number;
  playerPos: readonly [number, number, number];
}): string {
  const px = Math.round(params.playerPos[0] * 10);
  const py = Math.round(params.playerPos[1] * 10);
  const pz = Math.round(params.playerPos[2] * 10);
  return `${params.seed}|${params.voxelRevision}|${params.waterCount}|${params.gravityScale.toFixed(2)}|${Math.round(params.sunElevationDeg)}|${Math.round(params.sunAzimuthDeg)}|${px},${py},${pz}`;
}

export type UiButtonDisplayMode = 'both' | 'icon_only' | 'text_only';

export interface ButtonDisplayModeMeta {
  readonly id: UiButtonDisplayMode;
  readonly label: string;
  readonly shortLabel: string;
  readonly desc: string;
}

export const UI_BUTTON_DISPLAY_MODES: ReadonlyArray<ButtonDisplayModeMeta> = [
  {
    id: 'icon_only',
    label: '仅显示图标',
    shortLabel: '仅图标',
    desc: '按钮仅显示图标，极限节省工具栏与顶栏空间 [F8]',
  },
  {
    id: 'text_only',
    label: '仅显示文字',
    shortLabel: '仅文字',
    desc: '按钮仅显示文字标签，隐藏按钮图标 [F8]',
  },
  {
    id: 'both',
    label: '都显示',
    shortLabel: '都显示',
    desc: '按钮同时显示图标与文字标签 [F8]',
  },
];

export function resolveUiButtonDisplayMode(
  mode?: unknown,
  legacyIconOnly?: boolean,
): UiButtonDisplayMode {
  if (mode === 'both' || mode === 'icon_only' || mode === 'text_only') {
    return mode;
  }
  return legacyIconOnly ? 'icon_only' : 'both';
}

export function nextUiButtonDisplayMode(mode: UiButtonDisplayMode): UiButtonDisplayMode {
  if (mode === 'both') return 'icon_only';
  if (mode === 'icon_only') return 'text_only';
  return 'both';
}

export type UiIconStyle = 'outline' | 'square_solid';

export interface IconStyleMeta {
  readonly id: UiIconStyle;
  readonly label: string;
  readonly shortLabel: string;
  readonly desc: string;
}

export const UI_ICON_STYLES: ReadonlyArray<IconStyleMeta> = [
  {
    id: 'outline',
    label: '经典线框图标',
    shortLabel: '线框',
    desc: '经典精细矢量线框图标，保留内部通透层次',
  },
  {
    id: 'square_solid',
    label: '方形实心图标',
    shortLabel: '方实',
    desc: '高对比实心方块图标，边缘完全适配按钮尺寸',
  },
];

export function resolveUiIconStyle(style?: unknown): UiIconStyle {
  return style === 'square_solid' ? 'square_solid' : 'outline';
}

export function nextUiIconStyle(style: UiIconStyle): UiIconStyle {
  return style === 'square_solid' ? 'outline' : 'square_solid';
}

let currentUiIconStyle: UiIconStyle = 'outline';
const uiIconStyleListeners = new Set<() => void>();

export function getCurrentUiIconStyle(): UiIconStyle {
  return currentUiIconStyle;
}

export function setCurrentUiIconStyle(style: UiIconStyle): void {
  const resolved = resolveUiIconStyle(style);
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.dataset.tsIconStyle = resolved;
  }
  if (currentUiIconStyle === resolved) return;
  currentUiIconStyle = resolved;
  uiIconStyleListeners.forEach((fn) => fn());
}

export function subscribeUiIconStyle(listener: () => void): () => void {
  uiIconStyleListeners.add(listener);
  return () => {
    uiIconStyleListeners.delete(listener);
  };
}

export interface StoredUserPrefs {
  autoSaveEnabled: boolean;
  gravityScale?: number;
  sunElevationDeg?: number;
  sunAzimuthDeg?: number;
  lodMode?: 'auto' | 0 | 1 | 2;
  lod0Dist?: number;
  lod1Dist?: number;
  touchEnabled?: boolean;
  perspectiveFov?: number;
  playerScale?: number;
  coordSystem?: CoordSystemId;
  mouseSensitivity?: number;
  detailJoystickSensitivity?: number;
  cameraDamping?: number;
  fpsSpeedMult?: number;
  horizonStreamBudget?: number;
  voxelEdges?: boolean;
  showCoordGrid?: boolean;
  showGravityVectors?: boolean;
  muted?: boolean;
  leftDockOpen?: boolean;
  leftPaletteWidthPx?: number;
  mobileLeftPaneWidthPx?: number;
  bottomDockOpen?: boolean;
  workspaceDensity?: 'compact' | 'standard';
  uiLayoutMode?: UiLayoutMode;
  locomotionMode?: PlayerLocomotionMode;
  iconOnlyMode?: boolean;
  buttonDisplayMode?: UiButtonDisplayMode;
  iconStyle?: UiIconStyle;
  orbitCameraUnlocked?: boolean;
  smartCameraEnabled?: boolean;
  showGyroscopeHud?: boolean;
  gyroscopeStyle?: GyroscopeStyleId;
  gyroMinimalMode?: boolean;
  gyroHudOffset?: { x: number; y: number } | null;
  simSubsystems?: Partial<SimulationSubsystemsConfig>;
  browserAdapt?: Partial<BrowserAdaptConfig>;
  terrainRenderMode?: 'smooth' | 'blocky';
  smoothMeshAlgorithm?: SmoothMeshAlgorithm;
  blockyRenderAlgorithm?: BlockyRenderAlgorithm;
  fluidRenderStyle?: FluidRenderStyle;
  fluidSmoothScale?: number;
  renderResolutionScale?: number;
  adaptiveResolutionEnabled?: boolean;
  ddaMaxSteps?: number;
  ddaDensityThreshold?: number;
  voxelEdgeWidth?: number;
  surfaceNetsRelaxation?: number;
  isoSurfaceLevel?: number;
  ssfrBlurRadius?: number;
  metaballIsoLevel?: number;
  compoundEye?: CompoundEyeConfig;
  keyBindings?: Record<string, string>;
  gamepadConfig?: GamepadAdaptationConfig;
  mouseConfig?: MouseAdaptationConfig;
  touchOverlayConfig?: TouchAdaptationConfig;
  stylusConfig?: { pressureSensitivity: number; palmRejection: boolean };
  remoteConfig?: RemoteAdaptationConfig;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META_NAME)) {
        db.createObjectStore(STORE_META_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function savePlanetToDb(payload: PlanetSavePayload): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const hasMeta = db.objectStoreNames.contains(STORE_META_NAME);
      const stores = hasMeta ? [STORE_NAME, STORE_META_NAME] : [STORE_NAME];
      const tx = db.transaction(stores, 'readwrite');
      tx.objectStore(STORE_NAME).put(payload);
      if (hasMeta && !payload.id.startsWith(HANDOFF_SLOT_PREFIX)) {
        tx.objectStore(STORE_META_NAME).put(extractSaveSummary(payload));
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Save transaction failed'));
    });
  } finally {
    db.close();
  }
}

export async function loadPlanetFromDb(
  id: string,
): Promise<PlanetSavePayload | null> {
  try {
    const db = await openDb();
    try {
      return await new Promise<PlanetSavePayload | null>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(id);
        req.onsuccess = () => resolve((req.result as PlanetSavePayload) ?? null);
        req.onerror = () => reject(req.error);
      });
    } finally {
      db.close();
    }
  } catch {
    return null;
  }
}

export async function listPlanetSavesFromDb(): Promise<PlanetSaveSummary[]> {
  try {
    const db = await openDb();
    try {
      const hasMeta = db.objectStoreNames.contains(STORE_META_NAME);
      if (hasMeta) {
        const metaRows = await new Promise<PlanetSaveSummary[]>((resolve, reject) => {
          const tx = db.transaction(STORE_META_NAME, 'readonly');
          const req = tx.objectStore(STORE_META_NAME).getAll();
          req.onsuccess = () => resolve((req.result as PlanetSaveSummary[]) ?? []);
          req.onerror = () => reject(req.error);
        });
        if (metaRows.length > 0) {
          return metaRows
            .filter((s) => !s.id.startsWith(HANDOFF_SLOT_PREFIX))
            .sort((a, b) => b.updatedAt - a.updatedAt);
        }
      }

      // One-time cursor migration when legacy v1 records exist without metadata entries
      const summaries: PlanetSaveSummary[] = [];
      await new Promise<void>((resolve, reject) => {
        const stores = hasMeta ? [STORE_NAME, STORE_META_NAME] : [STORE_NAME];
        const tx = db.transaction(stores, hasMeta ? 'readwrite' : 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const metaStore = hasMeta ? tx.objectStore(STORE_META_NAME) : null;
        const req = store.openCursor();
        req.onsuccess = () => {
          const cursor = req.result;
          if (!cursor) return;
          const val = cursor.value as PlanetSavePayload | undefined;
          if (val && !val.id.startsWith(HANDOFF_SLOT_PREFIX)) {
            const sum = extractSaveSummary(val);
            summaries.push(sum);
            metaStore?.put(sum);
          }
          cursor.continue();
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      return summaries.sort((a, b) => b.updatedAt - a.updatedAt);
    } finally {
      db.close();
    }
  } catch {
    return [];
  }
}

export async function deletePlanetSaveFromDb(id: string): Promise<void> {
  try {
    const db = await openDb();
    try {
      await new Promise<void>((resolve, reject) => {
        const hasMeta = db.objectStoreNames.contains(STORE_META_NAME);
        const stores = hasMeta ? [STORE_NAME, STORE_META_NAME] : [STORE_NAME];
        const tx = db.transaction(stores, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        if (hasMeta) {
          tx.objectStore(STORE_META_NAME).delete(id);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } finally {
      db.close();
    }
  } catch {
    // Ignore when IndexedDB unavailable
  }
}

export function loadStoredPrefs(): StoredUserPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { autoSaveEnabled: true };
    const parsed = JSON.parse(raw) as Partial<StoredUserPrefs>;
    return {
      autoSaveEnabled: parsed.autoSaveEnabled ?? true,
      gravityScale: parsed.gravityScale,
      sunElevationDeg: parsed.sunElevationDeg,
      sunAzimuthDeg: parsed.sunAzimuthDeg,
      lodMode: parsed.lodMode,
      lod0Dist: parsed.lod0Dist,
      lod1Dist: parsed.lod1Dist,
      touchEnabled: parsed.touchEnabled,
      perspectiveFov: parsed.perspectiveFov,
      playerScale: parsed.playerScale,
      coordSystem: parsed.coordSystem,
      mouseSensitivity: parsed.mouseSensitivity,
      detailJoystickSensitivity: parsed.detailJoystickSensitivity,
      cameraDamping: parsed.cameraDamping,
      fpsSpeedMult: parsed.fpsSpeedMult,
      horizonStreamBudget: parsed.horizonStreamBudget,
      voxelEdges: parsed.voxelEdges,
      showCoordGrid: parsed.showCoordGrid,
      showGravityVectors: parsed.showGravityVectors,
      muted: parsed.muted,
      leftDockOpen: parsed.leftDockOpen,
      leftPaletteWidthPx: parsed.leftPaletteWidthPx,
      mobileLeftPaneWidthPx: parsed.mobileLeftPaneWidthPx,
      bottomDockOpen: parsed.bottomDockOpen,
      workspaceDensity: parsed.workspaceDensity,
      uiLayoutMode: parsed.uiLayoutMode,
      locomotionMode: parsed.locomotionMode,
      iconOnlyMode: parsed.iconOnlyMode,
      buttonDisplayMode: resolveUiButtonDisplayMode(parsed.buttonDisplayMode, parsed.iconOnlyMode),
      iconStyle: resolveUiIconStyle(parsed.iconStyle),
      orbitCameraUnlocked: parsed.orbitCameraUnlocked,
      smartCameraEnabled: parsed.smartCameraEnabled,
      showGyroscopeHud: parsed.showGyroscopeHud,
      gyroscopeStyle: parsed.gyroscopeStyle,
      gyroMinimalMode: parsed.gyroMinimalMode,
      gyroHudOffset:
        parsed.gyroHudOffset &&
        typeof parsed.gyroHudOffset.x === 'number' &&
        Number.isFinite(parsed.gyroHudOffset.x) &&
        typeof parsed.gyroHudOffset.y === 'number' &&
        Number.isFinite(parsed.gyroHudOffset.y)
          ? { x: Math.round(parsed.gyroHudOffset.x), y: Math.round(parsed.gyroHudOffset.y) }
          : null,
      simSubsystems: parsed.simSubsystems,
      browserAdapt: parsed.browserAdapt,
      terrainRenderMode: parsed.terrainRenderMode,
      smoothMeshAlgorithm: parsed.smoothMeshAlgorithm,
      blockyRenderAlgorithm: parsed.blockyRenderAlgorithm,
      fluidRenderStyle: parsed.fluidRenderStyle,
      fluidSmoothScale: parsed.fluidSmoothScale,
      renderResolutionScale: parsed.renderResolutionScale,
      adaptiveResolutionEnabled: parsed.adaptiveResolutionEnabled,
      ddaMaxSteps: parsed.ddaMaxSteps,
      ddaDensityThreshold: parsed.ddaDensityThreshold,
      voxelEdgeWidth: parsed.voxelEdgeWidth,
      surfaceNetsRelaxation: parsed.surfaceNetsRelaxation,
      isoSurfaceLevel: parsed.isoSurfaceLevel,
      ssfrBlurRadius: parsed.ssfrBlurRadius,
      metaballIsoLevel: parsed.metaballIsoLevel,
      compoundEye: parsed.compoundEye ? clampCompoundEyeConfig(parsed.compoundEye) : undefined,
      keyBindings: parsed.keyBindings ? resolveKeyBindings(parsed.keyBindings) : undefined,
      gamepadConfig: parsed.gamepadConfig ? resolveGamepadConfig(parsed.gamepadConfig) : undefined,
      mouseConfig: parsed.mouseConfig ? resolveMouseConfig(parsed.mouseConfig) : undefined,
      touchOverlayConfig: parsed.touchOverlayConfig ? resolveTouchConfig(parsed.touchOverlayConfig) : undefined,
      stylusConfig: parsed.stylusConfig
        ? {
            pressureSensitivity: Math.max(0.2, Math.min(2.5, Number(parsed.stylusConfig.pressureSensitivity ?? 1.0))),
            palmRejection: parsed.stylusConfig.palmRejection ?? true,
          }
        : undefined,
      remoteConfig: parsed.remoteConfig ? resolveRemoteConfig(parsed.remoteConfig) : undefined,
    };
  } catch {
    return { autoSaveEnabled: true };
  }
}

export function saveStoredPrefs(prefs: StoredUserPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStoredPrefs(): void {
  try {
    localStorage.removeItem(PREFS_KEY);
  } catch {
    // Ignore
  }
}

export function formatSeedSummary(cfg: PlanetSeedConfig): string {
  return `#${cfg.seed} · R=${cfg.radius}m · 坑=${cfg.craterCount} · 水=${Math.round(cfg.waterFill * 100)}%`;
}

export function buildNewTabLaunchUrl(
  seedCfg: PlanetSeedConfig,
  slotId?: string,
): string {
  if (typeof window === 'undefined') return '?autostart=1';
  const url = new URL(window.location.href);
  url.searchParams.set('seed', encodeSeedCode(seedCfg));
  url.searchParams.set('autostart', '1');
  if (slotId) {
    url.searchParams.set('slot', slotId);
  }
  return url.toString();
}
