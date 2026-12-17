import { enrollMissedCardsInLeitner } from '../../leitnerBoxService';
import type { CEFRLevel, Language, LanguageCard } from '../../types';

export type DictionaryMasteryStatus = 'known' | 'new';

export interface MasteryRecord {
  status: DictionaryMasteryStatus;
  updatedAt: number;
  textKey?: string;
  addedToLeitner?: boolean;
}

export type MasteryMap = Record<string, MasteryRecord>;

const MASTERY_STORAGE_KEY = 'dour_dict_mastery_v1';
const DICT_SEEN_STORAGE_KEY = 'dour_dict_seen_v1';

const hasStorage = (): boolean =>
  typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

/**
 * Normalizes a word or sentence for deduplication and cross-mode matching:
 * - Lowercases and strips punctuation
 * - Normalizes number words (0..12) across EN/NL/DE/FA to digits so
 *   "Ik sta meestal om zeven uur op." and "Ik sta meestal om 7 uur op" collapse to the same key
 * - Normalizes common Persian formal/colloquial verb endings
 */
export function normalizeSentenceKey(text?: string): string {
  if (!text) return '';
  let s = text
    .toLowerCase()
    .replace(/[\u200c\u200f]+/g, ' ')
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[.!?؟,،;:«»"'()\[\]¡¿…—–-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Pad with spaces so Unicode/Persian word tokens match reliably (JS \b is ASCII-only)
  s = ` ${s} `
    .replace(/ (zero|nul|null|صفر) /g, ' 0 ')
    .replace(/ (one|een|eins|یک) /g, ' 1 ')
    .replace(/ (two|twee|zwei|دو) /g, ' 2 ')
    .replace(/ (three|drie|drei|سه) /g, ' 3 ')
    .replace(/ (four|vier|چهار) /g, ' 4 ')
    .replace(/ (five|vijf|fünf|پنج) /g, ' 5 ')
    .replace(/ (six|zes|sechs|شش|شیش) /g, ' 6 ')
    .replace(/ (seven|zeven|sieben|هفت) /g, ' 7 ')
    .replace(/ (eight|acht|هشت) /g, ' 8 ')
    .replace(/ (nine|negen|neun|نه) /g, ' 9 ')
    .replace(/ (ten|tien|zehn|ده) /g, ' 10 ')
    .replace(/ (eleven|elf|یازده) /g, ' 11 ')
    .replace(/ (twelve|twaalf|zwölf|دوازده) /g, ' 12 ')
    // Common Persian formal -> colloquial normalization
    .replace(/می\s*شوم/g, 'میشم')
    .replace(/می\s*شم/g, 'میشم')
    .replace(/می\s*روم/g, 'میرم')
    .replace(/می\s*رم/g, 'میرم')
    .replace(/می\s*خواهم/g, 'میخوام')
    .replace(/می\s*خوام/g, 'میخوام')
    .replace(/می\s*توانم/g, 'میتونم')
    .replace(/می\s*تونم/g, 'میتونم')
    .replace(/\s+/g, ' ')
    .trim();

  return s;
}

/** Returns true if a phrase is a multi-word sentence/expression (not a bare single vocabulary word). */
export function isTrueSentenceText(text?: string): boolean {
  if (!text) return false;
  const cleaned = text.replace(/[.!?؟,،;:«»"'()\[\]¡¿…—–-]+/g, ' ').trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  return words.length >= 2;
}

export function getMasteryMap(): MasteryMap {
  if (!hasStorage()) return {};
  try {
    const raw = window.localStorage.getItem(MASTERY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as MasteryMap) : {};
  } catch {
    return {};
  }
}

function saveMasteryMap(map: MasteryMap): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(MASTERY_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore quota errors
  }
}

export function getItemMastery(key: string, text?: string): MasteryRecord | undefined {
  const map = getMasteryMap();
  if (map[key]) return map[key];
  const norm = normalizeSentenceKey(text);
  if (!norm) return undefined;
  for (const rec of Object.values(map)) {
    if (rec.textKey && rec.textKey === norm) return rec;
  }
  return undefined;
}

export function setItemMastery(
  key: string,
  status: DictionaryMasteryStatus | null,
  meta?: { text?: string; addedToLeitner?: boolean }
): MasteryMap {
  const map = getMasteryMap();
  if (!status) {
    delete map[key];
  } else {
    const prev = map[key];
    map[key] = {
      status,
      updatedAt: Date.now(),
      textKey: meta?.text ? normalizeSentenceKey(meta.text) : prev?.textKey,
      addedToLeitner: meta?.addedToLeitner ?? prev?.addedToLeitner ?? false,
    };
  }
  saveMasteryMap(map);
  return map;
}

export function markItemAddedToLeitner(key: string, text?: string): MasteryMap {
  const map = getMasteryMap();
  const prev = map[key];
  map[key] = {
    status: prev?.status || 'new',
    updatedAt: Date.now(),
    textKey: text ? normalizeSentenceKey(text) : prev?.textKey,
    addedToLeitner: true,
  };
  saveMasteryMap(map);
  return map;
}

/**
 * Looks up a game card's dictionary mastery status by id, conceptId, d_<id>, or normalized text.
 */
export function getCardMasteryStatus(card: {
  id?: string;
  conceptId?: string;
  targetText?: string;
}): DictionaryMasteryStatus | undefined {
  const map = getMasteryMap();
  if (card.id && map[card.id]) return map[card.id].status;
  if (card.conceptId && map[card.conceptId]) return map[card.conceptId].status;
  if (card.conceptId && map[`d_${card.conceptId}`]) return map[`d_${card.conceptId}`].status;
  const norm = normalizeSentenceKey(card.targetText);
  if (norm) {
    for (const rec of Object.values(map)) {
      if (rec.textKey && rec.textKey === norm) return rec.status;
    }
  }
  return undefined;
}

/**
 * Enrolls a Picture Dictionary word or sentence directly into Leitner Box 1 (due today).
 */
export function enrollDictionaryItemInLeitner(opts: {
  key: string;
  conceptId?: string;
  targetText: string;
  translation: string;
  targetLanguage: string;
  nativeLanguage: string;
  category?: string;
  cefrLevel?: CEFRLevel;
}): void {
  const card = {
    id: `dict_${opts.key}_${opts.targetLanguage}`,
    conceptId: opts.conceptId || opts.key,
    targetText: opts.targetText,
    translation: opts.translation,
    targetLanguage: opts.targetLanguage as Language,
    nativeLanguage: opts.nativeLanguage as Language,
    category: opts.category || 'CAT_EVERYDAY',
    topic: opts.category || 'CAT_EVERYDAY',
    cefrLevel: opts.cefrLevel || 'A1',
    difficulty: 'EASY',
    contentType: isTrueSentenceText(opts.targetText) ? 'SENTENCE' : 'VOCAB',
    learningMode: 'VOCABULARY',
    prompt: opts.translation,
    points: 10,
  } as unknown as LanguageCard;

  enrollMissedCardsInLeitner([card]);
  markItemAddedToLeitner(opts.key, opts.targetText);
}

// ============================================================================
// Dictionary Anti-Repetition & Per-Visit Randomized Ordering
// ============================================================================

type DictSeenMap = Record<string, { lastShownAt: number; count: number }>;

function getDictSeenMap(): DictSeenMap {
  if (!hasStorage()) return {};
  try {
    const raw = window.localStorage.getItem(DICT_SEEN_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as DictSeenMap) : {};
  } catch {
    return {};
  }
}

export function recordDictionaryShown(keys: string[], now: number = Date.now()): void {
  if (!hasStorage() || keys.length === 0) return;
  const seen = getDictSeenMap();
  for (const k of keys) {
    const prev = seen[k];
    seen[k] = { lastShownAt: now, count: (prev?.count || 0) + 1 };
  }
  try {
    window.localStorage.setItem(DICT_SEEN_STORAGE_KEY, JSON.stringify(seen));
  } catch {
    // ignore storage errors
  }
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Orders Picture Dictionary items freshly on each visit:
 * 1. Items marked 'new' (don't know yet) appear near the top, freshly shuffled.
 * 2. Unmarked items come next, weighted toward least-recently-shown + shuffled so
 *    each visit displays a fresh order without repeating the exact same top cards.
 * 3. Items marked 'known' (mastered) gently move to the end (still accessible).
 */
export function orderDictionaryItems<T>(
  items: readonly T[],
  getKey: (item: T) => string,
  getText: (item: T) => string,
  rng: () => number = Math.random
): T[] {
  const mastery = getMasteryMap();
  const seen = getDictSeenMap();

  const newBucket: T[] = [];
  const learningFresh: T[] = [];
  const learningOlder: { item: T; score: number }[] = [];
  const knownBucket: T[] = [];

  for (const item of items) {
    const key = getKey(item);
    const norm = normalizeSentenceKey(getText(item));
    let status = mastery[key]?.status;
    if (!status && norm) {
      for (const rec of Object.values(mastery)) {
        if (rec.textKey === norm) {
          status = rec.status;
          break;
        }
      }
    }

    if (status === 'new') {
      newBucket.push(item);
    } else if (status === 'known') {
      knownBucket.push(item);
    } else {
      const rec = seen[key];
      if (!rec || rec.count <= 0) {
        learningFresh.push(item);
      } else {
        // Lower score = shown less often & earlier -> appears earlier, with random jitter
        const score = rec.count * 10 + (rec.lastShownAt / 1e12) + rng() * 6;
        learningOlder.push({ item, score });
      }
    }
  }

  learningOlder.sort((a, b) => a.score - b.score);

  return [
    ...shuffleWithRng(newBucket, rng),
    ...shuffleWithRng(learningFresh, rng),
    ...learningOlder.map((x) => x.item),
    ...shuffleWithRng(knownBucket, rng),
  ];
}
