import { CEFRLevel, LanguageCard } from '../../types';

export const PLACEMENT_LADDER: CEFRLevel[] = ['Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1'];
export const PLACEMENT_MIN_STEPS = 8;
export const PLACEMENT_MAX_STEPS = 10;

export type PlacementMode = 'reading_choice' | 'listening_choice' | 'cloze_typing' | 'grammar' | 'vocab' | 'reading';

export interface PlacementAttempt {
  level: CEFRLevel;
  mode: PlacementMode;
  isCorrect: boolean;
  wasSkipped?: boolean; // User clicked "I don't know" (c = 0, honest signal)
  wasTypoNearMiss?: boolean;
  responseTimeMs?: number;
}

export interface PlacementSkillSummary {
  reading: { correct: number; total: number };
  listening: { correct: number; total: number };
  production: { correct: number; total: number };
  grammar?: { correct: number; total: number };
  vocab?: { correct: number; total: number };
}

export interface PlacementEvaluationResult {
  recommendedLevel: CEFRLevel;
  confidencePct: number; // 0..100 posterior probability in recommended +/- 0.5 rung
  estimatedTheta: number; // 0..5 continuous ability estimate
  posterior: number[]; // length 6 probabilities for PLACEMENT_LADDER
  skills: PlacementSkillSummary;
  strengthKey: 'reading' | 'listening' | 'production' | 'balanced';
  weaknessKey: 'reading' | 'listening' | 'production' | 'none';
}

/**
 * Full multilingual answer normalization (Latin accents, Persian/Arabic keyboard variants,
 * ZWNJ, harakat, Turkish dotted İ, punctuation).
 */
export function normalizePlacementAnswer(s: string): string {
  return (s || '')
    .replace(/İ/g, 'i')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[أإآ]/g, 'ا')
    .replace(/[\u064b-\u065f\u0670\u200c]/g, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.,!?;:'"«»()\-،؟]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Levenshtein edit distance for gentle typo tolerance on cloze typing.
 */
export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[b.length];
}

/**
 * Grade a cloze typing response with smart typo tolerance:
 * - Exact normalized match -> correct
 * - 1-char typo on words of length >= 6 -> correct (marked wasTypoNearMiss = true so UI shows exact spelling)
 */
export function evaluateClozeInput(
  typed: string,
  expected: string
): { isCorrect: boolean; wasTypoNearMiss: boolean } {
  const act = normalizePlacementAnswer(typed);
  const exp = normalizePlacementAnswer(expected);
  if (!act || !exp) return { isCorrect: false, wasTypoNearMiss: false };
  if (act === exp) return { isCorrect: true, wasTypoNearMiss: false };
  if (exp.length >= 6 && levenshteinDistance(act, exp) === 1) {
    return { isCorrect: true, wasTypoNearMiss: true };
  }
  return { isCorrect: false, wasTypoNearMiss: false };
}

/**
 * 4-Parameter Logistic (4PL) Item Response Theory probability of a correct response
 * given learner ability theta in [0..5], item difficulty b in [0..5], discrimination a,
 * guessing floor c, and human slip ceiling d (e.g. 0.94 so one careless tap doesn't ruin placement).
 */
function irt4plProb(theta: number, difficulty: number, discrimination: number, guessing: number, ceiling: number = 0.94): number {
  const z = Math.max(-12, Math.min(12, discrimination * (theta - difficulty)));
  const logistic = 1 / (1 + Math.exp(-z));
  return guessing + (ceiling - guessing) * logistic;
}

function getItemParams(attempt: PlacementAttempt): { b: number; a: number; c: number } {
  const idx = Math.max(0, PLACEMENT_LADDER.indexOf(attempt.level));
  // Item difficulty aligned cleanly to the 6 rungs: 0.0, 1.0, 2.0, 3.0, 4.0, 5.0
  const b = idx;
  if (attempt.mode === 'cloze_typing') {
    return { b, a: 2.3, c: 0.02 };
  }
  if (attempt.wasSkipped) {
    // Honest "I don't know" eliminates guessing noise (c = 0.01)
    return { b, a: 2.0, c: 0.01 };
  }
  // 4-option multiple choice (reading or listening) has c = 0.25 guessing floor
  return { b, a: 1.9, c: 0.25 };
}

/**
 * Computes Bayesian posterior distribution over the 6 CEFR rungs [Pre-A1..C1]
 * using a 3PL IRT likelihood + weakly informative prior.
 */
