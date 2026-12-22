import { CEFRLevel, LanguageCard } from '../../types';
import { getCardMasteryStatus } from '../services/dictionaryMasteryService';
import { db, auth } from '../../firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export interface SeenCardRecord {
  count: number;
  lastSeenAt: number;
}

export type SeenHistoryMap = Record<string, SeenCardRecord>;

export const DEVICE_ID_STORAGE_KEY = 'dour_device_id';
export const SEEN_HISTORY_STORAGE_KEY = 'dour_seen_history_v2';
export const LEGACY_SEEN_STORAGE_KEY = 'dor_seen_cards';

const MAX_HISTORY_ENTRIES = 8000;
const PRUNE_TARGET_ENTRIES = 6500;
const DEFAULT_RECENT_COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours

const PLUS_LEVEL_MAP: Record<string, string[]> = {
  'Pre-A1': ['Pre-A1', 'A0', 'easy'],
  'A0': ['Pre-A1', 'A0', 'easy'],
  'A0+': ['A0+'],
  'A1+': ['A1', 'A1+', 'A2'],
  'A2+': ['A2', 'A2+', 'B1'],
  'B1+': ['B1', 'B1+', 'B2'],
  'B2+': ['B2', 'B2+', 'C1'],
  'C1+': ['C1', 'C1+', 'C2'],
};

/**
 * Checks whether a card's CEFR level matches the requested level,
 * properly supporting sub-levels like A1+, A2+, B1+, B2+, C1+.
 */
export function matchesCefrLevel(cardLevel: string | undefined, chosen: CEFRLevel): boolean {
  if (!chosen || chosen === 'all') return true;
  if (!cardLevel) return false;
  if (cardLevel === chosen) return true;
  const allowed = PLUS_LEVEL_MAP[chosen];
  if (allowed) return allowed.includes(cardLevel);
  return false;
}

/**
 * Generates or retrieves a persistent device ID for guest players.
 */
export function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined') return 'server-device';
  try {
    const existing = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && existing.length >= 8) return existing;

    let generated = '';
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      generated = `dev_${crypto.randomUUID()}`;
    } else {
      generated = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    }
    window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `dev_ephemeral_${Date.now().toString(36)}`;
  }
}

/**
 * Loads the structured seen-card history (count + lastSeenAt).
 * Automatically migrates legacy `dor_seen_cards` array so no existing history is lost.
 */
export function getSeenHistory(): SeenHistoryMap {
  if (typeof window === 'undefined') return {};
  try {
    const rawV2 = window.localStorage.getItem(SEEN_HISTORY_STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as SeenHistoryMap;
      }
    }

    // One-time migration from legacy flat array `dor_seen_cards`
    const legacyRaw = window.localStorage.getItem(LEGACY_SEEN_STORAGE_KEY);
    if (legacyRaw) {
      const arr = JSON.parse(legacyRaw);
      if (Array.isArray(arr) && arr.length > 0) {
        const migrated: SeenHistoryMap = {};
        const baseTs = Date.now() - 12 * 60 * 60 * 1000; // Treat legacy as seen 12h ago
        arr.forEach((id, idx) => {
          if (typeof id === 'string' && id) {
            migrated[id] = { count: 1, lastSeenAt: baseTs + idx };
          }
        });
        saveSeenHistory(migrated);
        return migrated;
      }
    }
  } catch {
    // Ignore parse errors
  }
  return {};
}

function pruneHistory(history: SeenHistoryMap): SeenHistoryMap {
  const keys = Object.keys(history);
  if (keys.length <= MAX_HISTORY_ENTRIES) return history;
  // Keep the most recently seen entries
  const sorted = keys.sort((a, b) => (history[b]?.lastSeenAt || 0) - (history[a]?.lastSeenAt || 0));
  const kept: SeenHistoryMap = {};
  for (const k of sorted.slice(0, PRUNE_TARGET_ENTRIES)) {
    kept[k] = history[k];
  }
  return kept;
}

