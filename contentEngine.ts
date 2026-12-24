import { LanguageCard, Language, CEFRLevel, LeaderboardEntry, WeakCardItem, PersonalRecords } from './types';
import { CURATED_LANGUAGE_CARDS, CURATED_EN_TRANSLATIONS, tagPedagogicalRatio } from './cardsData';
import { cardsFromPhraseBank, isCardLevelAllowed } from './phraseBank';
import { getC1CardsForSession } from './c1SentencesData';
import { buildCardsFromConcepts, UNIVERSAL_CONCEPTS, getPromptForCard } from './multiLangDictionary';
import {
  getSeenHistory,
  recordCardsSeen,
  clearAllSeenHistory,
  selectCardsAntiRepetition,
  matchesCefrLevel,
  fisherYatesShuffle,
} from './src/engine/antiRepetition';
import { getCachedRemoteExtraCards } from './src/services/remoteContentService';
import { SUPPORTED_LANGUAGES } from './constants';
import { db, auth } from './firebase';
import { getA0AlphabetCards, getVariedA0SessionCards } from './utils/a0AlphabetDeck';

const RECENTLY_SERVED_STORAGE_KEY = 'dor_recently_served_v1';
const MAX_RECENTLY_SERVED = 140;
let recentlyServedCache: string[] | null = null;

function getRecentlyServedIds(): Set<string> {
  if (!recentlyServedCache) {
    try {
      const raw = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(RECENTLY_SERVED_STORAGE_KEY) : null;
      const parsed = raw ? JSON.parse(raw) : [];
      recentlyServedCache = Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
    } catch {
      recentlyServedCache = [];
    }
  }
  return new Set(recentlyServedCache);
}

function recordRecentlyServedIds(ids: string[]): void {
  if (!ids.length) return;
  const current = recentlyServedCache ? [...recentlyServedCache] : Array.from(getRecentlyServedIds());
  const set = new Set(current);
  for (const id of ids) {
    if (!id) continue;
    if (set.has(id)) {
      const idx = current.indexOf(id);
      if (idx >= 0) current.splice(idx, 1);
    }
    current.push(id);
    set.add(id);
  }
  recentlyServedCache = current.slice(-MAX_RECENTLY_SERVED);
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(RECENTLY_SERVED_STORAGE_KEY, JSON.stringify(recentlyServedCache));
    }
  } catch { /* ignore storage errors */ }
}
import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  orderBy, 
  limit, 
  doc, 
  setDoc, 
  serverTimestamp 
} from 'firebase/firestore';

const STORAGE_SEEN_CARDS = 'dor_seen_cards';
const STORAGE_WEAK_CARDS = 'dor_weak_cards';
const STORAGE_LOCAL_LEADERBOARD = 'dor_local_leaderboard';
const STORAGE_PERSONAL_RECORDS = 'dor_personal_records';

/**
 * Get all card IDs previously seen by the user to prevent repetition
 */
export function getSeenCardIds(): Set<string> {
  return new Set<string>(Object.keys(getSeenHistory()));
}

/**
 * Mark cards as seen so they won't be repeated
 */
export function markCardsAsSeen(cardIds: string[]): void {
  recordCardsSeen(cardIds);
}

/**
 * Clear seen cards history if user wants a full reset
 */
export function clearSeenCardHistory(): void {
  clearAllSeenHistory();
}

/**
 * Get user's saved weak cards (spaced repetition)
 */
export function getSavedWeakCards(): WeakCardItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_WEAK_CARDS);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return arr;
    }
  } catch (e) {
    // ignore
  }
  return [];
}

/**
 * Save or update weak cards for spaced repetition
 */
