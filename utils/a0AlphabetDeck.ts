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
 * Extra phonics variations for the SAME letters — teaches learners how one letter
 * (like English A, C, E, G, I, O, U) can have different sounds across fresh words
 * so A0 sessions NEVER get stuck repeating "A -> Apple" every time!
 */
const A0_PHONICS_VARIATIONS: Record<string, AlphabetEntry[]> = {
  en: [
    // Letter A: short /æ/ (Apple, Ant), long /eɪ/ (Cake, Apricot), broad /ɑː/ (Arm)
    { letter: 'A a', soundFa: 'صدای اِی کشیده (مثل کِیک)', soundEn: 'Long A /eɪ/', exampleWord: 'Cake', foils: ['Coat', 'Cup', 'Cold'], meaningFa: 'کیک', meaningEn: 'Cake', pronunciation: 'keɪk', pronunciationFa: 'کِیک', emoji: '🎂' },
    { letter: 'A a', soundFa: 'صدای آ بلند (مثل آرم)', soundEn: 'Broad A /ɑː/', exampleWord: 'Arm', foils: ['Ant', 'Art', 'Ask'], meaningFa: 'بازو', meaningEn: 'Arm', pronunciation: 'ɑːrm', pronunciationFa: 'آرم', emoji: '💪' },
    { letter: 'A a', soundFa: 'صدای اَ کوتاه (مثل اَنت)', soundEn: 'Short A /æ/', exampleWord: 'Ant', foils: ['Arm', 'Art', 'Air'], meaningFa: 'مورچه', meaningEn: 'Ant', pronunciation: 'ænt', pronunciationFa: 'اَنت', emoji: '🐜' },
    // Letter C: hard /k/ (Coffee, Cat) vs soft /s/ before i/e (City)
    { letter: 'C c', soundFa: 'صدای س نرم (پیش از i / e)', soundEn: 'Soft C /s/ before i/e', exampleWord: 'City', foils: ['Cat', 'Cup', 'Car'], meaningFa: 'شهر', meaningEn: 'City', pronunciation: 'sɪ-ti', pronunciationFa: 'سیتی', emoji: '🏙️' },
    { letter: 'C c', soundFa: 'صدای ک سخت', soundEn: 'Hard C /k/', exampleWord: 'Cat', foils: ['Cap', 'Car', 'Cup'], meaningFa: 'گربه', meaningEn: 'Cat', pronunciation: 'kæt', pronunciationFa: 'کَت', emoji: '🐱' },
    // Letter E: short /e/ (Egg, Elephant) vs long /iː/ (Evening)
    { letter: 'E e', soundFa: 'صدای ای کشیده', soundEn: 'Long E /iː/', exampleWord: 'Evening', foils: ['Egg', 'Exit', 'East'], meaningFa: 'عصر / سر شب', meaningEn: 'Evening', pronunciation: 'iːv-nɪŋ', pronunciationFa: 'ایونینگ', emoji: '🌆' },
    { letter: 'E e', soundFa: 'صدای اِ کوتاه', soundEn: 'Short E /e/', exampleWord: 'Elephant', foils: ['Elbow', 'Engine', 'Entry'], meaningFa: 'فیل', meaningEn: 'Elephant', pronunciation: 'el-ɪ-fənt', pronunciationFa: 'اِلِفِنت', emoji: '🐘' },
    // Letter G: hard /g/ (Glass) vs soft /dʒ/ before i/e (Giraffe)
    { letter: 'G g', soundFa: 'صدای ج نرم (پیش از i / e)', soundEn: 'Soft G /dʒ/ before i/e', exampleWord: 'Giraffe', foils: ['Garden', 'Glass', 'Green'], meaningFa: 'زرافه', meaningEn: 'Giraffe', pronunciation: 'dʒɪ-ræf', pronunciationFa: 'جیراف', emoji: '🦒' },
    { letter: 'G g', soundFa: 'صدای گ سخت', soundEn: 'Hard G /g/', exampleWord: 'Garden', foils: ['Glass', 'Grape', 'Gate'], meaningFa: 'باغ / باغچه', meaningEn: 'Garden', pronunciation: 'ɡɑːr-dən', pronunciationFa: 'گاردِن', emoji: '🌻' },
    // Letter I: long /aɪ/ (Ice, Island) vs short /ɪ/ (Ink)
    { letter: 'I i', soundFa: 'صدای ای کوتاه', soundEn: 'Short I /ɪ/', exampleWord: 'Ink', foils: ['Ice', 'Iron', 'Idea'], meaningFa: 'جوهر', meaningEn: 'Ink', pronunciation: 'ɪŋk', pronunciationFa: 'اینک', emoji: '🖋️' },
    { letter: 'I i', soundFa: 'صدای آی کشیده', soundEn: 'Long I /aɪ/', exampleWord: 'Island', foils: ['Ink', 'Insect', 'Inside'], meaningFa: 'جزیره', meaningEn: 'Island', pronunciation: 'aɪ-lənd', pronunciationFa: 'آیلَند', emoji: '🏝️' },
    // Letter O: long /oʊ/ (Open) vs short /ɒ/ (Orange, Office)
    { letter: 'O o', soundFa: 'صدای اُ کوتاه', soundEn: 'Short O /ɒ/', exampleWord: 'Orange', foils: ['Open', 'Ocean', 'Onion'], meaningFa: 'پرتقال', meaningEn: 'Orange', pronunciation: 'ɒr-ɪndʒ', pronunciationFa: 'اُرِنج', emoji: '🍊' },
    { letter: 'O o', soundFa: 'صدای اُ کوتاه', soundEn: 'Short O /ɒ/', exampleWord: 'Office', foils: ['Open', 'Olive', 'Oven'], meaningFa: 'دفتر کار', meaningEn: 'Office', pronunciation: 'ɒf-ɪs', pronunciationFa: 'آفیس', emoji: '🏢' },
    // Letter U: short /ʌ/ (Umbrella) vs long /juː/ (University)
    { letter: 'U u', soundFa: 'صدای یو کشیده', soundEn: 'Long U /juː/', exampleWord: 'University', foils: ['Umbrella', 'Uncle', 'Under'], meaningFa: 'دانشگاه', meaningEn: 'University', pronunciation: 'juː-nɪ-vɜːr-sə-ti', pronunciationFa: 'یونیوِرسیتی', emoji: '🎓' },
    // Fresh second words for high-frequency consonants
    { letter: 'B b', soundFa: 'صدای ب', soundEn: 'Sound /b/', exampleWord: 'Bread', foils: ['Book', 'Bridge', 'Bowl'], meaningFa: 'نان', meaningEn: 'Bread', pronunciation: 'bred', pronunciationFa: 'بِرِد', emoji: '🍞' },
    { letter: 'D d', soundFa: 'صدای د', soundEn: 'Sound /d/', exampleWord: 'Door', foils: ['Doctor', 'Desk', 'Dinner'], meaningFa: 'در', meaningEn: 'Door', pronunciation: 'dɔːr', pronunciationFa: 'دور', emoji: '🚪' },
    { letter: 'F f', soundFa: 'صدای ف', soundEn: 'Sound /f/', exampleWord: 'Flower', foils: ['Family', 'Friend', 'Fruit'], meaningFa: 'گل', meaningEn: 'Flower', pronunciation: 'flaʊ-ər', pronunciationFa: 'فلاوِر', emoji: '🌸' },
    { letter: 'H h', soundFa: 'صدای ه', soundEn: 'Sound /h/', exampleWord: 'House', foils: ['Hello', 'Hotel', 'Heart'], meaningFa: 'خانه', meaningEn: 'House', pronunciation: 'haʊs', pronunciationFa: 'هاوس', emoji: '🏠' },
    { letter: 'M m', soundFa: 'صدای م', soundEn: 'Sound /m/', exampleWord: 'Moon', foils: ['Milk', 'Market', 'Morning'], meaningFa: 'ماه', meaningEn: 'Moon', pronunciation: 'muːn', pronunciationFa: 'مون', emoji: '🌙' },
    { letter: 'P p', soundFa: 'صدای پ', soundEn: 'Sound /p/', exampleWord: 'Park', foils: ['Please', 'Plate', 'Phone'], meaningFa: 'پارک', meaningEn: 'Park', pronunciation: 'pɑːrk', pronunciationFa: 'پارک', emoji: '🌳' },
    { letter: 'R r', soundFa: 'صدای ر (نرم)', soundEn: 'Sound /r/', exampleWord: 'Rice', foils: ['Rain', 'Room', 'Road'], meaningFa: 'برنج', meaningEn: 'Rice', pronunciation: 'raɪs', pronunciationFa: 'رایس', emoji: '🍚' },
    { letter: 'S s', soundFa: 'صدای س', soundEn: 'Sound /s/', exampleWord: 'Sugar', foils: ['Sun', 'Salt', 'Soup'], meaningFa: 'شکر', meaningEn: 'Sugar', pronunciation: 'ʃʊ-ɡər', pronunciationFa: 'شوگِر', emoji: '🧂' },
    { letter: 'T t', soundFa: 'صدای ت', soundEn: 'Sound /t/', exampleWord: 'Table', foils: ['Tea', 'Ticket', 'Time'], meaningFa: 'میز', meaningEn: 'Table', pronunciation: 'teɪ-bəl', pronunciationFa: 'تِیبِل', emoji: '🪑' },
    { letter: 'W w', soundFa: 'صدای و (لب گرد)', soundEn: 'Sound /w/', exampleWord: 'Window', foils: ['Water', 'Winter', 'Warm'], meaningFa: 'پنجره', meaningEn: 'Window', pronunciation: 'wɪn-doʊ', pronunciationFa: 'ویندو', emoji: '🪟' },
    // Additional rich examples so EVERY English letter A-Z has 3+ interactive words
    { letter: 'B b', soundFa: 'صدای ب', soundEn: 'Sound /b/', exampleWord: 'Bridge', meaningFa: 'پل', meaningEn: 'Bridge', pronunciation: 'brɪdʒ', pronunciationFa: 'بریج', emoji: '🌉' },
    { letter: 'D d', soundFa: 'صدای د', soundEn: 'Sound /d/', exampleWord: 'Dinner', meaningFa: 'شام', meaningEn: 'Dinner', pronunciation: 'dɪn-ər', pronunciationFa: 'دینِر', emoji: '🍽️' },
    { letter: 'F f', soundFa: 'صدای ف', soundEn: 'Sound /f/', exampleWord: 'Friend', meaningFa: 'دوست', meaningEn: 'Friend', pronunciation: 'frend', pronunciationFa: 'فرِند', emoji: '🤝' },
    { letter: 'H h', soundFa: 'صدای ه', soundEn: 'Sound /h/', exampleWord: 'Heart', meaningFa: 'قلب', meaningEn: 'Heart', pronunciation: 'hɑːrt', pronunciationFa: 'هارت', emoji: '❤️' },
    { letter: 'J j', soundFa: 'صدای ج', soundEn: 'Sound /dʒ/', exampleWord: 'Jacket', meaningFa: 'ژاکت / کاپشن', meaningEn: 'Jacket', pronunciation: 'dʒæk-ɪt', pronunciationFa: 'جَکِت', emoji: '🧥' },
    { letter: 'J j', soundFa: 'صدای ج', soundEn: 'Sound /dʒ/', exampleWord: 'Jam', meaningFa: 'مربا', meaningEn: 'Jam', pronunciation: 'dʒæm', pronunciationFa: 'جَم', emoji: '🍓' },
    { letter: 'K k', soundFa: 'صدای ک', soundEn: 'Sound /k/', exampleWord: 'Kitchen', meaningFa: 'آشپزخانه', meaningEn: 'Kitchen', pronunciation: 'kɪtʃ-ən', pronunciationFa: 'کیچِن', emoji: '🍳' },
    { letter: 'K k', soundFa: 'صدای ک', soundEn: 'Sound /k/', exampleWord: 'Kind', meaningFa: 'مهربان', meaningEn: 'Kind', pronunciation: 'kaɪnd', pronunciationFa: 'کایند', emoji: '💛' },
    { letter: 'L l', soundFa: 'صدای ل', soundEn: 'Sound /l/', exampleWord: 'Lemon', meaningFa: 'لیمو', meaningEn: 'Lemon', pronunciation: 'lem-ən', pronunciationFa: 'لِمِن', emoji: '🍋' },
    { letter: 'L l', soundFa: 'صدای ل', soundEn: 'Sound /l/', exampleWord: 'Light', meaningFa: 'نور / روشن', meaningEn: 'Light', pronunciation: 'laɪt', pronunciationFa: 'لایت', emoji: '💡' },
    { letter: 'M m', soundFa: 'صدای م', soundEn: 'Sound /m/', exampleWord: 'Morning', meaningFa: 'صبح', meaningEn: 'Morning', pronunciation: 'mɔːr-nɪŋ', pronunciationFa: 'مورنینگ', emoji: '🌅' },
    { letter: 'N n', soundFa: 'صدای ن', soundEn: 'Sound /n/', exampleWord: 'Night', meaningFa: 'شب', meaningEn: 'Night', pronunciation: 'naɪt', pronunciationFa: 'نایت', emoji: '🌃' },
    { letter: 'N n', soundFa: 'صدای ن', soundEn: 'Sound /n/', exampleWord: 'Nurse', meaningFa: 'پرستار', meaningEn: 'Nurse', pronunciation: 'nɜːrs', pronunciationFa: 'نِرس', emoji: '🩺' },
    { letter: 'P p', soundFa: 'صدای پ', soundEn: 'Sound /p/', exampleWord: 'Phone', meaningFa: 'تلفن / گوشی', meaningEn: 'Phone', pronunciation: 'foʊn', pronunciationFa: 'فُون', emoji: '📱' },
    { letter: 'Q q', soundFa: 'صدای کو (kw)', soundEn: 'Sound /kw/', exampleWord: 'Question', meaningFa: 'سؤال', meaningEn: 'Question', pronunciation: 'kwes-tʃən', pronunciationFa: 'کوِسچِن', emoji: '❓' },
    { letter: 'Q q', soundFa: 'صدای کو (kw)', soundEn: 'Sound /kw/', exampleWord: 'Quick', meaningFa: 'سریع', meaningEn: 'Quick', pronunciation: 'kwɪk', pronunciationFa: 'کوئیک', emoji: '⚡' },
    { letter: 'R r', soundFa: 'صدای ر (نرم)', soundEn: 'Sound /r/', exampleWord: 'Room', meaningFa: 'اتاق', meaningEn: 'Room', pronunciation: 'ruːm', pronunciationFa: 'روم', emoji: '🛋️' },
    { letter: 'S s', soundFa: 'صدای س', soundEn: 'Sound /s/', exampleWord: 'Soup', meaningFa: 'سوپ', meaningEn: 'Soup', pronunciation: 'suːp', pronunciationFa: 'سوپ', emoji: '🥣' },
    { letter: 'T t', soundFa: 'صدای ت', soundEn: 'Sound /t/', exampleWord: 'Ticket', meaningFa: 'بلیط', meaningEn: 'Ticket', pronunciation: 'tɪk-ɪt', pronunciationFa: 'تیکِت', emoji: '🎫' },
    { letter: 'U u', soundFa: 'صدای آ کوتاه', soundEn: 'Short U /ʌ/', exampleWord: 'Uncle', meaningFa: 'عمو / دایی', meaningEn: 'Uncle', pronunciation: 'ʌŋ-kəl', pronunciationFa: 'آنکِل', emoji: '👨' },
    { letter: 'V v', soundFa: 'صدای و (دندان روی لب)', soundEn: 'Sound /v/', exampleWord: 'Voice', meaningFa: 'صدا', meaningEn: 'Voice', pronunciation: 'vɔɪs', pronunciationFa: 'وویس', emoji: '🗣️' },
    { letter: 'V v', soundFa: 'صدای و (دندان روی لب)', soundEn: 'Sound /v/', exampleWord: 'Village', meaningFa: 'روستا', meaningEn: 'Village', pronunciation: 'vɪl-ɪdʒ', pronunciationFa: 'ویلِج', emoji: '🏡' },
    { letter: 'W w', soundFa: 'صدای و (لب گرد)', soundEn: 'Sound /w/', exampleWord: 'Winter', meaningFa: 'زمستان', meaningEn: 'Winter', pronunciation: 'wɪn-tər', pronunciationFa: 'وینتِر', emoji: '❄️' },
    { letter: 'X x', soundFa: 'صدای کس (ks)', soundEn: 'Sound /ks/', exampleWord: 'Box', meaningFa: 'جعبه', meaningEn: 'Box', pronunciation: 'bɒks', pronunciationFa: 'باکس', emoji: '📦' },
    { letter: 'X x', soundFa: 'صدای کس (ks)', soundEn: 'Sound /ks/', exampleWord: 'Exit', meaningFa: 'خروج', meaningEn: 'Exit', pronunciation: 'ek-sɪt', pronunciationFa: 'اِگزیت', emoji: '🚪' },
    { letter: 'Y y', soundFa: 'صدای ی', soundEn: 'Sound /j/', exampleWord: 'Yellow', meaningFa: 'زرد', meaningEn: 'Yellow', pronunciation: 'jel-oʊ', pronunciationFa: 'یِلو', emoji: '💛' },
    { letter: 'Y y', soundFa: 'صدای ی', soundEn: 'Sound /j/', exampleWord: 'Year', meaningFa: 'سال', meaningEn: 'Year', pronunciation: 'jɪər', pronunciationFa: 'ییر', emoji: '📅' },
    { letter: 'Z z', soundFa: 'صدای ز', soundEn: 'Sound /z/', exampleWord: 'Zoo', meaningFa: 'باغ‌وحش', meaningEn: 'Zoo', pronunciation: 'zuː', pronunciationFa: 'زو', emoji: '🦁' },
    { letter: 'Z z', soundFa: 'صدای ز', soundEn: 'Sound /z/', exampleWord: 'Zebra', meaningFa: 'گورخر', meaningEn: 'Zebra', pronunciation: 'ziː-brə', pronunciationFa: 'زیبرا', emoji: '🦓' },
  ],
  nl: [
    { letter: 'A a', soundFa: 'صدای آ بلند', soundEn: 'Long /aː/', exampleWord: 'Avond', foils: ['Appel', 'Auto', 'Arm'], meaningFa: 'عصر / شب', meaningEn: 'Evening', pronunciation: 'aa-vont', pronunciationFa: 'آوُنت', emoji: '🌆' },
    { letter: 'A a', soundFa: 'صدای آو', soundEn: 'Diphthong /ɑu/', exampleWord: 'Auto', meaningFa: 'ماشین', meaningEn: 'Car', pronunciation: 'ow-toh', pronunciationFa: 'آوتو', emoji: '🚗' },
    { letter: 'B b', soundFa: 'صدای ب', soundEn: 'Sound /b/', exampleWord: 'Boek', foils: ['Brood', 'Bord', 'Brug'], meaningFa: 'کتاب', meaningEn: 'Book', pronunciation: 'book', pronunciationFa: 'بوک', emoji: '📖' },
    { letter: 'B b', soundFa: 'صدای ب', soundEn: 'Sound /b/', exampleWord: 'Brug', meaningFa: 'پل', meaningEn: 'Bridge', pronunciation: 'brykh', pronunciationFa: 'بِروخ', emoji: '🌉' },
    { letter: 'D d', soundFa: 'صدای د', soundEn: 'Sound /d/', exampleWord: 'Dorp', meaningFa: 'روستا', meaningEn: 'Village', pronunciation: 'dorp', pronunciationFa: 'دُرپ', emoji: '🏡' },
    { letter: 'E e', soundFa: 'صدای اِ', soundEn: 'Sound /e/', exampleWord: 'Eten', meaningFa: 'غذا / خوردن', meaningEn: 'Food / To eat', pronunciation: 'ey-tən', pronunciationFa: 'اِیتِن', emoji: '🍽️' },
    { letter: 'F f', soundFa: 'صدای ف', soundEn: 'Sound /f/', exampleWord: 'Fles', meaningFa: 'بطری', meaningEn: 'Bottle', pronunciation: 'fles', pronunciationFa: 'فلِس', emoji: '🍾' },
    { letter: 'G g', soundFa: 'صدای خ (گلویی)', soundEn: 'Guttural /x/', exampleWord: 'Groen', meaningFa: 'سبز', meaningEn: 'Green', pronunciation: 'khroon', pronunciationFa: 'خرون', emoji: '🟢' },
    { letter: 'H h', soundFa: 'صدای ه', soundEn: 'Sound /h/', exampleWord: 'Hond', foils: ['Huis', 'Hand', 'Hoed'], meaningFa: 'سگ', meaningEn: 'Dog', pronunciation: 'hont', pronunciationFa: 'هونت', emoji: '🐶' },
    { letter: 'H h', soundFa: 'صدای ه', soundEn: 'Sound /h/', exampleWord: 'Hand', meaningFa: 'دست', meaningEn: 'Hand', pronunciation: 'hant', pronunciationFa: 'هانت', emoji: '✋' },
    { letter: 'IJ ij', soundFa: 'صدای اِی', soundEn: 'Diphthong /ɛi/', exampleWord: 'IJsthee', meaningFa: 'چای سرد', meaningEn: 'Iced tea', pronunciation: 'ɛis-tey', pronunciationFa: 'اِیس‌تِی', emoji: '🧋' },
    { letter: 'K k', soundFa: 'صدای ک', soundEn: 'Sound /k/', exampleWord: 'Koffie', foils: ['Kat', 'Kaas', 'Kamer'], meaningFa: 'قهوه', meaningEn: 'Coffee', pronunciation: 'ko-fee', pronunciationFa: 'کُفی', emoji: '☕' },
    { letter: 'K k', soundFa: 'صدای ک', soundEn: 'Sound /k/', exampleWord: 'Kaas', meaningFa: 'پنیر', meaningEn: 'Cheese', pronunciation: 'kaas', pronunciationFa: 'کاس', emoji: '🧀' },
    { letter: 'M m', soundFa: 'صدای م', soundEn: 'Sound /m/', exampleWord: 'Maan', meaningFa: 'ماه', meaningEn: 'Moon', pronunciation: 'maan', pronunciationFa: 'مان', emoji: '🌙' },
    { letter: 'OE oe', soundFa: 'صدای او', soundEn: 'Sound /u/', exampleWord: 'Koek', meaningFa: 'کیک / بیسکویت', meaningEn: 'Cookie / Cake', pronunciation: 'kook', pronunciationFa: 'کوک', emoji: '🍪' },
    { letter: 'W w', soundFa: 'صدای و', soundEn: 'Sound /ʋ/', exampleWord: 'Winkel', meaningFa: 'فروشگاه', meaningEn: 'Shop', pronunciation: 'vin-kəl', pronunciationFa: 'وینکِل', emoji: '🛍️' },
  ],
  de: [
    { letter: 'A a', soundFa: 'صدای آ', soundEn: 'Sound /a/', exampleWord: 'Abend', foils: ['Apfel', 'Auto', 'Arm'], meaningFa: 'عصر / شب', meaningEn: 'Evening', pronunciation: 'aa-bent', pronunciationFa: 'آبِنت', emoji: '🌆' },
    { letter: 'A a', soundFa: 'صدای آو', soundEn: 'Diphthong /aʊ/', exampleWord: 'Auto', meaningFa: 'ماشین', meaningEn: 'Car', pronunciation: 'ow-toh', pronunciationFa: 'آوتو', emoji: '🚗' },
    { letter: 'B b', soundFa: 'صدای ب', soundEn: 'Sound /b/', exampleWord: 'Buch', foils: ['Brot', 'Bett', 'Bahn'], meaningFa: 'کتاب', meaningEn: 'Book', pronunciation: 'bookh', pronunciationFa: 'بوخ', emoji: '📖' },
    { letter: 'B b', soundFa: 'صدای ب', soundEn: 'Sound /b/', exampleWord: 'Bett', meaningFa: 'تختخواب', meaningEn: 'Bed', pronunciation: 'bet', pronunciationFa: 'بِت', emoji: '🛏️' },
    { letter: 'CH ch', soundFa: 'صدای خ', soundEn: 'Sound /x/', exampleWord: 'Dach', meaningFa: 'سقف / بام', meaningEn: 'Roof', pronunciation: 'dakh', pronunciationFa: 'داخ', emoji: '🏠' },
    { letter: 'D d', soundFa: 'صدای د', soundEn: 'Sound /d/', exampleWord: 'Dorf', meaningFa: 'روستا', meaningEn: 'Village', pronunciation: 'dorf', pronunciationFa: 'دُرف', emoji: '🏡' },
    { letter: 'H h', soundFa: 'صدای ه', soundEn: 'Sound /h/', exampleWord: 'Hund', foils: ['Haus', 'Hand', 'Hut'], meaningFa: 'سگ', meaningEn: 'Dog', pronunciation: 'hoont', pronunciationFa: 'هونت', emoji: '🐶' },
    { letter: 'H h', soundFa: 'صدای ه', soundEn: 'Sound /h/', exampleWord: 'Hand', meaningFa: 'دست', meaningEn: 'Hand', pronunciation: 'hant', pronunciationFa: 'هانت', emoji: '✋' },
    { letter: 'K k', soundFa: 'صدای ک', soundEn: 'Sound /k/', exampleWord: 'Kaffee', foils: ['Katze', 'Käse', 'Küche'], meaningFa: 'قهوه', meaningEn: 'Coffee', pronunciation: 'ka-fee', pronunciationFa: 'کافه', emoji: '☕' },
    { letter: 'K k', soundFa: 'صدای ک', soundEn: 'Sound /k/', exampleWord: 'Käse', meaningFa: 'پنیر', meaningEn: 'Cheese', pronunciation: 'kay-zə', pronunciationFa: 'کِزِه', emoji: '🧀' },
    { letter: 'SCH sch', soundFa: 'صدای ش', soundEn: 'Sound /ʃ/', exampleWord: 'Schnee', meaningFa: 'برف', meaningEn: 'Snow', pronunciation: 'shnay', pronunciationFa: 'شنِی', emoji: '❄️' },
    { letter: 'Ü ü', soundFa: 'صدای او با لب جمع', soundEn: 'Rounded /y/', exampleWord: 'Küche', meaningFa: 'آشپزخانه', meaningEn: 'Kitchen', pronunciation: 'ky-çə', pronunciationFa: 'کوشِه', emoji: '🍳' },
    { letter: 'W w', soundFa: 'صدای و (مثل v)', soundEn: 'Sound /v/', exampleWord: 'Winter', meaningFa: 'زمستان', meaningEn: 'Winter', pronunciation: 'vin-ter', pronunciationFa: 'وینتِر', emoji: '❄️' },
    { letter: 'Z z', soundFa: 'صدای تس (ts)', soundEn: 'Sound /ts/', exampleWord: 'Zeit', meaningFa: 'زمان / وقت', meaningEn: 'Time', pronunciation: 'tsait', pronunciationFa: 'تسایت', emoji: '⏰' },
  ],
  fa: [
    { letter: 'آ / ا', soundFa: 'صدای آ بلند', soundEn: 'Long /ɑː/', exampleWord: 'آسمان', meaningFa: 'آسمان', meaningEn: 'Sky', pronunciation: 'aa-se-maan', emoji: '🌤️' },
    { letter: 'آ / ا', soundFa: 'صدای اَ کوتاه', soundEn: 'Short /æ/', exampleWord: 'انار', meaningFa: 'انار', meaningEn: 'Pomegranate', pronunciation: 'a-naar', emoji: '🍎' },
    { letter: 'ب', soundFa: 'صدای ب', soundEn: 'Sound /b/', exampleWord: 'باغ', meaningFa: 'باغ', meaningEn: 'Garden', pronunciation: 'baagh', emoji: '🌳' },
    { letter: 'پ', soundFa: 'صدای پ', soundEn: 'Sound /p/', exampleWord: 'پنجره', meaningFa: 'پنجره', meaningEn: 'Window', pronunciation: 'pan-je-reh', emoji: '🪟' },
    { letter: 'ت', soundFa: 'صدای ت', soundEn: 'Sound /t/', exampleWord: 'تابستان', meaningFa: 'تابستان', meaningEn: 'Summer', pronunciation: 'taa-bes-taan', emoji: '☀️' },
    { letter: 'د', soundFa: 'صدای د', soundEn: 'Sound /d/', exampleWord: 'درخت', meaningFa: 'درخت', meaningEn: 'Tree', pronunciation: 'de-rakht', emoji: '🌲' },
    { letter: 'س', soundFa: 'صدای س', soundEn: 'Sound /s/', exampleWord: 'سیب', meaningFa: 'سیب', meaningEn: 'Apple', pronunciation: 'seeb', emoji: '🍎' },
    { letter: 'م', soundFa: 'صدای م', soundEn: 'Sound /m/', exampleWord: 'ماه', meaningFa: 'ماه', meaningEn: 'Moon', pronunciation: 'maah', emoji: '🌙' },
    { letter: 'ن', soundFa: 'صدای ن', soundEn: 'Sound /n/', exampleWord: 'نور', meaningFa: 'نور', meaningEn: 'Light', pronunciation: 'noor', emoji: '💡' },
  ],
};