export function saveSeenHistory(history: SeenHistoryMap): void {
  if (typeof window === 'undefined') return;
  try {
    const pruned = pruneHistory(history);
    window.localStorage.setItem(SEEN_HISTORY_STORAGE_KEY, JSON.stringify(pruned));
    // Keep legacy key in sync for backward compatibility
    const ids = Object.keys(pruned);
    window.localStorage.setItem(
      LEGACY_SEEN_STORAGE_KEY,
      JSON.stringify(ids.length > 5000 ? ids.slice(ids.length - 4000) : ids)
    );
  } catch (e) {
    console.warn('Failed to save seen history:', e);
  }
}

/**
 * Records cards as seen right now (increments count & updates lastSeenAt).
 * Works offline for guests (keyed to deviceId) and silently syncs to Firestore when logged in.
 */
export function recordCardsSeen(cardIds: string[], now: number = Date.now()): SeenHistoryMap {
  if (!cardIds || cardIds.length === 0) return getSeenHistory();
  getOrCreateDeviceId();
  const history = getSeenHistory();
  const uniqueIds = Array.from(new Set(cardIds.filter((id) => typeof id === 'string' && id.length > 0)));

  uniqueIds.forEach((id, idx) => {
    const prev = history[id];
    history[id] = {
      count: (prev?.count || 0) + 1,
      // Slight +idx preserves order within a batch for deterministic least-recently-seen cycling
      lastSeenAt: now + idx,
    };
  });

  saveSeenHistory(history);

  // Fire-and-forget cloud sync if signed in
  try {
    const uid = auth?.currentUser?.uid;
    if (uid) {
      syncSeenHistoryToCloud(uid, history).catch(() => {});
    }
  } catch {
    // Ignore when auth is not initialized in tests
  }

  return history;
}

export function clearAllSeenHistory(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SEEN_HISTORY_STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_SEEN_STORAGE_KEY);
  } catch {
    // ignore
  }
}

/**
 * Pure merge of two seen-history maps.
 * - If `isFirstDeviceMerge` is true, counts are summed (combining guest device plays + prior account plays).
 * - If false (already merged device), takes max(count) for idempotency.
 * - Always keeps the latest `lastSeenAt`.
 */
export function mergeSeenHistories(
  local: SeenHistoryMap,
  remote: SeenHistoryMap,
  isFirstDeviceMerge: boolean
): SeenHistoryMap {
  const merged: SeenHistoryMap = {};
  const allKeys = new Set([...Object.keys(local || {}), ...Object.keys(remote || {})]);

  for (const id of allKeys) {
    const l = local[id];
    const r = remote[id];
    if (l && r) {
      merged[id] = {
        count: isFirstDeviceMerge ? l.count + r.count : Math.max(l.count, r.count),
        lastSeenAt: Math.max(l.lastSeenAt, r.lastSeenAt),
      };
    } else if (l) {
      merged[id] = { count: l.count, lastSeenAt: l.lastSeenAt };
    } else if (r) {
      merged[id] = { count: r.count, lastSeenAt: r.lastSeenAt };
    }
  }
  return pruneHistory(merged);
}

async function syncSeenHistoryToCloud(uid: string, history: SeenHistoryMap): Promise<void> {
  if (!uid) return;
  const deviceId = getOrCreateDeviceId();
  const ref = doc(db, 'users', uid, 'seen_history', 'summary');
  await setDoc(
    ref,
    {
      entries: pruneHistory(history),
      lastDeviceId: deviceId,
      updatedAt: Date.now(),
    },
    { merge: true }
  );
}

/**
 * Called on login: merges local guest device seen-history into the user's Firestore account
 * and writes the unified history back to both localStorage and Firestore.
 */