export async function saveWeakCards(cards: LanguageCard[]): Promise<void> {
  try {
    const existing = getSavedWeakCards();
    const map = new Map<string, WeakCardItem>();
    existing.forEach(item => map.set(item.cardId, item));

    const now = new Date().toISOString();
    cards.forEach(card => {
      const prev = map.get(card.id);
      if (prev) {
        prev.mistakeCount += 1;
        prev.lastPracticed = now;
      } else {
        map.set(card.id, {
          cardId: card.id,
          card,
          mistakeCount: 1,
          lastPracticed: now
        });
      }
    });

    const updated = Array.from(map.values());
    localStorage.setItem(STORAGE_WEAK_CARDS, JSON.stringify(updated));

    // Also sync to Firestore if user is authenticated
    if (auth.currentUser) {
      const uid = auth.currentUser.uid;
      for (const card of cards.slice(0, 100)) {
        const ref = doc(db, 'users', uid, 'weak_cards', card.id);
        await setDoc(ref, {
          cardId: card.id,
          targetText: card.targetText,
          targetLanguage: card.targetLanguage,
          translation: card.translation,
          topic: card.topic,
          cefrLevel: card.cefrLevel,
          lastPracticed: serverTimestamp()
        }, { merge: true });
      }
    }
  } catch (e) {
    console.warn('Failed to save weak cards:', e);
  }
}

/**
 * Migrate guest weak cards from localStorage to Firestore after Google sign-in
 * Ensures no cards are lost, avoids duplicates via docId, and enforces 100-card cap
 */
export async function migrateGuestWeakCardsToCloud(uid: string): Promise<void> {
  try {
    const local = getSavedWeakCards();
    if (!local || local.length === 0) return;

    // 1. Count existing cloud cards first
    const existingSnap = await getDocs(collection(db, 'users', uid, 'weak_cards'));
    const existingIds = new Set<string>();
    existingSnap.forEach(d => existingIds.add(d.id));
    const existingCount = existingIds.size;

    // 2. Enforce total 100-card cap on the cloud
    const availableSlots = Math.max(0, 100 - existingCount);
    let addedCount = 0;

    for (const item of local) {
      const isExisting = existingIds.has(item.cardId);
      if (!isExisting && addedCount >= availableSlots) {
        continue;
      }
      const ref = doc(db, 'users', uid, 'weak_cards', item.cardId);
      await setDoc(ref, {
        cardId: item.cardId,
        targetText: item.card.targetText,
        targetLanguage: item.card.targetLanguage,
        translation: item.card.translation,
        topic: item.card.topic,
        cefrLevel: item.card.cefrLevel,
        mistakeCount: item.mistakeCount || 1,
        lastPracticed: serverTimestamp()
      }, { merge: true });
      if (!isExisting) {
        existingIds.add(item.cardId);
        addedCount++;
      }
    }

    // 3. Clear localStorage after successful migration so it never re-runs
    localStorage.removeItem(STORAGE_WEAK_CARDS);
  } catch (e) {
    console.warn('Failed to migrate guest weak cards to cloud:', e);
  }
}

/**
 * Remove a mastered card from weak cards
 */
export function removeWeakCard(cardId: string): void {
  try {
    const existing = getSavedWeakCards().filter(item => item.cardId !== cardId);
    localStorage.setItem(STORAGE_WEAK_CARDS, JSON.stringify(existing));
  } catch (e) {
    // ignore
  }
}

/**
 * Dynamic content generation templates for infinite non-repeating cards
 */
interface PhraseTemplate {
  target: string;
  transFa: string;
  transEn: string;
  topic: string;
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  pronunciation?: string;
}

const DYNAMIC_TEMPLATES_EN: PhraseTemplate[] = [
  { target: "Could you tell me how to get to {place}?", transFa: "می‌تونید بگید چطور برم به {place_fa}؟", transEn: "Could you tell me how to get to the {place}?", topic: "CAT_TRAVEL", level: "A2" },
  { target: "I'd like to make a reservation for {time}.", transFa: "می‌خوام برای {time_fa} یه میز رزرو کنم.", transEn: "I'd like to book a table for {time}.", topic: "CAT_RESTAURANT", level: "A2" },
  { target: "Is there any discount if I pay with cash?", transFa: "اگر نقدی پرداخت کنم تخفیف داره؟", transEn: "Is there a discount for cash?", topic: "CAT_SHOPPING", level: "B1" },
  { target: "Let's catch up over coffee this weekend.", transFa: "بیا این آخر هفته سر یه قهوه گپ بزنیم.", transEn: "Let's catch up over coffee this weekend.", topic: "CAT_SMALLTALK", level: "B1" },
  { target: "I'm looking forward to collaborating with you.", transFa: "مشتاق همکاری با شما هستم.", transEn: "I look forward to working with you.", topic: "CAT_WORK", level: "B2" },
  { target: "Could you speak a little louder, please?", transFa: "می‌شه لطفاً یه کم بلندتر صحبت کنید؟", transEn: "Could you speak up a bit?", topic: "CAT_EVERYDAY", level: "A1" },
  { target: "What do you recommend from the menu?", transFa: "از این منو چی رو پیشنهاد می‌کنید؟", transEn: "What do you recommend here?", topic: "CAT_FOOD", level: "A2" },
  { target: "I appreciate your prompt response.", transFa: "از پاسخ سریع شما بسیار سپاسگزارم.", transEn: "Thank you for your fast reply.", topic: "CAT_WORK", level: "B2" }
];

