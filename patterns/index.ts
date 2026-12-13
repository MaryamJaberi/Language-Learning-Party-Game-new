/**
 * «بازی‌های الگو»: الگوها و عبارت‌های کاربردی به شکل کارت وارد همان بازی‌های موجود می‌شوند.
 *  - تک‌نفره: پازل تکه‌ها با مرزِ خودِ الگو («See if you can | push it | to next week.») و چهارگزینه‌ای
 *  - دونفره (حضوری و آنلاین): «کدام درست است؟» — گزینه‌های غلط همان اشتباه‌های رایج‌اند
 *  - گروهی (حضوری و اتاق آنلاین): «جمله را برسان» — هم‌تیمی باید همان جمله را بگوید
 * چون خروجی فقط «کارت» است، هر جا کارت‌ها می‌روند (از جمله اتاق و دوئل آنلاین) این بازی‌ها هم می‌روند.
 */
import type { CEFRLevel, LanguageCard, Language } from '../types';
import { isCardLevelAllowed } from '../phraseBank';
import type { NativePack, PatternCategory, PatternDeck, PatternMode } from './types';
import { NATIVE_EN } from './natives/en';
import { NATIVE_NL } from './natives/nl';
import { NATIVE_DE } from './natives/de';
import { EN_PATTERNS } from './en';
import { NL_PATTERNS } from './nl';
import { DE_PATTERNS } from './de';
import { FA_PATTERNS } from './fa';

const DECKS: Record<string, PatternDeck> = { en: EN_PATTERNS, nl: NL_PATTERNS, de: DE_PATTERNS, fa: FA_PATTERNS };

/** همهٔ دسته‌های آماده (برای تست‌ها و ابزارها) */
export function getAllNativePacks(): NativePack[] {
  return Object.values(NATIVES);
}

export function getAllPatternDecks(): PatternDeck[] {
  return Object.values(DECKS);
}
/** زبان‌های مادری غیر از فارسی (فارسی داخل خود دسته‌هاست) */
const NATIVES: Record<string, NativePack> = { en: NATIVE_EN, nl: NATIVE_NL, de: NATIVE_DE };

/** زبان‌های مادری که بازی الگو برایشان آماده است */
export function patternNativeLanguages(): string[] {
  return ['fa', ...Object.keys(NATIVES)];
}

/** متن «جمله را برسان» به زبان مادری */
const GROUP_PROMPT: Record<string, string> = {
  fa: 'این جمله را طوری به هم‌تیمی‌ات برسان که همین را بگوید',
  en: 'Get this sentence across so your teammate says it',
  nl: 'Breng deze zin over zodat je teamgenoot hem zegt',
  de: 'Bring diesen Satz rüber, damit dein Teammitglied ihn sagt',
};
const PREF_KEY = 'dor_pattern_games_v1';

const deckLang = (target: string) => (target.startsWith('en-') ? 'en' : target.startsWith('nl-') ? 'nl' : target.startsWith('de-') ? 'de' : target);

/** اولین زبان هدفی که برای این زبان مادری بازی الگو دارد */
export function firstPatternTarget(targets: Array<string | undefined>, native: string): string | undefined {
  return targets.find((t): t is string => !!t && hasPatternDeck(t, native));
}

/** «en-US» ← «en»؛ زبان مادری بدون گونهٔ منطقه‌ای */
const nativeKey = (native: string) => (native || '').split('-')[0];

export function hasPatternDeck(target: string, native: string): boolean {
  native = nativeKey(native);
  const lang = deckLang(target);
  if (!DECKS[lang]) return false;
  if (deckLang(native) === lang) return false; // زبان هدف و مادری یکی نیستند
  if (native === 'fa') return true;
  return !!NATIVES[native]?.decks[lang];
}

export function getPatternCategories(target: string): PatternCategory[] {
  return DECKS[deckLang(target)]?.categories || [];
}

export function isPatternCategory(id: string): boolean {
  return id.startsWith('PAT_');
}

const POINTS: Record<string, [LanguageCard['difficulty'], number]> = {
  A1: ['easy', 1], A2: ['easy', 1], B1: ['medium', 2], B2: ['hard', 3], C1: ['hard', 4],
};

export function getPatternCards(target: Language | string, native: Language | string, categoryIds: string[]): LanguageCard[] {
  if (!hasPatternDeck(target, native)) return [];
  const nk = nativeKey(String(native));
  const out: LanguageCard[] = [];
  for (const cat of getPatternCategories(target)) {
    if (!categoryIds.includes(cat.id)) continue;
    const [difficulty, points] = POINTS[cat.level] || ['medium', 2];
    const pack = nk === 'fa' ? undefined : NATIVES[nk]?.decks[deckLang(target)]?.[cat.id];
    cat.items.forEach(([text, fa, wrong, noteFa, noteEn], i) => {
      let meaning = fa;
      let note = noteFa;
      if (nk !== 'fa') {
        const entry = pack?.[i];
        if (!entry) return; // ترجمهٔ این ردیف هنوز نیست
        meaning = Array.isArray(entry) ? entry[0] : entry;
        note = Array.isArray(entry) ? entry[1] : noteEn;
      }
      const chunks = text.split('|').map((s) => s.trim()).filter(Boolean);
      const card: any = {
        id: `pat_${deckLang(target)}_${cat.id.slice(4).toLowerCase()}_${i + 1}`,
        targetLanguage: target as Language,
        nativeLanguage: native as Language,
        cefrLevel: cat.level,
        topic: cat.id,
        contentType: 'Sentence',
        learningMode: 'Translate',
        prompt: GROUP_PROMPT[nk] || GROUP_PROMPT.en,
        targetText: chunks.join(' '),
        translation: meaning,
        grammarPoint: note,
        difficulty,
        points,
        // فیلدهای ویژهٔ بازی‌های الگو
        puzzleChunks: chunks,
        fixedOptions: wrong,
      };
      out.push(card as LanguageCard);
    });
  }
  return out;
}

