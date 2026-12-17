import React, { useEffect, useMemo, useState } from 'react';
import { loadManifest } from '../components/CardImage';
import { getContentBaseUrl } from '../contentStore';
import { ArrowLeft, ArrowRight, Volume2, Volume1, BookOpenText, X } from 'lucide-react';
import LexThumb from '../src/visual/LexThumb';
import ArtThumb, { artHasVisual } from '../src/visual/ArtThumb';
import { ResilientImg } from '../src/visual/ArtImage';
import { useArt } from '../src/visual/ArtScene';
import { LEXICON, type LexEntry } from '../src/visual/lexicon';
import { tx, txt, uiDigits } from '../i18n/runtime';
import { isRtlLang } from '../ui';
import { sound } from '../soundManager';
import { TrainingWheelText } from '../components/trainingWheels/TrainingWheelText';
import type { LanguageCard } from '../types';
import SentencePictures from '../components/SentencePictures';

/**
 * دیکشنری تصویری: همهٔ واژه‌های دنیای تصویری «دور»، دسته به دسته.
 * هر واژه به زبانی که یاد می‌گیری (بزرگ، با رنگ حرف تعریف) و زبان خودت (کوچک) نشان داده می‌شود؛ لمس کن تا بشنوی.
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

function Word({ entry, lang, uiLanguage }: { entry: LexEntry; lang: DictLang; uiLanguage: string }) {
  const word = entry[lang];
  const { article, text } = splitArticle(word, lang);
  if (!article) return <span>{word}</span>;
  const card = { id: `dict_${lang}_${entry.id}`, targetText: `${article} ${text}`, article, targetLanguage: lang, cefrLevel: 'A1' } as unknown as LanguageCard;
  return <TrainingWheelText card={card} stage={1} uiLanguage={uiLanguage} />;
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
  // «واژه‌ها» (دنیای تصویری) یا «جمله‌ها» (کارت‌های تصویری بازی، در دسته‌های موضوعی بازی)
  const [mode, setMode] = useState<'words' | 'sentences' | 'dialogues'>('words');
  // تصویرهای Canva دیکشنری (d_<id>)؛ تا ساخته نشده‌اند، طرح موقت با کد نشان داده می‌شود
  const [images, setImages] = useState<Record<string, string>>({});
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
<<<<<<< HEAD
=======
  const [selectedEntry, setSelectedEntry] = useState<LexEntry | null>(null);
>>>>>>> feature/unified-ux-design-system
  const art = useArt();
  useEffect(() => {
    let alive = true;
    loadManifest().then((m) => {
      if (!alive) return;
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(m)) if (k.startsWith('d_')) out[k] = getContentBaseUrl() + 'data/card-images/' + v.file;
      setImages(out);
    }).catch(() => {});
    return () => { alive = false; };
  }, []);
  useEffect(() => {
    if (!selectedEntry) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedEntry(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedEntry]);
  const cat = useMemo(() => LEXICON.find((c) => c.id === catId) || LEXICON[0], [catId]);
  const titleKey = (['fa', 'en', 'nl', 'de'].includes(language.split('-')[0]) ? language.split('-')[0] : 'en') as 'fa' | 'en' | 'nl' | 'de';

  const say = (entry: LexEntry) => {
    sound.speak(entry[target], target, { force: true });
  };

  const openCard = (entry: LexEntry) => {
    setSelectedEntry(entry);
    say(entry);
  };

  const LangPick = ({ value, onChange, label }: { value: DictLang; onChange: (l: DictLang) => void; label: string }) => (
    <label className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--mute)]">
      <span>{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as DictLang)}
        className="min-h-[36px] rounded-xl border border-[var(--line)] bg-[var(--panel)] px-2 text-xs font-black text-[var(--ink)] cursor-pointer"
      >
        {LANGS.map((l) => <option key={l} value={l}>{tx(isRTL, LANG_LABEL[l].fa, LANG_LABEL[l].en)}</option>)}
      </select>
    </label>
  );

  return (
    <div className="min-h-[100dvh] bg-[var(--bg)] text-[var(--ink)]" dir={isRTL ? 'rtl' : 'ltr'} data-testid="picture-dictionary">
      <div className="max-w-3xl mx-auto px-3 pt-3 pb-24 space-y-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => { sound.playClick(); onExit(); }}
            aria-label={tx(isRTL, 'بازگشت', 'Back')}
            className="w-10 h-10 rounded-xl border border-[var(--line)] bg-[var(--panel)] flex items-center justify-center cursor-pointer"
          >
            {isRTL ? <ArrowRight size={18} /> : <ArrowLeft size={18} />}
          </button>
          <div className="w-9 h-9 rounded-xl bg-[var(--lapis-soft)] text-[var(--lapis)] flex items-center justify-center"><BookOpenText size={18} /></div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-black leading-tight">{tx(isRTL, 'دیکشنری تصویری', 'Picture dictionary')}</h1>
            <p className="text-[11px] text-[var(--mute)] font-medium leading-snug">{tx(isRTL, 'هر واژه یک تصویر از دنیای فامیل «دور». لمس کن تا تلفظش را بشنوی.', 'Every word has a picture from the Dour family’s world. Tap to hear it.')}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <LangPick value={target} onChange={(l) => { setTarget(l); if (l === native) setNative(l === 'fa' ? 'en' : 'fa'); }} label={tx(isRTL, 'یاد می‌گیرم:', 'Learning:')} />
          <LangPick value={native} onChange={(l) => { setNative(l); if (l === target) setTarget(l === 'en' ? 'nl' : 'en'); }} label={tx(isRTL, 'زبان من:', 'My language:')} />
        </div>

        {isRequestedTargetUnsupported && (
          <div
            data-testid="dict-unsupported-lang-banner"
            className="px-3 py-2 rounded-xl bg-[var(--saffron-soft)] border border-[var(--saffron)]/40 text-xs font-bold text-[var(--ink)]"
          >
            {tx(
              isRTL,
              'دیکشنری تصویری فعلاً برای فارسی، انگلیسی، هلندی و آلمانی آماده است؛ زبان‌های دیگر به‌زودی اضافه می‌شوند.',
              'Picture Dictionary currently covers Persian, English, Dutch, and German; more languages are coming soon.'
            )}
          </div>
        )}

        <div className="inline-flex rounded-xl border border-[var(--line)] bg-[var(--panel)] p-0.5" role="tablist" aria-label={tx(isRTL, 'بخش دیکشنری', 'Dictionary section')}>
          {([['words', 'واژه‌ها', 'Words'], ['sentences', 'جمله‌ها', 'Sentences'], ['dialogues', 'گفت‌وگوها', 'Dialogues']] as const).map(([k, fa, en]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={mode === k}
              data-testid={`dict-mode-${k}`}
              onClick={() => { sound.playClick(); setMode(k); }}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-black cursor-pointer ${mode === k ? 'bg-[var(--lapis)] text-white' : 'text-[var(--ink)]'}`}
            >
              {tx(isRTL, fa, en)}
            </button>
          ))}
        </div>

        {mode !== 'words' ? (
          <SentencePictures kind={mode} target={target} native={native} isRTL={isRTL} language={language} />
        ) : (<>
        <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1" role="tablist">
          {LEXICON.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={c.id === catId}
              onClick={() => { sound.playClick(); setCatId(c.id); }}
              className={`shrink-0 min-h-[36px] px-3 rounded-xl border text-xs font-black cursor-pointer transition-colors ${
                c.id === catId ? 'bg-[var(--lapis)] border-[var(--lapis)] text-white' : 'bg-[var(--panel)] border-[var(--line)] text-[var(--ink)]'
              }`}
            >
              {c.title[titleKey]} <span className="opacity-70">{uiDigits(isRTL, c.entries.length)}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2" role="list" aria-label={txt(isRTL, '{0} واژه', '{0} words', [cat.entries.length])}>
          {cat.entries.map((entry) => {
            const imgKey = `d_${entry.id}`;
            const imgSrc = !failedImages[imgKey] ? images[imgKey] : undefined;
            return (
              <button
                key={entry.id}
                type="button"
                role="listitem"
                onClick={() => openCard(entry)}
                className="group rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-1.5 text-center cursor-pointer active:scale-[0.97] transition-transform"
                data-testid={`dict-${entry.id}`}
              >
                <div className="w-full overflow-hidden rounded-xl bg-[var(--bg)]" style={{ aspectRatio: '1 / 1' }}>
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
                <div className="mt-1 text-sm font-black leading-tight" dir={isRtlLang(target as any) ? 'rtl' : 'ltr'} lang={target}>
                  <Word entry={entry} lang={target} uiLanguage={language} />
                </div>
                <div className="text-[11px] text-[var(--mute)] font-medium leading-tight" dir={isRtlLang(native as any) ? 'rtl' : 'ltr'} lang={native}>{entry[native]}</div>
                <Volume2 size={12} className="mx-auto mt-0.5 text-[var(--mute)] opacity-60 group-hover:opacity-100" aria-hidden="true" />
              </button>
            );
          })}
        </div>
        </>)}
      </div>

      {/* Enlarged Picture Dictionary Card Preview Modal (Tap any word card to open & listen) */}
      {selectedEntry && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="dict-card-modal"
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#0E1530]/65 backdrop-blur-sm animate-fade-in"
          onClick={() => setSelectedEntry(null)}
        >
          <div
            className="w-full max-w-xs sm:max-w-sm bg-[var(--panel)] border border-[var(--line)] rounded-[24px] p-4 shadow-2xl text-center space-y-3 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedEntry(null)}
              aria-label={tx(isRTL, 'بستن', 'Close')}
              className="absolute top-3 rtl:left-3 ltr:right-3 w-10 h-10 rounded-full bg-[var(--bg)] hover:bg-[var(--line)] border border-[var(--line)] text-[var(--mute)] hover:text-[var(--ink)] flex items-center justify-center cursor-pointer z-10"
            >
              <X size={18} />
            </button>

            <div className="w-full max-w-[240px] mx-auto overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--bg)]" style={{ aspectRatio: '1 / 1' }}>
              {images[`d_${selectedEntry.id}`] && !failedImages[`d_${selectedEntry.id}`] ? (
                <img
                  src={images[`d_${selectedEntry.id}`]}
                  alt={selectedEntry[target]}
                  onError={() => setFailedImages((prev) => ({ ...prev, [`d_${selectedEntry.id}`]: true }))}
                  className="block w-full h-full object-cover"
                  style={{ objectPosition: '50% 35%' }}
                />
              ) : art && artHasVisual(art, selectedEntry.visual) ? (
                <ArtThumb visual={selectedEntry.visual} art={art} title={selectedEntry[target]} className="block w-full h-full" />
              ) : (
                <LexThumb visual={selectedEntry.visual} title={selectedEntry[target]} className="block w-full h-full" />
              )}
            </div>

            <div className="space-y-1">
              <div className="text-2xl font-black text-[var(--ink)]" dir={target === 'fa' ? 'rtl' : 'ltr'} lang={target}>
                <Word entry={selectedEntry} lang={target} uiLanguage={language} />
              </div>
              <div className="text-sm font-bold text-[var(--mute)]" dir={native === 'fa' ? 'rtl' : 'ltr'} lang={native}>
                {selectedEntry[native]}
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => say(selectedEntry)}
                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[var(--lapis)] text-[var(--on-lapis)] font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all"
              >
                <Volume2 size={16} />
                <span>{tx(isRTL, 'پخش تلفظ', 'Listen')}</span>
              </button>
              <button
                type="button"
                onClick={() => sound.speakSlow(selectedEntry[target], target)}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)] font-extrabold text-xs flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all"
              >
                <Volume1 size={16} className="text-[var(--turq)]" />
                <span>0.7x</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
