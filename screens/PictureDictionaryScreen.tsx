import React, { useEffect, useMemo, useRef, useState } from 'react';
import CardImage, { loadManifest } from '../components/CardImage';
import { resolveCardImageUrl } from '../contentStore';
import { loadDecksIfNeeded } from '../phraseBank';
import { ArrowLeft, ArrowRight, Volume2, Volume1, BookOpenText, Check, Sparkles, Shuffle, Layers } from 'lucide-react';
import LexThumb from '../src/visual/LexThumb';
import ArtThumb, { artHasVisual } from '../src/visual/ArtThumb';
import { ResilientImg } from '../src/visual/ArtImage';
import { useArt } from '../src/visual/ArtScene';
import { LEXICON, type LexEntry } from '../src/visual/lexicon';
import { tx, txt, uiDigits } from '../i18n/runtime';
import { isRtlLang } from '../ui';
import { sound } from '../soundManager';
import SentencePictures from '../components/SentencePictures';
import ShortStoriesView from '../components/ShortStoriesView';
import { getA0LetterGroups } from '../utils/a0AlphabetDeck';
import { getUniqueCardsForSession } from '../contentEngine';
import type { CEFRLevel, Language, LanguageCard } from '../types';
import {
  enrollDictionaryItemInLeitner,
  getMasteryMap,
  orderDictionaryItems,
  recordDictionaryShown,
  setItemMastery,
  type MasteryMap,
} from '../src/services/dictionaryMasteryService';

/**
 * دیکشنری تصویری: همهٔ واژه‌های دنیای تصویری «دور»، دسته به دسته.
 * - بدون پاپ‌آپ: روی دکمهٔ صدا (یا خود کارت) بزن تا مستقیم تلفظ پخش شود.
 * - پخش یکی‌درمیان: بار اول با سرعت معمولی، بار دوم آهسته (0.7x) و یکی‌درمیان همین‌طور.
 * - نشانه‌گذاری یادگیری: «بلدم ✓» و «جدید ★» (متصل به الگوریتم بازی + افزودن یک‌لمسی به لایتنر).
 * - چیدمان تازه در هر بازدید: با الگوریتم ضدتکرار و شافل هوشمند هر بار ترتیب تازه نشان می‌دهد.
 */
const LANGS = ['fa', 'en', 'nl', 'de'] as const;
type DictLang = (typeof LANGS)[number];
const LANG_LABEL: Record<DictLang, { fa: string; en: string }> = {
  fa: { fa: 'فارسی', en: 'Persian' },
  en: { fa: 'انگلیسی', en: 'English' },
  nl: { fa: 'هلندی', en: 'Dutch' },
  de: { fa: 'آلمانی', en: 'German' },
};

const toDictLang = (l: string | undefined, fallback: DictLang): DictLang => {
  const base = (l || '').split('-')[0] as DictLang;
  return (LANGS as readonly string[]).includes(base) ? base : fallback;
};

/** «de opa» → حرف تعریف جدا، تا رنگ جنس دستوری روی آن بنشیند */
function splitArticle(word: string, lang: DictLang): { article?: string; text: string } {
  const m = lang === 'nl' ? word.match(/^(de|het) (.+)$/) : lang === 'de' ? word.match(/^(der|die|das) (.+)$/) : null;
  return m ? { article: m[1], text: m[2] } : { text: word };
}

/** رنگ حرف تعریف بدون آیکون لوزی/مربع تا چیدمان کارت تمیز بماند: de/der آبی، het/die قرمز، das سبز */
const ARTICLE_COLOR: Record<string, string> = {
  de: 'text-blue-600 dark:text-blue-400',
  het: 'text-red-600 dark:text-red-400',
  der: 'text-blue-600 dark:text-blue-400',
  die: 'text-red-600 dark:text-red-400',
  das: 'text-emerald-600 dark:text-emerald-400',
};

function Word({ entry, lang }: { entry: LexEntry; lang: DictLang }) {
  const word = entry[lang];
  const { article, text } = splitArticle(word, lang);
  if (!article) return <span>{word}</span>;
  const colorClass = ARTICLE_COLOR[article.toLowerCase()] || '';
  return (
    <span className={colorClass}>
      <span>{article}</span> <span>{text}</span>
    </span>
  );
}

interface Props {
  language: string;
  isRTL: boolean;
  targetLanguage?: string;
  nativeLanguage?: string;
  onExit: () => void;
}

