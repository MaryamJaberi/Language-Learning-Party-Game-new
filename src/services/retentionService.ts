import type { LanguageCard, PlayedCardRecord, Player, Team } from '../../types';
import { setItemMastery } from './dictionaryMasteryService';

export type RetentionBadgeId =
  | 'first_spark'
  | 'streak_3'
  | 'streak_7'
  | 'word_collector_15'
  | 'word_collector_50'
  | 'accuracy_ace'
  | 'party_champion';

export interface RetentionBadgeMeta {
  id: RetentionBadgeId;
  icon: string;
  titleFa: string;
  titleEn: string;
  descFa: string;
  descEn: string;
}

export const RETENTION_BADGES: Record<RetentionBadgeId, RetentionBadgeMeta> = {
  first_spark: {
    id: 'first_spark',
    icon: '⚡',
    titleFa: 'جرقهٔ اول',
    titleEn: 'First Spark',
    descFa: 'اولین دور بازی را تمام کردی!',
    descEn: 'Completed your very first round!',
  },
  streak_3: {
    id: 'streak_3',
    icon: '🔥',
    titleFa: 'استریک ۳ روزه',
    titleEn: '3-Day Streak',
    descFa: '۳ روز پیاپی تمرین و بازی کردی.',
    descEn: 'Played 3 days in a row.',
  },
  streak_7: {
    id: 'streak_7',
    icon: '🌟',
    titleFa: 'عادت طلایی ۷ روزه',
    titleEn: '7-Day Habit',
    descFa: 'یک هفتهٔ کامل پیوسته زبان تمرین کردی!',
    descEn: '7 consecutive days of language play!',
  },
  word_collector_15: {
    id: 'word_collector_15',
    icon: '📚',
    titleFa: 'کلکسیونر ۱۵ واژه',
    titleEn: '15 Words Mastered',
    descFa: '۱۵ واژه و جمله را با موفقیت یاد گرفتی.',
    descEn: 'Mastered 15 words & phrases.',
  },
  word_collector_50: {
    id: 'word_collector_50',
    icon: '🏆',
    titleFa: 'استاد ۵۰ واژه',
    titleEn: '50 Words Master',
    descFa: '۵۰ واژه و جمله در حافظهٔ بلندمدتت ثبت شد!',
    descEn: '50 words & phrases mastered!',
  },
  accuracy_ace: {
    id: 'accuracy_ace',
    icon: '🎯',
    titleFa: 'دقت ۹۰٪+',
    titleEn: 'Accuracy Ace',
    descFa: 'یک دور را با دقت بالای ۹۰ درصد تمام کردی.',
    descEn: 'Finished a round with 90%+ accuracy.',
  },
  party_champion: {
    id: 'party_champion',
    icon: '👑',
    titleFa: 'قهرمان دورهمی',
    titleEn: 'Party Champion',
    descFa: 'یک بازی گروهی را تا پایان بردی!',
    descEn: 'Completed a group party match!',
  },
};

export interface CategoryMasteryEntry {
  played: number;
  correct: number;
  level: number; // 1..5
}

export interface RetentionProfile {
  version: number;
  gamesPlayed: number;
  dailyStreak: number;
  longestStreak: number;
  lastPlayedDate: string | null; // YYYY-MM-DD
  bestScore: number;
  totalWordsReviewed: number;
  masteredWordIds: string[];
  hardWordIds: string[];
  categoryMastery: Record<string, CategoryMasteryEntry>;
  unlockedBadges: RetentionBadgeId[];
}

export interface VariableReward {
  id: string;
  icon: string;
  titleFa: string;
  titleEn: string;
  subtitleFa: string;
  subtitleEn: string;
  bonusPoints: number;
}

export interface RoundCompletionResult {
  profile: RetentionProfile;
  newlyUnlockedBadges: RetentionBadgeMeta[];
  variableReward: VariableReward | null;
  isNewBestScore: boolean;
}

