import React, { useState } from 'react';
import { MessageSquareHeart, Send, CheckCircle2 } from 'lucide-react';
import { submitProductFeedback } from '../src/services/telemetryService';
import { tx } from '../i18n/runtime';
import { sound } from '../soundManager';

interface Props {
  context: string;
  isRTL: boolean;
  targetLang?: string;
  cefrLevel?: string;
  titleFa?: string;
  titleEn?: string;
}

const RATINGS = [
  { value: 1, emoji: '😕', fa: 'ضعیف', en: 'Poor' },
  { value: 3, emoji: '🙂', fa: 'خوب', en: 'Okay' },
  { value: 5, emoji: '🤩', fa: 'عالی!', en: 'Loved it!' },
];

export default function QuickFeedbackPrompt({
  context,
  isRTL,
  targetLang,
  cefrLevel,
  titleFa = 'این بخش چطور بود؟ بازخوردت کمک می‌کنه بهترش کنیم',
  titleEn = 'How was this? Your feedback helps us improve',
}: Props) {
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async () => {
    if (rating === null) return;
    sound.playSuccess();
    await submitProductFeedback({
      context,
      rating,
      comment,
      targetLang,
      cefrLevel,
    });
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div
        data-testid="quick-feedback-done"
        className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 flex items-center gap-2 text-xs font-black text-emerald-700 dark:text-emerald-300"
      >
        <CheckCircle2 size={15} className="shrink-0" />
        <span>{tx(isRTL, 'ممنون از بازخوردت! روی بهبودهای بعدی اعمال می‌کنیم.', 'Thanks for your feedback! We use it to improve the app.')}</span>
      </div>
    );
  }

  return (
    <div
      data-testid="quick-feedback-prompt"
      className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-3.5 space-y-2.5 text-start"
    >
      <div className="flex items-center gap-1.5 text-xs font-black text-[var(--ink)]">
        <MessageSquareHeart size={14} className="text-[var(--lapis)] shrink-0" />
        <span>{tx(isRTL, titleFa, titleEn)}</span>
      </div>

      <div className="flex items-center gap-2">
        {RATINGS.map((r) => {
          const active = rating === r.value;
          return (
            <button
              key={r.value}
              type="button"
              data-testid={`feedback-rate-${r.value}`}
              onClick={() => {
                sound.playClick();
                setRating(r.value);
              }}
              className={`flex-1 min-h-[36px] px-2.5 rounded-xl border text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                active
                  ? 'bg-[var(--lapis)] border-[var(--lapis)] text-white shadow-xs'
                  : 'bg-[var(--bg)] border-[var(--line)] text-[var(--ink)] hover:border-[var(--lapis)]/50'
              }`}
            >
              <span>{r.emoji}</span>
              <span>{tx(isRTL, r.fa, r.en)}</span>
            </button>
          );
        })}
      </div>

      {rating !== null && (
        <div className="flex items-center gap-2 pt-0.5">
          <input
            type="text"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={300}
            placeholder={tx(isRTL, 'پیشنهاد یا باگی دیدی بنویس (اختیاری)...', 'Any suggestion or bug? (optional)...')}
            className="flex-1 min-h-[36px] px-3 rounded-xl border border-[var(--line)] bg-[var(--bg)] text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--lapis)]"
          />
          <button
            type="button"
            data-testid="feedback-submit-btn"
            onClick={handleSubmit}
            className="min-h-[36px] px-3.5 rounded-xl bg-[var(--turq)] text-white text-xs font-black flex items-center gap-1 cursor-pointer active:scale-95"
          >
            <Send size={13} />
            <span>{tx(isRTL, 'ارسال', 'Send')}</span>
          </button>
        </div>
      )}
    </div>
  );
}
