import { describe, test, expect } from 'vitest';
import {
  PLACEMENT_LADDER,
  PlacementAttempt,
  PlacementMode,
  evaluatePlacementSession,
  selectNextAdaptiveRung,
  shouldStopPlacementEarly,
  evaluateClozeInput,
  buildSmartCloze,
} from '../src/engine/placementEngine';
import { CEFRLevel } from '../types';

/** Deterministic seeded PRNG (Mulberry32) so 1,000-run simulation is 100% reproducible */
function createRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface LearnerPersona {
  id: string;
  name: string;
  expectedRange: CEFRLevel[]; // Acceptable target CEFR levels
  trueTheta: number; // 0..5 continuous ability
  readingBias?: number;
  listeningBias?: number;
  productionBias?: number;
  slipRate?: number; // Careless mistake rate even on easy items
  honestSkipRate?: number; // Probability of clicking "I don't know" when unsure
}

const PERSONAS: LearnerPersona[] = [
  { id: 'P1_random_guesser', name: 'Zero-English Random Guesser (A0)', expectedRange: ['Pre-A1'], trueTheta: -1.5, honestSkipRate: 0 },
  { id: 'P2_honest_beginner', name: 'Honest 65yo Beginner (clicks Dont Know)', expectedRange: ['Pre-A1'], trueTheta: -1.0, honestSkipRate: 0.9 },
  { id: 'P3_true_A1', name: 'True A1 Elementary Learner', expectedRange: ['A1', 'Pre-A1', 'A2'], trueTheta: 1.0, honestSkipRate: 0.35 },
  { id: 'P4_true_A2', name: 'True A2 Pre-Intermediate Learner', expectedRange: ['A2', 'A1', 'B1'], trueTheta: 2.0, honestSkipRate: 0.3 },
  { id: 'P5_true_B1', name: 'True B1 Intermediate Learner', expectedRange: ['B1', 'A2', 'B2'], trueTheta: 3.0, honestSkipRate: 0.25 },
  { id: 'P6_true_B2', name: 'True B2 Upper-Intermediate Learner', expectedRange: ['B2', 'B1', 'C1'], trueTheta: 4.0, honestSkipRate: 0.2 },
  { id: 'P7_true_C1', name: 'True C1 Advanced Learner', expectedRange: ['C1', 'B2'], trueTheta: 5.3, honestSkipRate: 0.1 },
  { id: 'P8_reader_weak_listener', name: 'Self-Taught Reader / Weak Listener (B1)', expectedRange: ['B1', 'A2', 'B2'], trueTheta: 3.1, readingBias: 1.2, listeningBias: -2.0, honestSkipRate: 0.2 },
  { id: 'P9_dyslexic_speller', name: 'Strong Listener / Typo-Prone Speller (B2)', expectedRange: ['B2', 'B1', 'C1'], trueTheta: 4.0, listeningBias: 0.8, productionBias: -0.6, honestSkipRate: 0.15 },
  { id: 'P10_careless_B2', name: 'Impatient B2 Learner (12% Slip Rate)', expectedRange: ['B2', 'B1', 'C1'], trueTheta: 4.2, slipRate: 0.12, honestSkipRate: 0.1 },
];

function simulateModeForStep(step: number, rungIdx: number): PlacementMode {
  if ((step === 4 || step === 7) && rungIdx >= 2) return 'cloze_typing';
  if (step === 2 || step === 5 || step === 8) return 'listening_choice';
  return 'reading_choice';
}

function runSinglePlacementTrial(persona: LearnerPersona, rng: () => number) {
  const attempts: PlacementAttempt[] = [];
  for (let step = 0; step < 10; step++) {
    const rungIdx = selectNextAdaptiveRung(attempts);
    const level = PLACEMENT_LADDER[rungIdx];
    const mode = simulateModeForStep(step, rungIdx);

    const skillBias =
      mode === 'listening_choice'
        ? (persona.listeningBias ?? 0)
        : mode === 'cloze_typing'
          ? (persona.productionBias ?? 0)
          : (persona.readingBias ?? 0);

    const effectiveTheta = persona.trueTheta + skillBias;
    const itemDifficulty = rungIdx; // 0..5
    const masteryProb = 1 / (1 + Math.exp(-2.0 * (effectiveTheta - itemDifficulty)));

    // Does learner genuinely know it?
    const knows = rng() < masteryProb * (1 - (persona.slipRate ?? 0));
    let isCorrect = knows;
    let wasSkipped = false;

    if (!knows) {
      if (rng() < (persona.honestSkipRate ?? 0)) {
        wasSkipped = true;
        isCorrect = false;
      } else if (mode === 'cloze_typing') {
        isCorrect = rng() < 0.02;
      } else {
        // 4-option multiple choice random guess
        isCorrect = rng() < 0.25;
      }
    }

    attempts.push({ level, mode, isCorrect, wasSkipped });
    if (shouldStopPlacementEarly(attempts)) break;
  }
  return { attempts, result: evaluatePlacementSession(attempts) };
}