export interface A0LetterGroup {
  letter: string;
  soundSummary: string;
  examples: Array<{
    id: string;
    word: string;
    soundGuide: string;
    meaning: string;
    pronunciation: string;
    emoji?: string;
  }>;
}

/**
 * Returns every A0 letter grouped with MULTIPLE interactive example words
 * (covering different sounds of the same letter, e.g. A -> Apple /æ/, Cake /eɪ/, Arm /ɑː/, Ant /æ/).
 */
export function getA0LetterGroups(
  targetLanguage: Language,
  nativeLanguage: Language
): A0LetterGroup[] {
  const baseLang = String(targetLanguage || 'en').split('-')[0].toLowerCase();
  const useFa = String(nativeLanguage || '').startsWith('fa');
  const primary = ALPHABET_BY_LANG[baseLang] || ALPHABET_BY_LANG.en;
  const extras = A0_PHONICS_VARIATIONS[baseLang] || [];

  const byLetter = new Map<string, AlphabetEntry[]>();
  const order: string[] = [];

  for (const item of [...primary, ...extras]) {
    if (!byLetter.has(item.letter)) {
      byLetter.set(item.letter, []);
      order.push(item.letter);
    }
    const list = byLetter.get(item.letter)!;
    if (!list.some((e) => e.exampleWord.toLowerCase() === item.exampleWord.toLowerCase())) {
      list.push(item);
    }
  }

  return order.map((letter, gIdx) => {
    const entries = byLetter.get(letter)!;
    const first = entries[0];
    return {
      letter,
      soundSummary: useFa ? first.soundFa : first.soundEn,
      examples: entries.map((e, eIdx) => ({
        id: `a0_grp_${baseLang}_${gIdx}_${eIdx}`,
        word: e.exampleWord,
        soundGuide: useFa ? e.soundFa : e.soundEn,
        meaning: useFa ? e.meaningFa : e.meaningEn,
        pronunciation: useFa && e.pronunciationFa ? e.pronunciationFa : e.pronunciation,
        emoji: e.emoji,
      })),
    };
  });
}

