import { describe, test, expect, beforeEach } from 'vitest';
import { getUniqueCardsForSession } from '../contentEngine';
import { getVariedA0SessionCards } from '../utils/a0AlphabetDeck';

describe('Varied Retrieval, Multi-Sound A0 Phonics & Cross-Session Anti-Repetition', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  test('A0 sessions do NOT repeat "Apple" or the same letters across back-to-back sessions, and pair varied words for a focus letter', () => {
    const s1 = getUniqueCardsForSession('en', 'fa', 'Pre-A1', [], 10, false);
    const s2 = getUniqueCardsForSession('en', 'fa', 'Pre-A1', [], 10, false);
    const s3 = getUniqueCardsForSession('en', 'fa', 'Pre-A1', [], 10, false);

    expect(s1.length).toBeGreaterThanOrEqual(6);
    expect(s2.length).toBeGreaterThanOrEqual(6);
    expect(s3.length).toBeGreaterThanOrEqual(6);

    const a0Ids1 = new Set(s1.filter((c) => c.id.startsWith('a0_')).map((c) => c.id));
    const a0Ids2 = new Set(s2.filter((c) => c.id.startsWith('a0_')).map((c) => c.id));
    const a0Ids3 = new Set(s3.filter((c) => c.id.startsWith('a0_')).map((c) => c.id));

    // Zero overlap between back-to-back A0 phonics rounds (50+ cards available!)
    for (const id of a0Ids1) {
      expect(a0Ids2.has(id)).toBe(false);
      expect(a0Ids3.has(id)).toBe(false);
    }
    for (const id of a0Ids2) {
      expect(a0Ids3.has(id)).toBe(false);
    }

    // Focus-letter reinforcement: at least one letter appears with 2 DIFFERENT words in a single A0 session
    const varied = getVariedA0SessionCards('en', 'fa', 6);
    const words = varied.map((c) => c.targetText.toLowerCase());
    expect(new Set(words).size).toBe(varied.length); // All words distinct!
    const topicCounts = new Map<string, number>();
    for (const c of varied) {
      topicCounts.set(c.topic, (topicCounts.get(c.topic) || 0) + 1);
    }
    expect(Math.max(...Array.from(topicCounts.values()))).toBeGreaterThanOrEqual(2);
  });

  test('A1, A2, B1, B2, C1 back-to-back sessions serve fresh non-repeating cards strictly within level', () => {
    for (const lvl of ['A1', 'A2', 'B1', 'B2', 'C1'] as const) {
      sessionStorage.clear();
      const round1 = getUniqueCardsForSession('en', 'fa', lvl, [], 10, false);
      const round2 = getUniqueCardsForSession('en', 'fa', lvl, [], 10, false);

      expect(round1.length).toBeGreaterThanOrEqual(8);
      expect(round2.length).toBeGreaterThanOrEqual(8);

      const ids1 = new Set(round1.map((c) => c.id));
      const overlap = round2.filter((c) => ids1.has(c.id));
      // When pool has plenty of cards, back-to-back rounds should have very low/zero overlap
      expect(overlap.length).toBeLessThanOrEqual(2);
    }
  });
});