function readPrefs(): Record<string, string[]> {
  try {
    return JSON.parse(localStorage.getItem(PREF_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

export function getPatternPrefs(mode: PatternMode): string[] {
  const v = readPrefs()[mode];
  return Array.isArray(v) ? v.filter(isPatternCategory) : [];
}

export function setPatternPrefs(mode: PatternMode, ids: string[]): void {
  const all = readPrefs();
  all[mode] = ids;
  try {
    localStorage.setItem(PREF_KEY, JSON.stringify(all));
  } catch {
    /* ignore */
  }
}

function shuffle<T>(a: T[]): T[] {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
}

/**
 * کارت‌های بازی الگو که دقیقاً با سطح CEFR انتخاب‌شدهٔ کاربر هم‌خوان هستند.
 * هیچ الگویی از سطح بالاتر یا نامرتبط هرگز وارد جلسه نمی‌شود.
 */
export function getPatternCardsForLevel(
  target: Language | string,
  native: Language | string,
  cefrLevel: CEFRLevel,
): LanguageCard[] {
  if (!hasPatternDeck(target, native)) return [];
  const matchingIds = getPatternCategories(target)
    .filter((cat) => isCardLevelAllowed(cat.level, cefrLevel))
    .map((cat) => cat.id);
  if (matchingIds.length === 0) return [];
  return getPatternCards(target, native, matchingIds);
}

/**
 * ادغام خودکار و تصادفی (حدود ۳۰٪) بازی‌های الگو با کارت‌های معمولِ همان سطح CEFR.
 * نیازی به انتخاب دستی بازیکن نیست؛ هم کارت معمول و هم بازی الگو هم‌سطح کاربر در یک جلسه می‌آیند.
 */
export function mixPatternCardsIntoSession(
  targets: Array<Language | string>,
  native: Language | string,
  cefrLevel: CEFRLevel,
  regularCards: LanguageCard[],
  limit?: number,
): LanguageCard[] {
  const base = limit ? regularCards.slice(0, Math.max(1, limit)) : [...regularCards];
  const patternPool: LanguageCard[] = [];
  for (const t of targets) {
    if (hasPatternDeck(t, native)) {
      patternPool.push(...getPatternCardsForLevel(t, native, cefrLevel));
    }
  }
  if (patternPool.length === 0) return base;

  const targetTotal = limit ? Math.max(1, limit) : base.length;
  if (targetTotal <= 0) return shuffle(patternPool);

  // Choose ~30% pattern cards (at least 1 when targetTotal >= 3), avoiding duplicate texts
  const desiredPatterns = targetTotal < 3
    ? 0
    : Math.min(patternPool.length, Math.max(1, Math.round(targetTotal * 0.3)));
  if (desiredPatterns === 0) return base;

  const regularKeepCount = Math.max(1, targetTotal - desiredPatterns);
  const keptRegular = base.slice(0, regularKeepCount);
  const seenTexts = new Set(keptRegular.map((c) => (c.targetText || '').trim().toLowerCase()));

  const chosenPatterns: LanguageCard[] = [];
  for (const p of shuffle(patternPool)) {
    if (chosenPatterns.length >= desiredPatterns) break;
    const key = (p.targetText || '').trim().toLowerCase();
    if (!key || seenTexts.has(key)) continue;
    seenTexts.add(key);
    chosenPatterns.push(p);
  }
  if (chosenPatterns.length === 0) return base;

  // Interleave pattern cards randomly among regular cards (never clustering all at the start/end)
  const merged = [...keptRegular];
  const step = Math.max(1, Math.floor(merged.length / chosenPatterns.length));
  chosenPatterns.forEach((patCard, i) => {
    const basePos = Math.min(merged.length, (i + 1) * step + i);
    const jitter = Math.floor(Math.random() * 2);
    const insertAt = Math.min(merged.length, Math.max(1, basePos - jitter));
    merged.splice(insertAt, 0, patCard);
  });

  return limit ? merged.slice(0, limit) : merged;
}

/**
 * اگر بازیکن برای این حالت بازی (تک‌نفره/دونفره/گروهی) بازی الگو انتخاب کرده و برای این جفت‌زبان محتوا هست،
 * کارت‌های الگو را برمی‌گرداند؛ وگرنه همان کارت‌های معمول.
 */
export function applyPatternDeck(
  mode: PatternMode,
  targets: Array<Language | string>,
  native: Language | string,
  fallback: () => LanguageCard[],
  limit?: number,
): LanguageCard[] {
  const ids = getPatternPrefs(mode);
  if (ids.length) {
    const target = targets.find((t) => hasPatternDeck(t, native));
    if (target) {
      const cards = shuffle(getPatternCards(target, native, ids));
      if (cards.length) return limit ? cards.slice(0, Math.max(1, limit)) : cards;
    }
  }
  return fallback();
}

export type { PatternMode, PatternCategory };
