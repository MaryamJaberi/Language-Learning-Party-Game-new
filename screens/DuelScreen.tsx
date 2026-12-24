import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Swords, 
  RotateCw, 
  Zap, 
  Trophy, 
  Volume2, 
  Volume1,
  RotateCcw, 
  ArrowLeft, 
  Flame, 
  ShieldAlert, 
  Check, 
  X as XIcon,
  Sparkles,
  AlertTriangle,
  HelpCircle,
  Gamepad2,
  Crown,
  Lock,
  Pause
} from 'lucide-react';
import { LanguageCard, Language } from '../types';
import { DuelSettings } from '../components/DuelSetupModal';
import { sound } from '../soundManager';
import { feedbackDirector } from '../feedbackDirector';
import { FlagIcon } from '../components/FlagIcon';
import { PixelAvatar } from '../components/PixelAvatars';
import { generateChallengingReflexOptions } from '../utils/testQuestionEngine';
import { recordMistake } from '../mistakeReviewService';
import { recordCompletedRound } from '../src/services/retentionService';
import { tUI, toPersianDigits, isRtlLang } from '../ui';
import ExitConfirmModal from '../components/ExitConfirmModal';
import { scoreCard, CEFR_B, CEFR, CardIndicator } from '../src/engine/adaptive/dor-adaptive-engine';
import { tx, txt, uiDigits } from '../i18n/runtime';

interface Props {
  settings: DuelSettings;
  cards: LanguageCard[];
  uiLanguage: Language;
  onExit: () => void;
  onExitHome?: () => void;
  onExitSetup?: () => void;
  isRTL?: boolean;
}