const PLACE_SUBS = [
  { place: "the central station", place_fa: "ایستگاه مرکزی" },
  { place: "the museum", place_fa: "موزه" },
  { place: "the nearest pharmacy", place_fa: "نزدیک‌ترین داروخانه" },
  { place: "the airport", place_fa: "فرودگاه" },
  { place: "the supermarket", place_fa: "سوپرمارکت" }
];

const TIME_SUBS = [
  { time: "seven o'clock tonight", time_fa: "ساعت هفت امشب" },
  { time: "eight thirty pm", time_fa: "ساعت هشت و نیم شب" },
  { time: "tomorrow evening", time_fa: "فردا شب" },
  { time: "this Friday", time_fa: "این جمعه" }
];

/** Strict CEFR level check — never leaks unrelated or higher levels. */
function isWithinLevel(cardLevel: string | undefined, chosen: CEFRLevel): boolean {
  return isCardLevelAllowed(cardLevel, chosen);
}

function generateDynamicCards(targetLang: Language, nativeLang: Language, count: number, cefrLevel: CEFRLevel = 'all'): LanguageCard[] {
  // If target language is non-English, OR nativeLanguage is not Persian/English (e.g. Dutch, German, French, etc.):
  // draw from authentic universal multi-lingual concepts which translate directly into the exact nativeLanguage!
  if ((targetLang !== 'en' && targetLang !== 'en-US') || (nativeLang !== 'fa' && nativeLang !== 'en' && nativeLang !== 'en-US')) {
    const concepts = buildCardsFromConcepts(targetLang, nativeLang, cefrLevel, []);
    if (concepts.length > 0) {
      const shuffled = [...concepts].sort(() => Math.random() - 0.5);
      return shuffled.slice(0, count);
    }
    // Never leak English template target text into non-English learning sessions
    if (targetLang !== 'en' && targetLang !== 'en-US') {
      return [];
    }
  }

  const generated: LanguageCard[] = [];
  let seed = Date.now();

  const targetInfo = SUPPORTED_LANGUAGES.find(l => l.code === targetLang);
  const targetLangDisplayName = targetInfo?.nativeName || targetLang;

  const templates = DYNAMIC_TEMPLATES_EN.filter(t => isWithinLevel(t.level, cefrLevel));
  if (templates.length === 0) return generated;

  for (let i = 0; i < count; i++) {
    const tmpl = templates[i % templates.length];
    const place = PLACE_SUBS[i % PLACE_SUBS.length];
    const time = TIME_SUBS[i % TIME_SUBS.length];

    let target = tmpl.target.replace('{place}', place.place).replace('{time}', time.time);
    let trans = nativeLang === 'fa' 
      ? tmpl.transFa.replace('{place_fa}', place.place_fa).replace('{time_fa}', time.time_fa)
      : tmpl.transEn.replace('{place}', place.place).replace('{time}', time.time);

    generated.push({
      id: `DYN_${targetLang}_${seed}_${i}`,
      targetLanguage: targetLang,
      nativeLanguage: nativeLang,
      cefrLevel: tmpl.level,
      topic: tmpl.topic,
      contentType: 'Sentence',
      learningMode: 'Speak',
      prompt: getPromptForCard('Speak', nativeLang, targetLangDisplayName, false),
      targetText: target,
      translation: trans,
      difficulty: tmpl.level === 'A1' ? 'easy' : tmpl.level === 'A2' ? 'medium' : 'hard',
      points: tmpl.level === 'A1' ? 1 : 2
    });
  }

  return generated;
}

