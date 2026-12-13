// словари для игр
const Lexicon = (() => {
  const { pick, sample, shuffle } = Utils;

  // семьи животных
  const FAMILIES = [
    { group: "Коровы", male: "бык", female: "корова", young: "телёнок", home: true, bird: false },
    { group: "Кошки", male: "кот", female: "кошка", young: "котёнок", home: true, bird: false },
    { group: "Лошади", male: "конь", female: "кобыла", young: "жеребёнок", home: true, bird: false },
    { group: "Утки", male: "селезень", female: "утка", young: "утёнок", home: true, bird: true },
    { group: "Лисы", male: "лис", female: "лисица", young: "лисёнок", home: false, bird: false },
    { group: "Овцы", male: "баран", female: "овца", young: "ягнёнок", home: true, bird: false },
    { group: "Куры", male: "петух", female: "курица", young: "цыплёнок", home: true, bird: true },
    { group: "Волки", male: "волк", female: "волчица", young: "волчонок", home: false, bird: false },
    { group: "Свиньи", male: "хряк", female: "свинья", young: "поросёнок", home: true, bird: false },
    { group: "Олени", male: "олень", female: "важенка", young: "оленёнок", home: false, bird: false },
    { group: "Орлы", male: "орёл", female: "орлица", young: "орлёнок", home: false, bird: true },
    { group: "Козы", male: "козёл", female: "коза", young: "козлёнок", home: true, bird: false },
    { group: "Кролики", male: "кролик", female: "крольчиха", young: "крольчонок", home: true, bird: false },
    { group: "Верблюды", male: "верблюд", female: "верблюдица", young: "верблюжонок", home: null, bird: false },
    { group: "Гуси", male: "гусак", female: "гусыня", young: "гусёнок", home: null, bird: true },
    { group: "Индейки", male: "индюк", female: "индейка", young: "индюшонок", home: true, bird: true },
    { group: "Медведи", male: "медведь", female: "медведица", young: "медвежонок", home: false,bird: false },
    { group: "Львы", male: "лев", female: "львица", young: "львёнок", home: false, bird: false },
    { group: "Тигры", male: "тигр", female: "тигрица", young: "тигрёнок", home: false, bird: false },
    { group: "Зайцы", male: "заяц", female: "зайчиха", young: "зайчонок", home: false, bird: false },
    { group: "Ежи", male: "ёж", female: "ежиха", young: "ежонок", home: false, bird: false },
    { group: "Лоси", male: "лось", female: "лосиха", young: "лосёнок", home: false, bird: false },
    { group: "Слоны", male: "слон", female: "слониха", young: "слонёнок", home: false, bird: false },
  ];

  // пары людей
  const PEOPLE = {
    titles: [
      ["барон", "баронесса"],
      ["граф", "графиня"],
      ["князь", "княгиня"],
      ["король", "королева"],
      ["император", "императрица"],
      ["царь", "царица"],
      ["маркиз", "маркиза"],
      ["принц", "принцесса"]
    ],
    jobs: [
      ["актёр", "актриса"],
      ["продавец", "продавщица"],
      ["учитель", "учительница"],
      ["наставник", "наставница"],
      ["поэт", "поэтесса"],
      ["певец", "певица"],
      ["лётчик", "лётчица"],
      ["ткач", "ткачиха"],
      ["портной", "портниха"],
      ["художник", "художница"],
      ["официант", "официантка"]
    ],
    kin: [
      ["зять", "невестка"],
      ["свёкр", "свекровь"],
      ["тесть", "тёща"],
      ["деверь", "заловка"],
      ["шурин", "своячница"],
      ["прадед", "прабабушка"],
      ["опекун", "опекунша"],
      ["муж", "жена"],
      ["брат", "сестра"],
      ["сын", "дочь"],
      ["племянник", "племянница"]
    ],
  };

  const ROLES = { male: "Самцы", female: "Самки", young: "Детёныши" };

  // вопросы из уровня 1. пары и тройки
  // пары из списка (набор, количество пар, лишние)
  function buildPairs(pool, count, extra) {
    const chosen = sample(pool, count + extra);
    const left = chosen.slice(0, count).map((pair, i) => ({ text: pair[0], key: i }));
    const right = chosen.map((pair, i) => ({ text: pair[1], key: i }));
    return [left, right];
  }

  // построение задания (текст задания + карточка)
  const PAIR_QUESTIONS = [
    {
      id: "titles",
      heads: ["Кавалер", "Дама"],
      prompt: "Проведите макаронину судьбы от каждого титула к его женской паре.",
      build: (count, extra) => buildPairs(PEOPLE.titles, count, extra),
    },
    {
      id: "jobs",
      heads: ["Он", "Она"],
      prompt: "Соедините профессию макарошкой с её женским вариантом.",
      build: (count, extra) => buildPairs(PEOPLE.jobs, count, extra),
    },
    {
      id: "kin",
      heads: ["Он", "Она"],
      prompt: "Соедините родственников: каждому мужчине найдите его женскую копию.",
      build: (count, extra) => buildPairs(PEOPLE.kin, count, extra),
    },
    {
      id: "mates",
      heads: ["Самец", "Самка"],
      prompt: "Соедините самца и самку.",
      build: (count, extra) =>
        buildPairs(
          FAMILIES.map((f) => [f.male, f.female]),
          count,
          extra,
        ),
    },
    {
      id: "young",
      heads: ["Взрослый", "Детёныш"],
      prompt: "Проведите макаронину судьбы от родителя к ребёнку.",
      build: (count, extra) =>
        buildPairs(
          FAMILIES.map((f) => [Math.random() < 0.5 ? f.male : f.female, f.young]),
          count,
          extra,
        ),
    },
  ];

  // построение задания для тройки
  const TRIPLE_QUESTION = {
    id: "triples",
    heads: ["Самец", "Самка", "Детёныш"],
    prompt: "Объедините макарониной судьбы распавшиеся семьи.",
    build(count, extra) {
      const chosen = sample(FAMILIES, count + extra);
      const family = chosen.slice(0, count);
      return [
        family.map((f, i) => ({ text: f.male, key: i })),
        family.map((f, i) => ({ text: f.female, key: i })),
        chosen.map((f, i) => ({ text: f.young, key: i })),
      ];
    },
  };

  // вопросы из уровня 2. раскладывание слов по мискам

  // создание соринокв в супе
 const ALL_PEOPLE = [...PEOPLE.titles, ...PEOPLE.jobs, ...PEOPLE.kin].flat();

  // вытягивание соринки из массива
  function strangers(count) {
    return sample(ALL_PEOPLE, count).map((text) => ({ text, bowl: null }));
  }

  // животные по признаку (домашние и дикие, птицы и животные)
  function byFeature(feature, bowls, perBowl) {
    const items = [];
    for (const bowl of bowls) {
      const pool = FAMILIES.filter((f) => f[feature] === bowl.value);
      for (const f of sample(pool, perBowl)) {
        items.push({ text: f[pick(["male", "female", "young"])], bowl: bowl.id });
      }
    }
    return items;
  }

  // текст для заданий
  const BOWL_QUESTIONS = [
    {
      id: "family",
      prompt: "Разлейте семьи по мискам: каждое слово отправьте к своему виду.",
      build(perBowl) {
        const families = sample(FAMILIES, 3);
        const bowls = families.map((f, i) => ({ id: i, label: f.group }));
        const items = [];
        families.forEach((f, i) => {
          const roles = shuffle(["male", "female", "young"]).slice(0, perBowl);
          for (const role of roles) items.push({ text: f[role], bowl: i });
        });
        return { bowls, items };
      },
    },
    {
      id: "role",
      prompt: "Разложите слова по ролям в семье: самцы, самки и детёныши.",
      build(perBowl) {
        const roles = Object.keys(ROLES);
        const bowls = roles.map((role, i) => ({ id: i, label: ROLES[role] }));
        const families = sample(FAMILIES, perBowl * roles.length);
        const items = families.map((f, i) => {
          const r = i % roles.length;
          return { text: f[roles[r]], bowl: r };
        });
        return { bowls, items };
      },
    },
    {
      id: "home",
      prompt: "Кто живёт на ферме, а кто в лесу? Разложи по тарелкам.",
      build(perBowl) {
        const bowls = [
          { id: 0, label: "Домашние", value: true },
          { id: 1, label: "Дикие", value: false },
        ];
        return { bowls, items: byFeature("home", bowls, perBowl + 1) };
      },
    },
    {
      id: "bird",
      prompt: "Кто летает в небе, а кто ходит по земле? Отделите птиц от зверей.",
      build(perBowl) {
        const bowls = [
          { id: 0, label: "Птицы", value: true },
          { id: 1, label: "Звери", value: false },
        ];
        return { bowls, items: byFeature("bird", bowls, perBowl + 1) };
      },
    },
  ];

  // вопросы из уровня 3. рассказы с лишними фрагментами

  // тексты
  // знаком ^ помечаются места, куда можно вставить инородный фрагмент
  const STORIES = [
    {
      title: "Утиное семейство",
      sentences: [
        "Ранним утром утка вывела утят к пруду.",
        "Малыши шли за ней ^ ровной цепочкой.",
        "Селезень плыл впереди и зорко следил за берегом.",
        "Самый маленький утёнок отстал и ^ жалобно запищал.",
        "Мама сразу вернулась и подтолкнула его клювом.",
        "Вскоре вся семья ^ плескалась в тёплой воде.",
      ],
    },
    {
      title: "Ежата и яблоко",
      sentences: [
        "Осенью в старом саду поселилась ежиха с тремя ежатами.",
        "По ночам они ^ искали опавшие яблоки и жуков.",
        "Однажды ежонок наколол на иголки большое яблоко.",
        "Он гордо понёс добычу ^ к норке под яблоней.",
        "Братья бежали следом и громко фыркали.",
        "Ежиха похвалила сына и ^ разделила яблоко на всех.",
      ],
    },
    {
      title: "Жеребёнок на лугу",
      sentences: [
        "Весной на ферме родился жеребёнок.",
        "Первые дни он ^ не отходил от кобылы.",
        "Потом малыш осмелел и начал носиться по лугу.",
        "Он смешно подбрасывал ноги и ^ пугал важных гусей.",
        "Гусыня шипела и хлопала крыльями.",
        "Конь ^ наблюдал за сыном издалека и тихо ржал.",
      ],
    },
    {
      title: "Лисята",
      sentences: [
        "В глубине леса у лисы появились лисята.",
        "Днём они прятались в норе ^ под корнями сосны.",
        "Вечером малыши выбирались наружу и ловили собственные хвосты.",
        "Лиса приносила им мышей и учила ^ осторожно охотиться.",
        "Самый смелый лисёнок однажды встретил ежа.",
        "Он долго тявкал на колючий шар, а потом ^ убежал к маме.",
      ],
    },
    {
      title: "Медвежата",
      sentences: [
        "Всю зиму медведица спала в тёплой берлоге.",
        "В феврале у неё родились два медвежонка.",
        "Они были крошечными и ^ совсем слепыми.",
        "Малыши пили молоко и ^ быстро росли.",
        "Весной медведица вывела их на солнечную поляну.",
        "Медвежата ^ впервые увидели лес и тут же полезли на ёлку.",
      ],
    },
    {
      title: "Цыплята",
      sentences: [
        "Курица высидела в сарае десять цыплят.",
        "Жёлтые комочки ^ бегали за ней по двору.",
        "Петух важно расхаживал рядом и охранял семейство.",
        "Когда над двором пролетел ястреб, курица ^ громко закудахтала.",
        "Цыплята мигом спрятались у неё под крыльями.",
        "Петух распушил перья и ^ закричал на всю деревню.",
      ],
    },
    {
      title: "Слонёнок",
      sentences: [
        "В саванне слониха учила слонёнка пить воду хоботом.",
        "Хобот ^ никак не хотел слушаться.",
        "Малыш набирал воду и тут же выливал её себе на голову.",
        "Старшие слоны ^ терпеливо ждали у реки.",
        "Наконец слонёнок сделал первый глоток.",
        "Довольная мама ^ ласково обняла его хоботом.",
      ],
    },
  ];

  // чужеродные фрагменты текста
  const FRAGMENTS = {
    // инородные предложения
    sentence: [
      "Курс евро снова вырос на бирже.",
      "Нажмите клавишу F5, чтобы обновить страницу.",
      "Квадрат гипотенузы равен сумме квадратов катетов.",
      "Сборная забила второй гол на последней минуте.",
      "Ракета вышла на орбиту точно по графику.",
      "Установите последнюю версию драйвера.",
      "Налоговую декларацию нужно сдать до апреля.",
      "Процессор перегрелся и выключился.",
      "Гроссмейстер неожиданно пожертвовал ферзя.",
      "Скидка действует только по выходным.",
      "Синус прямого угла равен единице.",
      "Пароль должен содержать не менее восьми символов.",
      "Самолёт пошёл на посадку с опозданием.",
      "Принтер снова зажевал бумагу.",
    ],
    // инородные элементы в тексте
    inline: [
      "согласно банковскому договору",
      "по курсу Центробанка",
      "со скоростью сто мегабит",
      "в формате Excel",
      "по тарифу «Безлимит»",
      "на третьей космической скорости",
      "через USB-кабель",
      "строго по налоговому кодексу",
      "в режиме онлайн",
      "под два процента годовых",
      "по итогам квартала",
      "после перезагрузки сервера",
    ],
  };

  // разбиение фразы на слова, знаки препинания остаются приклеенными к словам
  function words(text, foreign, fragment) {
    return text.split(/\s+/).map((w) => ({ text: w, foreign, fragment }));
  }

  // собирает рассказ и вкрапляет в него count чужих фрагментов в случайные места
  function buildStory(count, exceptTitles = []) {
    const story = pick(STORIES.filter((s) => !exceptTitles.includes(s.title)));
    // возможные места: после каждого предложения (кроме последнего) и внутри по знаку ^
    const slots = [];
    story.sentences.forEach((s, i) => {
      if (s.includes("^")) slots.push({ kind: "inline", sentence: i });
      if (i < story.sentences.length - 1) slots.push({ kind: "sentence", sentence: i });
    });
    const chosen = sample(slots, count);
    const inline = sample(FRAGMENTS.inline, count);
    const sentence = sample(FRAGMENTS.sentence, count);

    const tokens = [];
    let fragmentId = 0;
    story.sentences.forEach((s, i) => {
      const [before, after] = s.split("^");
      tokens.push(...words(before.trim(), false, null));
      if (after !== undefined) {
        if (chosen.some((slot) => slot.kind === "inline" && slot.sentence === i)) {
          tokens.push(...words(inline.pop(), true, fragmentId++));
        }
        tokens.push(...words(after.trim(), false, null));
      }
      if (chosen.some((slot) => slot.kind === "sentence" && slot.sentence === i)) {
        tokens.push(...words(sentence.pop(), true, fragmentId++));
      }
    });
    return { title: story.title, tokens, fragments: count };
  }

  return {
    FAMILIES,
    PEOPLE,
    PAIR_QUESTIONS,
    TRIPLE_QUESTION,
    BOWL_QUESTIONS,
    strangers,
    buildStory,
  };
})();