function toA0Card(
  item: AlphabetEntry,
  id: string,
  targetLanguage: Language,
  nativeLanguage: Language
): LanguageCard {
  const useFa = String(nativeLanguage || '').startsWith('fa');
  return {
    id,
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
    topic: `Alphabet · ${item.letter}`,
    cefrLevel: 'Pre-A1',
    contentType: 'Vocabulary',
    learningMode: 'Translate',
    difficulty: 'easy',
    points: 1,
    fixedOptions: item.foils ? [...item.foils] : undefined,
    grammarPoint: useFa
      ? `تلفظ ساده: «${item.pronunciationFa || item.pronunciation}» — حرف ${item.letter} (${item.soundFa})`
      : `Alphabet & Sound: ${item.letter} (${item.soundEn})`,
  };
}

/**
 * Generates foundational A0 (Pre-A1) Alphabet & Sounds starter cards for a target language
 * (ordered A-Z for Picture Dictionary display).
 */
export function getA0AlphabetCards(
  targetLanguage: Language,
  nativeLanguage: Language,
  limit = 26
): LanguageCard[] {
  const baseLang = String(targetLanguage || 'en').split('-')[0].toLowerCase();
  const entries = ALPHABET_BY_LANG[baseLang] || ALPHABET_BY_LANG.en;
  return entries
    .slice(0, limit)
    .map((item, idx) => toA0Card(item, `a0_alpha_${baseLang}_${idx}`, targetLanguage, nativeLanguage));
}