export function computeBayesianPosterior(attempts: PlacementAttempt[]): {
  posterior: number[];
  theta: number;
  bestIdx: number;
  confidencePct: number;
} {
  // Slight prior favoring A1/A2 slightly over extremes, but easily overridden by 2+ items
  const prior = [0.16, 0.20, 0.20, 0.17, 0.14, 0.13];
  const logPost = prior.map((p) => Math.log(p));

  for (const attempt of attempts) {
    const { b, a, c } = getItemParams(attempt);
    for (let k = 0; k < PLACEMENT_LADDER.length; k++) {
      // Evaluate learner ability at rung k (centered at k = 0..5 to match item difficulties directly)
      const thetaK = k;
      const pCorrect = Math.max(1e-6, Math.min(1 - 1e-6, irt4plProb(thetaK, b, a, c, 0.94)));
      const likelihood = attempt.isCorrect ? pCorrect : 1 - pCorrect;
      logPost[k] += Math.log(likelihood);
    }
  }

  // Softmax normalization
  const maxLog = Math.max(...logPost);
  const exps = logPost.map((lp) => Math.exp(lp - maxLog));
  const sumExp = exps.reduce((acc, v) => acc + v, 0) || 1;
  const posterior = exps.map((v) => v / sumExp);

  // Expected A Posteriori (EAP) theta in [0..5]
  let theta = 0;
  for (let k = 0; k < posterior.length; k++) {
    theta += k * posterior[k];
  }

  // MAP index
  let bestIdx = 0;
  for (let k = 1; k < posterior.length; k++) {
    if (posterior[k] > posterior[bestIdx]) bestIdx = k;
  }

  // Confidence: posterior mass on the chosen rung
  const confidencePct = Math.round(posterior[bestIdx] * 100);
  return { posterior, theta, bestIdx, confidencePct };
}

/**
 * Selects the optimal next CEFR rung (0..5) for Computerized Adaptive Testing:
 * - Step 0 always starts at A2 (idx 2) or A1 (idx 1) — starting at A2 cuts C1 convergence in half!
 * - Subsequent steps pick the rung closest to the current EAP theta estimate,
 *   stepping decisively (+2 on clean streaks at low levels, -1/-2 on misses) so both
 *   Pre-A1 beginners and C1 experts converge within 8-10 items.
 */
export function selectNextAdaptiveRung(attempts: PlacementAttempt[]): number {
  if (attempts.length === 0) return 1; // Start friendly at A1 so beginners aren't intimidated on Q1

  const { theta } = computeBayesianPosterior(attempts);
  const last = attempts[attempts.length - 1];
  const lastIdx = Math.max(0, PLACEMENT_LADDER.indexOf(last.level));

  // Fast-track upward on consecutive early wins so B2/C1 learners reach upper rungs quickly
  const allCorrectSoFar = attempts.every((a) => a.isCorrect);
  if (allCorrectSoFar && attempts.length === 1) {
    return 2; // A1 ✓ -> jump to A2
  }
  if (allCorrectSoFar && attempts.length === 2) {
    return 3; // A2 ✓ -> jump to B1
  }
  if (allCorrectSoFar && attempts.length === 3) {
    return 4; // B1 ✓ -> jump to B2
  }
  if (allCorrectSoFar && attempts.length === 4) {
    return 5; // B2 ✓ -> test C1!
  }

  // Fast-track downward if user fails or skips Q1 (A1) -> test Pre-A1 immediately
  if (attempts.length === 1 && !last.isCorrect) {
    return 0;
  }

  // Otherwise choose the rung with highest Fisher information near current theta estimate
  // Add gentle directional nudge from the most recent item to avoid sticking on the same rung
  let target = Math.round(theta);
  if (last.isCorrect && target <= lastIdx && lastIdx < PLACEMENT_LADDER.length - 1) {
    target = Math.min(PLACEMENT_LADDER.length - 1, Math.round(theta + 0.45));
  } else if (!last.isCorrect && target >= lastIdx && lastIdx > 0) {
    target = Math.max(0, Math.round(theta - 0.45));
  }
  return Math.max(0, Math.min(PLACEMENT_LADDER.length - 1, target));
}

/**
 * Determines whether the adaptive test has reached sufficient precision to stop early
 * (between PLACEMENT_MIN_STEPS and PLACEMENT_MAX_STEPS).
 */
