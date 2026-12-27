import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, Volume1, Square, Eye, EyeOff, CheckCircle2, Layers, BookOpen, ArrowRight, ArrowLeft } from 'lucide-react';
import { getStoriesForLevel, type ShortStory, type StoryLang } from '../src/data/shortStoriesData';
import { tx, uiDigits } from '../i18n/runtime';
import { isRtlLang } from '../ui';
import { sound } from '../soundManager';
import { loadManifest } from './CardImage';
import { resolveCardImageUrl } from '../contentStore';
import { ResilientImg } from '../src/visual/ArtImage';
import QuickFeedbackPrompt from './QuickFeedbackPrompt';
import { trackEvent } from '../src/services/telemetryService';
import {
  enrollDictionaryItemInLeitner,
  getMasteryMap,
  type MasteryMap,
} from '../src/services/dictionaryMasteryService';

interface Props {
  target: StoryLang;
  native: StoryLang;
  isRTL: boolean;
  levelFilter: string;
}

export default function ShortStoriesView({ target, native, isRTL, levelFilter }: Props) {
  const stories = useMemo(() => getStoriesForLevel(levelFilter), [levelFilter]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showAllTranslations, setShowAllTranslations] = useState(false);
  const [revealedIdx, setRevealedIdx] = useState<Record<number, boolean>>({});
  const [playingIdx, setPlayingIdx] = useState<number | null>(null);
  const [isPlayingFull, setIsPlayingFull] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [mastery, setMastery] = useState<MasteryMap>(() => getMasteryMap());
  const [storyImages, setStoryImages] = useState<Record<string, string>>({});
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const playbackCancelRef = useRef(false);

  // Automatically pick up Canva illustrations for stories as soon as they appear in manifest.json
  useEffect(() => {
    let alive = true;
    loadManifest()
      .then((m) => {
        if (!alive) return;
        const out: Record<string, string> = {};
        for (const [k, v] of Object.entries(m)) {
          if (k.startsWith('story_')) out[k] = resolveCardImageUrl(v.file);
        }
        setStoryImages(out);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const activeStory: ShortStory | null = useMemo(() => {
    if (!selectedId) return null;
    return stories.find((s) => s.id === selectedId) || null;
  }, [selectedId, stories]);

  // Stop audio cleanly on unmount or when switching story/level
  useEffect(() => {
    playbackCancelRef.current = true;
    sound.stopSpeech();
    setPlayingIdx(null);
    setIsPlayingFull(false);
    setRevealedIdx({});
    setSelectedAnswer(null);
    return () => {
      playbackCancelRef.current = true;
      sound.stopSpeech();
    };
  }, [selectedId, levelFilter, target]);

  const stopAudio = () => {
    playbackCancelRef.current = true;
    sound.stopSpeech();
    setPlayingIdx(null);
    setIsPlayingFull(false);
  };

  const playSentence = (idx: number, text: string, slow: boolean) => {
    playbackCancelRef.current = true;
    sound.stopSpeech();
    setIsPlayingFull(false);
    setPlayingIdx(idx);
    const done = () => setPlayingIdx((curr) => (curr === idx ? null : curr));
    if (slow) {
      sound.speakSlow(text, target, { onEnd: done });
    } else {
      sound.speakNative(text, target, { onEnd: done });
    }
  };

  const playFullStory = (story: ShortStory, slow: boolean) => {
    playbackCancelRef.current = false;
    sound.stopSpeech();
    setIsPlayingFull(true);

    const runIndex = (idx: number) => {
      if (playbackCancelRef.current || idx >= story.sentences.length) {
        setPlayingIdx(null);
        setIsPlayingFull(false);
        return;
      }
      setPlayingIdx(idx);
      const text = story.sentences[idx][target];
      const next = () => {
        if (playbackCancelRef.current) return;
        window.setTimeout(() => runIndex(idx + 1), slow ? 420 : 240);
      };
      if (slow) {
        sound.speakSlow(text, target, { onEnd: next });
      } else {
        sound.speakNative(text, target, { onEnd: next });
      }
    };

    runIndex(0);
  };

  const addKeywordToLeitner = (story: ShortStory, kw: ShortStory['keyWords'][number]) => {
    sound.playSuccess();
    const key = `story_kw_${kw.id}`;
    enrollDictionaryItemInLeitner({
      key,
      conceptId: key,
      targetText: kw[target],
      translation: kw[native],
      targetLanguage: target,
      nativeLanguage: native,
      category: `STORY_${story.level}`,
    });
    setMastery(getMasteryMap());
  };

  // ======================== STORY READER VIEW ========================
  if (activeStory) {
    const isTargetRtl = isRtlLang(target as any);
    const isNativeRtl = isRtlLang(native as any);
    const q = activeStory.question;
    const isCorrect = selectedAnswer !== null && selectedAnswer === q.correctIndex;

    return (
      <div className="space-y-3 pb-4" data-testid={`story-reader-${activeStory.id}`}>
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            data-testid="story-back-list"
            onClick={() => {
              sound.playClick();
              stopAudio();
              setSelectedId(null);
            }}
            className="min-h-[36px] px-3 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-xs font-black text-[var(--ink)] flex items-center gap-1.5 cursor-pointer active:scale-95"
          >
            {isRTL ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
            <span>{tx(isRTL, 'فهرست داستان‌ها', 'All Stories')}</span>
          </button>

          <button
            type="button"
            data-testid="story-toggle-translations"
            onClick={() => {
              sound.playToggle();
              setShowAllTranslations((v) => !v);
            }}
            className="min-h-[36px] px-3 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-xs font-black text-[var(--ink)] flex items-center gap-1.5 cursor-pointer active:scale-95"
          >
            {showAllTranslations ? <EyeOff size={14} /> : <Eye size={14} />}
            <span>{showAllTranslations ? tx(isRTL, 'مخفی کردن ترجمه', 'Hide translations') : tx(isRTL, 'نمایش همه ترجمه‌ها', 'Show all translations')}</span>
          </button>
        </div>

        {/* Story Header + Full Playback Controls */}
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4 space-y-3 text-start">
          {storyImages[activeStory.id] && !failedImages[activeStory.id] && (
            <div className="w-full overflow-hidden rounded-xl bg-[var(--bg)]" style={{ aspectRatio: '3 / 2' }}>
              <ResilientImg
                src={storyImages[activeStory.id]}
                alt={activeStory.title[target]}
                loading="eager"
                decoding="async"
                onFail={() => setFailedImages((prev) => ({ ...prev, [activeStory.id]: true }))}
                className="block w-full h-full object-cover"
              />
            </div>
          )}
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full bg-[var(--turq-soft)] text-[var(--turq)] text-[11px] font-black" dir="ltr">
                  {activeStory.level}
                </span>
                <span className="text-[11px] font-bold text-[var(--mute)]">
                  {tx(isRTL, activeStory.topic.fa, activeStory.topic.en)}
                </span>
                <span className="text-[11px] font-bold text-[var(--mute)]">
                  • {tx(isRTL, `${uiDigits(isRTL, activeStory.readMinutes)} دقیقه`, `${activeStory.readMinutes} min`)}
                </span>
              </div>
              <h2 className="text-lg font-black text-[var(--ink)] leading-snug" dir={isTargetRtl ? 'rtl' : 'ltr'}>
                {activeStory.title[target]}
              </h2>
              <p className="text-xs font-bold text-[var(--mute)]" dir={isNativeRtl ? 'rtl' : 'ltr'}>
                {activeStory.title[native]}
              </p>
            </div>
            <span className="text-4xl leading-none shrink-0 select-none" aria-hidden="true">{activeStory.emoji}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {isPlayingFull ? (
              <button
                type="button"
                data-testid="story-stop-full"
                onClick={stopAudio}
                className="min-h-[38px] px-4 rounded-xl bg-rose-600 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Square size={13} />
                <span>{tx(isRTL, 'توقف پخش', 'Stop')}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  data-testid="story-play-full-normal"
                  onClick={() => playFullStory(activeStory, false)}
                  className="min-h-[38px] px-3.5 rounded-xl bg-[var(--lapis)] text-[var(--on-lapis)] text-xs font-black flex items-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <Volume2 size={14} />
                  <span>{tx(isRTL, 'شنیدن کل داستان (عادی)', 'Listen Full (Normal)')}</span>
                </button>
                <button
                  type="button"
                  data-testid="story-play-full-slow"
                  onClick={() => playFullStory(activeStory, true)}
                  className="min-h-[38px] px-3.5 rounded-xl bg-[var(--bg)] border border-[var(--turq)]/50 text-[var(--ink)] text-xs font-black flex items-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <Volume1 size={14} className="text-[var(--turq)]" />
                  <span>{tx(isRTL, 'شنیدن شمرده', 'Listen Slowly')}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Sentence-by-sentence Reader */}
        <div className="space-y-2">
          {activeStory.sentences.map((s, idx) => {
            const isActive = playingIdx === idx;
            const showTr = showAllTranslations || Boolean(revealedIdx[idx]);
            return (
              <div
                key={idx}
                data-testid={`story-sentence-${idx}`}
                className={`rounded-2xl border p-3.5 transition-all ${
                  isActive
                    ? 'border-[var(--lapis)] bg-[var(--lapis-soft)]/50 shadow-xs'
                    : 'border-[var(--line)] bg-[var(--panel)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div
                    onClick={() => setRevealedIdx((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                    className="min-w-0 flex-1 space-y-1.5 cursor-pointer text-start"
                  >
                    <p
                      className="text-sm sm:text-base font-black text-[var(--ink)] leading-relaxed"
                      dir={isTargetRtl ? 'rtl' : 'ltr'}
                      lang={target}
                    >
                      {s[target]}
                    </p>
                    {showTr ? (
                      <p
                        className="text-xs font-bold text-[var(--mute)] leading-relaxed"
                        dir={isNativeRtl ? 'rtl' : 'ltr'}
                        lang={native}
                      >
                        {s[native]}
                      </p>
                    ) : (
                      <span className="inline-block text-[11px] font-bold text-[var(--lapis)]/80">
                        {tx(isRTL, 'برای دیدن ترجمه بزن', 'Tap to reveal translation')}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => playSentence(idx, s[target], false)}
                      aria-label={tx(isRTL, 'پخش عادی جمله', 'Play sentence normal')}
                      className="min-w-[34px] min-h-[34px] px-2 rounded-xl bg-[var(--lapis)] text-[var(--on-lapis)] text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                    >
                      <Volume2 size={13} />
                      <span className="hidden sm:inline">{tx(isRTL, 'عادی', 'Normal')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => playSentence(idx, s[target], true)}
                      aria-label={tx(isRTL, 'پخش شمرده جمله', 'Play sentence slowly')}
                      className="min-w-[34px] min-h-[34px] px-2 rounded-xl bg-[var(--bg)] border border-[var(--turq)]/45 text-[var(--ink)] text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                    >
                      <Volume1 size={13} className="text-[var(--turq)]" />
                      <span className="hidden sm:inline">{tx(isRTL, 'شمرده', 'Slow')}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Key Vocabulary Chips */}
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-3.5 space-y-2.5 text-start">
          <div className="text-xs font-black text-[var(--ink)]">
            {tx(isRTL, 'واژه‌های کلیدی این داستان', 'Key Words from This Story')}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {activeStory.keyWords.map((kw) => {
              const inLeitner = Boolean(mastery[`story_kw_${kw.id}`]?.addedToLeitner);
              return (
                <div
                  key={kw.id}
                  className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-black text-[var(--ink)] truncate" dir={isTargetRtl ? 'rtl' : 'ltr'}>
                      {kw[target]}
                    </div>
                    <div className="text-[11px] font-bold text-[var(--mute)] truncate" dir={isNativeRtl ? 'rtl' : 'ltr'}>
                      {kw[native]}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => sound.speakSlow(kw[target], target)}
                      aria-label={tx(isRTL, 'تلفظ شمرده واژه', 'Pronounce word slowly')}
                      className="w-8 h-8 rounded-lg bg-[var(--lapis-soft)] text-[var(--lapis)] flex items-center justify-center cursor-pointer active:scale-95"
                    >
                      <Volume2 size={13} />
                    </button>
                    <button
                      type="button"
                      disabled={inLeitner}
                      onClick={() => addKeywordToLeitner(activeStory, kw)}
                      title={tx(isRTL, 'افزودن به لایتنر', 'Add to Leitner')}
                      className={`h-8 px-2 rounded-lg border text-[10px] font-black flex items-center gap-0.5 cursor-pointer ${
                        inLeitner
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 cursor-default'
                          : 'bg-[var(--panel)] border-[var(--line)] text-[var(--ink)]'
                      }`}
                    >
                      <Layers size={11} />
                      <span>{inLeitner ? '✓' : '+'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Comprehension Check */}
        <div className="rounded-2xl border border-[var(--turq)]/40 bg-[var(--turq-soft)]/35 p-4 space-y-2.5 text-start" data-testid="story-comprehension">
          <div className="text-xs font-black text-[var(--turq)]">
            {tx(isRTL, 'پرسش درک مطلب کوتاه', 'Quick Comprehension Check')}
          </div>
          <div className="text-sm font-black text-[var(--ink)]" dir={isNativeRtl ? 'rtl' : 'ltr'}>
            {q.prompt[native]}
          </div>
          <div className="space-y-1.5">
            {q.options.map((opt, idx) => {
              const picked = selectedAnswer === idx;
              const right = idx === q.correctIndex;
              let style = 'border-[var(--line)] bg-[var(--panel)] text-[var(--ink)] hover:border-[var(--lapis)]';
              if (selectedAnswer !== null) {
                if (right) style = 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200';
                else if (picked) style = 'border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-200';
              }
              return (
                <button
                  key={idx}
                  type="button"
                  data-testid={`story-q-opt-${idx}`}
                  onClick={() => {
                    setSelectedAnswer(idx);
                    if (idx === q.correctIndex) {
                      sound.playCorrect();
                      trackEvent('story_complete', {
                        screen: 'SHORT_STORY',
                        targetLang: target,
                        cefrLevel: activeStory.level,
                        meta: { storyId: activeStory.id, correct: true },
                      });
                    } else {
                      sound.playClick();
                    }
                  }}
                  className={`w-full min-h-[40px] px-3 py-2 rounded-xl border text-xs font-black text-start flex items-center justify-between gap-2 cursor-pointer transition-all ${style}`}
                >
                  <span dir={isNativeRtl ? 'rtl' : 'ltr'}>{opt[native]}</span>
                  {selectedAnswer !== null && right && <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />}
                </button>
              );
            })}
          </div>
          {selectedAnswer !== null && (
            <div className={`text-xs font-black pt-1 ${isCorrect ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-300'}`}>
              {isCorrect
                ? tx(isRTL, 'آفرین! داستان را کامل متوجه شدی 🎉', 'Great job! You understood the story 🎉')
                : tx(isRTL, 'دوباره جمله‌های بالا را ببین و گزینهٔ درست را امتحان کن.', 'Check the sentences above and try again.')}
            </div>
          )}
        </div>

        <QuickFeedbackPrompt
          context={`story:${activeStory.id}`}
          isRTL={isRTL}
          targetLang={target}
          cefrLevel={activeStory.level}
          titleFa="این داستان چطور بود؟ بازخوردت کمک می‌کنه داستان‌های بهتری بسازیم"
          titleEn="How was this story? Your feedback helps us craft better ones"
        />
      </div>
    );
  }

  // ======================== STORY LIST VIEW ========================
  return (
    <div className="space-y-3 pb-4" data-testid="short-stories-list">
      <div className="rounded-2xl bg-[var(--lapis-soft)]/50 border border-[var(--lapis)]/25 p-3 text-start space-y-1">
        <div className="text-xs sm:text-sm font-black text-[var(--ink)] flex items-center gap-1.5">
          <BookOpen size={15} className="text-[var(--lapis)]" />
          <span>
            {levelFilter === 'all'
              ? tx(isRTL, 'داستان‌های کوتاه سطح‌بندی‌شده (A0 تا C1)', 'CEFR-Leveled Short Stories (A0 to C1)')
              : tx(isRTL, `داستان‌های کوتاه سطح ${levelFilter}`, `Short Stories — Level ${levelFilter}`)}
          </span>
        </div>
        <p className="text-[11px] font-medium text-[var(--mute)] leading-relaxed">
          {tx(
            isRTL,
            'هر داستان را جمله به جمله با تلفظ عادی و شمرده بشنو، روی هر جمله بزن تا ترجمه‌اش باز شود و واژه‌های تازه را به لایتنر اضافه کن.',
            'Listen sentence by sentence at normal or slow speed, tap any line to reveal its translation, and save new words to Leitner.'
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="list">
        {stories.map((story) => (
          <button
            key={story.id}
            type="button"
            role="listitem"
            data-testid={`story-card-${story.id}`}
            onClick={() => {
              sound.playClick();
              trackEvent('story_open', {
                screen: 'SHORT_STORY',
                targetLang: target,
                cefrLevel: story.level,
                meta: { storyId: story.id },
              });
              setSelectedId(story.id);
            }}
            className="w-full rounded-2xl border border-[var(--line)] bg-[var(--panel)] hover:border-[var(--lapis)]/60 p-4 text-start flex flex-col justify-between gap-3 cursor-pointer active:scale-[0.99] transition-all shadow-xs"
          >
            {storyImages[story.id] && !failedImages[story.id] && (
              <div className="w-full overflow-hidden rounded-xl bg-[var(--bg)]" style={{ aspectRatio: '3 / 2' }}>
                <ResilientImg
                  src={storyImages[story.id]}
                  alt={story.title[target]}
                  loading="lazy"
                  decoding="async"
                  onFail={() => setFailedImages((prev) => ({ ...prev, [story.id]: true }))}
                  className="block w-full h-full object-cover"
                />
              </div>
            )}
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2 py-0.5 rounded-full bg-[var(--turq-soft)] text-[var(--turq)] text-[10px] font-black" dir="ltr">
                    {story.level}
                  </span>
                  <span className="text-[11px] font-bold text-[var(--mute)]">
                    {tx(isRTL, story.topic.fa, story.topic.en)}
                  </span>
                </div>
                <div className="text-base font-black text-[var(--ink)] leading-snug" dir={isRtlLang(target as any) ? 'rtl' : 'ltr'}>
                  {story.title[target]}
                </div>
                <div className="text-xs font-bold text-[var(--mute)] leading-snug" dir={isRtlLang(native as any) ? 'rtl' : 'ltr'}>
                  {story.title[native]}
                </div>
              </div>
              <span className="text-3xl leading-none shrink-0 select-none" aria-hidden="true">{story.emoji}</span>
            </div>

            <div className="text-xs text-[var(--mute)] font-medium line-clamp-2 leading-relaxed" dir={isRtlLang(target as any) ? 'rtl' : 'ltr'}>
              {story.sentences[0][target]} {story.sentences[1]?.[target]}
            </div>

            <div className="flex items-center justify-between pt-1 border-t border-[var(--line)]/70 text-[11px] font-black text-[var(--lapis)]">
              <span>
                {tx(
                  isRTL,
                  `${uiDigits(isRTL, story.sentences.length)} جمله • ${uiDigits(isRTL, story.readMinutes)} دقیقه`,
                  `${story.sentences.length} sentences • ${story.readMinutes} min`
                )}
              </span>
              <span>{tx(isRTL, 'خواندن داستان ←', 'Read story →')}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