export async function mergeDeviceHistoryToAccount(uid: string): Promise<SeenHistoryMap> {
  const local = getSeenHistory();
  if (!uid) return local;

  const deviceId = getOrCreateDeviceId();
  try {
    const ref = doc(db, 'users', uid, 'seen_history', 'summary');
    const snap = await getDoc(ref);
    const remoteData = snap.exists() ? snap.data() : null;
    const remoteEntries: SeenHistoryMap =
      remoteData?.entries && typeof remoteData.entries === 'object' ? remoteData.entries : {};
    const mergedDevices: string[] = Array.isArray(remoteData?.mergedDevices)
      ? remoteData.mergedDevices
      : [];

    const isFirstDeviceMerge = !mergedDevices.includes(deviceId);
    const merged = mergeSeenHistories(local, remoteEntries, isFirstDeviceMerge);

    saveSeenHistory(merged);

    const nextDevices = isFirstDeviceMerge ? [...mergedDevices, deviceId].slice(-50) : mergedDevices;
    await setDoc(
      ref,
      {
        entries: merged,
        mergedDevices: nextDevices,
        lastDeviceId: deviceId,
        updatedAt: Date.now(),
      },
      { merge: true }
    );

    return merged;
  } catch (err) {
    console.warn('Could not merge device seen history to cloud (offline or rules):', err);
    return local;
  }
}

/**
 * Unbiased Fisher-Yates shuffle.
 */
