import { db } from '../../firebase';
import { doc, getDoc } from 'firebase/firestore';
import pkg from '../../package.json';

export const APP_VERSION: string =
  (typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : pkg.version) || '1.1.4';

declare const __APP_VERSION__: string | undefined;

export const DISMISSED_UPDATE_KEY = 'dour_dismissed_update_version';
export const DEFAULT_PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=com.solonovate.dour';

export interface RemoteAppConfig {
  min_version: string;
  latest_version: string;
  android_store_url?: string;
  message_fa?: string;
  message_en?: string;
}

export type UpdateStatus = 'up_to_date' | 'optional_update' | 'force_update';

export interface VersionCheckResult {
  status: UpdateStatus;
  currentVersion: string;
  minVersion: string;
  latestVersion: string;
  storeUrl: string;
  messageFa?: string;
  messageEn?: string;
}

/**
 * Compares two semver strings (e.g., "1.1.4" vs "1.2.0").
 * Returns -1 if a < b, 0 if a === b, 1 if a > b.
 */
export function compareSemver(a: string, b: string): number {
  const parse = (v: string) =>
    String(v || '0.0.0')
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .map((n) => {
        const parsed = parseInt(n, 10);
        return Number.isFinite(parsed) ? parsed : 0;
      });

  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(pa.length, pb.length, 3);

  for (let i = 0; i < len; i++) {
    const na = pa[i] || 0;
    const nb = pb[i] || 0;
    if (na < nb) return -1;
    if (na > nb) return 1;
  }
  return 0;
}

export function evaluateVersionStatus(
  currentVersion: string,
  config: RemoteAppConfig
): VersionCheckResult {
  const minVersion = config.min_version || '0.0.0';
  const latestVersion = config.latest_version || currentVersion;

  let status: UpdateStatus = 'up_to_date';
  if (compareSemver(currentVersion, minVersion) < 0) {
    status = 'force_update';
  } else if (compareSemver(currentVersion, latestVersion) < 0) {
    status = 'optional_update';
  }

  return {
    status,
    currentVersion,
    minVersion,
    latestVersion,
    storeUrl: config.android_store_url || DEFAULT_PLAY_STORE_URL,
    messageFa: config.message_fa,
    messageEn: config.message_en,
  };
}

export function isUpdateDismissed(latestVersion: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(DISMISSED_UPDATE_KEY) === latestVersion;
  } catch {
    return false;
  }
}

export function dismissOptionalUpdate(latestVersion: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DISMISSED_UPDATE_KEY, latestVersion);
  } catch {
    // ignore
  }
}

export async function checkAppVersion(
  currentVersion: string = APP_VERSION
): Promise<VersionCheckResult | null> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }
  try {
    const ref = doc(db, 'settings', 'app_config');
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const data = snap.data() as Partial<RemoteAppConfig>;
    if (!data || (!data.min_version && !data.latest_version)) return null;
    return evaluateVersionStatus(currentVersion, {
      min_version: data.min_version || '0.0.0',
      latest_version: data.latest_version || currentVersion,
      android_store_url: data.android_store_url,
      message_fa: data.message_fa,
      message_en: data.message_en,
    });
  } catch (err) {
    console.warn('Remote version check skipped (offline or unavailable):', err);
    return null;
  }
}
