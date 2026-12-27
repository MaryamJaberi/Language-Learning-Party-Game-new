import { addDoc, collection, doc, getDocs, limit, orderBy, query, setDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { detectPlatformInfo, trackEvent } from './telemetryService';

export type BugSource =
  | 'react_boundary'
  | 'chunk_load'
  | 'window_error'
  | 'unhandled_promise'
  | 'android_webview';

export interface BugReportRecord {
  fingerprint: string;
  source: BugSource;
  screen: string;
  message: string;
  stack: string;
  platform: 'android' | 'pwa' | 'web';
  storeChannel: 'play' | 'bazaar' | 'myket' | 'web';
  appVersion: string;
  createdAt: string;
}

export interface GroupedBugItem {
  fingerprint: string;
  source: BugSource;
  screen: string;
  message: string;
  stack: string;
  occurrences: number;
  platforms: string[];
  storeChannels: string[];
  lastSeenAt: string;
  status: 'open' | 'fixed';
  fixedAt?: string;
}

const LOCAL_BUGS_KEY = 'dor_bug_reports_local_v1';
const LOCAL_RESOLVED_KEY = 'dor_bug_resolutions_local_v1';
const APP_VERSION = '1.2.0';
const MAX_LOCAL_BUGS = 100;

function isJsdomEnv(): boolean {
  return typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '');
}

/** Stable short fingerprint so identical crashes from many users group into 1 bug backlog item. */
export function computeBugFingerprint(source: BugSource, screen: string, message: string): string {
  const normalized = `${source}|${(screen || 'UNKNOWN').toUpperCase()}|${String(message || '')
    .replace(/https?:\/\/\S+/g, '<url>')
    .replace(/[a-f0-9]{6,}/gi, '<hash>')
    .replace(/\d+/g, '<n>')
    .trim()
    .slice(0, 120)}`;

  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `bug_${(hash >>> 0).toString(36)}`;
}

export function reportBug(input: {
  source: BugSource;
  screen: string;
  message: string;
  stack?: string;
}): BugReportRecord {
  const { platform, storeChannel } = detectPlatformInfo();
  const cleanMsg = String(input.message || 'Unknown error').trim().slice(0, 240);
  const cleanScreen = String(input.screen || 'INTRO').trim().slice(0, 48);
  const cleanStack = String(input.stack || '').trim().slice(0, 600);
  const fingerprint = computeBugFingerprint(input.source, cleanScreen, cleanMsg);

  const record: BugReportRecord = {
    fingerprint,
    source: input.source,
    screen: cleanScreen,
    message: cleanMsg,
    stack: cleanStack,
    platform,
    storeChannel,
    appVersion: APP_VERSION,
    createdAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(LOCAL_BUGS_KEY);
      const list: BugReportRecord[] = raw ? JSON.parse(raw) : [];
      list.push(record);
      if (list.length > MAX_LOCAL_BUGS) {
        list.splice(0, list.length - MAX_LOCAL_BUGS);
      }
      localStorage.setItem(LOCAL_BUGS_KEY, JSON.stringify(list));
    } catch {}
  }

  trackEvent('js_error', {
    screen: cleanScreen,
    meta: { source: input.source, fingerprint, message: cleanMsg.slice(0, 100) },
  });

  if (!isJsdomEnv()) {
    addDoc(collection(db, 'bug_reports'), record).catch(() => {
      // Offline — safely stored locally
    });
  }

  return record;
}

export function groupBugReports(
  reports: BugReportRecord[],
  resolvedMap: Record<string, { fixedAt: string }>
): GroupedBugItem[] {
  const byFp = new Map<string, GroupedBugItem>();

  for (const r of reports) {
    const existing = byFp.get(r.fingerprint);
    if (!existing) {
      const res = resolvedMap[r.fingerprint];
      const isFixed = Boolean(res && res.fixedAt >= r.createdAt);
      byFp.set(r.fingerprint, {
        fingerprint: r.fingerprint,
        source: r.source,
        screen: r.screen,
        message: r.message,
        stack: r.stack,
        occurrences: 1,
        platforms: [r.platform],
        storeChannels: [r.storeChannel],
        lastSeenAt: r.createdAt,
        status: isFixed ? 'fixed' : 'open',
        fixedAt: res?.fixedAt,
      });
    } else {
      existing.occurrences += 1;
      if (!existing.platforms.includes(r.platform)) existing.platforms.push(r.platform);
      if (!existing.storeChannels.includes(r.storeChannel)) existing.storeChannels.push(r.storeChannel);
      if (r.createdAt > existing.lastSeenAt) {
        existing.lastSeenAt = r.createdAt;
        // Re-open automatically if the same bug re-occurs AFTER it was marked fixed!
        const res = resolvedMap[r.fingerprint];
        if (!res || r.createdAt > res.fixedAt) {
          existing.status = 'open';
        }
      }
    }
  }

  return Array.from(byFp.values()).sort((a, b) => {
    if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
    return b.occurrences - a.occurrences || b.lastSeenAt.localeCompare(a.lastSeenAt);
  });
}

export async function fetchBugInventory(): Promise<{
  items: GroupedBugItem[];
  openCount: number;
  source: 'cloud' | 'local';
}> {
  let localReports: BugReportRecord[] = [];
  let localResolved: Record<string, { fixedAt: string }> = {};
  if (typeof window !== 'undefined') {
    try {
      localReports = JSON.parse(localStorage.getItem(LOCAL_BUGS_KEY) || '[]');
      localResolved = JSON.parse(localStorage.getItem(LOCAL_RESOLVED_KEY) || '{}');
    } catch {}
  }

  if (isJsdomEnv()) {
    const items = groupBugReports(localReports, localResolved);
    return { items, openCount: items.filter((i) => i.status === 'open').length, source: 'local' };
  }

  try {
    const [repSnap, resSnap] = await Promise.all([
      getDocs(query(collection(db, 'bug_reports'), orderBy('createdAt', 'desc'), limit(250))),
      getDocs(query(collection(db, 'bug_resolutions'), limit(250))),
    ]);
    const reports = repSnap.docs.map((d) => d.data() as BugReportRecord);
    const resolvedMap: Record<string, { fixedAt: string }> = { ...localResolved };
    for (const d of resSnap.docs) {
      const data = d.data() as { fixedAt?: string };
      if (data?.fixedAt) resolvedMap[d.id] = { fixedAt: data.fixedAt };
    }
    const merged = reports.length > 0 ? reports : localReports;
    const items = groupBugReports(merged, resolvedMap);
    return {
      items,
      openCount: items.filter((i) => i.status === 'open').length,
      source: reports.length > 0 ? 'cloud' : 'local',
    };
  } catch {
    const items = groupBugReports(localReports, localResolved);
    return { items, openCount: items.filter((i) => i.status === 'open').length, source: 'local' };
  }
}

export async function markBugFixed(fingerprint: string, note = ''): Promise<void> {
  const fixedAt = new Date().toISOString();
  if (typeof window !== 'undefined') {
    try {
      const curr = JSON.parse(localStorage.getItem(LOCAL_RESOLVED_KEY) || '{}');
      curr[fingerprint] = { fixedAt, note };
      localStorage.setItem(LOCAL_RESOLVED_KEY, JSON.stringify(curr));
    } catch {}
  }
  if (!isJsdomEnv()) {
    try {
      await setDoc(doc(db, 'bug_resolutions', fingerprint), { fixedAt, note }, { merge: true });
    } catch {}
  }
}
