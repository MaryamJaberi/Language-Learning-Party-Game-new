import { LanguageCard, Language } from '../types';
import { UNIVERSAL_CONCEPTS } from '../multiLangDictionary';
import { CURATED_LANGUAGE_CARDS } from '../cardsData';

/**
 * Psychometric Test & Distractor Design Engine (v2 — Multi-Dimensional Traps)
 * ---------------------------------------------------------------------------
 * Designs genuinely tricky, structurally parallel, and pedagogically valuable
 * multiple-choice distractors across all CEFR levels (Pre-A1/A0 through C2).
 *
 * Key anti-giveaway rules:
 * 1. Keep-the-Keyword Traps FIRST: Prioritize grammatical/article (`een`/`geen`/`het`),
 *    container/quantifier (`glas`/`fles`/`bord`), pragmatic/politeness (`alstublieft`/`dank je wel`),
 *    preposition (`naar`/`van`/`in`/`op`), pronoun/tense, and modal traps that KEEP the
 *    main topic noun so learners cannot win by spotting a single cognate word (`thee` vs `water`).
 * 2. Diverse Trap Dimensions: Pick at most ONE trap per token position so all 3 distractors
 *    test different micro-skills instead of repeating the same easy word swap.
 * 3. Strict Shape & Word-Count Parity: Never mix a 2-word fragment (`Koffie verkeerd`) with
 *    4-word sentences, never mix exclamation idioms (`!`) with neutral phrases, and always match `?`.
 * 4. Strict Safety Guards: Never offer synonyms, substrings, or above-horizon CEFR vocabulary.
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
 * TIER A (Highest Difficulty — "Keep-the-Keyword" Traps):
 * Swapping articles, quantifiers, containers, politeness markers, prepositions,
 * pronouns, modals, or negation keeps the recognizable keyword intact so the
 * learner MUST read the full phrase carefully.
 */
