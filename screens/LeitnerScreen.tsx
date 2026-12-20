import { loadDecksIfNeeded } from '../phraseBank';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Box, 
  Flame, 
  Calendar, 
  Bell, 
  BellOff, 
  ArrowLeft, 
  Check, 
  X, 
  RotateCw, 
  Sparkles, 
  Trophy, 
  AlertTriangle, 
  HelpCircle, 
  Zap, 
  Plus, 
  Volume2, 
  Volume1,
  Layers, 
  ShieldAlert 
} from 'lucide-react';
import { 
  getLeitnerState, 
  enrollCardsInLeitner, 
  getDueLeitnerCards, 
  recordLeitnerCardReview, 
  requestLeitnerNotificationPermission,
  LEITNER_INTERVALS,
  getTodayDateString 
} from '../leitnerBoxService';
import { TrainingWheelText } from '../components/trainingWheels/TrainingWheelText';
import { LeitnerState, Language, CEFRLevel, LanguageCard } from '../types';
import { sound } from '../soundManager';
import { FlagIcon } from '../components/FlagIcon';
import ExitConfirmModal from '../components/ExitConfirmModal';
import { generateChallengingReflexOptions } from '../utils/testQuestionEngine';
import ConfettiCelebration from '../components/ConfettiCelebration';
import { tx, txt } from '../i18n/runtime';

interface Props {
  language: Language;
  onExit: () => void;
  isRTL?: boolean;
}

