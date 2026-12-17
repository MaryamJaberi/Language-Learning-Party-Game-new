import React from 'react';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/react';
import PictureDictionaryScreen from '../screens/PictureDictionaryScreen';
import {
  isTrueSentenceText,
  normalizeSentenceKey,
  orderDictionaryItems,
  setItemMastery,
  enrollDictionaryItemInLeitner,
  getMasteryMap,
} from '../src/services/dictionaryMasteryService';
import { selectCardsAntiRepetition } from '../src/engine/antiRepetition';
import { getLeitnerState } from '../leitnerBoxService';
import { sound } from '../soundManager';
import type { LanguageCard } from '../types';

describe('Picture Dictionary smart learning, dedup, alternating TTS & Leitner', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  test('1. Filters single words out of Sentences tab', () => {
    expect(isTrueSentenceText('basketbal')).toBe(false);
    expect(isTrueSentenceText('glas')).toBe(false);
    expect(isTrueSentenceText('fornuis')).toBe(false);
    expect(isTrueSentenceText('groot')).toBe(false);
    expect(isTrueSentenceText('Ik sta meestal om zeven uur op.')).toBe(true);
    expect(isTrueSentenceText('Can we share a dessert?')).toBe(true);
  });

  test('2. Normalizes near-identical sentences (om zeven uur === om 7 uur, می‌شوم === می‌شم)', () => {
    expect(normalizeSentenceKey('Ik sta meestal om zeven uur op.')).toBe(
      normalizeSentenceKey('Ik sta meestal om 7 uur op')
    );
    expect(normalizeSentenceKey('معمولاً ساعت هفت بیدار می‌شوم.')).toBe(
      normalizeSentenceKey('معمولاً ساعت ۷ بیدار می‌شم')
    );
  });

  test('3. PictureDictionaryScreen has no popup and alternates normal (1.0) / slow (0.68) TTS per card', () => {
    const speakSpy = vi.spyOn(sound, 'speak').mockImplementation(() => {});
    render(
      <PictureDictionaryScreen
        language="fa"
        isRTL
        targetLanguage="nl"
        nativeLanguage="fa"
        onExit={vi.fn()}
      />
    );

    const playBtn = screen.getByTestId('dict-play-mother');
    fireEvent.click(playBtn);
    fireEvent.click(playBtn);
    fireEvent.click(playBtn);
    fireEvent.click(playBtn);

    expect(screen.queryByTestId('dict-card-modal')).toBeNull();
    expect(speakSpy).toHaveBeenCalledTimes(4);
    expect(speakSpy.mock.calls[0][2]?.rate).toBe(1.0);
    expect(speakSpy.mock.calls[1][2]?.rate).toBe(0.68);
    expect(speakSpy.mock.calls[2][2]?.rate).toBe(1.0);
    expect(speakSpy.mock.calls[3][2]?.rate).toBe(0.68);
  });

  test('4. Marking a word New exposes +Leitner and enrolls it into Leitner Box 1', () => {
    render(
      <PictureDictionaryScreen
        language="fa"
        isRTL
        targetLanguage="nl"
        nativeLanguage="fa"
        onExit={vi.fn()}
      />
    );

    expect(screen.queryByTestId('dict-leitner-mother')).toBeNull();
    fireEvent.click(screen.getByTestId('dict-new-mother'));

    const leitnerBtn = screen.getByTestId('dict-leitner-mother');
    expect(leitnerBtn).toBeInTheDocument();
    fireEvent.click(leitnerBtn);

    const state = getLeitnerState();
    expect(state.cards.some((c) => c.card?.id === 'dict_d_mother_nl')).toBe(true);
    expect(getMasteryMap()['d_mother']?.addedToLeitner).toBe(true);
  });

  test('5. Mastery status feeds directly into anti-repetition game algorithm (New boosted, Known deprioritized)', () => {
    const cards: LanguageCard[] = [
      { id: 'c_known', conceptId: 'c_known', targetText: 'known word', translation: 'بلدم', cefrLevel: 'A1', difficulty: 'EASY', category: 'CAT_EVERYDAY' } as any,
      { id: 'c_normal', conceptId: 'c_normal', targetText: 'normal word', translation: 'معمولی', cefrLevel: 'A1', difficulty: 'EASY', category: 'CAT_EVERYDAY' } as any,
      { id: 'c_new', conceptId: 'c_new', targetText: 'new word', translation: 'جدید', cefrLevel: 'A1', difficulty: 'EASY', category: 'CAT_EVERYDAY' } as any,
    ];

    setItemMastery('c_known', 'known', { text: 'known word' });
    setItemMastery('c_new', 'new', { text: 'new word' });

    const picked = selectCardsAntiRepetition(cards, 2, { history: {}, rng: () => 0.5 });
    expect(picked.map((c) => c.id)).toEqual(['c_new', 'c_normal']);
  });

  test('6. orderDictionaryItems places New first, Known last, and randomizes order', () => {
    const items = [
      { id: 'a', text: 'alpha' },
      { id: 'b', text: 'beta' },
      { id: 'c', text: 'gamma' },
      { id: 'd', text: 'delta' },
    ];
    setItemMastery('d_a', 'known', { text: 'alpha' });
    setItemMastery('d_d', 'new', { text: 'delta' });

    const ordered = orderDictionaryItems(items, (x) => `d_${x.id}`, (x) => x.text, () => 0.42);
    expect(ordered[0].id).toBe('d');
    expect(ordered[ordered.length - 1].id).toBe('a');

    // Direct helper test for Leitner enrollment
    enrollDictionaryItemInLeitner({
      key: 'c_test_sent',
      targetText: 'Ik ga naar huis',
      translation: 'می‌روم خانه',
      targetLanguage: 'nl',
      nativeLanguage: 'fa',
    });
    expect(getLeitnerState().cards.some((c) => c.card?.id === 'dict_c_test_sent_nl')).toBe(true);
  });
});
