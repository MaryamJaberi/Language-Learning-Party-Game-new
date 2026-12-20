import React, { useEffect, useMemo, useRef, useState } from 'react';
import { loadManifest } from '../components/CardImage';
import { resolveCardImageUrl } from '../contentStore';
import { ArrowLeft, ArrowRight, Volume2, BookOpenText, Check, Sparkles, Shuffle, Layers } from 'lucide-react';
import LexThumb from '../src/visual/LexThumb';
import ArtThumb, { artHasVisual } from '../src/visual/ArtThumb';
import { ResilientImg } from '../src/visual/ArtImage';
import { useArt } from '../src/visual/ArtScene';
import { LEXICON, type LexEntry } from '../src/visual/lexicon';
import { tx, txt, uiDigits } from '../i18n/runtime';
import { isRtlLang } from '../ui';
import { sound } from '../soundManager';
import SentencePictures from '../components/SentencePictures';
import { getA0AlphabetCards } from '../utils/a0AlphabetDeck';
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
  const [mode, setMode] = useState<'words' | 'sentences' | 'dialogues'>('words');
  const [dictLevel, setDictLevel] = useState<'all' | 'A0' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1'>('all');
  const [images, setImages] = useState<Record<string, string>>({});
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [mastery, setMastery] = useState<MasteryMap>(() => getMasteryMap());
  const [shuffleNonce, setShuffleNonce] = useState(0);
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

  /** Alternating normal (1.0) / slow (0.68) pronunciation on every tap — no popup modal. */
  const speakAlternating = (entry: LexEntry) => {
    const key = `d_${entry.id}`;
    const playSlow = Boolean(slowNextRef.current[key]);
    slowNextRef.current[key] = !playSlow;
    setLastSpeedByKey((prev) => ({ ...prev, [key]: playSlow ? 'slow' : 'normal' }));
    sound.speak(entry[target], target, { force: true, rate: playSlow ? 0.68 : 1.0 });
  };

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
    <label className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--mute)]">
      <span>{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as DictLang)}
        className="min-h-[36px] rounded-xl border border-[var(--line)] bg-[var(--panel)] px-2 text-xs font-black text-[var(--ink)] cursor-pointer"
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
                'روی دکمهٔ صدا بزن تا بشنوی (یکی‌درمیان عادی و آهسته). واژه‌ها را «بلدم» یا «جدید» نشانه‌گذاری کن.',
                'Tap the audio button to hear (alternates normal & slow). Mark words Known or New for smart practice.'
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

        <div className="inline-flex rounded-xl border border-[var(--line)] bg-[var(--panel)] p-0.5" role="tablist" aria-label={tx(isRTL, 'بخش دیکشنری', 'Dictionary section')}>
          {([
            ['words', 'واژه‌ها', 'Words'],
            ['sentences', 'جمله‌ها', 'Sentences'],
            ['dialogues', 'گفت‌وگوها', 'Dialogues'],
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

        {mode !== 'words' ? (
          <SentencePictures kind={mode} target={target} native={native} isRTL={isRTL} language={language} levelFilter={dictLevel} />
        ) : (
          <>
            {dictLevel === 'A0' && (
              <div data-testid="dict-a0-alphabet" className="space-y-2 pb-1">
                <div className="text-xs font-black text-[var(--turq)] flex items-center gap-1.5">
                  <span>{tx(isRTL, 'الفبا و آواهای پایه (سطح A0) — لمس کن تا بشنوی', 'Alphabet & Sounds (Level A0) — Tap to listen')}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {getA0AlphabetCards(target as any, native as any, 26).map((card) => (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => sound.speak(card.targetText, target, { force: true, rate: 0.72 })}
                      className="p-3 rounded-2xl bg-[var(--panel)] border border-[var(--turq)]/35 hover:border-[var(--turq)] text-center space-y-1 shadow-xs cursor-pointer active:scale-95 transition-all"
                    >
                      {card.hint && (
                        <div className="text-2xl leading-none" aria-hidden="true">{card.hint}</div>
                      )}
                      <div className="text-lg font-black text-[var(--lapis)]" dir={isRtlLang(target as any) ? 'rtl' : 'ltr'}>
                        {card.targetText}
                      </div>
                      <div className="text-[11px] font-bold text-[var(--ink)] leading-snug">
                        {card.translation}
                      </div>
                      {card.pronunciation && (
                        <div className="text-[11px] font-extrabold text-[var(--turq)]">
                          {tx(isRTL, `تلفظ: ${card.pronunciation}`, `/${card.pronunciation}/`)}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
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
                          {lastSpeed === 'slow' && <span className="text-[9px] font-black leading-none mt-0.5">0.7x</span>}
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
