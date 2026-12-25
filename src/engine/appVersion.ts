export interface AppVersionInfo {
  version: string;
  buildId: string;
  buildTime: string;
}

export const DEFAULT_APP_VERSION = '0.1.5';

export const APP_VERSION: string =
  typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : DEFAULT_APP_VERSION;

export const APP_BUILD_ID: string =
  typeof __APP_BUILD_ID__ !== 'undefined'
    ? __APP_BUILD_ID__
    : `${DEFAULT_APP_VERSION}-local`;

export const APP_BUILD_TIME: string =
  typeof __APP_BUILD_TIME__ !== 'undefined'
    ? __APP_BUILD_TIME__
    : '2026-12-11T00:00:00.000Z';

export const CURRENT_VERSION_INFO: AppVersionInfo = {
  version: APP_VERSION,
  buildId: APP_BUILD_ID,
  buildTime: APP_BUILD_TIME,
};

/**
 * Computes the next sequential release version (e.g. "0.1.0" -> "0.1.1" -> "0.1.2" -> "0.1.3").
 */
export function getNextSequentialVersion(currentVersion: string): string {
  const parts = currentVersion
    .trim()
    .replace(/^v/i, '')
    .split('-')[0]
    .split('.')
    .map((n) => {
      const parsed = Number.parseInt(n, 10);
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    });
  const major = parts[0] ?? 0;
  const minor = parts[1] ?? 1;
  const patch = (parts[2] ?? 0) + 1;
  return `${major}.${minor}.${patch}`;
}

/**
 * Compares two semantic version strings (e.g. "2.12.1" vs "2.12.0").
 * Returns > 0 if a > b, < 0 if a < b, 0 if equal.
 */
export function compareSemver(a: string, b: string): number {
  const clean = (s: string) =>
    s
      .trim()
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .map((n) => {
        const parsed = Number.parseInt(n, 10);
        return Number.isFinite(parsed) ? parsed : 0;
      });
  const pa = clean(a);
  const pb = clean(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da !== db) return da - db;
  }
  return 0;
}

export function parseRemoteVersionInfo(
  raw: unknown,
): AppVersionInfo | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<AppVersionInfo>;
  if (typeof obj.version !== 'string' || !obj.version.trim()) return null;
  if (typeof obj.buildId !== 'string' || !obj.buildId.trim()) return null;
  return {
    version: obj.version.trim(),
    buildId: obj.buildId.trim(),
    buildTime:
      typeof obj.buildTime === 'string' && obj.buildTime.trim()
        ? obj.buildTime.trim()
        : '',
  };
}

export function evaluateVersionComparison(
  local: AppVersionInfo,
  remote: AppVersionInfo | null,
  swWaitingOrNeedRefresh: boolean,
): {
  hasUpdate: boolean;
  reason: 'sw-waiting' | 'newer-semver' | 'newer-build' | 'up-to-date';
} {
  if (swWaitingOrNeedRefresh) {
    return { hasUpdate: true, reason: 'sw-waiting' };
  }
  if (!remote) {
    return { hasUpdate: false, reason: 'up-to-date' };
  }
  const cmp = compareSemver(remote.version, local.version);
  if (cmp > 0) {
    return { hasUpdate: true, reason: 'newer-semver' };
  }
  if (cmp === 0 && remote.buildId !== local.buildId) {
    return { hasUpdate: true, reason: 'newer-build' };
  }
  return { hasUpdate: false, reason: 'up-to-date' };
}

export function formatShortBuildStamp(iso: string): string {
  if (!iso) return 'local';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${mm}-${dd} ${hh}:${min}`;
}