/**
 * Select cards for a Single Player or Practice session:
 * 1. Filter out already-seen cards from history so no user sees duplicates.
 * 2. If weak cards exist, prioritize 20-30% weak cards for review.
 * 3. If pool is insufficient, synthesize dynamic fresh cards.
 */
export function getUniqueCardsForSession(
  targetLanguage: Language,
  nativeLanguage: Language,
  cefrLevel: CEFRLevel,
  selectedCategories: string[],
  requestedCount: number = 10,
  includeWeakCards: boolean = true
): LanguageCard[] {
  const seenIds = getSeenCardIds();
  const pool: LanguageCard[] = [];

  // 1. Gather curated cards
  const isEnNative = nativeLanguage === 'en' || nativeLanguage === 'en-US';
  const isFaNative = nativeLanguage === 'fa';
  CURATED_LANGUAGE_CARDS.forEach(card => {
    if (card.targetLanguage === targetLanguage || (targetLanguage === 'en' && card.targetLanguage === 'en-US')) {
      const matchTopic = selectedCategories.length === 0 || selectedCategories.includes(card.topic);
      const matchLevel = cefrLevel === 'all' || card.cefrLevel === cefrLevel;
      if (matchTopic && matchLevel) {
        const enOverride = isEnNative ? CURATED_EN_TRANSLATIONS[card.id] : undefined;
        let trans = enOverride?.translation || card.translation;
        let prmpt = enOverride?.prompt || card.prompt;
        let hnt = enOverride?.hint || card.hint;
        let pron = card.pronunciation;

        // Strictly prevent Persian text from leaking into non-Persian sessions
        if (!isFaNative) {
          if (isEnNative && enOverride) {
            trans = enOverride.translation;
            prmpt = enOverride.prompt || `Translate or describe this ${card.contentType.toLowerCase()} in the target language`;
            hnt = enOverride.hint || `Category: ${card.topic.replace('CAT_', '')}`;
            pron = undefined;
          } else {
            // Curated cards only have Persian translations unless enOverride is present.
            // For any other native language (nl, de, fr, es, it, etc.), skip this curated card!
            return;
          }
        }

        pool.push({
          ...card,
          nativeLanguage,
          translation: trans,
          prompt: prmpt,
          hint: hnt,
          pronunciation: pron
        });
      }
    }
  });

  // 2. Gather verified phrases from phraseBank
  const bankCards = cardsFromPhraseBank(
    [targetLanguage],
    selectedCategories,
    cefrLevel,
    nativeLanguage,
    'standard'
  );
  bankCards.forEach(card => {
    if (!pool.some(p => p.id === card.id)) {
      pool.push(card);
    }
  });
  // 3. Gather authentic C1 Sentences if level is C1, C1+ (mix), or all — never at C2
  // 3. Gather authentic C1 Sentences if level is C1, C2, or all
  if (cefrLevel === 'C1' || cefrLevel === 'C1+' || cefrLevel === 'all') {
    const c1Cards = getC1CardsForSession(targetLanguage, nativeLanguage, selectedCategories);
    c1Cards.forEach(card => {
      if (!pool.some(p => p.id === card.id)) {
        pool.push(card);
      }
    });
  }

  // 3.5 Gather authentic universal concepts for any language combination
  const conceptCards = buildCardsFromConcepts(targetLanguage, nativeLanguage, cefrLevel, selectedCategories);
  conceptCards.forEach(card => {
    if (!pool.some(p => p.id === card.id)) {
      pool.push(card);
    }
  });

  // 3.6 Merge server-driven live extra cards cached from Firestore `cards/`
  const remoteExtraCards = getCachedRemoteExtraCards();
  remoteExtraCards.forEach(card => {
    const matchTarget = card.targetLanguage === targetLanguage || (targetLanguage === 'en' && card.targetLanguage === 'en-US');
    const matchNative = !card.nativeLanguage || card.nativeLanguage === nativeLanguage;
    const matchTopic = selectedCategories.length === 0 || selectedCategories.includes(card.topic);
    const matchLevel = matchesCefrLevel(card.cefrLevel, cefrLevel);
    if (matchTarget && matchNative && matchTopic && matchLevel && !pool.some(p => p.id === card.id)) {
      pool.push({ ...card, nativeLanguage });
    }
  });

  // 4. Anti-repetition selection (respects seen history, recently-served buffer, and least-recently-seen cycles)
  const history = getSeenHistory();
  const recentlyServed = getRecentlyServedIds();
  let finalSelection: LanguageCard[] = [];
  const chosenIds = new Set<string>();

  // Build effective exclusion set: avoid repeating cards served in the last few sessions
  // whenever the pool has enough fresh cards to satisfy the request.
  const freshPool = pool.filter((c) => !recentlyServed.has(c.id));
  const useFreshExclusion = freshPool.length >= requestedCount;
  const recentExclude = useFreshExclusion ? recentlyServed : new Set<string>();

  // 4.1 If requested, inject rotated weak cards (max 20% = 1-2 cards, shuffled so they never lock!)
  if (includeWeakCards) {
    const weakItems = fisherYatesShuffle(getSavedWeakCards().filter(item => {
      const matchTarget = item.card.targetLanguage === targetLanguage || (targetLanguage === 'en' && item.card.targetLanguage === 'en-US');
      const matchNative = item.card.nativeLanguage === nativeLanguage;
      if (!isFaNative && (/[\u0600-\u06FF]/.test(item.card.translation || '') || /[\u0600-\u06FF]/.test(item.card.prompt || ''))) {
        return false;
      }
      return matchTarget && matchNative && isWithinLevel(item.card.cefrLevel, cefrLevel) && !recentExclude.has(item.card.id);
    }));
    const weakCardsToInject = weakItems.slice(0, Math.min(2, Math.max(1, Math.floor(requestedCount * 0.2)))).map(w => w.card);
    weakCardsToInject.forEach(wc => {
      if (!chosenIds.has(wc.id)) {
        chosenIds.add(wc.id);
        finalSelection.push(wc);
      }
    });
  }

  // 4.2 Include at most 1 fresh creative card (never let the tiny 5-card creative pool hijack every session!)
  const creativeCandidates = pool.filter(c => c.isCreative && !recentExclude.has(c.id) && !chosenIds.has(c.id));
  if (creativeCandidates.length > 0 && finalSelection.length < requestedCount) {
    const pickedCreative = selectCardsAntiRepetition(creativeCandidates, 1, {
      history,
      excludeIds: chosenIds,
    });
    for (const cc of pickedCreative) {
      chosenIds.add(cc.id);
      finalSelection.push(cc);
    }
  }

  // 4.3 Include at most 1 hard card of the requested level for pedagogical challenge (prefer fresh/unseen)
  const freshHardCandidates = pool.filter(c => matchesCefrLevel(c.cefrLevel, cefrLevel) && c.difficulty === 'hard' && !recentExclude.has(c.id) && !chosenIds.has(c.id));
  const hardCandidates = freshHardCandidates.length > 0
    ? freshHardCandidates
    : pool.filter(c => matchesCefrLevel(c.cefrLevel, cefrLevel) && c.difficulty === 'hard' && !chosenIds.has(c.id));
  if (hardCandidates.length > 0 && finalSelection.length < requestedCount) {
    const pickedHard = selectCardsAntiRepetition(hardCandidates, 1, {
      history,
      excludeIds: chosenIds,
    });
    for (const hc of pickedHard) {
      chosenIds.add(hc.id);
      finalSelection.push(hc);
    }
  }

  // 4.4 Pedagogical Theme Interleaving ("یه نکته توی چند تا سؤال"):
  //     Pick 1 focus topic with >= 3 unseen cards and include 2-3 DISTINCT cards sharing that theme
  //     so one communicative concept is reinforced across varied sentences instead of random noise.
  const activePool = useFreshExclusion ? freshPool : pool;
  if (finalSelection.length + 2 < requestedCount && activePool.length >= 6) {
    const byTopic = new Map<string, LanguageCard[]>();
    for (const c of activePool) {
      if (chosenIds.has(c.id) || !c.topic) continue;
      const list = byTopic.get(c.topic) || [];
      list.push(c);
      byTopic.set(c.topic, list);
    }
    const richTopics = fisherYatesShuffle(Array.from(byTopic.values()).filter((list) => list.length >= 3));
    if (richTopics.length > 0) {
      const themeCount = Math.min(3, Math.max(2, requestedCount - finalSelection.length - 4));
      const pickedTheme = selectCardsAntiRepetition(richTopics[0], themeCount, {
        history,
        excludeIds: chosenIds,
      });
      for (const tc of pickedTheme) {
        chosenIds.add(tc.id);
        finalSelection.push(tc);
      }
    }
  }

  // 5. Fill remaining slots via anti-repetition engine from the full level-locked fresh pool:
  //    Unseen first -> cooled-down weighted toward least-seen -> new cycle from least-recently-seen
  if (finalSelection.length < requestedCount) {
    const remainingCount = requestedCount - finalSelection.length;
    const pickedMain = selectCardsAntiRepetition(activePool, remainingCount, {
      history,
      excludeIds: chosenIds,
    });
    for (const card of pickedMain) {
      chosenIds.add(card.id);
      finalSelection.push(card);
    }
  }

  // 6.5 If a narrow category filter left fewer cards than requested, relax ONLY the category filter
  //     while keeping the CEFR level strictly locked (never pull off-level cards).
  if (finalSelection.length < requestedCount && selectedCategories.length > 0) {
    const sameLevelAllTopics = cardsFromPhraseBank(
      [targetLanguage],
      [],
      cefrLevel,
      nativeLanguage,
      'standard'
    ).sort(() => Math.random() - 0.5);
    for (const card of sameLevelAllTopics) {
      if (finalSelection.length >= requestedCount) break;
      if (!finalSelection.some(c => c.id === card.id)) {
        finalSelection.push(card);
      }
    }
  }

  // 7. Only if this level has too few cards at all, add generated cards — never above the chosen level
  if (finalSelection.length < requestedCount) {
    const needed = requestedCount - finalSelection.length;
    const dynamicCards = generateDynamicCards(targetLanguage, nativeLanguage, needed + 5, cefrLevel);
    for (const card of dynamicCards) {
      if (finalSelection.length >= requestedCount) break;
      if (!chosenIds.has(card.id)) {
        chosenIds.add(card.id);
        finalSelection.push(card);
      }
    }
  }

  // Final Safety Sanitize:
  // 1. Strict CEFR level lock (guarantee zero off-level leaks across all 13 levels)
  let safeSelection = cefrLevel === 'all'
    ? finalSelection
    : finalSelection.filter(c => isCardLevelAllowed(c.cefrLevel, cefrLevel));
  // 2. Ensure NO Persian text leaks into non-Persian sessions for any language (preserving CEFR lock!)
  const isArabicScriptSession = ['fa', 'ar', 'ku', 'ur'].includes(nativeLanguage) || ['fa', 'ar', 'ku', 'ur'].includes(targetLanguage);
  if (!isArabicScriptSession) {
    safeSelection = safeSelection.filter(c => {
      const allText = (c.translation || '') + ' ' + (c.targetText || '') + ' ' + (c.prompt || '');
      return !/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(allText);
    });
    // If filtering reduced the count, backfill from same-level conceptCards
    if (safeSelection.length < requestedCount) {
      for (const cc of conceptCards) {
        if (cefrLevel !== 'all' && !isCardLevelAllowed(cc.cefrLevel, cefrLevel)) continue;
        const ccAllText = (cc.translation || '') + ' ' + (cc.targetText || '') + ' ' + (cc.prompt || '');
        if (!safeSelection.some(c => c.id === cc.id) && !/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(ccAllText)) {
          safeSelection.push(cc);
          if (safeSelection.length >= requestedCount) break;
        }
      }
    }
  }

  // Two different concepts can share the same text (e.g. two «ایستگاه مرکزی قطار» rows):
  // keep only one per session, then top up from the same-level pool.
  const textKey = (c: LanguageCard) => (c.targetText || '').trim().toLowerCase().replace(/[.,!?؟;:]/g, '');
  const usedTexts = new Set<string>();
  safeSelection = safeSelection.filter(c => {
    const k = textKey(c);
    if (usedTexts.has(k)) return false;
    usedTexts.add(k);
    return true;
  });
  if (safeSelection.length < requestedCount) {
    for (const c of [...pool].sort(() => Math.random() - 0.5)) {
      if (safeSelection.length >= requestedCount) break;
      if (cefrLevel !== 'all' && !isCardLevelAllowed(c.cefrLevel, cefrLevel)) continue;
      const k = textKey(c);
      if (usedTexts.has(k) || safeSelection.some(x => x.id === c.id)) continue;
      if (!isArabicScriptSession && /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test((c.translation || '') + ' ' + (c.targetText || '') + ' ' + (c.prompt || ''))) continue;
      usedTexts.add(k);
      safeSelection.push(c);
    }
  }

  // True Fisher-Yates shuffle of final selection
  const shuffled = fisherYatesShuffle(safeSelection);

  // For A0 / Pre-A1 absolute beginners, build varied phonics cards (multi-word/multi-sound per letter,
  // interleaved & anti-repeated so learners never get stuck on "A -> Apple" every session!)
  if (cefrLevel === 'Pre-A1' || cefrLevel === 'A0') {
    const alphaCount = Math.min(6, Math.max(3, Math.floor(requestedCount * 0.6)));
    const alphaCards = getVariedA0SessionCards(
      targetLanguage,
      nativeLanguage,
      alphaCount,
      history,
      recentlyServed
    );
    // An alphabet card can teach the same word as a normal card (e.g. «Brot»): show it once
    const alphaTexts = new Set(alphaCards.map(textKey));
    const remaining = shuffled
      .filter(c => !alphaTexts.has(textKey(c)))
      .slice(0, Math.max(0, requestedCount - alphaCards.length));
    const combined = [...alphaCards, ...remaining];
    recordRecentlyServedIds(combined.map((c) => c.id));
    return tagPedagogicalRatio(combined, cefrLevel);
  }

  recordRecentlyServedIds(shuffled.map((c) => c.id));
  return tagPedagogicalRatio(shuffled, cefrLevel);
}

