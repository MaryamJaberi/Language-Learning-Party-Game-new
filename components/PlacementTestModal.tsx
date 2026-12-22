import React, { useState, useEffect, useMemo } from 'react';
import { CEFRLevel, Language, LanguageCard } from '../types';
import { CEFR_LEVELS, SUPPORTED_LANGUAGES, getCefrText } from '../constants';
import { getUniqueCardsForSession } from '../contentEngine';
import { loadDecksIfNeeded } from '../phraseBank';
import { getA0AlphabetCards } from '../utils/a0AlphabetDeck';
import { sound } from '../soundManager';
import { FlagIcon } from './FlagIcon';
import { CuteLevelCompassIcon, CuteRocketIcon } from './CuteIcons';
import { tx, txt, langName } from '../i18n/runtime';
import { isRtlLang } from '../ui';
import {
  X,
  Sparkles,
  Volume2,
  Volume1,
  CheckCircle2,
  XCircle,
  Award,
  ArrowRight,
  ArrowLeft,
  HelpCircle,
  Loader2,
  Headphones,
  Keyboard
} from 'lucide-react';

export const PLACEMENT_LADDER: CEFRLevel[] = ['Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1'];
const TOTAL_STEPS = 8;

export interface PlacementAttempt {
  level: CEFRLevel;
  mode: 'reading_choice' | 'listening_choice' | 'cloze_typing';
  isCorrect: boolean;
}

/**
 * Calibrated, conservative CEFR placement scorer.
 * Never inflates a learner above the highest level they actually proved,
 * requires solid accuracy (and prevents lucky 1-click jumps to B2/C1).
 */
export function computeCalibratedPlacementLevel(attempts: PlacementAttempt[]): CEFRLevel {
  if (!attempts || attempts.length === 0) return 'Pre-A1';
  const total = attempts.length;
  const correct = attempts.filter((a) => a.isCorrect);
  const accuracy = correct.length / total;

  // 0 or 1 correct out of 8 -> true absolute beginner (A0 / Pre-A1)
  if (correct.length <= 1 || accuracy < 0.25) {
    return 'Pre-A1';
  }

  // Count correct and wrong answers per CEFR rung
  const correctByIdx: Record<number, number> = {};
  const wrongByIdx: Record<number, number> = {};
  for (const a of attempts) {
    const idx = PLACEMENT_LADDER.indexOf(a.level);
    if (idx < 0) continue;
    if (a.isCorrect) correctByIdx[idx] = (correctByIdx[idx] || 0) + 1;
    else wrongByIdx[idx] = (wrongByIdx[idx] || 0) + 1;
  }

  // Highest rung where the learner actually got a correct answer
  let highestProvedIdx = 0;
  for (let i = PLACEMENT_LADDER.length - 1; i >= 0; i--) {
    const wins = correctByIdx[i] || 0;
    const losses = wrongByIdx[i] || 0;
    // To claim B2 (4) or C1 (5), require net positive at that rung AND strong overall accuracy
    if (i >= 4) {
      if (wins >= 1 && wins >= losses && accuracy >= 0.75) {
        highestProvedIdx = i;
        break;
      }
    } else if (i === 3) {
      // B1 requires proving B1 with >= 60% overall accuracy
      if (wins >= 1 && wins >= losses && accuracy >= 0.6) {
        highestProvedIdx = i;
        break;
      }
    } else if (i === 2) {
      // A2 requires proving A2 with >= 50% overall accuracy
      if (wins >= 1 && accuracy >= 0.5) {
        highestProvedIdx = i;
        break;
      }
    } else if (i === 1) {
      // A1 requires at least 2 correct overall and not failing A1 repeatedly
      if (wins >= 1 && accuracy >= 0.35) {
        highestProvedIdx = i;
        break;
      }
    }
  }

  return PLACEMENT_LADDER[highestProvedIdx] || 'Pre-A1';
}

export function getPlacementStorageKey(targetLang: string): string {
  const base = String(targetLang || 'en').split('-')[0].toLowerCase();
  return `dor_placement_done_${base}`;
}

