import type { Language, LanguageCard } from '../types';

export interface AlphabetEntry {
  letter: string;
  soundFa: string;
  soundEn: string;
  exampleWord: string;
  meaningFa: string;
  meaningEn: string;
  pronunciation: string;
}

const ALPHABET_BY_LANG: Record<string, AlphabetEntry[]> = {
  en: [
    { letter: 'A a', soundFa: 'صدای اَ / اِی', soundEn: 'Sound /æ/ or /eɪ/', exampleWord: 'Apple', meaningFa: 'سیب', meaningEn: 'Apple', pronunciation: 'ae-pəl' },
    { letter: 'B b', soundFa: 'صدای ب', soundEn: 'Sound /b/', exampleWord: 'Book', meaningFa: 'کتاب', meaningEn: 'Book', pronunciation: 'bʊk' },
    { letter: 'C c', soundFa: 'صدای ک / س', soundEn: 'Sound /k/ or /s/', exampleWord: 'Cat', meaningFa: 'گربه', meaningEn: 'Cat', pronunciation: 'kæt' },
    { letter: 'D d', soundFa: 'صدای د', soundEn: 'Sound /d/', exampleWord: 'Door', meaningFa: 'در', meaningEn: 'Door', pronunciation: 'dɔːr' },
    { letter: 'E e', soundFa: 'صدای اِ / ای', soundEn: 'Sound /e/ or /iː/', exampleWord: 'Egg', meaningFa: 'تخم‌مرغ', meaningEn: 'Egg', pronunciation: 'eg' },
    { letter: 'F f', soundFa: 'صدای ف', soundEn: 'Sound /f/', exampleWord: 'Fish', meaningFa: 'ماهی', meaningEn: 'Fish', pronunciation: 'fɪʃ' },
    { letter: 'G g', soundFa: 'صدای گ', soundEn: 'Sound /g/', exampleWord: 'Glass', meaningFa: 'لیوان', meaningEn: 'Glass', pronunciation: 'glæs' },
    { letter: 'H h', soundFa: 'صدای ه', soundEn: 'Sound /h/', exampleWord: 'House', meaningFa: 'خانه', meaningEn: 'House', pronunciation: 'haʊs' },
    { letter: 'I i', soundFa: 'صدای ای / آی', soundEn: 'Sound /ɪ/ or /aɪ/', exampleWord: 'Ice', meaningFa: 'یخ', meaningEn: 'Ice', pronunciation: 'aɪs' },
    { letter: 'M m', soundFa: 'صدای م', soundEn: 'Sound /m/', exampleWord: 'Milk', meaningFa: 'شیر', meaningEn: 'Milk', pronunciation: 'mɪlk' },
    { letter: 'S s', soundFa: 'صدای س', soundEn: 'Sound /s/', exampleWord: 'Sun', meaningFa: 'خورشید', meaningEn: 'Sun', pronunciation: 'sʌn' },
    { letter: 'W w', soundFa: 'صدای و (لب گرد)', soundEn: 'Sound /w/', exampleWord: 'Water', meaningFa: 'آب', meaningEn: 'Water', pronunciation: 'wɔː-tər' },
  ],
  nl: [
    { letter: 'A a', soundFa: 'صدای آ کوتاه/بلند', soundEn: 'Short/long /a/', exampleWord: 'Appel', meaningFa: 'سیب', meaningEn: 'Apple', pronunciation: 'ah-pəl' },
    { letter: 'B b', soundFa: 'صدای ب', soundEn: 'Sound /b/', exampleWord: 'Brood', meaningFa: 'نان', meaningEn: 'Bread', pronunciation: 'broht' },
    { letter: 'D d', soundFa: 'صدای د', soundEn: 'Sound /d/', exampleWord: 'Deur', meaningFa: 'در', meaningEn: 'Door', pronunciation: 'dør' },
    { letter: 'E e', soundFa: 'صدای اِ', soundEn: 'Sound /e/', exampleWord: 'Ei', meaningFa: 'تخم‌مرغ', meaningEn: 'Egg', pronunciation: 'ɛi' },
    { letter: 'F f', soundFa: 'صدای ف', soundEn: 'Sound /f/', exampleWord: 'Fiets', meaningFa: 'دوچرخه', meaningEn: 'Bicycle', pronunciation: 'feets' },
    { letter: 'G g', soundFa: 'صدای خ (گلویی)', soundEn: 'Guttural /x/', exampleWord: 'Glas', meaningFa: 'لیوان', meaningEn: 'Glass', pronunciation: 'khlas' },
    { letter: 'H h', soundFa: 'صدای ه', soundEn: 'Sound /h/', exampleWord: 'Huis', meaningFa: 'خانه', meaningEn: 'House', pronunciation: 'hœys' },
    { letter: 'IJ ij', soundFa: 'صدای اِی (حرف خاص هلندی)', soundEn: 'Dutch diphthong /ɛi/', exampleWord: 'IJs', meaningFa: 'بستنی / یخ', meaningEn: 'Ice / Ice cream', pronunciation: 'ɛis' },
    { letter: 'K k', soundFa: 'صدای ک', soundEn: 'Sound /k/', exampleWord: 'Kat', meaningFa: 'گربه', meaningEn: 'Cat', pronunciation: 'kat' },
    { letter: 'M m', soundFa: 'صدای م', soundEn: 'Sound /m/', exampleWord: 'Melk', meaningFa: 'شیر', meaningEn: 'Milk', pronunciation: 'melk' },
    { letter: 'OE oe', soundFa: 'صدای او (مثل u)', soundEn: 'Sound /u/', exampleWord: 'Boek', meaningFa: 'کتاب', meaningEn: 'Book', pronunciation: 'book' },
    { letter: 'W w', soundFa: 'صدای و (دندان روی لب)', soundEn: 'Labiodental /ʋ/', exampleWord: 'Water', meaningFa: 'آب', meaningEn: 'Water', pronunciation: 'vah-tər' },
  ],
  de: [
    { letter: 'A a', soundFa: 'صدای آ', soundEn: 'Sound /a/', exampleWord: 'Apfel', meaningFa: 'سیب', meaningEn: 'Apple', pronunciation: 'ap-fəl' },
    { letter: 'B b', soundFa: 'صدای ب', soundEn: 'Sound /b/', exampleWord: 'Brot', meaningFa: 'نان', meaningEn: 'Bread', pronunciation: 'broht' },
    { letter: 'CH ch', soundFa: 'صدای خ / ش نرم', soundEn: 'Sound /ç/ or /x/', exampleWord: 'Buch', meaningFa: 'کتاب', meaningEn: 'Book', pronunciation: 'bookh' },
    { letter: 'D d', soundFa: 'صدای د', soundEn: 'Sound /d/', exampleWord: 'Danke', meaningFa: 'ممنون', meaningEn: 'Thanks', pronunciation: 'dan-kə' },
    { letter: 'H h', soundFa: 'صدای ه', soundEn: 'Sound /h/', exampleWord: 'Haus', meaningFa: 'خانه', meaningEn: 'House', pronunciation: 'hows' },
    { letter: 'K k', soundFa: 'صدای ک', soundEn: 'Sound /k/', exampleWord: 'Katze', meaningFa: 'گربه', meaningEn: 'Cat', pronunciation: 'kat-sə' },
    { letter: 'SCH sch', soundFa: 'صدای ش', soundEn: 'Sound /ʃ/', exampleWord: 'Schule', meaningFa: 'مدرسه', meaningEn: 'School', pronunciation: 'shoo-lə' },
    { letter: 'Ü ü', soundFa: 'صدای او با لب جمع', soundEn: 'Rounded /y/', exampleWord: 'Tür', meaningFa: 'در', meaningEn: 'Door', pronunciation: 'tyr' },
    { letter: 'W w', soundFa: 'صدای و (مثل v)', soundEn: 'Sound /v/', exampleWord: 'Wasser', meaningFa: 'آب', meaningEn: 'Water', pronunciation: 'vas-ər' },
    { letter: 'Z z', soundFa: 'صدای تس (ts)', soundEn: 'Sound /ts/', exampleWord: 'Zug', meaningFa: 'قطار', meaningEn: 'Train', pronunciation: 'tsook' },
  ],
  fa: [
    { letter: 'آ / ا', soundFa: 'صدای آ بلند', soundEn: 'Long /ɑː/ sound', exampleWord: 'آب', meaningFa: 'آب', meaningEn: 'Water', pronunciation: 'aab' },
    { letter: 'ب', soundFa: 'صدای ب', soundEn: 'Sound /b/', exampleWord: 'باران', meaningFa: 'باران', meaningEn: 'Rain', pronunciation: 'baa-raan' },
    { letter: 'پ', soundFa: 'صدای پ (حرف خاص فارسی)', soundEn: 'Persian /p/', exampleWord: 'پدر', meaningFa: 'پدر', meaningEn: 'Father', pronunciation: 'pe-dar' },
    { letter: 'ت', soundFa: 'صدای ت', soundEn: 'Sound /t/', exampleWord: 'توت', meaningFa: 'توت', meaningEn: 'Berry', pronunciation: 'toot' },
    { letter: 'د', soundFa: 'صدای د', soundEn: 'Sound /d/', exampleWord: 'در', meaningFa: 'در', meaningEn: 'Door', pronunciation: 'dar' },
    { letter: 'س', soundFa: 'صدای س', soundEn: 'Sound /s/', exampleWord: 'سلام', meaningFa: 'سلام', meaningEn: 'Hello', pronunciation: 'sa-laam' },
    { letter: 'م', soundFa: 'صدای م', soundEn: 'Sound /m/', exampleWord: 'مادر', meaningFa: 'مادر', meaningEn: 'Mother', pronunciation: 'maa-dar' },
    { letter: 'ن', soundFa: 'صدای ن', soundEn: 'Sound /n/', exampleWord: 'نان', meaningFa: 'نان', meaningEn: 'Bread', pronunciation: 'naan' },
  ],
  ar: [
    { letter: 'ا', soundFa: 'حرف الف (آ)', soundEn: 'Alif (/aː/)', exampleWord: 'أسد', meaningFa: 'شیر (حیوان)', meaningEn: 'Lion', pronunciation: 'a-sad' },
    { letter: 'ب', soundFa: 'حرف باء (ب)', soundEn: 'Ba (/b/)', exampleWord: 'باب', meaningFa: 'در', meaningEn: 'Door', pronunciation: 'baab' },
    { letter: 'ت', soundFa: 'حرف تاء (ت)', soundEn: 'Ta (/t/)', exampleWord: 'تفاح', meaningFa: 'سیب', meaningEn: 'Apple', pronunciation: 'tuf-faah' },
    { letter: 'س', soundFa: 'حرف سین (س)', soundEn: 'Sin (/s/)', exampleWord: 'سلام', meaningFa: 'سلام', meaningEn: 'Peace / Hello', pronunciation: 'sa-laam' },
    { letter: 'ك', soundFa: 'حرف کاف (ک)', soundEn: 'Kaf (/k/)', exampleWord: 'كتاب', meaningFa: 'کتاب', meaningEn: 'Book', pronunciation: 'ki-taab' },
    { letter: 'م', soundFa: 'حرف میم (م)', soundEn: 'Mim (/m/)', exampleWord: 'ماء', meaningFa: 'آب', meaningEn: 'Water', pronunciation: 'maa' },
  ],
  fr: [
    { letter: 'A a', soundFa: 'صدای آ', soundEn: 'Sound /a/', exampleWord: 'Ami', meaningFa: 'دوست', meaningEn: 'Friend', pronunciation: 'a-mee' },
    { letter: 'B b', soundFa: 'صدای ب', soundEn: 'Sound /b/', exampleWord: 'Bonjour', meaningFa: 'سلام', meaningEn: 'Hello', pronunciation: 'bon-zhoor' },
    { letter: 'Ç ç', soundFa: 'صدای س', soundEn: 'Soft /s/', exampleWord: 'Ça va', meaningFa: 'حالت چطوره؟', meaningEn: 'How is it going?', pronunciation: 'sa va' },
    { letter: 'E / É', soundFa: 'صدای اِ', soundEn: 'Sound /e/', exampleWord: 'École', meaningFa: 'مدرسه', meaningEn: 'School', pronunciation: 'eh-kol' },
    { letter: 'M m', soundFa: 'صدای م', soundEn: 'Sound /m/', exampleWord: 'Merci', meaningFa: 'ممنون', meaningEn: 'Thank you', pronunciation: 'mer-see' },
    { letter: 'P p', soundFa: 'صدای پ', soundEn: 'Sound /p/', exampleWord: 'Pain', meaningFa: 'نان', meaningEn: 'Bread', pronunciation: 'pan' },
  ],
  es: [
    { letter: 'A a', soundFa: 'صدای آ', soundEn: 'Sound /a/', exampleWord: 'Agua', meaningFa: 'آب', meaningEn: 'Water', pronunciation: 'ah-gwa' },
    { letter: 'C c', soundFa: 'صدای ک / س', soundEn: 'Sound /k/ or /s/', exampleWord: 'Casa', meaningFa: 'خانه', meaningEn: 'House', pronunciation: 'ka-sa' },
    { letter: 'H h', soundFa: 'بی‌صدا (خوانده نمی‌شود)', soundEn: 'Silent H', exampleWord: 'Hola', meaningFa: 'سلام', meaningEn: 'Hello', pronunciation: 'oh-la' },
    { letter: 'Ñ ñ', soundFa: 'صدای نی (حرف خاص اسپانیایی)', soundEn: 'Sound /ɲ/ (ny)', exampleWord: 'Niño', meaningFa: 'کودک', meaningEn: 'Child', pronunciation: 'nee-nyo' },
    { letter: 'P p', soundFa: 'صدای پ', soundEn: 'Sound /p/', exampleWord: 'Pan', meaningFa: 'نان', meaningEn: 'Bread', pronunciation: 'pan' },
    { letter: 'S s', soundFa: 'صدای س', soundEn: 'Sound /s/', exampleWord: 'Sol', meaningFa: 'خورشید', meaningEn: 'Sun', pronunciation: 'sol' },
  ],
};

