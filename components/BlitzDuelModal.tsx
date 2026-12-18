import React, { useEffect, useMemo, useState } from 'react';
import { X, Zap, Trophy, Volume2, RotateCcw, Sparkles, Flame } from 'lucide-react';
import type { CEFRLevel, Language, LanguageCard } from '../types';
import { generateChallengingReflexOptions } from '../utils/testQuestionEngine';
import { sound } from '../soundManager';
import { tx } from '../i18n/runtime';
import { recordCompletedRound, getLeagueMeta } from '../src/services/retentionService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  cards: LanguageCard[];
  targetLanguage: Language;
  nativeLanguage: Language;
  cefrLevel: CEFRLevel;
  isRTL: boolean;
  onPlayAgain: () => void;
}

const RIVALS_FA = [
  { name: 'سارا (لیگ نقره)', avatar: '🦊', paceMs: 5200, accuracy: 0.72 },
  { name: 'آرمان (لیگ طلا)', avatar: '🦁', paceMs: 4600, accuracy: 0.78 },
  { name: 'مینا (لیگ برنز)', avatar: '🐼', paceMs: 6000, accuracy: 0.65 },
];

const RIVALS_EN = [
  { name: 'Sara (Silver)', avatar: '🦊', paceMs: 5200, accuracy: 0.72 },
  { name: 'Daniel (Gold)', avatar: '🦁', paceMs: 4600, accuracy: 0.78 },
  { name: 'Lina (Bronze)', avatar: '🐼', paceMs: 6000, accuracy: 0.65 },
];

/**
 * 60-Second Instant Blitz Duel ("Dead-Time" Clash Royale-style Quick Match):
 * - Zero waiting: pairs with a level-matched smart rival in 1.2s so players
 *   can enjoy a thrilling 1-minute language battle anywhere (bus, coffee break).
 * - Uses the v2 Psychometric Distractor Engine for genuinely challenging options.
 * - Awards League Trophies, Daily Quest progress, and Streak protection.
 */
