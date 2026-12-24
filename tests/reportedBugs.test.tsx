import { describe, it, expect, beforeEach } from 'vitest';
import type { LanguageCard } from '../types';
import { getPublicDisplayName } from '../meetupService';
import {
  MAX_LEITNER_CARDS, LEITNER_INTERVALS, enrollMissedCardsInLeitner, getDueLeitnerCards, getLeitnerState, saveLeitnerState,
} from '../leitnerBoxService';
import { getUniqueCardsForSession } from '../contentEngine';
import { loadDecksIfNeeded } from '../phraseBank';
import { buildMistakeReviewSession } from '../mistakeReviewService';
import { getActiveStreak, getLifecyclePrompt, getRetentionProfile, recordCompletedRound } from '../src/services/retentionService';

const card = (id: string, extra: Partial<LanguageCard> = {}): LanguageCard => ({
  id, targetText: `t-${id}`, translation: `n-${id}`, targetLanguage: 'nl', nativeLanguage: 'en',
  topic: 'CAT_EVERYDAY', cefrLevel: 'A1', contentType: 'Vocabulary', learningMode: 'Translate',
  difficulty: 'easy', points: 1, prompt: '', ...extra,
} as LanguageCard);

beforeEach(() => localStorage.clear());

describe('public meetup name', () => {
  it('never contains any part of the email address', () => {
    const user = { displayName: null, email: 'secret.person@example.com' };
    expect(getPublicDisplayName(user)).toBe('Player');
    expect(getPublicDisplayName({ displayName: 'secret.person@example.com' })).toBe('Player');
    expect(getPublicDisplayName({ displayName: ' Sara ' })).toBe('Sara');
  });
});

describe('Leitner box', () => {
  const fill = (boxIndex: number) => {
    const state = getLeitnerState();
    state.cards = Array.from({ length: MAX_LEITNER_CARDS }, (_, i) => ({
      id: `c${i}`, cardId: `c${i}`, card: card(`c${i}`), boxIndex, dateAdded: '2026-01-01',
      lastReviewedDate: '', nextReviewDate: '2026-01-01', reviewHistory: [],
    }));
    saveLeitnerState(state);
  };

  it('accepts a new card when the box is full of mastered cards', () => {
    fill(LEITNER_INTERVALS.length);
    enrollMissedCardsInLeitner([card('fresh')]);
    const ids = getLeitnerState().cards.map(c => c.cardId);
    expect(ids).toContain('fresh');
    expect(ids).toHaveLength(MAX_LEITNER_CARDS);
  });

  it('never drops cards that are still being learned, and still demotes missed ones after the cap', () => {
    fill(1);
    enrollMissedCardsInLeitner([card('fresh'), card('c5')]);
    const cards = getLeitnerState().cards;
    expect(cards).toHaveLength(MAX_LEITNER_CARDS);
    expect(cards.some(c => c.cardId === 'fresh')).toBe(false);
    expect(cards.find(c => c.cardId === 'c5')?.boxIndex).toBe(0);
  });

  it('asks in the language of the card, not the box default (fa)', () => {
    enrollMissedCardsInLeitner([card('x', { targetLanguage: 'es', nativeLanguage: 'en' })]);
    const [due] = getDueLeitnerCards(getLeitnerState());
    expect(due.entertainingQuestion).not.toMatch(/[\u0600-\u06FF]/);
  });
});

describe('mistake review', () => {
  it('keeps one language pair per session', () => {
    const rec = (c: LanguageCard) => ({
      id: c.id, cardId: c.id, card: c, userWrongAnswer: '', correctAnswer: '', mode: 'party',
      timestamp: '', mistakeCount: 1, reviewedCount: 0, mastered: false,
    });
    localStorage.setItem('dor_mistakes_bank', JSON.stringify([rec(card('a')), rec(card('b', { targetLanguage: 'de' }))]));
    const session = buildMistakeReviewSession();
    expect(session.targetLanguage).toBe('nl');
    expect(new Set(session.cards.map(c => c.targetLanguage))).toEqual(new Set(['nl']));
  });
});

describe('daily streak', () => {
  it('is not shown as alive after it has expired', () => {
    recordCompletedRound({ score: 1, mode: 'solo', now: new Date(2026, 5, 1) });
    const p = getRetentionProfile();
    expect(getActiveStreak(p, new Date(2026, 5, 2))).toBe(1);
    expect(getActiveStreak(p, new Date(2026, 5, 3))).toBe(1); // one freeze
    expect(getActiveStreak(p, new Date(2026, 5, 10))).toBe(0);
    expect(getLifecyclePrompt(p, false, new Date(2026, 5, 10))).not.toMatch(/alive/);
  });

  it('counts a finished duel for the daily quest without crediting words', () => {
    recordCompletedRound({ score: 0, mode: 'duel' });
    const p = getRetentionProfile();
    expect(p.dailyQuests?.quests.find(q => q.id === 'play_blitz')?.progress).toBe(1);
    expect(p.masteredWordIds).toEqual([]);
  });
});

describe('beginner session', () => {
  it('never shows a word twice when an alphabet card teaches the same word', async () => {
    await loadDecksIfNeeded(['de', 'fa', 'en']);
    for (let i = 0; i < 60; i++) {
      const texts = getUniqueCardsForSession('de', 'fa', 'Pre-A1', [], 20, false)
        .map(c => c.targetText.trim().toLowerCase().replace(/[.,!?؟;:]/g, ''));
      expect(new Set(texts).size).toBe(texts.length);
      expect(texts.length).toBeGreaterThanOrEqual(10);
    }
  });
});
