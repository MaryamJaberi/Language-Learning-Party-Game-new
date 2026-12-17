import { LanguageCard, Language } from '../types';
import { UNIVERSAL_CONCEPTS } from '../multiLangDictionary';
import { CURATED_LANGUAGE_CARDS } from '../cardsData';

/**
 * Psychometric Test & Distractor Design Engine
 * ----------------------------------------------------
 * Designs pedagogically rigorous, structurally parallel, and genuinely tricky
 * multiple-choice distractors across all CEFR levels (Pre-A1/A0 through C2).
 *
 * Principles (Cambridge / NT2 / Goethe / ACTFL item-writing standards):
 * 1. Surface & Grammatical Parity: Questions match questions, statements match statements,
 *    neutral phrases never mix with exclamation idioms (e.g. no "Helaas pindakaas!" next to "Centraal Station").
 * 2. Minimal-Pair Psychometric Traps: Generates 1–2 grammatically valid, unambiguously-wrong
 *    near-miss traps via semantic-sibling, antonym, question-word, time/number, or modal swaps.
 * 3. High-Confusion Domain Scoring: Rewards same-topic domain, shared lexical roots,
 *    same opening frame, and orthographic bigram similarity; penalizes unrelated topics.
 * 4. Strict Safety Guards: Never offers synonyms, substrings, or above-horizon CEFR vocabulary.
 */

export function isQuestionText(text: string): boolean {
  if (!text) return false;
  const t = text.trim();
  if (t.endsWith('?')) return true;
  return /^(wat|waar|hoe|wanneer|wie|welke|waarom|is|kan|mag|heeft|ben|what|where|how|when|who|which|why|is|can|may|do|does|did|que|donde|como|cuand|por que|pourquoi|ou|quand|comment|est-ce|wo|warum|wann|wie|ist|kann|darf|können|کجا|چه|کی|چگونه|چرا|آیا|nerede|ne|nasıl|ne zaman|kim|neden|اين|ماذا|كيف|متى|هل)\b/i.test(t);
}