const STRUCTURAL_TRAP_GROUPS: Record<string, string[][]> = {
  nl: [
    // Pragmatic / Politeness
    ['alstublieft', 'dank je wel', 'graag gedaan', 'excuseer mij'],
    ['alsjeblieft', 'bedankt', 'sorry', 'tot ziens'],
    ['bedankt', 'alstublieft', 'sorry', 'tot straks'],
    // Containers & Quantifiers (keeps "thee" / "koffie" / "water" intact!)
    ['glas', 'fles', 'bord', 'pak'],
    ['kop', 'fles', 'bord', 'doos'],
    ['kopje', 'flesje', 'bordje', 'stukje'],
    ['stuk', 'fles', 'bord', 'doos'],
    // Determiners / Articles / Negation
    ['een', 'geen', 'het', 'twee'],
    ['geen', 'een', 'alle', 'elk'],
    ['mijn', 'jouw', 'zijn', 'ons'],
    ['dit', 'dat', 'deze', 'die'],
    // Prepositions
    ['naar', 'van', 'uit', 'bij'],
    ['in', 'op', 'onder', 'naast'],
    ['met', 'zonder', 'voor', 'na'],
    ['voor', 'na', 'achter', 'tijdens'],
    ['om', 'voor', 'na', 'rond'],
    // Pronouns & Verbs / Modals
    ['ik', 'wij', 'hij', 'jij'],
    ['wij', 'ik', 'zij', 'jullie'],
    ['wil', 'moet', 'mag', 'kan'],
    ['wilt', 'moet', 'mag', 'kunt'],
    ['heb', 'had', 'heeft', 'wil'],
    ['ben', 'was', 'word', 'blijf'],
    ['niet', 'nooit', 'altijd', 'wel'],
    // Question words
    ['waar', 'wanneer', 'waarom', 'hoe'],
    ['welke', 'wiens', 'hoeveel'],
  ],
  en: [
    ['please', 'thank you', 'excuse me', 'sorry'],
    ['thanks', 'please', 'sorry', 'goodbye'],
    ['glass', 'bottle', 'plate', 'box'],
    ['cup', 'bottle', 'bowl', 'plate'],
    ['slice', 'bottle', 'bowl', 'box'],
    ['a', 'no', 'the', 'two'],
    ['an', 'no', 'the', 'one'],
    ['my', 'your', 'his', 'our'],
    ['this', 'that', 'these', 'those'],
    ['to', 'from', 'at', 'near'],
    ['in', 'on', 'under', 'beside'],
    ['with', 'without', 'before', 'after'],
    ['before', 'after', 'during', 'until'],
    ['want', 'need', 'must', 'should'],
    ['can', 'cannot', 'must', 'should'],
    ['always', 'never', 'rarely', 'barely'],
    ['never', 'always', 'often', 'usually'],
    ['where', 'when', 'why', 'how'],
  ],
  de: [
    ['bitte', 'danke', 'entschuldigung', 'gerne'],
    ['danke', 'bitte', 'sorry', 'tschüss'],
    ['glas', 'flasche', 'teller', 'stück'],
    ['tasse', 'flasche', 'teller', 'schale'],
    ['ein', 'kein', 'das', 'zwei'],
    ['eine', 'keine', 'die', 'zwei'],
    ['einen', 'keinen', 'den', 'zwei'],
    ['mein', 'dein', 'sein', 'unser'],
    ['nach', 'aus', 'von', 'bei'],
    ['in', 'auf', 'unter', 'neben'],
    ['mit', 'ohne', 'vor', 'nach'],
    ['möchte', 'muss', 'kann', 'darf'],
    ['ich', 'wir', 'er', 'du'],
    ['nicht', 'nie', 'immer', 'kaum'],
    ['wo', 'wann', 'warum', 'wie'],
  ],
  fr: [
    ['merci', 'pardon', 'bonjour', 'au revoir'],
    ['verre', 'bouteille', 'assiette', 'boîte'],
    ['tasse', 'bouteille', 'bol', 'assiette'],
    ['un', 'aucun', 'le', 'deux'],
    ['une', 'aucune', 'la', 'deux'],
    ['mon', 'ton', 'son', 'notre'],
    ['dans', 'sur', 'sous', 'devant'],
    ['avec', 'sans', 'avant', 'après'],
    ['où', 'quand', 'pourquoi', 'comment'],
  ],
  es: [
    ['gracias', 'perdón', 'adiós', 'disculpe'],
    ['vaso', 'botella', 'plato', 'caja'],
    ['taza', 'botella', 'plato', 'cuenco'],
    ['un', 'ningún', 'el', 'dos'],
    ['una', 'ninguna', 'la', 'dos'],
    ['mi', 'tu', 'su', 'nuestro'],
    ['en', 'sobre', 'bajo', 'junto a'],
    ['con', 'sin', 'antes', 'después'],
    ['dónde', 'cuándo', 'por qué', 'cómo'],
  ],
  fa: [
    ['لطفاً', 'ممنون', 'ببخشید', 'خواهش می‌کنم'],
    ['استکان', 'بطری', 'بشقاب', 'تکه'],
    ['لیوان', 'بطری', 'بشقاب', 'کاسه'],
    ['فنجان', 'بطری', 'بشقاب', 'قوری'],
    ['یک', 'دو', 'هیچ', 'سه'],
    ['در', 'روی', 'زیر', 'کنار'],
    ['با', 'بدون', 'قبل از', 'بعد از'],
    ['همیشه', 'هرگز', 'گاهی', 'به‌ندرت'],
    ['کجا', 'کی', 'چرا', 'چطور'],
  ],
};

/**
 * TIER B (Semantic-Sibling Traps — used for short 1–2 word phrases or to fill remaining slots):
 */