/**
 * Save Leaderboard score to Local Storage and Firestore
 */
export async function submitScoreToLeaderboard(entry: Omit<LeaderboardEntry, 'id'>): Promise<LeaderboardEntry> {
  const newEntry: LeaderboardEntry = {
    ...entry,
    id: `lead_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`
  };

  // Local storage
  try {
    const raw = localStorage.getItem(STORAGE_LOCAL_LEADERBOARD);
    const list: LeaderboardEntry[] = raw ? JSON.parse(raw) : [];
    list.push(newEntry);
    list.sort((a, b) => b.score - a.score);
    localStorage.setItem(STORAGE_LOCAL_LEADERBOARD, JSON.stringify(list.slice(0, 100)));
  } catch (e) {
    console.warn('Failed to save local leaderboard:', e);
  }

  // Firestore (only when signed in, attaching required uid for Firestore rules)
  if (auth.currentUser) {
    try {
      const col = collection(db, 'leaderboard');
      await addDoc(col, {
        ...newEntry,
        uid: auth.currentUser.uid,
        createdAt: serverTimestamp()
      });
    } catch (e) {
      console.warn('Could not post score to cloud leaderboard:', e);
    }
  }

  return newEntry;
}

/**
 * Fetch top leaderboard entries (merging Cloud and Local)
 */
