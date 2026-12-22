import React, { useState, useEffect, useMemo, useRef } from 'react';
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
  PLACEMENT_LADDER,
  PLACEMENT_MAX_STEPS,
  PlacementAttempt,
  PlacementEvaluationResult,
  computeCalibratedPlacementLevel,
  evaluatePlacementSession,
  selectNextAdaptiveRung,
  shouldStopPlacementEarly,
  normalizePlacementAnswer,
  evaluateClozeInput,
  buildSmartCloze,
  pickSmartNativeDistractors,
} from '../src/engine/placementEngine';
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
  Keyboard,
  RotateCcw
} from 'lucide-react';

export { PLACEMENT_LADDER, computeCalibratedPlacementLevel };
export type { PlacementAttempt };

const TOTAL_STEPS = PLACEMENT_MAX_STEPS;

const RUNG_SHORT_FA: Record<string, string> = {
  'Pre-A1': 'A0 · صفر',
  A0: 'A0 · صفر',
  A1: 'A1 · پایه',
  A2: 'A2 · مقدماتی',
  B1: 'B1 · متوسط',
  B2: 'B2 · نیمه‌پیشرفته',
  C1: 'C1 · پیشرفته',
};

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

const normalizeAnswer = normalizePlacementAnswer;
const buildCloze = buildSmartCloze;
const pickCloseNativeDistractors = pickSmartNativeDistractors;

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
  const [clozeResult, setClozeResult] = useState<'correct' | 'typo_ok' | 'wrong' | null>(null);
  const [finalLevel, setFinalLevel] = useState<CEFRLevel>('A1');
  const [evaluationReport, setEvaluationReport] = useState<PlacementEvaluationResult | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const stepStartRef = useRef<number>(Date.now());
  const sessionTokenRef = useRef<number>(0);

  const clearAdvanceTimer = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  };

  useEffect(() => () => clearAdvanceTimer(), []);

  const targetInfo = useMemo(
    () => SUPPORTED_LANGUAGES.find(l => l.code === targetLanguage) || SUPPORTED_LANGUAGES[0],
    [targetLanguage]
  );

  // Reset state whenever opened or language changes
  useEffect(() => {
    clearAdvanceTimer();
    sessionTokenRef.current += 1;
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
    setEvaluationReport(null);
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
    } else if ((nextStepIndex === 2 || nextStepIndex === 5 || nextStepIndex === 8) && sound.isVoiceSupportedSync(targetLanguage)) {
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
    clearAdvanceTimer();
    const myToken = ++sessionTokenRef.current;
    setPhase('loading');
    try {
      const pending = loadDecksIfNeeded([targetLanguage, nativeLanguage, 'en']);
      if (pending) await pending;
      if (sessionTokenRef.current !== myToken) return;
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
      setEvaluationReport(null);
      stepStartRef.current = Date.now();
      setPhase('quiz');
    } catch {
      if (sessionTokenRef.current === myToken) setPhase('intro');
    }
  };

  const handleStartFromZero = () => {
    clearAdvanceTimer();
    sound.playSuccess();
    markPlacementCompleted(targetLanguage, 'Pre-A1');
    setFinalLevel('Pre-A1');
    onComplete('Pre-A1', true);
  };

  const advanceAfterOutcome = (isCorrect: boolean, opts?: { wasSkipped?: boolean; wasTypoNearMiss?: boolean }) => {
    if (!question) return;
    if (isCorrect) sound.playCorrect();
    else sound.playPass();

    const responseTimeMs = Math.max(200, Date.now() - stepStartRef.current);
    const nextAttempts: PlacementAttempt[] = [
      ...attempts,
      {
        level: question.level,
        mode: question.mode,
        isCorrect,
        wasSkipped: Boolean(opts?.wasSkipped),
        wasTypoNearMiss: Boolean(opts?.wasTypoNearMiss),
        responseTimeMs,
      },
    ];
    setAttempts(nextAttempts);

    // 4PL Bayesian IRT adaptive next-rung selection
    const nextLadder = selectNextAdaptiveRung(nextAttempts);
    const nextRungStreak = isCorrect ? streakAtRung + 1 : 0;
    const myToken = sessionTokenRef.current;

    clearAdvanceTimer();
    advanceTimerRef.current = window.setTimeout(() => {
      advanceTimerRef.current = null;
      if (sessionTokenRef.current !== myToken) return;
      if (shouldStopPlacementEarly(nextAttempts)) {
        const report = evaluatePlacementSession(nextAttempts);
        markPlacementCompleted(targetLanguage, report.recommendedLevel);
        setFinalLevel(report.recommendedLevel);
        setEvaluationReport(report);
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
        stepStartRef.current = Date.now();
      }
    }, 680);
  };

  const handleChoiceAnswer = (choice: string | null) => {
    if (!question || selectedOpt !== null) return;
    const wasSkipped = choice === null;
    const isCorrect =
      !wasSkipped &&
      normalizeAnswer(choice) === normalizeAnswer(question.card.translation);
    setSelectedOpt(choice ?? '__SKIP__');
    advanceAfterOutcome(isCorrect, { wasSkipped });
  };

  const handleClozeSubmit = (skip: boolean = false) => {
    if (!question || clozeResult !== null) return;
    if (skip) {
      setClozeResult('wrong');
      advanceAfterOutcome(false, { wasSkipped: true });
      return;
    }
    const graded = evaluateClozeInput(typedAnswer, question.clozeAnswer || '');
    setClozeResult(graded.isCorrect ? (graded.wasTypoNearMiss ? 'typo_ok' : 'correct') : 'wrong');
    advanceAfterOutcome(graded.isCorrect, { wasSkipped: false, wasTypoNearMiss: graded.wasTypoNearMiss });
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
                {tx(isRTL, 'سنجش هوشمند سطح زبان', 'Adaptive Level Placement')}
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
                <p className="text-xs sm:text-sm text-[var(--mute)] leading-relaxed max-w-xs mx-auto">
                  {tx(
                    isRTL,
                    '۸ تا ۱۰ سؤال هوشمند (درک مطلب، شنیداری و کامل‌کردن جمله) که با پاسخ‌هایت تطبیق پیدا می‌کند. اگر مطمئن نبودی «نمی‌دانم» بزن تا سطحت دقیق‌تر شود!',
                    '8–10 adaptive questions (reading, listening & fill-in-the-blank). Tap "I don’t know" whenever unsure for maximum accuracy!'
                  )}
                </p>
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  data-testid="placement-start-btn"
                  onClick={handleBeginTest}
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl bg-[var(--lapis)] hover:brightness-105 text-[var(--on-lapis)] text-sm sm:text-base font-black flex items-center justify-center gap-2 shadow-md border-b-[3px] border-blue-900/35 active:border-b active:translate-y-[1px] cursor-pointer transition-all"
                >
                  <CuteRocketIcon size={20} />
                  <span>{tx(isRTL, 'شروع سنجش هوشمند سطح', 'Start Adaptive Placement')}</span>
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
                      {isRTL ? (RUNG_SHORT_FA[question.level] || question.level) : <bdi dir="ltr">{question.level === 'Pre-A1' ? 'A0' : question.level}</bdi>}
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
                      clozeResult === 'correct' || clozeResult === 'typo_ok'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                    }`}>
                      {clozeResult === 'correct' || clozeResult === 'typo_ok' ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
                      <span>
                        {clozeResult === 'correct'
                          ? tx(isRTL, 'دقیقاً درست بود!', 'Spot on!')
                          : clozeResult === 'typo_ok'
                            ? txt(isRTL, 'درست حساب شد! املای دقیق: {0}', 'Counted correct! Exact spelling: {0}', [question.clozeAnswer || ''])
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
                <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold text-[var(--turq)]">
                  <span>
                    {txt(
                      isRTL,
                      '{0} از {1} پاسخ درست ({2}٪ دقت)',
                      '{0} of {1} correct ({2}% accuracy)',
                      [totalCorrect, attempts.length || TOTAL_STEPS, accuracyPct]
                    )}
                  </span>
                  {evaluationReport && (
                    <span className="px-2 py-0.5 rounded-full bg-[var(--lapis-soft)] text-[var(--lapis-on-soft)] text-[11px] font-black">
                      {txt(isRTL, 'اطمینان: {0}٪', 'Confidence: {0}%', [evaluationReport.confidencePct])}
                    </span>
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

              {/* Per-Skill Diagnostic Breakdown */}
              {evaluationReport && (
                <div className="p-3 rounded-2xl bg-[var(--bg)] border border-[var(--line)] space-y-2 text-start">
                  <div className="text-xs font-black text-[var(--ink)]">
                    {tx(isRTL, 'تحلیل مهارت‌های تو:', 'Your Skill Breakdown:')}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {[
                      { key: 'reading', labelFa: '📖 درک مطلب', labelEn: '📖 Reading', s: evaluationReport.skills.reading },
                      { key: 'listening', labelFa: '🎧 شنیداری', labelEn: '🎧 Listening', s: evaluationReport.skills.listening },
                      { key: 'production', labelFa: '✍️ نوشتاری', labelEn: '✍️ Recall', s: evaluationReport.skills.production },
                    ].map((item) => {
                      const pct = item.s.total > 0 ? Math.round((item.s.correct / item.s.total) * 100) : null;
                      return (
                        <div key={item.key} className="p-2 rounded-xl bg-[var(--panel)] border border-[var(--line)]">
                          <div className="text-[11px] font-bold text-[var(--mute)]">{tx(isRTL, item.labelFa, item.labelEn)}</div>
                          <div className="text-sm font-black text-[var(--ink)] mt-0.5">
                            {pct !== null ? `${pct}%` : '—'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {evaluationReport.weaknessKey !== 'none' && (
                    <div className="text-[11px] font-bold text-[var(--turq)] leading-relaxed pt-0.5">
                      {evaluationReport.weaknessKey === 'listening'
                        ? tx(isRTL, '💡 پیشنهاد: مهارت شنیداری‌ات جای رشد دارد — در تمرین‌ها از دکمهٔ «شمرده» بیشتر استفاده کن!', '💡 Tip: Your listening can grow fastest — use Slow audio during practice!')
                        : evaluationReport.weaknessKey === 'production'
                          ? tx(isRTL, '💡 پیشنهاد: درک مطلبت عالیه! برای تقویت یادآوری فعال، تمرین تایپ/گفتار را بیشتر انجام بده.', '💡 Tip: Great comprehension! Practice active recall & typing to lock words in.')
                          : tx(isRTL, '💡 پیشنهاد: مرور واژگان در دیکشنری تصویری سرعت درک مطلبت را چندبرابر می‌کند.', '💡 Tip: Picture Dictionary review will quickly boost your reading speed.')}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <button
                  type="button"
                  data-testid="placement-apply-btn"
                  onClick={() => {
                    sound.playStartGame();
                    onComplete(finalLevel, true);
                  }}
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl bg-[var(--lapis)] hover:brightness-105 text-[var(--on-lapis)] text-sm font-black flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-98"
                >
                  <Award size={18} />
                  <span>{txt(isRTL, 'شروع تمرین با سطح {0}', 'Start Practice at {0}', [finalInfo.code])}</span>
                  {isRTL ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
                </button>

                <div className="flex items-center justify-center gap-3 pt-0.5">
                  {PLACEMENT_LADDER.indexOf(finalLevel) > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const prevLevel = PLACEMENT_LADDER[Math.max(0, PLACEMENT_LADDER.indexOf(finalLevel) - 1)];
                        sound.playClick();
                        markPlacementCompleted(targetLanguage, prevLevel);
                        onComplete(prevLevel, true);
                      }}
                      className="text-xs font-bold text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer py-1 px-2"
                    >
                      {txt(isRTL, 'شروع یک سطح راحت‌تر ({0})', 'Start 1 level easier ({0})', [
                        PLACEMENT_LADDER[Math.max(0, PLACEMENT_LADDER.indexOf(finalLevel) - 1)] === 'Pre-A1'
                          ? 'A0'
                          : PLACEMENT_LADDER[Math.max(0, PLACEMENT_LADDER.indexOf(finalLevel) - 1)]
                      ])}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleBeginTest}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[var(--lapis)] hover:underline cursor-pointer py-1 px-2"
                  >
                    <RotateCcw size={12} />
                    <span>{tx(isRTL, 'سنجش دوباره', 'Retake')}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlacementTestModal;
