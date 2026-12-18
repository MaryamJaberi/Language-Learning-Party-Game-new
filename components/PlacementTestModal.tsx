import React, { useState, useEffect, useMemo } from 'react';
import { CEFRLevel, Language, LanguageCard } from '../types';
import { CEFR_LEVELS, SUPPORTED_LANGUAGES, getCefrText } from '../constants';
import { getUniqueCardsForSession } from '../contentEngine';
import { loadDecksIfNeeded } from '../phraseBank';
import { getA0AlphabetCards } from '../utils/a0AlphabetDeck';
import { generateChallengingReflexOptions } from '../utils/testQuestionEngine';
import { sound } from '../soundManager';
import { FlagIcon } from './FlagIcon';
import { tx, txt, langName } from '../i18n/runtime';
import { isRtlLang } from '../ui';
import {
  X,
  Sparkles,
  Volume2,
  CheckCircle2,
  XCircle,
  Award,
  ArrowRight,
  ArrowLeft,
  HelpCircle,
  Loader2
} from 'lucide-react';

const PLACEMENT_LADDER: CEFRLevel[] = ['Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1'];
const TOTAL_STEPS = 5;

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
  options: string[];
  level: CEFRLevel;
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
}

export const PlacementTestModal: React.FC<Props> = ({
  isOpen,
  uiLanguage,
  targetLanguage,
  nativeLanguage,
  isFirstTimePrompt = false,
  onClose,
  onComplete,
  onSkipToPractice,
}) => {
  const isRTL = isRtlLang(uiLanguage);
  const [phase, setPhase] = useState<'intro' | 'loading' | 'quiz' | 'result'>('intro');
  const [stepIndex, setStepIndex] = useState(0);
  const [ladderIdx, setLadderIdx] = useState(1); // Start at A1 so we can step down to A0 or up to C1
  const [usedIds, setUsedIds] = useState<string[]>([]);
  const [question, setQuestion] = useState<PlacementQuestion | null>(null);
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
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
    setUsedIds([]);
    setQuestion(null);
    setSelectedOpt(null);
    setCorrectCount(0);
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

  const buildQuestionForRung = (rungIndex: number, excludeIds: string[]): PlacementQuestion => {
    const level = PLACEMENT_LADDER[Math.max(0, Math.min(PLACEMENT_LADDER.length - 1, rungIndex))];
    let pool = getUniqueCardsForSession(targetLanguage, nativeLanguage, level, [], 12, false);
    if (!pool || pool.length < 4) {
      pool = getA0AlphabetCards(targetLanguage, nativeLanguage, 8);
    }
    const fresh = pool.filter(c => !excludeIds.includes(c.id));
    const card = (fresh.length > 0 ? fresh : pool)[0];
    const options = generateChallengingReflexOptions(card, pool, targetLanguage, card.targetText);
    return { card, options, level };
  };

  const handleBeginTest = async () => {
    sound.playClick();
    setPhase('loading');
    try {
      const pending = loadDecksIfNeeded([targetLanguage, nativeLanguage, 'en']);
      if (pending) await pending;
    } catch {}
    const q = buildQuestionForRung(1, []);
    setQuestion(q);
    setUsedIds([q.card.id]);
    setStepIndex(0);
    setLadderIdx(1);
    setCorrectCount(0);
    setSelectedOpt(null);
    setPhase('quiz');
  };

  const handleStartFromZero = () => {
    sound.playSuccess();
    markPlacementCompleted(targetLanguage, 'Pre-A1');
    setFinalLevel('Pre-A1');
    onComplete('Pre-A1', true);
  };

  const handleAnswer = (choice: string | null) => {
    if (!question || selectedOpt !== null) return;
    const isCorrect = choice !== null && choice.trim().toLowerCase() === question.card.targetText.trim().toLowerCase();
    setSelectedOpt(choice ?? '__SKIP__');

    if (isCorrect) {
      sound.playCorrect();
    } else {
      sound.playPass();
    }

    const nextCorrect = correctCount + (isCorrect ? 1 : 0);
    setCorrectCount(nextCorrect);

    const nextLadder = isCorrect
      ? Math.min(PLACEMENT_LADDER.length - 1, ladderIdx + 1)
      : Math.max(0, ladderIdx - 1);

    window.setTimeout(() => {
      if (stepIndex + 1 >= TOTAL_STEPS) {
        // Determine recommended CEFR level cleanly
        const recommended = nextCorrect === 0 ? 'Pre-A1' : PLACEMENT_LADDER[nextLadder];
        markPlacementCompleted(targetLanguage, recommended);
        setFinalLevel(recommended);
        setPhase('result');
        sound.playSuccess();
      } else {
        const nextQ = buildQuestionForRung(nextLadder, usedIds);
        setLadderIdx(nextLadder);
        setStepIndex(prev => prev + 1);
        setUsedIds(prev => [...prev, nextQ.card.id]);
        setQuestion(nextQ);
        setSelectedOpt(null);
      }
    }, 650);
  };

  if (!isOpen) return null;

  const finalInfo = CEFR_LEVELS.find(l => l.id === finalLevel) || CEFR_LEVELS[0];
  const targetLabel = langName(targetInfo, isRTL);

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
                {tx(isRTL, 'تست تعیین سطح هوشمند', 'Quick Level Placement')}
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
              <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-[var(--lapis-soft)] to-[var(--turq-soft)] border border-[var(--line)] flex items-center justify-center text-[var(--lapis)]">
                <Award size={28} />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-black text-[var(--ink)]">
                  {txt(
                    isRTL,
                    'سطح {0} خود را در ۳۰ ثانیه بشناسید!',
                    'Find your {0} level in 30 seconds!',
                    [targetLabel]
                  )}
                </h3>
                <p className="text-xs text-[var(--mute)] leading-relaxed max-w-xs mx-auto">
                  {tx(
                    isRTL,
                    'فقط ۵ سؤال کوتاه و تطبیقی از A0 تا C1 بپرسیم تا کارت‌ها دقیقاً هم‌سطح شما بیایند.',
                    'Just 5 quick adaptive questions from A0 to C1 so every card matches your exact level.'
                  )}
                </p>
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  data-testid="placement-start-btn"
                  onClick={handleBeginTest}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-[var(--lapis)] hover:brightness-105 text-[var(--on-lapis)] text-sm font-black flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-98 transition-all"
                >
                  <Sparkles size={16} />
                  <span>{tx(isRTL, 'شروع تعیین سطح (۵ سؤال)', 'Start 5-Question Test')}</span>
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
                  <span className="px-2 py-0.5 rounded-full bg-[var(--lapis-soft)] text-[var(--lapis-on-soft)] font-black">
                    <bdi dir="ltr">{question.level === 'Pre-A1' ? 'A0' : question.level}</bdi>
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[var(--line)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--turq)] transition-all duration-300"
                    style={{ width: `${((stepIndex + 1) / TOTAL_STEPS) * 100}%` }}
                  />
                </div>
              </div>

              {/* Prompt Card */}
              <div className="p-4 rounded-2xl bg-[var(--bg)] border border-[var(--line)] text-center space-y-2">
                <div className="text-[11px] font-bold text-[var(--mute)]">
                  {tx(isRTL, 'معادل درست این عبارت کدام است؟', 'Which phrase matches this meaning?')}
                </div>
                <div className="text-lg sm:text-xl font-black text-[var(--ink)] leading-snug">
                  {question.card.translation}
                </div>
                <button
                  type="button"
                  onClick={() => sound.speak(question.card.targetText, targetLanguage, { force: true, rate: 0.85 })}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--panel)] border border-[var(--line)] text-[11px] font-bold text-[var(--lapis-on-soft)] cursor-pointer active:scale-95"
                >
                  <Volume2 size={13} />
                  <span>{tx(isRTL, 'شنیدن تلفظ', 'Listen')}</span>
                </button>
              </div>

              {/* 4 Choices */}
              <div className="grid grid-cols-1 gap-2">
                {question.options.map((opt, idx) => {
                  const isRight = opt.trim().toLowerCase() === question.card.targetText.trim().toLowerCase();
                  const isPicked = selectedOpt === opt;
                  const showRight = selectedOpt !== null && isRight;
                  const showWrong = isPicked && !isRight;
                  return (
                    <button
                      key={`pl-opt-${idx}`}
                      type="button"
                      disabled={selectedOpt !== null}
                      onClick={() => handleAnswer(opt)}
                      dir={isRtlLang(targetLanguage) ? 'rtl' : 'ltr'}
                      className={`min-h-[46px] px-3.5 py-2.5 rounded-xl border-2 text-xs sm:text-sm font-extrabold flex items-center justify-between gap-2 transition-all cursor-pointer active:scale-98 ${
                        showRight
                          ? 'bg-emerald-500 border-emerald-500 text-white'
                          : showWrong
                            ? 'bg-rose-500 border-rose-500 text-white'
                            : 'bg-[var(--panel)] border-[var(--line)] hover:border-[var(--lapis)] text-[var(--ink)]'
                      }`}
                    >
                      <span className="truncate">{opt}</span>
                      {showRight && <CheckCircle2 size={16} className="shrink-0" />}
                      {showWrong && <XCircle size={16} className="shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={selectedOpt !== null}
                onClick={() => handleAnswer(null)}
                className="w-full py-2 text-xs font-bold text-[var(--mute)] hover:text-[var(--ink)] flex items-center justify-center gap-1 cursor-pointer"
              >
                <HelpCircle size={13} />
                <span>{tx(isRTL, 'نمی‌دانم (رد کردن)', "I don't know (Skip)")}</span>
              </button>
            </div>
          )}

          {phase === 'result' && (
            <div className="space-y-4 text-center py-2" data-testid="placement-result">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-[var(--turq-soft)] border-2 border-[var(--turq)] text-[var(--turq)] flex items-center justify-center text-2xl font-black">
                <bdi dir="ltr">{finalInfo.code}</bdi>
              </div>
              <div className="space-y-1">
                <div className="text-xs font-bold text-[var(--turq)]">
                  {tx(isRTL, 'سطح پیشنهادی شما آماده است!', 'Your recommended level is ready!')}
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
