import { registerSW } from 'virtual:pwa-register';
import {
  AppVersionInfo,
  CURRENT_VERSION_INFO,
  evaluateVersionComparison,
  parseRemoteVersionInfo,
} from '../engine/appVersion';

export type UpdateCheckStatus =
  | 'idle'
  | 'checking'
  | 'up-to-date'
  | 'update-available'
  | 'offline'
  | 'error';

export interface SwUpdateSnapshot {
  current: AppVersionInfo;
  remote: AppVersionInfo | null;
  status: UpdateCheckStatus;
  statusText: string;
  needRefresh: boolean;
  offlineReady: boolean;
  swRegistered: boolean;
  lastCheckedAt: number | null;
}

const listeners = new Set<() => void>();
let initialized = false;
let registrationRef: ServiceWorkerRegistration | undefined;
let updateSwFn: ((reloadPage?: boolean) => Promise<void>) | null = null;

let snapshot: SwUpdateSnapshot = {
  current: CURRENT_VERSION_INFO,
  remote: null,
  status: 'idle',
  statusText: `当前版本 v${CURRENT_VERSION_INFO.version}`,
  needRefresh: false,
  offlineReady: false,
  swRegistered: false,
  lastCheckedAt: null,
};

function notify() {
  for (const l of listeners) l();
}

function patchSnapshot(partial: Partial<SwUpdateSnapshot>) {
  snapshot = { ...snapshot, ...partial };
  notify();
}

export function getSwUpdateSnapshot(): SwUpdateSnapshot {
  return snapshot;
}

export function subscribeSwUpdate(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function initPwaServiceWorker(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  if (!('serviceWorker' in navigator)) return;

  try {
    updateSwFn = registerSW({
      immediate: true,
      onNeedRefresh() {
        patchSnapshot({
          needRefresh: true,
          status: 'update-available',
          statusText: '发现新版本并已就绪，点击立即更新生效',
        });
      },
      onOfflineReady() {
        patchSnapshot({
          offlineReady: true,
          swRegistered: true,
        });
      },
      onRegisteredSW(_swUrl, registration) {
        registrationRef = registration;
        patchSnapshot({
          swRegistered: Boolean(registration),
          needRefresh: Boolean(registration?.waiting),
          ...(registration?.waiting
            ? {
                status: 'update-available' as const,
                statusText: '检测到已缓存的新版本等待启用',
              }
            : {}),
        });
      },
      onRegisterError() {
        patchSnapshot({
          swRegistered: false,
        });
      },
    });
  } catch {
    // Graceful no-op if SW registration unsupported in sandboxed environment
  }
}

export async function checkForAppUpdatesManual(): Promise<SwUpdateSnapshot> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    patchSnapshot({
      status: 'offline',
      lastCheckedAt: Date.now(),
      statusText: '当前处于离线状态，联网后可检查最新版本',
    });
    return snapshot;
  }

  patchSnapshot({
    status: 'checking',
    statusText: '正在检查新版本与 Service Worker 缓存...',
  });

  try {
    if (registrationRef) {
      await registrationRef.update();
    } else if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        registrationRef = reg;
        await reg.update();
      }
    }
  } catch {
    // Continue to remote version.json manifest check even if SW update fails in preview
  }

  const swWaiting = Boolean(
    registrationRef?.waiting || registrationRef?.installing,
  );

  let remote: AppVersionInfo | null = null;
  let fetchError = false;
  try {
    const base = import.meta.env.BASE_URL || '/';
    const normBase = base.endsWith('/') ? base : `${base}/`;
    const res = await fetch(`${normBase}version.json?t=${Date.now()}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (res.ok) {
      const data: unknown = await res.json();
      remote = parseRemoteVersionInfo(data);
    } else {
      fetchError = true;
    }
  } catch {
    fetchError = true;
  }

  const evalResult = evaluateVersionComparison(
    CURRENT_VERSION_INFO,
    remote,
    swWaiting || snapshot.needRefresh,
  );

  if (evalResult.hasUpdate) {
    const verLabel = remote ? `v${remote.version}` : '新版本';
    patchSnapshot({
      remote,
      needRefresh: true,
      status: 'update-available',
      lastCheckedAt: Date.now(),
      statusText:
        evalResult.reason === 'sw-waiting'
          ? `新版本已下载就绪 (${verLabel})，点击立即更新重启`
          : `发现新版本 ${verLabel} (${remote?.buildId ?? ''})，点击更新重载`,
    });
    return snapshot;
  }

  if (fetchError && !registrationRef) {
    patchSnapshot({
      remote,
      status: 'error',
      lastCheckedAt: Date.now(),
      statusText: '暂无法连接版本清单，请确认网络后重试',
    });
    return snapshot;
  }

  patchSnapshot({
    remote,
    status: 'up-to-date',
    lastCheckedAt: Date.now(),
    statusText: `已是最新版本 v${CURRENT_VERSION_INFO.version} (${CURRENT_VERSION_INFO.buildId})`,
  });
  return snapshot;
}

export async function applyAppUpdateAndReload(): Promise<void> {
  try {
    if (updateSwFn) {
      await updateSwFn(true);
    } else if (registrationRef?.waiting) {
      registrationRef.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
  } catch {
    // Fallback to clean page reload
  }
  if (typeof window !== 'undefined') {
    const url = new URL(window.location.href);
    url.searchParams.set('_upd', String(Date.now()));
    window.location.replace(url.toString());
  }
}
