import React, { useEffect, useState } from 'react';
import { fetchContentJSON, resolveCardImageUrl } from '../contentStore';
import CardScene from './CardScene';
import { loadScene } from '../src/visual/sceneStore';
import { ResilientImg } from '../src/visual/ArtImage';

/**
 * تصویر کارت. تصویرها بر اساس conceptId نام‌گذاری شده‌اند، پس یک تصویر برای همهٔ زبان‌های یک کارت کار می‌کند.
 * فهرست تصویرهای آماده در public/data/card-images/manifest.json است و نقشهٔ کامل (چه تصویری، کدام شخصیت، کدام پرامپت)
 * در data/card-images/plan.json.
 * تصویرهای تازه از اسکچ کدی ساخته می‌شوند: صحنه‌ها ۷۲۰×۴۸۰، واژه‌ها ۴۸۰×۴۸۰؛ نسبت از manifest می‌آید.
 * ترتیب: اول تصویر Canva؛ تا وقتی تصویر Canva کارت ساخته نشده، صحنهٔ موقت دنیای تصویری با کد (src/visual).
 * اگر هیچ‌کدام نبود، چیزی نشان داده نمی‌شود و خطایی هم پیش نمی‌آید.
 */
/** خط گفت‌وگوی کارت (مریم، آذر ۱۴۰۵: «کارت‌هایی که دو آدم توشن یک جواب هم داشته باشند»). */
export interface DialogueLine { by: string; id?: string; t: Record<string, string> }
type Manifest = Record<string, { file: string; character?: string; w?: number; h?: number; dialogue?: DialogueLine[] }>;

const PET_NAMES: Record<string, string> = { pepper: 'Pepper', biscuit: 'Biscuit', coco: 'Coco' };

/** متن خط به زبان کارت؛ en-GB/en-US از en هم کمک می‌گیرند. */
export function lineText(line: DialogueLine, lang?: string): string | undefined {
  if (!lang) return undefined;
  return line.t[lang] || line.t[lang.split('-')[0]] || undefined;
}

/**
 * گفت‌وگوی زیر تصویر، به زبانی که بازیکن یاد می‌گیرد. خطِ خودِ کارت خالی (…) می‌ماند تا جواب لو نرود؛
 * اگر یکی از خط‌های دیگر به این زبان ترجمه نداشته باشد، کل گفت‌وگو نشان داده نمی‌شود (نیمه‌کاره گیج می‌کند).
 */
export function CardDialogue({ lines, ownId, lang }: { lines: DialogueLine[]; ownId?: string; lang?: string }) {
  const rows = lines.map((l) => ({ l, own: !!l.id && l.id === ownId, text: lineText(l, lang) }));
  if (rows.length < 2 || rows.some((r) => !r.own && !r.text)) return null;
  return (
    <div data-testid="card-dialogue" lang={lang} className="card-dialogue mx-auto mb-2 w-full max-w-md space-y-0.5 px-2 text-sm text-[var(--ink)]">
      {rows.map(({ l, own, text }, i) => (
        <p key={i} dir="auto" className="leading-snug">
          <span className="font-bold text-[var(--lapis)]">{PET_NAMES[l.by] || l.by.charAt(0).toUpperCase() + l.by.slice(1)}: </span>
          {own ? <span aria-label="?" className="tracking-widest text-[var(--muted,inherit)] opacity-60">…</span> : text}
        </p>
      ))}
    </div>
  );
}

let manifestPromise: Promise<Manifest> | null = null;
function loadManifest(): Promise<Manifest> {
  if (!manifestPromise) {
    manifestPromise = fetchContentJSON<Manifest>('data/card-images/manifest.json')
      .then((m) => {
        if (!m || Object.keys(m).length === 0) {
          manifestPromise = null;
          return {} as Manifest;
        }
        return m;
      })
      .catch(() => {
        // Never permanently cache a failed fetch so iPad/Safari can recover on retry
        manifestPromise = null;
        return {} as Manifest;
      });
  }
  return manifestPromise;
}

const textIndexes: Record<string, Promise<Record<string, string>>> = {};
function loadTextIndex(lang?: string): Promise<Record<string, string>> {
  if (!lang) return Promise.resolve({});
  if (!textIndexes[lang]) {
    textIndexes[lang] = fetchContentJSON<Record<string, string>>(`data/card-images/text/${lang}.json`).catch(() => ({}));
  }
  return textIndexes[lang];
}