/**
 * Pedagogical varied-retrieval A0 session picker:
 * - Never repeats "A -> Apple" every session!
 * - Respects seenHistory & recentlyServedIds (unseen / least-recently-seen first)
 * - Deliberately pairs 2 DIFFERENT words/sounds for a focus letter (e.g. A -> Apple /æ/ AND Cake /eɪ/)
 *   spaced apart in the session so one phonics concept is reinforced across varied examples.
 */
export function getVariedA0SessionCards(
  targetLanguage: Language,
  nativeLanguage: Language,
  count: number,
  seenHistory: Record<string, { count: number; lastSeenAt: number }> = {},
  recentlyServedIds: Set<string> = new Set()
): LanguageCard[] {
  const baseLang = String(targetLanguage || 'en').split('-')[0].toLowerCase();
  const primary = (ALPHABET_BY_LANG[baseLang] || ALPHABET_BY_LANG.en).map((item, idx) => ({
    item,
    card: toA0Card(item, `a0_alpha_${baseLang}_${idx}`, targetLanguage, nativeLanguage),
  }));
  const variations = (A0_PHONICS_VARIATIONS[baseLang] || []).map((item, idx) => ({
    item,
    card: toA0Card(item, `a0_var_${baseLang}_${idx}`, targetLanguage, nativeLanguage),
  }));
  const all = [...primary, ...variations];

  // Fisher-Yates shuffle before sorting by freshness so ties are genuinely random
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }

  // Sort: not-recently-served first, then unseen first, then oldest lastSeenAt
  all.sort((a, b) => {
    const aRecent = recentlyServedIds.has(a.card.id) ? 1 : 0;
    const bRecent = recentlyServedIds.has(b.card.id) ? 1 : 0;
    if (aRecent !== bRecent) return aRecent - bRecent;
    const aRec = seenHistory[a.card.id];
    const bRec = seenHistory[b.card.id];
    const aSeen = aRec ? aRec.count : 0;
    const bSeen = bRec ? bRec.count : 0;
    if (aSeen !== bSeen) return aSeen - bSeen;
    return (aRec?.lastSeenAt || 0) - (bRec?.lastSeenAt || 0);
  });

  const picked: LanguageCard[] = [];
  const usedIds = new Set<string>();
  const usedWords = new Set<string>();

  // Step 1: Pick 1 focus letter that has >= 2 distinct words/sounds available (varied phonics reinforcement!)
  if (count >= 3) {
    const byLetter = new Map<string, typeof all>();
    for (const entry of all) {
      const list = byLetter.get(entry.item.letter) || [];
      list.push(entry);
      byLetter.set(entry.item.letter, list);
    }
    const multiLetters = Array.from(byLetter.values()).filter((list) => list.length >= 2);
    if (multiLetters.length > 0) {
      // Pick the freshest multi-word letter group (already sorted by freshness)
      const focusGroup = multiLetters[0];
      for (const entry of focusGroup.slice(0, 2)) {
        const wKey = entry.card.targetText.toLowerCase();
        if (!usedIds.has(entry.card.id) && !usedWords.has(wKey)) {
          picked.push(entry.card);
          usedIds.add(entry.card.id);
          usedWords.add(wKey);
        }
      }
    }
  }

  // Step 2: Fill remaining slots with fresh unseen/least-seen letters (different words)
  for (const entry of all) {
    if (picked.length >= count) break;
    const wKey = entry.card.targetText.toLowerCase();
    if (usedIds.has(entry.card.id) || usedWords.has(wKey)) continue;
    picked.push(entry.card);
    usedIds.add(entry.card.id);
    usedWords.add(wKey);
  }

  // Interleave so the 2 words of the focus letter are spaced apart (e.g. slot 0 and slot 2/3, not back-to-back!)
  if (picked.length >= 3) {
    const second = picked.splice(1, 1)[0];
    const insertAt = Math.min(picked.length, Math.max(2, Math.floor(picked.length * 0.7)));
    picked.splice(insertAt, 0, second);
  }

  return picked;
}
