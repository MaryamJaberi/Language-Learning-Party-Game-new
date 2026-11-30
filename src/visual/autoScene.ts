import type { Actor, EffectPlacement, Expression, Pose, PropPlacement, SceneSpec } from './types';
import { allEntries } from './lexicon';
import { GROUND } from './places';
import { propMeta, OUTDOOR } from './propMeta';
import { symbolsFor, ABSTRACT_SYMBOLS } from './symbols';

/**
 * ساختن خودکار صحنه برای یک کارت از روی متن انگلیسی‌اش و موضوعش.
 * قاعده‌ها ساده و قابل خواندن‌اند؛ صحنه‌های دست‌نوشته (curatedScenes) همیشه بر این‌ها مقدم‌اند.
 * شرح کامل قاعده‌ها: docs/card-image-logic.md
 *
 * قاعدهٔ اصلی: «تصویر بی‌ربط بدتر از بی‌تصویری است.»
 *   الف) کارتِ «چیز» (اسم: سالاد سبز، قهوهٔ داغ) → خودِ آن چیز، بزرگ و تنها. اگر نقاشی‌اش را نداریم: بدون تصویر.
 *   ب) کارتِ «گفته» (جمله، پرسش، عبارت) → «کجا، بین چه کسانی و با چه حسی گفته می‌شود؟»
 *        ۱. مکان از واژه‌های جمله، وگرنه از موضوع کارت
 *        ۲. گوینده و شنونده از فامیل (هر مکان آدم‌های خودش را دارد؛ دکتر، گارسون، معلم…)
 *        ۳. حالت چهره و ژست از واژه‌های احساس و کار
 *        ۴. یک شیء از واژه‌های جمله، و نشانه‌ها (سرفه، باران، ساعت…)
 *      صحنه فقط وقتی نشان داده می‌شود که دست‌کم یک «لنگر» از خود جمله در آن دیده شود
 *      (مکانِ نام‌برده، آدمِ نام‌برده، احساس، کار، شیء یا نشانه). دو آدم که بی‌دلیل ایستاده‌اند تصویر نیست.
 */

export interface CardInfo {
  key: string;
  en: string;
  topic?: string;
  type?: string;
  /** ترجمهٔ همین کارت در زبان‌های دیگر (هلندی، آلمانی، فرانسوی…) کنار هم؛ برای سنجیدن این‌که واژهٔ انگلیسی لفظی است یا مجازی */
  alt?: string;
}

/**
 * اصطلاح‌هایی که در دیتابیس نوعشان «phrase» است ولی معنی لفظی ندارند («rain check» باران نیست).
 * تصویر لفظی از این‌ها گمراه‌کننده است؛ پس بدون تصویر می‌مانند.
 */