export function hasCompletedPlacement(targetLang: string): boolean {
  try {
    return Boolean(localStorage.getItem(getPlacementStorageKey(targetLang)));
  } catch {
    return false;
  }
}

export function markPlacementCompleted(targetLang: string, level: CEFRLevel): void {
  try {
    localStorage.setItem(getPlacementStorageKey(targetLang), level);
  } catch {}
}

interface PlacementQuestion {
  card: LanguageCard;
  mode: 'reading_choice' | 'listening_choice' | 'cloze_typing';
  options: string[]; // Native-language options for reading/listening choice
  clozeSentence?: string;
  clozeAnswer?: string;
  level: CEFRLevel;
}

function normalizeAnswer(s: string): string {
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

function buildCloze(sentence: string): { masked: string; answer: string } | null {
  const tokens = (sentence || '').trim().split(/\s+/).filter(Boolean);
  if (tokens.length < 3) return null;
  // Pick the longest meaningful content word (not the very first word if possible)
  let bestIdx = -1;
  let bestLen = 0;
  for (let i = 1; i < tokens.length; i++) {
    const clean = tokens[i].replace(/[.,!?;:'"«»()]/g, '');
    if (clean.length >= 4 && clean.length > bestLen) {
      bestLen = clean.length;
      bestIdx = i;
    }
  }
  if (bestIdx < 0) {
    bestIdx = tokens.length - 1;
  }
  const rawToken = tokens[bestIdx];
  const answer = rawToken.replace(/[.,!?;:'"«»()]/g, '');
  if (answer.length < 3) return null;
  const maskedToken = rawToken.replace(answer, '_____');
  const masked = tokens.map((t, idx) => (idx === bestIdx ? maskedToken : t)).join(' ');
  return { masked, answer };
}

function pickCloseNativeDistractors(card: LanguageCard, pool: LanguageCard[]): string[] {
  const correct = (card.translation || '').trim();
  const correctLen = correct.length;
  const seen = new Set<string>([correct.toLowerCase()]);
  const candidates = pool
    .filter((c) => c.id !== card.id && c.translation && !seen.has(c.translation.trim().toLowerCase()))
    .sort((a, b) => Math.abs((a.translation || '').length - correctLen) - Math.abs((b.translation || '').length - correctLen));

  const distractors: string[] = [];
  for (const c of candidates) {
    const tr = (c.translation || '').trim();
    if (!tr || seen.has(tr.toLowerCase())) continue;
    seen.add(tr.toLowerCase());
    distractors.push(tr);
    if (distractors.length === 3) break;
  }

  const all = [correct, ...distractors];
  // Fisher-Yates shuffle
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
}

interface Props {
  isOpen: boolean;
  uiLanguage: Language;
  targetLanguage: Language;
  nativeLanguage: Language;
  isFirstTimePrompt?: boolean;
  onClose: () => void;
  onComplete: (recommendedLevel: CEFRLevel, startPracticeNow: boolean) => void;
  onSkipToPractice?: () => void;
  onChangeTargetLanguage?: (lang: Language) => void;
}

const POPULAR_PLACEMENT_LANGS: Language[] = ['en', 'nl', 'de', 'fr', 'es', 'it', 'tr', 'ar', 'ru', 'ja', 'ko', 'zh'];

export const PlacementTestModal: React.FC<Props> = ({
  isOpen,
  uiLanguage,
  targetLanguage,
  nativeLanguage,
  isFirstTimePrompt = false,
  onClose,
  onComplete,
  onSkipToPractice,
  onChangeTargetLanguage,
}) => {
  const isRTL = isRtlLang(uiLanguage);
  const [phase, setPhase] = useState<'intro' | 'loading' | 'quiz' | 'result'>('intro');
  const [stepIndex, setStepIndex] = useState(0);
  const [ladderIdx, setLadderIdx] = useState(1); // Start at A1
  const [streakAtRung, setStreakAtRung] = useState(0);
  const [usedIds, setUsedIds] = useState<string[]>([]);
  const [attempts, setAttempts] = useState<PlacementAttempt[]>([]);
  const [question, setQuestion] = useState<PlacementQuestion | null>(null);
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [clozeResult, setClozeResult] = useState<'correct' | 'wrong' | null>(null);
  const [finalLevel, setFinalLevel] = useState<CEFRLevel>('A1');

  const targetInfo = useMemo(
    () => SUPPORTED_LANGUAGES.find(l => l.code === targetLanguage) || SUPPORTED_LANGUAGES[0],
    [targetLanguage]
  );

  // Reset state whenever opened
  useEffect(() => {
    if (!isOpen) return;
    setPhase('intro');
    setStepIndex(0);
    setLadderIdx(1);
    setStreakAtRung(0);
    setUsedIds([]);
    setAttempts([]);
    setQuestion(null);
    setSelectedOpt(null);
    setTypedAnswer('');
    setClozeResult(null);
    setFinalLevel('A1');
  }, [isOpen, targetLanguage]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const buildQuestionForRung = (
    rungIndex: number,
    nextStepIndex: number,
    excludeIds: string[]
  ): PlacementQuestion => {
    const requestedLevel = PLACEMENT_LADDER[Math.max(0, Math.min(PLACEMENT_LADDER.length - 1, rungIndex))];
    let actualLevel: CEFRLevel = requestedLevel;
    let pool = getUniqueCardsForSession(targetLanguage, nativeLanguage, requestedLevel, [], 24, false);
    if ((!pool || pool.length < 4) && (requestedLevel === 'Pre-A1' || requestedLevel === 'A0')) {
      pool = getA0AlphabetCards(targetLanguage, nativeLanguage, 12);
      actualLevel = 'Pre-A1';
    } else if (!pool || pool.length < 4) {
      // Never score A0 alphabet or lower-rung fallback cards as a B1/B2/C1 win
      const fallbackLevel = PLACEMENT_LADDER[Math.max(1, rungIndex - 1)];
      pool = getUniqueCardsForSession(targetLanguage, nativeLanguage, fallbackLevel, [], 24, false);
      actualLevel = fallbackLevel;
      if (!pool || pool.length < 4) {
        pool = getA0AlphabetCards(targetLanguage, nativeLanguage, 12);
        actualLevel = 'Pre-A1';
      }
    }
    // Prefer real sentences/phrases at A2+ rather than single cognates
    const fresh = pool.filter(c => !excludeIds.includes(c.id));
    const candidates = fresh.length > 0 ? fresh : pool;
    const preferred = rungIndex >= 2
      ? candidates.filter((c) => (c.targetText || '').trim().split(/\s+/).length >= 3)
      : candidates;
    const activeList = preferred.length > 0 ? preferred : candidates;
    const card = activeList[Math.floor(Math.random() * Math.min(activeList.length, 6))] || activeList[0];

    // Mix 3 genuine skills:
    // - Steps 3 & 6 (idx 2, 5): Audio-only Listening Comprehension (if voice is supported)
    // - Steps 5 & 8 (idx 4, 7) at A2+: Active Cloze Typing (produce missing word)
    // - Other steps: Reading Comprehension (Target phrase -> choose exact Native meaning)
    let mode: PlacementQuestion['mode'] = 'reading_choice';
    let clozeSentence: string | undefined;
    let clozeAnswer: string | undefined;

    if ((nextStepIndex === 4 || nextStepIndex === 7) && rungIndex >= 2) {
      const cloze = buildCloze(card.targetText);
      if (cloze) {
        mode = 'cloze_typing';
        clozeSentence = cloze.masked;
        clozeAnswer = cloze.answer;
      }
    } else if ((nextStepIndex === 2 || nextStepIndex === 5) && sound.isVoiceSupportedSync(targetLanguage)) {
      mode = 'listening_choice';
    }

    const options = pickCloseNativeDistractors(card, pool);
    return { card, mode, options, clozeSentence, clozeAnswer, level: actualLevel };
  };

  // Auto-play audio once when entering a listening_choice step
  useEffect(() => {
    if (phase === 'quiz' && question?.mode === 'listening_choice') {
      sound.speakNative(question.card.targetText, targetLanguage);
    }
  }, [phase, question?.card?.id, question?.mode, targetLanguage]);

  const handleBeginTest = async () => {
    sound.playClick();
    setPhase('loading');
    try {
      const pending = loadDecksIfNeeded([targetLanguage, nativeLanguage, 'en']);
      if (pending) await pending;
      const q = buildQuestionForRung(1, 0, []);
      if (!q?.card) {
        setPhase('intro');
        return;
      }
      setQuestion(q);
      setUsedIds([q.card.id]);
      setStepIndex(0);
      setLadderIdx(1);
      setStreakAtRung(0);
      setAttempts([]);
      setSelectedOpt(null);
      setTypedAnswer('');
      setClozeResult(null);
      setPhase('quiz');
    } catch {
      setPhase('intro');
    }
  };

  const handleStartFromZero = () => {
    sound.playSuccess();
    markPlacementCompleted(targetLanguage, 'Pre-A1');
    setFinalLevel('Pre-A1');
    onComplete('Pre-A1', true);
  };

  const advanceAfterOutcome = (isCorrect: boolean) => {
    if (!question) return;
    if (isCorrect) sound.playCorrect();
    else sound.playPass();

    const nextAttempts: PlacementAttempt[] = [
      ...attempts,
      { level: question.level, mode: question.mode, isCorrect },
    ];
    setAttempts(nextAttempts);

    // Conservative adaptive staircase:
    // - At A1/A2 (rung <= 2): 1 correct steps up; at B1+ (rung >= 3): require 2 consecutive or strong streak to climb to B2/C1
    // - Any wrong answer steps down 1 rung immediately and resets rung streak
    let nextLadder = ladderIdx;
    let nextRungStreak = streakAtRung;
    if (isCorrect) {
      if (ladderIdx <= 2 || streakAtRung >= 1 || question.mode === 'cloze_typing') {
        nextLadder = Math.min(PLACEMENT_LADDER.length - 1, ladderIdx + 1);
        nextRungStreak = 0;
      } else {
        nextRungStreak = streakAtRung + 1;
      }
    } else {
      nextLadder = Math.max(0, ladderIdx - 1);
      nextRungStreak = 0;
    }

    window.setTimeout(() => {
      if (stepIndex + 1 >= TOTAL_STEPS) {
        const recommended = computeCalibratedPlacementLevel(nextAttempts);
        markPlacementCompleted(targetLanguage, recommended);
        setFinalLevel(recommended);
        setPhase('result');
        sound.playSuccess();
      } else {
        const nextStep = stepIndex + 1;
        const nextQ = buildQuestionForRung(nextLadder, nextStep, usedIds);
        setLadderIdx(nextLadder);
        setStreakAtRung(nextRungStreak);
        setStepIndex(nextStep);
        setUsedIds(prev => [...prev, nextQ.card.id]);
        setQuestion(nextQ);
        setSelectedOpt(null);
        setTypedAnswer('');
        setClozeResult(null);
      }
    }, 750);
  };

  const handleChoiceAnswer = (choice: string | null) => {
    if (!question || selectedOpt !== null) return;
    const isCorrect =
      choice !== null &&
      normalizeAnswer(choice) === normalizeAnswer(question.card.translation);
    setSelectedOpt(choice ?? '__SKIP__');
    advanceAfterOutcome(isCorrect);
  };

  const handleClozeSubmit = (skip: boolean = false) => {
    if (!question || clozeResult !== null) return;
    const expected = normalizeAnswer(question.clozeAnswer || '');
    const actual = normalizeAnswer(typedAnswer);
    const isCorrect = !skip && actual.length > 0 && actual === expected;
    setClozeResult(isCorrect ? 'correct' : 'wrong');
    advanceAfterOutcome(isCorrect);
  };

  if (!isOpen) return null;

  const finalInfo = CEFR_LEVELS.find(l => l.id === finalLevel) || CEFR_LEVELS[0];
  const targetLabel = langName(targetInfo, isRTL);
  const totalCorrect = attempts.filter(a => a.isCorrect).length;
  const accuracyPct = attempts.length > 0 ? Math.round((totalCorrect / attempts.length) * 100) : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-testid="placement-test-modal"
      className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-4 bg-[#0E1530]/65 backdrop-blur-sm animate-fade-in font-ui"
      dir={isRTL ? 'rtl' : 'ltr'}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[var(--panel)] border border-[var(--line)] rounded-[24px] shadow-2xl overflow-hidden flex flex-col max-h-[88dvh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-[var(--line)] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[var(--lapis-soft)] text-[var(--lapis-on-soft)] flex items-center justify-center shrink-0">
              <Sparkles size={18} />
            </div>
            <div className="min-w-0 text-start">
              <h2 className="text-sm sm:text-base font-black text-[var(--ink)] truncate">
                {tx(isRTL, 'تست تعیین سطح دقیق', 'Calibrated Level Placement')}
              </h2>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--mute)]">
                <FlagIcon language={targetLanguage} size={13} />
                <span className="truncate">{targetLabel}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            aria-label={tx(isRTL, 'بستن', 'Close')}
            className="w-9 h-9 rounded-full bg-[var(--bg)] hover:bg-[var(--line)] border border-[var(--line)] text-[var(--mute)] hover:text-[var(--ink)] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X size={17} />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-4">
          {phase === 'intro' && (
            <div className="space-y-4 text-center py-1">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-[var(--lapis-soft)] to-[var(--turq-soft)] border border-[var(--line)] flex items-center justify-center shadow-xs">
                <CuteLevelCompassIcon size={38} />
              </div>

              {/* Quick Language Switcher right inside Placement Intro so first-time users can pick ANY language */}
              {onChangeTargetLanguage && (
                <div className="space-y-1.5 text-start">
                  <div className="text-[11px] font-black text-[var(--mute)] px-0.5">
                    {tx(isRTL, 'کدام زبان را می‌خواهی یاد بگیری؟', 'Which language do you want to learn?')}
                  </div>
                  <div
                    data-testid="placement-lang-strip"
                    className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1"
                  >
                    {POPULAR_PLACEMENT_LANGS.filter((code) => code !== nativeLanguage).map((code) => {
                      const info = SUPPORTED_LANGUAGES.find((l) => l.code === code);
                      if (!info) return null;
                      const active = String(targetLanguage).split('-')[0] === code;
                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() => {
                            sound.playToggle();
                            onChangeTargetLanguage(code);
                          }}
                          className={`shrink-0 min-h-[36px] px-2.5 py-1 rounded-xl border-2 text-xs font-black flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all ${
                            active
                              ? 'bg-[var(--lapis-soft)] border-[var(--lapis)] text-[var(--ink)] shadow-2xs'
                              : 'bg-[var(--bg)] border-[var(--line)] text-[var(--mute)] hover:border-[var(--lapis)]/40 hover:text-[var(--ink)]'
                          }`}
                        >
                          <FlagIcon language={code} size={15} />
                          <span>{langName(info, isRTL).split(' ')[0]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <h3 className="text-base font-black text-[var(--ink)]">
                  {txt(
                    isRTL,
                    'سطح واقعی {0} خود را دقیق بسنجید!',
                    'Measure your real {0} level!',
                    [targetLabel]
                  )}
                </h3>
                <p className="text-xs text-[var(--mute)] leading-relaxed max-w-xs mx-auto">
                  {tx(
                    isRTL,
                    '۸ سؤال ترکیبی شامل درک مطلب، شنیداری و کامل‌کردن جمله — تا دقیقاً از سطح واقعی‌تان شروع کنید.',
                    '8 calibrated questions mixing reading, listening & fill-in-the-blank so you start at your true level.'
                  )}
                </p>
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  data-testid="placement-start-btn"
                  onClick={handleBeginTest}
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl bg-[var(--lapis)] hover:brightness-105 text-[var(--on-lapis)] text-sm font-black flex items-center justify-center gap-2 shadow-md border-b-[3px] border-blue-900/35 active:border-b active:translate-y-[1px] cursor-pointer transition-all"
                >
                  <CuteRocketIcon size={20} />
                  <span>{tx(isRTL, 'شروع تعیین سطح (۸ سؤال)', 'Start 8-Question Test')}</span>
                </button>

                <button
                  type="button"
                  data-testid="placement-zero-btn"
                  onClick={handleStartFromZero}
                  className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-[var(--turq-soft)] hover:brightness-95 border border-[var(--turq)]/35 text-[var(--ink)] text-xs font-extrabold cursor-pointer transition-all"
                >
                  {tx(isRTL, 'اصلاً بلد نیستم — از صفر و الفبا (A0) شروع کن!', "I'm a complete beginner — Start from A0 & Alphabet!")}
                </button>

                {isFirstTimePrompt && onSkipToPractice && (
                  <button
                    type="button"
                    data-testid="placement-skip-btn"
                    onClick={() => {
                      sound.playClick();
                      markPlacementCompleted(targetLanguage, 'A1');
                      onSkipToPractice();
                    }}
                    className="w-full py-2 text-xs font-bold text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer"
                  >
                    {tx(isRTL, 'فعلاً رد شو و مستقیم تمرین را شروع کن', 'Skip for now & start practicing')}
                  </button>
                )}
              </div>
            </div>
          )}

          {phase === 'loading' && (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-[var(--mute)]">
              <Loader2 size={26} className="animate-spin text-[var(--lapis)]" />
              <span className="text-xs font-bold">{tx(isRTL, 'در حال آماده‌سازی سؤالات...', 'Preparing placement questions...')}</span>
            </div>
          )}

          {phase === 'quiz' && question && (
            <div className="space-y-3.5" data-testid="placement-quiz-step">
              {/* Progress */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-[var(--mute)]">
                  <span>{txt(isRTL, 'سؤال {0} از {1}', 'Question {0} of {1}', [stepIndex + 1, TOTAL_STEPS])}</span>
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-full bg-[var(--bg)] border border-[var(--line)] text-[10px] font-extrabold text-[var(--mute)]">
                      {question.mode === 'listening_choice'
                        ? tx(isRTL, '🎧 شنیداری', '🎧 Listening')
                        : question.mode === 'cloze_typing'
                          ? tx(isRTL, '✍️ کامل‌کردن جمله', '✍️ Active Recall')
                          : tx(isRTL, '📖 درک مطلب', '📖 Reading')}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[var(--lapis-soft)] text-[var(--lapis-on-soft)] font-black">
                      <bdi dir="ltr">{question.level === 'Pre-A1' ? 'A0' : question.level}</bdi>
                    </span>
                  </div>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[var(--line)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--turq)] transition-all duration-300"
                    style={{ width: `${((stepIndex + 1) / TOTAL_STEPS) * 100}%` }}
                  />
                </div>
              </div>

              {/* Prompt Card */}
              {question.mode === 'listening_choice' ? (
                <div className="p-4 rounded-2xl bg-[var(--bg)] border border-[var(--line)] text-center space-y-2.5">
                  <div className="w-12 h-12 mx-auto rounded-full bg-[var(--lapis-soft)] text-[var(--lapis)] flex items-center justify-center">
                    <Headphones size={22} />
                  </div>
                  <div className="text-xs font-extrabold text-[var(--ink)]">
                    {tx(isRTL, 'گوش بده و معنی درست جمله را انتخاب کن:', 'Listen carefully and choose the exact meaning:')}
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => sound.speakNative(question.card.targetText, targetLanguage)}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[var(--lapis)] text-[var(--on-lapis)] text-xs font-black flex items-center gap-1.5 cursor-pointer active:scale-95"
                    >
                      <Volume2 size={14} />
                      <span>{tx(isRTL, 'پخش صدا', 'Play Audio')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => sound.speakSlow(question.card.targetText, targetLanguage)}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--panel)] border border-[var(--turq)]/40 text-[var(--ink)] text-xs font-black flex items-center gap-1.5 cursor-pointer active:scale-95"
                    >
                      <Volume1 size={14} className="text-[var(--turq)]" />
                      <span>{tx(isRTL, 'شمرده', 'Slow')}</span>
                    </button>
                  </div>
                </div>
              ) : question.mode === 'cloze_typing' ? (
                <div className="p-4 rounded-2xl bg-[var(--bg)] border border-[var(--line)] text-center space-y-2">
                  <div className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--turq)]">
                    <Keyboard size={13} />
                    <span>{tx(isRTL, 'کلمهٔ جاافتاده را بنویس:', 'Type the missing word:')}</span>
                  </div>
                  <div
                    className="text-base sm:text-lg font-black text-[var(--ink)] leading-snug"
                    dir={isRtlLang(targetLanguage) ? 'rtl' : 'ltr'}
                  >
                    {question.clozeSentence}
                  </div>
                  <div className="text-xs font-bold text-[var(--mute)]" dir={isRtlLang(nativeLanguage) ? 'rtl' : 'ltr'}>
                    {question.card.translation}
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-[var(--bg)] border border-[var(--line)] text-center space-y-2">
                  <div className="text-[11px] font-bold text-[var(--mute)]">
                    {tx(isRTL, 'معنی دقیق این عبارت کدام است؟', 'What is the exact meaning of this phrase?')}
                  </div>
                  <div
                    className="text-lg sm:text-xl font-black text-[var(--ink)] leading-snug"
                    dir={isRtlLang(targetLanguage) ? 'rtl' : 'ltr'}
                  >
                    {question.card.targetText}
                  </div>
                  <div className="flex items-center justify-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => sound.speakNative(question.card.targetText, targetLanguage)}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[var(--panel)] border border-[var(--line)] text-[11px] font-bold text-[var(--lapis-on-soft)] cursor-pointer active:scale-95"
                    >
                      <Volume2 size={13} />
                      <span>{tx(isRTL, 'پخش صدا', 'Play')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => sound.speakSlow(question.card.targetText, targetLanguage)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--panel)] border border-[var(--line)] text-[11px] font-bold text-[var(--turq)] cursor-pointer active:scale-95"
                    >
                      <Volume1 size={13} />
                      <span>{tx(isRTL, 'شمرده', 'Slow')}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Answer Controls */}
              {question.mode === 'cloze_typing' ? (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={typedAnswer}
                    disabled={clozeResult !== null}
                    onChange={(e) => setTypedAnswer(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && typedAnswer.trim()) handleClozeSubmit(false);
                    }}
                    dir={isRtlLang(targetLanguage) ? 'rtl' : 'ltr'}
                    placeholder={tx(isRTL, 'کلمهٔ جاافتاده را اینجا بنویس...', 'Type the missing word...')}
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border-2 border-[var(--line)] focus:border-[var(--lapis)] bg-[var(--panel)] text-[var(--ink)] text-sm font-bold outline-none"
                    autoFocus
                  />
                  {clozeResult && (
                    <div className={`px-3 py-2 rounded-xl text-xs font-black flex items-center gap-2 ${
                      clozeResult === 'correct'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                    }`}>
                      {clozeResult === 'correct' ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
                      <span>
                        {clozeResult === 'correct'
                          ? tx(isRTL, 'دقیقاً درست بود!', 'Spot on!')
                          : txt(isRTL, 'پاسخ درست: {0}', 'Correct word: {0}', [question.clozeAnswer || ''])}
                      </span>
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={clozeResult !== null || !typedAnswer.trim()}
                    onClick={() => handleClozeSubmit(false)}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--lapis)] disabled:opacity-50 text-[var(--on-lapis)] text-sm font-black cursor-pointer"
                  >
                    {tx(isRTL, 'بررسی پاسخ', 'Check Answer')}
                  </button>
                  <button
                    type="button"
                    disabled={clozeResult !== null}
                    onClick={() => handleClozeSubmit(true)}
                    className="w-full py-2 text-xs font-bold text-[var(--mute)] hover:text-[var(--ink)] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <HelpCircle size={13} />
                    <span>{tx(isRTL, 'نمی‌دانم (رد کردن)', "I don't know (Skip)")}</span>
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-2">
                    {question.options.map((opt, idx) => {
                      const isRight = normalizeAnswer(opt) === normalizeAnswer(question.card.translation);
                      const isPicked = selectedOpt === opt;
                      const showRight = selectedOpt !== null && isRight;
                      const showWrong = isPicked && !isRight;
                      return (
                        <button
                          key={`pl-opt-${idx}`}
                          type="button"
                          disabled={selectedOpt !== null}
                          onClick={() => handleChoiceAnswer(opt)}
                          dir={isRtlLang(nativeLanguage) ? 'rtl' : 'ltr'}
                          className={`min-h-[46px] px-3.5 py-2.5 rounded-xl border-2 text-xs sm:text-sm font-extrabold flex items-center justify-between gap-2 text-start transition-all cursor-pointer active:scale-98 ${
                            showRight
                              ? 'bg-emerald-500 border-emerald-500 text-white'
                              : showWrong
                                ? 'bg-rose-500 border-rose-500 text-white'
                                : 'bg-[var(--panel)] border-[var(--line)] hover:border-[var(--lapis)] text-[var(--ink)]'
                          }`}
                        >
                          <span className="leading-snug">{opt}</span>
                          {showRight && <CheckCircle2 size={16} className="shrink-0" />}
                          {showWrong && <XCircle size={16} className="shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={selectedOpt !== null}
                    onClick={() => handleChoiceAnswer(null)}
                    className="w-full py-2 text-xs font-bold text-[var(--mute)] hover:text-[var(--ink)] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <HelpCircle size={13} />
                    <span>{tx(isRTL, 'نمی‌دانم (رد کردن)', "I don't know (Skip)")}</span>
                  </button>
                </>
              )}
            </div>
          )}

          {phase === 'result' && (
            <div className="space-y-4 text-center py-2" data-testid="placement-result">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-[var(--turq-soft)] border-2 border-[var(--turq)] text-[var(--turq)] flex items-center justify-center text-2xl font-black">
                <bdi dir="ltr">{finalInfo.code}</bdi>
              </div>
              <div className="space-y-1">
                <div className="text-xs font-bold text-[var(--turq)]">
                  {txt(
                    isRTL,
                    '{0} از {1} پاسخ درست ({2}٪ دقت)',
                    '{0} of {1} correct ({2}% accuracy)',
                    [totalCorrect, TOTAL_STEPS, accuracyPct]
                  )}
                </div>
                <h3 className="text-lg font-black text-[var(--ink)]">
                  {getCefrText(finalInfo.name, uiLanguage) || finalInfo.code}
                </h3>
                {finalInfo.desc && (
                  <p className="text-xs text-[var(--mute)] leading-relaxed max-w-xs mx-auto">
                    {getCefrText(finalInfo.desc, uiLanguage)}
                  </p>
                )}
              </div>

              <button
                type="button"
                data-testid="placement-apply-btn"
                onClick={() => {
                  sound.playStartGame();
                  onComplete(finalLevel, true);
                }}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl bg-[var(--lapis)] hover:brightness-105 text-[var(--on-lapis)] text-sm font-black flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-98"
              >
                <span>{txt(isRTL, 'شروع تمرین با سطح {0}', 'Start Practice at {0}', [finalInfo.code])}</span>
                {isRTL ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlacementTestModal;