/** Clears cached image manifest & text indexes when remote content version updates. */
export function resetCardImageCache(): void {
  manifestPromise = null;
  for (const k of Object.keys(textIndexes)) {
    delete textIndexes[k];
  }
}

/** همان نرمال‌سازی اسکریپت ingest.py: حروف کوچک، بدون نشانه‌های نگارشی. */
export { loadManifest };

export function normalizeCardText(t?: string): string {
  return (t || '')
    .toLowerCase()
    .trim()
    .replace(/[\s\u200c]+/g, ' ')
    .replace(/[.!?؟,،;:«»"'()\[\]¡¿…]+/g, '')
    .trim();
}

interface CardLike {
  id?: string;
  conceptId?: string;
  targetText?: string;
  targetLanguage?: string;
  translation?: string;
  nativeLanguage?: string;
}

/** شناسهٔ مفهوم کارت: اول conceptId خود کارت، وگرنه از روی متن کارت در فهرست متن‌ها. */
async function resolveConceptId(card: CardLike, manifest: Manifest): Promise<string | undefined> {
  if (card.conceptId && manifest[card.conceptId]) return card.conceptId;
  const byTarget = await loadTextIndex(card.targetLanguage);
  const t = byTarget[normalizeCardText(card.targetText)];
  if (t && manifest[t]) return t;
  const byNative = await loadTextIndex(card.nativeLanguage);
  const n = byNative[normalizeCardText(card.translation)];
  if (n && manifest[n]) return n;
  return undefined;
}

export default function CardImage({ card, className = '', hideDialogue = false }: { card?: CardLike | null; className?: string; hideDialogue?: boolean }) {
  const [src, setSrc] = useState<string | null>(null);
  const [resolvedCid, setResolvedCid] = useState<string | undefined>(undefined);
  const [ratio, setRatio] = useState('3 / 4');
  const [hasScene, setHasScene] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);
  const [dialogue, setDialogue] = useState<{ lines: DialogueLine[]; own: string } | null>(null);
  const key = card ? `${card.id}|${card.conceptId}|${card.targetLanguage}|${card.targetText}` : '';
  // کارت‌های الگو با id، بقیه با conceptId
  const sceneKey = card?.id?.startsWith('pat_') ? card.id : card?.conceptId;

  useEffect(() => {
    let alive = true;
    setSrc(null);
    setResolvedCid(undefined);
    setFailed(false);
    setHasScene(null);
    setDialogue(null);
    if (!card) return;
    loadManifest()
      .then(async (m) => {
        const cid = sceneKey && m[sceneKey] ? sceneKey : await resolveConceptId(card, m);
        if (!alive) return;
        if (cid) {
          const e = m[cid];
          setResolvedCid(cid);
          if (e.dialogue) setDialogue({ lines: e.dialogue, own: cid });
          setRatio(e.w && e.h ? `${e.w} / ${e.h}` : '3 / 4');
          setSrc(resolveCardImageUrl(e.file));
          setHasScene(false);
          return;
        }
        const ok = sceneKey ? await loadScene(sceneKey).then((x) => !!x && !('none' in x)).catch(() => false) : false;
        if (alive) setHasScene(ok);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const fallbackKey = sceneKey || resolvedCid;
  if (hasScene && !src) return <CardScene sceneKey={fallbackKey} className={className} />;
  if (failed && fallbackKey) return <CardScene sceneKey={fallbackKey} className={className} />;
  if (!src || failed) return null;
  const img = (
    <div className={`w-full flex justify-center overflow-hidden shrink-0 ${className}`}>
      <ResilientImg
        src={src}
        alt=""
        aria-hidden="true"
        loading="eager"
        decoding="async"
        onFail={() => setFailed(true)}
        className="card-image block mx-auto rounded-2xl border border-[var(--line)] object-contain shadow-xs w-auto max-w-[260px] max-h-[140px] sm:max-h-[175px]"
      />
    </div>
  );
  if (!dialogue || hideDialogue) return img;
  return (
    <>
      {img}
      <CardDialogue lines={dialogue.lines} ownId={dialogue.own} lang={card?.targetLanguage} />
    </>
  );
}
