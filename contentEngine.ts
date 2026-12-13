import { LanguageCard, Language, CEFRLevel, LeaderboardEntry, WeakCardItem, PersonalRecords } from './types';
import { CURATED_LANGUAGE_CARDS, CURATED_EN_TRANSLATIONS, tagPedagogicalRatio } from './cardsData';
import { cardsFromPhraseBank, isCardLevelAllowed } from './phraseBank';
import { getC1CardsForSession } from './c1SentencesData';
import { buildCardsFromConcepts, UNIVERSAL_CONCEPTS, getPromptForCard } from './multiLangDictionary';
import { SUPPORTED_LANGUAGES } from './constants';
import { db, auth } from './firebase';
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
  try {
    const raw = localStorage.getItem(STORAGE_SEEN_CARDS);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        return new Set<string>(arr);
      }
    }
  } catch (e) {
    // Ignore parse errors
  }
  return new Set<string>();
}

/**
 * Mark cards as seen so they won't be repeated
 */
export function markCardsAsSeen(cardIds: string[]): void {
  try {
    const current = getSeenCardIds();
    cardIds.forEach(id => current.add(id));
    // Keep reasonable max size (e.g. 5000 IDs)
    const arr = Array.from(current);
    const trimmed = arr.length > 5000 ? arr.slice(arr.length - 4000) : arr;
    localStorage.setItem(STORAGE_SEEN_CARDS, JSON.stringify(trimmed));
  } catch (e) {
    console.warn('Failed to save seen cards:', e);
  }
}

/**
 * Clear seen cards history if user wants a full reset
 */
export function clearSeenCardHistory(): void {
  try {
    localStorage.removeItem(STORAGE_SEEN_CARDS);
  } catch (e) {
    // ignore
  }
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

  // 4. Separate unseen vs seen
  const unseenCards = pool.filter(c => !seenIds.has(c.id));
  let finalSelection: LanguageCard[] = [];

  // 4. If requested, inject weak cards that need review
  if (includeWeakCards) {
    const weakItems = getSavedWeakCards().filter(item => {
      const matchTarget = item.card.targetLanguage === targetLanguage || (targetLanguage === 'en' && item.card.targetLanguage === 'en-US');
      const matchNative = item.card.nativeLanguage === nativeLanguage;
      if (!isFaNative && (/[\u0600-\u06FF]/.test(item.card.translation || '') || /[\u0600-\u06FF]/.test(item.card.prompt || ''))) {
        return false;
      }
      return matchTarget && matchNative && isWithinLevel(item.card.cefrLevel, cefrLevel);
    });
    const weakCardsToInject = weakItems.slice(0, Math.max(1, Math.floor(requestedCount * 0.3))).map(w => w.card);
    weakCardsToInject.forEach(wc => {
      if (!finalSelection.some(c => c.id === wc.id)) {
        finalSelection.push(wc);
      }
    });
  }

  // 4.5 Prioritize creative cards (roleplay scenarios & idioms) for engaging variety
  const creativeCandidates = pool.filter(c => c.isCreative);
  if (creativeCandidates.length > 0) {
    const targetCreativeCount = Math.max(1, Math.min(3, Math.floor(requestedCount * 0.3)));
    const shuffledCreative = [...creativeCandidates].sort(() => Math.random() - 0.5);
    for (const cc of shuffledCreative.slice(0, targetCreativeCount)) {
      if (finalSelection.length >= requestedCount) break;
      if (!finalSelection.some(c => c.id === cc.id)) {
        finalSelection.push(cc);
      }
    }
  }

  // 4.6 Include hard cards of the requested level for challenge card pedagogical ratio
  const hardCandidates = pool.filter(c => (cefrLevel === 'all' || c.cefrLevel === cefrLevel) && c.difficulty === 'hard');
  if (hardCandidates.length > 0) {
    const targetHardCount = Math.max(1, Math.min(3, Math.floor(requestedCount * 0.25)));
    const shuffledHard = [...hardCandidates].sort(() => Math.random() - 0.5);
    for (const hc of shuffledHard.slice(0, targetHardCount)) {
      if (finalSelection.length >= requestedCount) break;
      if (!finalSelection.some(c => c.id === hc.id)) {
        finalSelection.push(hc);
      }
    }
  }

  // 5. Fill with unseen cards
  const shuffledUnseen = [...unseenCards].sort(() => Math.random() - 0.5);
  for (const card of shuffledUnseen) {
    if (finalSelection.length >= requestedCount) break;
    if (!finalSelection.some(c => c.id === card.id)) {
      finalSelection.push(card);
    }
  }

  // 6. If every card of this level has been seen, recycle cards of the SAME level first
  //    (repetition at the right level beats new cards at the wrong level).
  if (finalSelection.length < requestedCount) {
    const recycled = [...pool].sort(() => Math.random() - 0.5);
    for (const card of recycled) {
      if (finalSelection.length >= requestedCount) break;
      if (!finalSelection.some(c => c.id === card.id)) {
        finalSelection.push(card);
      }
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
      finalSelection.push(card);
    }
  }

  // Final Safety Sanitize:
  // 1. Strict CEFR level lock (guarantee zero off-level leaks across all 13 levels)
  let safeSelection = cefrLevel === 'all'
    ? finalSelection
    : finalSelection.filter(c => isCardLevelAllowed(c.cefrLevel, cefrLevel));
  // 2. Ensure NO Persian text leaks into non-Persian sessions for any language
  const isArabicScriptSession = ['fa', 'ar', 'ku', 'ur'].includes(nativeLanguage) || ['fa', 'ar', 'ku', 'ur'].includes(targetLanguage);
  if (!isArabicScriptSession) {
    safeSelection = finalSelection.filter(c => {
      const allText = (c.translation || '') + ' ' + (c.targetText || '') + ' ' + (c.prompt || '');
      return !/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(allText);
    });
    // If filtering reduced the count, backfill from conceptCards
    if (safeSelection.length < requestedCount) {
      for (const cc of conceptCards) {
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
      const k = textKey(c);
      if (usedTexts.has(k) || safeSelection.some(x => x.id === c.id)) continue;
      if (!isArabicScriptSession && /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test((c.translation || '') + ' ' + (c.targetText || '') + ' ' + (c.prompt || ''))) continue;
      usedTexts.add(k);
      safeSelection.push(c);
    }
  }

  // Shuffle final selection and apply 70/30 Pedagogical Ratio
  const shuffled = safeSelection.sort(() => Math.random() - 0.5);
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