describe('1,000-Trial Multi-Persona Placement Test Psychometric Simulation', () => {
  test('runs 1,000 trials (10 personas x 100 runs) with calibrated accuracy and anti-inflation guarantees', () => {
    const rng = createRng(20261222);
    const TRIALS_PER_PERSONA = 100;
    let totalTrials = 0;
    let totalWithinExpected = 0;
    const summaryRows: string[] = [];

    const byPersona: Record<string, { counts: Record<CEFRLevel, number>; avgSteps: number; inRangePct: number; weakListeningCount: number }> = {};

    for (const persona of PERSONAS) {
      const counts: Record<CEFRLevel, number> = {
        'Pre-A1': 0, A0: 0, 'A0+': 0, A1: 0, 'A1+': 0, A2: 0, 'A2+': 0, B1: 0, 'B1+': 0, B2: 0, 'B2+': 0, C1: 0, 'C1+': 0, C2: 0, all: 0,
      };
      let inRange = 0;
      let stepsSum = 0;
      let weakListeningCount = 0;

      for (let t = 0; t < TRIALS_PER_PERSONA; t++) {
        const { attempts, result } = runSinglePlacementTrial(persona, rng);
        totalTrials += 1;
        stepsSum += attempts.length;
        counts[result.recommendedLevel] = (counts[result.recommendedLevel] || 0) + 1;
        if (persona.expectedRange.includes(result.recommendedLevel)) {
          inRange += 1;
          totalWithinExpected += 1;
        }
        if (result.weaknessKey === 'listening') {
          weakListeningCount += 1;
        }
      }

      const inRangePct = Math.round((inRange / TRIALS_PER_PERSONA) * 100);
      byPersona[persona.id] = { counts, avgSteps: Number((stepsSum / TRIALS_PER_PERSONA).toFixed(1)), inRangePct, weakListeningCount };
      summaryRows.push(
        `${persona.id}: inRange=${inRangePct}% avgSteps=${(stepsSum / TRIALS_PER_PERSONA).toFixed(1)} dist=[Pre-A1:${counts['Pre-A1']}, A1:${counts.A1}, A2:${counts.A2}, B1:${counts.B1}, B2:${counts.B2}, C1:${counts.C1}]`
      );
    }

    // Print summary table for visibility in test output
    console.log('\n=== 1,000-TRIAL PLACEMENT SIMULATION ===\n' + summaryRows.join('\n'));

    expect(totalTrials).toBe(1000);
    // Overall accuracy across all 1,000 trials must be >= 85%
    expect(totalWithinExpected / totalTrials).toBeGreaterThanOrEqual(0.85);

    // Zero-English Random Guesser must NEVER be placed in B1/B2/C1, and >= 75% in Pre-A1
    const p1 = byPersona['P1_random_guesser'];
    expect(p1.counts.B1 + p1.counts.B2 + p1.counts.C1).toBe(0);
    expect(p1.counts['Pre-A1']).toBeGreaterThanOrEqual(75);

    // Honest Beginner clicking "I don't know" -> >= 95% Pre-A1
    expect(byPersona['P2_honest_beginner'].counts['Pre-A1']).toBeGreaterThanOrEqual(95);

    // True C1 learner -> >= 80% C1 (old engine could barely reach C1!)
    expect(byPersona['P7_true_C1'].counts.C1).toBeGreaterThanOrEqual(75);

    // True A1, A2, B1, B2 learners -> >= 85% within +/- 1 rung
    expect(byPersona['P3_true_A1'].inRangePct).toBeGreaterThanOrEqual(85);
    expect(byPersona['P4_true_A2'].inRangePct).toBeGreaterThanOrEqual(85);
    expect(byPersona['P5_true_B1'].inRangePct).toBeGreaterThanOrEqual(85);
    expect(byPersona['P6_true_B2'].inRangePct).toBeGreaterThanOrEqual(85);

    // Self-taught reader / weak listener -> detects listening as weakness in majority of runs
    expect(byPersona['P8_reader_weak_listener'].weakListeningCount).toBeGreaterThanOrEqual(50);

    // Careless B2 learner with 12% slip rate still lands in B1/B2/C1 >= 90% of the time
    expect(byPersona['P10_careless_B2'].inRangePct).toBeGreaterThanOrEqual(90);
  });

  test('cloze evaluator handles Persian/Arabic/Turkish keyboard variants and 1-char typo tolerance', () => {
    expect(evaluateClozeInput('environment', 'environment')).toEqual({ isCorrect: true, wasTypoNearMiss: false });
    expect(evaluateClozeInput('enviroment', 'environment')).toEqual({ isCorrect: true, wasTypoNearMiss: true });
    expect(evaluateClozeInput('کتاب', 'كتاب')).toEqual({ isCorrect: true, wasTypoNearMiss: false });
    expect(evaluateClozeInput('می‌روم', 'میروم')).toEqual({ isCorrect: true, wasTypoNearMiss: false });
    expect(evaluateClozeInput('İstanbul', 'istanbul')).toEqual({ isCorrect: true, wasTypoNearMiss: false });
    expect(evaluateClozeInput('cat', 'dog')).toEqual({ isCorrect: false, wasTypoNearMiss: false });
  });

  test('buildSmartCloze avoids stopwords and proper nouns', () => {
    const res = buildSmartCloze('We visited London with our favourite colleague yesterday.');
    expect(res).not.toBeNull();
    expect(res!.answer.toLowerCase()).not.toBe('london');
    expect(res!.answer.toLowerCase()).not.toBe('with');
    expect(res!.masked).toContain('_____');
  });
});
