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

export interface DailyQuestItem {
  id: 'play_blitz' | 'review_words' | 'accuracy_streak';
  titleFa: string;
  titleEn: string;
  target: number;
  progress: number;
}

export interface DailyQuestState {
  date: string; // YYYY-MM-DD
  quests: DailyQuestItem[];
  chestClaimed: boolean;
}

export interface NotificationSchedulePref {
  enabled: boolean;
  wordsPerDay: 2 | 3;
  hours: number[]; // e.g. [10, 15, 20]
  streakRescueHour: number; // e.g. 21
}

export interface RetentionProfile {
  version: number;
  gamesPlayed: number;
  dailyStreak: number;
  longestStreak: number;
  streakFreezes: number;
  lastStreakSavedDate: string | null;
  trophies: number;
  lastPlayedDate: string | null; // YYYY-MM-DD
  bestScore: number;
  totalWordsReviewed: number;
  masteredWordIds: string[];
  hardWordIds: string[];
  categoryMastery: Record<string, CategoryMasteryEntry>;
  unlockedBadges: RetentionBadgeId[];
  dailyQuests?: DailyQuestState;
  notificationPref?: NotificationSchedulePref;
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

/** The streak that is still alive today: 0 once the last play is too old (one freeze covers one missed day). */
export function getActiveStreak(profile: RetentionProfile, now: Date = new Date()): number {
  if (!profile.lastPlayedDate) return 0;
  const gap = dayDiff(profile.lastPlayedDate, getTodayIsoDate(now));
  if (gap <= 1 || (gap === 2 && profile.streakFreezes > 0)) return profile.dailyStreak;
  return 0;
}

function createDailyQuests(today: string): DailyQuestState {
  return {
    date: today,
    chestClaimed: false,
    quests: [
      { id: 'play_blitz', titleFa: '۱ راند فوری یا دوئل بازی کن', titleEn: 'Play 1 quick round or duel', target: 1, progress: 0 },
      { id: 'review_words', titleFa: '۵ واژه یا جمله تمرین کن', titleEn: 'Practice 5 words or phrases', target: 5, progress: 0 },
      { id: 'accuracy_streak', titleFa: 'دقت ۷۰٪+ در یک دست بگیر', titleEn: 'Score 70%+ accuracy in a round', target: 1, progress: 0 },
    ],
  };
}

const DEFAULT_NOTIFICATION_PREF: NotificationSchedulePref = {
  enabled: false,
  wordsPerDay: 3,
  hours: [10, 15, 20],
  streakRescueHour: 21,
};

function createEmptyProfile(): RetentionProfile {
  return {
    version: 1,
    gamesPlayed: 0,
    dailyStreak: 0,
    longestStreak: 0,
    streakFreezes: 1,
    lastStreakSavedDate: null,
    trophies: 0,
    lastPlayedDate: null,
    bestScore: 0,
    totalWordsReviewed: 0,
    masteredWordIds: [],
    hardWordIds: [],
    categoryMastery: {},
    unlockedBadges: [],
    dailyQuests: createDailyQuests(getTodayIsoDate()),
    notificationPref: { ...DEFAULT_NOTIFICATION_PREF },
  };
}

export function getLeagueMeta(trophies: number): { icon: string; nameFa: string; nameEn: string; nextAt: number } {
  if (trophies >= 1000) return { icon: '💎', nameFa: 'لیگ الماس', nameEn: 'Diamond League', nextAt: 1500 };
  if (trophies >= 500) return { icon: '🔷', nameFa: 'لیگ یاقوت', nameEn: 'Sapphire League', nextAt: 1000 };
  if (trophies >= 250) return { icon: '🥇', nameFa: 'لیگ طلا', nameEn: 'Gold League', nextAt: 500 };
  if (trophies >= 100) return { icon: '🥈', nameFa: 'لیگ نقره', nameEn: 'Silver League', nextAt: 250 };
  return { icon: '🥉', nameFa: 'لیگ برنز', nameEn: 'Bronze League', nextAt: 100 };
}

/**
 * Safely reads the user's client-side retention profile from localStorage.
 * Recovers cleanly from empty, missing, or corrupted JSON without throwing.
 */
export function getRetentionProfile(now: Date = new Date()): RetentionProfile {
  if (!hasStorage()) return createEmptyProfile();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyProfile();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return createEmptyProfile();

    const today = getTodayIsoDate(now);
    const rawQuests = parsed.dailyQuests && parsed.dailyQuests.date === today ? parsed.dailyQuests : createDailyQuests(today);
    const rawNotif = parsed.notificationPref && typeof parsed.notificationPref === 'object'
      ? {
          enabled: Boolean(parsed.notificationPref.enabled),
          wordsPerDay: parsed.notificationPref.wordsPerDay === 2 ? 2 : 3,
          hours: Array.isArray(parsed.notificationPref.hours) && parsed.notificationPref.hours.length > 0
            ? parsed.notificationPref.hours.filter((h: unknown) => typeof h === 'number' && h >= 7 && h <= 22)
            : [10, 15, 20],
          streakRescueHour: typeof parsed.notificationPref.streakRescueHour === 'number' ? parsed.notificationPref.streakRescueHour : 21,
        } as NotificationSchedulePref
      : { ...DEFAULT_NOTIFICATION_PREF };

    return {
      version: 1,
      gamesPlayed: typeof parsed.gamesPlayed === 'number' && parsed.gamesPlayed >= 0 ? parsed.gamesPlayed : 0,
      dailyStreak: typeof parsed.dailyStreak === 'number' && parsed.dailyStreak >= 0 ? parsed.dailyStreak : 0,
      longestStreak: typeof parsed.longestStreak === 'number' && parsed.longestStreak >= 0 ? parsed.longestStreak : 0,
      streakFreezes: typeof parsed.streakFreezes === 'number' && parsed.streakFreezes >= 0 ? parsed.streakFreezes : 1,
      lastStreakSavedDate: typeof parsed.lastStreakSavedDate === 'string' ? parsed.lastStreakSavedDate : null,
      trophies: typeof parsed.trophies === 'number' && parsed.trophies >= 0 ? parsed.trophies : 0,
      lastPlayedDate: typeof parsed.lastPlayedDate === 'string' ? parsed.lastPlayedDate : null,
      bestScore: typeof parsed.bestScore === 'number' && parsed.bestScore >= 0 ? parsed.bestScore : 0,
      totalWordsReviewed: typeof parsed.totalWordsReviewed === 'number' && parsed.totalWordsReviewed >= 0 ? parsed.totalWordsReviewed : 0,
      masteredWordIds: Array.isArray(parsed.masteredWordIds) ? parsed.masteredWordIds.filter((x: unknown) => typeof x === 'string') : [],
      hardWordIds: Array.isArray(parsed.hardWordIds) ? parsed.hardWordIds.filter((x: unknown) => typeof x === 'string') : [],
      categoryMastery: parsed.categoryMastery && typeof parsed.categoryMastery === 'object' ? parsed.categoryMastery : {},
      unlockedBadges: Array.isArray(parsed.unlockedBadges)
        ? parsed.unlockedBadges.filter((x: unknown): x is RetentionBadgeId => typeof x === 'string' && x in RETENTION_BADGES)
        : [],
      dailyQuests: rawQuests,
      notificationPref: rawNotif,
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
  let nextFreezes = prev.streakFreezes;
  let lastStreakSavedDate = prev.lastStreakSavedDate;

  if (!prev.lastPlayedDate) {
    nextStreak = 1;
  } else {
    const diff = dayDiff(prev.lastPlayedDate, today);
    if (diff === 1) {
      nextStreak = prev.dailyStreak + 1;
    } else if (diff === 2 && nextFreezes > 0 && prev.dailyStreak > 0) {
      // Auto-consume 1 Streak Freeze to rescue a 1-day gap!
      nextFreezes -= 1;
      nextStreak = prev.dailyStreak + 1;
      lastStreakSavedDate = today;
    } else if (diff > 1) {
      nextStreak = 1;
    } else if (diff === 0 && nextStreak === 0) {
      nextStreak = 1;
    }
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

  // Update Daily Quests progress
  const currentQuests = prev.dailyQuests && prev.dailyQuests.date === today ? prev.dailyQuests : createDailyQuests(today);
  const updatedQuests: DailyQuestState = {
    ...currentQuests,
    quests: currentQuests.quests.map((q) => {
      if (q.id === 'play_blitz') return { ...q, progress: Math.min(q.target, q.progress + 1) };
      if (q.id === 'review_words') return { ...q, progress: Math.min(q.target, q.progress + totalCards) };
      if (q.id === 'accuracy_streak' && accuracy >= 70 && totalCards > 0) return { ...q, progress: q.target };
      return q;
    }),
  };

  const earnedTrophies = opts.mode === 'duel' ? (accuracy >= 60 ? 25 : 10) : Math.max(5, Math.round(accuracy / 10));

  const nextProfile: RetentionProfile = {
    version: 1,
    gamesPlayed,
    dailyStreak: nextStreak,
    longestStreak: Math.max(prev.longestStreak, nextStreak),
    streakFreezes: nextFreezes,
    lastStreakSavedDate,
    trophies: prev.trophies + earnedTrophies,
    lastPlayedDate: today,
    bestScore: Math.max(prev.bestScore, opts.score),
    totalWordsReviewed: prev.totalWordsReviewed + totalCards,
    masteredWordIds: Array.from(masteredSet).slice(-500),
    hardWordIds: Array.from(hardSet).slice(-300),
    categoryMastery: catMastery,
    unlockedBadges: Array.from(badgeSet),
    dailyQuests: updatedQuests,
    notificationPref: prev.notificationPref || { ...DEFAULT_NOTIFICATION_PREF },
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

  const activeStreak = getActiveStreak(profile, now);
  if (activeStreak > 0 && profile.lastPlayedDate !== today) {
    return isRTL
      ? `استریک ${activeStreak} روزه‌ات را امروز حفظ کن — فقط یک راند کوتاه!`
      : `Keep your ${activeStreak}-day streak alive with one quick round!`;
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

/**
 * Claims the Daily Quest Chest once all 3 daily quests are completed:
 * grants +1 Streak Freeze and +40 League Trophies!
 */
export function claimDailyChest(now: Date = new Date()): { claimed: boolean; profile: RetentionProfile } {
  const profile = getRetentionProfile(now);
  const dq = profile.dailyQuests;
  if (!dq || dq.chestClaimed) return { claimed: false, profile };
  const allDone = dq.quests.every((q) => q.progress >= q.target);
  if (!allDone) return { claimed: false, profile };

  const next: RetentionProfile = {
    ...profile,
    streakFreezes: profile.streakFreezes + 1,
    trophies: profile.trophies + 40,
    dailyQuests: { ...dq, chestClaimed: true },
  };
  saveRetentionProfile(next);
  return { claimed: true, profile: next };
}

export interface MicroWordNotificationItem {
  title: string;
  body: string;
}

/**
 * Updates daily micro-word & streak-rescue notification preferences and
 * syncs them to the native Android offline AlarmManager bridge when running in Android WebView.
 */
export function updateNotificationPref(
  patch: Partial<NotificationSchedulePref>,
  sampleWords: MicroWordNotificationItem[] = [],
  isRTL: boolean = true
): RetentionProfile {
  const profile = getRetentionProfile();
  const nextPref: NotificationSchedulePref = {
    ...(profile.notificationPref || DEFAULT_NOTIFICATION_PREF),
    ...patch,
  };
  const next: RetentionProfile = {
    ...profile,
    notificationPref: nextPref,
  };
  saveRetentionProfile(next);
  syncAndroidNotifications(next, sampleWords, isRTL);
  return next;
}

/**
 * Pushes scheduled daily micro-words & evening streak-rescue reminders
 * to the native Android WebView bridge (`window.AndroidNotificationBridge`) if available.
 */
export function syncAndroidNotifications(
  profile: RetentionProfile,
  words: MicroWordNotificationItem[],
  isRTL: boolean = true
): boolean {
  if (typeof window === 'undefined') return false;
  const bridge = (window as unknown as {
    AndroidNotificationBridge?: {
      isAvailable?: () => boolean;
      requestPermission?: () => boolean;
      scheduleDailyReminders?: (payloadJson: string) => boolean;
      cancelDailyReminders?: () => void;
    };
  }).AndroidNotificationBridge;

  if (!bridge) return false;
  const pref = profile.notificationPref;
  if (!pref?.enabled) {
    try { bridge.cancelDailyReminders?.(); } catch {}
    return true;
  }

  try {
    bridge.requestPermission?.();
    const payload = {
      hours: pref.hours.slice(0, pref.wordsPerDay),
      streakRescueHour: pref.streakRescueHour,
      streak: getActiveStreak(profile),
      rescueTitle: isRTL ? '🔥 استریکت در خطره!' : '🔥 Keep your streak alive!',
      rescueBody: isRTL
        ? `فقط یک راند کوتاه بزن تا استریک ${Math.max(1, getActiveStreak(profile))} روزه‌ات نسوزه!`
        : `Play one quick round to protect your ${Math.max(1, getActiveStreak(profile))}-day streak!`,
      words: words.slice(0, 12),
    };
    return Boolean(bridge.scheduleDailyReminders?.(JSON.stringify(payload)));
  } catch {
    return false;
  }
}

