import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { choosePose, placeActor, artCovers, type ArtIndex } from '../src/visual/ArtScene';
import { FAMILY } from '../src/visual/people';
import { allEntries } from '../src/visual/lexicon';
import { artHasVisual } from '../src/visual/ArtThumb';

const art: ArtIndex = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/data/art/art.json'), 'utf-8'));

describe('صحنه از تکه‌های Canva', () => {
  it('هر عضو فامیل هر ۸ حالت را دارد و فایلش هست', () => {
    for (const who of Object.keys(FAMILY)) {
      expect(Object.keys(art.char[who] || {}).sort()).toEqual(['laugh', 'neutral', 'phone', 'point', 'sad', 'sick', 'wave', 'worried']);
      expect(fs.existsSync(path.join(__dirname, `../public/data/art/char/${who}_sick.webp`))).toBe(true);
    }
  });
  it('حالت درست انتخاب می‌شود', () => {
    expect(choosePose('sick', 'cough')).toBe('sick');
    expect(choosePose('worried', 'comfort')).toBe('worried');
    expect(choosePose('happy', 'wave')).toBe('wave');
    expect(choosePose('sad')).toBe('sad');
  });
  it('دست دلداری رو به طرف مقابل است', () => {
    const p = art.char.sam.worried;
    const right = placeActor(art, { who: 'sam', x: 100, facing: 'right', expression: 'worried', pose: 'comfort' })!;
    const left = placeActor(art, { who: 'sam', x: 300, facing: 'left', expression: 'worried', pose: 'comfort' })!;
    expect(right.mirror).not.toBe(left.mirror);
    if (p.reach) expect(right.mirror).toBe(p.reach !== 'right');
  });
  it('بیشتر واژه‌های دیکشنری تکهٔ Canva دارند', () => {
    const all = allEntries();
    const covered = all.filter((e) => artHasVisual(art, e.visual)).length;
    expect(covered / all.length).toBeGreaterThan(0.9);
  });
  it('صحنهٔ دکتر کامل پوشش داده می‌شود', () => {
    expect(artCovers(art, { place: 'home', actors: [{ who: 'sam', x: 135, expression: 'worried', pose: 'comfort' }, { who: 'yusuf', x: 268, facing: 'left', expression: 'sick', pose: 'cough' }] })).toBe(true);
  });
});

// ---------- منطق تصویر کارت (docs/card-image-logic.md)
import { buildScene, isThingCard, MAX_WORDS_FOR_SCENE } from '../src/visual/autoScene';
import { propMeta, PROP_META } from '../src/visual/propMeta';
import { symbolsFor, SYMBOL_IDS } from '../src/visual/symbols';
import * as fsx from 'fs';
import * as pathx from 'path';

