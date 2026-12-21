import React from 'react';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/react';
import {
  buildShareableResultText,
  claimDailyChest,
  getLeagueMeta,
  getLifecyclePrompt,
  getRetentionProfile,
  markPostRoundWord,
  recordCompletedRound,
  rollVariableReward,
  updateNotificationPref,
} from '../src/services/retentionService';
import { getCardMasteryStatus } from '../src/services/dictionaryMasteryService';
import { getLeitnerState } from '../leitnerBoxService';
import EndGameScreen from '../screens/EndGameScreen';
import IntroScreen from '../screens/IntroScreen';
import { DEFAULT_SETTINGS } from '../constants';
import { TeamColor, type LanguageCard, type PlayedCardRecord } from '../types';

const sampleCard = (id: string, text: string, tr: string, topic = 'CAT_FOOD'): LanguageCard =>
  ({
    id,
    conceptId: id,
    targetText: text,
    translation: tr,
    targetLanguage: 'nl',
    nativeLanguage: 'fa',
    cefrLevel: 'A1',
    topic,
    difficulty: 'EASY',
    contentType: 'Sentence',
    learningMode: 'VOCABULARY',
    prompt: tr,
    points: 10,
  }) as unknown as LanguageCard;

describe('Phase 4 QA: Behavioral Retention, Quick-Start, Post-Round Review & Edge Cases', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  test('1. Recovers safely when localStorage is empty or corrupted JSON', () => {
    const empty = getRetentionProfile();
    expect(empty.gamesPlayed).toBe(0);
    expect(empty.dailyStreak).toBe(0);

    localStorage.setItem('dour_retention_profile_v1', '{corrupted-json!!!');
    const recovered = getRetentionProfile();
    expect(recovered.gamesPlayed).toBe(0);
    expect(recovered.unlockedBadges).toEqual([]);
  });

  test('2. Tracks consecutive daily streaks, resets after gap, preserves longestStreak & unlocks badges', () => {
    const c1 = sampleCard('c1', 'Een glas thee', 'یک استکان چای');
    const c2 = sampleCard('c2', 'Het station', 'ایستگاه');

    const day1 = recordCompletedRound({
      score: 120,
      playedCards: [
        { card: c1, guessedCorrectly: true, pointsEarned: 60, answeringPlayerName: 'Sara' } as PlayedCardRecord,
        { card: c2, guessedCorrectly: false, pointsEarned: 0, answeringPlayerName: 'Sara' } as PlayedCardRecord,
      ],
      mode: 'party',
      now: new Date('2026-12-10T10:00:00Z'),
    });
    expect(day1.profile.dailyStreak).toBe(1);
    expect(day1.profile.bestScore).toBe(120);
    expect(day1.profile.hardWordIds).toContain('c2');
    expect(day1.profile.masteredWordIds).toContain('c1');
    expect(day1.newlyUnlockedBadges.some((b) => b.id === 'first_spark')).toBe(true);
    expect(day1.newlyUnlockedBadges.some((b) => b.id === 'party_champion')).toBe(true);

    // Day 2 & Day 3 -> unlocks streak_3
    recordCompletedRound({ score: 80, correctCards: [c1], mode: 'solo', now: new Date('2026-12-11T10:00:00Z') });
    const day3 = recordCompletedRound({
      score: 200,
      correctCards: [c1, c2],
      mode: 'solo',
      now: new Date('2026-12-12T10:00:00Z'),
    });
    expect(day3.profile.dailyStreak).toBe(3);
    expect(day3.isNewBestScore).toBe(true);
    expect(day3.newlyUnlockedBadges.some((b) => b.id === 'streak_3')).toBe(true);
    expect(day3.variableReward?.id).toBe('new_record');

    // Skip 3 days -> streak resets to 1, longestStreak remains 3
    const day6 = recordCompletedRound({ score: 50, correctCards: [c1], mode: 'solo', now: new Date('2026-12-15T10:00:00Z') });
    expect(day6.profile.dailyStreak).toBe(1);
    expect(day6.profile.longestStreak).toBe(3);
  });

  test('3. Lifecycle prompts adapt to user state (new user, hard words, streak reminder)', () => {
    const freshPrompt = getLifecyclePrompt(getRetentionProfile(), true);
    expect(freshPrompt).toContain('۱۵ ثانیه');

    const cHard = sampleCard('c_hard', 'De vergadering', 'جلسه');
    markPostRoundWord(cHard, 'hard');
    expect(getCardMasteryStatus({ id: 'c_hard', targetText: 'De vergadering' })).toBe('new');
  });

  test('4. IntroScreen renders Quick-Start (<15s) button and triggers onQuickStart in 1 tap', () => {
    const onQuickStart = vi.fn();
    render(
      <IntroScreen
        language="fa"
        settings={DEFAULT_SETTINGS}
        onUpdateSettings={vi.fn()}
        onLanguageChange={vi.fn()}
        onNext={vi.fn()}
        onQuickStart={onQuickStart}
        onOpenSinglePlayer={vi.fn()}
        onOpenOnline={vi.fn()}
        onOpenHistory={vi.fn()}
      />
    );

    expect(screen.getByTestId('intro-retention-strip')).toBeInTheDocument();
    const quickBtn = screen.getByTestId('intro-quick-start-btn');
    fireEvent.click(quickBtn);
    expect(onQuickStart).toHaveBeenCalledTimes(1);
  });

  test('5. EndGameScreen renders variable reward, Post-Round Quick Word Review, Leitner sync, and 1-tap Copy Result (including empty playedCards edge case)', () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    const cMissed = sampleCard('c_miss_1', 'Een glas thee, alstublieft', 'یک استکان چای لطفاً');
    const cRight = sampleCard('c_ok_1', 'Centraal Station', 'ایستگاه مرکزی قطار');

    const { unmount } = render(
      <EndGameScreen
        winners={[{ id: 1, name: 'Blue', color: TeamColor.Blue, score: 100 } as any]}
        players={[{ id: 'p1', name: 'مریم', teamId: 1 } as any]}
        playedCards={[
          { card: cMissed, guessedCorrectly: false, pointsEarned: 0, answeringPlayerName: 'مریم' } as PlayedCardRecord,
          { card: cRight, guessedCorrectly: true, pointsEarned: 100, answeringPlayerName: 'مریم' } as PlayedCardRecord,
        ]}
        onRestart={vi.fn()}
        language="fa"
      />
    );

    expect(screen.getByTestId('endgame-variable-reward')).toBeInTheDocument();
    expect(screen.getByTestId('endgame-quick-review')).toBeInTheDocument();

    // Mark missed card as Hard -> syncs to retention + dictionaryMastery + Leitner
    fireEvent.click(screen.getByTestId('review-hard-c_miss_1'));
    expect(getCardMasteryStatus({ id: 'c_miss_1', targetText: cMissed.targetText })).toBe('new');
    expect(getLeitnerState().cards.some((x) => x.card?.id === 'c_miss_1')).toBe(true);

    // 1-tap Copy Result
    fireEvent.click(screen.getByTestId('endgame-copy-result-btn'));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0][0]).toContain('https://maryamjaberi.github.io/Language-Learning-Party-Game/');
    unmount();

    // Edge case: empty playedCards does not crash
    render(
      <EndGameScreen
        winners={[{ id: 1, name: 'Blue', color: TeamColor.Blue, score: 0 } as any]}
        players={[]}
        playedCards={[]}
        onRestart={vi.fn()}
        language="en"
      />
    );
    expect(screen.queryByTestId('endgame-quick-review')).toBeNull();
    expect(buildShareableResultText({ winners: [], players: [], playedCards: [], accuracy: 100, streak: 1, isRTL: false })).toContain('Dour');
    expect(rollVariableReward({ accuracy: 95, totalCards: 5, isNewBestScore: false, gamesPlayed: 2, rng: () => 0.1 })?.id).toBe('golden_precision');
  });

  test('6. Streak Freeze rescues a 1-day gap, Daily Quest Chest awards +1 freeze & +40 trophies, and Android notification bridge syncs', () => {
    const cards = [1, 2, 3, 4, 5].map((i) => sampleCard(`q_${i}`, `Word ${i}`, `کلمه ${i}`));
    const day1 = recordCompletedRound({ score: 100, correctCards: cards, mode: 'duel', now: new Date('2026-12-10T10:00:00Z') });
    expect(day1.profile.streakFreezes).toBe(1);
    expect(day1.profile.dailyStreak).toBe(1);
    expect(getLeagueMeta(day1.profile.trophies).nameEn).toBe('Bronze League');

    // All 3 daily quests completed -> claim chest (+1 freeze, +40 trophies)
    const chest = claimDailyChest(new Date('2026-12-10T10:00:00Z'));
    expect(chest.claimed).toBe(true);
    expect(chest.profile.streakFreezes).toBe(2);
    expect(chest.profile.trophies).toBeGreaterThanOrEqual(65);

    // Miss 1 full day (Dec 10 -> Dec 12): Streak Freeze automatically rescues streak!
    const day3 = recordCompletedRound({ score: 80, correctCards: [cards[0]], mode: 'solo', now: new Date('2026-12-12T10:00:00Z') });
    expect(day3.profile.dailyStreak).toBe(2);
    expect(day3.profile.streakFreezes).toBe(1);

    // Android offline notification bridge sync
    const scheduleSpy = vi.fn().mockReturnValue(true);
    (window as any).AndroidNotificationBridge = {
      isAvailable: () => true,
      requestPermission: () => true,
      scheduleDailyReminders: scheduleSpy,
      cancelDailyReminders: vi.fn(),
    };
    updateNotificationPref({ enabled: true }, [{ title: 'Test', body: 'Body' }], true);
    expect(scheduleSpy).toHaveBeenCalledTimes(1);
    delete (window as any).AndroidNotificationBridge;
  });

  test('7. IntroScreen prioritizes unified Solo card with Leitner Review & Daily Quests and keeps Meetup Map in Party', () => {
    const onOpenLeitner = vi.fn();
    const { container } = render(
      <IntroScreen
        language="fa"
        settings={DEFAULT_SETTINGS}
        onUpdateSettings={vi.fn()}
        onLanguageChange={vi.fn()}
        onNext={vi.fn()}
        onQuickStart={vi.fn()}
        onOpenLeitner={onOpenLeitner}
        onOpenSinglePlayer={vi.fn()}
        onOpenOnline={vi.fn()}
        onOpenHistory={vi.fn()}
      />
    );

    // Map is NOT in top header or on IntroScreen anymore — it lives inside Party SetupScreen!
    expect(container.querySelector('#header-meetup-map-btn')).toBeNull();
    expect(container.querySelector('#intro-party-btn')).not.toBeNull();
    expect(screen.getByTestId('intro-daily-quests')).toBeInTheDocument();
    expect(screen.getByTestId('intro-lang-level-btn')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('intro-leitner-btn'));
    expect(onOpenLeitner).toHaveBeenCalledTimes(1);
  });
});
