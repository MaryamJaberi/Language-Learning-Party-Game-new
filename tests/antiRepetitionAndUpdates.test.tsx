import React from 'react';
import { describe, test, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  DEVICE_ID_STORAGE_KEY,
  SeenHistoryMap,
  clearAllSeenHistory,
  getOrCreateDeviceId,
  getSeenHistory,
  matchesCefrLevel,
  mergeSeenHistories,
  recordCardsSeen,
  selectCardsAntiRepetition,
} from '../src/engine/antiRepetition';
import { resolveContentAssetUrl } from '../contentStore';
import {
  compareSemver,
  evaluateVersionStatus,
  isUpdateDismissed,
} from '../src/services/versionCheckService';
import UpdateGate from '../components/UpdateGate';
import { LanguageCard } from '../types';

function makeMockCards(count: number, level: LanguageCard['cefrLevel'] = 'A1'): LanguageCard[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `card_${level}_${i + 1}`,
    targetLanguage: 'nl',
    nativeLanguage: 'fa',
    cefrLevel: level,
    topic: 'CAT_EVERYDAY',
    contentType: 'Phrase',
    learningMode: 'Speak',
    prompt: 'Describe',
    targetText: `Target ${i + 1}`,
    translation: `ترجمه ${i + 1}`,
    difficulty: 'easy',
    points: 1,
  }));
}

describe('Priority 1: Anti-Repetition Algorithm', () => {
  beforeEach(() => {
    localStorage.clear();
    clearAllSeenHistory();
    vi.clearAllMocks();
  });

  test('1. Generates persistent guest deviceId and records seen history locally', () => {
    const id1 = getOrCreateDeviceId();
    const id2 = getOrCreateDeviceId();
    expect(id1).toBeTruthy();
    expect(id1).toBe(id2);
    expect(localStorage.getItem(DEVICE_ID_STORAGE_KEY)).toBe(id1);

    recordCardsSeen(['card_A1_1', 'card_A1_2'], 1000);
    const history = getSeenHistory();
    expect(history['card_A1_1'].count).toBe(1);
    expect(history['card_A1_2'].count).toBe(1);
  });

  test('2. Never repeats a card within a single game or across games while unseen cards remain', () => {
    const pool = makeMockCards(20, 'A1');
    // Duplicate entries in raw pool should still yield unique cards
    const game1 = selectCardsAntiRepetition([...pool, ...pool], 10, { now: 1000 });
    expect(game1).toHaveLength(10);
    expect(new Set(game1.map((c) => c.id)).size).toBe(10);

    recordCardsSeen(game1.map((c) => c.id), 1000);

    // Game 2 should draw exclusively from the remaining 10 unseen cards
    const game2 = selectCardsAntiRepetition(pool, 10, { now: 2000 });
    expect(game2).toHaveLength(10);
    const overlap = game2.filter((c) => game1.some((g1) => g1.id === c.id));
    expect(overlap).toHaveLength(0);
  });

  test('3. Weights selection toward less-seen cards when cooled down', () => {
    const pool = makeMockCards(6, 'A1');
    const now = 10 * 24 * 60 * 60 * 1000;
    const oldTs = now - 3 * 24 * 60 * 60 * 1000; // 3 days ago (past 24h cooldown)
    const history: SeenHistoryMap = {
      card_A1_1: { count: 1, lastSeenAt: oldTs },
      card_A1_2: { count: 1, lastSeenAt: oldTs },
      card_A1_3: { count: 25, lastSeenAt: oldTs },
      card_A1_4: { count: 25, lastSeenAt: oldTs },
      card_A1_5: { count: 25, lastSeenAt: oldTs },
      card_A1_6: { count: 25, lastSeenAt: oldTs },
    };

    let lowSeenPickedFirst = 0;
    for (let trial = 0; trial < 200; trial++) {
      const picked = selectCardsAntiRepetition(pool, 1, { history, now });
      if (picked[0].id === 'card_A1_1' || picked[0].id === 'card_A1_2') {
        lowSeenPickedFirst++;
      }
    }
    // 2 low-seen cards vs 4 high-seen cards: uniform would be ~33% (66/200);
    // weighted selection should pick low-seen cards the vast majority of the time (>75%).
    expect(lowSeenPickedFirst).toBeGreaterThan(150);
  });

  test('4. Exhausted pool starts a new cycle prioritizing least-recently-seen cards', () => {
    const pool = makeMockCards(10, 'A1');
    const now = 1_000_000;
    // Card 1..5 seen oldest (t=100..500), Card 6..10 seen most recently (t=999_000..999_500)
    const history: SeenHistoryMap = {};
    pool.forEach((c, idx) => {
      history[c.id] = {
        count: 1,
        lastSeenAt: idx < 5 ? 100 + idx * 10 : now - 500 + idx * 10,
      };
    });

    let oldestGroupHits = 0;
    for (let trial = 0; trial < 100; trial++) {
      const nextCycle = selectCardsAntiRepetition(pool, 3, { history, now });
      expect(new Set(nextCycle.map((c) => c.id)).size).toBe(3);
      oldestGroupHits += nextCycle.filter((c) => ['card_A1_1', 'card_A1_2', 'card_A1_3', 'card_A1_4', 'card_A1_5'].includes(c.id)).length;
    }
    // Out of 300 slots across 100 trials, oldest-half cards should dominate (>80%)
    expect(oldestGroupHits).toBeGreaterThan(240);
  });

  test('5. Guest device history merges cleanly into account history on login', () => {
    const local: SeenHistoryMap = {
      card_1: { count: 2, lastSeenAt: 5000 },
      card_2: { count: 1, lastSeenAt: 3000 },
    };
    const remote: SeenHistoryMap = {
      card_1: { count: 3, lastSeenAt: 4000 },
      card_3: { count: 4, lastSeenAt: 6000 },
    };

    // First device merge sums counts & keeps newest timestamp
    const firstMerge = mergeSeenHistories(local, remote, true);
    expect(firstMerge.card_1).toEqual({ count: 5, lastSeenAt: 5000 });
    expect(firstMerge.card_2).toEqual({ count: 1, lastSeenAt: 3000 });
    expect(firstMerge.card_3).toEqual({ count: 4, lastSeenAt: 6000 });

    // Subsequent sync from same device is idempotent (max, not sum)
    const reMerge = mergeSeenHistories(firstMerge, firstMerge, false);
    expect(reMerge.card_1.count).toBe(5);
  });

  test('6. Respects CEFR levels including sub-levels like A1+', () => {
    expect(matchesCefrLevel('A1', 'A1')).toBe(true);
    expect(matchesCefrLevel('A2', 'A1')).toBe(false);
    expect(matchesCefrLevel('A1', 'A1+')).toBe(true);
    expect(matchesCefrLevel('A1+', 'A1+')).toBe(true);
    expect(matchesCefrLevel('A2', 'A1+')).toBe(true);
    expect(matchesCefrLevel('B2', 'A1+')).toBe(false);
    expect(matchesCefrLevel('C1', 'all')).toBe(true);
  });
});