export const DuelScreen: React.FC<Props> = ({
  settings,
  cards,
  uiLanguage,
  onExit,
  onExitHome,
  onExitSetup,
  isRTL = true
}) => {
  const t = tUI(uiLanguage);
  // Match Scores
  const [p1Score, setP1Score] = useState<number>(0);
  const [p2Score, setP2Score] = useState<number>(0);
  const [p1Streak, setP1Streak] = useState<number>(0);
  const [p2Streak, setP2Streak] = useState<number>(0);

  // Sabotage abilities
  const [p1SabotageUsed, setP1SabotageUsed] = useState<boolean>(false);
  const [p2SabotageUsed, setP2SabotageUsed] = useState<boolean>(false);
  const [p1Dizzy, setP1Dizzy] = useState<boolean>(false);
  const [p2Dizzy, setP2Dizzy] = useState<boolean>(false);

  // Round State
  const [cardIndex, setCardIndex] = useState<number>(0);
  const [roundWinner, setRoundWinner] = useState<'p1' | 'p2' | null>(null);
  const [reactionDiffMs, setReactionDiffMs] = useState<number | null>(null);
  const [isLockedP1, setIsLockedP1] = useState<boolean>(false);
  const [isLockedP2, setIsLockedP2] = useState<boolean>(false);
  const [matchWinner, setMatchWinner] = useState<'p1' | 'p2' | null>(null);
  const [isRoundResolving, setIsRoundResolving] = useState<boolean>(false);

  // Orientation toggle (face-to-face 180° vs side-by-side 0°)
  const [isFaceToFace, setIsFaceToFace] = useState<boolean>(settings.faceToFaceRotation);

  // Modals
  const [showExitModal, setShowExitModal] = useState<boolean>(false);
  const [showTutorial, setShowTutorial] = useState<boolean>(false);

  // Timing
  const cardStartTimeRef = useRef<number>(Date.now());
  const roundTimerRef = useRef<number | null>(null);

  const currentCard = useMemo(() => {
    if (!cards || cards.length === 0) return null;
    return cards[cardIndex % cards.length];
  }, [cards, cardIndex]);

  const cardCefr = ((currentCard as any)?.cefrLevel as CEFR) || 'B1';
  const b = CEFR_B[cardCefr] ?? 0;
  const pPred = 1 / (1 + Math.exp(-(-b)));
  const cardIndicator: CardIndicator = currentCard?.isChallenge || pPred < 0.72 ? 'challenge' : pPred >= 0.9 ? 'review' : 'balanced';

  // Generate 4 pedagogically challenging, grammatically parallel reflex options
  const roundChoices = useMemo(() => {
    if (!currentCard || cards.length === 0) return [];
    return generateChallengingReflexOptions(currentCard, cards, settings.targetLanguage);
  }, [currentCard?.id, cards, settings.targetLanguage]);

  // Reset round on card change
  useEffect(() => {
    cardStartTimeRef.current = Date.now();
    setRoundWinner(null);
    setReactionDiffMs(null);
    setIsLockedP1(false);
    setIsLockedP2(false);
    setIsRoundResolving(false);
  }, [cardIndex]);

  // Handle player answer attempt
  const handlePlayerAnswer = (player: 'p1' | 'p2', selectedText: string) => {
    if (isRoundResolving || matchWinner || !currentCard) return;

    if (player === 'p1' && isLockedP1) return;
    if (player === 'p2' && isLockedP2) return;

    const isCorrect = selectedText.trim().toLowerCase() === currentCard.targetText.trim().toLowerCase();
    const elapsedMs = Date.now() - cardStartTimeRef.current;

    if (isCorrect) {
      // WINNER of this round!
      setIsRoundResolving(true);
      setRoundWinner(player);
      setReactionDiffMs(elapsedMs);
      sound.playCorrect();
      sound.hapticFeedback('success');

      // Fair scoring per Epic C1 / §7
      const fairPts = scoreCard(1.0, pPred, true);
      const baseAdded = Math.max(1, Math.round(fairPts / 10));

      if (player === 'p1') {
        const streak = p1Streak + 1;
        setP1Streak(streak);
        setP2Streak(0);
        const added = streak >= 2 ? baseAdded + 1 : baseAdded;
        const newScore = p1Score + added;
        setP1Score(newScore);

        feedbackDirector.triggerScoreGained({
          points: added * 10,
          combo: streak,
          label: `${settings.player1Name}`
        });

        if (newScore >= settings.winningScore) {
          setMatchWinner('p1');
          sound.playVictory();
          return;
        }
      } else {
        const streak = p2Streak + 1;
        setP2Streak(streak);
        setP1Streak(0);
        const added = streak >= 2 ? baseAdded + 1 : baseAdded;
        const newScore = p2Score + added;
        setP2Score(newScore);

        feedbackDirector.triggerScoreGained({
          points: added * 10,
          combo: streak,
          label: `${settings.player2Name}`
        });

        if (newScore >= settings.winningScore) {
          setMatchWinner('p2');
          sound.playVictory();
          return;
        }
      }

      // Next card after 1.2s celebration
      roundTimerRef.current = window.setTimeout(() => {
        setCardIndex(prev => prev + 1);
      }, 1300);

    } else {
      // WRONG: Lockout penalty for this player!
      sound.playElimination();
      sound.hapticFeedback('error');
      recordMistake(currentCard, selectedText, 'duel');
      if (player === 'p1') {
        setIsLockedP1(true);
        setTimeout(() => setIsLockedP1(false), 1400);
      } else {
        setIsLockedP2(true);
        setTimeout(() => setIsLockedP2(false), 1400);
      }
    }
  };

  // Sabotage shock trigger
  const handleTriggerSabotage = (byPlayer: 'p1' | 'p2') => {
    if (!settings.sabotageEnabled || isRoundResolving || matchWinner) return;
    sound.playPowerUp();

    if (byPlayer === 'p1' && !p1SabotageUsed) {
      setP1SabotageUsed(true);
      setP2Dizzy(true);
      setTimeout(() => setP2Dizzy(false), 1200);
    } else if (byPlayer === 'p2' && !p2SabotageUsed) {
      setP2SabotageUsed(true);
      setP1Dizzy(true);
      setTimeout(() => setP1Dizzy(false), 1200);
    }
  };

  // Cleanup pending round timeout on unmount
  useEffect(() => {
    return () => {
      if (roundTimerRef.current) clearTimeout(roundTimerRef.current);
    };
  }, []);

  // A finished duel counts for the daily quest and streak (no words are credited: two people play)
  useEffect(() => {
    if (matchWinner) recordCompletedRound({ score: 0, mode: 'duel' });
  }, [matchWinner]);

  // Rematch
  const handleRematch = () => {
    sound.playStartGame();
    if (roundTimerRef.current) {
      clearTimeout(roundTimerRef.current);
      roundTimerRef.current = null;
    }
    setP1Score(0);
    setP2Score(0);
    setP1Streak(0);
    setP2Streak(0);
    setP1SabotageUsed(false);
    setP2SabotageUsed(false);
    setMatchWinner(null);
    setRoundWinner(null);
    setIsRoundResolving(false);
    setCardIndex(prev => prev + 1);
  };

  // Calculate Tug-of-War percentage (50% is center)
  const scoreDiff = p1Score - p2Score;
  const maxScore = settings.winningScore;
  const tugOfWarPercent = Math.max(10, Math.min(90, 50 + (scoreDiff / maxScore) * 40));

  if (!currentCard) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-4 p-6 text-center font-ui" dir={isRTL ? 'rtl' : 'ltr'}>
        <p className="font-bold text-sm text-[var(--mute)]">
          {tx(isRTL, 'کارت‌های کافی برای این زبان یافت نشد.', 'No cards found.')}
        </p>
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onExit();
          }}
          className="px-5 py-2.5 rounded-xl bg-[var(--lapis)] text-[var(--on-lapis)] text-xs font-extrabold cursor-pointer shadow-xs active:scale-95 transition-all"
        >
          {t.backToMenu || (tx(isRTL, 'بازگشت به منو', 'Back to Menu'))}
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md sm:max-w-lg md:max-w-xl mx-auto h-full max-h-[100dvh] min-h-0 flex-1 flex flex-col justify-between overflow-hidden bg-[var(--bg)] text-[var(--ink)] font-ui select-none relative">
      
      {/* ======================================================== */}
      {/* 1. TOP ZONE: PLAYER 2 (Red) */}
      {/* ======================================================== */}
      <div 
        className={`w-full flex-1 min-h-0 p-2.5 sm:p-3 flex flex-col justify-between transition-transform duration-300 ${isFaceToFace ? 'rotate-180' : ''} ${
          isLockedP2 ? 'bg-red-500/10' : ''
        }`}
      >
        {/* P2 Header & Score Bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#E0533C] text-white text-xs font-black flex items-center justify-center shrink-0 shadow-xs">
              #{uiDigits(isRTL, 2)}
            </div>
            <div>
              <span className="text-xs sm:text-sm font-black text-[#E0533C] flex items-center gap-1">
                {settings.player2Name}
                {p2Streak >= 2 && (
                  <span className="text-[10px] font-black text-amber-500 bg-amber-500/15 px-1.5 py-0.5 rounded-full flex items-center gap-0.5 animate-pulse">
                    <Flame size={12} /> {uiDigits(isRTL, p2Streak)}x
                  </span>
                )}
              </span>
              <span className="text-[10px] text-[var(--mute)] font-bold">
                {txt(isRTL, 'امتیاز: {2} از {3}', 'Score: {0} / {1}', [p2Score, settings.winningScore, toPersianDigits(p2Score), toPersianDigits(settings.winningScore)])}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* P2 Lockout Indicator */}
            {isLockedP2 && (
              <span className="text-[11px] font-black text-rose-500 bg-rose-500/15 px-2 py-0.5 rounded-full flex items-center gap-1 animate-bounce">
                <Lock size={11} />
                <span>{tx(isRTL, 'قفل اشتباه!', 'Locked!')}</span>
              </span>
            )}
          </div>
        </div>

        {/* P2 4 Reflex Buttons */}
        <div className="grid grid-cols-2 gap-2 mt-auto">
          {roundChoices.map((choice, idx) => {
            const isWinnerChoice = roundWinner === 'p2' && choice.trim().toLowerCase() === currentCard.targetText.trim().toLowerCase();
            const isChoiceRtl = isRtlLang(currentCard.targetLanguage || settings.targetLanguage);
            return (
              <button
                key={`p2-choice-${idx}-${choice}`}
                type="button"
                dir={isChoiceRtl ? 'rtl' : 'ltr'}
                disabled={isLockedP2 || isRoundResolving}
                onClick={() => handlePlayerAnswer('p2', choice)}
                className={`min-h-[46px] py-2 sm:py-2.5 px-2.5 rounded-2xl border text-[11px] sm:text-xs font-extrabold leading-snug transition-all active:scale-95 cursor-pointer shadow-sm text-center flex items-center justify-center line-clamp-2 break-words whitespace-normal ${
                  isWinnerChoice
                    ? '!bg-emerald-500 !text-white !border-emerald-600 scale-102 ring-4 ring-emerald-500/30'
                    : 'bg-[var(--panel)] hover:bg-[var(--bg)] text-[var(--ink)] border-[var(--line)] hover:border-[#E0533C]'
                }`}
              >
                <span className="line-clamp-2 break-words">{choice}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ======================================================== */}
      {/* 2. MIDDLE ARENA: Tug-of-War Bar, Question & Stop Game ONLY */}
      {/* ======================================================== */}
      <div className="w-full shrink-0 bg-[var(--panel)] border-y-2 border-[var(--line)] p-2 sm:p-2.5 flex flex-col justify-between shadow-md relative z-10">
        
        {/* Dynamic Tug-of-War Gauge */}
        <div className="w-full h-2 rounded-full bg-[var(--line)] overflow-hidden relative mb-1">
          <div 
            className="absolute top-0 bottom-0 bg-gradient-to-r from-[var(--lapis)] via-[var(--teal)] to-[var(--vermilion)] transition-all duration-500 rounded-full"
            style={{ 
              left: 0,
              width: `${tugOfWarPercent}%`
            }}
          />
          {/* Tug-of-War Marker */}
          <div 
            className="absolute top-0 bottom-0 w-2.5 bg-white border border-black/30 rounded-full shadow-md -translate-x-1/2 transition-all duration-500"
            style={{ left: `${tugOfWarPercent}%` }}
          />
        </div>

        {/* Middle Information Plate: Face-to-Face Toggle + Question + Stop Game Button */}
        <div className="flex items-center justify-between px-1 gap-2 flex-1">
          <button
            type="button"
            data-testid="duel-face-to-face-toggle"
            aria-pressed={isFaceToFace}
            onClick={() => {
              sound.playToggle();
              setIsFaceToFace(v => !v);
            }}
            title={tx(isRTL, 'حالت رو در رو (چرخش ۱۸۰ درجه)', 'Face-to-Face Mode (180° flip)')}
            aria-label={tx(isRTL, 'حالت رو در رو', 'Face-to-Face Mode')}
            className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-all active:scale-95 cursor-pointer shrink-0 ${
              isFaceToFace
                ? 'bg-[var(--lapis-soft)] border-[var(--lapis)]/40 text-[var(--lapis-on-soft)]'
                : 'bg-[var(--bg)] border-[var(--line)] text-[var(--mute)] hover:text-[var(--ink)]'
            }`}
          >
            <RotateCcw size={15} />
          </button>

          {/* Central Prompt Word + Adaptive Indicator (Epic B1 / C1) */}
          <div className="text-center px-2 min-w-0 flex-1 flex flex-col items-center justify-center">
            {isFaceToFace && (
              <div
                data-testid="duel-mirrored-prompt"
                className="rotate-180 text-xs sm:text-sm font-black text-[var(--ink)]/85 leading-tight line-clamp-1 break-words mb-0.5 select-none"
              >
                {currentCard.translation}
              </div>
            )}
            <div
              className={`mb-0.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black border transition-all ${
                cardIndicator === 'review'
                  ? 'bg-emerald-500/15 border-emerald-400 text-emerald-800 dark:text-emerald-300'
                  : cardIndicator === 'challenge'
                    ? 'bg-amber-500/15 border-amber-400 text-amber-800 dark:text-amber-300'
                    : 'bg-blue-500/15 border-blue-400 text-blue-800 dark:text-blue-300'
              }`}
              aria-label={
                cardIndicator === 'review'
                  ? (tx(isRTL, 'کارت مرور دوئل', 'Duel review card'))
                  : cardIndicator === 'challenge'
                    ? (tx(isRTL, 'کارت چالش دوئل', 'Duel challenge card'))
                    : (tx(isRTL, 'کارت متعادل دوئل', 'Duel balanced card'))
              }
            >
              <span>{cardIndicator === 'review' ? (tx(isRTL, '🌱 مرور', '🌱 Review')) : cardIndicator === 'challenge' ? (tx(isRTL, '🔥 چالش', '🔥 Challenge')) : (tx(isRTL, '⚖️ متعادل', '⚖️ Balanced'))}</span>
            </div>
            <h2 className="text-sm sm:text-lg font-black text-[var(--ink)] leading-snug tracking-tight line-clamp-2 break-words">
              {currentCard.translation}
            </h2>
          </div>

          {/* Right Action: Stop Game Only */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setShowExitModal(true);
            }}
            className="w-9 h-9 rounded-xl bg-[var(--bg)] border border-[var(--line)] hover:bg-[var(--lapis-soft)] text-[var(--lapis)] flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-2xs"
            title={t.pause || (tx(isRTL, 'توقف بازی', 'Pause Game'))}
            aria-label={t.pause || (tx(isRTL, 'توقف بازی', 'Pause Game'))}
          >
            <Pause size={16} />
          </button>
        </div>

        {/* Reaction Diff Notification Banner */}
        {roundWinner && reactionDiffMs && (
          <div className="absolute inset-0 bg-black/80 flex items-center justify-center gap-1.5 text-white text-xs font-black animate-fade-in z-20">
            <Zap size={14} className="text-[var(--saffron)]" />
            <span>
              {roundWinner === 'p1' ? settings.player1Name : settings.player2Name}{' '}
              {txt(isRTL, 'در {1} ثانیه زودتر پاسخ داد!', 'was faster in {0}s!', [(reactionDiffMs / 1000).toFixed(2), toPersianDigits((reactionDiffMs / 1000).toFixed(2))])}
            </span>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* 3. BOTTOM ZONE: PLAYER 1 (Blue) */}
      {/* ======================================================== */}
      <div 
        className={`w-full flex-1 min-h-0 p-2.5 sm:p-3 flex flex-col justify-between transition-transform duration-300 ${
          isLockedP1 ? 'bg-blue-500/10' : ''
        }`}
      >
        {/* P1 4 Reflex Buttons */}
        <div className="grid grid-cols-2 gap-2 mb-auto">
          {roundChoices.map((choice, idx) => {
            const isWinnerChoice = roundWinner === 'p1' && choice.trim().toLowerCase() === currentCard.targetText.trim().toLowerCase();
            const isChoiceRtl = isRtlLang(currentCard.targetLanguage || settings.targetLanguage);
            return (
              <button
                key={`p1-choice-${idx}-${choice}`}
                type="button"
                dir={isChoiceRtl ? 'rtl' : 'ltr'}
                disabled={isLockedP1 || isRoundResolving}
                onClick={() => handlePlayerAnswer('p1', choice)}
                className={`min-h-[46px] py-2 sm:py-2.5 px-2.5 rounded-2xl border text-[11px] sm:text-xs font-extrabold leading-snug transition-all active:scale-95 cursor-pointer shadow-sm text-center flex items-center justify-center line-clamp-2 break-words whitespace-normal ${
                  isWinnerChoice
                    ? '!bg-emerald-500 !text-white !border-emerald-600 scale-102 ring-4 ring-emerald-500/30'
                    : 'bg-[var(--panel)] hover:bg-[var(--bg)] text-[var(--ink)] border-[var(--line)] hover:border-[#2347C5]'
                }`}
              >
                <span className="line-clamp-2 break-words">{choice}</span>
              </button>
            );
          })}
        </div>

        {/* P1 Header & Score Bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#2347C5] text-white text-xs font-black flex items-center justify-center shrink-0 shadow-xs">
              #{uiDigits(isRTL, 1)}
            </div>
            <div>
              <span className="text-xs sm:text-sm font-black text-[#2347C5] flex items-center gap-1">
                {settings.player1Name}
                {p1Streak >= 2 && (
                  <span className="text-[10px] font-black text-amber-500 bg-amber-500/15 px-1.5 py-0.5 rounded-full flex items-center gap-0.5 animate-pulse">
                    <Flame size={12} /> {uiDigits(isRTL, p1Streak)}x
                  </span>
                )}
              </span>
              <span className="text-[10px] text-[var(--mute)] font-bold">
                {txt(isRTL, 'امتیاز: {2} از {3}', 'Score: {0} / {1}', [p1Score, settings.winningScore, toPersianDigits(p1Score), toPersianDigits(settings.winningScore)])}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* P1 Lockout Indicator */}
            {isLockedP1 && (
              <span className="text-[11px] font-black text-rose-500 bg-rose-500/15 px-2 py-0.5 rounded-full flex items-center gap-1 animate-bounce">
                <Lock size={11} />
                <span>{tx(isRTL, 'قفل اشتباه!', 'Locked!')}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 4. MATCH WINNER VICTORY PODIUM MODAL */}
      {/* ======================================================== */}
      {matchWinner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm bg-[var(--panel)] border border-[var(--line)] rounded-[28px] p-6 text-center text-[var(--ink)] space-y-4 shadow-2xl">
            <div className="w-16 h-16 rounded-3xl bg-[var(--saffron)] text-[#15204A] flex items-center justify-center mx-auto shadow-lg animate-bounce">
              <Trophy size={36} />
            </div>

            <div>
              <span className="text-xs font-black text-[var(--mute)] uppercase tracking-wider block mb-1">
                {isRTL ? 'پیروزی در دوئل سرعتی! (قهرمان دوئل)' : (t.duelChampion || 'Speed Duel Champion!')}
              </span>
              <h2 className="text-2xl font-black">
                {matchWinner === 'p1' ? settings.player1Name : settings.player2Name}
              </h2>
              <div className="mt-2 flex items-center justify-center gap-2">
                <Crown size={24} className="text-[var(--saffron)]" />
              </div>
            </div>

            {/* Match Final Scores */}
            <div className="grid grid-cols-2 gap-3 py-2 bg-[var(--bg)] p-3 rounded-2xl border border-[var(--line)]">
              <div className="text-center">
                <span className="text-[11px] font-bold text-[#2347C5] block">{settings.player1Name}</span>
                <span className="text-xl font-black">
                  {uiDigits(isRTL, p1Score)} {t.pointsUnit || (tx(isRTL, 'امتیاز', 'PTS'))}
                </span>
              </div>
              <div className="text-center">
                <span className="text-[11px] font-bold text-[#E0533C] block">{settings.player2Name}</span>
                <span className="text-xl font-black">
                  {uiDigits(isRTL, p2Score)} {t.pointsUnit || (tx(isRTL, 'امتیاز', 'PTS'))}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={handleRematch}
                className="w-full min-h-[48px] py-3 rounded-xl bg-gradient-to-r from-[#2347C5] to-[#E0533C] text-white font-black text-sm flex items-center justify-center gap-2 shadow-md active:scale-98 transition-transform cursor-pointer"
              >
                <RotateCcw size={16} />
                <span>{t.rematchBtn || (tx(isRTL, 'مسابقه مجدد', 'Rematch'))}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onExit();
                }}
                className="w-full min-h-[44px] py-2.5 rounded-xl border border-[var(--line)] text-xs font-bold text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer"
              >
                {t.backToMenu || (tx(isRTL, 'بازگشت به منو', 'Back to Menu'))}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 5. STOP / PAUSE GAME MODAL */}
      {/* ======================================================== */}
      {showExitModal && (
        <ExitConfirmModal
          isOpen={true}
          isRTL={isRTL}
          onCancel={() => setShowExitModal(false)}
          onOpenHelp={() => {
            setShowExitModal(false);
            setShowTutorial(true);
          }}
          onExitHome={() => {
            setShowExitModal(false);
            if (onExitHome) onExitHome();
            else onExit();
          }}
          onExitSetup={() => {
            setShowExitModal(false);
            if (onExitSetup) onExitSetup();
            else onExit();
          }}
        />
      )}

      {/* ======================================================== */}
      {/* 6. BRIEF HOW-TO-PLAY GUIDE OVERLAY ("خلاصه و مختصر و مفید") */}
      {/* ======================================================== */}
      {showTutorial && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xs animate-fade-in font-ui"
          dir={((isRTL ? 'rtl' : 'ltr'))}
          onClick={() => {
            localStorage.setItem('dor_duel_tutorial_seen', 'true');
            setShowTutorial(false);
          }}
        >
          <div 
            className="w-full max-w-sm bg-[var(--panel)] border-2 border-[var(--turq)]/50 rounded-[24px] p-5 shadow-2xl text-[var(--ink)] space-y-4 text-start relative overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center gap-2.5 pb-2 border-b border-[var(--line)]">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#2347C5] to-[#E0533C] text-white flex items-center justify-center shadow-md shrink-0">
                <Gamepad2 size={22} className="animate-pulse" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-black text-[var(--ink)]">
                  {tx(isRTL, 'راهنمای سریع دوئل سرعتی', '1v1 Duel Quick Guide')}
                </h3>
                <span className="text-[11px] font-bold text-[var(--mute)]">
                  {tx(isRTL, 'خلاصه و مفید در ۴ نکته', 'Concise 4-step rules')}
                </span>
              </div>
            </div>

            {/* Concise Bullet Rules */}
            <div className="space-y-2.5 text-xs">
              <div className="flex items-start gap-2.5 p-2 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-500/20">
                <Zap size={16} className="text-blue-500 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[var(--ink)] block">{tx(isRTL, 'سریع‌ترین رفلکس:', 'Fastest Reflex Wins:')}</strong>
                  <span className="text-[var(--mute)] text-[11px]">
                    {tx(isRTL, 'هر دو به کلمه یا جمله وسط صفحه نگاه کنید؛ هرکس زودتر گزینه درست رو لمس کنه امتیاز می‌گیره!', 'Look at the center word together; tap the correct match first to claim the point!')}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-500/20">
                <Lock size={16} className="text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[var(--ink)] block">{tx(isRTL, 'جریمه خطای لمس:', 'Mistake Penalty:')}</strong>
                  <span className="text-[var(--mute)] text-[11px]">
                    {tx(isRTL, 'لمس گزینه غلط باعث قفل و فریز شدن ۱.۴ ثانیه‌ای شما میشه، پس با دقت انتخاب کن!', 'Wrong tap locks you out for 1.4 seconds. Accuracy matters!')}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-500/20">
                <Trophy size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[var(--ink)] block">{tx(isRTL, 'هدف مسابقه:', 'Victory Goal:')}</strong>
                  <span className="text-[var(--mute)] text-[11px]">
                    {txt(isRTL, 'هرکس زودتر به امتیاز {0} برسه برنده کاپ طلایی دوئل میشه!', 'First player to reach {0} points wins the championship!', [settings.winningScore])}
                  </span>
                </div>
              </div>
            </div>

            {/* Action CTA */}
            <button
              type="button"
              onClick={() => {
                sound.playStartGame();
                localStorage.setItem('dor_duel_tutorial_seen', 'true');
                setShowTutorial(false);
              }}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#2347C5] to-[#E0533C] text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg active:scale-98 transition-transform cursor-pointer"
            >
              <Check size={16} />
              <span>{tx(isRTL, 'فهمیدم! بزن بریم مسابقه', "Got it! Let's Duel")}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DuelScreen;