export function shouldStopPlacementEarly(attempts: PlacementAttempt[]): boolean {
  if (attempts.length >= PLACEMENT_MAX_STEPS) return true;
  if (attempts.length < PLACEMENT_MIN_STEPS) return false;
  const { confidencePct } = computeBayesianPosterior(attempts);
  return confidencePct >= 82;
}

/**
 * Full calibrated Bayesian + pedagogical guardrails evaluation.
 * Prevents lucky-guess inflation while rewarding genuine B2/C1 mastery accurately.
 */
export function evaluatePlacementSession(attempts: PlacementAttempt[]): PlacementEvaluationResult {
  const skills: PlacementSkillSummary = {
    reading: { correct: 0, total: 0 },
    listening: { correct: 0, total: 0 },
    production: { correct: 0, total: 0 },
    grammar: { correct: 0, total: 0 },
    vocab: { correct: 0, total: 0 },
  };

  for (const a of attempts) {
    if (a.mode === 'listening_choice') {
      skills.listening.total += 1;
      if (a.isCorrect) skills.listening.correct += 1;
    } else if (a.mode === 'cloze_typing') {
      skills.production.total += 1;
      if (a.isCorrect) skills.production.correct += 1;
    } else if (a.mode === 'grammar') {
      skills.grammar!.total += 1;
      if (a.isCorrect) skills.grammar!.correct += 1;
      skills.production.total += 1;
      if (a.isCorrect) skills.production.correct += 1;
    } else if (a.mode === 'vocab') {
      skills.vocab!.total += 1;
      if (a.isCorrect) skills.vocab!.correct += 1;
      skills.reading.total += 1;
      if (a.isCorrect) skills.reading.correct += 1;
    } else {
      skills.reading.total += 1;
      if (a.isCorrect) skills.reading.correct += 1;
    }
  }

  if (!attempts || attempts.length === 0) {
    return {
      recommendedLevel: 'Pre-A1',
      confidencePct: 100,
      estimatedTheta: 0,
      posterior: [1, 0, 0, 0, 0, 0],
      skills,
      strengthKey: 'balanced',
      weaknessKey: 'none',
    };
  }

  const { posterior, theta, bestIdx, confidencePct } = computeBayesianPosterior(attempts);
  const totalCorrect = attempts.filter((a) => a.isCorrect).length;
  const accuracy = totalCorrect / attempts.length;

  // Guardrail 1: Pure random guesser / zero knowledge protection
  // On 4-option MC, random guessing averages 25%. If <= 2/10 correct (or <= 1/8) OR
  // failed Pre-A1/A1 repeatedly with low overall accuracy, clamp to Pre-A1.
  let finalIdx = bestIdx;
  if (totalCorrect <= 1 || accuracy < 0.25) {
    finalIdx = 0;
  } else {
    // Guardrail 2: Never place someone higher than the highest rung they ACTUALLY answered correctly
    let highestCorrectIdx = 0;
    for (const a of attempts) {
      if (a.isCorrect) {
        const idx = PLACEMENT_LADDER.indexOf(a.level);
        if (idx > highestCorrectIdx) highestCorrectIdx = idx;
      }
    }
    if (finalIdx > highestCorrectIdx) {
      finalIdx = highestCorrectIdx;
    }

    // Guardrail 3: Random-guess inflation check for A1/A2
    // If a user missed >= 2 items at Pre-A1/A1 and has overall accuracy < 0.45, keep at Pre-A1
    const lowMisses = attempts.filter((a) => !a.isCorrect && (a.level === 'Pre-A1' || a.level === 'A1')).length;
    if (lowMisses >= 2 && accuracy < 0.45) {
      finalIdx = 0;
    }
  }

  // Compute per-skill strength & weakness for actionable Persian/English feedback
  const rates: Array<{ key: 'reading' | 'listening' | 'production'; rate: number }> = [];
  if (skills.reading.total > 0) rates.push({ key: 'reading', rate: skills.reading.correct / skills.reading.total });
  if (skills.listening.total > 0) rates.push({ key: 'listening', rate: skills.listening.correct / skills.listening.total });
  if (skills.production.total > 0) rates.push({ key: 'production', rate: skills.production.correct / skills.production.total });

  let strengthKey: PlacementEvaluationResult['strengthKey'] = 'balanced';
  let weaknessKey: PlacementEvaluationResult['weaknessKey'] = 'none';
  if (rates.length >= 2) {
    const sorted = [...rates].sort((a, b) => b.rate - a.rate);
    const top = sorted[0];
    const bottom = sorted[sorted.length - 1];
    if (top.rate - bottom.rate >= 0.25) {
      strengthKey = top.key;
      weaknessKey = bottom.key;
    }
  }

  return {
    recommendedLevel: PLACEMENT_LADDER[finalIdx] || 'Pre-A1',
    confidencePct,
    estimatedTheta: Number(theta.toFixed(2)),
    posterior,
    skills,
    strengthKey,
    weaknessKey,
  };
}

