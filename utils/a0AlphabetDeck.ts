import type { Language, LanguageCard } from '../types';

export interface AlphabetEntry {
  letter: string;
  soundFa: string;
  soundEn: string;
  exampleWord: string;
  foils?: [string, string, string];
  meaningFa: string;
  meaningEn: string;
  pronunciation: string;
  pronunciationFa?: string;
  emoji?: string;
}

const ALPHABET_BY_LANG: Record<string, AlphabetEntry[]> = {
  en: [
    { letter: 'A a', soundFa: 'صدای اَ / اِی', soundEn: 'Sound /æ/ or /eɪ/', exampleWord: 'Apple', foils: ['Apricot', 'Animal', 'Airport'], meaningFa: 'سیب', meaningEn: 'Apple', pronunciation: 'ae-pəl', pronunciationFa: 'اَپِل', emoji: '🍎' },
    { letter: 'B b', soundFa: 'صدای ب', soundEn: 'Sound /b/', exampleWord: 'Book', foils: ['Bread', 'Bridge', 'Bowl'], meaningFa: 'کتاب', meaningEn: 'Book', pronunciation: 'bʊk', pronunciationFa: 'بُک', emoji: '📖' },
    { letter: 'C c', soundFa: 'صدای ک / س', soundEn: 'Sound /k/ or /s/', exampleWord: 'Coffee', foils: ['Cake', 'Cup', 'Coat'], meaningFa: 'قهوه', meaningEn: 'Coffee', pronunciation: 'kɔː-fi', pronunciationFa: 'کافی', emoji: '☕' },
    { letter: 'D d', soundFa: 'صدای د', soundEn: 'Sound /d/', exampleWord: 'Doctor', foils: ['Door', 'Dinner', 'Desk'], meaningFa: 'پزشک / دکتر', meaningEn: 'Doctor', pronunciation: 'dɒk-tər', pronunciationFa: 'داکتِر', emoji: '🩺' },
    { letter: 'E e', soundFa: 'صدای اِ / ای', soundEn: 'Sound /e/ or /iː/', exampleWord: 'Egg', foils: ['Ear', 'Evening', 'Exit'], meaningFa: 'تخم‌مرغ', meaningEn: 'Egg', pronunciation: 'eg', pronunciationFa: 'اِگ', emoji: '🥚' },
    { letter: 'F f', soundFa: 'صدای ف', soundEn: 'Sound /f/', exampleWord: 'Family', foils: ['Friend', 'Fruit', 'Flower'], meaningFa: 'خانواده', meaningEn: 'Family', pronunciation: 'fæm-ə-li', pronunciationFa: 'فَمیلی', emoji: '👨‍👩‍👧‍👦' },
    { letter: 'G g', soundFa: 'صدای گ', soundEn: 'Sound /g/', exampleWord: 'Glass', foils: ['Garden', 'Grape', 'Guest'], meaningFa: 'لیوان', meaningEn: 'Glass', pronunciation: 'glæs', pronunciationFa: 'گِلَس', emoji: '🥛' },
    { letter: 'H h', soundFa: 'صدای ه', soundEn: 'Sound /h/', exampleWord: 'Hello', foils: ['House', 'Hotel', 'Heart'], meaningFa: 'سلام', meaningEn: 'Hello', pronunciation: 'hə-loʊ', pronunciationFa: 'هِلو', emoji: '👋' },
    { letter: 'I i', soundFa: 'صدای ای / آی', soundEn: 'Sound /ɪ/ or /aɪ/', exampleWord: 'Ice', foils: ['Island', 'Idea', 'Ink'], meaningFa: 'یخ', meaningEn: 'Ice', pronunciation: 'aɪs', pronunciationFa: 'آیس', emoji: '🧊' },
    { letter: 'J j', soundFa: 'صدای ج', soundEn: 'Sound /dʒ/', exampleWord: 'Juice', foils: ['Jacket', 'Jam', 'Journey'], meaningFa: 'آب‌میوه', meaningEn: 'Juice', pronunciation: 'dʒuːs', pronunciationFa: 'جوس', emoji: '🧃' },
    { letter: 'K k', soundFa: 'صدای ک', soundEn: 'Sound /k/', exampleWord: 'Key', foils: ['Kitchen', 'Kind', 'Kettle'], meaningFa: 'کلید', meaningEn: 'Key', pronunciation: 'kiː', pronunciationFa: 'کی', emoji: '🔑' },
    { letter: 'L l', soundFa: 'صدای ل', soundEn: 'Sound /l/', exampleWord: 'Love', foils: ['Lemon', 'Light', 'Lunch'], meaningFa: 'عشق / دوست داشتن', meaningEn: 'Love', pronunciation: 'lʌv', pronunciationFa: 'لاو', emoji: '❤️' },
    { letter: 'M m', soundFa: 'صدای م', soundEn: 'Sound /m/', exampleWord: 'Milk', foils: ['Moon', 'Market', 'Morning'], meaningFa: 'شیر', meaningEn: 'Milk', pronunciation: 'mɪlk', pronunciationFa: 'میلک', emoji: '🥛' },
    { letter: 'N n', soundFa: 'صدای ن', soundEn: 'Sound /n/', exampleWord: 'Name', foils: ['Night', 'Nurse', 'Note'], meaningFa: 'نام / اسم', meaningEn: 'Name', pronunciation: 'neɪm', pronunciationFa: 'نِیم', emoji: '🏷️' },
    { letter: 'O o', soundFa: 'صدای اُ / اُو', soundEn: 'Sound /ɒ/ or /oʊ/', exampleWord: 'Open', foils: ['Orange', 'Office', 'Onion'], meaningFa: 'باز', meaningEn: 'Open', pronunciation: 'oʊ-pən', pronunciationFa: 'اُوپِن', emoji: '🚪' },
    { letter: 'P p', soundFa: 'صدای پ', soundEn: 'Sound /p/', exampleWord: 'Please', foils: ['Plate', 'Park', 'Phone'], meaningFa: 'لطفاً', meaningEn: 'Please', pronunciation: 'pliːz', pronunciationFa: 'پلیز', emoji: '🙏' },
    { letter: 'Q q', soundFa: 'صدای کو (kw)', soundEn: 'Sound /kw/', exampleWord: 'Quiet', foils: ['Quick', 'Question', 'Quarter'], meaningFa: 'آرام / ساکت', meaningEn: 'Quiet', pronunciation: 'kwaɪ-ət', pronunciationFa: 'کوایِت', emoji: '🤫' },
    { letter: 'R r', soundFa: 'صدای ر (نرم)', soundEn: 'Sound /r/', exampleWord: 'Rain', foils: ['Rice', 'Room', 'Road'], meaningFa: 'باران', meaningEn: 'Rain', pronunciation: 'reɪn', pronunciationFa: 'رِین', emoji: '🌧️' },
    { letter: 'S s', soundFa: 'صدای س', soundEn: 'Sound /s/', exampleWord: 'Sun', foils: ['Salt', 'Soup', 'Sugar'], meaningFa: 'خورشید', meaningEn: 'Sun', pronunciation: 'sʌn', pronunciationFa: 'سان', emoji: '☀️' },
    { letter: 'T t', soundFa: 'صدای ت', soundEn: 'Sound /t/', exampleWord: 'Tea', foils: ['Table', 'Ticket', 'Time'], meaningFa: 'چای', meaningEn: 'Tea', pronunciation: 'tiː', pronunciationFa: 'تی', emoji: '🍵' },
    { letter: 'U u', soundFa: 'صدای آ / یو', soundEn: 'Sound /ʌ/ or /juː/', exampleWord: 'Umbrella', foils: ['Uncle', 'Under', 'Upstairs'], meaningFa: 'چتر', meaningEn: 'Umbrella', pronunciation: 'ʌm-brel-ə', pronunciationFa: 'آمبرِلا', emoji: '☂️' },
    { letter: 'V v', soundFa: 'صدای و (دندان روی لب)', soundEn: 'Sound /v/', exampleWord: 'Visit', foils: ['Voice', 'Village', 'View'], meaningFa: 'ملاقات / دیدار', meaningEn: 'Visit', pronunciation: 'vɪz-ɪt', pronunciationFa: 'ویزیت', emoji: '🤝' },
    { letter: 'W w', soundFa: 'صدای و (لب گرد)', soundEn: 'Sound /w/', exampleWord: 'Water', foils: ['Window', 'Winter', 'Warm'], meaningFa: 'آب', meaningEn: 'Water', pronunciation: 'wɔː-tər', pronunciationFa: 'واتِر', emoji: '💧' },
    { letter: 'X x', soundFa: 'صدای کس (ks)', soundEn: 'Sound /ks/', exampleWord: 'Taxi', foils: ['Box', 'Exit', 'Next'], meaningFa: 'تاکسی', meaningEn: 'Taxi', pronunciation: 'tæk-si', pronunciationFa: 'تَکسی', emoji: '🚕' },
    { letter: 'Y y', soundFa: 'صدای ی', soundEn: 'Sound /j/', exampleWord: 'Yes', foils: ['Yellow', 'Year', 'Young'], meaningFa: 'بله', meaningEn: 'Yes', pronunciation: 'jes', pronunciationFa: 'یِس', emoji: '✅' },
    { letter: 'Z z', soundFa: 'صدای ز', soundEn: 'Sound /z/', exampleWord: 'Zero', foils: ['Zoo', 'Zone', 'Zebra'], meaningFa: 'صفر', meaningEn: 'Zero', pronunciation: 'zɪə-roʊ', pronunciationFa: 'زیرو', emoji: '0️⃣' },
  ],
  nl: [
    { letter: 'A a', soundFa: 'صدای آ کوتاه/بلند', soundEn: 'Short/long /a/', exampleWord: 'Appel', foils: ['Avond', 'Auto', 'Aardappel'], meaningFa: 'سیب', meaningEn: 'Apple', pronunciation: 'ah-pəl', pronunciationFa: 'آپِل' },
    { letter: 'B b', soundFa: 'صدای ب', soundEn: 'Sound /b/', exampleWord: 'Brood', foils: ['Boek', 'Bord', 'Brug'], meaningFa: 'نان', meaningEn: 'Bread', pronunciation: 'broht', pronunciationFa: 'بروت' },
    { letter: 'D d', soundFa: 'صدای د', soundEn: 'Sound /d/', exampleWord: 'Deur', foils: ['Dorp', 'Drank', 'Dier'], meaningFa: 'در', meaningEn: 'Door', pronunciation: 'dør', pronunciationFa: 'دُور' },
    { letter: 'E e', soundFa: 'صدای اِ', soundEn: 'Sound /e/', exampleWord: 'Ei', foils: ['Eten', 'Eend', 'Eiland'], meaningFa: 'تخم‌مرغ', meaningEn: 'Egg', pronunciation: 'ɛi', pronunciationFa: 'اِی' },
    { letter: 'F f', soundFa: 'صدای ف', soundEn: 'Sound /f/', exampleWord: 'Fiets', foils: ['Fles', 'Foto', 'Fruit'], meaningFa: 'دوچرخه', meaningEn: 'Bicycle', pronunciation: 'feets', pronunciationFa: 'فیتس' },
    { letter: 'G g', soundFa: 'صدای خ (گلویی)', soundEn: 'Guttural /x/', exampleWord: 'Glas', foils: ['Groen', 'Geld', 'Gast'], meaningFa: 'لیوان', meaningEn: 'Glass', pronunciation: 'khlas', pronunciationFa: 'خلاس' },
    { letter: 'H h', soundFa: 'صدای ه', soundEn: 'Sound /h/', exampleWord: 'Huis', foils: ['Hond', 'Hand', 'Hoed'], meaningFa: 'خانه', meaningEn: 'House', pronunciation: 'hœys', pronunciationFa: 'هاویس' },
    { letter: 'IJ ij', soundFa: 'صدای اِی (حرف خاص هلندی)', soundEn: 'Dutch diphthong /ɛi/', exampleWord: 'IJs', foils: ['IJzer', 'IJskast', 'IJsthee'], meaningFa: 'بستنی / یخ', meaningEn: 'Ice / Ice cream', pronunciation: 'ɛis', pronunciationFa: 'اِیس' },
    { letter: 'K k', soundFa: 'صدای ک', soundEn: 'Sound /k/', exampleWord: 'Kat', foils: ['Kaas', 'Koffie', 'Kamer'], meaningFa: 'گربه', meaningEn: 'Cat', pronunciation: 'kat', pronunciationFa: 'کات' },
    { letter: 'M m', soundFa: 'صدای م', soundEn: 'Sound /m/', exampleWord: 'Melk', foils: ['Maan', 'Markt', 'Muur'], meaningFa: 'شیر', meaningEn: 'Milk', pronunciation: 'melk', pronunciationFa: 'مِلک' },
    { letter: 'OE oe', soundFa: 'صدای او (مثل u)', soundEn: 'Sound /u/', exampleWord: 'Boek', foils: ['Koek', 'Doek', 'Hoek'], meaningFa: 'کتاب', meaningEn: 'Book', pronunciation: 'book', pronunciationFa: 'بوک' },
    { letter: 'W w', soundFa: 'صدای و (دندان روی لب)', soundEn: 'Labiodental /ʋ/', exampleWord: 'Water', foils: ['Winkel', 'Winter', 'Weg'], meaningFa: 'آب', meaningEn: 'Water', pronunciation: 'vah-tər', pronunciationFa: 'واتِر' },
  ],
  de: [
    { letter: 'A a', soundFa: 'صدای آ', soundEn: 'Sound /a/', exampleWord: 'Apfel', foils: ['Abend', 'Auto', 'Arm'], meaningFa: 'سیب', meaningEn: 'Apple', pronunciation: 'ap-fəl', pronunciationFa: 'آپفِل' },
    { letter: 'B b', soundFa: 'صدای ب', soundEn: 'Sound /b/', exampleWord: 'Brot', foils: ['Buch', 'Bett', 'Bahn'], meaningFa: 'نان', meaningEn: 'Bread', pronunciation: 'broht', pronunciationFa: 'بروت' },
    { letter: 'CH ch', soundFa: 'صدای خ / ش نرم', soundEn: 'Sound /ç/ or /x/', exampleWord: 'Buch', foils: ['Tuch', 'Dach', 'Bach'], meaningFa: 'کتاب', meaningEn: 'Book', pronunciation: 'bookh', pronunciationFa: 'بوخ' },
    { letter: 'D d', soundFa: 'صدای د', soundEn: 'Sound /d/', exampleWord: 'Danke', foils: ['Dorf', 'Deck', 'Dose'], meaningFa: 'ممنون', meaningEn: 'Thanks', pronunciation: 'dan-kə', pronunciationFa: 'دانکِه' },
    { letter: 'H h', soundFa: 'صدای ه', soundEn: 'Sound /h/', exampleWord: 'Haus', foils: ['Hund', 'Hand', 'Hut'], meaningFa: 'خانه', meaningEn: 'House', pronunciation: 'hows', pronunciationFa: 'هاوس' },
    { letter: 'K k', soundFa: 'صدای ک', soundEn: 'Sound /k/', exampleWord: 'Katze', foils: ['Käse', 'Kaffee', 'Küche'], meaningFa: 'گربه', meaningEn: 'Cat', pronunciation: 'kat-sə', pronunciationFa: 'کاتسِه' },
    { letter: 'SCH sch', soundFa: 'صدای ش', soundEn: 'Sound /ʃ/', exampleWord: 'Schule', foils: ['Schuh', 'Schnee', 'Schiff'], meaningFa: 'مدرسه', meaningEn: 'School', pronunciation: 'shoo-lə', pronunciationFa: 'شولِه' },
    { letter: 'Ü ü', soundFa: 'صدای او با لب جمع', soundEn: 'Rounded /y/', exampleWord: 'Tür', foils: ['Küche', 'Stück', 'Glück'], meaningFa: 'در', meaningEn: 'Door', pronunciation: 'tyr', pronunciationFa: 'تور' },
    { letter: 'W w', soundFa: 'صدای و (مثل v)', soundEn: 'Sound /v/', exampleWord: 'Wasser', foils: ['Wetter', 'Winter', 'Wort'], meaningFa: 'آب', meaningEn: 'Water', pronunciation: 'vas-ər', pronunciationFa: 'واسِر' },
    { letter: 'Z z', soundFa: 'صدای تس (ts)', soundEn: 'Sound /ts/', exampleWord: 'Zug', foils: ['Zeit', 'Zimmer', 'Zucker'], meaningFa: 'قطار', meaningEn: 'Train', pronunciation: 'tsook', pronunciationFa: 'تسوگ' },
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
    { letter: 'A a', soundFa: 'صدای آ', soundEn: 'Sound /a/', exampleWord: 'Ami', meaningFa: 'دوست', meaningEn: 'Friend', pronunciation: 'a-mee', pronunciationFa: 'آمی' },
    { letter: 'B b', soundFa: 'صدای ب', soundEn: 'Sound /b/', exampleWord: 'Bonjour', meaningFa: 'سلام', meaningEn: 'Hello', pronunciation: 'bon-zhoor', pronunciationFa: 'بونژور' },
    { letter: 'Ç ç', soundFa: 'صدای س', soundEn: 'Soft /s/', exampleWord: 'Ça va', meaningFa: 'حالت چطوره؟', meaningEn: 'How is it going?', pronunciation: 'sa va', pronunciationFa: 'سا وا' },
    { letter: 'E / É', soundFa: 'صدای اِ', soundEn: 'Sound /e/', exampleWord: 'École', meaningFa: 'مدرسه', meaningEn: 'School', pronunciation: 'eh-kol', pronunciationFa: 'اِکول' },
    { letter: 'M m', soundFa: 'صدای م', soundEn: 'Sound /m/', exampleWord: 'Merci', meaningFa: 'ممنون', meaningEn: 'Thank you', pronunciation: 'mer-see', pronunciationFa: 'مِرسی' },
    { letter: 'P p', soundFa: 'صدای پ', soundEn: 'Sound /p/', exampleWord: 'Pain', meaningFa: 'نان', meaningEn: 'Bread', pronunciation: 'pan', pronunciationFa: 'پَن' },
  ],
  es: [
    { letter: 'A a', soundFa: 'صدای آ', soundEn: 'Sound /a/', exampleWord: 'Agua', meaningFa: 'آب', meaningEn: 'Water', pronunciation: 'ah-gwa', pronunciationFa: 'آگوا' },
    { letter: 'C c', soundFa: 'صدای ک / س', soundEn: 'Sound /k/ or /s/', exampleWord: 'Casa', meaningFa: 'خانه', meaningEn: 'House', pronunciation: 'ka-sa', pronunciationFa: 'کاسا' },
    { letter: 'H h', soundFa: 'بی‌صدا (خوانده نمی‌شود)', soundEn: 'Silent H', exampleWord: 'Hola', meaningFa: 'سلام', meaningEn: 'Hello', pronunciation: 'oh-la', pronunciationFa: 'اُلا' },
    { letter: 'Ñ ñ', soundFa: 'صدای نی (حرف خاص اسپانیایی)', soundEn: 'Sound /ɲ/ (ny)', exampleWord: 'Niño', meaningFa: 'کودک', meaningEn: 'Child', pronunciation: 'nee-nyo', pronunciationFa: 'نین‌یو' },
    { letter: 'P p', soundFa: 'صدای پ', soundEn: 'Sound /p/', exampleWord: 'Pan', meaningFa: 'نان', meaningEn: 'Bread', pronunciation: 'pan', pronunciationFa: 'پان' },
    { letter: 'S s', soundFa: 'صدای س', soundEn: 'Sound /s/', exampleWord: 'Sol', meaningFa: 'خورشید', meaningEn: 'Sun', pronunciation: 'sol', pronunciationFa: 'سول' },
  ],
};

/**
 * Generates foundational A0 (Pre-A1) Alphabet & Sounds starter cards for a target language.
 * Includes Persian phonetic pronunciation for Persian learners (vital for 60+ absolute beginners)
 * and curated same-letter foils so learners genuinely read the word rather than guessing by initial letter.
 */
export function getA0AlphabetCards(
  targetLanguage: Language,
  nativeLanguage: Language,
  limit = 26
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
    pronunciation: useFa && item.pronunciationFa ? item.pronunciationFa : item.pronunciation,
    hint: item.emoji,
    topic: 'Alphabet & Sounds',
    category: 'CAT_EVERYDAY',
    cefrLevel: 'Pre-A1',
    contentType: 'Vocabulary',
    learningMode: 'Translate',
    difficulty: 'easy',
    points: 1,
    fixedOptions: item.foils ? [...item.foils] : undefined,
    grammarPoint: useFa
      ? `تلفظ ساده: «${item.pronunciationFa || item.pronunciation}» — حرف ${item.letter} (${item.soundFa})`
      : `Alphabet & Sound: ${item.letter} (${item.soundEn})`,
  }));
}