export default function PictureDictionaryScreen({ language, isRTL, targetLanguage, nativeLanguage, onExit }: Props) {
  const defaultNativeFallback: DictLang = isRTL ? 'fa' : 'en';
  const requestedTargetBase = (targetLanguage || '').split('-')[0];
  const isRequestedTargetUnsupported = Boolean(requestedTargetBase) && !(LANGS as readonly string[]).includes(requestedTargetBase);
  const [target, setTarget] = useState<DictLang>(toDictLang(targetLanguage, 'en'));
  const [native, setNative] = useState<DictLang>(() => {
    const resolvedTarget = toDictLang(targetLanguage, 'en');
    const n = toDictLang(nativeLanguage || language, defaultNativeFallback);
    return n === resolvedTarget ? (n === 'fa' ? 'en' : 'fa') : n;
  });
  const [catId, setCatId] = useState(LEXICON[0].id);
  const [mode, setMode] = useState<'words' | 'sentences' | 'dialogues' | 'stories'>('words');
  const [dictLevel, setDictLevel] = useState<'all' | 'A0' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1'>('all');
  const [images, setImages] = useState<Record<string, string>>({});
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [mastery, setMastery] = useState<MasteryMap>(() => getMasteryMap());
  const [shuffleNonce, setShuffleNonce] = useState(0);
  const [decksReady, setDecksReady] = useState(0);
  // Tracks the last spoken speed per card so UI can briefly show 0.7x when playing slow
  const [lastSpeedByKey, setLastSpeedByKey] = useState<Record<string, 'normal' | 'slow'>>({});
  const slowNextRef = useRef<Record<string, boolean>>({});
  const art = useArt();

  useEffect(() => {
    let alive = true;
    loadManifest()
      .then((m) => {
        if (!alive) return;
        const out: Record<string, string> = {};
        for (const [k, v] of Object.entries(m)) if (k.startsWith('d_')) out[k] = resolveCardImageUrl(v.file);
        setImages(out);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const pending = loadDecksIfNeeded([target, native, 'en']);
    if (pending) {
      pending.then(() => { if (alive) setDecksReady((n) => n + 1); }).catch(() => {});
    }
    return () => { alive = false; };
  }, [target, native]);

  const cat = useMemo(() => LEXICON.find((c) => c.id === catId) || LEXICON[0], [catId]);
  const titleKey = (['fa', 'en', 'nl', 'de'].includes(language.split('-')[0]) ? language.split('-')[0] : 'en') as 'fa' | 'en' | 'nl' | 'de';

  // Fresh anti-repetition & mastery-aware randomized ordering on every category visit or shuffle tap
  const orderedEntries = useMemo(() => {
    return orderDictionaryItems<LexEntry>(
      cat.entries,
      (e) => `d_${e.id}`,
      (e) => e[target]
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat, target, shuffleNonce]);

  useEffect(() => {
    if (mode !== 'words') return;
    recordDictionaryShown(orderedEntries.slice(0, 8).map((e) => `d_${e.id}`));
  }, [mode, orderedEntries]);

  /** Alternating normal (1.0) / slow articulated (0.45) pronunciation on every tap — no popup modal. */
  const speakAlternating = (entry: LexEntry) => {
    const key = `d_${entry.id}`;
    const playSlow = Boolean(slowNextRef.current[key]);
    slowNextRef.current[key] = !playSlow;
    setLastSpeedByKey((prev) => ({ ...prev, [key]: playSlow ? 'slow' : 'normal' }));
    if (playSlow) {
      sound.speakSlow(entry[target], target);
    } else {
      sound.speakNative(entry[target], target);
    }
  };

  // Real CEFR-level-filtered vocabulary & expressions when a specific level (A1..C1) is selected
  const levelFilteredCards = useMemo<LanguageCard[]>(() => {
    if (dictLevel === 'all' || dictLevel === 'A0') return [];
    const cards = getUniqueCardsForSession(
      target as Language,
      native as Language,
      dictLevel as CEFRLevel,
      [],
      48,
      false
    );
    const ordered = orderDictionaryItems<LanguageCard>(
      cards,
      (c) => `lvl_${dictLevel}_${c.id}`,
      (c) => c.targetText
    );
    // In Words tab, prioritize shorter vocabulary & idioms before long multi-clause sentences
    return [...ordered].sort((a, b) => {
      const aWords = (a.targetText || '').trim().split(/\s+/).length;
      const bWords = (b.targetText || '').trim().split(/\s+/).length;
      const aShort = aWords <= 5 ? 0 : 1;
      const bShort = bWords <= 5 ? 0 : 1;
      return aShort - bShort;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dictLevel, target, native, shuffleNonce, decksReady]);

  const toggleKnown = (entry: LexEntry) => {
    sound.playClick();
    const key = `d_${entry.id}`;
    const next = mastery[key]?.status === 'known' ? null : 'known';
    setMastery(setItemMastery(key, next, { text: entry[target] }));
  };

  const toggleNew = (entry: LexEntry) => {
    sound.playClick();
    const key = `d_${entry.id}`;
    const next = mastery[key]?.status === 'new' ? null : 'new';
    setMastery(setItemMastery(key, next, { text: entry[target] }));
  };

  const addToLeitner = (entry: LexEntry) => {
    sound.playSuccess();
    const key = `d_${entry.id}`;
    enrollDictionaryItemInLeitner({
      key,
      conceptId: key,
      targetText: entry[target],
      translation: entry[native],
      targetLanguage: target,
      nativeLanguage: native,
      category: `DICT_${cat.id.toUpperCase()}`,
    });
    setMastery(getMasteryMap());
  };

  const LangPick = ({ value, onChange, label }: { value: DictLang; onChange: (l: DictLang) => void; label: string }) => (
    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--mute)]">
      <span>{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as DictLang)}
        className="h-9 rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-0 text-xs font-black text-[var(--ink)] cursor-pointer align-middle"
      >
        {LANGS.map((l) => (
          <option key={l} value={l}>
            {tx(isRTL, LANG_LABEL[l].fa, LANG_LABEL[l].en)}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="min-h-[100dvh] bg-[var(--bg)] text-[var(--ink)]" dir={isRTL ? 'rtl' : 'ltr'} data-testid="picture-dictionary">
      <div className="max-w-4xl mx-auto px-3 pt-3 pb-24 space-y-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onExit();
            }}
            aria-label={tx(isRTL, 'بازگشت', 'Back')}
            className="w-10 h-10 rounded-xl border border-[var(--line)] bg-[var(--panel)] flex items-center justify-center cursor-pointer"
          >
            {isRTL ? <ArrowRight size={18} /> : <ArrowLeft size={18} />}
          </button>
          <div className="w-9 h-9 rounded-xl bg-[var(--lapis-soft)] text-[var(--lapis)] flex items-center justify-center">
            <BookOpenText size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-base sm:text-lg font-black leading-tight">{tx(isRTL, 'دیکشنری تصویری', 'Picture dictionary')}</h1>
            <p className="text-[11px] text-[var(--mute)] font-medium leading-snug">
              {tx(
                isRTL,
                'تلفظ عادی و شمرده را بشنو و واژه‌ها را «بلدم» یا «جدید» نشانه‌گذاری کن.',
                'Listen at normal or slow speed and mark words Known or New for smart practice.'
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <LangPick
              value={target}
              onChange={(l) => {
                setTarget(l);
                if (l === native) setNative(l === 'fa' ? 'en' : 'fa');
              }}
              label={tx(isRTL, 'یاد می‌گیرم:', 'Learning:')}
            />
            <LangPick
              value={native}
              onChange={(l) => {
                setNative(l);
                if (l === target) setTarget(l === 'en' ? 'nl' : 'en');
              }}
              label={tx(isRTL, 'زبان من:', 'My language:')}
            />
          </div>

          {mode === 'words' && (
            <button
              type="button"
              data-testid="dict-shuffle-btn"
              onClick={() => {
                sound.playClick();
                setShuffleNonce((n) => n + 1);
              }}
              className="min-h-[36px] px-3 rounded-xl border border-[var(--line)] bg-[var(--panel)] hover:bg-[var(--lapis-soft)] text-xs font-black text-[var(--ink)] flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
            >
              <Shuffle size={14} className="text-[var(--lapis)]" />
              <span>{tx(isRTL, 'ترتیب تازه', 'Shuffle')}</span>
            </button>
          )}
        </div>

        {isRequestedTargetUnsupported && (
          <div
            role="status"
            data-testid="dict-unsupported-lang-banner"
            className="rounded-xl border border-[var(--line)] bg-[var(--lapis-soft)]/50 px-3 py-2 text-[11px] font-bold text-[var(--ink)] leading-snug"
          >
            {tx(
              isRTL,
              'دیکشنری تصویری فعلاً برای فارسی، انگلیسی، هلندی و آلمانی آماده است؛ زبان‌های دیگر به‌زودی اضافه می‌شوند.',
              'Picture Dictionary currently covers Persian, English, Dutch, and German; more languages are coming soon.'
            )}
          </div>
        )}

        {/* CEFR Level Filter Strip for Picture Dictionary */}
        <div
          data-testid="dict-level-strip"
          className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5 flex-nowrap"
          role="radiogroup"
          aria-label={tx(isRTL, 'سطح دیکشنری تصویری', 'Picture Dictionary CEFR Level')}
        >
          {(['all', 'A0', 'A1', 'A2', 'B1', 'B2', 'C1'] as const).map((lvl) => {
            const active = dictLevel === lvl;
            return (
              <button
                key={lvl}
                type="button"
                role="radio"
                aria-checked={active}
                data-testid={`dict-level-${lvl}`}
                onClick={() => {
                  sound.playToggle();
                  setDictLevel(lvl);
                }}
                className={`min-h-[34px] px-3 rounded-xl border text-xs font-black shrink-0 cursor-pointer transition-all active:scale-95 ${
                  active
                    ? 'bg-[var(--turq)] border-[var(--turq)] text-white shadow-xs'
                    : 'bg-[var(--panel)] border-[var(--line)] text-[var(--ink)] hover:border-[var(--turq)]/50'
                }`}
              >
                {lvl === 'all' ? tx(isRTL, 'همه سطوح', 'All Levels') : <bdi dir="ltr">{lvl}</bdi>}
              </button>
            );
          })}
        </div>

        <div className="inline-flex flex-wrap rounded-xl border border-[var(--line)] bg-[var(--panel)] p-0.5" role="tablist" aria-label={tx(isRTL, 'بخش دیکشنری', 'Dictionary section')}>
          {([
            ['words', 'واژه‌ها', 'Words'],
            ['sentences', 'جمله‌ها', 'Sentences'],
            ['dialogues', 'گفت‌وگوها', 'Dialogues'],
            ['stories', 'داستان‌ها', 'Stories'],
          ] as const).map(([k, fa, en]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={mode === k}
              data-testid={`dict-mode-${k}`}
              onClick={() => {
                sound.playClick();
                setMode(k);
              }}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-black cursor-pointer ${mode === k ? 'bg-[var(--lapis)] text-white' : 'text-[var(--ink)]'}`}
            >
              {tx(isRTL, fa, en)}
            </button>
          ))}
        </div>

        {mode === 'stories' ? (
          <ShortStoriesView target={target} native={native} isRTL={isRTL} levelFilter={dictLevel} />
        ) : mode !== 'words' ? (
          <SentencePictures kind={mode} target={target} native={native} isRTL={isRTL} language={language} levelFilter={dictLevel} />
        ) : dictLevel === 'A0' ? (
          <div data-testid="dict-a0-alphabet" className="space-y-3 pb-2">
            <div className="rounded-2xl bg-[var(--turq-soft)]/50 border border-[var(--turq)]/35 p-3 text-start space-y-1">
              <div className="text-xs sm:text-sm font-black text-[var(--ink)]">
                {tx(isRTL, 'آموزش گام‌به‌گام الفبا و آواهای پایه (سطح A0)', 'Step-by-Step Alphabet & Phonics (Level A0)')}
              </div>
              <p className="text-[11px] font-medium text-[var(--mute)] leading-relaxed">
                {tx(
                  isRTL,
                  'برای هر حرف چند مثال واقعی با تلفظ‌های متفاوتش آورده‌ایم؛ روی «عادی» یا «شمرده» هر کلمه بزن و تمرین کن.',
                  'Each letter includes multiple real example words and sounds — tap Normal or Slow on any word to practice.'
                )}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {getA0LetterGroups(target as any, native as any).map((group, gIdx) => (
                <div
                  key={group.letter}
                  data-testid={`dict-a0-card-a0_alpha_${target}_${gIdx}`}
                  className="p-3.5 rounded-2xl bg-[var(--panel)] border border-[var(--turq)]/35 shadow-xs flex flex-col gap-2.5 text-start"
                >
                  <div className="flex items-center gap-2.5 pb-1 border-b border-[var(--line)]/70">
                    <div className="w-11 h-11 rounded-2xl bg-[var(--lapis-soft)] text-[var(--lapis)] flex items-center justify-center text-lg font-black shrink-0" dir="ltr">
                      {group.letter}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-black text-[var(--turq)] leading-snug">{group.soundSummary}</div>
                      <div className="text-[11px] font-bold text-[var(--mute)]">
                        {tx(
                          isRTL,
                          `${uiDigits(isRTL, group.examples.length)} مثال برای این حرف`,
                          `${group.examples.length} examples for this letter`
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {group.examples.map((ex) => (
                      <div
                        key={ex.id}
                        data-testid={`dict-a0-ex-${ex.id}`}
                        className="rounded-xl bg-[var(--bg)] border border-[var(--line)]/80 px-2.5 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          {ex.emoji && (
                            <span className="text-xl leading-none shrink-0 select-none" aria-hidden="true">{ex.emoji}</span>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-baseline gap-1.5 flex-wrap">
                              <span className="text-sm font-black text-[var(--ink)]" dir={isRtlLang(target as any) ? 'rtl' : 'ltr'}>
                                {ex.word}
                              </span>
                              <span className="text-[11px] font-bold text-[var(--lapis)]">
                                ({ex.pronunciation})
                              </span>
                            </div>
                            <div className="text-[11px] font-bold text-[var(--mute)] leading-snug">
                              {ex.meaning}
                              {ex.soundGuide !== group.soundSummary && (
                                <span className="text-[var(--turq)]"> · {ex.soundGuide}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => sound.speakNative(ex.word, target)}
                            aria-label={tx(isRTL, `تلفظ عادی ${ex.word}`, `Normal pronunciation of ${ex.word}`)}
                            title={tx(isRTL, 'عادی', 'Normal')}
                            className="min-h-[34px] px-2 rounded-lg bg-[var(--lapis)] text-[var(--on-lapis)] text-[11px] font-black flex items-center gap-1 cursor-pointer active:scale-95"
                          >
                            <Volume2 size={13} />
                            <span>{tx(isRTL, 'عادی', 'Normal')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => sound.speakSlow(ex.word, target)}
                            aria-label={tx(isRTL, `تلفظ شمرده ${ex.word}`, `Slow pronunciation of ${ex.word}`)}
                            title={tx(isRTL, 'شمرده', 'Slow')}
                            className="min-h-[34px] px-2 rounded-lg bg-[var(--panel)] border border-[var(--turq)]/45 text-[var(--ink)] text-[11px] font-black flex items-center gap-1 cursor-pointer active:scale-95"
                          >
                            <Volume1 size={13} className="text-[var(--turq)]" />
                            <span>{tx(isRTL, 'شمرده', 'Slow')}</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : dictLevel !== 'all' ? (
          <div data-testid={`dict-level-cards-${dictLevel}`} className="space-y-3 pb-2">
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="text-xs sm:text-sm font-black text-[var(--ink)]">
                {tx(
                  isRTL,
                  `واژگان و عبارات اختصاصی سطح ${dictLevel} (${uiDigits(isRTL, levelFilteredCards.length)} مورد)`,
                  `Level ${dictLevel} Vocabulary & Phrases (${levelFilteredCards.length} items)`
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 items-start" role="list">
              {levelFilteredCards.map((card) => {
                const key = `lvl_${dictLevel}_${card.id}`;
                const rec = mastery[key];
                const isKnown = rec?.status === 'known';
                const isNew = rec?.status === 'new';
                const inLeitner = Boolean(rec?.addedToLeitner);
                return (
                  <div
                    key={card.id}
                    role="listitem"
                    data-testid={`dict-lvl-card-${card.id}`}
                    className={`rounded-2xl border p-3 flex flex-col gap-2.5 transition-all ${
                      isKnown
                        ? 'border-emerald-400/60 bg-emerald-500/[0.04]'
                        : isNew
                          ? 'border-amber-400/70 bg-amber-500/[0.05]'
                          : 'border-[var(--line)] bg-[var(--panel)]'
                    }`}
                  >
                    <div className="space-y-1 text-start">
                      <CardImage card={card} hideDialogue className="mb-1.5" />
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-[var(--turq-soft)] text-[var(--turq)] text-[10px] font-black" dir="ltr">
                          {card.cefrLevel || dictLevel}
                        </span>
                        {card.topic && (() => {
                          const rawTopic = card.topic.replace(/^CAT_/, '').replace(/^(A1|A2|B1|B2|C1|C2)/i, '').trim().toUpperCase();
                          const TOPIC_FA: Record<string, string> = {
                            SMALLTALK: 'گپ‌وگفت',
                            EVERYDAY: 'روزمره',
                            SHOPPING: 'خرید',
                            WORK: 'کار',
                            TRAVEL: 'سفر',
                            FOOD: 'خوراکی',
                            HEALTH: 'سلامت',
                            SOCIAL: 'اجتماعی',
                            NATURE: 'طبیعت',
                            CITY: 'شهری',
                            FAMILY: 'خانواده',
                            HOME: 'خانه',
                            EMOTIONS: 'احساسات',
                            MONEY: 'پول و بانک',
                            BASIC: 'پایه',
                            BASICS: 'پایه',
                            TIME: 'زمان',
                            MONTHS: 'ماه‌ها',
                            DAYS: 'روزها',
                            NUMBERS: 'اعداد',
                            COLORS: 'رنگ‌ها',
                            LANGUAGE: 'زبان',
                            LEGAL: 'حقوقی',
                            ENVIRONMENT: 'محیط زیست',
                            EDUCATION: 'آموزش',
                            CLOSING: 'جمع‌بندی',
                            NEGOTIATION: 'مذاکره',
                            IDIOM: 'اصطلاح',
                            IDIOMS: 'اصطلاحات',
                            COMPLAINTS: 'شکایات',
                            APPOINTMENTS: 'قرار ملاقات',
                            BUSINESS: 'کسب‌وکار',
                            GREETINGS: 'احوال‌پرسی',
                            RESTAURANT: 'رستوران',
                            TRANSPORT: 'حمل‌ونقل',
                            WEATHER: 'آب‌وهوا',
                            SPORTS: 'ورزش',
                            CULTURE: 'فرهنگ',
                            TECHNOLOGY: 'فناوری',
                            MEDIA: 'رسانه',
                            POLITICS: 'سیاست',
                            OBJECTS: 'اشیا',
                            ANIMALS: 'حیوانات',
                            PLACES: 'مکان‌ها',
                            JOBS: 'شغل‌ها',
                            CLOTHES: 'پوشاک',
                            BODY: 'بدن',
                            HOBBIES: 'سرگرمی',
                            OPINION: 'دیدگاه',
                            FINANCE: 'مالی',
                            ACADEMIC: 'دانشگاهی',
                            SERVICE: 'خدمات',
                            'FOOD & DRINK': 'غذا و نوشیدنی',
                            SCHOOL: 'مدرسه',
                            DRINKS: 'نوشیدنی‌ها',
                            ADJECTIVES: 'صفت‌ها',
                            VERBS: 'فعل‌ها',
                            'SMALL TALK': 'گپ‌وگفت',
                            DIRECTIONS: 'آدرس و مسیر',
                            DAILY: 'روزمره',
                            SPORT: 'ورزش',
                            GENERAL: 'عمومی',
                            TRAVELING: 'سفر',
                          };
                          const cleanFallback = card.topic.replace(/^CAT_/, '').replace(/^(A1|A2|B1|B2|C1|C2)/i, '').trim();
                          const label = isRTL ? (TOPIC_FA[rawTopic] || cleanFallback || 'عمومی') : (cleanFallback || card.topic);
                          return (
                            <span className="text-[10px] font-bold text-[var(--mute)] truncate">
                              {label}
                            </span>
                          );
                        })()}
                      </div>
                      <div className="text-base font-black text-[var(--ink)] leading-snug" dir={isRtlLang(target as any) ? 'rtl' : 'ltr'}>
                        {card.targetText}
                      </div>
                      <div className="text-xs font-bold text-[var(--mute)] leading-snug" dir={isRtlLang(native as any) ? 'rtl' : 'ltr'}>
                        {card.translation}
                      </div>
                      {card.pronunciation && (
                        <div className="text-[11px] font-bold text-[var(--lapis)]">
                          {tx(isRTL, `تلفظ: ${card.pronunciation}`, `/${card.pronunciation}/`)}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => sound.speakNative(card.targetText, target)}
                        className="min-h-[36px] px-2.5 py-1 rounded-xl bg-[var(--lapis)] text-[var(--on-lapis)] text-xs font-black flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all"
                      >
                        <Volume2 size={13} />
                        <span>{tx(isRTL, 'پخش صدا', 'Play')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => sound.speakSlow(card.targetText, target)}
                        className="min-h-[36px] px-2.5 py-1 rounded-xl bg-[var(--bg)] border border-[var(--turq)]/40 text-[var(--ink)] text-xs font-black flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all"
                      >
                        <Volume1 size={13} className="text-[var(--turq)]" />
                        <span>{tx(isRTL, 'شمرده', 'Slow')}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1 pt-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setMastery(setItemMastery(key, isKnown ? null : 'known', { text: card.targetText }));
                        }}
                        className={`flex-1 min-h-[30px] rounded-lg border text-[10.5px] font-black cursor-pointer ${
                          isKnown
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-[var(--bg)] border-[var(--line)] text-[var(--mute)]'
                        }`}
                      >
                        {tx(isRTL, 'بلدم ✓', 'Known ✓')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setMastery(setItemMastery(key, isNew ? null : 'new', { text: card.targetText }));
                        }}
                        className={`flex-1 min-h-[30px] rounded-lg border text-[10.5px] font-black cursor-pointer ${
                          isNew
                            ? 'bg-amber-500 border-amber-500 text-white'
                            : 'bg-[var(--bg)] border-[var(--line)] text-[var(--mute)]'
                        }`}
                      >
                        {tx(isRTL, 'جدید ★', 'New ★')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playSuccess();
                          enrollDictionaryItemInLeitner({
                            key,
                            conceptId: card.id,
                            targetText: card.targetText,
                            translation: card.translation,
                            targetLanguage: target,
                            nativeLanguage: native,
                            category: card.category || `DICT_${dictLevel}`,
                          });
                          setMastery(getMasteryMap());
                        }}
                        className={`min-h-[30px] px-2 rounded-lg border text-[10.5px] font-black cursor-pointer ${
                          inLeitner
                            ? 'bg-[var(--turq)] border-[var(--turq)] text-white'
                            : 'bg-[var(--bg)] border-[var(--line)] text-[var(--mute)]'
                        }`}
                        title={tx(isRTL, 'افزودن به مرور هوشمند', 'Add to Smart Review')}
                      >
                        <Layers size={12} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            <div className="flex gap-1.5 overflow-x-auto scrollbar-none pb-1 -mx-1 px-1" role="tablist">
              {LEXICON.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={c.id === catId}
                  onClick={() => {
                    sound.playClick();
                    setCatId(c.id);
                    setShuffleNonce((n) => n + 1);
                  }}
                  className={`shrink-0 min-h-[36px] px-3 rounded-xl border text-xs font-black cursor-pointer transition-colors ${
                    c.id === catId ? 'bg-[var(--lapis)] border-[var(--lapis)] text-white' : 'bg-[var(--panel)] border-[var(--line)] text-[var(--ink)]'
                  }`}
                >
                  {c.title[titleKey]} <span className="opacity-70">{uiDigits(isRTL, c.entries.length)}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5" role="list" aria-label={txt(isRTL, '{0} واژه', '{0} words', [cat.entries.length])}>
              {orderedEntries.map((entry) => {
                const imgKey = `d_${entry.id}`;
                const imgSrc = !failedImages[imgKey] ? images[imgKey] : undefined;
                const rec = mastery[imgKey];
                const isKnown = rec?.status === 'known';
                const isNew = rec?.status === 'new';
                const inLeitner = Boolean(rec?.addedToLeitner);
                const lastSpeed = lastSpeedByKey[imgKey];

                return (
                  <div
                    key={entry.id}
                    role="listitem"
                    data-testid={`dict-${entry.id}`}
                    className={`rounded-2xl border p-2 flex flex-col justify-between transition-all ${
                      isKnown
                        ? 'border-emerald-400/60 bg-emerald-500/[0.04]'
                        : isNew
                          ? 'border-amber-400/70 bg-amber-500/[0.05]'
                          : 'border-[var(--line)] bg-[var(--panel)]'
                    }`}
                  >
                    <div>
                      <div
                        onClick={() => speakAlternating(entry)}
                        className="w-full overflow-hidden rounded-xl bg-[var(--bg)] cursor-pointer active:scale-[0.98] transition-transform"
                        style={{ aspectRatio: '1 / 1' }}
                      >
                        {imgSrc ? (
                          <ResilientImg
                            src={imgSrc}
                            alt={entry[target]}
                            loading="eager"
                            decoding="async"
                            onFail={() => setFailedImages((prev) => ({ ...prev, [imgKey]: true }))}
                            className="block w-full h-full object-cover"
                            style={{ objectPosition: '50% 35%' }}
                          />
                        ) : art && artHasVisual(art, entry.visual) ? (
                          <ArtThumb visual={entry.visual} art={art} title={entry[target]} className="block w-full h-full" />
                        ) : (
                          <LexThumb visual={entry.visual} title={entry[target]} className="block w-full h-full" />
                        )}
                      </div>

                      {/* Word + Native translation + Inline Audio Button */}
                      <div className="mt-2 flex items-start justify-between gap-1.5">
                        <div className="min-w-0 flex-1 text-start">
                          <div className="text-sm font-black leading-snug break-words" dir={isRtlLang(target as any) ? 'rtl' : 'ltr'} lang={target}>
                            <Word entry={entry} lang={target} />
                          </div>
                          <div className="text-[11px] text-[var(--mute)] font-medium leading-snug break-words" dir={isRtlLang(native as any) ? 'rtl' : 'ltr'} lang={native}>
                            {entry[native]}
                          </div>
                        </div>

                        <button
                          type="button"
                          data-testid={`dict-play-${entry.id}`}
                          onClick={() => speakAlternating(entry)}
                          aria-label={tx(isRTL, 'پخش تلفظ (عادی / آهسته)', 'Play audio (normal / slow)')}
                          title={tx(isRTL, 'بار اول عادی، بار دوم آهسته (0.7x)', 'Alternates normal and slow (0.7x)')}
                          className={`shrink-0 min-w-[36px] min-h-[36px] px-2 rounded-xl border flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-all ${
                            lastSpeed === 'slow'
                              ? 'bg-[var(--turq-soft)] border-[var(--turq)]/50 text-[var(--turq)]'
                              : 'bg-[var(--lapis-soft)] border-[var(--lapis)]/30 text-[var(--lapis)]'
                          }`}
                        >
                          <Volume2 size={15} />
                          {lastSpeed === 'slow' && <span className="text-[9px] font-black leading-none mt-0.5">0.5x</span>}
                        </button>
                      </div>
                    </div>

                    {/* Inline Mastery & Leitner Controls */}
                    <div className="mt-2 pt-1.5 border-t border-[var(--line)]/70 flex items-center gap-1">
                      <button
                        type="button"
                        data-testid={`dict-known-${entry.id}`}
                        aria-pressed={isKnown}
                        onClick={() => toggleKnown(entry)}
                        className={`flex-1 min-h-[28px] px-1.5 rounded-lg border text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all ${
                          isKnown
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-[var(--bg)] border-[var(--line)] text-[var(--mute)] hover:text-emerald-700'
                        }`}
                      >
                        <Check size={11} />
                        <span>{tx(isRTL, 'بلدم', 'Known')}</span>
                      </button>

                      <button
                        type="button"
                        data-testid={`dict-new-${entry.id}`}
                        aria-pressed={isNew}
                        onClick={() => toggleNew(entry)}
                        className={`flex-1 min-h-[28px] px-1.5 rounded-lg border text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all ${
                          isNew
                            ? 'bg-amber-500 border-amber-500 text-white'
                            : 'bg-[var(--bg)] border-[var(--line)] text-[var(--mute)] hover:text-amber-700'
                        }`}
                      >
                        <Sparkles size={11} />
                        <span>{tx(isRTL, 'جدید', 'New')}</span>
                      </button>

                      {isNew && (
                        <button
                          type="button"
                          data-testid={`dict-leitner-${entry.id}`}
                          disabled={inLeitner}
                          onClick={() => addToLeitner(entry)}
                          title={tx(isRTL, 'افزودن به جعبه لایتنر برای مرور', 'Add to Leitner box for review')}
                          className={`min-h-[28px] px-1.5 rounded-lg border text-[10px] font-black flex items-center justify-center gap-0.5 cursor-pointer active:scale-95 transition-all ${
                            inLeitner
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 cursor-default'
                              : 'bg-[var(--lapis-soft)] border-[var(--lapis)]/40 text-[var(--lapis)]'
                          }`}
                        >
                          <Layers size={11} />
                          <span>{inLeitner ? '✓' : '+'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