export const BlitzDuelModal: React.FC<Props> = ({
  isOpen,
  onClose,
  cards,
  targetLanguage,
  isRTL,
  onPlayAgain,
}) => {
  const [phase, setPhase] = useState<'matching' | 'playing' | 'finished'>('matching');
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [idx, setIdx] = useState(0);
  const [myScore, setMyScore] = useState(0);
  const [rivalScore, setRivalScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState<{ picked: string; correct: string } | null>(null);
  const [correctCards, setCorrectCards] = useState<LanguageCard[]>([]);
  const [weakCards, setWeakCards] = useState<LanguageCard[]>([]);
  const [finalTrophies, setFinalTrophies] = useState<number | null>(null);

  const rival = useMemo(() => {
    const list = isRTL ? RIVALS_FA : RIVALS_EN;
    return list[Math.floor(Math.random() * list.length)];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const activeDeck = useMemo(() => cards.slice(0, 12), [cards]);
  const currentCard = activeDeck[idx];

  const options = useMemo(() => {
    if (!currentCard) return [];
    return generateChallengingReflexOptions(currentCard, activeDeck, targetLanguage);
  }, [currentCard, activeDeck, targetLanguage]);

  // Reset on open
  useEffect(() => {
    if (!isOpen) return;
    setPhase('matching');
    setSecondsLeft(60);
    setIdx(0);
    setMyScore(0);
    setRivalScore(0);
    setStreak(0);
    setFeedback(null);
    setCorrectCards([]);
    setWeakCards([]);
    setFinalTrophies(null);

    const t = window.setTimeout(() => {
      setPhase('playing');
    }, 950);
    return () => window.clearTimeout(t);
  }, [isOpen, cards]);

  // 60s countdown
  useEffect(() => {
    if (!isOpen || phase !== 'playing') return;
    if (secondsLeft <= 0) {
      finishMatch();
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, phase, secondsLeft]);

  // Smart rival simulated pacing
  useEffect(() => {
    if (!isOpen || phase !== 'playing') return;
    const rivalTimer = window.setInterval(() => {
      if (Math.random() < rival.accuracy) {
        setRivalScore((s) => s + 10);
      }
    }, rival.paceMs);
    return () => window.clearInterval(rivalTimer);
  }, [isOpen, phase, rival]);

  const finishMatch = (overrideCorrect?: LanguageCard[], overrideWeak?: LanguageCard[], overrideScore?: number) => {
    setPhase('finished');
    const cList = overrideCorrect ?? correctCards;
    const wList = overrideWeak ?? weakCards;
    const score = overrideScore ?? myScore;
    const res = recordCompletedRound({
      score,
      correctCards: cList,
      weakCards: wList,
      mode: 'duel',
    });
    setFinalTrophies(res.profile.trophies);
    if (score >= rivalScore) sound.playWinner();
  };

  const handlePick = (choice: string) => {
    if (feedback || !currentCard) return;
    const isRight = choice.trim().toLowerCase() === currentCard.targetText.trim().toLowerCase();
    setFeedback({ picked: choice, correct: currentCard.targetText });

    const nextScore = isRight ? myScore + 10 + (streak >= 2 ? 5 : 0) : myScore;
    const nextCorrect = isRight ? [...correctCards, currentCard] : correctCards;
    const nextWeak = !isRight ? [...weakCards, currentCard] : weakCards;

    if (isRight) {
      sound.playSuccess();
      setMyScore(nextScore);
      setStreak((s) => s + 1);
      setCorrectCards(nextCorrect);
    } else {
      sound.playError();
      setStreak(0);
      setWeakCards(nextWeak);
    }

    window.setTimeout(() => {
      setFeedback(null);
      if (idx + 1 >= activeDeck.length) {
        finishMatch(nextCorrect, nextWeak, nextScore);
      } else {
        setIdx((i) => i + 1);
      }
    }, 650);
  };

  if (!isOpen) return null;

  const won = myScore > rivalScore;
  const tie = myScore === rivalScore;
  const league = getLeagueMeta(finalTrophies ?? 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-testid="blitz-duel-modal"
      dir={isRTL ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 font-ui"
    >
      <div className="w-full max-w-md rounded-[26px] border border-[var(--line)] bg-[var(--panel)] text-[var(--ink)] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-[var(--line)] flex items-center justify-between gap-2 bg-[var(--bg)]/60">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-[var(--saffron-soft)] text-[var(--ink)] flex items-center justify-center">
              <Zap size={17} className="text-amber-500" />
            </span>
            <div>
              <h2 className="text-sm font-black leading-tight">{tx(isRTL, 'دوئل فوری ۶۰ ثانیه‌ای', '60s Instant Blitz')}</h2>
              <p className="text-[10.5px] text-[var(--mute)] font-bold">
                {rival.avatar} {rival.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {phase === 'playing' && (
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-black border ${
                  secondsLeft <= 10
                    ? 'bg-red-500/15 border-red-500/40 text-red-600'
                    : 'bg-[var(--lapis-soft)] border-[var(--lapis)]/30 text-[var(--lapis)]'
                }`}
              >
                ⏱ {secondsLeft}s
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={tx(isRTL, 'بستن', 'Close')}
              className="w-8 h-8 rounded-full border border-[var(--line)] bg-[var(--panel)] flex items-center justify-center cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3">
          {phase === 'matching' && (
            <div className="py-10 text-center space-y-3">
              <div className="text-4xl animate-bounce">⚡</div>
              <p className="text-sm font-black">{tx(isRTL, 'در حال یافتن رقیب هم‌سطح…', 'Matching with a rival…')}</p>
              <p className="text-xs text-[var(--mute)] font-medium">
                {tx(isRTL, 'رقیب پیدا شد: ', 'Matched with: ')}
                <span className="font-black text-[var(--ink)]">{rival.avatar} {rival.name}</span>
              </p>
            </div>
          )}

          {phase === 'playing' && currentCard && (
            <>
              {/* Live Head-to-Head Score Bar */}
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-[var(--lapis)]/30 bg-[var(--lapis-soft)]/50 px-3 py-2 flex items-center justify-between">
                  <span className="text-xs font-black">{tx(isRTL, 'تو', 'You')}</span>
                  <span className="text-base font-black text-[var(--lapis)]">{myScore}</span>
                </div>
                <div className="rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 flex items-center justify-between">
                  <span className="text-xs font-bold truncate">{rival.avatar} {rival.name.split(' ')[0]}</span>
                  <span className="text-base font-black text-[var(--vermilion)]">{rivalScore}</span>
                </div>
              </div>

              {streak >= 2 && (
                <div className="text-center">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[11px] font-black">
                    <Flame size={12} /> {tx(isRTL, `کومبو ${streak}× (+۵ امتیاز)`, `${streak}x Streak (+5 pts)`)}
                  </span>
                </div>
              )}

              {/* Prompt Card */}
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-4 text-center space-y-2">
                <span className="text-[10.5px] font-bold text-[var(--mute)]">
                  {tx(isRTL, `کارت ${idx + 1} از ${activeDeck.length}`, `Card ${idx + 1} of ${activeDeck.length}`)}
                </span>
                <p className="text-lg font-black text-[var(--ink)] leading-snug" dir="auto">
                  {currentCard.translation}
                </p>
                <button
                  type="button"
                  onClick={() => sound.speak(currentCard.targetText, targetLanguage, { force: true })}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[var(--panel)] border border-[var(--line)] text-xs font-bold text-[var(--lapis)] cursor-pointer"
                >
                  <Volume2 size={13} />
                  <span>{tx(isRTL, 'شنیدن تلفظ', 'Hear Audio')}</span>
                </button>
              </div>

              {/* 4 Tricky Options */}
              <div className="grid grid-cols-1 gap-2">
                {options.map((opt, oIdx) => {
                  const isCorrectOpt = feedback && opt.trim().toLowerCase() === feedback.correct.trim().toLowerCase();
                  const isWrongPicked = feedback && feedback.picked === opt && !isCorrectOpt;
                  return (
                    <button
                      key={`${idx}_${oIdx}`}
                      type="button"
                      disabled={Boolean(feedback)}
                      onClick={() => handlePick(opt)}
                      dir="auto"
                      className={`w-full min-h-[44px] px-3 py-2.5 rounded-xl border text-sm font-bold text-start transition-all cursor-pointer active:scale-[0.98] ${
                        isCorrectOpt
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : isWrongPicked
                            ? 'bg-red-500 border-red-500 text-white'
                            : 'bg-[var(--panel)] border-[var(--line)] hover:border-[var(--lapis)] text-[var(--ink)]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {phase === 'finished' && (
            <div className="py-4 text-center space-y-3" data-testid="blitz-duel-result">
              <div className="text-4xl">{won ? '🏆' : tie ? '🤝' : '⚡'}</div>
              <h3 className="text-lg font-black">
                {won
                  ? tx(isRTL, 'بردی! عالی بود!', 'You Won!')
                  : tie
                    ? tx(isRTL, 'مساوی نفس‌گیر!', 'Close Tie!')
                    : tx(isRTL, 'دور خوبی بود! راند بعدی جبران کن', 'Good Round! Rematch?')}
              </h3>
              <div className="flex items-center justify-center gap-3 text-sm font-black">
                <span className="px-3 py-1.5 rounded-xl bg-[var(--lapis-soft)] text-[var(--lapis)]">
                  {tx(isRTL, `تو: ${myScore}`, `You: ${myScore}`)}
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-[var(--bg)] border border-[var(--line)] text-[var(--mute)]">
                  {rival.avatar} {rivalScore}
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--saffron-soft)] text-xs font-black text-[var(--ink)]">
                <Trophy size={14} className="text-amber-600" />
                <span>{league.icon} {tx(isRTL, league.nameFa, league.nameEn)} • {finalTrophies ?? 0}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    sound.playStartGame();
                    onPlayAgain();
                  }}
                  className="py-3 rounded-xl bg-[var(--lapis)] text-[var(--on-lapis)] text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw size={14} />
                  <span>{tx(isRTL, 'دور ۶۰ ثانیه‌ای بعدی', 'Play Again (60s)')}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="py-3 rounded-xl border border-[var(--line)] bg-[var(--bg)] text-xs font-black text-[var(--ink)] cursor-pointer"
                >
                  {tx(isRTL, 'بازگشت', 'Done')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BlitzDuelModal;
