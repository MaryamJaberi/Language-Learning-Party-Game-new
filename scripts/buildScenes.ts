/**
 * برای هر کارت یک صحنه می‌سازد و در public/data/scenes/<n>.json می‌نویسد.
 *   npx tsx scripts/buildScenes.ts
 *
 * منبع متن انگلیسی:
 *   - کارت‌های معمول: data/card-images/plan.json (ستون en، موضوع و نوع کارت)
 *   - کارت‌های بازی الگو: خود جملهٔ انگلیسی، یا معنی انگلیسی از patterns/natives/en.ts
 * ترتیب اولویت: صحنهٔ دست‌نوشته (src/visual/curatedScenes.ts) ← تصویر دیکشنری برای تک‌واژه‌ها ← صحنهٔ خودکار
 */
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { buildScene, type SceneResult } from '../src/visual/autoScene';
import { curatedFor } from '../src/visual/curatedScenes';
import { SCENE_SHARDS, sceneShard } from '../src/visual/sceneStore';
import { getAllPatternDecks, getAllNativePacks } from '../patterns';
import type { SceneSpec } from '../src/visual/types';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public/data/scenes');

/** حذف مقدارهای پیش‌فرض تا فایل‌ها سبک بمانند */
function compact(s: SceneResult): SceneResult {
  if ('lex' in s || 'none' in s) return s;
  const out: SceneSpec = { place: s.place, actors: s.actors.map((a) => {
    const c: any = { who: a.who, x: a.x };
    if (a.facing === 'left') c.facing = 'left';
    if (a.expression && a.expression !== 'neutral') c.expression = a.expression;
    if (a.pose && a.pose !== 'stand') c.pose = a.pose;
    if (a.holds) c.holds = a.holds;
    if (a.speaking) c.speaking = true;
    if (a.scale && a.scale !== 1) c.scale = a.scale;
    return c;
  }) };
  if (s.time === 'night') out.time = 'night';
  if (s.props?.length) out.props = s.props;
  if (s.effects?.length) out.effects = s.effects;
  if (s.bubble) out.bubble = s.bubble;
  if (s.caption) out.caption = s.caption;
  return out;
}

function sceneFor(key: string, en: string, topic?: string, type?: string, alt?: string): SceneResult {
  return curatedFor(en) || buildScene({ key, en, topic, type, alt });
}

/** ترجمه‌های هر مفهوم در زبان‌های دیگر، برای این‌که autoScene بفهمد واژهٔ انگلیسی لفظی است یا مجازی («rain check») */
const ALT_LANGS = ['nl', 'de', 'fr', 'es', 'it', 'pt', 'pl', 'tr', 'uk'];
function altTexts(): Map<string, string> {
  const m = new Map<string, string>();
  const file = path.join(ROOT, 'data/curatedDeckDatabase.json');
  if (!fs.existsSync(file)) return m;
  const db = JSON.parse(fs.readFileSync(file, 'utf8')) as Array<{ conceptId?: string; translations?: Record<string, { text?: string }> }>;
  for (const c of db) {
    if (!c.conceptId || !c.translations) continue;
    const t = ALT_LANGS.map((l) => c.translations![l]?.text || '').join(' | ').toLowerCase();
    m.set(c.conceptId, ((m.get(c.conceptId) || '') + ' | ' + t));
  }
  return m;
}

export function buildAllScenes(): Record<string, SceneResult> {
  const all: Record<string, SceneResult> = {};

  const alts = altTexts();
  const plan = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/card-images/plan.json'), 'utf8')) as Array<{ conceptId: string; en: string; topic?: string; type?: string }>;
  for (const row of plan) {
    if (!row.conceptId || !row.en) continue;
    all[row.conceptId] = compact(sceneFor(row.conceptId, row.en, row.topic, row.type, alts.get(row.conceptId)));
  }

  const enNative = getAllNativePacks().find((p) => p.native === 'en');
  for (const deck of getAllPatternDecks()) {
    for (const cat of deck.categories) {
      cat.items.forEach(([text], i) => {
        const id = `pat_${deck.language}_${cat.id.slice(4).toLowerCase()}_${i + 1}`;
        let en = '';
        if (deck.language === 'en') en = text.split('|').map((s) => s.trim()).join(' ');
        else {
          const e = enNative?.decks[deck.language]?.[cat.id]?.[i];
          en = Array.isArray(e) ? e[0] : e || '';
        }
        if (en) all[id] = compact(sceneFor(id, en, cat.title.en, 'sentence', ALT_LANGS.includes(deck.language) ? text.toLowerCase() : undefined));
      });
    }
  }
  return all;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const all = buildAllScenes();
  const shards: Record<string, SceneResult>[] = Array.from({ length: SCENE_SHARDS }, () => ({}));
  for (const [k, v] of Object.entries(all)) shards[sceneShard(k)][k] = v;
  fs.mkdirSync(OUT, { recursive: true });
  shards.forEach((s, n) => fs.writeFileSync(path.join(OUT, `${n}.json`), JSON.stringify(s)));
  const total = Object.keys(all).length;
  const lex = Object.values(all).filter((v) => 'lex' in v).length;
  const none = Object.values(all).filter((v) => 'none' in v) as Array<{ none: string; want?: string }>;
  // اسم‌هایی که نقاشی ندارند، به ترتیب تعداد کارت: فهرست کار برای برگهٔ بعدی Canva
  const want: Record<string, number> = {};
  for (const v of none) if (v.want) want[v.want] = (want[v.want] || 0) + 1;
  const wanted = Object.entries(want).sort((a, b) => b[1] - a[1]).map(([word, cards]) => ({ word, cards }));
  fs.writeFileSync(path.join(ROOT, 'data/card-images/missing-art.json'), JSON.stringify(wanted, null, 1));
  console.log(`scenes: ${total} (dictionary images: ${lex}, scenes: ${total - lex - none.length}, no image: ${none.length} = no-art ${none.filter((v) => v.none === 'no-art').length} + no-anchor ${none.filter((v) => v.none === 'no-anchor').length}) → public/data/scenes/0..${SCENE_SHARDS - 1}.json`);
  console.log(`missing art: ${wanted.length} words → data/card-images/missing-art.json`);
}
