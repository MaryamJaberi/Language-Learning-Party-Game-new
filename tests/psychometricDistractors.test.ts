import { describe, test, expect } from 'vitest';
import {
  generateChallengingReflexOptions,
  generatePsychometricTraps,
  pickTwoChoiceOptions,
} from '../utils/testQuestionEngine';
import type { LanguageCard } from '../types';

describe('Psychometric Distractor Engine (Tricky, Parallel, Domain-Matched Options)', () => {
  test('1. "Centraal Station" gets tricky travel/station distractors and NEVER unrelated idioms like "Helaas pindakaas!"', () => {
    const card = {
      id: 'nl_centraal_station',
      targetText: 'Centraal Station',
      translation: 'ایستگاه مرکزی قطار',
      targetLanguage: 'nl',
      nativeLanguage: 'fa',
      cefrLevel: 'A2',
      topic: 'CAT_TRAVEL',
      difficulty: 'HARD',
    } as unknown as LanguageCard;

    const noisyPool: LanguageCard[] = [
      card,
      { id: 'noise_1', targetText: 'Helaas pindakaas!', translation: 'حیف شد', targetLanguage: 'nl', cefrLevel: 'A2', topic: 'CAT_SOCIAL' } as unknown as LanguageCard,
      { id: 'noise_2', targetText: 'Speciale winkelkorting', translation: 'تخفیف ویژه فروشگاه', targetLanguage: 'nl', cefrLevel: 'A2', topic: 'CAT_SHOPPING' } as unknown as LanguageCard,
      { id: 'good_1', targetText: 'Internationale luchthaven', translation: 'فرودگاه بین‌المللی', targetLanguage: 'nl', cefrLevel: 'A2', topic: 'CAT_TRAVEL' } as unknown as LanguageCard,
    ];

    const options = generateChallengingReflexOptions(card, noisyPool, 'nl');
    expect(options).toHaveLength(4);
    expect(options).toContain('Centraal Station');
    expect(options).not.toContain('Helaas pindakaas!');
    expect(options).not.toContain('Speciale winkelkorting');
    // At least one minimal-pair trap sharing "Station" or "Centraal"
    const traps = options.filter((o) => o !== 'Centraal Station' && (/Station|Centraal/i.test(o)));
    expect(traps.length).toBeGreaterThanOrEqual(1);
  });

  test('2. Minimal-pair psychometric traps work across NL, EN, DE, and FA while preserving capitalization & punctuation', () => {
    const nlTraps = generatePsychometricTraps('Centraal Station', 'nl');
    expect(nlTraps.some((t) => /Regionaal Station|Centraal Plein|Lokaal Station/.test(t))).toBe(true);

    const enTraps = generatePsychometricTraps('Where is the train?', 'en');
    expect(enTraps.length).toBeGreaterThanOrEqual(2);
    expect(enTraps.every((t) => t.endsWith('?'))).toBe(true);

    const deTraps = generatePsychometricTraps('Ich möchte Kaffee.', 'de');
    expect(deTraps.some((t) => /Tee|muss|kann/.test(t))).toBe(true);

    const faTraps = generatePsychometricTraps('ایستگاه مرکزی قطار', 'fa');
    expect(faTraps.some((t) => /فرودگاه|شمالی|اتوبوس/.test(t))).toBe(true);
  });

  test('3. Question parity and non-synonym rules remain strictly enforced', () => {
    const qCard = {
      id: 'nl_q',
      targetText: 'Waar is het station?',
      translation: 'ایستگاه کجاست؟',
      targetLanguage: 'nl',
      nativeLanguage: 'fa',
      cefrLevel: 'A1',
      topic: 'CAT_TRAVEL',
    } as unknown as LanguageCard;

    const options = generateChallengingReflexOptions(qCard, [qCard], 'nl');
    expect(options).toHaveLength(4);
    expect(options.every((o) => o.endsWith('?'))).toBe(true);
  });

  test('4. pickTwoChoiceOptions selects the closest/trickiest distractor', () => {
    const two = pickTwoChoiceOptions(
      ['Centraal Station', 'Regionaal Station', 'Helaas pindakaas!', 'Speciale winkelkorting'],
      'Centraal Station'
    );
    expect(two).toHaveLength(2);
    expect(two).toContain('Centraal Station');
    expect(two).toContain('Regionaal Station');
  });

  test('5. "Een glas thee, alstublieft" keeps the keyword "thee" in tricky structural/pragmatic traps instead of trivial water/koffie swaps or 2-word fragments', () => {
    const card = {
      id: 'nl_glas_thee',
      targetText: 'Een glas thee, alstublieft',
      translation: 'یک استکان چای لطفاً',
      targetLanguage: 'nl',
      nativeLanguage: 'fa',
      cefrLevel: 'A1',
      topic: 'CAT_FOOD',
    } as unknown as LanguageCard;

    const pool: LanguageCard[] = [
      card,
      { id: 'f1', targetText: 'Koffie verkeerd', translation: 'قهوه با شیر', targetLanguage: 'nl', cefrLevel: 'A1', topic: 'CAT_FOOD' } as unknown as LanguageCard,
    ];

    const options = generateChallengingReflexOptions(card, pool, 'nl');
    expect(options).toHaveLength(4);
    expect(options).toContain('Een glas thee, alstublieft');
    // Must NEVER leak 2-word fragment "Koffie verkeerd" next to 4-word sentence
    expect(options).not.toContain('Koffie verkeerd');
    // All 3 distractors should keep "thee" and test article/container/politeness!
    const withThee = options.filter((o) => /\bthee\b/i.test(o));
    expect(withThee.length).toBeGreaterThanOrEqual(3);
  });
});