const SEMANTIC_SWAP_GROUPS: Record<string, string[][]> = {
  nl: [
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
    ['vandaag', 'morgen', 'gisteren', 'vanavond'],
    ['ochtend', 'middag', 'avond', 'nacht'],
    ['vroeg', 'laat', 'op tijd'],
    ['altijd', 'nooit', 'soms', 'zelden'],
    ['nu', 'straks', 'later', 'eerder'],
    ['uur', 'minuten', 'seconden'],
    ['zes', 'zeven', 'acht', 'negen', 'tien'],
    ['5', '6', '7', '8', '9', '10'],
    ['beginnen', 'eindigen', 'sluiten', 'openen'],
    ['begint', 'eindigt', 'sluit', 'opent'],
    ['kopen', 'verkopen', 'huren', 'betalen'],
    ['eten', 'drinken', 'koken', 'bestellen'],
    ['ontbijt', 'lunch', 'diner', 'tussendoortje'],
    ['brood', 'kaas', 'soep', 'salade', 'rijst'],
    ['warm', 'koud', 'heet', 'fris'],
    ['groot', 'klein', 'lang', 'kort'],
    ['duur', 'goedkoop', 'gratis'],
    ['open', 'gesloten', 'dicht'],
    ['snel', 'langzaam', 'rustig'],
    ['blij', 'boos', 'verdrietig', 'moe', 'bang'],
    ['nieuw', 'oud', 'modern', 'klassiek'],
    ['broer', 'zus', 'neef', 'oom'],
    ['vader', 'moeder', 'opa', 'oma'],
    ['zoon', 'dochter', 'kleinzoon', 'kleindochter'],
    ['collega', 'buurman', 'klant', 'docent'],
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
    ['six', 'seven', 'eight', 'nine', 'ten'],
    ['5', '6', '7', '8', '9', '10'],
    ['open', 'closed', 'packed', 'empty'],
    ['buy', 'sell', 'rent', 'return'],
    ['breakfast', 'lunch', 'dinner', 'dessert'],
    ['warm', 'cold', 'hot', 'chilly'],
    ['big', 'small', 'wide', 'narrow'],
    ['expensive', 'cheap', 'affordable', 'free'],
    ['fast', 'slow', 'quiet', 'loud'],
    ['happy', 'angry', 'worried', 'tired', 'scared'],
    ['brother', 'sister', 'cousin', 'uncle'],
    ['father', 'mother', 'grandfather', 'grandmother'],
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
    ['frühstück', 'mittagessen', 'abendessen'],
    ['warm', 'kalt', 'heiß', 'kühl'],
    ['groß', 'klein', 'lang', 'kurz'],
    ['teuer', 'billig', 'günstig', 'kostenlos'],
    ['offen', 'geschlossen', 'voll', 'leer'],
    ['bruder', 'schwester', 'onkel', 'cousin'],
    ['vater', 'mutter', 'opa', 'oma'],
  ],
  fr: [
    ['gare', 'aéroport', 'station', 'place'],
    ['train', 'bus', 'métro', 'tramway', 'avion'],
    ['gauche', 'droite', 'tout droit'],
    ["aujourd'hui", 'demain', 'hier', 'ce soir'],
    ['toujours', 'jamais', 'rarement', 'parfois'],
    ['chaud', 'froid', 'tiède'],
    ['grand', 'petit', 'long', 'court'],
    ['cher', 'bon marché', 'gratuit'],
    ['ouvert', 'fermé', 'complet'],
    ['frère', 'sœur', 'oncle', 'cousin'],
  ],
  es: [
    ['estación', 'aeropuerto', 'plaza', 'parada'],
    ['tren', 'autobús', 'metro', 'avión'],
    ['izquierda', 'derecha', 'todo recto'],
    ['hoy', 'mañana', 'ayer', 'esta noche'],
    ['siempre', 'nunca', 'rara vez', 'a veces'],
    ['caliente', 'frío', 'tibio'],
    ['grande', 'pequeño', 'largo', 'corto'],
    ['caro', 'barato', 'gratis'],
    ['abierto', 'cerrado', 'lleno'],
    ['hermano', 'hermana', 'tío', 'primo'],
  ],
  fa: [
    ['قطار', 'اتوبوس', 'مترو', 'هواپیما'],
    ['ایستگاه', 'فرودگاه', 'میدان', 'بندر'],
    ['مرکزی', 'شمالی', 'جنوبی', 'محلی'],
    ['چپ', 'راست', 'مستقیم'],
    ['امروز', 'فردا', 'دیروز', 'امشب'],
    ['زود', 'دیر', 'به‌موقع'],
    ['صبحانه', 'ناهار', 'شام'],
    ['گرم', 'سرد', 'داغ', 'خنک'],
    ['بزرگ', 'کوچک', 'بلند', 'کوتاه'],
    ['گران', 'ارزان', 'رایگان'],
    ['باز', 'بسته', 'شلوغ', 'خلوت'],
    ['برادر', 'خواهر', 'عمو', 'پسرعمو'],
  ],
};