export function fisherYatesShuffle<T>(items: T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Weighted random sampling without replacement.
 * Higher weight = higher probability of being picked earlier, while still feeling random.
 */
function weightedSampleWithoutReplacement<T>(
  items: { item: T; weight: number }[],
  limit: number,
  rng: () => number
): T[] {
  const remaining = items.map((x) => ({ item: x.item, weight: Math.max(0.0001, x.weight) }));
  const result: T[] = [];
  const target = Math.min(limit, remaining.length);

  for (let k = 0; k < target; k++) {
    let totalWeight = 0;
    for (let i = 0; i < remaining.length; i++) {
      totalWeight += remaining[i].weight;
    }
    let threshold = rng() * totalWeight;
    let pickedIdx = remaining.length - 1;
    for (let i = 0; i < remaining.length; i++) {
      threshold -= remaining[i].weight;
      if (threshold <= 0) {
        pickedIdx = i;
        break;
      }
    }
    result.push(remaining[pickedIdx].item);
    remaining.splice(pickedIdx, 1);
  }

  return result;
}

export interface SelectCardsOptions {
  history?: SeenHistoryMap;
  excludeIds?: Set<string>;
  now?: number;
  recentCooldownMs?: number;
  rng?: () => number;
}

/**
 * Core Anti-Repetition Selection Algorithm:
 * 1. Deduplicates pool and excludes any `excludeIds` (zero repeats in a single game).
 * 2. Tier 0 (Unseen): Fisher-Yates shuffled unseen cards are selected first.
 * 3. Tier 1 (Cooled-down seen): weighted toward less-seen & older cards, still random.
 * 4. Tier 2 (Pool exhausted — new cycle): ordered from least-recently-seen first,
 *    with mild jitter within equal/close recency so it still feels natural.
 */
export function selectCardsAntiRepetition(
  pool: LanguageCard[],
  requestedCount: number,
  options: SelectCardsOptions = {}
): LanguageCard[] {
  if (!pool || pool.length === 0 || requestedCount <= 0) return [];

  const history = options.history ?? getSeenHistory();
  const excludeIds = options.excludeIds ?? new Set<string>();
  const now = options.now ?? Date.now();
  const recentCooldownMs = options.recentCooldownMs ?? DEFAULT_RECENT_COOLDOWN_MS;
  const rng = options.rng ?? Math.random;

  // 1. Strict deduplication within this selection + exclude active game cards
  const uniquePool: LanguageCard[] = [];
  const seenInPool = new Set<string>();
  for (const card of pool) {
    if (!card || !card.id) continue;
    if (excludeIds.has(card.id) || seenInPool.has(card.id)) continue;
    seenInPool.add(card.id);
    uniquePool.push(card);
  }

  if (uniquePool.length === 0) return [];

  // 2. Partition into Unseen (Tier 0), Cooled-Down Seen (Tier 1), and Recently Seen (Tier 2)
  // Respect dictionary mastery: 'new' (don't know yet) cards get boosted; 'known' cards get deprioritized.
  const unseenNew: LanguageCard[] = [];
  const unseenNormal: LanguageCard[] = [];
  const unseenKnown: LanguageCard[] = [];
  const cooledDown: { item: LanguageCard; weight: number }[] = [];
  const recentlySeen: { item: LanguageCard; lastSeenAt: number; count: number; masteryBoost: number }[] = [];

  for (const card of uniquePool) {
    const mastery = getCardMasteryStatus(card);
    const masteryBoost = mastery === 'new' ? 3.0 : mastery === 'known' ? 0.15 : 1.0;
    const rec = history[card.id];
    if (!rec || rec.count <= 0) {
      if (mastery === 'new') unseenNew.push(card);
      else if (mastery === 'known') unseenKnown.push(card);
      else unseenNormal.push(card);
    } else {
      const ageMs = Math.max(0, now - rec.lastSeenAt);
      if (ageMs >= recentCooldownMs) {
        const ageDays = Math.min(ageMs / (24 * 60 * 60 * 1000), 30);
        // Strongly favor lower seen count, older lastSeenAt, and 'new' mastery marks
        const weight = (1 / Math.pow(1 + rec.count, 1.4)) * (1 + ageDays * 0.6) * masteryBoost;
        cooledDown.push({ item: card, weight });
      } else {
        recentlySeen.push({ item: card, lastSeenAt: rec.lastSeenAt, count: rec.count, masteryBoost });
      }
    }
  }

  const selected: LanguageCard[] = [];
  const selectedIds = new Set<string>();

  const pushUnique = (cards: LanguageCard[]) => {
    for (const c of cards) {
      if (selected.length >= requestedCount) break;
      if (!selectedIds.has(c.id)) {
        selectedIds.add(c.id);
        selected.push(c);
      }
    }
  };

  // Tier 0: Unseen cards ('new' marked first, then normal unseen, then 'known' unseen)
  if (unseenNew.length > 0) {
    pushUnique(fisherYatesShuffle(unseenNew, rng));
  }
  if (selected.length < requestedCount && unseenNormal.length > 0) {
    pushUnique(fisherYatesShuffle(unseenNormal, rng));
  }

  // Tier 1: Cooled-down cards (weighted random toward least-seen, oldest & 'new' marked)
  if (selected.length < requestedCount && cooledDown.length > 0) {
    const needed = requestedCount - selected.length;
    pushUnique(weightedSampleWithoutReplacement(cooledDown, needed, rng));
  }

  // Known unseen cards come after active learning cards
  if (selected.length < requestedCount && unseenKnown.length > 0) {
    pushUnique(fisherYatesShuffle(unseenKnown, rng));
  }

  // Tier 2: Pool exhausted → start a new cycle from least-recently-seen cards first!
  if (selected.length < requestedCount && recentlySeen.length > 0) {
    const needed = requestedCount - selected.length;
    // Sort primarily by oldest lastSeenAt, breaking ties by lowest count
    const sortedOldestFirst = [...recentlySeen].sort((a, b) => {
      if (a.lastSeenAt !== b.lastSeenAt) return a.lastSeenAt - b.lastSeenAt;
      return a.count - b.count;
    });

    // Apply weighted sampling heavily favoring the oldest half of the cycle
    // so least-recently-seen cards reliably come first while keeping variety.
    const total = sortedOldestFirst.length;
    const weightedCycle = sortedOldestFirst.map((entry, rank) => {
      // Exponential decay by rank: rank 0 (oldest) gets highest weight
      const rankWeight = Math.exp((-rank / Math.max(1, total)) * 4.5);
      const countFactor = 1 / (1 + entry.count * 0.5);
      return { item: entry.item, weight: rankWeight * countFactor * entry.masteryBoost };
    });

    // Guarantee the very oldest cards lead the new cycle when needed is small,
    // while still sampling smoothly across the oldest bucket
    const cycleSelection = weightedSampleWithoutReplacement(weightedCycle, needed, rng);
    pushUnique(cycleSelection);
  }

  return selected;
}
