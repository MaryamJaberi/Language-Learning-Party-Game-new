/**
 * نسخهٔ سبکِ کارت‌ها برای دانلود کاربر (public/data/decks) از نسخهٔ کامل (data/decks) ساخته می‌شود.
 * هیچ‌چیزی که اپ می‌خواند حذف نمی‌شود؛ فقط چیزهایی که گوشی دانلود می‌کرد و دور می‌ریخت:
 *  - کارت‌های excluded (اپ آن‌ها را در phraseBank فیلتر می‌کند)، و ترجمهٔ مفهوم‌هایی که فقط کارت excluded دارند
 *  - rawLevel وقتی با level یکی است (اپ همیشه rawLevel || level می‌خواند)
 *  - units و lengthClass (اپ طول کارت را از خود متن حساب می‌کند: src/engine/pacing/cardPacing.ts)
 *   npx tsx scripts/slimDecks.ts
 */
import * as fs from 'fs';
import * as path from 'path';

export function slimDecks(root = process.cwd()): { before: number; after: number } {
  const src = path.join(root, 'data', 'decks');
  const out = path.join(root, 'public', 'data', 'decks');
  fs.mkdirSync(out, { recursive: true });
  let before = 0;
  let after = 0;
  const meta: any[] = JSON.parse(fs.readFileSync(path.join(src, 'meta.json'), 'utf8'));
  const kept = meta.filter((c) => !c.excluded).map((c) => {
    const m: any = { id: c.id, conceptId: c.conceptId, level: c.level, topic: c.topic, type: c.type };
    if (c.rawLevel && c.rawLevel !== c.level) m.rawLevel = c.rawLevel;
    return m;
  });
  const live = new Set(kept.map((c) => c.conceptId || c.id));
  const write = (name: string, data: unknown) => {
    const s = JSON.stringify(data);
    before += fs.statSync(path.join(src, name)).size;
    after += Buffer.byteLength(s);
    fs.writeFileSync(path.join(out, name), s);
  };
  write('meta.json', kept);
  for (const f of fs.readdirSync(src)) {
    if (!f.endsWith('.json') || f === 'meta.json') continue;
    const deck: Record<string, any> = JSON.parse(fs.readFileSync(path.join(src, f), 'utf8'));
    const slim: Record<string, any> = {};
    for (const [k, v] of Object.entries(deck)) {
      if (!live.has(k) || !v) continue;
      const { units, lengthClass, ...rest } = v;
      slim[k] = rest;
    }
    write(f, slim);
  }
  return { before, after };
}

if (process.argv[1] && process.argv[1].endsWith('slimDecks.ts')) {
  const r = slimDecks();
  console.log(`public decks: ${Math.round(r.before / 1024)} KB → ${Math.round(r.after / 1024)} KB`);
}