const STORAGE_KEY = 'dour_retention_profile_v1';
const CANONICAL_GAME_URL = 'https://maryamjaberi.github.io/Language-Learning-Party-Game/';

const hasStorage = (): boolean =>
  typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

export function getTodayIsoDate(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function dayDiff(fromIso: string, toIso: string): number {
  const a = Date.parse(`${fromIso}T00:00:00Z`);
  const b = Date.parse(`${toIso}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 999;
  return Math.round((b - a) / (24 * 60 * 60 * 1000));
}

function createEmptyProfile(): RetentionProfile {
  return {
    version: 1,
    gamesPlayed: 0,
    dailyStreak: 0,
    longestStreak: 0,
    lastPlayedDate: null,
    bestScore: 0,
    totalWordsReviewed: 0,
    masteredWordIds: [],
    hardWordIds: [],
    categoryMastery: {},
    unlockedBadges: [],
  };
}

/**
 * Safely reads the user's client-side retention profile from localStorage.
 * Recovers cleanly from empty, missing, or corrupted JSON without throwing.
 */
export function getRetentionProfile(): RetentionProfile {
  if (!hasStorage()) return createEmptyProfile();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyProfile();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return createEmptyProfile();

    return {
      version: 1,
      gamesPlayed: typeof parsed.gamesPlayed === 'number' && parsed.gamesPlayed >= 0 ? parsed.gamesPlayed : 0,
      dailyStreak: typeof parsed.dailyStreak === 'number' && parsed.dailyStreak >= 0 ? parsed.dailyStreak : 0,
      longestStreak: typeof parsed.longestStreak === 'number' && parsed.longestStreak >= 0 ? parsed.longestStreak : 0,
      lastPlayedDate: typeof parsed.lastPlayedDate === 'string' ? parsed.lastPlayedDate : null,
      bestScore: typeof parsed.bestScore === 'number' && parsed.bestScore >= 0 ? parsed.bestScore : 0,
      totalWordsReviewed: typeof parsed.totalWordsReviewed === 'number' && parsed.totalWordsReviewed >= 0 ? parsed.totalWordsReviewed : 0,
      masteredWordIds: Array.isArray(parsed.masteredWordIds) ? parsed.masteredWordIds.filter((x: unknown) => typeof x === 'string') : [],
      hardWordIds: Array.isArray(parsed.hardWordIds) ? parsed.hardWordIds.filter((x: unknown) => typeof x === 'string') : [],
      categoryMastery: parsed.categoryMastery && typeof parsed.categoryMastery === 'object' ? parsed.categoryMastery : {},
      unlockedBadges: Array.isArray(parsed.unlockedBadges)
        ? parsed.unlockedBadges.filter((x: unknown): x is RetentionBadgeId => typeof x === 'string' && x in RETENTION_BADGES)
        : [],
    };
  } catch {
    return createEmptyProfile();
  }
}

export function saveRetentionProfile(profile: RetentionProfile): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors
  }
}

function calcCategoryLevel(correct: number): number {
  if (correct >= 40) return 5;
  if (correct >= 25) return 4;
  if (correct >= 12) return 3;
  if (correct >= 5) return 2;
  return 1;
}

/**
 * Variable Reward Engine (Nir Eyal Hook Model):
 * Generates an exciting, unpredictable micro-reward after a completed round.
 */
export function rollVariableReward(opts: {
  accuracy: number;
  totalCards: number;
  isNewBestScore: boolean;
  gamesPlayed: number;
  rng?: () => number;
}): VariableReward | null {
  const { accuracy, totalCards, isNewBestScore, gamesPlayed, rng = Math.random } = opts;
  if (totalCards <= 0) return null;

  if (isNewBestScore && gamesPlayed > 1) {
    return {
      id: 'new_record',
      icon: '🔥',
      titleFa: 'رکورد جدید شکستی!',
      titleEn: 'New Personal Record!',
      subtitleFa: 'پاداش انگیزشی +۵۰ امتیاز افتخاری ثبت شد.',
      subtitleEn: '+50 bonus honor points unlocked.',
      bonusPoints: 50,
    };
  }

  const roll = rng();
  if (accuracy >= 85 && roll < 0.55) {
    return {
      id: 'golden_precision',
      icon: '🎁',
      titleFa: 'پاداش شگفت‌انگیز دقت!',
      titleEn: 'Surprise Precision Bonus!',
      subtitleFa: 'تسلطت عالی بود — چالش سرعتی دور بعد با امتیاز ×۲ باز شد.',
      subtitleEn: 'Sharp accuracy! Next round unlocks a 2x speed challenge.',
      bonusPoints: 30,
    };
  }

  if (roll < 0.7) {
    return {
      id: 'lightning_spark',
      icon: '⚡',
      titleFa: 'دور جایزهٔ سرعتی فعال شد!',
      titleEn: 'Lightning Bonus Unlocked!',
      subtitleFa: 'همین الان یک راند کوتاه دیگر بزن تا کلمات جدید در حافظه‌ات تثبیت شوند.',
      subtitleEn: 'Play one quick rematch now to lock these words into memory.',
      bonusPoints: 20,
    };
  }

  return {
    id: 'momentum_boost',
    icon: '🌟',
    titleFa: 'شتاب یادگیری!',
    titleEn: 'Learning Momentum!',
    subtitleFa: 'کلمات سخت این دست خودکار برای تکرار هوشمند ذخیره شدند.',
    subtitleEn: 'Tricky words from this round were queued for smart review.',
    bonusPoints: 15,
  };
}

/**
 * Persists a completed round (Party or Solo), updates streak, category mastery,
 * mastered/hard words, unlocks milestone badges, and rolls a variable reward.
 */
export function recordCompletedRound(opts: {
  score: number;
  playedCards?: PlayedCardRecord[];
  weakCards?: LanguageCard[];
  correctCards?: LanguageCard[];
  mode: 'party' | 'solo' | 'duel';
  now?: Date;
  rng?: () => number;
}): RoundCompletionResult {
  const prev = getRetentionProfile();
  const today = getTodayIsoDate(opts.now);

  let nextStreak = prev.dailyStreak;
  if (!prev.lastPlayedDate) {
    nextStreak = 1;
  } else {
    const diff = dayDiff(prev.lastPlayedDate, today);
    if (diff === 1) nextStreak = prev.dailyStreak + 1;
    else if (diff > 1) nextStreak = 1;
    else if (diff === 0 && nextStreak === 0) nextStreak = 1;
  }

  const masteredSet = new Set(prev.masteredWordIds);
  const hardSet = new Set(prev.hardWordIds);
  const catMastery: Record<string, CategoryMasteryEntry> = { ...prev.categoryMastery };

  let totalCards = 0;
  let correctCount = 0;

  if (opts.playedCards && opts.playedCards.length > 0) {
    for (const rec of opts.playedCards) {
      if (!rec?.card?.id) continue;
      totalCards++;
      const cat = rec.card.topic || 'CAT_EVERYDAY';
      const cm = catMastery[cat] || { played: 0, correct: 0, level: 1 };
      cm.played += 1;
      if (rec.guessedCorrectly) {
        correctCount++;
        cm.correct += 1;
        masteredSet.add(rec.card.id);
        hardSet.delete(rec.card.id);
      } else {
        hardSet.add(rec.card.id);
      }
      cm.level = calcCategoryLevel(cm.correct);
      catMastery[cat] = cm;
    }
  } else {
    const correctList = opts.correctCards || [];
    const weakList = opts.weakCards || [];
    totalCards = correctList.length + weakList.length;
    correctCount = correctList.length;

    for (const c of correctList) {
      if (!c?.id) continue;
      masteredSet.add(c.id);
      hardSet.delete(c.id);
      const cat = c.topic || 'CAT_EVERYDAY';
      const cm = catMastery[cat] || { played: 0, correct: 0, level: 1 };
      cm.played += 1;
      cm.correct += 1;
      cm.level = calcCategoryLevel(cm.correct);
      catMastery[cat] = cm;
    }
    for (const c of weakList) {
      if (!c?.id) continue;
      hardSet.add(c.id);
      const cat = c.topic || 'CAT_EVERYDAY';
      const cm = catMastery[cat] || { played: 0, correct: 0, level: 1 };
      cm.played += 1;
      cm.level = calcCategoryLevel(cm.correct);
      catMastery[cat] = cm;
    }
  }

  const accuracy = totalCards > 0 ? Math.round((correctCount / totalCards) * 100) : 100;
  const isNewBestScore = opts.score > prev.bestScore && opts.score > 0;
  const gamesPlayed = prev.gamesPlayed + 1;

  const badgeSet = new Set<RetentionBadgeId>(prev.unlockedBadges);
  const newlyUnlocked: RetentionBadgeMeta[] = [];
  const grant = (id: RetentionBadgeId) => {
    if (!badgeSet.has(id)) {
      badgeSet.add(id);
      newlyUnlocked.push(RETENTION_BADGES[id]);
    }
  };

  if (gamesPlayed >= 1) grant('first_spark');
  if (nextStreak >= 3) grant('streak_3');
  if (nextStreak >= 7) grant('streak_7');
  if (masteredSet.size >= 15) grant('word_collector_15');
  if (masteredSet.size >= 50) grant('word_collector_50');
  if (totalCards >= 3 && accuracy >= 90) grant('accuracy_ace');
  if (opts.mode === 'party') grant('party_champion');

  const nextProfile: RetentionProfile = {
    version: 1,
    gamesPlayed,
    dailyStreak: nextStreak,
    longestStreak: Math.max(prev.longestStreak, nextStreak),
    lastPlayedDate: today,
    bestScore: Math.max(prev.bestScore, opts.score),
    totalWordsReviewed: prev.totalWordsReviewed + totalCards,
    masteredWordIds: Array.from(masteredSet).slice(-500),
    hardWordIds: Array.from(hardSet).slice(-300),
    categoryMastery: catMastery,
    unlockedBadges: Array.from(badgeSet),
  };

  saveRetentionProfile(nextProfile);

  const variableReward = rollVariableReward({
    accuracy,
    totalCards,
    isNewBestScore,
    gamesPlayed,
    rng: opts.rng,
  });

  return {
    profile: nextProfile,
    newlyUnlockedBadges: newlyUnlocked,
    variableReward,
    isNewBestScore,
  };
}

/**
 * Syncs a post-round word mastery tap ("Known" or "Hard") into BOTH retentionService
 * and dictionaryMasteryService (so anti-repetition boosts hard words in future rounds).
 */
export function markPostRoundWord(card: LanguageCard, status: 'known' | 'hard'): RetentionProfile {
  const profile = getRetentionProfile();
  const masteredSet = new Set(profile.masteredWordIds);
  const hardSet = new Set(profile.hardWordIds);

  if (status === 'known') {
    masteredSet.add(card.id);
    hardSet.delete(card.id);
    setItemMastery(card.conceptId || card.id, 'known', { text: card.targetText });
  } else {
    hardSet.add(card.id);
    masteredSet.delete(card.id);
    setItemMastery(card.conceptId || card.id, 'new', { text: card.targetText });
  }

  const next: RetentionProfile = {
    ...profile,
    masteredWordIds: Array.from(masteredSet).slice(-500),
    hardWordIds: Array.from(hardSet).slice(-300),
  };
  saveRetentionProfile(next);
  return next;
}

/**
 * Lifecycle Strategy: returns a short, motivating, Zeigarnik-effect prompt for IntroScreen.
 */
export function getLifecyclePrompt(profile: RetentionProfile, isRTL: boolean, now: Date = new Date()): string {
  const today = getTodayIsoDate(now);
  if (profile.gamesPlayed === 0) {
    return isRTL
      ? 'در کمتر از ۱۵ ثانیه اولین راند یادگیری‌ات را شروع کن!'
      : 'Start your first language round in under 15 seconds!';
  }

  if (profile.dailyStreak > 0 && profile.lastPlayedDate && profile.lastPlayedDate !== today) {
    return isRTL
      ? `استریک ${profile.dailyStreak} روزه‌ات را امروز حفظ کن — فقط یک راند کوتاه!`
      : `Keep your ${profile.dailyStreak}-day streak alive with one quick round!`;
  }

  if (profile.hardWordIds.length > 0) {
    return isRTL
      ? `${profile.hardWordIds.length} کلمهٔ سخت از دست‌های قبل منتظر تسلط تو هستند.`
      : `${profile.hardWordIds.length} tricky words from earlier rounds are ready to master.`;
  }

  const nextMilestone = profile.masteredWordIds.length < 15 ? 15 : 50;
  const remaining = Math.max(1, nextMilestone - profile.masteredWordIds.length);
  if (profile.masteredWordIds.length < 50) {
    return isRTL
      ? `فقط ${remaining} واژه دیگر تا نشان ${nextMilestone} واژه!`
      : `Only ${remaining} more words to unlock the ${nextMilestone}-word badge!`;
  }

  return isRTL
    ? `عالی پیش می‌روی! ${profile.masteredWordIds.length} واژه در حافظه‌ات ثبت شده.`
    : `Awesome progress! ${profile.masteredWordIds.length} words mastered so far.`;
}

/**
 * Builds a social-ready, emoji-formatted result summary for 1-tap Copy or Web Share.
 */
export function buildShareableResultText(opts: {
  winners: Team[];
  players: Player[];
  playedCards: PlayedCardRecord[];
  accuracy: number;
  streak: number;
  isRTL: boolean;
  newBadgeCount?: number;
}): string {
  const { winners, players, playedCards, accuracy, streak, isRTL, newBadgeCount = 0 } = opts;
  const isTie = winners.length > 1;
  const winnerLabel = winners
    .map((w) => {
      const names = players.filter((p) => p.teamId === w.id).map((p) => p.name).join(' & ');
      return names || String(w.color);
    })
    .join(' / ');

  const total = playedCards.length;
  const correct = playedCards.filter((c) => c.guessedCorrectly).length;

  if (isRTL) {
    const lines = [
      '🎉 نتیجهٔ بازی «دور: زبان»',
      isTie ? `🤝 مساوی هیجان‌انگیز: ${winnerLabel}` : `🏆 برنده: ${winnerLabel}`,
      `🎯 دقت یادگیری: ${accuracy}% (${correct} از ${total} کارت)`,
      streak > 0 ? `🔥 استریک روزانه: ${streak} روز` : '',
      newBadgeCount > 0 ? `🏅 ${newBadgeCount} نشان جدید باز شد!` : '',
      `👇 راند بعدی با ما بازی کن:\n${CANONICAL_GAME_URL}`,
    ].filter(Boolean);
    return lines.join('\n');
  }

  const lines = [
    '🎉 Dour: Language Party Result',
    isTie ? `🤝 Epic Tie: ${winnerLabel}` : `🏆 Winner: ${winnerLabel}`,
    `🎯 Accuracy: ${accuracy}% (${correct}/${total} cards)`,
    streak > 0 ? `🔥 Daily Streak: ${streak}d` : '',
    newBadgeCount > 0 ? `🏅 ${newBadgeCount} new badge(s) unlocked!` : '',
    `👇 Join the next round:\n${CANONICAL_GAME_URL}`,
  ].filter(Boolean);
  return lines.join('\n');
}