export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  const localList: LeaderboardEntry[] = (() => {
    try {
      const raw = localStorage.getItem(STORAGE_LOCAL_LEADERBOARD);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  })();

  try {
    const col = collection(db, 'leaderboard');
    const q = query(col, orderBy('score', 'desc'), limit(30));
    const snap = await getDocs(q);
    const cloudList: LeaderboardEntry[] = [];
    snap.forEach(docSnap => {
      const d = docSnap.data();
      cloudList.push({
        id: docSnap.id,
        playerName: d.playerName || 'Anonymous',
        score: d.score || 0,
        accuracy: d.accuracy || 0,
        totalCards: d.totalCards || 0,
        targetLanguage: d.targetLanguage || 'en',
        cefrLevel: d.cefrLevel || 'all',
        date: d.date || new Date().toLocaleDateString()
      });
    });

    if (cloudList.length > 0) {
      // Merge unique by id or composite
      const map = new Map<string, LeaderboardEntry>();
      [...cloudList, ...localList].forEach(e => {
        const key = `${e.playerName}_${e.score}_${e.date}`;
        if (!map.has(key)) map.set(key, e);
      });
      return Array.from(map.values()).sort((a, b) => b.score - a.score).slice(0, 50);
    }
  } catch (e) {
    console.warn('Error fetching cloud leaderboard, falling back to local:', e);
  }

  return localList.sort((a, b) => b.score - a.score).slice(0, 50);
}