function cleanText(t: string): string {
  return t.trim().toLowerCase().replace(/[.,!?;:؟،«»"'()[\]¡¿…]+/g, '').replace(/\s+/g, ' ').trim();
}

const CEFR_LEVEL_ORDER = [
  'Pre-A1', 'A0', 'A0+', 'A1', 'A1+', 'A2', 'A2+', 'B1', 'B1+', 'B2', 'B2+', 'C1', 'C1+', 'C2',
];

function bigramSet(s: string): Set<string> {
  const clean = cleanText(s);
  const out = new Set<string>();
  for (let i = 0; i < clean.length - 1; i++) {
    out.add(clean.slice(i, i + 2));
  }
  return out;
}

/** Orthographic / phonetic similarity in [0, 1] using character bigrams (Dice coefficient). */
function bigramSimilarity(a: string, b: string): number {
  const sa = bigramSet(a);
  const sb = bigramSet(b);
  if (sa.size === 0 || sb.size === 0) return 0;
  let overlap = 0;
  for (const bg of sa) if (sb.has(bg)) overlap++;
  return (2 * overlap) / (sa.size + sb.size);
}

/** Preserves initial capitalization of the original token when substituting a foil token. */
function matchCase(original: string, replacement: string): string {
  if (!original || !replacement) return replacement;
  if (original === original.toUpperCase() && original !== original.toLowerCase()) {
    return replacement.toUpperCase();
  }
  if (original[0] === original[0].toUpperCase() && original[0] !== original[0].toLowerCase()) {
    return replacement[0].toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

/**
 * Curated minimal-pair swap groups per language.
 * Every sibling inside a group is grammatically interchangeable in the same slot
 * while clearly changing the meaning (never synonyms!).
 */
const SEMANTIC_SWAP_GROUPS: Record<string, string[][]> = {
  nl: [
    // Places & Transport (fixes "Centraal Station" -> "Regionaal Station", "Centraal Plein", "Busstation"!)
    ['centraal', 'regionaal', 'lokaal', 'noordelijk', 'zuidelijk'],
    ['station', 'plein', 'vliegveld', 'busstation', 'haven'],
    ['trein', 'bus', 'tram', 'metro', 'vliegtuig'],
    ['treinstation', 'busstation', 'vliegveld', 'parkeerplaats'],
    ['luchthaven', 'treinstation', 'bushalte', 'haven'],
    ['halte', 'ingang', 'uitgang', 'perron'],
    ['ingang', 'uitgang', 'balie', 'kassa'],
    ['links', 'rechts', 'rechtdoor'],
    ['binnen', 'buiten', 'boven', 'beneden'],
    ['hier', 'daar', 'ergens', 'overal'],
    // Time & Frequency
    ['vandaag', 'morgen', 'gisteren', 'vanavond'],
    ['ochtend', 'middag', 'avond', 'nacht'],
    ['vroeg', 'laat', 'op tijd'],
    ['altijd', 'nooit', 'soms', 'zelden'],
    ['nu', 'straks', 'later', 'eerder'],
    ['uur', 'minuten', 'seconden'],
    ['zes', 'zeven', 'acht', 'negen', 'tien'],
    ['5', '6', '7', '8', '9', '10'],
    // Modals & Verbs
    ['wil', 'moet', 'mag', 'kan'],
    ['wilt', 'moet', 'mag', 'kunt'],
    ['beginnen', 'eindigen', 'sluiten', 'openen'],
    ['begint', 'eindigt', 'sluit', 'opent'],
    ['kopen', 'verkopen', 'huren', 'betalen'],
    ['eten', 'drinken', 'koken', 'bestellen'],
    // Food & Drink
    ['koffie', 'thee', 'water', 'melk', 'sap'],
    ['ontbijt', 'lunch', 'diner', 'tussendoortje'],
    ['brood', 'kaas', 'soep', 'salade', 'rijst'],
    ['warm', 'koud', 'heet', 'fris'],
    // Adjectives & States
    ['groot', 'klein', 'lang', 'kort'],
    ['duur', 'goedkoop', 'gratis'],
    ['open', 'gesloten', 'dicht'],
    ['snel', 'langzaam', 'rustig'],
    ['blij', 'boos', 'verdrietig', 'moe', 'bang'],
    ['nieuw', 'oud', 'modern', 'klassiek'],
    // Family & People
    ['broer', 'zus', 'neef', 'oom'],
    ['vader', 'moeder', 'opa', 'oma'],
    ['zoon', 'dochter', 'kleinzoon', 'kleindochter'],
    ['collega', 'buurman', 'klant', 'docent'],
    // Question words
    ['waar', 'wanneer', 'waarom', 'hoe'],
    ['welke', 'wiens', 'hoeveel'],
  ],
  en: [
    ['central', 'regional', 'local', 'northern', 'southern'],
    ['station', 'airport', 'square', 'harbor', 'terminal'],
    ['train', 'bus', 'tram', 'subway', 'flight'],
    ['entrance', 'exit', 'platform', 'counter'],
    ['left', 'right', 'straight'],
    ['inside', 'outside', 'upstairs', 'downstairs'],
    ['here', 'there', 'nearby', 'abroad'],
    ['today', 'tomorrow', 'yesterday', 'tonight'],
    ['morning', 'afternoon', 'evening', 'night'],
    ['early', 'late', 'delayed'],
    ['always', 'never', 'rarely', 'sometimes'],
    ['six', 'seven', 'eight', 'nine', 'ten'],
    ['5', '6', '7', '8', '9', '10'],
    ['want', 'need', 'must', 'should'],
    ['can', 'must', 'should', 'might'],
    ['open', 'closed', 'packed', 'empty'],
    ['buy', 'sell', 'rent', 'return'],
    ['coffee', 'tea', 'water', 'juice', 'milk'],
    ['breakfast', 'lunch', 'dinner', 'dessert'],
    ['warm', 'cold', 'hot', 'chilly'],
    ['big', 'small', 'wide', 'narrow'],
    ['expensive', 'cheap', 'affordable', 'free'],
    ['fast', 'slow', 'quiet', 'loud'],
    ['happy', 'angry', 'worried', 'tired', 'scared'],
    ['brother', 'sister', 'cousin', 'uncle'],
    ['father', 'mother', 'grandfather', 'grandmother'],
    ['where', 'when', 'why', 'how'],
  ],
  de: [
    ['hauptbahnhof', 'busbahnhof', 'flughafen', 'stadtplatz'],
    ['bahnhof', 'flughafen', 'haltestelle', 'platz'],
    ['zug', 'bus', 'straßenbahn', 'u-bahn', 'flugzeug'],
    ['eingang', 'ausgang', 'bahnsteig', 'schalter'],
    ['links', 'rechts', 'geradeaus'],
    ['innen', 'außen', 'oben', 'unten'],
    ['heute', 'morgen', 'gestern', 'heute abend'],
    ['früh', 'spät', 'pünktlich'],
    ['immer', 'nie', 'selten', 'manchmal'],
    ['möchte', 'muss', 'kann', 'darf'],
    ['kaffee', 'tee', 'wasser', 'milch', 'saft'],
    ['frühstück', 'mittagessen', 'abendessen'],
    ['warm', 'kalt', 'heiß', 'kühl'],
    ['groß', 'klein', 'lang', 'kurz'],
    ['teuer', 'billig', 'günstig', 'kostenlos'],
    ['offen', 'geschlossen', 'voll', 'leer'],
    ['bruder', 'schwester', 'onkel', 'cousin'],
    ['vater', 'mutter', 'opa', 'oma'],
    ['wo', 'wann', 'warum', 'wie'],
  ],
  fr: [
    ['gare', 'aéroport', 'station', 'place'],
    ['train', 'bus', 'métro', 'tramway', 'avion'],
    ['gauche', 'droite', 'tout droit'],
    ["aujourd'hui", 'demain', 'hier', 'ce soir'],
    ['toujours', 'jamais', 'rarement', 'parfois'],
    ['café', 'thé', 'eau', 'lait', 'jus'],
    ['chaud', 'froid', 'tiède'],
    ['grand', 'petit', 'long', 'court'],
    ['cher', 'bon marché', 'gratuit'],
    ['ouvert', 'fermé', 'complet'],
    ['frère', 'sœur', 'oncle', 'cousin'],
    ['où', 'quand', 'pourquoi', 'comment'],
  ],
  es: [
    ['estación', 'aeropuerto', 'plaza', 'parada'],
    ['tren', 'autobús', 'metro', 'avión'],
    ['izquierda', 'derecha', 'todo recto'],
    ['hoy', 'mañana', 'ayer', 'esta noche'],
    ['siempre', 'nunca', 'rara vez', 'a veces'],
    ['café', 'té', 'agua', 'leche', 'jugo'],
    ['caliente', 'frío', 'tibio'],
    ['grande', 'pequeño', 'largo', 'corto'],
    ['caro', 'barato', 'gratis'],
    ['abierto', 'cerrado', 'lleno'],
    ['hermano', 'hermana', 'tío', 'primo'],
    ['dónde', 'cuándo', 'por qué', 'cómo'],
  ],
  fa: [
    ['قطار', 'اتوبوس', 'مترو', 'هواپیما'],
    ['ایستگاه', 'فرودگاه', 'میدان', 'بندر'],
    ['مرکزی', 'شمالی', 'جنوبی', 'محلی'],
    ['چپ', 'راست', 'مستقیم'],
    ['امروز', 'فردا', 'دیروز', 'امشب'],
    ['همیشه', 'هرگز', 'گاهی', 'به‌ندرت'],
    ['زود', 'دیر', 'به‌موقع'],
    ['قهوه', 'چای', 'آب', 'شیر', 'آب‌میوه'],
    ['صبحانه', 'ناهار', 'شام'],
    ['گرم', 'سرد', 'داغ', 'خنک'],
    ['بزرگ', 'کوچک', 'بلند', 'کوتاه'],
    ['گران', 'ارزان', 'رایگان'],
    ['باز', 'بسته', 'شلوغ', 'خلوت'],
    ['برادر', 'خواهر', 'عمو', 'پسرعمو'],
    ['کجا', 'کی', 'چرا', 'چطور'],
  ],
};

/**
 * Generates high-confusion, grammatically valid minimal-pair distractors directly
 * by swapping a single semantic token in the correct answer for a non-synonym sibling.
 * E.g. "Centraal Station" -> ["Regionaal Station", "Centraal Plein", "Centraal Vliegveld"]
 */
export function generatePsychometricTraps(correct: string, lang: Language | string): string[] {
  const baseLang = String(lang || 'en').split('-')[0];
  const groups = SEMANTIC_SWAP_GROUPS[baseLang];
  if (!groups || !correct) return [];

  const trimmed = correct.trim();
  const cleanCorrect = cleanText(trimmed);
  const traps: string[] = [];
  const seen = new Set<string>([cleanCorrect]);

  // Split preserving punctuation/spaces so replacements keep natural formatting
  const tokens = trimmed.split(/(\s+)/);

  for (let tIdx = 0; tIdx < tokens.length; tIdx++) {
    const rawTok = tokens[tIdx];
    if (!rawTok || /^\s+$/.test(rawTok)) continue;

    // Separate leading/trailing punctuation
    const match = rawTok.match(/^([.,!?;:؟،«»"'()[\]¡¿…]*)(.*?)([.,!?;:؟،«»"'()[\]¡¿…]*)$/);
    if (!match) continue;
    const [, lead, core, trail] = match;
    if (!core) continue;
    const coreLower = core.toLowerCase();

    for (const group of groups) {
      if (!group.includes(coreLower)) continue;
      for (const sibling of group) {
        if (sibling === coreLower) continue;
        const replaced = matchCase(core, sibling);
        const nextTokens = [...tokens];
        nextTokens[tIdx] = `${lead}${replaced}${trail}`;
        const candidate = nextTokens.join('').replace(/\s+/g, ' ').trim();
        const cleanCand = cleanText(candidate);
        if (!cleanCand || seen.has(cleanCand)) continue;
        // Preserve question parity
        if (isQuestionText(trimmed) !== isQuestionText(candidate)) continue;
        seen.add(cleanCand);
        traps.push(candidate);
        if (traps.length >= 4) return traps;
      }
    }
  }

  return traps;
}

/**
 * Synthesizes plausible near-miss distractors for sentences or phrases
 * when the local bank doesn't have enough matching grammatical frames.
 */
function synthesizeParallelFoils(correct: string, lang: Language | string, topic?: string): string[] {
  const isQ = isQuestionText(correct);
  const words = correct.trim().split(/\s+/);
  const synthesized: string[] = [];

  const isFood = topic === 'CAT_FOOD' || topic === 'CAT_RESTAURANT';
  const isTravel = topic === 'CAT_TRAVEL' || topic === 'CAT_TRANSPORT';
  const isWork = topic === 'CAT_WORK';
  const baseLang = String(lang || 'en').split('-')[0];

  if (baseLang === 'nl') {
    if (isQ) {
      if (/hoe laat/i.test(correct)) {
        synthesized.push('Hoe laat sluit het?', 'Hoe laat begint de film?', 'Wanneer gaat het open?');
      } else if (/waar is/i.test(correct)) {
        synthesized.push('Waar is de ingang?', 'Waar is de bushalte?', 'Hoe kom ik bij het station?');
      } else if (/mag ik/i.test(correct)) {
        synthesized.push('Mag ik de menukaart zien?', 'Mag ik hier zitten?', 'Kan ik met pin betalen?');
      } else if (/hoeveel kost|wat kost/i.test(correct)) {
        synthesized.push('Hoeveel kost een kaartje?', 'Wat is de totale prijs?', 'Is dit met korting?');
      } else {
        synthesized.push('Wanneer begint het?', 'Kunt u dat herhalen?', 'Is dit de juiste richting?');
      }
    } else if (words.length >= 4) {
      if (isFood) {
        synthesized.push('Ik wil graag wat bestellen.', 'Mag ik een glas water?', 'Het eten smaakt erg lekker.');
      } else if (isTravel) {
        synthesized.push('Ik zoek het treinstation.', 'De bus vertrekt over tien minuten.', 'Het vliegveld is vrij ver.');
      } else {
        synthesized.push('Ik ga morgen naar kantoor.', 'Het duurt ongeveer een uur.', 'We zien elkaar later vandaag.');
      }
    } else if (words.length >= 2) {
      if (isFood) {
        synthesized.push('Een warme maaltijd', 'Koud mineraalwater', 'Een vers broodje');
      } else if (isTravel) {
        synthesized.push('Regionaal busstation', 'Een enkele reis', 'De volgende halte');
      } else if (isWork) {
        synthesized.push('Een belangrijk verslag', 'De wekelijkse vergadering', 'Een nieuw project');
      } else {
        synthesized.push('Tot morgenochtend', 'Een fijne dag nog', 'Met veel plezier');
      }
    }
  } else if (baseLang === 'en') {
    if (isQ) {
      if (/what time/i.test(correct)) {
        synthesized.push('What time does it close?', 'What time does it begin?', 'When is it open?');
      } else if (/where is/i.test(correct)) {
        synthesized.push('Where is the entrance?', 'Where is the bus stop?', 'How do I get there?');
      } else if (/can i|may i|could i/i.test(correct)) {
        synthesized.push('May I see the menu?', 'Could you help me please?', 'Can I pay by card?');
      } else {
        synthesized.push('Could you repeat that?', 'When does it start?', 'Is this the right way?');
      }
    } else if (words.length >= 4) {
      if (isFood) {
        synthesized.push('I would like to order now.', 'The food is very delicious.', 'We reserved a table inside.');
      } else if (isTravel) {
        synthesized.push('The bus leaves in ten minutes.', 'It takes about half an hour.', 'The airport is far away.');
      } else {
        synthesized.push('I am going there tomorrow morning.', 'It takes about half an hour.', 'We will meet later today.');
      }
    } else if (words.length >= 2) {
      if (isFood) {
        synthesized.push('A cup of coffee', 'Fresh bread and butter', 'Cold mineral water');
      } else if (isTravel) {
        synthesized.push('Regional bus terminal', 'A one-way ticket', 'The next platform');
      } else if (isWork) {
        synthesized.push('An important report', 'The weekly meeting', 'A successful project');
      } else {
        synthesized.push('See you tomorrow morning', 'Have a wonderful day', 'With great pleasure');
      }
    }
  } else if (baseLang === 'de') {
    if (isQ) {
      synthesized.push('Um wie viel Uhr schließt es?', 'Wo ist die nächste Haltestelle?', 'Kann ich mit Karte zahlen?');
    } else if (words.length >= 3) {
      if (isFood) {
        synthesized.push('Ich möchte bitte bezahlen.', 'Ein Glas Wasser bitte.', 'Das Essen schmeckt sehr gut.');
      } else {
        synthesized.push('Wir sehen uns morgen wieder.', 'Das ist eine gute Idee.', 'Es dauert ungefähr eine Stunde.');
      }
    } else if (words.length >= 2) {
      if (isFood) {
        synthesized.push('Eine Tasse Kaffee', 'Frisches Brot', 'Kaltes Mineralwasser');
      } else {
        synthesized.push('Bis morgen früh', 'Einen schönen Tag', 'Mit großem Vergnügen');
      }
    }
  } else if (baseLang === 'fr') {
    if (isQ) {
      synthesized.push('À quelle heure est-ce que ça ferme ?', 'Où se trouve la station ?', 'Puis-je payer par carte ?');
    } else if (words.length >= 3) {
      if (isFood) {
        synthesized.push("Je voudrais régler l'addition.", 'Un verre d’eau fraîche, s’il vous plaît.', 'Le plat principal est délicieux.');
      } else {
        synthesized.push('On se voit demain matin.', "C'est une très bonne idée.", 'Cela prend environ une heure.');
      }
    } else if (words.length >= 2) {
      if (isFood) {
        synthesized.push('Une tasse de café', 'Du pain frais', 'De l’eau minérale');
      } else {
        synthesized.push('À demain matin', 'Bonne journée', 'Avec grand plaisir');
      }
    }
  } else if (baseLang === 'es') {
    if (isQ) {
      synthesized.push('¿A qué hora cierra?', '¿Dónde está la estación?', '¿Puedo pagar con tarjeta?');
    } else if (words.length >= 3) {
      if (isFood) {
        synthesized.push('Me gustaría pedir la cuenta.', 'Un vaso de agua fría por favor.', 'La comida está muy sabrosa.');
      } else {
        synthesized.push('Nos vemos mañana por la mañana.', 'Es una excelente idea.', 'Tarda alrededor de una hora.');
      }
    } else if (words.length >= 2) {
      if (isFood) {
        synthesized.push('Una taza de café', 'Pan recién horneado', 'Agua mineral fría');
      } else {
        synthesized.push('Hasta mañana por la mañana', 'Que tengas un buen día', 'Con mucho gusto');
      }
    }
  } else if (baseLang === 'fa') {
    if (isQ) {
      synthesized.push('ساعت چند شروع می‌شود؟', 'نزدیک‌ترین ایستگاه کجاست؟', 'می‌توانم با کارت پرداخت کنم؟');
    } else if (words.length >= 3) {
      synthesized.push('من می‌خواهم یک سفارش ثبت کنم.', 'فردا صبح همدیگر را می‌بینیم.', 'این ایده بسیار خوبی است.');
    } else if (words.length >= 2) {
      synthesized.push('روز خوبی داشته باشید', 'صبح شما بخیر', 'با کمال میل');
    } else {
      synthesized.push('سلام', 'متشکرم', 'خواهش می‌کنم');
    }
  }

  return synthesized;
}

/** Unbiased Fisher-Yates shuffle. */
function fisherYates<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * دو گزینه برای تمرین «انتخاب از دو»: همیشه پاسخ درست و بهترین گزینهٔ غلط.
 * جای پاسخ درست (اول یا دوم) از روی متن کارت ثابت است تا با هر بار رندر عوض نشود.
 */
export function pickTwoChoiceOptions(options: string[], correctText: string): string[] {
  const clean = cleanText(correctText.trim());
  const correct = options.find((o) => cleanText(o) === clean) ?? correctText.trim();
  const distractors = options.filter((o) => cleanText(o) !== clean);
  // Pick the most similar (trickiest!) distractor for 2-choice mode
  let distractor = distractors.sort((a, b) => bigramSimilarity(b, correct) - bigramSimilarity(a, correct))[0];
  if (!distractor) {
    distractor = correct === 'بله' ? 'خیر' : correct === 'Yes' ? 'No' : `${correct} (گزینه دوم)`;
  }
  let h = 0;
  for (const ch of correct) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return h % 2 === 0 ? [correct, distractor] : [distractor, correct];
}

export function generateChallengingReflexOptions(
  currentCard: LanguageCard,
  sessionPool: LanguageCard[] = [],
  targetLangOverride?: Language,
  expectedAnswerOverride?: string
): string[] {
  if (!currentCard || (!currentCard.targetText && !currentCard.translation)) return [];

  const lang = targetLangOverride || currentCard.targetLanguage || 'nl';
  const isReverse =
    (targetLangOverride && targetLangOverride === currentCard.nativeLanguage) ||
    (currentCard.nativeLanguage && targetLangOverride !== currentCard.targetLanguage && targetLangOverride === 'fa');
  const correct = (
    expectedAnswerOverride ||
    (isReverse ? currentCard.translation : currentCard.targetText) ||
    currentCard.targetText ||
    ''
  ).trim();
  const isQ = isQuestionText(correct);
  const isExclaim = correct.endsWith('!');

  // Pattern-game cards carry authored common-mistake distractors; keep deterministic order
  if (
    !isReverse &&
    Array.isArray(currentCard.fixedOptions) &&
    currentCard.fixedOptions.length > 0 &&
    correct === (currentCard.targetText || '').trim()
  ) {
    const all = [correct, ...currentCard.fixedOptions.slice(0, 3)];
    let h = 7;
    for (const ch of String(currentCard.id || correct)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    for (let i = all.length - 1; i > 0; i--) {
      h = (h * 1103515245 + 12345) >>> 0;
      const j = (h >>> 16) % (i + 1);
      [all[i], all[j]] = [all[j], all[i]];
    }
    return all;
  }

  const correctWords = cleanText(correct).split(/\s+/).filter(Boolean);
  const correctWordsCount = correctWords.length;
  const correctFirstWord = correctWords[0] || '';
  const correctWordSet = new Set(correctWords.filter((w) => w.length >= 3));
  const correctCharLen = correct.length;
  const cleanCorrect = cleanText(correct);

  const candidateMap = new Map<string, number>();

  const evaluateAndAdd = (
    text: string,
    topic?: string,
    level?: string,
    candTranslation?: string,
    baseBonus: number = 0
  ) => {
    if (!text) return;
    const t = text.trim();
    if (!t) return;
    const cleanT = cleanText(t);
    if (!cleanT || cleanT === cleanCorrect) return;
    if (cleanT.length > 1 && cleanCorrect.length > 1 && (cleanT.includes(cleanCorrect) || cleanCorrect.includes(cleanT))) {
      return;
    }

    // RULE 0: SEMANTIC COLLISION & SYNONYM EXCLUSION
    const expectedRefText = isReverse ? currentCard.targetText : currentCard.translation;
    if (candTranslation && expectedRefText) {
      const cleanCandTrans = cleanText(candTranslation);
      const cleanCardTrans = cleanText(expectedRefText);
      if (cleanCandTrans && cleanCardTrans) {
        if (cleanCandTrans === cleanCardTrans) return;
        if (cleanCandTrans.length > 2 && cleanCardTrans.length > 2) {
          if (cleanCandTrans.includes(cleanCardTrans) || cleanCardTrans.includes(cleanCandTrans)) return;
        }
      }
    }

    const candIsQ = isQuestionText(t);
    const candWords = cleanT.split(/\s+/).filter(Boolean);
    const candWordsCount = candWords.length;
    const candCharLen = t.length;

    // RULE 1: STRICT QUESTION PARITY
    if (isQ && !candIsQ) return;
    if (!isQ && candIsQ) return;

    // RULE 2: WORD COUNT PARITY
    if (correctWordsCount === 1 && candWordsCount > 2) return;
    if (correctWordsCount >= 3 && candWordsCount <= 1) return;

    // RULE 3: STRICT CEFR LEVEL HORIZON
    if (currentCard.cefrLevel && level) {
      const cardLevelIdx = CEFR_LEVEL_ORDER.indexOf(currentCard.cefrLevel);
      const candLevelIdx = CEFR_LEVEL_ORDER.indexOf(level);
      if (cardLevelIdx >= 0 && candLevelIdx >= 0) {
        const diff = candLevelIdx - cardLevelIdx;
        if (cardLevelIdx <= 4 && diff > 1) return;
        if (diff > 2) return;
      }
    }

    let score = 50 + baseBonus;

    // Strong Topic Affinity: same domain gets big boost; unrelated domain gets penalized
    if (topic && currentCard.topic) {
      if (topic === currentCard.topic) score += 60;
      else score -= 30;
    }

    // Surface / Punctuation Parity: avoid exclamation idioms next to neutral phrases
    const candIsExclaim = t.endsWith('!');
    if (isExclaim !== candIsExclaim) {
      score -= 45;
    }

    // Length Proximity
    const ratio = candCharLen / Math.max(1, correctCharLen);
    if (ratio >= 0.75 && ratio <= 1.35) score += 35;
    else if (ratio >= 0.6 && ratio <= 1.55) score += 15;
    else score -= 20;

    // Word Count Proximity
    const wordDiff = Math.abs(candWordsCount - correctWordsCount);
    if (wordDiff === 0) score += 25;
    else if (wordDiff === 1) score += 12;
    else if (wordDiff >= 3) score -= 25;

    // Opening Frame Parity (e.g. "Ik ...", "Waar ...", "de ...", "het ...")
    if (correctFirstWord && candWords[0] === correctFirstWord) {
      score += 30;
    }

    // Shared Lexical Root / Key Word Overlap (e.g. "Station" in "Centraal Station" vs "Busstation")
    let sharedWords = 0;
    for (const w of candWords) {
      if (w.length >= 3 && correctWordSet.has(w)) sharedWords++;
    }
    if (sharedWords > 0) {
      score += Math.min(55, sharedWords * 40);
    }

    // Orthographic / Phonetic Bigram Similarity (0..35 pts)
    const sim = bigramSimilarity(t, correct);
    score += Math.round(sim * 35);

    // CEFR Level Affinity
    if (level && currentCard.cefrLevel) {
      const cardLevelIdx = CEFR_LEVEL_ORDER.indexOf(currentCard.cefrLevel);
      const candLevelIdx = CEFR_LEVEL_ORDER.indexOf(level);
      if (cardLevelIdx >= 0 && candLevelIdx >= 0) {
        const diff = Math.abs(candLevelIdx - cardLevelIdx);
        if (diff === 0) score += 20;
        else if (diff === 1) score += 8;
        else score -= 15;
      }
    }

    // Subtle Initial-Letter Trap
    if (cleanT[0] && cleanCorrect[0] && cleanT[0] === cleanCorrect[0]) {
      score += 8;
    }

    const currentScore = candidateMap.get(t) ?? -Infinity;
    if (score > currentScore) {
      candidateMap.set(t, score);
    }
  };

  // 1. Minimal-pair psychometric traps (grammatically valid, high-confusion near-misses!)
  // Reserve up to 2 trap slots so questions always feel genuinely challenging & educational
  const psychometricTraps = generatePsychometricTraps(correct, lang);
  for (const trap of psychometricTraps.slice(0, 2)) {
    evaluateAndAdd(trap, currentCard.topic, currentCard.cefrLevel, undefined, 55);
  }

  // 2. Search curated language cards for same language
  for (const card of CURATED_LANGUAGE_CARDS) {
    if (isReverse && lang === 'fa') {
      if (card.translation) {
        evaluateAndAdd(card.translation, card.topic, card.cefrLevel, card.targetText);
      }
    } else if (card.targetLanguage === lang && card.targetText) {
      evaluateAndAdd(card.targetText, card.topic, card.cefrLevel, card.translation);
    }
  }

  // 3. Search Universal Multi-Lingual Concepts (Word Bank for 38 languages)
  for (const concept of UNIVERSAL_CONCEPTS) {
    const conceptWord = concept.words?.[lang];
    if (conceptWord) {
      const conceptTrans = concept.words?.[currentCard.nativeLanguage || 'fa'] || concept.words?.en;
      evaluateAndAdd(conceptWord, concept.topic, concept.level, conceptTrans);
    }
  }

  // 4. Search session pool cards
  for (const c of sessionPool) {
    const poolText = isReverse ? c.translation : c.targetLanguage === lang ? c.targetText : undefined;
    if (poolText) {
      evaluateAndAdd(poolText, c.topic, c.cefrLevel, isReverse ? c.targetText : c.translation);
    }
  }

  // Sort candidates by descending psychometric quality score
  const sortedCandidates = Array.from(candidateMap.entries())
    .map(([text, score]) => ({ text, score }))
    .sort((a, b) => b.score - a.score);

  const chosenDistractors: string[] = [];

  for (const c of sortedCandidates) {
    const cleanCand = cleanText(c.text);
    if (chosenDistractors.some((d) => cleanText(d) === cleanCand)) continue;
    chosenDistractors.push(c.text);
    if (chosenDistractors.length === 3) break;
  }

  // Supplement with remaining psychometric traps if needed
  if (chosenDistractors.length < 3) {
    for (const trap of psychometricTraps) {
      const cleanT = cleanText(trap);
      if (cleanT !== cleanCorrect && !chosenDistractors.some((d) => cleanText(d) === cleanT)) {
        chosenDistractors.push(trap);
        if (chosenDistractors.length === 3) break;
      }
    }
  }

  // Supplement with domain-aware synthesized foils if still < 3
  if (chosenDistractors.length < 3) {
    const synth = synthesizeParallelFoils(correct, lang, currentCard.topic);
    for (const s of synth) {
      const cleanS = cleanText(s);
      if (cleanS !== cleanCorrect && !chosenDistractors.some((d) => cleanText(d) === cleanS)) {
        chosenDistractors.push(s);
        if (chosenDistractors.length === 3) break;
      }
    }
  }

  // Final fallback from session pool respecting word-count & language parity
  if (chosenDistractors.length < 3) {
    for (const c of sessionPool) {
      const candText = (isReverse ? c.translation : c.targetText)?.trim();
      if (!isReverse && c.targetLanguage && c.targetLanguage !== lang) continue;
      if (candText && cleanText(candText) !== cleanCorrect && !chosenDistractors.some((d) => cleanText(d) === cleanText(candText))) {
        const candWords = candText.split(/\s+/).length;
        if (correctWordsCount >= 3 && candWords < 2) continue;
        if (correctWordsCount === 1 && candWords > 2) continue;
        chosenDistractors.push(candText);
        if (chosenDistractors.length === 3) break;
      }
    }
  }

  return fisherYates([correct, ...chosenDistractors.slice(0, 3)]);
}