const FIGURATIVE = /\b(rain ?check|piece of cake|break a leg|under the weather|hit the (sack|hay|road|books)|cost an arm and a leg|spill the beans|let the cat out|on cloud nine|once in a blue moon|call it a day|cut corners|beat around the bush|bite the bullet|break the ice|the ball is in your court|cold feet|cold shoulder|hang in there|get the ball rolling|in hot water|keep an eye on|out of the blue|pull (someone's|your|my) leg|over the moon|rings a bell|sit tight|take it easy|time flies|up in the air|wrap (it|things) up|on the same page|a long shot|back to square one|by the skin of|cup of tea|cut to the chase|easier said than done|get out of hand|hit the nail|in the same boat|it's raining cats|kill two birds|last straw|miss the boat|no pain,? no gain|on the ball|on the fence|play it by ear|see eye to eye|sleep on it|speak of the devil|tie the knot|under my skin|walk in the park|when pigs fly|you can say that again|food for thought|keep your fingers crossed|fingers crossed|head over heels|in a nutshell|jump the gun|let off steam|make ends meet|on thin ice|piece of my mind|ring a bell|cat got your tongue|elephant in the room|tip of the iceberg|under the table|through the roof|out of the woods|go the extra mile|bark up the wrong tree|cry over spilled milk|break the bank|burn the midnight oil|steal (my|the) thunder|the best of both worlds|blessing in disguise|add fuel to the fire|draw the line|get cold feet|get your act together|hold your horses|in the bag|lose your touch|on the tip of my tongue|pull yourself together|throw in the towel|you're pulling my leg|a dime a dozen|a penny for your thoughts|feel blue|feeling blue|green with envy|see red|red tape|white lie|black sheep|in the red|in the black|yellow-bellied|it's a deal|cool as a cucumber|full of beans|drive (me|you|him|her) (up the wall|crazy|nuts)|go bananas|bun in the oven|couch potato|top banana|bring home the bacon|butter (someone|him|her) up|egg on (my|your) face|bread and butter|big cheese|sour grapes|hot potato|apple of my eye|spill the tea|take with a grain of salt|grain of salt|one swallow|under the bus|(don't|do not|didn't) buy (it|that|this|the)|learn(ed|t)? (my|your|his|her|their|our|a) lesson|bird in the hand|('s| is) on me|on the house|long story short|take (this|it|that) offline|agree to disagree|no idea|train of thought|at face value|heavy lifting|moving target|paper trail)\b/;

/**
 * نشانه‌های عینی و واژه‌هایشان در زبان‌های دیگر. اگر انگلیسی «rain» دارد ولی هیچ ترجمه‌ای «باران» ندارد، باران مجازی است و کشیده نمی‌شود.
 * فقط برای نشانه‌هایی که در اصطلاح‌ها زیاد مجازی به کار می‌روند (هوا، کیک، هدیه، جایزه، سرد و گرم). بقیه (ماشین برای «رانندگی کن») اغلب بدون نام‌بردن در ترجمه هم درست‌اند و سنجیده نمی‌شوند.
 */
const LITERAL: Record<string, RegExp> = {
  padlock: /slot|vergrendel|verrou|cerradura|cerrad|bloque|serratura|lucchet|chiud|tranca|cadeado|zamek|zamkn|kilit|замок|замкн|sleutel|schlüssel|clé|llave|chiave|chave|klucz|anahtar|ключ|wachtwoord|passwort|kennwort|mot de passe|contraseña|password|senha|hasło|şifre|пароль|beveilig|sicher|sécur|segur|sicurez|bezpiecz|güvenl|безпек|privacy|privé|privat|confiden|vertrouwel|vertraul|tweestaps|zwei-faktor|deux facteurs|dos factores|authent|pincode|pin|buitengesloten|ausgesperrt|enfermé|encerrad|chius/i,
  box: /pakket|paket|pakje|colis|paquet|paquete|pacco|pacote|paczk|посил|parcel|levering|lieferung|zustell|livraison|livr|entrega|consegna|dostaw|teslimat|доставк|zending|sendung|envoi|envío|spedi|envio|przesył|gönderi|koerier|kurier|coursier|mensajer|corriere|kargo|bezorg|order|bestell|commande|pedido|ordine|encomenda|zamówien|sipariş|замовл/i,
  train: /trein|zug|bahn|train|tren|treno|comboio|pociąg|tren|потяг|perron|bahnsteig|quai|andén|binario|plataforma|peron|станц|station|bahnhof|gare|estación|stazione|estação|dworzec|istasyon/i,
  scale: /wet|recht|gericht|richter|advoca|anwalt|avocat|abogad|avvocat|advogad|adwokat|avukat|адвокат|loi|ley|legge|lei|prawo|hukuk|закон|tribunal|tribunale|sąd|mahkeme|суд|juge|juez|giudice|juiz|sędzi|hakim|судд|claim|eis|anspruch|réclamation|reclam|reivindic|roszcz|talep|позов|klacht|beschwerde|plainte|queja|reclamo|litig|dispuut|streit|disput|contenci|spór|uyuşmazlık|спір|aansprak|haftung|responsab/i,
  'grad-cap': /school|schule|école|ecole|escuela|scuola|escola|szkoł|okul|школ|cursus|kurs|cours|curso|corso|studie|studi|étud|estud|universit|hogeschool|hochschule|examen|prüfung|exam|esame|egzamin|sınav|іспит|les |lessen|unterricht|leçon|lección|lezione|aula|lekcj|ders|урок|leraar|lehrer|professeur|profesor|insegnant|nauczyc|öğretmen|вчител|student|leerling|schüler|élève|alumno|alunno|aluno|uczeń|öğrenci|учн|diploma|diplôme|dyplom|диплом|opleiding|ausbildung|formation|formación|formazione|formação|szkoleni|eğitim|навчан|training|klas|klasse|classe|clase|klasa|sınıf|клас/i,
  'rain-cloud': /onweer|gewitter|unwetter|storm|orage|tormenta|tempest|temporal|burz|fırtına|гроз|regen|regn|pluie|pleu|lluv|piov|chuv|deszcz|yağmur|дощ/i,
  rain: /regen|regn|pluie|pleu|lluv|piov|chuv|deszcz|yağmur|дощ/i,
  snow: /sneeuw|schnee|neige|niev|neve|śnieg|kar|сніг/i,
  sun: /zomer|sommer|été|verano|estate|verão|lato|yaz|літ|zon|sonn|soleil|sol|zonnig|słońc|güneş|сонц/i,
  cake: /dessert|toetje|nagerecht|nachtisch|nachspeise|postre|dolce|sobremesa|deser|tatlı|verjaardag|jarig|geburtstag|anniversaire|cumpleaños|compleanno|aniversário|urodzin|doğum|день народж|taart|cake|kuchen|torte|gâteau|gateau|pastel|tarta|torta|bolo|ciast|pasta|торт/i,
  gift: /verjaardag|jarig|geburtstag|anniversaire|cumpleaños|compleanno|aniversário|urodzin|doğum|день народж|cadeau|kado|geschenk|regalo|hediye|prezentu |prezent |подар/i,
  trophy: /win|gewonnen|gewinn|sieg|prijs|preis|prix|premio|prêmio|nagrod|ödül|kampioen|champion|ganar|gagn|vinc|ganh|wygr|kazan|перемо/i,
  cold: /koud|kalt|froid|frío|frio|freddo|zimn|soğuk|холод|ijs|eis|vriez|frier|gel/i,
  hot: /heet|warm|heiß|heiss|chaud|calor|calient|caldo|quente|gorąc|sıcak|жар|спек/i,
};

/** آیا این نشانه با ترجمه‌ها جور است؟ (اگر ترجمه یا نقشه‌ای نداریم، فرض می‌کنیم لفظی است) */
function literal(id: string, alt?: string): boolean {
  const re = LITERAL[id];
  if (!re || !alt) return true;
  return re.test(alt);
}

/** none = عمداً بدون تصویر. want = اسمی که اگر نقاشی‌اش ساخته شود کارت تصویردار می‌شود */
export type SceneResult = SceneSpec | { lex: string } | { none: 'no-art' | 'no-anchor'; want?: string };

/** واژه‌هایی که نشان می‌دهند متن «گفته» است، نه اسمِ یک چیز */
const SAYING_WORDS = /\b(i|i'm|i'll|i'd|i've|you|you're|we|we're|they|he|she|it|it's|is|are|was|were|am|be|do|does|did|don't|can|can't|could|will|would|should|shall|let's|please|thanks|thank|sorry|hello|hi|hey|bye|goodbye|yes|no|not|how|what|where|when|why|who|which|there|here|this|that|my|your|our|me|us|to|of course|good (morning|afternoon|evening|night)|see you|excuse|welcome|cheers|congratulations)\b/;
const THING_TOPIC = /food|drink|shop|cloth|object|animal|house|home|furnitur|kitchen|transport|vehicle|body|nature|weather|places|city|family|occupation|job|CAT_/i;

/** کارتِ «چیز»: اسم یا گروه اسمی کوتاه، بدون فعل و ضمیر */
export function isThingCard(card: CardInfo): boolean {
  const raw = (card.en || '').trim();
  const words = raw.split(/\s+/).filter(Boolean);
  if (!words.length || words.length > 4 || /[?!]/.test(raw)) return false;
  if (['sentence', 'question', 'idiom'].includes(card.type || '')) return false;
  if (SAYING_WORDS.test(' ' + raw.toLowerCase() + ' ')) return false;
  if (card.type === 'vocabulary' || card.type === 'word' || card.type === 'dictionary') return true;
  return THING_TOPIC.test(card.topic || '') || !!lexForWord(words[words.length - 1]);
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
const has = (t: string, re: RegExp) => re.test(t);

// ---------- ۱. مکان
export const PLACE_WORDS: Array<[RegExp, string]> = [
  [/\b(doctor|hospital|clinic|nurse|medicine|pill|prescription|symptom|fever|pharmac\w*|dentist|appointment with)\b/, 'doctor'],
  [/\b(restaurant|menu|waiter|order(ing)? food|the bill|table for|dinner reservation)\b/, 'restaurant'],
  [/\b(caf[eé]|coffee|latte|espresso|cappuccino)\b/, 'cafe'],
  [/\b(kitchen|cook|recipe|oven|fridge|boil|bake|fry|dishes)\b/, 'kitchen'],
  [/\b(shop|store|supermarket|buy|bought|price|discount|refund|return (this|these|it|them)|cheaper|expensive|receipt|cashier|checkout|sale)\b/, 'shop'],
  [/\b(bank|bank account|loan|mortgage|bank transfer|atm|withdraw|cash machine)\b/, 'bank'],
  [/\b(the train|a train|by train|trains|the (last|next|first|earlier|later|night|fast) train|train station|station|platform|tram|metro|subway)\b/, 'station'],
  [/\b(plane|flight|airport|boarding|boarding gate|passport|luggage|check-in|connecting flight)\b/, 'airport'],
  [/\b(beach|sea|swim|sunbath\w*|holiday|vacation)\b/, 'beach'],
  [/\b(school|class|classroom|teacher|homework|exam|lesson|course|student|university|study|studying)\b/, 'school'],
  [/\b(office|meeting|boss|manager|colleague|deadline|email|interview|client|presentation|salary|hiring|job)\b/, 'office'],
  [/\b(bed|bedroom|sleep|asleep|nap|wake up|woke up|alarm)\b/, 'bedroom'],
  [/\b(park|go for a walk|garden|picnic|nature)\b/, 'park'],
  [/\b(street|traffic|bus|car|bike|bicycle|cycle|drive|driving|crossing)\b/, 'street'],
];
export const TOPIC_PLACE: Array<[RegExp, string]> = [
  [/health|emergenc|body/i, 'doctor'],
  [/food|restaurant|drink|ordering/i, 'restaurant'],
  [/shop/i, 'shop'],
  [/money|bank/i, 'bank'],
  [/work|job|occupation|negotiation|business|interview|appointments|admin|bureaucra|legal/i, 'office'],
  [/educat|school|language|library/i, 'school'],
  [/weather|nature|environment|sport/i, 'park'],
  [/city|places/i, 'street'],
];

function pickPlace(t: string, topic = ''): string {
  for (const [re, p] of PLACE_WORDS) if (has(t, re)) return p;
  for (const [re, p] of TOPIC_PLACE) if (re.test(topic)) return p;
  return 'home';
}

// ---------- ۲. آدم‌ها
const CAST: Record<string, string[]> = {
  home: ['rosa', 'yusuf', 'leila', 'sam', 'omid', 'zara', 'sofia', 'tony', 'nika', 'adam', 'mia', 'timo'],
  kitchen: ['dani', 'zara', 'rosa', 'leila', 'timo', 'mia'],
  doctor: ['yusuf', 'rosa', 'leila', 'ryan', 'adam'],
  restaurant: ['adam', 'nika', 'sofia', 'tony', 'eva', 'omid'],
  cafe: ['nika', 'adam', 'sofia', 'sara', 'luca', 'eva'],
  shop: ['rosa', 'eva', 'luca', 'sam', 'marta'],
  bank: ['sam', 'nora', 'luca', 'kim', 'rosa'],
  station: ['marta', 'omid', 'sofia', 'tony', 'eva'],
  airport: ['marta', 'tony', 'sofia', 'eva', 'kim'],
  beach: ['marta', 'tony', 'sara', 'rona', 'timo'],
  school: ['nika', 'ryan', 'rona', 'timo', 'eva'],
  office: ['sam', 'nora', 'luca', 'adam', 'zara', 'sofia'],
  bedroom: ['adam', 'nika', 'mia', 'timo', 'ryan'],
  park: ['marta', 'sara', 'eva', 'rona', 'omid', 'timo'],
  street: ['eva', 'omid', 'kim', 'luca', 'sara', 'tony'],
};
/** کسی که در آن مکان «کار می‌کند» و گاهی شنونده است */
const STAFF: Record<string, string> = {
  doctor: 'job:doctor', restaurant: 'job:waiter', shop: 'job:cashier', school: 'job:teacher', bank: 'nora', cafe: 'zara',
};
/** کارت‌هایی که دربارهٔ کسی هستند که حضورش واضح است */
export const PERSON_WORDS: Array<[RegExp, string]> = [
  [/\b(police|officer)\b/, 'job:police'],
  [/\b(doctor)\b/, 'job:doctor'],
  [/\b(nurse)\b/, 'job:nurse'],
  [/\b(teacher)\b/, 'job:teacher'],
  [/\b(waiter|waitress)\b/, 'job:waiter'],
  [/\b(chef)\b/, 'job:chef'],
  [/\b(pilot)\b/, 'job:pilot'],
  [/\b(driver)\b/, 'job:driver'],
  [/\b(baby)\b/, 'job:baby'],
  [/\b(grandma|grandmother|granny)\b/, 'rosa'],
  [/\b(grandpa|grandfather)\b/, 'yusuf'],
  [/\b(kids?|children|son|daughter)\b/, 'timo'],
  [/\b(dog|puppy)\b/, 'biscuit'],
  [/\b(cat|kitten)\b/, 'pepper'],
  [/\b(parrot|bird)\b/, 'coco'],
];

// ---------- ۳. احساس و ژست
export const MOODS: Array<[RegExp, Expression, Expression?]> = [
  // [الگو، حالت گوینده، حالت شنونده]
  [/\b(watch out|look out|be careful|careful!|help!|stop!|fire!|on fire|there's a fire)(?![a-z])|\bemergency\b(?! (fund|contact|number|exit))/, 'scared', 'surprised'],
  [/\b(sorry|apolog\w*|my bad|my fault)\b/, 'sad', 'neutral'],
  [/\b(angry|annoy\w*|unacceptable|ridiculous|how dare|no right|fed up|stop it|cut it out|leave me alone|not what we agreed|on purpose|throw me under)\b/, 'angry', 'worried'],
  [/\b(worried|afraid(?! (i|we|that|not|so)\b)|(?<!as far as (i'm|i am|we're|we are) )concern\w*|nervous|anxious|stress|hope (everything|it)|scared|panic)\b/, 'worried', 'worried'],
  [/\b(sick|ill|cough|fever|headache|ache|flu|a cold|dizzy|allerg\w*)\b|\b(it|my \w+) hurts?\b|\bin pain\b/, 'sick', 'worried'],
  [/\b(tired|exhausted|sleepy|wiped out)\b/, 'tired', 'neutral'],
  [/\b(sad|miss you|lonely|cry|bad news|passed away)\b/, 'sad', 'sad'],
  [/(?<!(i'd|i would|we'd|would) )\b(love|adore\w*|darling|sweetheart)\b(?! to\b)/, 'love', 'happy'],
  [/\b(haha|funny|kidding|laugh|hilarious)\b|(?<!(is|was|it's|it's just) a )\bjoke\b/, 'laugh', 'laugh'],
  [/\b(wow|no way|can't believe|surprise)\b|\b(really|seriously)\?/, 'surprised', 'happy'],
  [/\b(congrat\w*|great|awesome|wonderful|amazing|perfect|fantastic|excellent|glad|happy|thank|thanks|welcome|enjoy|delicious|fun)\b/, 'happy', 'happy'],
  [/\b(don't understand|what do you mean|confus\w*|not sure|no idea|i wonder|wondering|maybe|perhaps|think so|decide|torn between|second thoughts)\b/, 'thinking', 'neutral'],
  [/\b(hungry|starving)\b/, 'sad', 'happy'],
];
export const POSES: Array<[RegExp, Pose, string?]> = [
  [/\b(hello|hi|hey|good (morning|afternoon|evening)|bye|goodbye|see you|welcome|nice to meet)\b/, 'wave'],
  [/\b(call (me|you|him|her|them|us|back)|phone|ring me|text me)\b/, 'phone', 'phone'],
  [/\b(watch out|look out|be careful|careful!)(?![a-z])/, 'point'],
  [/\b(headache|forgot|oh no)\b/, 'facepalm'],
  [/\b(cough)\b/, 'cough'],
  [/\b(eat|eating|bite|taste)\b/, 'eat'],
  [/\b(coffee)\b/, 'hold', 'coffee'],
  [/\b(tea)\b/, 'hold', 'tea'],
  [/\b(drink|water|thirsty)\b/, 'hold', 'water'],
  [/\b(congrat\w*|we won|hooray|yay|celebrat\w*|great news|(i|we|you) passed)\b/, 'cheer'],
  [/\b(hug|miss you)\b/, 'hug'],
  [/\b(sign|form|write|fill (in|out))\b/, 'write', 'pen'],
  [/\b(reading|novel|read (a|the|my|this) book)\b/, 'hold', 'book'],
  [/\b(pay(?! attention)|money|cash|price|cost)\b/, 'hold', 'money'],
  [/\b(card)\b/, 'hold', 'card'],
  [/\b(gift|birthday present)\b/, 'hold', 'gift'],
  [/\b(laptop|computer|email)\b/, 'hold', 'laptop'],
  [/\b(think|wonder|hmm|let me see|let me think|sleep on it)\b/, 'think'],
  [/\b(look at|look!|over there|which one)\b|\b(this|that) one\b(?! (step|more|day|time|thing))/, 'point'],
  [/\b(i don't know|no idea|whatever|who knows|doesn't matter)\b/, 'shrug'],
  [/\b(sit|seat|have a seat)\b/, 'sit'],
  [/\b(hurry|rush|running late|i'm late|we're late)\b/, 'run'],
  [/\b(oh no|facepalm|forgot|i can't believe i)\b/, 'facepalm'],
];
/** شیئی که روی زمین/میز صحنه گذاشته می‌شود */
export const OBJECT_WORDS: Array<[RegExp, string]> = [
  [/\bumbrella\b/, 'umbrella'], [/\b(my|the|your|car|house) keys?\b/, 'key'], [/\b(my|your|a|the|shopping) bags?\b/, 'bag'], [/\b(suitcase|luggage)\b/, 'suitcase'],
  [/\bticket\b/, 'ticket'], [/\bbus\b/, 'bus'], [/\btrain\b/, 'train'], [/\bcar\b/, 'car'], [/\b(bike|bicycle)\b/, 'bicycle'],
  [/\b(cake|birthday)\b/, 'cake'], [/\bpizza\b/, 'pizza'], [/\bbread\b/, 'bread'], [/\bapples?\b/, 'apple'], [/\bsoup\b/, 'soup'],
  [/\bflowers?\b/, 'flower'], [/\b(clock|what time)\b(?! (in|off|out))/, 'clock'], [/\bcalendar\b/, 'calendar'],
  [/\b(medicine|pills?)\b/, 'medicine-bottle'], [/\b(thermometer|temperature)\b/, 'thermometer'], [/\bshoes?\b/, 'shoe'],
  [/\bshirt\b/, 'shirt'], [/\bdress\b(?! code)/, 'dress'], [/\b(jacket|coat)\b/, 'jacket'], [/\bwashing machine\b/, 'washing-machine'],
  [/\b(ball|football|soccer)\b/, 'ball'], [/\b(guitar|music)\b/, 'guitar'], [/\b(camera|photo)\b/, 'camera'],
  [/\b(map|directions)\b/, 'map'], [/\b(plane|flight)\b/, 'plane'], [/\b(receipt|bill)\b/, 'receipt'], [/\bcart\b/, 'cart'],
];
export const EFFECT_WORDS: Array<[RegExp, EffectPlacement['id'], 'speaker' | 'listener' | 'scene']> = [
  [/\b(rain|raining|rainy)\b/, 'rain', 'scene'],
  [/\b(snow|snowing)\b/, 'snow', 'scene'],
  [/\b(cough)/, 'cough', 'listener'],
  [/\b(late|hurry|deadline|by when|on time|wait|waiting|how long)\b/, 'clock', 'speaker'],
  [/\b(sleep|asleep|nap|sleepy)\b/, 'zzz', 'speaker'],
  [/(?<!(i'd|i would|we'd|would) )\b(love|adore\w*)\b(?! to\b)|\bmiss you\b/, 'hearts', 'speaker'],
  [/\b(idea|plan|suggest|how about|what if)\b/, 'idea', 'speaker'],
  [/\b(music|song|sing|dance)\b|(?<!third )\bparty\b/, 'music', 'speaker'],
  [/\b(hungry|starving)\b/, 'hungry', 'speaker'],
  [/\b(i'm|i am|it's|it is|so|too|very|feel|feeling|bit|really|freezing) (cold|freezing)\b|\b(cold|freezing) (outside|today|in here|weather|day|night|wind)\b|^\s*(cold|freezing)\b/, 'cold', 'speaker'],
  [/\b(hot|boiling)\b|\b(it's|it is|so|too|very|really|nice and|feel) warm\b|\bwarm (today|weather|outside|in here|day)\b/, 'hot', 'speaker'],
  [/\b(price|cost|expensive|cheap|money|pay(?! attention)|discount|refund|charged|salary)\b/, 'money', 'speaker'],
  [/\b(watch out|be careful|careful!|help!|fire!|on fire|there's a fire|stop!|look out)(?![a-z])|\bemergency\b(?! (fund|contact|number|exit))/, 'exclaim', 'speaker'],
  [/\b(congrat\w*|we won|great news|amazing)\b/, 'sparkle', 'listener'],
  [/\b(call (me|you|him|her|them|us|back)|phone|ring me|rang)\b/, 'phone-ring', 'speaker'],
];

/** واژهٔ تک‌کلمه‌ای در دیکشنری تصویری؟ */
let LEX_INDEX: Map<string, string> | null = null;
function lexIndex(): Map<string, string> {
  if (!LEX_INDEX) {
    LEX_INDEX = new Map();
    for (const e of allEntries()) {
      const key = e.en.toLowerCase().replace(/^to /, '').trim();
      LEX_INDEX.set(key, e.id);
      if (!LEX_INDEX.has(e.id)) LEX_INDEX.set(e.id, e.id);
    }
  }
  return LEX_INDEX;
}
export function lexForWord(en: string): string | undefined {
  const w = en.toLowerCase().replace(/[.!?¿¡,"]/g, '').replace(/^(the|a|an|to) /, '').trim();
  return lexIndex().get(w) || lexIndex().get(w.replace(/s$/, ''));
}

/** واژه‌هایی که هم اسم یک وسیله‌اند هم معنی دیگری دارند؛ از روی آن‌ها شیء نمی‌گذاریم */
const AMBIGUOUS = new Set(['book', 'orange', 'pan', 'pot', 'jam', 'iron', 'fan', 'light', 'watch', 'glasses', 'card', 'letter', 'date', 'time',
  // بخشی از خودِ مکان‌اند یا بیشتر مجازی به کار می‌روند (cloud sync، a table for two، the doors are closing)
  'table', 'door', 'window', 'cloud', 'sun', 'moon', 'mirror', 'lamp', 'plate', 'tree', 'bag', 'key', 'bottle', 'comb', 'bucket', 'carpet', 'oven']);
/** یک تصویر فقط یک فکر ساده را نشان می‌دهد؛ جملهٔ بلندتر از این چند فکر دارد و صحنه‌اش گمراه‌کننده می‌شود */
export const MAX_WORDS_FOR_SCENE = 12;
let PROP_WORDS: Map<string, string> | null = null;
/** وسیله‌هایی که در جمله نام برده شده‌اند: اول قاعده‌های دست‌نوشته، بعد هر اسمی که در دیکشنری تصویری «وسیله» است */
function objectsIn(t: string): string[] {
  const out: string[] = [];
  for (const [re, id] of OBJECT_WORDS) if (has(t, re)) out.push(id);
  if (!PROP_WORDS) {
    PROP_WORDS = new Map();
    for (const e of allEntries()) if (e.visual.kind === 'prop') PROP_WORDS.set(e.en.toLowerCase(), e.visual.id);
  }
  for (const w of t.replace(/[^a-z' -]/g, ' ').split(/\s+/)) {
    if (!w || AMBIGUOUS.has(w)) continue;
    const id = PROP_WORDS.get(w) || PROP_WORDS.get(w.replace(/e?s$/, '')) || PROP_WORDS.get(w.replace(/s$/, ''));
    if (id && !out.includes(id)) out.push(id);
  }
  return out;
}

export function buildScene(card: CardInfo): SceneResult {
  const raw = (card.en || '').trim();
  // ترکیب‌هایی که واژه‌هایشان جدا معنی دیگری دارند («hot air balloon» گرما نیست، «dress code» لباس نیست)
  const t = (' ' + raw.toLowerCase().replace(/[’`]/g, "'") + ' ')
    .replace(/\bhot air balloon/g, 'air-balloon').replace(/\bdress code\b/g, 'code').replace(/\bhot (topic|take|potato|seat|spot|desk)\b/g, '$1').replace(/\bcold (call|calling|case|feet|shoulder|turkey)\b/g, '$1');
  const h = hash(card.key);
  /** چیزهایی از خود جمله که در تصویر دیده می‌شوند */
  const anchors: string[] = [];

  // الف) کارتِ «چیز» → خودِ آن چیز از دیکشنری تصویری؛ اگر نقاشی‌اش نیست، بدون تصویر
  if (isThingCard(card)) {
    const words = raw.toLowerCase().replace(/[.,"]/g, '').split(/\s+/);
    const head = words[words.length - 1];
    const lex = lexForWord(raw) || lexForWord(head);
    if (lex) return { lex };
    // نقاشیِ خودِ چیز را نداریم. اگر واژه نشانه‌ای دارد (دوشنبه → تقویم) صحنه با حباب موضوع ساخته می‌شود؛ وگرنه بدون تصویر
    if (!symbolsFor(raw, 1).length) return { none: 'no-art', want: head.replace(/^(the|a|an)$/, '') || raw.toLowerCase() };
  }
  if (raw.split(/\s+/).length <= 2) {
    const lex = lexForWord(raw);
    if (lex) return { lex };
  }
  /** اصطلاح معنی لفظی ندارد («a piece of cake» کیک نیست): نه شیء می‌گذاریم نه ژستِ لفظی؛ فقط حس و حباب «گفتن» */
  const idiom = card.type === 'idiom' || /idiom|phrasal/i.test(card.topic || '') || FIGURATIVE.test(t);
  // اصطلاح معنی لفظی ندارد و هر تصویری از آن یا لفظی است (گمراه‌کننده) یا بی‌ربط: بدون تصویر
  if (idiom) return { none: 'no-anchor' };
  /** جملهٔ بلند چند فکر دارد: شیء وسط صحنه نمی‌گذاریم و فقط حباب موضوع می‌گوید درباره‌ی چیست */
  const longSentence = raw.split(/\s+/).length > MAX_WORDS_FOR_SCENE;

  let place = pickPlace(t, card.topic);
  // «let's park that» یعنی کنار گذاشتن، نه پارک؛ پارک فقط وقتی که ترجمه‌ها هم پارک دارند
  const parkFigurative = place === 'park' && (has(t, /\bpark (this|that|it|these|the (idea|topic|question|clause|discussion))\b/) || !!card.alt && !/(^|[^a-zà-ž])(park|parque|parco|parc|parkı|парк)([^a-zà-ž]|$)/.test(card.alt));
  if (parkFigurative) place = 'home';
  // «the last course» (غذا) یا «of course» مدرسه نیست؛ مدرسه فقط وقتی ترجمه‌ها هم مدرسه/درس دارند
  const schoolFigurative = place === 'school' && !!card.alt && !LITERAL['grad-cap'].test(card.alt);
  if (schoolFigurative) place = 'home';
  if (!parkFigurative && !schoolFigurative && PLACE_WORDS.some(([re]) => has(t, re))) anchors.push('place');
  const effects: EffectPlacement[] = [];
  const props: PropPlacement[] = [];

  // پیشنهاد رفتن پیش دکتر یعنی کسی مریض است و ما هنوز خانه‌ایم (مثال مریم: «بیا بریم دکتر» → دایی نگران، بابابزرگ سرفه)
  const goToDoctor = has(t, /\b(let's|let us|shall we|should|we need to|you need to|go|take you|see)\b[^.?!]*\b(doctor|hospital)\b/);
  if (goToDoctor) { place = 'home'; anchors.push('place'); }

  // آدم‌ها
  const cast = CAST[place] || CAST.home;
  let speaker = cast[h % cast.length];
  let listener = cast[(h >>> 5) % cast.length];
  if (listener === speaker) listener = cast[(cast.indexOf(speaker) + 1) % cast.length];
  if (STAFF[place] && !goToDoctor && h % 3 !== 0) listener = STAFF[place];
  for (const [re, who] of PERSON_WORDS) {
    if (has(t, re) && !(goToDoctor && who === 'job:doctor')) {
      if (who !== speaker) listener = who;
      anchors.push('person');
      break;
    }
  }
  if (goToDoctor) {
    speaker = ['omid', 'leila', 'sam', 'zara'][h % 4];
    listener = ['yusuf', 'rosa'][(h >>> 3) % 2];
  }

  // حالت‌ها
  let sExpr: Expression = 'neutral';
  let lExpr: Expression = 'neutral';
  for (const [re, s, l] of MOODS) {
    if (has(t, re)) {
      sExpr = s;
      lExpr = l || 'neutral';
      anchors.push('mood');
      break;
    }
  }
  // «من مریضم» → گوینده مریض است؛ «تو مریضی؟» → شنونده
  const sickWords = /\b(sick|ill|cough|fever|headache|ache|flu|dizzy)\b|\b(it|my \w+|\w+ really) hurts?\b|\bin pain\b/;
  if (has(t, sickWords)) {
    const aboutMe = has(t, /\b(i|i'm|i've|my|me)\b/);
    if (aboutMe && !goToDoctor) { sExpr = 'sick'; lExpr = 'worried'; } else { sExpr = 'worried'; lExpr = 'sick'; }
  }
  // «من باید برم دکتر» → خود گوینده مریض است؛ «تو/بیا بریم» → شنونده
  const iNeedDoctor = goToDoctor && has(t, /^\s*i\b|\bi need\b|\bi have to\b|\bi should\b/) && !has(t, /\b(you|let's)\b/);
  if (goToDoctor) { sExpr = iNeedDoctor ? 'sick' : 'worried'; lExpr = iNeedDoctor ? 'worried' : 'sick'; }
  if (sExpr === 'neutral' && raw.endsWith('?')) lExpr = 'thinking';
  if (sExpr === 'neutral') sExpr = h % 2 ? 'happy' : 'neutral';

  // ژست
  let sPose: Pose = 'stand';
  let sHolds: string | undefined;
  for (const [re, pose, holds] of idiom ? [] : POSES) {
    if (has(t, re)) {
      sPose = pose;
      sHolds = holds;
      anchors.push('pose');
      break;
    }
  }
  let lPose: Pose = 'stand';
  if (lExpr === 'sick') lPose = 'cough';
  // «کجاست؟ / چطور برم؟» → شنونده راه را نشان می‌دهد
  if (has(t, /^\s*(where|how do i get|which way)\b/)) { anchors.push('pose'); lPose = 'point'; lExpr = 'happy'; if (sExpr === 'happy' || sExpr === 'neutral') sExpr = 'thinking'; }
  if (sExpr === 'angry' && sPose === 'stand') sPose = 'point';
  if (lExpr === 'angry' || (sExpr === 'angry' && h % 2)) lPose = 'cross';
  if (sExpr === 'worried' && lExpr === 'sick') sPose = 'comfort';
  if (iNeedDoctor) { lPose = 'comfort'; }
  if (sExpr === 'thinking' && sPose === 'stand') sPose = 'think';
  if (sExpr === 'sick' && sPose === 'stand') sPose = has(t, /\bhead/) ? 'facepalm' : 'cough';

  const actors: Actor[] = [
    { who: speaker, x: 135, facing: 'right', expression: sExpr, pose: sPose, holds: sHolds, speaking: true },
    { who: listener, x: 268, facing: 'left', expression: lExpr, pose: lPose },
  ];
  // حیوان‌ها کوچک‌اند و کنار پای آدم‌ها می‌نشینند
  if (['biscuit', 'pepper', 'coco'].includes(listener)) {
    actors[1] = { who: listener, x: 250, facing: 'left' };
  }

  // شیء: همان که در جمله نام برده شده. جایش را نوع وسیله تعیین می‌کند (propMeta)
  for (const id of longSentence || idiom ? [] : objectsIn(t)) {
    if (id === sHolds) continue;
    if (!literal(id, card.alt)) continue;
    const meta = propMeta(id);
    // وسیلهٔ نقلیه وسط اتاق معنی ندارد: صحنه بیرون می‌رود
    if (meta.where === 'vehicle' && !OUTDOOR.includes(place)) place = 'street';
    if (meta.where === 'sky') props.push({ id, x: 338, y: 62, hero: true });
    else if (meta.where === 'table') {
      // چیز کوچک روی میز، جلوی دو نفر: دیده می‌شود و معلق نمی‌ماند
      props.push({ id: 'table', x: 202, y: GROUND + 10, front: true });
      props.push({ id, x: 202, y: GROUND - 54, hero: true, front: true });
    } else {
      // چیز بزرگ کنار صحنه می‌ایستد و آدم‌ها جا باز می‌کنند تا رویش نیفتند
      props.push({ id, x: meta.where === 'vehicle' ? 318 : 340, y: GROUND + 10, hero: true });
      actors[0].x = 78; actors[1].x = 178;
    }
    anchors.push('object');
    break;
  }

  // نشانه‌ها
  for (const [re, id, on] of EFFECT_WORDS) {
    if (!has(t, re)) continue;
    if (effects.some((e) => e.id === id)) continue;
    if (!literal(id, card.alt)) continue;
    if (on === 'scene') effects.push({ id });
    else effects.push({ id, on: on === 'speaker' ? 0 : 1 });
    anchors.push('effect');
    if (effects.length >= 2) break;
  }
  if (lExpr === 'sick' && !effects.some((e) => e.id === 'cough')) effects.push({ id: 'cough', on: 1 });
  if (sExpr === 'sick' && sPose === 'cough' && !effects.some((e) => e.id === 'cough')) effects.push({ id: 'cough', on: 0 });
  if (effects.length > 3) effects.length = 3;
  if (sExpr === 'worried' && effects.length < 3) effects.push({ id: 'sweat', on: 0 });
  if (sExpr === 'angry') effects.push({ id: 'anger', on: 0 });
  if (raw.endsWith('?') && effects.length === 0 && sExpr === 'thinking') effects.push({ id: 'question', on: 0 });

  const night = has(t, /\b(night|tonight|evening|midnight|sleep|asleep|dark)\b/);
  if (effects.some((e) => e.id === 'rain' || e.id === 'snow') && ['home', 'kitchen', 'office', 'bedroom', 'shop', 'bank', 'school', 'doctor', 'restaurant', 'cafe'].includes(place)) {
    place = h % 2 ? 'street' : 'park';
  }

  if (night) anchors.push('time');

  // حباب موضوع: نشانهٔ چیزی که جمله درباره‌اش است، بالای سر گوینده.
  // اگر هیچ واژه‌ای نشانه نداشت و صحنه هم لنگری از جمله ندارد، نشانهٔ موضوع کارت می‌آید؛ پس هیچ صحنه‌ای «دو آدمِ بی‌دلیل» نیست.
  const shown = new Set<string>([...props.map((p) => p.id), ...(sHolds ? [sHolds] : [])]);
  const hasHero = props.some((p) => p.hero);
  const sport = /sport|exercise|fitness/i.test(card.topic || '') || has(t, /\b(football|soccer|tennis|referee|goal|score|stadium)\b/);
  // فقط نشانه‌هایی از واژه‌های دقیق خودِ جمله؛ نشانهٔ «موضوع کارت» دیگر جای خالی را پر نمی‌کند
  // «I don't agree / never agreed / disagree» دست‌دادن نیست
  const negated = (id: string) => id === 'handshake' && has(t, /\b(don't|do not|didn't|did not|never|not|can't|cannot|won't|disagree\w*)\b[^.?!]{0,12}\bagree/);
  const items = symbolsFor(raw, 3, { strongOnly: true, sport }).filter((id) => !shown.has(id) && literal(id, card.alt) && !negated(id)).slice(0, hasHero ? 1 : 2);
  if (items.some((id) => !ABSTRACT_SYMBOLS.has(id))) anchors.push('symbol');

  // دروازهٔ ربط: صحنه فقط وقتی که چیزی دیدنی از خودِ جمله در آن باشد.
  // حالت «خوشحال» از «ممنون» یا یک حباب حرف/علامت سؤال، تصویر را به جمله ربط نمی‌دهد.
  const strongAnchors = anchors.filter((a) => a !== 'mood' || (sExpr !== 'happy' && sExpr !== 'neutral'));
  if (!strongAnchors.length) return { none: 'no-anchor' };
  // جملهٔ بلند چند فکر دارد؛ فقط وقتی تصویر می‌گیرد که آدم یا شیئی را صریح نام برده باشد
  if (longSentence && !anchors.some((a) => a === 'person' || a === 'object')) return { none: 'no-anchor' };
  const speakerIsPerson = !['biscuit', 'pepper', 'coco'].includes(speaker);
  const bubbleItems = items.filter((id) => !ABSTRACT_SYMBOLS.has(id) || items.length === 1 && strongAnchors.length > 1);
  const bubble = bubbleItems.length && speakerIsPerson ? { on: 0, items: bubbleItems } : undefined;
  // حباب همان حرفِ این نشانه‌های کوچک را می‌زند؛ دوتایی شلوغ می‌شود
  const SAID_BY_BUBBLE = ['idea', 'question', 'clock', 'money', 'phone-ring', 'hungry'];
  const fx = bubble ? effects.filter((e) => !(e.on === 0 && SAID_BY_BUBBLE.includes(e.id))) : effects;

  return { place, time: night ? 'night' : 'day', actors, props, effects: fx, ...(bubble ? { bubble } : {}) };

}