describe('منطق تصویر کارت', () => {
  it('کارتِ «چیز» خودِ آن چیز را نشان می‌دهد، نه آدم‌های ایستاده', () => {
    const s: any = buildScene({ key: 'c_green_salad', en: 'Green salad', topic: 'Food', type: 'phrase' });
    expect(s.lex).toBe('salad');
    expect((buildScene({ key: 'k', en: 'hot coffee', topic: 'Food', type: 'phrase' }) as any).lex).toBe('coffee');
  });

  it('چیزی که نقاشی ندارد بدون تصویر می‌ماند و در فهرست کار می‌آید', () => {
    const s: any = buildScene({ key: 'k', en: 'fresh mango', topic: 'Food', type: 'vocabulary' });
    expect(s.none).toBe('no-art');
    expect(s.want).toBe('mango');
    expect(s.actors).toBeUndefined();
  });

  it('جمله‌ای که چیزی برای وسط صحنه ندارد حباب موضوع می‌گیرد؛ بی‌لنگر یعنی بی‌تصویر', () => {
    const s: any = buildScene({ key: 'k', en: 'I will sign the contract on Friday.', topic: 'Work', type: 'sentence' });
    expect(s.bubble.on).toBe(0);
    expect(s.bubble.items).toEqual(['contract', 'calendar-day']);
    // هیچ واژه‌ای نشانه ندارد → بدون تصویر (نشانهٔ «موضوع کارت» تصویر را به جمله ربط نمی‌دهد)
    expect(buildScene({ key: 'k', en: 'That depends.', topic: 'Legal', type: 'sentence' })).toEqual({ none: 'no-anchor' });
    // فقط حباب «حرف» یا «خوب»: بی‌ربط → بدون تصویر
    expect(buildScene({ key: 'k', en: 'Does that make sense?', topic: 'Communication', type: 'sentence' })).toEqual({ none: 'no-anchor' });
    expect(buildScene({ key: 'k', en: 'Two-factor authentication saved me this time', topic: 'Technology', type: 'sentence' }).hasOwnProperty('none')).toBe(false);
  });

  it('جملهٔ بلند بدون آدم یا شیءِ صریح تصویر نمی‌گیرد، و هیچ‌وقت شیء وسط صحنه نمی‌گیرد', () => {
    const long = 'I would rather keep the bread on the shelf until the delivery arrives and the invoice is checked twice.';
    expect(long.split(' ').length).toBeGreaterThan(MAX_WORDS_FOR_SCENE);
    expect(buildScene({ key: 'k', en: long, topic: 'Food', type: 'sentence' })).toEqual({ none: 'no-anchor' });
    const withPerson: any = buildScene({ key: 'k', en: 'I would rather ask the doctor whether the new pills can wait until next Monday.', topic: 'Health', type: 'sentence' });
    expect((withPerson.props || []).length).toBe(0);
  });

  it('اصطلاح لفظی کشیده نمی‌شود و تصویر نمی‌گیرد', () => {
    expect(buildScene({ key: 'k', en: "It's a piece of cake.", topic: 'Idiom', type: 'idiom' })).toEqual({ none: 'no-anchor' });
  });

  it('واژه‌های دوپهلو تصویر غلط نمی‌سازند', () => {
    const get = (en: string) => buildScene({ key: 'k', en, topic: 'Misc', type: 'sentence' }) as any;
    // book فعل است، نه کتاب
    expect(JSON.stringify(get("It's cheaper if we book in advance"))).not.toContain('book');
    // دلِ کسی را شکستن مریضی نیست
    expect(JSON.stringify(get("I didn't mean to hurt you"))).not.toMatch(/sick|cough/);
    // warm down گرما نیست
    expect(JSON.stringify(get("I'll warm down properly this time"))).not.toContain('"hot"');
    // «the point» اشاره نیست
    const p = get("Let's get to the point");
    expect('none' in p || p.actors[0].pose !== 'point').toBe(true);
  });

  it('هر نشانهٔ حباب تکهٔ Canva دارد', () => {
    const art = JSON.parse(fsx.readFileSync(pathx.resolve(__dirname, '../public/data/art/art.json'), 'utf8'));
    for (const id of SYMBOL_IDS) expect(art.props[id], id).toBeTruthy();
    expect(symbolsFor('The train is delayed')).toEqual(['train', 'hourglass']);
  });

  it('شیءِ نام‌برده روی میز و جلوی آدم‌هاست', () => {
    const s: any = buildScene({ key: 'k', en: 'I would like two bread rolls, please.', topic: 'Food', type: 'sentence' });
    const bread = s.props.find((p: any) => p.id === 'bread');
    expect(bread.hero && bread.front).toBe(true);
    expect(s.props.some((p: any) => p.id === 'table' && p.front)).toBe(true);
  });

  it('وسیلهٔ نقلیه صحنه را بیرون می‌برد و آدم‌ها جا باز می‌کنند', () => {
    const s: any = buildScene({ key: 'k', en: 'I bought a red car.', topic: 'Money', type: 'sentence' });
    expect(['street', 'park', 'station']).toContain(s.place);
    const car = s.props.find((p: any) => p.id === 'car');
    expect(Math.max(...s.actors.map((a: any) => a.x))).toBeLessThan(car.x - 100);
  });

  it('واژهٔ دوپهلو شیء نمی‌سازد', () => {
    const s: any = buildScene({ key: 'k', en: 'Do you have a table for two?', topic: 'Food', type: 'question' });
    expect((s.props || []).length).toBe(0);
  });

  it('تشخیص کارتِ «چیز»', () => {
    expect(isThingCard({ key: 'k', en: 'Green salad', topic: 'Food', type: 'phrase' })).toBe(true);
    expect(isThingCard({ key: 'k', en: 'See you later', topic: 'Food', type: 'phrase' })).toBe(false);
    expect(isThingCard({ key: 'k', en: 'Where is it?', topic: 'Food', type: 'phrase' })).toBe(false);
  });

  it('هر وسیله اندازه دارد و چیزهای روی میز از سر آدم بزرگ‌تر نیستند', () => {
    const art = JSON.parse(fsx.readFileSync(pathx.resolve(__dirname, '../public/data/art/art.json'), 'utf8'));
    for (const id of Object.keys(art.props)) expect(PROP_META[id], id).toBeTruthy();
    for (const [id, m] of Object.entries(PROP_META)) if (m.where === 'table') expect(m.h * 1.5, id).toBeLessThanOrEqual(46);
    expect(propMeta('unknown-thing').where).toBe('table');
  });

  it('واژه‌های دیکشنری که وسیله یا حیوان‌اند تکهٔ Canva دارند', () => {
    const art = JSON.parse(fsx.readFileSync(pathx.resolve(__dirname, '../public/data/art/art.json'), 'utf8'));
    for (const id of ['salad', 'juice', 'towel', 'pencil']) expect(art.props[id], id).toBeTruthy();
    for (const id of ['whale', 'fox', 'bee']) expect(art.animals[id], id).toBeTruthy();
  });
});