const DEFAULT_PERSONAL_RECORDS: PersonalRecords = {
  highestScore: 0,
  highestAccuracy: 0,
  longestStreak: 0,
  fastestAnswerSeconds: 0,
  totalCardsLearned: 0,
  totalRoundsCompleted: 0,
  lastUpdated: new Date().toISOString()
};

/**
 * Get the current user's personal records from localStorage
 */
export function getPersonalRecords(): PersonalRecords {
  try {
    const raw = localStorage.getItem(STORAGE_PERSONAL_RECORDS);
    if (!raw) return DEFAULT_PERSONAL_RECORDS;
    return { ...DEFAULT_PERSONAL_RECORDS, ...JSON.parse(raw) };
  } catch (e) {
    console.warn('Could not read personal records:', e);
    return DEFAULT_PERSONAL_RECORDS;
  }
}

/**
 * Update personal records and identify broken high scores
 */
export async function updatePersonalRecords(data: {
  score?: number;
  accuracy?: number;
  streak?: number;
  answerTimeSeconds?: number;
  cardsCount?: number;
  roundsCount?: number;
}): Promise<{ records: PersonalRecords; newBests: string[] }> {
  const current = getPersonalRecords();
  const newBests: string[] = [];

  const updated: PersonalRecords = {
    ...current,
    totalCardsLearned: current.totalCardsLearned + (data.cardsCount || 0),
    totalRoundsCompleted: current.totalRoundsCompleted + (data.roundsCount || 0),
    lastUpdated: new Date().toISOString()
  };

  if (typeof data.score === 'number' && data.score > current.highestScore) {
    updated.highestScore = data.score;
    newBests.push('score');
  }

  if (typeof data.accuracy === 'number' && data.accuracy > current.highestAccuracy) {
    updated.highestAccuracy = data.accuracy;
    newBests.push('accuracy');
  }

  if (typeof data.streak === 'number' && data.streak > current.longestStreak) {
    updated.longestStreak = data.streak;
    newBests.push('streak');
  }

  if (
    typeof data.answerTimeSeconds === 'number' &&
    data.answerTimeSeconds > 0 &&
    (current.fastestAnswerSeconds === 0 || data.answerTimeSeconds < current.fastestAnswerSeconds)
  ) {
    updated.fastestAnswerSeconds = Math.round(data.answerTimeSeconds * 10) / 10;
    newBests.push('speed');
  }

  try {
    localStorage.setItem(STORAGE_PERSONAL_RECORDS, JSON.stringify(updated));
  } catch (e) {
    console.warn('Could not persist personal records:', e);
  }

  // If user is authenticated, also sync with Firestore user document
  if (auth.currentUser) {
    try {
      const userRef = doc(db, 'users', auth.currentUser.uid);
      await setDoc(userRef, {
        personalRecords: updated,
        updatedAt: serverTimestamp()
      }, { merge: true });
    } catch (err) {
      console.warn('Could not sync personal records to cloud:', err);
    }
  }

  return { records: updated, newBests };
}