/**
 * Backward-compatible wrapper returning just the CEFRLevel.
 */
export function computeCalibratedPlacementLevel(attempts: PlacementAttempt[]): CEFRLevel {
  return evaluatePlacementSession(attempts).recommendedLevel;
}

/**
 * Smart cloze builder: picks a meaningful content word (never a tiny stopword, number, or sentence-initial proper noun)
 * so fill-in-the-blank questions test real vocabulary/grammar rather than guessing names.
 */
const CLOZE_STOPWORDS = new Set([
  'the', 'this', 'that', 'these', 'those', 'with', 'from', 'have', 'been', 'were', 'will', 'would',
  'could', 'should', 'there', 'their', 'they', 'what', 'when', 'where', 'which', 'about', 'into',
  'voor', 'naar', 'maar', 'deze', 'zijn', 'heeft', 'worden', 'alleen',
  'aber', 'oder', 'nicht', 'eine', 'einen', 'einem', 'einer', 'sein', 'haben', 'wird',
  'dans', 'avec', 'pour', 'mais', 'sont', 'être', 'avoir', 'cette',
  'para', 'como', 'pero', 'está', 'están', 'tiene', 'esto', 'esta',
]);

export function buildSmartCloze(sentence: string): { masked: string; answer: string } | null {
  const tokens = (sentence || '').trim().split(/\s+/).filter(Boolean);
  if (tokens.length < 3) return null;

  let bestIdx = -1;
  let bestScore = -1;
  for (let i = 1; i < tokens.length; i++) {
    const clean = tokens[i].replace(/[.,!?;:'"«»()\-،؟]/g, '');
    if (clean.length < 4 || clean.length > 14) continue;
    // Skip numbers and mid-sentence capitalized proper nouns (e.g. "Monday", "London", "Timo")
    if (/\d/.test(clean)) continue;
    if (/^[A-Z]/.test(clean) && !/^[A-Z]+$/.test(clean)) continue;
    const lower = clean.toLowerCase();
    const isStop = CLOZE_STOPWORDS.has(lower);
    const score = (isStop ? 0 : 10) + Math.min(clean.length, 9);
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }

  if (bestIdx < 0) {
    // Fallback to any word >= 4 chars
    for (let i = 1; i < tokens.length; i++) {
      const clean = tokens[i].replace(/[.,!?;:'"«»()\-،؟]/g, '');
      if (clean.length >= 4 && !/\d/.test(clean)) {
        bestIdx = i;
        break;
      }
    }
  }
  if (bestIdx < 0) return null;

  const rawToken = tokens[bestIdx];
  const answer = rawToken.replace(/[.,!?;:'"«»()\-،؟]/g, '');
  if (answer.length < 3) return null;
  const maskedToken = rawToken.replace(answer, '_____');
  const masked = tokens.map((t, idx) => (idx === bestIdx ? maskedToken : t)).join(' ');
  return { masked, answer };
}

/**
 * Picks 3 high-quality, deduplicated native-language distractors matched in length
 * so the correct answer never stands out visually as "the only long/short option".
 */
export function pickSmartNativeDistractors(card: LanguageCard, pool: LanguageCard[]): string[] {
  const correct = (card.translation || '').trim();
  const correctNorm = normalizePlacementAnswer(correct);
  const correctLen = correct.length;
  const seen = new Set<string>([correctNorm]);

  const candidates = pool
    .filter((c) => {
      if (c.id === card.id) return false;
      const tr = (c.translation || '').trim();
      const norm = normalizePlacementAnswer(tr);
      return Boolean(tr && norm && !seen.has(norm));
    })
    .sort((a, b) => Math.abs((a.translation || '').length - correctLen) - Math.abs((b.translation || '').length - correctLen));

  const distractors: string[] = [];
  for (const c of candidates) {
    const tr = (c.translation || '').trim();
    const norm = normalizePlacementAnswer(tr);
    if (!tr || !norm || seen.has(norm)) continue;
    seen.add(norm);
    distractors.push(tr);
    if (distractors.length === 3) break;
  }

  const all = [correct, ...distractors];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
}
