import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, Check, Sparkles, Shuffle, Layers } from 'lucide-react';
import { loadManifest, lineText, type DialogueLine } from './CardImage';
import CardScene from './CardScene';
import { ResilientImg } from '../src/visual/ArtImage';
import { fetchContentJSON, resolveCardImageUrl } from '../contentStore';
import { topicCategory, TOPIC_ORDER } from '../src/visual/topicCategories';
import { tUI, isRtlLang } from '../ui';
import { tx, txt, uiDigits } from '../i18n/runtime';
import { sound } from '../soundManager';
import { isCardLevelAllowed } from '../phraseBank';
import { getUniqueCardsForSession } from '../contentEngine';
import type { CEFRLevel, Language } from '../types';
import {
  enrollDictionaryItemInLeitner,
  getMasteryMap,
  isTrueSentenceText,
  normalizeSentenceKey,
  orderDictionaryItems,
  recordDictionaryShown,
  setItemMastery,
  type MasteryMap,
} from '../src/services/dictionaryMasteryService';

/**
 * بخش «جمله‌ها» و «گفت‌وگوها» در دیکشنری تصویری:
 * - واژه‌های تک‌کلمه‌ای (مثل basketbal، glas، fornuis) از تب جمله‌ها فیلتر می‌شوند.
 * - جمله‌های تکراری/هم‌معنا (مثل om zeven uur / om 7 uur) خودکار یکی می‌شوند.
 * - پخش صدای یکی‌درمیان: بار اول عادی (1.0)، بار دوم آهسته (0.68).
 * - نشانه‌گذاری «بلدم ✓»، «جدید ★» و «+ لایتنر» + ترتیب تازه در هر بازدید.
 */
type Meta = { conceptId: string; topic?: string; rawLevel?: string; cefrLevel?: string; level?: string; excluded?: boolean };
type Deck = Record<string, { text: string }>;

export interface Picture { file: string; ratio: string; cards: string[]; cat: string; cefrLevel?: string; dialogue?: DialogueLine[] }

const PET_NAMES: Record<string, string> = { pepper: 'Pepper', biscuit: 'Biscuit', coco: 'Coco' };
const speakerName = (by: string) => PET_NAMES[by] || by.charAt(0).toUpperCase() + by.slice(1);

/** تصویرهای جمله (کلیدهای غیر d_ در manifest) را بر اساس فایل گروه می‌کند و دستهٔ موضوعی می‌دهد. */
export function groupPictures(
  manifest: Record<string, { file: string; w?: number; h?: number; cat?: string; dialogue?: DialogueLine[] }>,
  topicOf: Record<string, string | undefined>,
): Picture[] {
  const byFile = new Map<string, Picture>();
  for (const [cid, e] of Object.entries(manifest)) {
    if (cid.startsWith('d_') || cid.startsWith('pat_')) continue;
    let p = byFile.get(e.file);
    if (!p) {
      p = { file: e.file, ratio: e.w && e.h ? `${e.w} / ${e.h}` : '3 / 2', cards: [], cat: 'CAT_EVERYDAY' };
      byFile.set(e.file, p);
    }
    // کارت اصلی تصویر (همنام فایل) اول می‌آید و دستهٔ موضوعی را تعیین می‌کند
    if (e.file === `${cid}.webp`) p.cards.unshift(cid); else p.cards.push(cid);
    if (e.dialogue && !p.dialogue) p.dialogue = e.dialogue;
  }
  for (const p of byFile.values()) {
    // دستهٔ صحنه که برای هر تصویر تعیین شده (manifest.cat) بر موضوع خامِ بانک کارت مقدم است
    const own = manifest[p.cards[0]]?.cat;
    p.cat = own && (TOPIC_ORDER as readonly string[]).includes(own) ? own : topicCategory(topicOf[p.cards[0]]);
  }
  return Array.from(byFile.values());
}

interface Props { target: string; native: string; isRTL: boolean; language: string; kind?: 'sentences' | 'dialogues'; levelFilter?: string }

/**
 * kind="sentences": تصویرهای یک‌جمله‌ای (بدون تک‌کلمه‌ها و بدون تکراری‌ها).
 * kind="dialogues": کارت‌های گفت‌وگو، با خط‌های گفت‌وگو و گوینده‌ها.
 */
