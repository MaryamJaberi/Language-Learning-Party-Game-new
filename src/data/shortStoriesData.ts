export type StoryLang = 'en' | 'fa' | 'nl' | 'de';
export type StoryLevel = 'A0' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export interface StorySentence {
  en: string;
  fa: string;
  nl: string;
  de: string;
}

export interface StoryKeyWord {
  id: string;
  en: string;
  fa: string;
  nl: string;
  de: string;
}

export interface StoryQuestion {
  prompt: Record<StoryLang, string>;
  options: Array<Record<StoryLang, string>>;
  correctIndex: number;
}

export interface ShortStory {
  id: string;
  level: StoryLevel;
  emoji: string;
  readMinutes: number;
  topic: { fa: string; en: string };
  title: Record<StoryLang, string>;
  sentences: StorySentence[];
  keyWords: StoryKeyWord[];
  question: StoryQuestion;
}

export const SHORT_STORIES: ShortStory[] = [
  // ======================== A0 ========================
  {
    id: 'story_a0_morning',
    level: 'A0',
    emoji: '🌅',
    readMinutes: 1,
    topic: { fa: 'صبح روزمره', en: 'Morning Routine' },
    title: {
      en: "Sara's Morning",
      fa: 'صبحِ سارا',
      nl: 'De ochtend van Sara',
      de: 'Saras Morgen',
    },
    sentences: [
      {
        en: 'Good morning! The sun is up.',
        fa: 'صبح بخیر! خورشید بالا آمده است.',
        nl: 'Goedemorgen! De zon is op.',
        de: 'Guten Morgen! Die Sonne ist auf.',
      },
      {
        en: 'Sara drinks hot tea.',
        fa: 'سارا چای داغ می‌نوشد.',
        nl: 'Sara drinkt warme thee.',
        de: 'Sara trinkt heißen Tee.',
      },
      {
        en: 'She eats bread and a red apple.',
        fa: 'او نان و یک سیب قرمز می‌خورد.',
        nl: 'Zij eet brood en een rode appel.',
        de: 'Sie isst Brot und einen roten Apfel.',
      },
      {
        en: 'She opens her book.',
        fa: 'او کتابش را باز می‌کند.',
        nl: 'Zij opent haar boek.',
        de: 'Sie öffnet ihr Buch.',
      },
      {
        en: 'Sara is happy today.',
        fa: 'سارا امروز خوشحال است.',
        nl: 'Sara is vandaag blij.',
        de: 'Sara ist heute glücklich.',
      },
    ],
    keyWords: [
      { id: 'kw_a0_sun', en: 'sun', fa: 'خورشید', nl: 'de zon', de: 'die Sonne' },
      { id: 'kw_a0_tea', en: 'hot tea', fa: 'چای داغ', nl: 'warme thee', de: 'heißer Tee' },
      { id: 'kw_a0_apple', en: 'red apple', fa: 'سیب قرمز', nl: 'rode appel', de: 'roter Apfel' },
    ],
    question: {
      prompt: {
        en: 'What does Sara drink?',
        fa: 'سارا چه چیزی می‌نوشد؟',
        nl: 'Wat drinkt Sara?',
        de: 'Was trinkt Sara?',
      },
      options: [
        { en: 'Cold juice', fa: 'آب‌میوهٔ سرد', nl: 'Koud sap', de: 'Kalten Saft' },
        { en: 'Hot tea', fa: 'چای داغ', nl: 'Warme thee', de: 'Heißen Tee' },
        { en: 'Milk', fa: 'شیر', nl: 'Melk', de: 'Milch' },
      ],
      correctIndex: 1,
    },
  },
  {
    id: 'story_a0_park',
    level: 'A0',
    emoji: '🐱',
    readMinutes: 1,
    topic: { fa: 'پارک و حیوانات', en: 'Park & Animals' },
    title: {
      en: 'A Cat in the Park',
      fa: 'یک گربه در پارک',
      nl: 'Een kat in het park',
      de: 'Eine Katze im Park',
    },
    sentences: [
      {
        en: 'Ali walks in the green park.',
        fa: 'علی در پارک سبز قدم می‌زند.',
        nl: 'Ali loopt in het groene park.',
        de: 'Ali geht im grünen Park spazieren.',
      },
      {
        en: 'He sees a small cat under a tree.',
        fa: 'او یک گربهٔ کوچک زیر درخت می‌بیند.',
        nl: 'Hij ziet een kleine kat onder een boom.',
        de: 'Er sieht eine kleine Katze unter einem Baum.',
      },
      {
        en: 'The cat is white and soft.',
        fa: 'گربه سفید و نرم است.',
        nl: 'De kat is wit en zacht.',
        de: 'Die Katze ist weiß und weich.',
      },
      {
        en: 'Ali gives the cat cool water.',
        fa: 'علی به گربه آب خنک می‌دهد.',
        nl: 'Ali geeft de kat koel water.',
        de: 'Ali gibt der Katze kühles Wasser.',
      },
      {
        en: 'The cat plays with a blue ball.',
        fa: 'گربه با یک توپ آبی بازی می‌کند.',
        nl: 'De kat speelt met een blauwe bal.',
        de: 'Die Katze spielt mit einem blauen Ball.',
      },
    ],
    keyWords: [
      { id: 'kw_a0_cat', en: 'small cat', fa: 'گربهٔ کوچک', nl: 'kleine kat', de: 'kleine Katze' },
      { id: 'kw_a0_tree', en: 'tree', fa: 'درخت', nl: 'de boom', de: 'der Baum' },
      { id: 'kw_a0_water', en: 'water', fa: 'آب', nl: 'het water', de: 'das Wasser' },
    ],
    question: {
      prompt: {
        en: 'Where is the small cat?',
        fa: 'گربهٔ کوچک کجاست؟',
        nl: 'Waar is de kleine kat?',
        de: 'Wo ist die kleine Katze?',
      },
      options: [
        { en: 'Under a tree', fa: 'زیر یک درخت', nl: 'Onder een boom', de: 'Unter einem Baum' },
        { en: 'In a house', fa: 'توی خانه', nl: 'In een huis', de: 'In einem Haus' },
        { en: 'On a table', fa: 'روی میز', nl: 'Op een tafel', de: 'Auf einem Tisch' },
      ],
      correctIndex: 0,
    },
  },

  // ======================== A1 ========================
  {
    id: 'story_a1_cafe',
    level: 'A1',
    emoji: '☕',
    readMinutes: 1,
    topic: { fa: 'کافه و سفارش', en: 'At the Café' },
    title: {
      en: 'A Table Near the Window',
      fa: 'میزی کنار پنجره',
      nl: 'Een tafel bij het raam',
      de: 'Ein Tisch am Fenster',
    },
    sentences: [
      {
        en: 'It is Friday afternoon and it is raining outside.',
        fa: 'عصر جمعه است و بیرون باران می‌بارد.',
        nl: 'Het is vrijdagmiddag en het regent buiten.',
        de: 'Es ist Freitagnachmittag und draußen regnet es.',
      },
      {
        en: 'Mina goes into a quiet café near her home.',
        fa: 'مینا وارد یک کافهٔ آرام نزدیک خانه‌اش می‌شود.',
        nl: 'Mina gaat een rustig café vlak bij haar huis binnen.',
        de: 'Mina geht in ein ruhiges Café in der Nähe ihrer Wohnung.',
      },
      {
        en: 'She chooses a warm table next to the window.',
        fa: 'او یک میز گرم کنار پنجره انتخاب می‌کند.',
        nl: 'Ze kiest een gezellige tafel naast het raam.',
        de: 'Sie wählt einen gemütlichen Tisch am Fenster.',
      },
      {
        en: 'She orders a cup of coffee and a piece of lemon cake.',
        fa: 'او یک فنجان قهوه و یک تکه کیک لیمویی سفارش می‌دهد.',
        nl: 'Ze bestelt een kopje koffie en een stuk citroencake.',
        de: 'Sie bestellt eine Tasse Kaffee und ein Stück Zitronenkuchen.',
      },
      {
        en: 'While she listens to the rain, she writes a postcard to her sister.',
        fa: 'در حالی که به صدای باران گوش می‌دهد، کارت‌پستالی برای خواهرش می‌نویسد.',
        nl: 'Terwijl ze naar de regen luistert, schrijft ze een kaartje aan haar zus.',
        de: 'Während sie dem Regen zuhört, schreibt sie eine Postkarte an ihre Schwester.',
      },
    ],
    keyWords: [
      { id: 'kw_a1_window', en: 'near the window', fa: 'کنار پنجره', nl: 'bij het raam', de: 'am Fenster' },
      { id: 'kw_a1_order', en: 'to order', fa: 'سفارش دادن', nl: 'bestellen', de: 'bestellen' },
      { id: 'kw_a1_postcard', en: 'postcard', fa: 'کارت‌پستال', nl: 'het kaartje', de: 'die Postkarte' },
    ],
    question: {
      prompt: {
        en: 'What does Mina write at the café?',
        fa: 'مینا در کافه چه چیزی می‌نویسد؟',
        nl: 'Wat schrijft Mina in het café?',
        de: 'Was schreibt Mina im Café?',
      },
      options: [
        { en: 'A shopping list', fa: 'لیست خرید', nl: 'Een boodschappenlijst', de: 'Eine Einkaufsliste' },
        { en: 'A postcard to her sister', fa: 'کارت‌پستالی برای خواهرش', nl: 'Een kaartje aan haar zus', de: 'Eine Postkarte an ihre Schwester' },
        { en: 'An email to her boss', fa: 'ایمیل به رئیسش', nl: 'Een e-mail aan haar baas', de: 'Eine E-Mail an ihren Chef' },
      ],
      correctIndex: 1,
    },
  },
  {
    id: 'story_a1_market',
    level: 'A1',
    emoji: '🧺',
    readMinutes: 1,
    topic: { fa: 'خرید روزانه', en: 'At the Market' },
    title: {
      en: 'Fresh Fruit on Saturday',
      fa: 'میوهٔ تازه در روز شنبه',
      nl: 'Vers fruit op zaterdag',
      de: 'Frisches Obst am Samstag',
    },
    sentences: [
      {
        en: 'Every Saturday morning, Reza visits the street market.',
        fa: 'هر شنبه صبح، رضا به بازارچهٔ محلی می‌رود.',
        nl: 'Elke zaterdagochtend bezoekt Reza de straatmarkt.',
        de: 'Jeden Samstagmorgen besucht Reza den Wochenmarkt.',
      },
      {
        en: 'He brings a big cloth bag from home.',
        fa: 'او یک ساک پارچه‌ای بزرگ از خانه می‌آورد.',
        nl: 'Hij neemt een grote stoffen tas van huis mee.',
        de: 'Er bringt eine große Stofftasche von zu Hause mit.',
      },
      {
        en: 'First, he buys sweet oranges and fresh mint.',
        fa: 'اول پرتقال‌های شیرین و نعناع تازه می‌خرد.',
        nl: 'Eerst koopt hij zoete sinaasappels en verse munt.',
        de: 'Zuerst kauft er süße Orangen und frische Minze.',
      },
      {
        en: 'The baker smiles and gives him warm bread.',
        fa: 'نانوا لبخند می‌زند و به او نان گرم می‌دهد.',
        nl: 'De bakker glimlacht en geeft hem warm brood.',
        de: 'Der Bäcker lächelt und gibt ihm warmes Brot.',
      },
      {
        en: 'At home, his family makes a colorful breakfast together.',
        fa: 'در خانه، خانواده‌اش با هم یک صبحانهٔ رنگارنگ آماده می‌کنند.',
        nl: 'Thuis maakt zijn familie samen een kleurrijk ontbijt.',
        de: 'Zu Hause macht seine Familie zusammen ein buntes Frühstück.',
      },
    ],
    keyWords: [
      { id: 'kw_a1_market', en: 'street market', fa: 'بازارچهٔ محلی', nl: 'de straatmarkt', de: 'der Wochenmarkt' },
      { id: 'kw_a1_fresh', en: 'fresh mint', fa: 'نعناع تازه', nl: 'verse munt', de: 'frische Minze' },
      { id: 'kw_a1_breakfast', en: 'breakfast', fa: 'صبحانه', nl: 'het ontbijt', de: 'das Frühstück' },
    ],
    question: {
      prompt: {
        en: 'What does Reza bring from home?',
        fa: 'رضا از خانه چه چیزی با خودش می‌آورد؟',
        nl: 'Wat neemt Reza van huis mee?',
        de: 'Was bringt Reza von zu Hause mit?',
      },
      options: [
        { en: 'A big cloth bag', fa: 'یک ساک پارچه‌ای بزرگ', nl: 'Een grote stoffen tas', de: 'Eine große Stofftasche' },
        { en: 'An umbrella', fa: 'یک چتر', nl: 'Een paraplu', de: 'Einen Regenschirm' },
        { en: 'A bicycle', fa: 'یک دوچرخه', nl: 'Een fiets', de: 'Ein Fahrrad' },
      ],
      correctIndex: 0,
    },
  },

  // ======================== A2 ========================
  {
    id: 'story_a2_train',
    level: 'A2',
    emoji: '🚆',
    readMinutes: 2,
    topic: { fa: 'سفر و قطار', en: 'Travel & Train' },
    title: {
      en: 'The Wrong Platform',
      fa: 'سکوی اشتباه',
      nl: 'Het verkeerde perron',
      de: 'Das falsche Gleis',
    },
    sentences: [
      {
        en: 'Last Tuesday, Nima hurried to the station to catch the eight o’clock train.',
        fa: 'سه‌شنبهٔ گذشته، نیما با عجله به ایستگاه رفت تا به قطار ساعت هشت برسد.',
        nl: 'Vorige dinsdag haastte Nima zich naar het station om de trein van acht uur te halen.',
        de: 'Letzten Dienstag eilte Nima zum Bahnhof, um den Zug um acht Uhr zu erreichen.',
      },
      {
        en: 'He ran up the stairs to platform four and jumped on just before the doors closed.',
        fa: 'از پله‌ها به‌سرعت به سکوی چهار رفت و درست قبل از بسته شدن درها سوار شد.',
        nl: 'Hij rende de trap op naar perron vier en stapte in net voordat de deuren dichtgingen.',
        de: 'Er rannte die Treppe zu Gleis vier hinauf und sprang kurz vor dem Schließen der Türen hinein.',
      },
      {
        en: 'Five minutes later, the announcement said the train was heading to the coast, not the city center.',
        fa: 'پنج دقیقه بعد، بلندگو اعلام کرد قطار به سمت ساحل می‌رود، نه مرکز شهر.',
        nl: 'Vijf minuten later meldde de omroep dat de trein naar de kust reed, niet naar het centrum.',
        de: 'Fünf Minuten später sagte die Durchsage, der Zug fahre an die Küste und nicht ins Zentrum.',
      },
      {
        en: 'Nima laughed at his mistake and got off at the very next stop.',
        fa: 'نیما به اشتباهش خندید و همان ایستگاه بعدی پیاده شد.',
        nl: 'Nima lachte om zijn fout en stapte meteen bij het volgende station uit.',
        de: 'Nima lachte über seinen Fehler und stieg direkt an der nächsten Haltestelle aus.',
      },
      {
        en: 'He still arrived on time for his meeting, with a funny story to share.',
        fa: 'با این حال به‌موقع به جلسه‌اش رسید و یک خاطرهٔ بامزه هم برای تعریف کردن داشت.',
        nl: 'Hij kwam toch nog op tijd voor zijn afspraak, met een grappig verhaal om te vertellen.',
        de: 'Er kam trotzdem pünktlich zu seinem Termin und hatte eine lustige Geschichte zu erzählen.',
      },
    ],
    keyWords: [
      { id: 'kw_a2_platform', en: 'platform', fa: 'سکوی قطار', nl: 'het perron', de: 'das Gleis' },
      { id: 'kw_a2_announcement', en: 'announcement', fa: 'اعلام بلندگو', nl: 'de omroep', de: 'die Durchsage' },
      { id: 'kw_a2_ontime', en: 'on time', fa: 'به‌موقع', nl: 'op tijd', de: 'pünktlich' },
    ],
    question: {
      prompt: {
        en: 'Why did Nima get off at the next stop?',
        fa: 'چرا نیما در ایستگاه بعدی پیاده شد؟',
        nl: 'Waarom stapte Nima bij het volgende station uit?',
        de: 'Warum stieg Nima an der nächsten Haltestelle aus?',
      },
      options: [
        { en: 'He forgot his ticket', fa: 'بلیطش را جا گذاشته بود', nl: 'Hij vergat zijn kaartje', de: 'Er hatte sein Ticket vergessen' },
        { en: 'He took the train going the wrong direction', fa: 'سوار قطار مسیر اشتباه شده بود', nl: 'Hij nam de trein in de verkeerde richting', de: 'Er hatte den Zug in die falsche Richtung genommen' },
        { en: 'The train broke down', fa: 'قطار خراب شد', nl: 'De trein ging kapot', de: 'Der Zug hatte eine Panne' },
      ],
      correctIndex: 1,
    },
  },
  {
    id: 'story_a2_neighbor',
    level: 'A2',
    emoji: '🏡',
    readMinutes: 2,
    topic: { fa: 'همسایگی و دوستی', en: 'Neighbors & Kindness' },
    title: {
      en: 'A Plate of Warm Soup',
      fa: 'یک کاسه سوپ گرم',
      nl: 'Een kom warme soep',
      de: 'Eine Schüssel warme Suppe',
    },
    sentences: [
      {
        en: 'When Laleh moved into her new apartment, she did not know anyone on the street.',
        fa: 'وقتی لاله به آپارتمان جدیدش اسباب‌کشی کرد، هیچ‌کس را در آن خیابان نمی‌شناخت.',
        nl: 'Toen Laleh naar haar nieuwe appartement verhuisde, kende ze niemand in de straat.',
        de: 'Als Laleh in ihre neue Wohnung zog, kannte sie niemanden in der Straße.',
      },
      {
        en: 'On her third evening, she heard a gentle knock at the door.',
        fa: 'شب سوم، صدای تق‌تق آرامی روی در شنید.',
        nl: 'Op haar derde avond hoorde ze een zacht klopje op de deur.',
        de: 'An ihrem dritten Abend hörte sie ein leises Klopfen an der Tür.',
      },
      {
        en: 'Her elderly neighbor stood there holding a steaming bowl of lentil soup.',
        fa: 'همسایهٔ مسن او آنجا ایستاده بود و کاسه‌ای سوپ عدس داغ در دست داشت.',
        nl: 'Haar oudere buurvrouw stond daar met een dampende kom linzensoep.',
        de: 'Ihre ältere Nachbarin stand dort mit einer dampfenden Schüssel Linsensuppe.',
      },
      {
        en: 'They sat in the kitchen for an hour and traded recipes in two languages.',
        fa: 'یک ساعت در آشپزخانه نشستند و به دو زبان دستور آشپزی ردوبدل کردند.',
        nl: 'Ze zaten een uur in de keuken en wisselden recepten uit in twee talen.',
        de: 'Sie saßen eine Stunde in der Küche und tauschten Rezepte in zwei Sprachen aus.',
      },
      {
        en: 'That simple kindness made the new city finally feel like home.',
        fa: 'همان مهربانی ساده باعث شد شهر جدید بالاخره حس خانه را بدهد.',
        nl: 'Door dat simpele gebaar voelde de nieuwe stad eindelijk als thuis.',
        de: 'Durch diese einfache Geste fühlte sich die neue Stadt endlich wie Zuhause an.',
      },
    ],
    keyWords: [
      { id: 'kw_a2_move', en: 'to move in', fa: 'اسباب‌کشی کردن', nl: 'verhuizen', de: 'einziehen' },
      { id: 'kw_a2_neighbor', en: 'neighbor', fa: 'همسایه', nl: 'de buurvrouw', de: 'die Nachbarin' },
      { id: 'kw_a2_recipe', en: 'recipe', fa: 'دستور آشپزی', nl: 'het recept', de: 'das Rezept' },
    ],
    question: {
      prompt: {
        en: 'What did the neighbor bring to Laleh?',
        fa: 'همسایه برای لاله چه چیزی آورد؟',
        nl: 'Wat bracht de buurvrouw mee voor Laleh?',
        de: 'Was brachte die Nachbarin Laleh mit?',
      },
      options: [
        { en: 'A bouquet of flowers', fa: 'یک دسته گل', nl: 'Een bos bloemen', de: 'Einen Blumenstrauß' },
        { en: 'A bowl of lentil soup', fa: 'یک کاسه سوپ عدس', nl: 'Een kom linzensoep', de: 'Eine Schüssel Linsensuppe' },
        { en: 'A spare key', fa: 'یک کلید اضافه', nl: 'Een reservesleutel', de: 'Einen Ersatzschlüssel' },
      ],
      correctIndex: 1,
    },
  },

  // ======================== B1 ========================
  {
    id: 'story_b1_bicycle',
    level: 'B1',
    emoji: '🚲',
    readMinutes: 2,
    topic: { fa: 'تجربه و مهارت', en: 'Everyday Challenge' },
    title: {
      en: 'Fixing the Chain in the Rain',
      fa: 'جا انداختن زنجیر زیر باران',
      nl: 'De ketting repareren in de regen',
      de: 'Die Kette im Regen reparieren',
    },
    sentences: [
      {
        en: 'Halfway home from work, Amir’s bicycle chain suddenly slipped off the gears.',
        fa: 'در نیمهٔ راه برگشت از محل کار، زنجیر دوچرخهٔ امیر ناگهان از دنده دررفت.',
        nl: 'Halverwege naar huis sprong de fietsketting van Amir plotseling van de tandwielen.',
        de: 'Auf halbem Weg nach Hause sprang Amirs Fahrradkette plötzlich von den Zahnrädern.',
      },
      {
        en: 'Although he was tired and the sky was turning grey, he decided not to panic.',
        fa: 'با اینکه خسته بود و آسمان داشت خاکستری می‌شد، تصمیم گرفت دستپاچه نشود.',
        nl: 'Hoewel hij moe was en de lucht grijs werd, besloot hij niet in paniek te raken.',
        de: 'Obwohl er müde war und der Himmel grau wurde, beschloss er, nicht in Panik zu geraten.',
      },
      {
        en: 'He pushed the bike under a shop awning and watched a short tutorial he had saved earlier.',
        fa: 'دوچرخه را زیر سایه‌بان یک مغازه برد و ویدیوی آموزشی کوتاهی را که قبلاً ذخیره کرده بود دید.',
        nl: 'Hij zette de fiets onder een luifel en keek een korte uitleg die hij eerder had opgeslagen.',
        de: 'Er schob das Rad unter eine Markise und sah sich eine kurze Anleitung an, die er gespeichert hatte.',
      },
      {
        en: 'Ten minutes later, his fingers were greasy, yet the pedals turned smoothly again.',
        fa: 'ده دقیقه بعد انگشت‌هایش روغنی بود، اما پدال‌ها دوباره نرم و روان می‌چرخیدند.',
        nl: 'Tien minuten later waren zijn vingers zwart van het smeer, maar de trappers draaiden weer soepel.',
        de: 'Zehn Minuten später waren seine Finger ölig, aber die Pedale drehten sich wieder geschmeidig.',
      },
      {
        en: 'He realized that small setbacks often teach us more confidence than easy days.',
        fa: 'او فهمید که دردسرهای کوچک اغلب بیشتر از روزهای آسان به ما اعتمادبه‌نفس می‌دهند.',
        nl: 'Hij besefte dat kleine tegenslagen ons vaak meer zelfvertrouwen geven dan makkelijke dagen.',
        de: 'Ihm wurde klar, dass kleine Rückschläge uns oft mehr Selbstvertrauen geben als einfache Tage.',
      },
    ],
    keyWords: [
      { id: 'kw_b1_slip', en: 'to slip off', fa: 'دررفتن / لیز خوردن', nl: 'eraf springen', de: 'abspringen' },
      { id: 'kw_b1_awning', en: 'shop awning', fa: 'سایه‌بان مغازه', nl: 'de luifel', de: 'die Markise' },
      { id: 'kw_b1_setback', en: 'setback', fa: 'مانع / دردسر کوچک', nl: 'de tegenslag', de: 'der Rückschlag' },
    ],
    question: {
      prompt: {
        en: 'How did Amir learn to fix the bicycle chain?',
        fa: 'امیر چطور یاد گرفت زنجیر دوچرخه را درست کند؟',
        nl: 'Hoe wist Amir hoe hij de ketting moest repareren?',
        de: 'Wie fand Amir heraus, wie er die Kette reparieren konnte?',
      },
      options: [
        { en: 'He called a repair shop', fa: 'به تعمیرگاه زنگ زد', nl: 'Hij belde een fietsenmaker', de: 'Er rief eine Werkstatt an' },
        { en: 'He watched a tutorial he had saved', fa: 'ویدیوی آموزشی ذخیره‌شده‌اش را دید', nl: 'Hij keek een opgeslagen uitleg', de: 'Er sah sich eine gespeicherte Anleitung an' },
        { en: 'A passerby fixed it for him', fa: 'یک رهگذر برایش درست کرد', nl: 'Een voorbijganger deed het voor hem', de: 'Ein Passant half ihm' },
      ],
      correctIndex: 1,
    },
  },
  {
    id: 'story_b1_interview',
    level: 'B1',
    emoji: '💼',
    readMinutes: 2,
    topic: { fa: 'کار و مصاحبه', en: 'Career & Confidence' },
    title: {
      en: 'Speaking Without Being Perfect',
      fa: 'صحبت کردن بدون بی‌نقص بودن',
      nl: 'Spreken zonder perfect te zijn',
      de: 'Sprechen, ohne perfekt zu sein',
    },
    sentences: [
      {
        en: 'Before her first job interview in a new language, Tara rehearsed every answer twice.',
        fa: 'تارا پیش از اولین مصاحبهٔ کاری‌اش به زبان جدید، هر پاسخ را دو بار تمرین کرد.',
        nl: 'Voor haar eerste sollicitatiegesprek in een nieuwe taal oefende Tara elk antwoord twee keer.',
        de: 'Vor ihrem ersten Vorstellungsgespräch in einer neuen Sprache übte Tara jede Antwort zweimal.',
      },
      {
        en: 'During the meeting, she suddenly forgot a technical word she wanted to use.',
        fa: 'در میانهٔ جلسه، ناگهان یک واژهٔ تخصصی را که می‌خواست بگوید فراموش کرد.',
        nl: 'Tijdens het gesprek vergat ze plotseling een vakterm die ze wilde gebruiken.',
        de: 'Während des Gesprächs vergaß sie plötzlich ein Fachwort, das sie benutzen wollte.',
      },
      {
        en: 'Instead of freezing, she smiled and explained the idea in simple, clear words.',
        fa: 'به‌جای اینکه خشک شود، لبخند زد و همان ایده را با کلمه‌های ساده و روشن توضیح داد.',
        nl: 'In plaats van dicht te klappen, glimlachte ze en legde het idee in eenvoudige woorden uit.',
        de: 'Statt zu erstarren, lächelte sie und erklärte die Idee in einfachen, klaren Worten.',
      },
      {
        en: 'The manager nodded and said that clear communication mattered more than a flawless accent.',
        fa: 'مدیر سر تکان داد و گفت ارتباط روشن مهم‌تر از لهجهٔ بی‌نقص است.',
        nl: 'De manager knikte en zei dat duidelijke communicatie belangrijker was dan een foutloos accent.',
        de: 'Die Managerin nickte und sagte, klare Kommunikation sei wichtiger als ein makelloser Akzent.',
      },
      {
        en: 'Walking out of the building, Tara finally stopped worrying about making tiny mistakes.',
        fa: 'وقتی از ساختمان بیرون می‌آمد، تارا بالاخره نگرانی از اشتباه‌های کوچک را کنار گذاشت.',
        nl: 'Toen ze het gebouw uitliep, maakte Tara zich eindelijk geen zorgen meer over kleine foutjes.',
        de: 'Als sie das Gebäude verließ, hörte Tara endlich auf, sich vor kleinen Fehlern zu fürchten.',
      },
    ],
    keyWords: [
      { id: 'kw_b1_rehearse', en: 'to rehearse', fa: 'تمرین کردن پیشاپیش', nl: 'oefenen', de: 'üben' },
      { id: 'kw_b1_flawless', en: 'flawless', fa: 'بی‌نقص', nl: 'foutloos', de: 'makellos' },
      { id: 'kw_b1_accent', en: 'accent', fa: 'لهجه', nl: 'het accent', de: 'der Akzent' },
    ],
    question: {
      prompt: {
        en: 'What did Tara do when she forgot a technical word?',
        fa: 'تارا وقتی واژهٔ تخصصی یادش رفت چه‌کار کرد؟',
        nl: 'Wat deed Tara toen ze een vakterm vergat?',
        de: 'Was tat Tara, als sie ein Fachwort vergaß?',
      },
      options: [
        { en: 'She ended the interview early', fa: 'مصاحبه را زود تمام کرد', nl: 'Ze stopte het gesprek vroeg', de: 'Sie brach das Gespräch ab' },
        { en: 'She explained the idea in simple words', fa: 'ایده را با کلمه‌های ساده توضیح داد', nl: 'Ze legde het idee eenvoudig uit', de: 'Sie erklärte die Idee in einfachen Worten' },
        { en: 'She checked her phone', fa: 'گوشی‌اش را چک کرد', nl: 'Ze keek op haar telefoon', de: 'Sie schaute auf ihr Handy' },
      ],
      correctIndex: 1,
    },
  },

  // ======================== B2 ========================
  {
    id: 'story_b2_deadline',
    level: 'B2',
    emoji: '⏱️',
    readMinutes: 3,
    topic: { fa: 'مدیریت و همکاری', en: 'Teamwork & Priorities' },
    title: {
      en: 'Cutting the Noise Before Launch',
      fa: 'حذف حاشیه‌ها پیش از انتشار',
      nl: 'Focus houden voor de lancering',
      de: 'Fokus behalten vor dem Start',
    },
    sentences: [
      {
        en: 'Two days before the product launch, our team realized we had promised far too many extra features.',
        fa: 'دو روز مانده به انتشار محصول، تیم ما متوجه شد که قول امکانات اضافی بیش از حدی داده‌ایم.',
        nl: 'Twee dagen voor de lancering besefte ons team dat we veel te veel extra functies hadden beloofd.',
        de: 'Zwei Tage vor dem Produktstart erkannte unser Team, dass wir viel zu viele Zusatzfunktionen versprochen hatten.',
      },
      {
        en: 'Instead of working through the night on details nobody had asked for, we drew a clear line.',
        fa: 'به‌جای شب‌بیداری روی جزئیاتی که هیچ‌کس نخواسته بود، یک خط قرمز روشن کشیدیم.',
        nl: 'In plaats van de hele nacht door te werken aan ongevraagde details, trokken we een duidelijke grens.',
        de: 'Anstatt die ganze Nacht an ungefragten Details zu arbeiten, zogen wir eine klare Grenze.',
      },
      {
        en: 'We focused exclusively on making the core user journey fast, reliable, and intuitive.',
        fa: 'تمام تمرکزمان را فقط روی سریع، مطمئن و سرراست کردن مسیر اصلی کاربر گذاشتیم.',
        nl: 'We richtten ons uitsluitend op een snelle, betrouwbare en intuïtieve hoofdroute voor gebruikers.',
        de: 'Wir konzentrierten uns ausschließlich darauf, den Kernablauf schnell, zuverlässig und intuitiv zu machen.',
      },
      {
        en: 'When we shared our honest timeline with the stakeholders, they appreciated the transparency.',
        fa: 'وقتی زمان‌بندی صادقانه‌مان را با ذی‌نفعان در میان گذاشتیم، از این شفافیت استقبال کردند.',
        nl: 'Toen we onze eerlijke planning met de opdrachtgevers deelden, waardeerden ze de transparantie.',
        de: 'Als wir den ehrlichen Zeitplan mit den Beteiligten teilten, schätzten sie die Transparenz.',
      },
      {
        en: 'The release went smoothly, proving that disciplined scope beats frantic perfectionism.',
        fa: 'انتشار بدون دردسر انجام شد و ثابت کرد محدودهٔ حساب‌شده از کمال‌گرایی شتاب‌زده بهتر است.',
        nl: 'De lancering verliep soepel en bewees dat duidelijke keuzes beter werken dan haastig perfectionisme.',
        de: 'Der Start verlief reibungslos und bewies, dass klare Prioritäten hektischen Perfektionismus schlagen.',
      },
    ],
    keyWords: [
      { id: 'kw_b2_intuitive', en: 'intuitive', fa: 'سرراست / شهودی', nl: 'intuïtief', de: 'intuitiv' },
      { id: 'kw_b2_transparency', en: 'transparency', fa: 'شفافیت', nl: 'de transparantie', de: 'die Transparenz' },
      { id: 'kw_b2_scope', en: 'disciplined scope', fa: 'محدودهٔ حساب‌شده', nl: 'duidelijke keuzes', de: 'klare Prioritäten' },
    ],
    question: {
      prompt: {
        en: 'What helped the team launch smoothly?',
        fa: 'چه چیزی باعث شد انتشار محصول بدون دردسر انجام شود؟',
        nl: 'Wat hielp het team om soepel te lanceren?',
        de: 'Was half dem Team dabei, reibungslos zu starten?',
      },
      options: [
        { en: 'Working all night on every extra feature', fa: 'شب‌بیداری روی همهٔ امکانات اضافه', nl: 'De hele nacht aan alle extra functies werken', de: 'Die ganze Nacht an allen Zusatzfunktionen arbeiten' },
        { en: 'Focusing on the core journey and communicating honestly', fa: 'تمرکز بر مسیر اصلی و شفافیت با ذی‌نفعان', nl: 'Focussen op de hoofdroute en eerlijk communiceren', de: 'Fokus auf den Kernablauf und ehrliche Kommunikation' },
        { en: 'Postponing the launch by six months', fa: 'عقب انداختن انتشار به مدت شش ماه', nl: 'De lancering zes maanden uitstellen', de: 'Den Start um sechs Monate verschieben' },
      ],
      correctIndex: 1,
    },
  },
  {
    id: 'story_b2_bookshop',
    level: 'B2',
    emoji: '📚',
    readMinutes: 3,
    topic: { fa: 'فرهنگ و شهر', en: 'Culture & City Life' },
    title: {
      en: 'The Corner Bookshop',
      fa: 'کتاب‌فروشی گوشهٔ خیابان',
      nl: 'De boekwinkel op de hoek',
      de: 'Die Buchhandlung an der Ecke',
    },
    sentences: [
      {
        en: 'For thirty years, the narrow bookshop on the corner survived every wave of online shopping.',
        fa: 'سی سال تمام، آن کتاب‌فروشی باریکِ گوشهٔ خیابان در برابر هر موج خرید اینترنتی دوام آورد.',
        nl: 'Dertig jaar lang overleefde de smalle boekwinkel op de hoek elke golf van online winkelen.',
        de: 'Dreißig Jahre lang überlebte die schmale Buchhandlung an der Ecke jede Welle des Online-Handels.',
      },
      {
        en: 'Its secret was neither discounts nor rare editions, but handwritten notes taped beneath the shelves.',
        fa: 'رازش نه تخفیف بود و نه چاپ‌های نایاب، بلکه یادداشت‌های دست‌نویس زیر قفسه‌ها بود.',
        nl: 'Het geheim was geen korting of zeldzame druk, maar handgeschreven briefjes onder de planken.',
        de: 'Ihr Geheimnis waren weder Rabatte noch seltene Ausgaben, sondern handgeschriebene Notizen an den Regalen.',
      },
      {
        en: 'Each card described not the plot, but the exact mood in which a reader might need that book.',
        fa: 'هر کارت به‌جای خلاصهٔ داستان، دقیقاً همان حال‌وهوایی را توصیف می‌کرد که خواننده به آن کتاب نیاز دارد.',
        nl: 'Elk kaartje beschreef niet de plot, maar precies de stemming waarin een lezer dat boek nodig had.',
        de: 'Jede Karte beschrieb nicht die Handlung, sondern genau die Stimmung, in der man dieses Buch brauchte.',
      },
      {
        en: 'Strangers often lingered there on rainy evenings and ended up recommending titles to one another.',
        fa: 'غریبه‌ها اغلب غروب‌های بارانی آنجا مکث می‌کردند و در نهایت به هم کتاب پیشنهاد می‌دادند.',
        nl: 'Vreemden bleven er vaak hangen op regenachtige avonden en raadden elkaar uiteindelijk boeken aan.',
        de: 'Fremde verweilten dort oft an regnerischen Abenden und empfahlen sich am Ende gegenseitig Bücher.',
      },
      {
        en: 'No algorithm had ever figured out how to replicate that quiet sense of belonging.',
        fa: 'هیچ الگوریتمی هرگز نتوانسته بود آن حس آرامِ تعلق را بازسازی کند.',
        nl: 'Geen enkel algoritme had ooit ontdekt hoe je dat stille gevoel van verbondenheid nabootst.',
        de: 'Kein Algorithmus hatte je herausgefunden, wie man dieses leise Gefühl von Zugehörigkeit nachahmt.',
      },
    ],
    keyWords: [
      { id: 'kw_b2_handwritten', en: 'handwritten notes', fa: 'یادداشت‌های دست‌نویس', nl: 'handgeschreven briefjes', de: 'handgeschriebene Notizen' },
      { id: 'kw_b2_linger', en: 'to linger', fa: 'مکث کردن / درنگ کردن', nl: 'blijven hangen', de: 'verweilen' },
      { id: 'kw_b2_belonging', en: 'sense of belonging', fa: 'حس تعلق', nl: 'gevoel van verbondenheid', de: 'Gefühl von Zugehörigkeit' },
    ],
    question: {
      prompt: {
        en: 'What made the corner bookshop special?',
        fa: 'چه چیزی کتاب‌فروشی گوشهٔ خیابان را خاص می‌کرد؟',
        nl: 'Wat maakte de boekwinkel op de hoek bijzonder?',
        de: 'Was machte die Buchhandlung an der Ecke besonders?',
      },
      options: [
        { en: 'Huge discounts on bestsellers', fa: 'تخفیف‌های بزرگ روی پرفروش‌ها', nl: 'Grote kortingen op bestsellers', de: 'Große Rabatte auf Bestseller' },
        { en: 'Handwritten mood notes and human connection', fa: 'یادداشت‌های دست‌نویس و ارتباط انسانی', nl: 'Handgeschreven briefjes en menselijk contact', de: 'Handgeschriebene Notizen und menschliche Nähe' },
        { en: 'Free coffee all day', fa: 'قهوهٔ رایگان در طول روز', nl: 'De hele dag gratis koffie', de: 'Den ganzen Tag kostenloser Kaffee' },
      ],
      correctIndex: 1,
    },
  },

  // ======================== C1 ========================
  {
    id: 'story_c1_silence',
    level: 'C1',
    emoji: '🎙️',
    readMinutes: 3,
    topic: { fa: 'روان‌شناسی و گفت‌وگو', en: 'Communication & Nuance' },
    title: {
      en: 'The Art of a Three-Second Pause',
      fa: 'هنرِ مکثِ سه‌ثانیه‌ای',
      nl: 'De kunst van een pauze van drie seconden',
      de: 'Die Kunst einer Drei-Sekunden-Pause',
    },
    sentences: [
      {
        en: 'In fast-paced negotiations, most people treat silence as an awkward void that must be filled immediately.',
        fa: 'در مذاکرات پرشتاب، اغلب آدم‌ها سکوت را خلئی ناخوشایند می‌بینند که باید بی‌درنگ پر شود.',
        nl: 'In snelle onderhandelingen zien de meeste mensen stilte als een ongemakkelijke leegte die meteen gevuld moet worden.',
        de: 'In schnellen Verhandlungen empfinden die meisten Menschen Stille als unangenehme Leere, die sofort gefüllt werden muss.',
      },
      {
        en: 'Yet seasoned mediators know that a deliberate three-second pause often surfaces the real concern behind a polite refusal.',
        fa: 'با این حال، میانجی‌گران کارآزموده می‌دانند یک مکثِ آگاهانهٔ سه‌ثانیه‌ای اغلب دغدغهٔ واقعی پشت یک «نه» محترمانه را آشکار می‌کند.',
        nl: 'Toch weten ervaren bemiddelaars dat een bewuste pauze van drie seconden vaak de echte zorg achter een beleefde weigering blootlegt.',
        de: 'Doch erfahrene Vermittler wissen, dass eine bewusste Pause von drei Sekunden oft das eigentliche Anliegen hinter einer höflichen Absage sichtbar macht.',
      },
      {
        en: 'When nobody rushes to interrupt, the speaker feels enough psychological safety to revise an initial, defensive stance.',
        fa: 'وقتی کسی برای قطع حرف عجله نکند، گوینده امنیت روانی کافی پیدا می‌کند تا موضع تدافعی اولیه‌اش را تعدیل کند.',
        nl: 'Wanneer niemand zich haast om te onderbreken, voelt de spreker genoeg veiligheid om een defensief standpunt bij te stellen.',
        de: 'Wenn niemand dazwischenredet, spürt das Gegenüber genug Sicherheit, um eine anfänglich defensive Haltung zu überdenken.',
      },
      {
        en: 'Paradoxically, saying slightly less conveys far more authority than delivering a rehearsed monologue.',
        fa: 'به‌طور متناقضی، اندکی کمتر گفتن بسیار بیشتر از یک تک‌گویی تمرین‌شده اقتدار منتقل می‌کند.',
        nl: 'Paradoxaal genoeg straalt iets minder zeggen veel meer gezag uit dan een ingestudeerde monoloog.',
        de: 'Paradoxerweise vermittelt es deutlich mehr Souveränität, etwas weniger zu sagen als einen einstudierten Monolog zu halten.',
      },
      {
        en: 'Mastering a language, it turns out, involves not only vocabulary and syntax, but knowing precisely when to let a sentence breathe.',
        fa: 'معلوم می‌شود تسلط بر یک زبان تنها به واژگان و نحو محدود نیست، بلکه به این است که دقیقاً بدانی کجا به جمله اجازهٔ نفس کشیدن بدهی.',
        nl: 'Een taal beheersen draait uiteindelijk niet alleen om woordenschat en grammatica, maar ook om weten wanneer je een zin laat ademen.',
        de: 'Eine Sprache zu beherrschen bedeutet letztlich nicht nur Wortschatz und Syntax, sondern auch zu wissen, wann man einen Satz atmen lässt.',
      },
    ],
    keyWords: [
      { id: 'kw_c1_void', en: 'awkward void', fa: 'خلأ ناخوشایند', nl: 'ongemakkelijke leegte', de: 'unangenehme Leere' },
      { id: 'kw_c1_deliberate', en: 'deliberate pause', fa: 'مکث آگاهانه', nl: 'bewuste pauze', de: 'bewusste Pause' },
      { id: 'kw_c1_stance', en: 'defensive stance', fa: 'موضع تدافعی', nl: 'defensief standpunt', de: 'defensive Haltung' },
    ],
    question: {
      prompt: {
        en: 'According to the passage, what can a deliberate three-second pause accomplish?',
        fa: 'بر اساس متن، یک مکث آگاهانهٔ سه‌ثانیه‌ای چه نتیجه‌ای می‌تواند داشته باشد؟',
        nl: 'Wat kan een bewuste pauze van drie seconden volgens de tekst bereiken?',
        de: 'Was kann eine bewusste Drei-Sekunden-Pause laut dem Text bewirken?',
      },
      options: [
        { en: 'It intimidates the other side into agreeing', fa: 'طرف مقابل را می‌ترساند تا موافقت کند', nl: 'Het intimideert de ander om akkoord te gaan', de: 'Sie schüchtert die Gegenseite ein' },
        { en: 'It creates space for the real concern to surface', fa: 'فضایی می‌سازد تا دغدغهٔ واقعی آشکار شود', nl: 'Het geeft ruimte om de echte zorg naar boven te halen', de: 'Sie schafft Raum, damit das eigentliche Anliegen sichtbar wird' },
        { en: 'It shortens the meeting dramatically', fa: 'جلسه را به‌شدت کوتاه می‌کند', nl: 'Het verkort de vergadering aanzienlijk', de: 'Sie verkürzt das Gespräch drastisch' },
      ],
      correctIndex: 1,
    },
  },
  {
    id: 'story_c1_archive',
    level: 'C1',
    emoji: '📜',
    readMinutes: 3,
    topic: { fa: 'تاریخ و حافظه', en: 'Memory & Discovery' },
    title: {
      en: 'Margin Notes From Another Century',
      fa: 'حاشیه‌نویسی‌هایی از قرنی دیگر',
      nl: 'Aantekeningen in de marge uit een andere eeuw',
      de: 'Randnotizen aus einem anderen Jahrhundert',
    },
    sentences: [
      {
        en: 'While cataloguing donated dictionaries for a university archive, Darius noticed faint pencil annotations in a 1924 edition.',
        fa: 'هنگام فهرست‌برداری از فرهنگ‌لغت‌های اهدایی در آرشیو دانشگاه، داریوش متوجه حاشیه‌نویسی‌های کم‌رنگ مدادی در چاپی از سال ۱۹۲۴ شد.',
        nl: 'Tijdens het catalogiseren van geschonken woordenboeken ontdekte Darius vage potloodaantekeningen in een uitgave uit 1924.',
        de: 'Beim Katalogisieren gespendeter Wörterbücher bemerkte Darius blasse Bleistiftnotizen in einer Ausgabe von 1924.',
      },
      {
        en: 'Beside dozens of formal definitions, an unknown traveler had jotted down colloquial idioms heard on ferries and tramcars.',
        fa: 'در کنار ده‌ها تعریف رسمی، مسافری ناشناس اصطلاحات عامیانه‌ای را که در کشتی‌ها و ترامواها شنیده بود یادداشت کرده بود.',
        nl: 'Naast tientallen formele definities had een onbekende reiziger spreektaal opgeschreven die hij op veerboten en trams hoorde.',
        de: 'Neben Dutzenden formeller Definitionen hatte ein unbekannter Reisender Redewendungen notiert, die er auf Fähren und Straßenbahnen hörte.',
      },
      {
        en: 'Some entries even carried tiny exclamation marks whenever a phrase had sparked an unexpected laugh at a market stall.',
        fa: 'برخی مدخل‌ها حتی علامت تعجب‌های ریزی داشتند، هر وقت عبارتی در غرفهٔ بازار باعث خنده‌ای غیرمنتظره شده بود.',
        nl: 'Sommige woorden hadden zelfs kleine uitroeptekens wanneer een uitdrukking op de markt voor een onverwachte lach had gezorgd.',
        de: 'Manche Einträge trugen sogar winzige Ausrufezeichen, wenn eine Wendung am Marktstand unerwartetes Gelächter ausgelöst hatte.',
      },
      {
        en: 'What began as a routine preservation task turned into an intimate portrait of how living speech outgrows print.',
        fa: 'کاری که به‌عنوان یک وظیفهٔ عادیِ حفاظت از اسناد شروع شده بود، به پرتره‌ای صمیمی از پیشی‌گرفتن زبان زنده از چاپ تبدیل شد.',
        nl: 'Wat begon als een routineklus veranderde in een intiem portret van hoe levende taal de gedrukte tekst ontgroeit.',
        de: 'Was als Routineaufgabe begann, verwandelte sich in ein intimes Porträt davon, wie lebendige Sprache den Druck überholt.',
      },
      {
        en: 'Darius photographed every margin carefully, convinced that everyday voices deserve the same permanence as official histories.',
        fa: 'داریوش با دقت از تک‌تک حاشیه‌ها عکس گرفت، با این باور که صداهای روزمره به اندازهٔ تاریخ رسمی شایستهٔ ماندگاری‌اند.',
        nl: 'Darius fotografeerde elke marge zorgvuldig, overtuigd dat alledaagse stemmen net zo blijvend bewaard moeten worden als officiële geschiedenis.',
        de: 'Darius fotografierte jeden Rand sorgfältig, überzeugt davon, dass alltägliche Stimmen ebenso bewahrt werden sollten wie offizielle Geschichte.',
      },
    ],
    keyWords: [
      { id: 'kw_c1_colloquial', en: 'colloquial idioms', fa: 'اصطلاحات عامیانه', nl: 'spreektaal', de: 'Redewendungen' },
      { id: 'kw_c1_outgrow', en: 'to outgrow print', fa: 'فراتر رفتن از متن چاپی', nl: 'de gedrukte tekst ontgroeien', de: 'den Druck überholen' },
      { id: 'kw_c1_permanence', en: 'permanence', fa: 'ماندگاری', nl: 'blijvendheid', de: 'Beständigkeit' },
    ],
    question: {
      prompt: {
        en: 'What had the unknown traveler written in the margins?',
        fa: 'مسافر ناشناس در حاشیهٔ فرهنگ‌لغت چه چیزهایی نوشته بود؟',
        nl: 'Wat had de onbekende reiziger in de marge geschreven?',
        de: 'Was hatte der unbekannte Reisende an den Rand geschrieben?',
      },
      options: [
        { en: 'Train ticket prices', fa: 'قیمت بلیط قطارها', nl: 'Treinkaartjesprijzen', de: 'Fahrkartenpreise' },
        { en: 'Colloquial idioms heard in everyday life', fa: 'اصطلاحات عامیانهٔ شنیده‌شده در زندگی روزمره', nl: 'Spreektaal uit het dagelijks leven', de: 'Alltägliche Redewendungen aus dem Leben' },
        { en: 'Corrections to historical dates', fa: 'اصلاح تاریخ‌های تاریخی', nl: 'Correcties op jaartallen', de: 'Korrekturen historischer Daten' },
      ],
      correctIndex: 1,
    },
  },

  // ======================== REAL-WORLD SITUATIONAL & SOCIAL SLANG ========================
  {
    id: 'story_a2_voice_note',
    level: 'A2',
    emoji: '📱',
    readMinutes: 2,
    topic: { fa: 'پیامک و ویس روزمره', en: 'Texting & Voice Notes' },
    title: {
      en: 'A Quick Voice Note on the Way',
      fa: 'یک ویس کوتاه وسط راه',
      nl: 'Een kort spraakbericht onderweg',
      de: 'Eine kurze Sprachnachricht unterwegs',
    },
    sentences: [
      {
        en: 'Hey! Just a quick heads-up, my bus is stuck in traffic.',
        fa: 'سلام! فقط خواستم سریع خبر بدم، اتوبوسم تو ترافیک گیر کرده.',
        nl: 'Hoi! Even een korte update, mijn bus staat vast in het verkeer.',
        de: 'Hey! Nur kurz zur Info, mein Bus steckt im Stau.',
      },
      {
        en: 'I will be about ten minutes late, so please go ahead and grab a table.',
        fa: 'حدود ده دقیقه دیرتر می‌رسم، پس لطفاً برو داخل و یه میز بگیر.',
        nl: 'Ik ben ongeveer tien minuten later, dus pak vast een tafel.',
        de: 'Ich komme ungefähr zehn Minuten später, schnapp dir schon mal einen Tisch.',
      },
      {
        en: 'No worries at all! Take your time, I am already inside.',
        fa: 'اصلاً مشکلی نیست! عجله نکن، من الان داخل کافه‌ام.',
        nl: 'Geen probleem hoor! Doe rustig aan, ik zit al binnen.',
        de: 'Kein Problem! Lass dir Zeit, ich bin schon drinnen.',
      },
      {
        en: 'Should I order you an iced coffee so it is ready when you get here?',
        fa: 'برات یه آیس‌کافی سفارش بدم تا وقتی می‌رسی آماده باشه؟',
        nl: 'Zal ik alvast een ijskoffie voor je bestellen zodat die klaarstaat?',
        de: 'Soll ich dir schon einen Eiskaffee bestellen, damit er fertig ist?',
      },
      {
        en: 'Yes please, you are a lifesaver! See you in a few.',
        fa: 'آره لطفاً، خیلی لطف می‌کنی! چند دقیقه دیگه می‌بینمت.',
        nl: 'Ja graag, je bent een topper! Tot zo.',
        de: 'Ja bitte, du bist meine Rettung! Bis gleich.',
      },
    ],
    keyWords: [
      { id: 'kw_a2_headsup', en: 'quick heads-up', fa: 'خبر دادن سریع', nl: 'korte update', de: 'kurz zur Info' },
      { id: 'kw_a2_noworries', en: 'no worries', fa: 'اصلاً مشکلی نیست', nl: 'geen probleem hoor', de: 'kein Problem' },
      { id: 'kw_a2_lifesaver', en: 'lifesaver', fa: 'نجات‌دهنده / خیلی لطف کردی', nl: 'een topper', de: 'meine Rettung' },
    ],
    question: {
      prompt: {
        en: 'Why is the speaker going to be ten minutes late?',
        fa: 'چرا گوینده قرار است ده دقیقه دیرتر برسد؟',
        nl: 'Waarom komt de spreker tien minuten later?',
        de: 'Warum kommt die Person zehn Minuten später?',
      },
      options: [
        { en: 'The bus is stuck in traffic', fa: 'اتوبوس در ترافیک گیر کرده است', nl: 'De bus staat vast in het verkeer', de: 'Der Bus steckt im Stau' },
        { en: 'They forgot their wallet at home', fa: 'کیف پولش را خانه جا گذاشته', nl: 'Portemonnee thuis vergeten', de: 'Portemonnaie zu Hause vergessen' },
        { en: 'The café is closed', fa: 'کافه بسته است', nl: 'Het café is dicht', de: 'Das Café ist zu' },
      ],
      correctIndex: 0,
    },
  },
  {
    id: 'story_b1_groupchat',
    level: 'B1',
    emoji: '💬',
    readMinutes: 2,
    topic: { fa: 'چت و اسلنگ واقعی (غیررسمی)', en: 'Group Chat & Native Slang' },
    title: {
      en: 'Weekend Plans in the Group Chat',
      fa: 'قرار آخر هفته در چت گروهی (اسلنگ روز)',
      nl: 'Weekendplannen in de groepsapp',
      de: 'Wochenendpläne im Gruppenchat',
    },
    sentences: [
      {
        en: 'Hey guys, are we still on for the rooftop hangout tonight, or are we lowkey too tired?',
        fa: 'بچه‌ها، امشب هنوز پایهٔ دورهمی روف‌تاپ هستیم یا یواشکی همه‌مون خسته‌ایم؟',
        nl: 'Hey mensen, gaat die fissa vanavond nog door of zijn we stiekem te moe?',
        de: 'Hey Leute, steht unser Treffen heute Abend noch oder sind wir ehrlich gesagt zu müde?',
      },
      {
        en: 'Wait a sec, let me check the weather — if it is sunny, I am definitely in!',
        fa: 'یه لحظه صبر کن آب‌وهوا رو چک کنم — اگه آفتابی باشه، صددرصد هستم!',
        nl: 'W8 ff, ik check het weer — als het zonnig is, ben ik er sws bij!',
        de: 'Warte kurz, ich checke das Wetter — wenn es sonnig ist, bin ich auf jeden Fall dabei!',
      },
      {
        en: 'Honestly, that cafe we went to last week was peak vibes; let us go back there.',
        fa: 'راستش اون کافه‌ای که هفتهٔ پیش رفتیم حال‌وهواش محشر بود؛ بیاین دوباره بریم همون‌جا.',
        nl: 'Eerlijk, dat café van vorige week was echt top; laten we daar weer heen gaan.',
        de: 'Digga, das Café von letzter Woche war echt mega; lass uns da wieder hingehen.',
      },
      {
        en: 'Fair enough! Count me in — I will bring snacks so nobody gets hangry.',
        fa: 'قبوله! روی منم حساب کنین — خوراکی می‌آرم که کسی از گرسنگی عصبی نشه.',
        nl: 'Idd, goed plan! Reken op mij — ik neem snacks mee.',
        de: 'Isso, gute Idee! Ich bin dabei und bringe Snacks mit.',
      },
      {
        en: 'Note: Save casual slang like "lowkey", "sws/ff", or "Digga/isso" for close friends, never formal emails!',
        fa: 'نکتهٔ کاربردی: اسلنگ‌های خودمونی مثل «lowkey»، «sws/ff» یا «Digga/isso» فقط برای دوستان صمیمی است، نه ایمیل کاری!',
        nl: 'Tip: Gebruik straattaal en afkortingen zoals "ff" of "sws" alleen met vrienden, nooit in formele e-mails!',
        de: 'Tipp: Nutze Jugendsprache wie „Digga“ oder „isso“ nur unter Freunden, niemals in formellen E-Mails!',
      },
    ],
    keyWords: [
      { id: 'kw_b1_lowkey', en: 'lowkey (casual)', fa: 'یواشکی / ته‌دل (خودمونی)', nl: 'sws (sowieso)', de: 'Digga / isso (Slang)' },
      { id: 'kw_b1_countmein', en: 'count me in', fa: 'روی منم حساب کن', nl: 'reken op mij', de: 'ich bin dabei' },
      { id: 'kw_b1_peakvibes', en: 'peak vibes', fa: 'حال‌وهوای عالی / محشر', nl: 'echt top', de: 'echt mega' },
    ],
    question: {
      prompt: {
        en: 'When is it appropriate to use casual texting slang like "ff/sws" or "Digga"?',
        fa: 'چه زمانی استفاده از اسلنگ‌های چت مثل «ff/sws» یا «Digga» مناسب است؟',
        nl: 'Wanneer kun je afkortingen zoals "ff" of "sws" gebruiken?',
        de: 'Wann passt Jugendsprache wie „Digga“ oder „isso“?',
      },
      options: [
        { en: 'In a job application email', fa: 'در ایمیل درخواست کار', nl: 'In een sollicitatiebrief', de: 'In einer Bewerbungs-E-Mail' },
        { en: 'Only with close friends in casual chats', fa: 'فقط با دوستان صمیمی در چت‌های خودمونی', nl: 'Alleen met goede vrienden in informele chats', de: 'Nur mit engen Freunden in lockeren Chats' },
        { en: 'In an official government letter', fa: 'در نامهٔ رسمی اداری', nl: 'In een officiële brief', de: 'In einem offiziellen Brief' },
      ],
      correctIndex: 1,
    },
  },
];

export function getStoriesForLevel(levelFilter: string): ShortStory[] {
  if (!levelFilter || levelFilter === 'all') return SHORT_STORIES;
  return SHORT_STORIES.filter((s) => s.level === levelFilter);
}