/**
 * Generates foundational A0 (Pre-A1) Alphabet & Sounds starter cards for a target language.
 * Used at the very beginning of A0 sessions so absolute beginners start from letters and sounds.
 */
export function getA0AlphabetCards(
  targetLanguage: Language,
  nativeLanguage: Language,
  limit = 8
): LanguageCard[] {
  const baseLang = String(targetLanguage || 'en').split('-')[0].toLowerCase();
  const entries = ALPHABET_BY_LANG[baseLang] || ALPHABET_BY_LANG.en;
  const useFa = String(nativeLanguage || '').startsWith('fa');

  return entries.slice(0, limit).map((item, idx) => ({
    id: `a0_alpha_${baseLang}_${idx}`,
    targetText: item.exampleWord,
    targetLanguage,
    nativeLanguage,
    translation: useFa
      ? `حرف ${item.letter} (${item.soundFa}) — ${item.meaningFa}`
      : `Letter ${item.letter} (${item.soundEn}) — ${item.meaningEn}`,
    prompt: useFa
      ? `حرف «${item.letter}» با ${item.soundFa} — مثال: ${item.meaningFa}`
      : `Letter "${item.letter}" (${item.soundEn}) — Example: ${item.meaningEn}`,
    pronunciation: item.pronunciation,
    topic: 'Alphabet & Sounds',
    category: 'CAT_EVERYDAY',
    cefrLevel: 'Pre-A1',
    contentType: 'Vocabulary',
    learningMode: 'Translate',
    difficulty: 'easy',
    points: 1,
    grammarPoint: useFa ? `الفبا و آوا: حرف ${item.letter} (${item.soundFa})` : `Alphabet & Sound: ${item.letter} (${item.soundEn})`,
  }));
}