/**
 * Generates diverse, high-confusion minimal-pair distractors directly from the correct answer.
 * - Pass 1 (Structural/Pragmatic): keeps main topic nouns intact and mutates article, container,
 *   politeness, preposition, modal, or pronoun — at most 1 trap per token position!
 * - Pass 2 (Semantic Sibling): mutates semantic tokens (e.g. Centraal -> Regionaal, Station -> Plein)
 *   — at most 1 trap per token position first, then additional siblings if still < 3.
 */
export function generatePsychometricTraps(correct: string, lang: Language | string): string[] {
  const baseLang = String(lang || 'en').split('-')[0];
  if (!correct) return [];

  const trimmed = correct.trim();
  const cleanCorrect = cleanText(trimmed);
  const traps: string[] = [];
  const seen = new Set<string>([cleanCorrect]);
  const tokens = trimmed.split(/(\s+)/);

  const collectFromGroups = (groups: string[][] | undefined, maxPerToken: number) => {
    if (!groups) return;
    for (let tIdx = 0; tIdx < tokens.length; tIdx++) {
      const rawTok = tokens[tIdx];
      if (!rawTok || /^\s+$/.test(rawTok)) continue;
      const match = rawTok.match(/^([.,!?;:؟،«»"'()[\]¡¿…]*)(.*?)([.,!?;:؟،«»"'()[\]¡¿…]*)$/);
      if (!match) continue;
      const [, lead, core, trail] = match;
      if (!core) continue;
      const coreLower = core.toLowerCase();

      let addedForThisToken = 0;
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
          if (isQuestionText(trimmed) !== isQuestionText(candidate)) continue;
          seen.add(cleanCand);
          traps.push(candidate);
          addedForThisToken++;
          if (traps.length >= 4) return;
          if (addedForThisToken >= maxPerToken) break;
        }
        if (addedForThisToken >= maxPerToken) break;
      }
    }
  };

  // Pass 1: Structural / Pragmatic / Quantifier / Preposition traps (max 1 per token -> diverse!)
  collectFromGroups(STRUCTURAL_TRAP_GROUPS[baseLang], 1);
  // Pass 2: Semantic-sibling traps (max 1 per token -> diverse!)
  if (traps.length < 3) collectFromGroups(SEMANTIC_SWAP_GROUPS[baseLang], 1);
  // Pass 3: Allow a 2nd sibling if still < 3
  if (traps.length < 3) collectFromGroups(STRUCTURAL_TRAP_GROUPS[baseLang], 2);
  if (traps.length < 3) collectFromGroups(SEMANTIC_SWAP_GROUPS[baseLang], 2);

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
        synthesized.push('Ik wil graag wat bestellen.', 'Het eten smaakt erg lekker.', 'We hebben een tafel gereserveerd.');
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
 * دو گزینه برای تمرین «انتخاب از دو»: همیشه پاسخ درست و فریبنده‌ترین گزینهٔ غلط.
 * جای پاسخ درست (اول یا دوم) از روی متن کارت ثابت است تا با هر بار رندر عوض نشود.
 */
export function pickTwoChoiceOptions(options: string[], correctText: string): string[] {
  const clean = cleanText(correctText.trim());
  const correct = options.find((o) => cleanText(o) === clean) ?? correctText.trim();
  const distractors = options.filter((o) => cleanText(o) !== clean);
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
    const uniqueDistractors = Array.from(
      new Set(
        currentCard.fixedOptions
          .map(o => (o || '').trim())
          .filter(o => o && cleanText(o) !== cleanText(correct))
      )
    );
    const all = [correct, ...uniqueDistractors.slice(0, 3)];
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

    // RULE 2: STRICT WORD COUNT PARITY (prevents 2-word fragments like "Koffie verkeerd" next to 4-word sentences)
    if (correctWordsCount === 1 && candWordsCount > 2) return;
    if (correctWordsCount >= 3 && candWordsCount <= 1) return;
    if (correctWordsCount >= 4 && candWordsCount <= 2) return;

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

    // Strong Topic Affinity
    if (topic && currentCard.topic) {
      if (topic === currentCard.topic) score += 60;
      else score -= 30;
    }

    // Surface / Punctuation Parity
    const candIsExclaim = t.endsWith('!');
    if (isExclaim !== candIsExclaim) {
      score -= 45;
    }

    // Tight Length Proximity
    const ratio = candCharLen / Math.max(1, correctCharLen);
    if (ratio >= 0.8 && ratio <= 1.25) score += 40;
    else if (ratio >= 0.65 && ratio <= 1.45) score += 18;
    else score -= 25;

    // Tight Word Count Proximity
    const wordDiff = Math.abs(candWordsCount - correctWordsCount);
    if (wordDiff === 0) score += 30;
    else if (wordDiff === 1) score += 12;
    else score -= 30;

    // Opening Frame Parity
    if (correctFirstWord && candWords[0] === correctFirstWord) {
      score += 30;
    }

    // Shared Lexical Root / Key Word Overlap
    let sharedWords = 0;
    for (const w of candWords) {
      if (w.length >= 3 && correctWordSet.has(w)) sharedWords++;
    }
    if (sharedWords > 0) {
      score += Math.min(70, sharedWords * 35);
    }

    // Orthographic / Phonetic Bigram Similarity (0..45 pts) + Same-Initial Letter Boost for single words
    const sim = bigramSimilarity(t, correct);
    score += Math.round(sim * 45);
    if (correctWordsCount === 1 && candWords.length === 1 && cleanT[0] && cleanT[0] === cleanCorrect[0]) {
      score += 22;
    }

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

    const currentScore = candidateMap.get(t) ?? -Infinity;
    if (score > currentScore) {
      candidateMap.set(t, score);
    }
  };

  // 1. Multi-dimensional psychometric traps (keep-the-keyword structural/pragmatic traps first!)
  // Allow up to 3 diverse traps so ALL 3 distractors can be genuinely tricky minimal pairs
  const psychometricTraps = generatePsychometricTraps(correct, lang);
  for (let i = 0; i < Math.min(3, psychometricTraps.length); i++) {
    // Earlier traps (Tier A structural/pragmatic) get higher priority
    evaluateAndAdd(psychometricTraps[i], currentCard.topic, currentCard.cefrLevel, undefined, 75 - i * 5);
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

  // 3. Search Universal Multi-Lingual Concepts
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

  // Respect curated human-designed foils when provided on the card (e.g. A0 same-letter alphabet foils)
  if (!isReverse && Array.isArray(currentCard.fixedOptions) && currentCard.fixedOptions.length >= 4) {
    const uniqueFixed = Array.from(new Set(currentCard.fixedOptions.map(s => s.trim()).filter(Boolean)));
    if (uniqueFixed.length >= 4 && uniqueFixed.some(o => cleanText(o) === cleanCorrect)) {
      return fisherYates(uniqueFixed.slice(0, 4));
    }
  }

  const sortedCandidates = Array.from(candidateMap.entries())
    .map(([text, score]) => ({ text, score }))
    .sort((a, b) => b.score - a.score);

  // Sample with controlled variety from the top competitive band so consecutive cards
  // do NOT repeat the exact same 3 distractors (e.g. grape/pizza/cake/rice every turn)
  const topScore = sortedCandidates[0]?.score ?? 0;
  const competitiveBand = sortedCandidates.filter(c => c.score >= topScore - 22).slice(0, 12);
  const tailBand = sortedCandidates.slice(competitiveBand.length);
  const variedOrder = [...fisherYates(competitiveBand), ...tailBand];

  const chosenDistractors: string[] = [];

  for (const c of variedOrder) {
    const cleanCand = cleanText(c.text);
    if (chosenDistractors.some((d) => cleanText(d) === cleanCand)) continue;
    chosenDistractors.push(c.text);
    if (chosenDistractors.length === 3) break;
  }

  if (chosenDistractors.length < 3) {
    for (const trap of psychometricTraps) {
      const cleanT = cleanText(trap);
      if (cleanT !== cleanCorrect && !chosenDistractors.some((d) => cleanText(d) === cleanT)) {
        chosenDistractors.push(trap);
        if (chosenDistractors.length === 3) break;
      }
    }
  }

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