export default function SentencePictures({ target, native, isRTL, language, kind = 'sentences', levelFilter = 'all' }: Props) {
  const [pictures, setPictures] = useState<Picture[] | null>(null);
  const [decks, setDecks] = useState<Record<string, Deck>>({});
  const [cat, setCat] = useState<string | null>(null);
  const [failedFiles, setFailedFiles] = useState<Record<string, boolean>>({});
  const [mastery, setMastery] = useState<MasteryMap>(() => getMasteryMap());
  const [shuffleNonce, setShuffleNonce] = useState(0);
  const [lastSpeedByKey, setLastSpeedByKey] = useState<Record<string, 'normal' | 'slow'>>({});
  const slowNextRef = useRef<Record<string, boolean>>({});

  useEffect(() => {
    let alive = true;
    Promise.all([loadManifest(), fetchContentJSON<Meta[]>('data/decks/meta.json').catch(() => [] as Meta[])])
      .then(([m, meta]) => {
        if (!alive) return;
        const topicOf: Record<string, string | undefined> = {};
        const levelOf: Record<string, string | undefined> = {};
        for (const x of meta) {
          if (!x.excluded) {
            topicOf[x.conceptId] = x.topic;
            levelOf[x.conceptId] = x.rawLevel || x.cefrLevel || x.level;
          }
        }
        const grouped = groupPictures(m, topicOf).map((p) => ({
          ...p,
          cefrLevel: levelOf[p.cards[0]],
        }));
        setPictures(grouped);
      })
      .catch(() => alive && setPictures([]));
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    for (const l of [target, native]) {
      if (decks[l]) continue;
      fetchContentJSON<Deck>(`data/decks/${l}.json`)
        .then((d) => alive && setDecks((prev) => ({ ...prev, [l]: d })))
        .catch(() => {});
    }
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, native]);

  const tDeck = decks[target];
  const nDeck = decks[native];

  // Filter out single words from Sentences tab and deduplicate semantically identical sentences
  const visible = useMemo(() => {
    if (!pictures || !tDeck) return [];
    const seenTargetKeys = new Set<string>();
    const seenNativeKeys = new Set<string>();
    const out: Picture[] = [];

    for (const p of pictures) {
      if (kind === 'dialogues') {
        if (!p.dialogue || p.dialogue.length <= 1 || !p.dialogue.every((l) => lineText(l, target))) continue;
        const dlgKey = p.dialogue.map((l) => normalizeSentenceKey(lineText(l, target))).join('|');
        if (dlgKey && seenTargetKeys.has(dlgKey)) continue;
        if (dlgKey) seenTargetKeys.add(dlgKey);
        out.push(p);
        continue;
      }

      if (p.dialogue) continue;
      // Keep only cards in this picture that are true multi-word sentences in the target language
      const sentenceCards = p.cards.filter((c) => isTrueSentenceText(tDeck[c]?.text));
      if (sentenceCards.length === 0) continue;

      const primaryCid = sentenceCards[0];
      const normTarget = normalizeSentenceKey(tDeck[primaryCid]?.text);
      const normNative = normalizeSentenceKey(nDeck?.[primaryCid]?.text);
      if (normTarget && seenTargetKeys.has(normTarget)) continue;
      if (normNative && normNative.length > 6 && seenNativeKeys.has(normNative)) continue;

      if (normTarget) seenTargetKeys.add(normTarget);
      if (normNative && normNative.length > 6) seenNativeKeys.add(normNative);
      out.push({ ...p, cards: sentenceCards });
    }
    if (levelFilter && levelFilter !== 'all') {
      const targetCefr = (levelFilter === 'A0' ? 'Pre-A1' : levelFilter) as CEFRLevel;
      // Strict level lock: NEVER fall back to unfiltered A0/A1 sentences when a higher level (e.g. C1) has 0 Canva images yet
      return out.filter((p) => {
        if (!p.cefrLevel) return false;
        return isCardLevelAllowed(p.cefrLevel, targetCefr);
      });
    }
    return out;
  }, [pictures, tDeck, nDeck, kind, target, levelFilter]);

  const counts = useMemo(() => {
    const out: Record<string, number> = {};
    for (const p of visible) out[p.cat] = (out[p.cat] || 0) + 1;
    return out;
  }, [visible]);

  const cats = TOPIC_ORDER.filter((c) => counts[c]);
  const active = cat && counts[cat] ? cat : cats[0];
  const labels: Record<string, string> = tUI(language)?.categories || {};

  const orderedActive = useMemo(() => {
    if (!active) return [];
    const inCat = visible.filter((p) => p.cat === active);
    return orderDictionaryItems<Picture>(
      inCat,
      (p) => p.cards[0] || p.file,
      (p) => (p.dialogue ? p.dialogue.map((l) => lineText(l, target) || '').join(' ') : (tDeck?.[p.cards[0]]?.text || ''))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, active, target, shuffleNonce]);

  useEffect(() => {
    if (orderedActive.length === 0) return;
    recordDictionaryShown(orderedActive.slice(0, 6).map((p) => p.cards[0] || p.file));
  }, [orderedActive]);

  const speakAlternating = (audioKey: string, text: string) => {
    const playSlow = Boolean(slowNextRef.current[audioKey]);
    slowNextRef.current[audioKey] = !playSlow;
    setLastSpeedByKey((prev) => ({ ...prev, [audioKey]: playSlow ? 'slow' : 'normal' }));
    if (playSlow) {
      sound.speakSlow(text, target);
    } else {
      sound.speakNative(text, target);
    }
  };

  const toggleMastery = (key: string, text: string, status: 'known' | 'new') => {
    sound.playClick();
    const next = mastery[key]?.status === status ? null : status;
    setMastery(setItemMastery(key, next, { text }));
  };

  const addSentenceToLeitner = (key: string, targetText: string, translation: string, catCode: string) => {
    sound.playSuccess();
    enrollDictionaryItemInLeitner({
      key,
      conceptId: key,
      targetText,
      translation,
      targetLanguage: target,
      nativeLanguage: native,
      category: catCode,
    });
    setMastery(getMasteryMap());
  };

  if (!pictures || !tDeck) {
    return <p className="text-xs text-[var(--mute)] text-center py-6">{tx(isRTL, 'در حال بارگذاری…', 'Loading…')}</p>;
  }
  if (cats.length === 0) {
    // When a CEFR level (e.g. C1) has 0 Canva illustrations yet, NEVER leak A1 sentences:
    // show an honest level notice + real text sentences from that exact CEFR level with audio!
    const textFallbackCards =
      kind === 'sentences' && levelFilter && levelFilter !== 'all'
        ? getUniqueCardsForSession(
            target as Language,
            native as Language,
            (levelFilter === 'A0' ? 'Pre-A1' : levelFilter) as CEFRLevel,
            [],
            24,
            false
          ).filter((c) => isTrueSentenceText(c.targetText))
        : [];

    if (textFallbackCards.length > 0) {
      return (
        <div className="space-y-3" data-testid={`sentence-text-fallback-${levelFilter}`}>
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--lapis-soft)]/50 px-3.5 py-2.5 text-xs font-bold text-[var(--ink)] leading-relaxed text-start">
            {tx(
              isRTL,
              `تصویرهای Canva برای جمله‌های سطح ${levelFilter} به‌زودی اضافه می‌شوند — فعلاً جمله‌های واقعی سطح ${levelFilter} را با تلفظ عادی و شمرده تمرین کن:`,
              `Canva illustrations for Level ${levelFilter} sentences are coming soon — practice real Level ${levelFilter} sentences with audio below:`
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="list">
            {textFallbackCards.map((c) => (
              <div
                key={c.id}
                role="listitem"
                className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-3 space-y-2 text-start"
              >
                <div className="text-sm font-black text-[var(--ink)] leading-snug" dir={isRtlLang(target as any) ? 'rtl' : 'ltr'}>
                  {c.targetText}
                </div>
                <div className="text-xs font-bold text-[var(--mute)] leading-snug" dir={isRtlLang(native as any) ? 'rtl' : 'ltr'}>
                  {c.translation}
                </div>
                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => sound.speakNative(c.targetText, target)}
                    className="min-h-[34px] px-3 py-1 rounded-xl bg-[var(--lapis)] text-[var(--on-lapis)] text-xs font-black flex items-center gap-1 cursor-pointer active:scale-95"
                  >
                    <Volume2 size={13} />
                    <span>{tx(isRTL, 'پخش صدا', 'Play')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => sound.speakSlow(c.targetText, target)}
                    className="min-h-[34px] px-3 py-1 rounded-xl bg-[var(--bg)] border border-[var(--turq)]/40 text-[var(--ink)] text-xs font-black flex items-center gap-1 cursor-pointer active:scale-95"
                  >
                    <span>{tx(isRTL, 'شمرده', 'Slow')}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="py-10 px-4 text-center space-y-1.5" data-testid={`sentence-empty-${levelFilter}`}>
        <p className="text-sm font-black text-[var(--ink)]">
          {kind === 'dialogues'
            ? tx(isRTL, `هنوز گفت‌وگوی تصویری برای سطح ${levelFilter} اضافه نشده است.`, `No illustrated dialogues for Level ${levelFilter} yet.`)
            : tx(isRTL, `هنوز برای این سطح جمله‌ای با تصویر نداریم.`, `No picture sentences for this level yet.`)}
        </p>
        <p className="text-xs font-medium text-[var(--mute)]">
          {tx(isRTL, 'می‌توانی سطح دیگری انتخاب کنی یا از بخش «واژه‌ها» برای تمرین این سطح استفاده کنی.', 'Try another level or switch to Words to practice this level.')}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3" data-testid="sentence-pictures">
      <div className="flex items-center gap-2">
        <div className="flex flex-1 gap-1.5 overflow-x-auto pb-1 -mx-1 px-1" role="tablist">
          {cats.map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={c === active}
              onClick={() => {
                sound.playClick();
                setCat(c);
                setShuffleNonce((n) => n + 1);
              }}
              className={`shrink-0 min-h-[36px] px-3 rounded-xl border text-xs font-black cursor-pointer transition-colors ${
                c === active ? 'bg-[var(--lapis)] border-[var(--lapis)] text-white' : 'bg-[var(--panel)] border-[var(--line)] text-[var(--ink)]'
              }`}
            >
              {labels[c] || c.replace('CAT_', '')} <span className="opacity-70">{uiDigits(isRTL, counts[c])}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          data-testid="sentence-shuffle-btn"
          onClick={() => {
            sound.playClick();
            setShuffleNonce((n) => n + 1);
          }}
          className="shrink-0 min-h-[36px] px-3 rounded-xl border border-[var(--line)] bg-[var(--panel)] hover:bg-[var(--lapis-soft)] text-xs font-black text-[var(--ink)] flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
        >
          <Shuffle size={14} className="text-[var(--lapis)]" />
          <span>{tx(isRTL, 'ترتیب تازه', 'Shuffle')}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="list" aria-label={txt(isRTL, '{0} تصویر', '{0} pictures', [counts[active!] || 0])}>
        {orderedActive.map((p, picIdx) => {
          const primaryCid = p.cards[0] || p.file;
          const primaryTargetText = p.dialogue
            ? p.dialogue.map((l) => lineText(l, target) || '').filter(Boolean).join(' ')
            : (tDeck[primaryCid]?.text || '');
          const primaryNativeText = p.dialogue
            ? p.dialogue.map((l) => lineText(l, native) || '').filter(Boolean).join(' ')
            : (nDeck?.[primaryCid]?.text || '');
          const rec = mastery[primaryCid];
          const isKnown = rec?.status === 'known';
          const isNew = rec?.status === 'new';
          const inLeitner = Boolean(rec?.addedToLeitner);

          return (
            <div
              key={p.file}
              role="listitem"
              data-testid={`sentence-pic-${primaryCid}`}
              className={`rounded-2xl border p-2 flex flex-col justify-between transition-all ${
                isKnown
                  ? 'border-emerald-400/60 bg-emerald-500/[0.04]'
                  : isNew
                    ? 'border-amber-400/70 bg-amber-500/[0.05]'
                    : 'border-[var(--line)] bg-[var(--panel)]'
              }`}
            >
              <div>
                {failedFiles[p.file] ? (
                  <CardScene sceneKey={primaryCid} className="w-full" />
                ) : (
                  <div
                    onClick={() => primaryTargetText && speakAlternating(primaryCid, primaryTargetText)}
                    className="w-full overflow-hidden rounded-xl bg-[var(--bg)] cursor-pointer active:scale-[0.99] transition-transform"
                    style={{ aspectRatio: p.ratio }}
                  >
                    <ResilientImg
                      src={resolveCardImageUrl(p.file)}
                      alt=""
                      loading={picIdx < 4 ? 'eager' : 'lazy'}
                      decoding="async"
                      onFail={() => setFailedFiles((prev) => ({ ...prev, [p.file]: true }))}
                      className="block w-full h-full object-cover"
                    />
                  </div>
                )}

                {kind === 'dialogues' && p.dialogue ? (
                  <div className="mt-2 space-y-1">
                    {p.dialogue.map((l, i) => {
                      const text = lineText(l, target)!;
                      const tr = lineText(l, native);
                      const lineKey = `${p.file}_line_${i}`;
                      const lineSpeed = lastSpeedByKey[lineKey];
                      return (
                        <div key={i} className="flex items-start justify-between gap-2 rounded-xl px-2 py-1 hover:bg-[var(--bg)]">
                          <div className="min-w-0 flex-1 text-start">
                            <span className="block text-sm leading-snug" dir="auto" lang={target}>
                              <span className="font-black text-[var(--lapis)]">{speakerName(l.by)}: </span>
                              <span className="font-bold">{text}</span>
                            </span>
                            {tr && tr !== text && (
                              <span className="block text-[11px] text-[var(--mute)] font-medium leading-snug" dir="auto" lang={native}>
                                {tr}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => speakAlternating(lineKey, text)}
                            aria-label={tx(isRTL, 'پخش صدا (عادی / آهسته)', 'Play audio (normal / slow)')}
                            className={`shrink-0 min-w-[34px] min-h-[34px] px-1.5 rounded-lg border flex flex-col items-center justify-center cursor-pointer active:scale-95 ${
                              lineSpeed === 'slow'
                                ? 'bg-[var(--turq-soft)] border-[var(--turq)]/50 text-[var(--turq)]'
                                : 'bg-[var(--lapis-soft)] border-[var(--lapis)]/30 text-[var(--lapis)]'
                            }`}
                          >
                            <Volume2 size={14} />
                            {lineSpeed === 'slow' && <span className="text-[9px] font-black leading-none mt-0.5">0.5x</span>}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-2 space-y-1">
                    {p.cards
                      .filter((c) => tDeck[c]?.text)
                      .map((c) => {
                        const speed = lastSpeedByKey[c];
                        return (
                          <div key={c} className="flex items-start justify-between gap-2 rounded-xl px-2 py-1">
                            <div className="min-w-0 flex-1 text-start">
                              <span className="block text-sm font-black leading-snug" dir="auto" lang={target}>
                                {tDeck[c].text}
                              </span>
                              {nDeck?.[c]?.text && (
                                <span className="block text-[11px] text-[var(--mute)] font-medium leading-snug" dir="auto" lang={native}>
                                  {nDeck[c].text}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              data-testid={`sentence-play-${c}`}
                              onClick={() => speakAlternating(c, tDeck[c].text)}
                              aria-label={tx(isRTL, 'پخش تلفظ (عادی / آهسته)', 'Play audio (normal / slow)')}
                              title={tx(isRTL, 'بار اول عادی، بار دوم آهسته (0.7x)', 'Alternates normal and slow (0.7x)')}
                              className={`shrink-0 min-w-[36px] min-h-[36px] px-2 rounded-xl border flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-all ${
                                speed === 'slow'
                                  ? 'bg-[var(--turq-soft)] border-[var(--turq)]/50 text-[var(--turq)]'
                                  : 'bg-[var(--lapis-soft)] border-[var(--lapis)]/30 text-[var(--lapis)]'
                              }`}
                            >
                              <Volume2 size={15} />
                              {speed === 'slow' && <span className="text-[9px] font-black leading-none mt-0.5">0.5x</span>}
                            </button>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>

              {/* Inline Mastery & Leitner Controls */}
              <div className="mt-2 pt-1.5 border-t border-[var(--line)]/70 flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid={`sentence-known-${primaryCid}`}
                  aria-pressed={isKnown}
                  onClick={() => toggleMastery(primaryCid, primaryTargetText, 'known')}
                  className={`flex-1 min-h-[30px] px-2 rounded-lg border text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all ${
                    isKnown
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-[var(--bg)] border-[var(--line)] text-[var(--mute)] hover:text-emerald-700'
                  }`}
                >
                  <Check size={12} />
                  <span>{tx(isRTL, 'بلدم', 'Known')}</span>
                </button>

                <button
                  type="button"
                  data-testid={`sentence-new-${primaryCid}`}
                  aria-pressed={isNew}
                  onClick={() => toggleMastery(primaryCid, primaryTargetText, 'new')}
                  className={`flex-1 min-h-[30px] px-2 rounded-lg border text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all ${
                    isNew
                      ? 'bg-amber-500 border-amber-500 text-white'
                      : 'bg-[var(--bg)] border-[var(--line)] text-[var(--mute)] hover:text-amber-700'
                  }`}
                >
                  <Sparkles size={12} />
                  <span>{tx(isRTL, 'جدید', 'New')}</span>
                </button>

                {isNew && (
                  <button
                    type="button"
                    data-testid={`sentence-leitner-${primaryCid}`}
                    disabled={inLeitner}
                    onClick={() => addSentenceToLeitner(primaryCid, primaryTargetText, primaryNativeText, p.cat)}
                    className={`min-h-[30px] px-2.5 rounded-lg border text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all ${
                      inLeitner
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 cursor-default'
                        : 'bg-[var(--lapis-soft)] border-[var(--lapis)]/40 text-[var(--lapis)]'
                    }`}
                  >
                    <Layers size={12} />
                    <span>{inLeitner ? tx(isRTL, 'در لایتنر ✓', 'In Leitner ✓') : tx(isRTL, '+ لایتنر', '+ Leitner')}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