export const LeitnerScreen: React.FC<Props> = ({
  language,
  onExit,
  isRTL = true
}) => {
  const [leitnerState, setLeitnerState] = useState<LeitnerState>(getLeitnerState());
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [reviewResult, setReviewResult] = useState<'success' | 'fail' | null>(null);
  const [showExitModal, setShowExitModal] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [notificationStatus, setNotificationStatus] = useState<boolean>(leitnerState.notificationsEnabled);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const answerTimeoutRef = useRef<any>(null);

  // Clear timeout on unmount
  useEffect(() => {
    return () => {
      if (answerTimeoutRef.current) {
        clearTimeout(answerTimeoutRef.current);
      }
    };
  }, []);

  const proceedToNextLeitnerCard = () => {
    if (answerTimeoutRef.current) {
      clearTimeout(answerTimeoutRef.current);
      answerTimeoutRef.current = null;
    }
    setLeitnerState(getLeitnerState());
    setIsFlipped(false);
    setReviewResult(null);
    setSelectedAnswer(null);
    // dueQuestions refreshes with the reviewed card removed, so index 0 is always the next due card
    setActiveCardIndex(0);
  };

  // Due Cards for Today
  const dueQuestions = useMemo(() => {
    return getDueLeitnerCards(leitnerState);
  }, [leitnerState]);

  const currentDueItem = dueQuestions[activeCardIndex] || null;
  const isReverseDue = currentDueItem?.gameType === 'reverse_flip';
  const expectedLeitnerAnswer = currentDueItem?.item?.card
    ? (isReverseDue ? currentDueItem.item.card.translation : currentDueItem.item.card.targetText)
    : '';

  // Generate 4 challenging reflex options for the active card
  const reflexChoices = useMemo(() => {
    if (!currentDueItem?.item?.card) return [];
    const pool = leitnerState.cards.map(c => c.card);
    const choiceLang = isReverseDue ? leitnerState.nativeLanguage : leitnerState.targetLanguage;
    return generateChallengingReflexOptions(currentDueItem.item.card, pool, choiceLang, expectedLeitnerAnswer);
  }, [currentDueItem?.item?.cardId, isReverseDue, expectedLeitnerAnswer, leitnerState.targetLanguage, leitnerState.nativeLanguage, leitnerState.cards]);

  // Compartment card counts (5 Boxes: 1, 2, 4, 8, 16 days)
  const boxCounts = useMemo(() => {
    const counts = LEITNER_INTERVALS.map(() => 0);
    leitnerState.cards.forEach(c => {
      const idx = Math.min(Math.max(0, c.boxIndex), LEITNER_INTERVALS.length - 1);
      counts[idx] += 1;
    });
    return counts;
  }, [leitnerState.cards]);

  // Request Notifications
  const handleEnableNotifications = async () => {
    sound.playClick();
    const granted = await requestLeitnerNotificationPermission();
    setNotificationStatus(granted);
    setShowNotificationModal(false);
    if (granted) {
      sound.playSuccess();
    }
  };

  // Add more cards
  const handleEnrollMore = async () => {
    sound.playClick();
    const decksPending = loadDecksIfNeeded([leitnerState.targetLanguage, leitnerState.nativeLanguage, 'en']);
    if (decksPending) await decksPending;
    const updated = enrollCardsInLeitner(
      leitnerState.targetLanguage,
      leitnerState.nativeLanguage,
      leitnerState.cefrLevel,
      15
    );
    setLeitnerState({ ...updated });
    sound.playPowerUp();
  };

  // Process Card Answer
  const handleAnswer = (isCorrect: boolean, selectedText?: string) => {
    if (!currentDueItem || reviewResult !== null) return;

    if (selectedText) setSelectedAnswer(selectedText);

    if (isCorrect) {
      sound.playCorrect();
      sound.hapticFeedback('success');
      setReviewResult('success');
      recordLeitnerCardReview(currentDueItem.item.cardId, isCorrect);
      answerTimeoutRef.current = setTimeout(() => {
        proceedToNextLeitnerCard();
      }, 1100);
    } else {
      sound.playBuzzer();
      sound.hapticFeedback('error');
      setReviewResult('fail');
      // On mistake, reveal card for remediation, play pronunciation, and give learning time
      setIsFlipped(true);
      if (sound.isVoiceSupportedSync(currentDueItem.item.card.targetLanguage)) {
        sound.speakNative(currentDueItem.item.card.targetText, currentDueItem.item.card.targetLanguage);
      }
      recordLeitnerCardReview(currentDueItem.item.cardId, isCorrect);
      // Give 3.5s to review translation/grammar or let user tap "متوجه شدم (بعدی)"
      answerTimeoutRef.current = setTimeout(() => {
        proceedToNextLeitnerCard();
      }, 3500);
    }
  };

  // Keyboard navigation & audio hotkeys for Leitner flow state
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showExitModal || showNotificationModal || !currentDueItem) return;
      if (reviewResult === 'fail') {
        if (e.key === 'Enter' || e.key === ' ' || e.code === 'Space') {
          e.preventDefault();
          proceedToNextLeitnerCard();
        }
        return;
      }
      if (reviewResult !== null) return;
      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        sound.playClick();
        setIsFlipped(f => !f);
      } else if (e.key.toLowerCase() === 's') {
        sound.speakSlow(currentDueItem.item.card.targetText, leitnerState.targetLanguage);
      } else if (e.key.toLowerCase() === 'v') {
        sound.speakNative(currentDueItem.item.card.targetText, leitnerState.targetLanguage);
      } else if (e.key === '1' && reflexChoices[0]) {
        const isCorrect = reflexChoices[0].trim().toLowerCase() === expectedLeitnerAnswer.trim().toLowerCase();
        handleAnswer(isCorrect, reflexChoices[0]);
      } else if (e.key === '2' && reflexChoices[1]) {
        const isCorrect = reflexChoices[1].trim().toLowerCase() === expectedLeitnerAnswer.trim().toLowerCase();
        handleAnswer(isCorrect, reflexChoices[1]);
      } else if (e.key === '3' && reflexChoices[2]) {
        const isCorrect = reflexChoices[2].trim().toLowerCase() === expectedLeitnerAnswer.trim().toLowerCase();
        handleAnswer(isCorrect, reflexChoices[2]);
      } else if (e.key === '4' && reflexChoices[3]) {
        const isCorrect = reflexChoices[3].trim().toLowerCase() === expectedLeitnerAnswer.trim().toLowerCase();
        handleAnswer(isCorrect, reflexChoices[3]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [reviewResult, currentDueItem, reflexChoices, expectedLeitnerAnswer, leitnerState.targetLanguage, showExitModal, showNotificationModal]);

  return (
    <div 
      className="w-full max-w-md sm:max-w-lg md:max-w-xl mx-auto min-h-[100dvh] px-3 sm:px-4 py-4 font-ui flex flex-col justify-between select-none relative"
      dir={((isRTL ? 'rtl' : 'ltr'))}
    >
      {/* Top Header */}
      <div className="space-y-3">
        <div className="flex items-center justify-between bg-[var(--panel)] p-3 rounded-2xl border border-[var(--line)] shadow-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowExitModal(true)}
              aria-label={tx(isRTL, 'بازگشت', 'Back')}
              className="w-10 h-10 rounded-xl bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)] flex items-center justify-center hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer transition-colors"
            >
              <ArrowLeft size={16} className={((isRTL ? 'rotate-180' : ''))} />
            </button>
            <div className="flex items-center gap-1.5">
              <div className="w-8 h-8 rounded-xl bg-[var(--lapis)]/15 text-[var(--lapis)] flex items-center justify-center">
                <Box size={18} />
              </div>
              <div>
                <h1 className="text-sm font-black text-[var(--ink)] leading-none">
                  {txt(isRTL, 'جعبه لایتنر {0} خانه', '{0}-Box Leitner Spaced Repetition', [LEITNER_INTERVALS.length])}
                </h1>
                <span className="text-[10px] font-bold text-[var(--mute)]">
                  {txt(isRTL, 'مرور هوشمند ({0} روزه)', 'Smart spaced review ({0} days)', [LEITNER_INTERVALS.join(', ')])}
                </span>
              </div>
            </div>
          </div>

          {/* Streak Counter & Bell */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 px-2.5 py-1 bg-amber-500/15 border border-amber-500/30 rounded-xl text-amber-700 dark:text-amber-300 text-xs font-black">
              <Flame size={14} className="animate-bounce" />
              <span>{leitnerState.consecutiveStreak} {tx(isRTL, 'روز متوالی', 'days streak')}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setShowNotificationModal(true);
              }}
              className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors cursor-pointer ${
                notificationStatus
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-600'
                  : 'bg-[var(--bg)] border-[var(--line)] text-[var(--mute)] hover:text-[var(--ink)]'
              }`}
              title={tx(isRTL, 'اعلان یادآوری روزانه', 'Daily Reminder Notification')}
            >
              {notificationStatus ? <Bell size={15} /> : <BellOff size={15} />}
            </button>
          </div>
        </div>

        {/* Missed Day Penalty Alert Banner */}
        {leitnerState.missedDayWarningShown && (
          <div className="p-3 bg-rose-500/15 border border-rose-500/40 rounded-2xl flex items-start gap-2.5 text-xs text-rose-600 animate-fade-in">
            <AlertTriangle size={18} className="shrink-0 mt-0.5" />
            <div>
              <strong className="block font-black">
                {tx(isRTL, 'متأسفانه یک روز غیبت داشتید!', 'You missed a day!')}
              </strong>
              <p className="mt-0.5 leading-relaxed text-[11px] text-rose-500/90">
                {tx(isRTL, 'طبق قانون جعبه لایتنر، برای جلوگیری از فراموشی، دوره جاری ریست شد و کارت‌ها به خانه ۱ بازگشتند تا از نو ملکه ذهن شوند.', 'According to Leitner rules, missed days reset the streak and cards drop back to Box 1 for complete mastery.')}
              </p>
            </div>
          </div>
        )}

        {/* 5-Boxes Visual Grid */}
        <div className="bg-[var(--panel)] p-3 rounded-2xl border border-[var(--line)] shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs font-black">
            <span className="flex items-center gap-1 text-[var(--ink)]">
              <Layers size={14} className="text-[var(--lapis)]" />
              <span>{txt(isRTL, 'وضعیت {0} خانه لایتنر:', 'Leitner {0}-Box Compartments:', [LEITNER_INTERVALS.length])}</span>
            </span>
            <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
              <Trophy size={13} />
              <span>{leitnerState.totalCardsMastered} {tx(isRTL, 'کارت مسلط‌شده', 'Mastered')}</span>
            </span>
          </div>

          <div className={`grid gap-1.5 text-center ${LEITNER_INTERVALS.length === 3 ? 'grid-cols-3' : 'grid-cols-5'}`}>
            {LEITNER_INTERVALS.map((interval, idx) => {
              const count = boxCounts[idx] || 0;
              const isMasterBox = idx === LEITNER_INTERVALS.length - 1;
              return (
                <div 
                  key={`box-${idx}`}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-between transition-all ${
                    isMasterBox 
                      ? 'bg-amber-500/10 border-amber-500/30' 
                      : 'bg-[var(--bg)] border-[var(--line)]'
                  }`}
                >
                  <span className="text-[10px] font-bold text-[var(--mute)]">
                    {interval} {tx(isRTL, 'روزه', 'day')}
                  </span>
                  <span className={`text-base font-black my-0.5 ${isMasterBox ? 'text-amber-500' : 'text-[var(--ink)]'}`}>
                    {count}
                  </span>
                  <span className="text-[10px] font-bold text-[var(--mute)]">
                    {txt(isRTL, 'خانه {0}', 'Box {0}', [idx + 1])}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Review Session Area */}
      <div className="my-auto py-3 space-y-3">
        {currentDueItem ? (
          <div className="space-y-3">
            {/* Card Container */}
            <div 
              className={`bg-[var(--panel)] border-2 rounded-[28px] p-5 shadow-xl text-center space-y-3 relative transition-all duration-300 ${
                reviewResult === 'success' 
                  ? 'border-emerald-500 bg-emerald-500/5' 
                  : reviewResult === 'fail' 
                    ? 'border-rose-500 bg-rose-500/5' 
                    : 'border-[var(--line)]'
              }`}
            >
              {/* Box Tag & Question Type */}
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 bg-[var(--lapis)]/10 text-[var(--lapis)] border border-[var(--lapis)]/20 rounded-full text-[10px] font-black">
                  {txt(isRTL, 'خانه {0} از {1}', 'Box {0} of {1}', [Math.min(currentDueItem.item.boxIndex + 1, LEITNER_INTERVALS.length), LEITNER_INTERVALS.length])}
                </span>
                <span className="text-[11px] font-bold text-[var(--mute)]">
                  {txt(isRTL, 'کارت {0} از {1}', 'Card {0} of {1}', [activeCardIndex + 1, dueQuestions.length])}
                </span>
              </div>

              {/* Entertaining Alternative Question Prompt */}
              <div className="p-2.5 bg-[var(--bg)] rounded-xl border border-[var(--line)] text-xs font-black text-[var(--lapis)]">
                {currentDueItem.entertainingQuestion}
              </div>

              {/* Main Card Prompt */}
              <div className="py-3">
                <h2 className="text-xl sm:text-2xl font-black text-[var(--ink)] leading-snug">
                  {isFlipped ? (
                    <TrainingWheelText
                      card={currentDueItem.item.card}
                      stage={
                        ['B2', 'B2+', 'C1', 'C1+', 'C2'].includes(String(leitnerState.cefrLevel || ''))
                          ? 3
                          : currentDueItem.item.boxIndex >= 3
                            ? 3
                            : (currentDueItem.item.boxIndex as any)
                      }
                      uiLanguage={language}
                      showWhy
                    />
                  ) : (
                    currentDueItem.item.card.prompt || currentDueItem.item.card.translation
                  )}
                </h2>
                {isFlipped && (
                  <p className="text-xs font-bold text-[var(--mute)] mt-1.5">
                    {currentDueItem.item.card.translation}
                  </p>
                )}
                {isFlipped && currentDueItem.item.card.pronunciation && (
                  <p className="text-[11px] font-medium text-[var(--turq)] mt-1">
                    {currentDueItem.item.card.pronunciation}
                  </p>
                )}
              </div>

              {/* Card Actions: Flip + Listen (Normal & 0.7x Slow) */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setIsFlipped(!isFlipped);
                  }}
                  className="py-1.5 px-3.5 bg-[var(--bg)] hover:bg-[var(--line)] rounded-full text-xs font-bold text-[var(--mute)] hover:text-[var(--ink)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  title={tx(isRTL, 'پشت‌ورو کردن کارت [Space]', 'Flip Card [Space]')}
                >
                  <RotateCw size={13} />
                  <span>{isFlipped ? (tx(isRTL, 'صورت سؤال', 'Question')) : (tx(isRTL, 'پشت کارت', 'Flip'))}</span>
                </button>

                {sound.isVoiceSupportedSync(leitnerState.targetLanguage) && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        sound.speakNative(currentDueItem.item.card.targetText, leitnerState.targetLanguage);
                      }}
                      className="py-1.5 px-2.5 bg-[var(--bg)] hover:bg-[var(--line)] rounded-full text-xs font-bold text-[var(--mute)] hover:text-[var(--ink)] inline-flex items-center gap-1 transition-colors cursor-pointer"
                      title={tx(isRTL, 'پخش تلفظ صوتی [کلید V]', 'Audio pronunciation [Key V]')}
                    >
                      <Volume2 size={13} />
                      <span>{tx(isRTL, 'تلفظ', 'Audio')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        sound.speakSlow(currentDueItem.item.card.targetText, leitnerState.targetLanguage);
                      }}
                      className="py-1.5 px-2.5 bg-[var(--bg)] hover:bg-[var(--line)] rounded-full text-[11px] font-bold text-[var(--mute)] hover:text-[var(--ink)] inline-flex items-center gap-1 transition-colors cursor-pointer"
                      title={tx(isRTL, 'پخش آهسته و شمرده برای تفکیک هجاها [کلید S]', 'Slow audio 0.55x [Key S]')}
                    >
                      <Volume1 size={13} className="text-[var(--turq)]" />
                      <span>{tx(isRTL, 'شمرده', '0.55x')}</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* 4 Reflex Options or Self-Rating Buttons */}
            {reflexChoices.length >= 4 ? (
              <div className="grid grid-cols-2 gap-2">
                {reflexChoices.map((choice, cIdx) => {
                  const isCorrect = choice.trim().toLowerCase() === expectedLeitnerAnswer.trim().toLowerCase();
                  const isSelected = selectedAnswer === choice;
                  const showGreen = reviewResult && isCorrect;
                  const showRed = isSelected && !isCorrect;

                  return (
                    <button
                      key={`leitner-opt-${cIdx}`}
                      type="button"
                      disabled={reviewResult !== null}
                      onClick={() => handleAnswer(isCorrect, choice)}
                      className={`p-3 rounded-2xl text-xs sm:text-sm font-black border-2 transition-all cursor-pointer flex items-center justify-center gap-1.5 text-center shadow-xs active:scale-95 min-h-[56px] ${
                        showGreen 
                          ? 'bg-emerald-500 border-emerald-500 text-white' 
                          : showRed 
                            ? 'bg-rose-500 border-rose-500 text-white' 
                            : 'bg-[var(--panel)] hover:bg-[var(--bg)] border-[var(--line)] text-[var(--ink)] hover:border-[var(--lapis)]'
                      }`}
                    >
                      {showGreen && <Check size={16} className="shrink-0" aria-hidden="true" data-testid="leitner-choice-correct-icon" />}
                      {showRed && <X size={16} className="shrink-0" aria-hidden="true" data-testid="leitner-choice-wrong-icon" />}
                      <span>{choice}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              /* Self-evaluation Buttons */
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleAnswer(false)}
                  className="py-3 px-3 bg-rose-500/10 hover:bg-rose-500/20 border-2 border-rose-500/30 text-rose-600 rounded-2xl font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                >
                  <X size={16} />
                  <span>{tx(isRTL, 'بلد نبودم (برگشت به خانه ۱)', 'Forgot (Drop to Box 1)')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAnswer(true)}
                  className="py-3 px-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-md active:scale-95"
                >
                  <Check size={16} />
                  <span>{tx(isRTL, 'بلد بودم (صعود به خانه بعد)', 'Mastered (Next Box)')}</span>
                </button>
              </div>
            )}

            {/* Pedagogical Remediation & Feedback Banner on Mistake */}
            {reviewResult === 'fail' && (
              <div className="mt-3 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 animate-fade-in flex items-center justify-between gap-2.5 shadow-xs">
                <div className="flex-1 min-w-0 text-start">
                  <div className="font-black text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                    <X size={14} className="text-rose-600 shrink-0" />
                    <span>{tx(isRTL, 'پاسخ صحیح:', 'Correct Answer:')} «{currentDueItem.item.card.targetText}»</span>
                  </div>
                  <div className="text-[11px] text-[var(--mute)] mt-0.5 leading-relaxed">
                    <span>{tx(isRTL, 'ترجمه:', 'Translation:')} {currentDueItem.item.card.translation}</span>
                    {currentDueItem.item.card.grammarPoint && (
                      <span className="block mt-0.5 text-amber-600 dark:text-amber-400 font-semibold">
                        💡 {currentDueItem.item.card.grammarPoint}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={proceedToNextLeitnerCard}
                  className="btn-turq !min-h-[38px] !h-9 !py-1 !px-3.5 text-xs font-bold shrink-0 cursor-pointer shadow-xs"
                >
                  <span>{tx(isRTL, 'متوجه شدم (بعدی)', 'Got it (Next)')}</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          /* All Daily Cards Completed! */
          <div className="bg-[var(--panel)] border border-[var(--line)] rounded-[28px] p-6 text-center space-y-4 shadow-xl relative overflow-hidden">
            <ConfettiCelebration duration={3500} />
            <div className="w-16 h-16 mx-auto rounded-3xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center shadow-inner">
              <Trophy size={34} className="animate-bounce" />
            </div>

            <div>
              <h3 className="text-lg font-black text-[var(--ink)]">
                {tx(isRTL, 'آفرین! کارت‌های امروز لایتنر کامل شد!', 'All Due Cards Reviewed for Today!')}
              </h3>
              <p className="text-xs text-[var(--mute)] mt-1.5 leading-relaxed">
                {tx(isRTL, 'فردا حتماً سر بزن تا دوره‌ات نسوزه و کارت‌های جدید آماده مرور بشن!', 'Visit again tomorrow to keep your streak alive and review next interval cards!')}
              </p>
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={handleEnrollMore}
                className="w-full py-3 bg-[var(--lapis)] hover:bg-[#1a38a0] text-white text-xs font-black rounded-xl flex items-center justify-center gap-2 shadow-md cursor-pointer"
              >
                <Plus size={16} />
                <span>{tx(isRTL, 'افزودن ۱۵ کارت جدید به جعبه لایتنر', 'Add 15 New Cards to Deck')}</span>
              </button>

              <button
                type="button"
                onClick={onExit}
                className="w-full py-2.5 border border-[var(--line)] text-xs font-bold text-[var(--mute)] hover:text-[var(--ink)] rounded-xl cursor-pointer"
              >
                {tx(isRTL, 'بازگشت به منوی اصلی', 'Back to Menu')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Notification Permission Request Modal */}
      {showNotificationModal && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-fade-in font-ui"
          dir={((isRTL ? 'rtl' : 'ltr'))}
          onClick={() => setShowNotificationModal(false)}
        >
          <div 
            className="w-full max-w-xs bg-[var(--panel)] border-2 border-[var(--line)] rounded-[28px] p-5 shadow-2xl text-[var(--ink)] space-y-4 text-center"
            onClick={e => e.stopPropagation()}
          >
            <div className="w-14 h-14 rounded-2xl bg-amber-500/15 text-amber-600 flex items-center justify-center mx-auto">
              <Bell size={28} className="animate-bounce" />
            </div>

            <div>
              <h3 className="text-base font-black text-[var(--ink)]">
                {tx(isRTL, 'یادآوری روزانه جعبه لایتنر', 'Daily Leitner Reminder')}
              </h3>
              <p className="text-xs text-[var(--mute)] mt-1.5 leading-relaxed">
                {tx(isRTL, 'با فعال‌سازی اعلان، هر شب یک پیام کوتاه دریافت می‌کنی تا دوره لایتنرت نسوزه و کارت‌ها به خانه ۱ برنگردند!', 'Enable reminders to get a daily alert so you never miss a day and lose your Leitner streak!')}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowNotificationModal(false)}
                className="py-2.5 rounded-xl border border-[var(--line)] text-xs font-bold hover:bg-[var(--bg)] cursor-pointer"
              >
                {tx(isRTL, 'فعلاً نه', 'Not Now')}
              </button>
              <button
                type="button"
                onClick={handleEnableNotifications}
                className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-md cursor-pointer"
              >
                {tx(isRTL, 'فعال‌سازی اعلان', 'Enable')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exit Modal */}
      {showExitModal && (
        <ExitConfirmModal
          isRTL={isRTL}
          onCancel={() => setShowExitModal(false)}
          onConfirm={() => {
            setShowExitModal(false);
            onExit();
          }}
        />
      )}
    </div>
  );
};

export default LeitnerScreen;