describe('Priority 2: Server-Driven Content Asset URL Resolution', () => {
  test('Resolves both standard CDN URLs and Firebase Storage REST URLs', () => {
    expect(resolveContentAssetUrl('https://cdn.example.com/content/', 'data/decks/nl.json')).toBe(
      'https://cdn.example.com/content/data/decks/nl.json'
    );
    expect(
      resolveContentAssetUrl(
        'https://firebasestorage.googleapis.com/v0/b/vast-xerocopy-z3bk6.firebasestorage.app/o/content%2F',
        'data/decks/nl.json'
      )
    ).toBe(
      'https://firebasestorage.googleapis.com/v0/b/vast-xerocopy-z3bk6.firebasestorage.app/o/content%2Fdata%2Fdecks%2Fnl.json?alt=media'
    );
  });
});

describe('Priority 3: Forced & Optional Version Updates', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('1. Semver comparison & status evaluation (force vs optional vs up_to_date)', () => {
    expect(compareSemver('1.1.4', '1.2.0')).toBe(-1);
    expect(compareSemver('1.2.0', '1.2.0')).toBe(0);
    expect(compareSemver('2.0.0', '1.9.9')).toBe(1);

    const force = evaluateVersionStatus('1.0.9', { min_version: '1.1.0', latest_version: '1.2.0' });
    expect(force.status).toBe('force_update');

    const optional = evaluateVersionStatus('1.1.4', { min_version: '1.1.0', latest_version: '1.2.0' });
    expect(optional.status).toBe('optional_update');

    const ok = evaluateVersionStatus('1.2.0', { min_version: '1.1.0', latest_version: '1.2.0' });
    expect(ok.status).toBe('up_to_date');
  });

  test('2. UpdateGate blocks app below min_version with non-dismissible screen', () => {
    const force = evaluateVersionStatus('1.0.5', { min_version: '1.1.0', latest_version: '1.2.0' });
    render(<UpdateGate language="fa" forcedResult={force} />);

    expect(screen.getByTestId('force-update-screen')).toBeInTheDocument();
    expect(screen.getByTestId('force-update-btn')).toBeInTheDocument();
    expect(screen.queryByTestId('dismiss-update-banner-btn')).not.toBeInTheDocument();
  });

  test('3. UpdateGate shows dismissible banner when below latest_version only', () => {
    const optional = evaluateVersionStatus('1.1.4', { min_version: '1.1.0', latest_version: '1.2.0' });
    render(<UpdateGate language="fa" forcedResult={optional} />);

    expect(screen.getByTestId('optional-update-banner')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('dismiss-update-banner-btn'));
    expect(screen.queryByTestId('optional-update-banner')).not.toBeInTheDocument();
    expect(isUpdateDismissed('1.2.0')).toBe(true);
  });
});