describe('اصطلاح‌ها تصویر لفظی نمی‌گیرند (گزارش مریم: «rain check» با ابر باران و چنگال)', () => {
  it('اصطلاح شناخته‌شده حتی با نوع phrase بدون تصویر است', () => {
    for (const en of ["Let's take a rain check on dinner.", 'I have been feeling under the weather lately.', 'Let me sleep on it.', 'The ball is in your court.', "It's not my cup of tea"])
      expect(buildScene({ key: 'k', en, topic: 'Social', type: 'phrase' }), en).toEqual({ none: 'no-anchor' });
  });
  it('نشانهٔ مجازی وقتی ترجمه‌ها آن را ندارند حذف می‌شود', () => {
    const fig: any = buildScene({ key: 'k', en: 'The weather is nice today.', topic: 'Weather', type: 'sentence', alt: 'het weer is mooi vandaag | das wetter ist heute schön' });
    expect(JSON.stringify(fig)).not.toContain('rain');
    const lit: any = buildScene({ key: 'k', en: "There's a storm coming", topic: 'Weather', type: 'sentence', alt: 'er komt onweer aan | ein gewitter kommt' });
    expect(JSON.stringify(lit)).toContain('rain-cloud');
  });
  it('«park that» پارک نیست', () => {
    const s: any = buildScene({ key: 'k', en: "Let's park that and come back to it after lunch", topic: 'Work', type: 'sentence', alt: 'laten we dat even parkeren en na de lunch terugkomen' });
    expect(s.place).not.toBe('park');
  });
});

describe('واژه‌های دوپهلو نشانهٔ غلط نمی‌آورند (بازبینی صحنه‌ها، ۳۰ نوامبر)', () => {
  const sc = (en: string, alt?: string) => JSON.stringify(buildScene({ key: 'k' + en, en, topic: 'Social', type: 'sentence', alt }));
  it('نفی «agree» دست‌دادن نیست', () => expect(sc("I don't really agree", 'ik ben het er niet mee eens')).not.toContain('handshake'));
  it('«carefully» هشدار و ترس نیست', () => expect(sc('We need to weigh the pros and cons more carefully.')).not.toMatch(/warning|scared|exclaim/));
  it('«my phone keeps freezing» سرما نیست', () => expect(sc('My phone keeps freezing')).not.toContain('"cold"'));
  it('«the last course» مدرسه نیست', () => expect(sc("I'd sooner skip dessert than rush the last course.", 'ik sla liever het dessert over dan de laatste gang')).not.toContain('school'));
  it('«is a joke» خنده نیست', () => expect(sc('The fixture list is a joke')).not.toContain('laugh'));
  it('«I\'d love to come» قلب عاشقانه نیست', () => expect(sc("Thanks for inviting me, I'd love to come")).not.toMatch(/hearts|"love"/));
  it('«miss the bus» قلب نیست و «last minute» کرنومتر نیست', () => {
    expect(sc('She might have missed the bus')).not.toContain('heart');
    expect(sc('I bottled it at the last minute')).not.toContain('stopwatch');
  });
});

describe('بازبینی دوم صحنه‌ها: مکان از موضوع، اشیاء و اصطلاح‌های بیشتر', () => {
  const sc = (en: string, topic = 'Social', alt?: string) => JSON.stringify(buildScene({ key: 'k' + en, en, topic, type: 'sentence', alt }));
  it('موضوع «سفر» به‌تنهایی ایستگاه قطار نمی‌سازد', () => expect(sc('Could I have an extra towel?', 'Travel')).not.toContain('station'));
  it('«the last train» ایستگاه است', () => expect(sc('I have to catch the last train.', 'Travel')).toContain('station'));
  it('«hot air balloon» توپ نیست و «dress code» لباس نیست', () => {
    expect(sc('around the world in a hot air balloon')).not.toContain('"ball"');
    expect(sc("What's the dress code?")).not.toContain('"dress"');
  });
  it('«throw me under the bus»، «I don\'t buy that»، «learned my lesson» تصویر لفظی ندارند', () => {
    for (const en of ["Don't throw me under the bus.", "I don't buy the official line on this", 'I learned my lesson']) expect(sc(en), en).toBe('{"none":"no-anchor"}');
  });
  it('«as far as I\'m concerned» نگرانی نیست و «a warmer sign-off» گرما نیست', () => {
    expect(sc("As far as I'm concerned, it's fine")).not.toContain('worried');
    expect(sc('Little does a warmer sign-off repair a cold first paragraph.')).not.toContain('"hot"');
  });
  it('«park that clause» پارک نیست و «figures are locked» قفل نیست', () => {
    expect(sc("We'll park that clause and come back after lunch")).not.toContain('"park"');
    expect(sc("I'll loop you in once the figures are locked", 'Work', 'ik betrek je erbij zodra de cijfers vaststaan')).not.toContain('padlock');
  });
});
