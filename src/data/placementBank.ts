import { CEFRLevel } from '../../types';

export type DiagnosticSkill = 'grammar' | 'vocab' | 'reading' | 'listening';

export interface DiagnosticPlacementItem {
  id: string;
  lang: 'en' | 'nl' | 'de' | 'fr' | 'es';
  level: CEFRLevel; // 'Pre-A1' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1'
  skill: DiagnosticSkill;
  /** Optional short passage (for reading comprehension) */
  passage?: string;
  /** Main question prompt (in target language for grammar/vocab/reading, or spoken text for listening) */
  prompt: string;
  /** Spoken audio script for listening items (defaults to prompt if omitted) */
  audioText?: string;
  /** 4 carefully crafted, plausible options from the SAME domain (no keyword giveaways!) */
  options: [string, string, string, string];
  /** Index 0..3 of the single unambiguous correct answer */
  correctIndex: number;
  /** Brief, helpful explanation shown after answering */
  explainFa: string;
  explainEn: string;
}

export const DIAGNOSTIC_PLACEMENT_BANK: DiagnosticPlacementItem[] = [
  // =========================================================================
  // ENGLISH (en) — 30 Cambridge / CEFR-calibrated diagnostic items (5 per band)
  // =========================================================================

  // --- Pre-A1 (A0) ---
  {
    id: 'en_a0_1', lang: 'en', level: 'Pre-A1', skill: 'vocab',
    prompt: 'Which word means a drink?',
    options: ['water', 'chair', 'shoe', 'window'],
    correctIndex: 0,
    explainFa: '«water» به معنی آب (نوشیدنی) است.',
    explainEn: '"Water" is a drink.',
  },
  {
    id: 'en_a0_2', lang: 'en', level: 'Pre-A1', skill: 'grammar',
    prompt: 'Hello! My name _____ Ali.',
    options: ['is', 'are', 'am', 'be'],
    correctIndex: 0,
    explainFa: 'برای «My name» (سوم شخص مفرد) از فعل «is» استفاده می‌شود.',
    explainEn: 'Use "is" with singular third-person "My name".',
  },
  {
    id: 'en_a0_3', lang: 'en', level: 'Pre-A1', skill: 'vocab',
    prompt: 'What comes after Tuesday?',
    options: ['Wednesday', 'Monday', 'Sunday', 'Friday'],
    correctIndex: 0,
    explainFa: 'بعد از سه‌شنبه (Tuesday)، چهارشنبه (Wednesday) می‌آید.',
    explainEn: 'Wednesday comes right after Tuesday.',
  },
  {
    id: 'en_a0_4', lang: 'en', level: 'Pre-A1', skill: 'listening',
    audioText: 'Good morning! How are you today?',
    prompt: 'What did the speaker say?',
    options: ['A morning greeting', 'A goodbye at night', 'Asking for the time', 'Ordering coffee'],
    correctIndex: 0,
    explainFa: 'گوینده گفت «Good morning! How are you today?» (سلام و احوال‌پرسی صبحگاهی).',
    explainEn: 'The speaker said "Good morning! How are you today?"',
  },
  {
    id: 'en_a0_5', lang: 'en', level: 'Pre-A1', skill: 'reading',
    passage: 'I have two cats and one dog.',
    prompt: 'How many pets does the speaker have in total?',
    options: ['Three', 'Two', 'One', 'Four'],
    correctIndex: 0,
    explainFa: 'دو گربه و یک سگ در مجموع می‌شود سه حیوان خانگی (Three).',
    explainEn: 'Two cats + one dog = three pets in total.',
  },

  // --- A1 ---
  {
    id: 'en_a1_1', lang: 'en', level: 'A1', skill: 'grammar',
    prompt: 'She _____ to work by bus every morning.',
    options: ['goes', 'go', 'going', 'is go'],
    correctIndex: 0,
    explainFa: 'در حال ساده برای She/He/It فعل s/es می‌گیرد: goes.',
    explainEn: 'Present simple third-person singular takes -es: "She goes".',
  },
  {
    id: 'en_a1_2', lang: 'en', level: 'A1', skill: 'vocab',
    prompt: 'I am very _____. Could I have a glass of water?',
    options: ['thirsty', 'hungry', 'sleepy', 'angry'],
    correctIndex: 0,
    explainFa: '«thirsty» یعنی تشنه؛ بقیه گزینه‌ها گرسنه، خواب‌آلود و عصبانی هستند.',
    explainEn: '"Thirsty" means needing something to drink.',
  },
  {
    id: 'en_a1_3', lang: 'en', level: 'A1', skill: 'grammar',
    prompt: '_____ there any apples in the kitchen?',
    options: ['Are', 'Is', 'Do', 'Have'],
    correctIndex: 0,
    explainFa: 'چون «apples» جمع است، از «Are there» استفاده می‌کنیم.',
    explainEn: 'Use "Are there" with plural nouns like "apples".',
  },
  {
    id: 'en_a1_4', lang: 'en', level: 'A1', skill: 'reading',
    passage: 'Sara works at a bakery from Monday to Saturday. On Sundays she stays home and reads.',
    prompt: 'When does Sara NOT work?',
    options: ['On Sundays', 'On Mondays', 'On Saturdays', 'Every afternoon'],
    correctIndex: 0,
    explainFa: 'سارا دوشنبه تا شنبه کار می‌کند و یکشنبه‌ها (Sundays) در خانه می‌ماند.',
    explainEn: 'She works Monday to Saturday, so she is off on Sundays.',
  },
  {
    id: 'en_a1_5', lang: 'en', level: 'A1', skill: 'listening',
    audioText: 'Excuse me, the museum opens at nine and closes at five.',
    prompt: 'What time does the museum close?',
    options: ['At 5:00', 'At 9:00', 'At 4:00', 'At 7:00'],
    correctIndex: 0,
    explainFa: 'موزه ساعت ۹ باز می‌شود و ساعت ۵ (five) بسته می‌شود.',
    explainEn: 'The museum opens at 9 and closes at 5.',
  },

  // --- A2 ---
  {
    id: 'en_a2_1', lang: 'en', level: 'A2', skill: 'grammar',
    prompt: 'I have lived in this apartment _____ 2020.',
    options: ['since', 'for', 'from', 'during'],
    correctIndex: 0,
    explainFa: 'برای نقطهٔ شروع زمان (مثل سال 2020) در حال کامل از «since» استفاده می‌شود، نه «for».',
    explainEn: 'Use "since" with a starting point in time (2020), and "for" with a duration.',
  },
  {
    id: 'en_a2_2', lang: 'en', level: 'A2', skill: 'vocab',
    prompt: 'Could you _____ me your umbrella? I forgot mine at home.',
    options: ['lend', 'borrow', 'rent', 'spend'],
    correctIndex: 0,
    explainFa: '«lend» یعنی قرض دادن به کسی؛ «borrow» یعنی قرض گرفتن از کسی.',
    explainEn: 'You "lend" something to someone; you "borrow" something from someone.',
  },
  {
    id: 'en_a2_3', lang: 'en', level: 'A2', skill: 'grammar',
    prompt: 'This suitcase is much _____ than the blue one.',
    options: ['heavier', 'more heavy', 'heaviest', 'heavy'],
    correctIndex: 0,
    explainFa: 'صفت تفضیلی «heavy» به شکل «heavier» ساخته می‌شود (نه more heavy).',
    explainEn: 'Two-syllable adjectives ending in -y form the comparative with -ier: "heavier".',
  },
  {
    id: 'en_a2_4', lang: 'en', level: 'A2', skill: 'reading',
    passage: 'The ticket costs €12 online, or €15 if you buy it at the station. Children under 10 travel free.',
    prompt: 'How can an adult pay less for a ticket?',
    options: ['By buying it online', 'By buying it at the station', 'By travelling on weekends', 'Adults always pay €15'],
    correctIndex: 0,
    explainFa: 'خرید آنلاین ۱۲ یورو و خرید در ایستگاه ۱۵ یورو است؛ پس آنلاین ارزان‌تر است.',
    explainEn: 'Online tickets are €12 versus €15 at the station.',
  },
  {
    id: 'en_a2_5', lang: 'en', level: 'A2', skill: 'listening',
    audioText: 'We wanted to go to the beach yesterday, but it rained all afternoon, so we watched a movie instead.',
    prompt: 'What did they actually do yesterday afternoon?',
    options: ['They watched a movie', 'They went to the beach', 'They went shopping', 'They stayed in the rain'],
    correctIndex: 0,
    explainFa: 'به‌خاطر باران به ساحل نرفتند و به‌جایش فیلم دیدند (watched a movie).',
    explainEn: 'Because it rained, they watched a movie instead of going to the beach.',
  },

  // --- B1 ---
  {
    id: 'en_b1_1', lang: 'en', level: 'B1', skill: 'grammar',
    prompt: 'If I _____ enough time tomorrow, I will stop by your office.',
    options: ['have', 'will have', 'would have', 'had'],
    correctIndex: 0,
    explainFa: 'در شرطی نوع اول، بعد از «If» از حال ساده (have) استفاده می‌کنیم، نه «will have».',
    explainEn: 'First conditional uses present simple in the if-clause: "If I have...".',
  },
  {
    id: 'en_b1_2', lang: 'en', level: 'B1', skill: 'vocab',
    prompt: 'Our flight was _____ by two hours because of heavy fog.',
    options: ['delayed', 'cancelled', 'missed', 'expired'],
    correctIndex: 0,
    explainFa: '«delayed by two hours» یعنی با دو ساعت تأخیر انجام شد (لغو نشد).',
    explainEn: '"Delayed by two hours" means postponed, whereas "cancelled" means not running at all.',
  },
  {
    id: 'en_b1_3', lang: 'en', level: 'B1', skill: 'grammar',
    prompt: 'She apologised _____ being late to the meeting.',
    options: ['for', 'about', 'to', 'of'],
    correctIndex: 0,
    explainFa: 'حرف اضافهٔ صحیح بعد از «apologise» برای ذکر دلیل، «for» است: apologise for doing sth.',
    explainEn: 'The fixed preposition is "apologise for + -ing".',
  },
  {
    id: 'en_b1_4', lang: 'en', level: 'B1', skill: 'reading',
    passage: 'The train to Utrecht normally leaves from Platform 4, but today due to track repairs it will depart 15 minutes later from Platform 9.',
    prompt: 'What has changed about the train today?',
    options: [
      'Both the departure time and the platform',
      'Only the platform number',
      'The train has been cancelled',
      'It departs 15 minutes earlier than usual',
    ],
    correctIndex: 0,
    explainFa: 'هم سکو از ۴ به ۹ تغییر کرده و هم ۱۵ دقیقه دیرتر حرکت می‌کند.',
    explainEn: 'Both the time (15 minutes later) and the platform (4 → 9) changed.',
  },
  {
    id: 'en_b1_5', lang: 'en', level: 'B1', skill: 'listening',
    audioText: 'I used to drink four cups of coffee a day, but since last month I have cut down to just one in the morning.',
    prompt: 'How much coffee does the speaker drink now?',
    options: ['One cup a day', 'Four cups a day', 'No coffee at all', 'Two cups in the afternoon'],
    correctIndex: 0,
    explainFa: 'قبلاً ۴ فنجان می‌خورد اما از ماه پیش به روزی ۱ فنجان (just one) کاهش داده است.',
    explainEn: 'They cut down from four cups to just one cup in the morning.',
  },

  // --- B2 ---
  {
    id: 'en_b2_1', lang: 'en', level: 'B2', skill: 'grammar',
    prompt: 'By the time we reached the theatre, the play _____.',
    options: ['had already started', 'has already started', 'already starts', 'would already start'],
    correctIndex: 0,
    explainFa: 'برای کاری که پیش از یک نقطه در گذشته تمام شده، از گذشتهٔ کامل (Past Perfect: had already started) استفاده می‌شود.',
    explainEn: 'Use Past Perfect ("had already started") for an action completed before another past event.',
  },
  {
    id: 'en_b2_2', lang: 'en', level: 'B2', skill: 'vocab',
    prompt: 'She made such a _____ argument that even the skeptics changed their minds.',
    options: ['persuasive', 'persistent', 'permissive', 'passive'],
    correctIndex: 0,
    explainFa: '«persuasive» یعنی قانع‌کننده و متقاعدکننده؛ «persistent» یعنی پیگیر و سمج.',
    explainEn: '"Persuasive" means convincing enough to change people’s minds.',
  },
  {
    id: 'en_b2_3', lang: 'en', level: 'B2', skill: 'grammar',
    prompt: 'I would rather you _____ anyone about the offer until it is official.',
    options: ["didn't tell", "don't tell", "won't tell", 'not telling'],
    correctIndex: 0,
    explainFa: 'وقتی فاعل بعد از «would rather» تغییر می‌کند (I ... you)، از گذشتهٔ ساده برای زمان حال/آینده استفاده می‌شود: didn’t tell.',
    explainEn: '"Would rather + different subject" takes the past simple ("didn’t tell") for present/future preference.',
  },
  {
    id: 'en_b2_4', lang: 'en', level: 'B2', skill: 'reading',
    passage: 'Although remote work cut commuting time significantly, several managers noticed that informal mentoring among junior staff declined unless teams scheduled deliberate check-ins.',
    prompt: 'What does the passage suggest about remote work?',
    options: [
      'It saved commuting time but required intentional effort to keep mentoring active',
      'It completely eliminated the need for junior staff',
      'Managers opposed it because commuting times increased',
      'Informal mentoring improved automatically without check-ins',
    ],
    correctIndex: 0,
    explainFa: 'دورکاری زمان رفت‌وآمد را کم کرد اما برای حفظ راهنمایی نیروهای تازه‌کار نیاز به جلسات برنامه‌ریزی‌شده داشت.',
    explainEn: 'Commuting dropped, but mentoring declined unless teams scheduled intentional check-ins.',
  },
  {
    id: 'en_b2_5', lang: 'en', level: 'B2', skill: 'listening',
    audioText: 'We were supposed to launch on Friday, yet the security audit uncovered a minor flaw, so we pushed the release back to Tuesday.',
    prompt: 'Why was the launch moved to Tuesday?',
    options: [
      'A security check found a small issue',
      'The marketing team was not ready',
      'Friday was a public holiday',
      'The product was cancelled permanently',
    ],
    correctIndex: 0,
    explainFa: 'در بررسی امنیتی (security audit) یک ایراد کوچک پیدا شد و انتشار به سه‌شنبه موکول شد.',
    explainEn: 'The security audit uncovered a minor flaw, pushing the release to Tuesday.',
  },

  // --- C1 ---
  {
    id: 'en_c1_1', lang: 'en', level: 'C1', skill: 'grammar',
    prompt: 'Seldom _____ such a thorough analysis of municipal housing policy.',
    options: ['have I read', 'I have read', 'did I readed', 'I had read'],
    correctIndex: 0,
    explainFa: 'بعد از قیدهای منفی/محدودکننده در ابتدای جمله (مثل Seldom, Rarely, Never)، جمله وارونه (Inversion) می‌شود: have I read.',
    explainEn: 'Negative adverbials at the start of a sentence trigger subject–auxiliary inversion: "Seldom have I read...".',
  },
  {
    id: 'en_c1_2', lang: 'en', level: 'C1', skill: 'vocab',
    prompt: 'The committee’s initial hypothesis was later _____ by three independent studies.',
    options: ['corroborated', 'collaborated', 'commemorated', 'congregated'],
    correctIndex: 0,
    explainFa: '«corroborate» یعنی با شواهد مستقل تأیید کردن؛ «collaborate» یعنی همکاری کردن.',
    explainEn: '"Corroborated" means confirmed or supported by independent evidence.',
  },
  {
    id: 'en_c1_3', lang: 'en', level: 'C1', skill: 'grammar',
    prompt: '_____ for her quick intervention, the negotiations would have collapsed.',
    options: ['Had it not been', 'If it was not', 'Were it not to be', 'Has it not been'],
    correctIndex: 0,
    explainFa: 'ساختار شرطی وارونهٔ نوع سوم: «Had it not been for...» معادل «If it had not been for...».',
    explainEn: 'Inverted third conditional: "Had it not been for..." (= If it had not been for...).',
  },
  {
    id: 'en_c1_4', lang: 'en', level: 'C1', skill: 'reading',
    passage: 'While deferring infrastructure upgrades yields immediate budget relief, fiscal watchdogs caution that compounding repair costs will ultimately dwarf today’s savings.',
    prompt: 'What is the watchdogs’ core warning?',
    options: [
      'Short-term budget cuts will lead to far larger long-term expenses',
      'Infrastructure upgrades are unnecessary if budgets are balanced',
      'Immediate savings will permanently offset future repairs',
      'Repair costs have already decreased this fiscal year',
    ],
    correctIndex: 0,
    explainFa: 'هشدار اصلی این است که صرفه‌جویی کوتاه‌مدت باعث هزینه‌های بسیار بزرگ‌تر در بلندمدت خواهد شد.',
    explainEn: 'Delaying upgrades saves money briefly, but compounding repair costs will far exceed those savings.',
  },
  {
    id: 'en_c1_5', lang: 'en', level: 'C1', skill: 'listening',
    audioText: 'Far from resolving the dispute, the revised contract introduced ambiguous clauses that left both parties worse off than before.',
    prompt: 'What was the effect of the revised contract?',
    options: [
      'It made the situation more confusing for both sides',
      'It settled the dispute to everyone’s satisfaction',
      'It favoured only one side with crystal-clear terms',
      'It was rejected before anyone read it',
    ],
    correctIndex: 0,
    explainFa: '«Far from resolving...» یعنی نه‌تنها مشکل را حل نکرد، بلکه بندهای مبهمی اضافه کرد که وضع هر دو طرف را بدتر کرد.',
    explainEn: '"Far from resolving" means it did the opposite—adding ambiguity and making both sides worse off.',
  },

  // =========================================================================
  // DUTCH (nl) — 18 CEFR-calibrated diagnostic items (3 per band)
  // =========================================================================
  {
    id: 'nl_a0_1', lang: 'nl', level: 'Pre-A1', skill: 'vocab',
    prompt: 'Welk woord is een drankje?',
    options: ['water', 'tafel', 'schoen', 'deur'],
    correctIndex: 0,
    explainFa: '«water» به معنی آب است.',
    explainEn: '"Water" is a drink.',
  },
  {
    id: 'nl_a0_2', lang: 'nl', level: 'Pre-A1', skill: 'grammar',
    prompt: 'Hallo! Ik _____ Sara.',
    options: ['ben', 'is', 'zijn', 'bent'],
    correctIndex: 0,
    explainFa: 'با ضمیر «Ik» فعل بودن به صورت «ben» صرف می‌شود.',
    explainEn: 'With "Ik", the verb "zijn" conjugates as "ben".',
  },
  {
    id: 'nl_a0_3', lang: 'nl', level: 'Pre-A1', skill: 'listening',
    audioText: 'Goedemorgen! Hoe gaat het met jou?',
    prompt: 'Wat zegt de spreker?',
    options: ['Een groet in de ochtend', 'Tot ziens in de avond', 'De prijs vragen', 'De weg vragen'],
    correctIndex: 0,
    explainFa: '«Goedemorgen! Hoe gaat het?» یعنی صبح بخیر، حالت چطوره؟',
    explainEn: 'It is a morning greeting.',
  },
  {
    id: 'nl_a1_1', lang: 'nl', level: 'A1', skill: 'grammar',
    prompt: 'Welk lidwoord hoort bij «huis»?',
    options: ['het huis', 'de huis', 'een huizen', 'die huis'],
    correctIndex: 0,
    explainFa: '«huis» اسم خنثی است و با حرف تعریف «het» می‌آید.',
    explainEn: '"Huis" is a neuter noun: "het huis".',
  },
  {
    id: 'nl_a1_2', lang: 'nl', level: 'A1', skill: 'grammar',
    prompt: 'Morgen _____ ik met de trein naar Amsterdam.',
    options: ['ga', 'gaan', 'gaat', 'gingen'],
    correctIndex: 0,
    explainFa: 'در هلندی وقتی قید زمان (Morgen) اول جمله می‌آید، فعل در جایگاه دوم (V2) می‌آید و برای ik می‌شود «ga».',
    explainEn: 'V2 word order with "ik": "Morgen ga ik...".',
  },
  {
    id: 'nl_a1_3', lang: 'nl', level: 'A1', skill: 'vocab',
    prompt: 'Ik heb grote _____. Mag ik een glas water?',
    options: ['dorst', 'honger', 'slaap', 'haast'],
    correctIndex: 0,
    explainFa: '«dorst» یعنی تشنگی (در برابر honger = گرسنگی).',
    explainEn: '"Dorst" means thirst.',
  },
  {
    id: 'nl_a2_1', lang: 'nl', level: 'A2', skill: 'grammar',
    prompt: 'Ik blijf thuis, omdat ik ziek _____.',
    options: ['ben', 'ben ik', 'ik ben', 'was ik'],
    correctIndex: 0,
    explainFa: 'بعد از «omdat» (جمله پیرو)، فعل به آخر جمله می‌رود: omdat ik ziek ben.',
    explainEn: 'Subordinate clauses with "omdat" send the finite verb to the end.',
  },
  {
    id: 'nl_a2_2', lang: 'nl', level: 'A2', skill: 'grammar',
    prompt: 'Gisteren _____ wij een leuke film gezien.',
    options: ['hebben', 'zijn', 'waren', 'hadden'],
    correctIndex: 0,
    explainFa: 'فعل «zien» در ماضی نقلی (Perfectum) با «hebben» ساخته می‌شود: wij hebben gezien.',
    explainEn: '"Zien" takes "hebben" in the present perfect.',
  },
  {
    id: 'nl_a2_3', lang: 'nl', level: 'A2', skill: 'reading',
    passage: 'De winkel is open van dinsdag tot en met zaterdag. Op zondag en maandag zijn wij gesloten.',
    prompt: 'Wanneer kun je boodschappen doen in deze winkel?',
    options: ['Op woensdag', 'Op maandag', 'Op zondag', 'Alleen in het weekend'],
    correctIndex: 0,
    explainFa: 'فروشگاه سه‌شنبه تا شنبه باز است، پس چهارشنبه (woensdag) باز است.',
    explainEn: 'Open Tuesday through Saturday, so Wednesday is open.',
  },
  {
    id: 'nl_b1_1', lang: 'nl', level: 'B1', skill: 'grammar',
    prompt: 'Ik denk _____ dat we eerder moeten vertrekken.',
    options: ['erover', 'daarvan', 'eraan', 'hiermee'],
    correctIndex: 2,
    explainFa: 'فعل «denken aan» با ضمیر قیدی «eraan» می‌آید: ik denk eraan.',
    explainEn: '"Denken aan" combines with "er" into "eraan".',
  },
  {
    id: 'nl_b1_2', lang: 'nl', level: 'B1', skill: 'vocab',
    prompt: 'De trein heeft twintig minuten _____ door een storing.',
    options: ['vertraging', 'korting', 'vergadering', 'verzekering'],
    correctIndex: 0,
    explainFa: '«vertraging» به معنی تأخیر است.',
    explainEn: '"Vertraging" means delay.',
  },
  {
    id: 'nl_b1_3', lang: 'nl', level: 'B1', skill: 'listening',
    audioText: 'Hoewel het hard regende, zijn we toch op de fiets naar het station gegaan.',
    prompt: 'Hoe zijn ze naar het station gegaan?',
    options: ['Met de fiets', 'Met de bus', 'Met de auto', 'Ze zijn thuisgebleven'],
    correctIndex: 0,
    explainFa: 'با وجود باران شدید، باز هم با دوچرخه (op de fiets) به ایستگاه رفتند.',
    explainEn: 'Despite the rain, they still went by bicycle.',
  },
  {
    id: 'nl_b2_1', lang: 'nl', level: 'B2', skill: 'grammar',
    prompt: '_____ de hoge kosten besloot de gemeente het project door te zetten.',
    options: ['Ondanks', 'Hoewel', 'Omdat', 'Terwijl'],
    correctIndex: 0,
    explainFa: 'قبل از گروه اسمی («de hoge kosten») از حرف اضافه «Ondanks» استفاده می‌شود، نه حرف ربط «Hoewel».',
    explainEn: '"Ondanks" precedes a noun phrase; "hoewel" introduces a clause.',
  },
  {
    id: 'nl_b2_2', lang: 'nl', level: 'B2', skill: 'vocab',
    prompt: 'Haar voorstel was zo _____ dat de hele raad instemde.',
    options: ['overtuigend', 'overbodig', 'onzeker', 'oppervlakkig'],
    correctIndex: 0,
    explainFa: '«overtuigend» یعنی قانع‌کننده.',
    explainEn: '"Overtuigend" means convincing/persuasive.',
  },
  {
    id: 'nl_b2_3', lang: 'nl', level: 'B2', skill: 'reading',
    passage: 'Hoewel thuiswerken veel reistijd bespaart, blijkt uit onderzoek dat nieuwe medewerkers minder snel informeel begeleid worden zonder vaste overlegmomenten.',
    prompt: 'Wat is de kern van dit onderzoek?',
    options: [
      'Thuiswerken bespaart reistijd maar vraagt bewuste begeleiding voor nieuwkomers',
      'Nieuwe medewerkers hoeven niet meer te overleggen',
      'De reistijd is toegenomen door thuiswerken',
      'Thuiswerken wordt volledig afgeschaft',
    ],
    correctIndex: 0,
    explainFa: 'دورکاری در زمان سفر صرفه‌جویی می‌کند اما برای راهنمایی نیروهای جدید نیاز به جلسات منظم دارد.',
    explainEn: 'Remote work saves commute time but requires intentional check-ins for mentoring.',
  },
  {
    id: 'nl_c1_1', lang: 'nl', level: 'C1', skill: 'grammar',
    prompt: 'Pas toen het rapport openbaar werd, _____ de omvang van het tekort duidelijk.',
    options: ['werd', 'was geworden', 'wordt', 'zou worden'],
    correctIndex: 0,
    explainFa: 'جملهٔ پایه بعد از قید زمان گذشته در جایگاه دوم با «werd» (ماضی ساده) می‌آید.',
    explainEn: 'Past simple passive/copula inversion: "Pas toen..., werd...".',
  },
  {
    id: 'nl_c1_2', lang: 'nl', level: 'C1', skill: 'vocab',
    prompt: 'De conclusies van de commissie werden door onafhankelijke onderzoekers _____.',
    options: ['onderschreven', 'ondermijnd', 'overgeslagen', 'opgeschort'],
    correctIndex: 0,
    explainFa: '«onderschrijven» در سطح C1 به معنی تأیید و پشتیبانی علمی از یک نتیجه‌گیری است.',
    explainEn: '"Onderschrijven" means to endorse/corroborate findings.',
  },
  {
    id: 'nl_c1_3', lang: 'nl', level: 'C1', skill: 'reading',
    passage: 'Wie onderhoud uitstelt om op korte termijn te bezuinigen, ziet de rekening op langere termijn doorgaans fors oplopen.',
    prompt: 'Welke waarschuwing geeft deze zin?',
    options: [
      'Kortetermijnbezuinigingen op onderhoud leiden later tot hogere kosten',
      'Uitstel van onderhoud verlaagt de kosten blijvend',
      'Onderhoud is alleen op korte termijn duur',
      'De rekening wordt automatisch kwijtgescholden',
    ],
    correctIndex: 0,
    explainFa: 'عقب انداختن تعمیرات برای صرفه‌جویی کوتاه‌مدت، در بلندمدت هزینه‌ها را به‌شدت بالا می‌برد.',
    explainEn: 'Deferring maintenance for short-term savings drives up long-term costs.',
  },

  // =========================================================================
  // GERMAN (de) — 12 CEFR-calibrated diagnostic items (2 per band)
  // =========================================================================
  {
    id: 'de_a0_1', lang: 'de', level: 'Pre-A1', skill: 'grammar',
    prompt: 'Hallo! Ich _____ Mina.',
    options: ['bin', 'ist', 'bist', 'sind'],
    correctIndex: 0,
    explainFa: 'صرف فعل sein برای ich می‌شود «bin».',
    explainEn: '"Ich bin" is the first-person singular of "sein".',
  },
  {
    id: 'de_a0_2', lang: 'de', level: 'Pre-A1', skill: 'vocab',
    prompt: 'Welches Wort ist ein Getränk?',
    options: ['Wasser', 'Stuhl', 'Fenster', 'Schuh'],
    correctIndex: 0,
    explainFa: '«Wasser» به معنی آب (نوشیدنی) است.',
    explainEn: '"Wasser" means water.',
  },
  {
    id: 'de_a1_1', lang: 'de', level: 'A1', skill: 'grammar',
    prompt: 'Ich kaufe _____ Apfel.',
    options: ['einen', 'ein', 'eine', 'einem'],
    correctIndex: 0,
    explainFa: '«der Apfel» مذکر است و در حالت مفعولی (Akkusativ) می‌شود «einen Apfel».',
    explainEn: 'Masculine accusative indefinite article is "einen".',
  },
  {
    id: 'de_a1_2', lang: 'de', level: 'A1', skill: 'vocab',
    prompt: 'Ich habe großen _____. Kann ich ein Glas Wasser haben?',
    options: ['Durst', 'Hunger', 'Schlaf', 'Stress'],
    correctIndex: 0,
    explainFa: '«Durst» یعنی تشنگی.',
    explainEn: '"Durst" means thirst.',
  },
  {
    id: 'de_a2_1', lang: 'de', level: 'A2', skill: 'grammar',
    prompt: 'Ich bleibe zu Hause, weil ich krank _____.',
    options: ['bin', 'bin ich', 'ich bin', 'war ich'],
    correctIndex: 0,
    explainFa: 'بعد از «weil» فعل صرف‌شده به آخر جمله می‌رود.',
    explainEn: '"Weil" sends the conjugated verb to the end of the clause.',
  },
  {
    id: 'de_a2_2', lang: 'de', level: 'A2', skill: 'grammar',
    prompt: 'Gestern _____ wir nach Berlin gefahren.',
    options: ['sind', 'haben', 'waren', 'hatten'],
    correctIndex: 0,
    explainFa: 'فعل حرکتی «fahren» در Perfekt با «sein» ساخته می‌شود: wir sind gefahren.',
    explainEn: 'Verbs of motion like "fahren" form the Perfekt with "sein".',
  },
  {
    id: 'de_b1_1', lang: 'de', level: 'B1', skill: 'grammar',
    prompt: 'Wenn ich mehr Zeit _____, würde ich öfter reisen.',
    options: ['hätte', 'habe', 'hatte', 'werde haben'],
    correctIndex: 0,
    explainFa: 'در جملهٔ شرطی غیرواقعی (Konjunktiv II) از «hätte» استفاده می‌شود.',
    explainEn: 'Konjunktiv II of "haben" is "hätte".',
  },
  {
    id: 'de_b1_2', lang: 'de', level: 'B1', skill: 'vocab',
    prompt: 'Der Zug hat wegen einer Störung zwanzig Minuten _____.',
    options: ['Verspätung', 'Ermäßigung', 'Besprechung', 'Verpackung'],
    correctIndex: 0,
    explainFa: '«Verspätung» به معنی تأخیر است.',
    explainEn: '"Verspätung" means delay.',
  },
  {
    id: 'de_b2_1', lang: 'de', level: 'B2', skill: 'grammar',
    prompt: '_____ des schlechten Wetters fand das Konzert im Freien statt.',
    options: ['Trotz', 'Obwohl', 'Weil', 'Während'],
    correctIndex: 0,
    explainFa: '«Trotz» حرف اضافه با حالت Genitiv است (Trotz des schlechten Wetters).',
    explainEn: '"Trotz" takes the genitive case before a noun phrase.',
  },
  {
    id: 'de_b2_2', lang: 'de', level: 'B2', skill: 'vocab',
    prompt: 'Ihr Argument war so _____, dass alle zustimmten.',
    options: ['überzeugend', 'überflüssig', 'oberflächlich', 'unverbindlich'],
    correctIndex: 0,
    explainFa: '«überzeugend» یعنی متقاعدکننده و قانع‌کننده.',
    explainEn: '"Überzeugend" means convincing.',
  },
  {
    id: 'de_c1_1', lang: 'de', level: 'C1', skill: 'grammar',
    prompt: 'Kaum _____ wir den Bahnhof verlassen, begann es in Strömen zu regnen.',
    options: ['hatten', 'haben', 'waren', 'hätten'],
    correctIndex: 0,
    explainFa: 'در ساختار «Kaum hatten wir..., begann...» از Plusquamperfekt با وارونگی استفاده می‌شود.',
    explainEn: '"Kaum + Plusquamperfekt (hatten)" expresses "scarcely had we...".',
  },
  {
    id: 'de_c1_2', lang: 'de', level: 'C1', skill: 'vocab',
    prompt: 'Die Ergebnisse der Studie wurden durch unabhängige Daten _____.',
    options: ['untermauert', 'untergraben', 'aufgeschoben', 'umgangen'],
    correctIndex: 0,
    explainFa: '«untermauern» یعنی با شواهد و داده‌های مستقل پشتوانه و تأیید کردن.',
    explainEn: '"Untermauern" means to substantiate/corroborate with evidence.',
  },
];

export function getDiagnosticItemsForLang(lang: string): DiagnosticPlacementItem[] {
  const base = String(lang || 'en').split('-')[0].toLowerCase();
  return DIAGNOSTIC_PLACEMENT_BANK.filter((item) => item.lang === base);
}
