import { addDoc, collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { db } from '../../firebase';

export type TelemetryEventName =
  | 'session_start'
  | 'screen_view'
  | 'feature_used'
  | 'story_open'
  | 'story_complete'
  | 'round_complete'
  | 'drop_off'
  | 'js_error'
  | 'user_feedback';

export interface TelemetryEventRecord {
  event: TelemetryEventName;
  sessionId: string;
  platform: 'android' | 'pwa' | 'web';
  storeChannel: 'play' | 'bazaar' | 'myket' | 'web';
  screen: string;
  targetLang?: string;
  uiLang?: string;
  cefrLevel?: string;
  meta?: Record<string, string | number | boolean>;
  createdAt: string;
}

export interface ProductFeedbackRecord {
  sessionId: string;
  platform: 'android' | 'pwa' | 'web';
  storeChannel: 'play' | 'bazaar' | 'myket' | 'web';
  context: string;
  rating: number; // 1..5
  comment: string;
  targetLang?: string;
  cefrLevel?: string;
  createdAt: string;
}

const LOCAL_EVENTS_KEY = 'dor_telemetry_local_v1';
const LOCAL_FEEDBACK_KEY = 'dor_feedback_local_v1';
const SESSION_KEY = 'dor_telemetry_session_v1';
const MAX_LOCAL_ITEMS = 120;

let currentScreenName = 'INTRO';
let sessionStartedAt = Date.now();
let initialized = false;

function getSessionId(): string {
  if (typeof window === 'undefined') return 'ssr';
  try {
    const existing = sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const id = `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem(SESSION_KEY, id);
    return id;
  } catch {
    return `s_${Date.now().toString(36)}`;
  }
}

export function detectPlatformInfo(): {
  platform: 'android' | 'pwa' | 'web';
  storeChannel: 'play' | 'bazaar' | 'myket' | 'web';
} {
  if (typeof window === 'undefined') {
    return { platform: 'web', storeChannel: 'web' };
  }
  const bridgeChannel =
    (window as any).AndroidStoreBridge?.getStoreChannel?.() ||
    (window as any).AndroidStore?.getStoreChannel?.();
  const params = new URLSearchParams(window.location?.search || '');
  const queryStore = (params.get('store') || '').toLowerCase();
  const rawChannel = String(bridgeChannel || queryStore || '').toLowerCase();

  const storeChannel: 'play' | 'bazaar' | 'myket' | 'web' =
    rawChannel === 'bazaar'
      ? 'bazaar'
      : rawChannel === 'myket'
        ? 'myket'
        : rawChannel === 'play'
          ? 'play'
          : 'web';

  const isAndroidWrapper = Boolean(
    (window as any).AndroidStoreBridge || (window as any).AndroidStore || (window as any).AndroidTTS
  );
  const isPwa =
    Boolean(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    Boolean((navigator as any)?.standalone);

  const platform: 'android' | 'pwa' | 'web' = isAndroidWrapper ? 'android' : isPwa ? 'pwa' : 'web';
  return { platform, storeChannel };
}

function isJsdomEnv(): boolean {
  return typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '');
}

function appendLocal<T>(storageKey: string, item: T): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(storageKey);
    const list: T[] = raw ? JSON.parse(raw) : [];
    list.push(item);
    if (list.length > MAX_LOCAL_ITEMS) {
      list.splice(0, list.length - MAX_LOCAL_ITEMS);
    }
    localStorage.setItem(storageKey, JSON.stringify(list));
  } catch {
    // ignore quota errors
  }
}

function sanitizeMeta(meta?: Record<string, string | number | boolean>): Record<string, string | number | boolean> {
  if (!meta) return {};
  const out: Record<string, string | number | boolean> = {};
  let count = 0;
  for (const [k, v] of Object.entries(meta)) {
    if (count >= 8) break;
    if (typeof v === 'string') out[k.slice(0, 32)] = v.slice(0, 120);
    else if (typeof v === 'number' && Number.isFinite(v)) out[k.slice(0, 32)] = v;
    else if (typeof v === 'boolean') out[k.slice(0, 32)] = v;
    count++;
  }
  return out;
}

export function trackEvent(
  event: TelemetryEventName,
  details?: {
    screen?: string;
    targetLang?: string;
    uiLang?: string;
    cefrLevel?: string;
    meta?: Record<string, string | number | boolean>;
  }
): TelemetryEventRecord {
  const { platform, storeChannel } = detectPlatformInfo();
  const screen = (details?.screen || currentScreenName || 'INTRO').slice(0, 48);
  if (event === 'screen_view') {
    currentScreenName = screen;
  }

  const record: TelemetryEventRecord = {
    event,
    sessionId: getSessionId(),
    platform,
    storeChannel,
    screen,
    ...(details?.targetLang ? { targetLang: String(details.targetLang).slice(0, 12) } : {}),
    ...(details?.uiLang ? { uiLang: String(details.uiLang).slice(0, 12) } : {}),
    ...(details?.cefrLevel ? { cefrLevel: String(details.cefrLevel).slice(0, 16) } : {}),
    meta: sanitizeMeta(details?.meta),
    createdAt: new Date().toISOString(),
  };

  appendLocal(LOCAL_EVENTS_KEY, record);

  if (!isJsdomEnv()) {
    addDoc(collection(db, 'telemetry_events'), record).catch(() => {
      // Offline or rules not deployed yet — safely kept in localStorage
    });
  }

  return record;
}

export async function submitProductFeedback(input: {
  context: string;
  rating: number;
  comment?: string;
  targetLang?: string;
  cefrLevel?: string;
}): Promise<ProductFeedbackRecord> {
  const { platform, storeChannel } = detectPlatformInfo();
  const safeRating = Math.max(1, Math.min(5, Math.round(input.rating)));
  const record: ProductFeedbackRecord = {
    sessionId: getSessionId(),
    platform,
    storeChannel,
    context: String(input.context || currentScreenName).slice(0, 64),
    rating: safeRating,
    comment: String(input.comment || '').trim().slice(0, 400),
    ...(input.targetLang ? { targetLang: String(input.targetLang).slice(0, 12) } : {}),
    ...(input.cefrLevel ? { cefrLevel: String(input.cefrLevel).slice(0, 16) } : {}),
    createdAt: new Date().toISOString(),
  };

  appendLocal(LOCAL_FEEDBACK_KEY, record);
  trackEvent('user_feedback', {
    screen: record.context,
    targetLang: record.targetLang,
    cefrLevel: record.cefrLevel,
    meta: { rating: safeRating, hasComment: record.comment.length > 0 },
  });

  if (!isJsdomEnv()) {
    try {
      await addDoc(collection(db, 'product_feedback'), record);
    } catch {
      // Offline — already persisted locally
    }
  }

  return record;
}

/**
 * Installs lightweight global session, drop-off, and JS error listeners once per app load.
 */
export function initTelemetryLifecycle(uiLang?: string): void {
  if (typeof window === 'undefined' || initialized) return;
  initialized = true;
  sessionStartedAt = Date.now();

  trackEvent('session_start', { screen: currentScreenName, uiLang });

  window.addEventListener('error', (ev) => {
    const msg = String(ev.message || 'Unknown error').slice(0, 180);
    const src = String(ev.filename || '').split('/').pop()?.slice(0, 40) || '';
    import('./bugInventoryService')
      .then(({ reportBug }) =>
        reportBug({
          source: /chunk|dynamically imported module/i.test(msg) ? 'chunk_load' : 'window_error',
          screen: currentScreenName,
          message: msg,
          stack: src ? `${src}:${ev.lineno || 0}:${ev.colno || 0}` : '',
        })
      )
      .catch(() => {});
  });

  window.addEventListener('unhandledrejection', (ev) => {
    const reason = (ev.reason && (ev.reason.message || String(ev.reason))) || 'Unhandled rejection';
    const msg = String(reason).slice(0, 180);
    import('./bugInventoryService')
      .then(({ reportBug }) =>
        reportBug({
          source: /chunk|dynamically imported module/i.test(msg) ? 'chunk_load' : 'unhandled_promise',
          screen: currentScreenName,
          message: msg,
          stack: String(ev.reason?.stack || '').slice(0, 400),
        })
      )
      .catch(() => {});
  });

  window.addEventListener('pagehide', () => {
    const durationSec = Math.max(0, Math.round((Date.now() - sessionStartedAt) / 1000));
    trackEvent('drop_off', {
      screen: currentScreenName,
      meta: { durationSec },
    });
  });
}

export function getLocalTelemetrySummary(): {
  events: TelemetryEventRecord[];
  feedback: ProductFeedbackRecord[];
} {
  if (typeof window === 'undefined') return { events: [], feedback: [] };
  try {
    const events: TelemetryEventRecord[] = JSON.parse(localStorage.getItem(LOCAL_EVENTS_KEY) || '[]');
    const feedback: ProductFeedbackRecord[] = JSON.parse(localStorage.getItem(LOCAL_FEEDBACK_KEY) || '[]');
    return { events, feedback };
  } catch {
    return { events: [], feedback: [] };
  }
}

export async function fetchAdminTelemetryInsights(): Promise<{
  events: TelemetryEventRecord[];
  feedback: ProductFeedbackRecord[];
  source: 'cloud' | 'local';
}> {
  const local = getLocalTelemetrySummary();
  if (isJsdomEnv()) {
    return { ...local, source: 'local' };
  }
  try {
    const [evSnap, fbSnap] = await Promise.all([
      getDocs(query(collection(db, 'telemetry_events'), orderBy('createdAt', 'desc'), limit(200))),
      getDocs(query(collection(db, 'product_feedback'), orderBy('createdAt', 'desc'), limit(50))),
    ]);
    const events = evSnap.docs.map((d) => d.data() as TelemetryEventRecord);
    const feedback = fbSnap.docs.map((d) => d.data() as ProductFeedbackRecord);
    if (events.length === 0 && feedback.length === 0 && (local.events.length > 0 || local.feedback.length > 0)) {
      return { ...local, source: 'local' };
    }
    return { events, feedback, source: 'cloud' };
  } catch {
    return { ...local, source: 'local' };
  }
}
