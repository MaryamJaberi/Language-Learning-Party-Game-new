import React, { useEffect, useMemo, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { loadManifest, lineText, type DialogueLine } from './CardImage';
import CardScene from './CardScene';
import { ResilientImg } from '../src/visual/ArtImage';
import { fetchContentJSON, getContentBaseUrl } from '../contentStore';
import { topicCategory, TOPIC_ORDER } from '../src/visual/topicCategories';
import { tUI } from '../ui';
import { tx, txt, uiDigits } from '../i18n/runtime';
import { sound } from '../soundManager';

/**
 * بخش «جمله‌ها» در دیکشنری تصویری: کارت‌های جمله، عبارت و پرسش که تصویر دارند، در همان دسته‌های موضوعی بازی.
 * کارت‌هایی که یک گفت‌وگو را می‌سازند یک تصویر مشترک دارند؛ اینجا زیر همان یک تصویر، همه با هم می‌آیند.
 */
type Meta = { conceptId: string; topic?: string; excluded?: boolean };
type Deck = Record<string, { text: string }>;

export interface Picture { file: string; ratio: string; cards: string[]; cat: string; dialogue?: DialogueLine[] }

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

interface Props { target: string; native: string; isRTL: boolean; language: string; kind?: 'sentences' | 'dialogues' }

/**
 * kind="sentences": تصویرهای یک‌جمله‌ای. kind="dialogues": کارت‌های گفت‌وگو، با خط‌های گفت‌وگو و گوینده‌ها.
 * هر دو در همان دسته‌های موضوعی بازی.
 */
export default function SentencePictures({ target, native, isRTL, language, kind = 'sentences' }: Props) {
  const [pictures, setPictures] = useState<Picture[] | null>(null);
  const [decks, setDecks] = useState<Record<string, Deck>>({});
  const [cat, setCat] = useState<string | null>(null);
  const [failedFiles, setFailedFiles] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let alive = true;
    Promise.all([loadManifest(), fetchContentJSON<Meta[]>('data/decks/meta.json').catch(() => [] as Meta[])])
      .then(([m, meta]) => {
        if (!alive) return;
        const topicOf: Record<string, string | undefined> = {};
        for (const x of meta) if (!x.excluded) topicOf[x.conceptId] = x.topic;
        setPictures(groupPictures(m, topicOf));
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
  // فقط تصویرهایی که دست‌کم یک جملهٔ آن به زبانِ یادگیری ترجمه دارد
  const visible = useMemo(
    () => (pictures || []).filter((p) => {
      if (!tDeck) return false;
      if (kind === 'dialogues') {
        return !!p.dialogue && p.dialogue.length > 1 && p.dialogue.every((l) => lineText(l, target));
      }
      return !p.dialogue && p.cards.some((c) => tDeck[c]?.text);
    }),
    [pictures, tDeck, kind, target],
  );
  const counts = useMemo(() => {
    const out: Record<string, number> = {};
    for (const p of visible) out[p.cat] = (out[p.cat] || 0) + 1;
    return out;
  }, [visible]);
  const cats = TOPIC_ORDER.filter((c) => counts[c]);
  const active = cat && counts[cat] ? cat : cats[0];
  const labels: Record<string, string> = tUI(language)?.categories || {};

  if (!pictures || !tDeck) {
    return <p className="text-xs text-[var(--mute)] text-center py-6">{tx(isRTL, 'در حال بارگذاری…', 'Loading…')}</p>;
  }
  if (cats.length === 0) {
    return <p className="text-xs text-[var(--mute)] text-center py-6">{kind === 'dialogues'
          ? tx(isRTL, 'هنوز برای این زبان گفت‌وگوی تصویری نداریم.', 'No picture dialogues for this language yet.')
          : tx(isRTL, 'هنوز برای این زبان جمله‌ای با تصویر نداریم.', 'No picture sentences for this language yet.')}</p>;
  }

  return (
    <div className="space-y-3" data-testid="sentence-pictures">
      <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1" role="tablist">
        {cats.map((c) => (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={c === active}
            onClick={() => { sound.playClick(); setCat(c); }}
            className={`shrink-0 min-h-[36px] px-3 rounded-xl border text-xs font-black cursor-pointer transition-colors ${
              c === active ? 'bg-[var(--lapis)] border-[var(--lapis)] text-white' : 'bg-[var(--panel)] border-[var(--line)] text-[var(--ink)]'
            }`}
          >
            {labels[c] || c.replace('CAT_', '')} <span className="opacity-70">{uiDigits(isRTL, counts[c])}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="list" aria-label={txt(isRTL, '{0} تصویر', '{0} pictures', [counts[active!] || 0])}>
        {visible.filter((p) => p.cat === active).map((p) => (
          <div key={p.file} role="listitem" className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-1.5" data-testid={`sentence-pic-${p.cards[0]}`}>
            {failedFiles[p.file] ? (
              <CardScene sceneKey={p.cards[0]} className="w-full" />
            ) : (
              <div className="w-full overflow-hidden rounded-xl bg-[var(--bg)]" style={{ aspectRatio: p.ratio }}>
                <ResilientImg
                  src={getContentBaseUrl() + 'data/card-images/' + p.file}
                  alt=""
                  loading="eager"
                  decoding="async"
                  onFail={() => setFailedFiles((prev) => ({ ...prev, [p.file]: true }))}
                  className="block w-full h-full object-cover"
                />
              </div>
            )}
            {kind === 'dialogues' && p.dialogue ? (
              <div className="mt-1 space-y-0.5">
                {p.dialogue.map((l, i) => {
                  const text = lineText(l, target)!;
                  const tr = lineText(l, native);
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => sound.speak(text, target, { force: true })}
                      className="group w-full rounded-xl px-2 py-1 text-start cursor-pointer hover:bg-[var(--bg)]"
                    >
                      <span className="block text-sm leading-snug" dir="auto" lang={target}>
                        <span className="font-black text-[var(--lapis)]">{speakerName(l.by)}: </span>
                        <span className="font-bold">{text}</span>
                      </span>
                      {tr && tr !== text && (
                        <span className="block text-[11px] text-[var(--mute)] font-medium leading-snug" dir="auto" lang={native}>{tr}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
            <div className="mt-1 space-y-1">
              {p.cards.filter((c) => tDeck[c]?.text).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => sound.speak(tDeck[c].text, target, { force: true })}
                  className="group w-full rounded-xl px-2 py-1 text-start cursor-pointer hover:bg-[var(--bg)]"
                >
                  <span className="flex items-start gap-1.5">
                    <Volume2 size={13} className="mt-1 shrink-0 text-[var(--mute)] opacity-60 group-hover:opacity-100" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block text-sm font-black leading-snug" dir="auto" lang={target}>{tDeck[c].text}</span>
                      {nDeck?.[c]?.text && (
                        <span className="block text-[11px] text-[var(--mute)] font-medium leading-snug" dir="auto" lang={native}>{nDeck[c].text}</span>
                      )}
                    </span>
                  </span>
                </button>
              ))}
            </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
