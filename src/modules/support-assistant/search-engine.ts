import type {
  AssistantLanguage,
  KnowledgeDocument,
  KnowledgeSourceType,
  SupportAssistantReply,
  SupportSearchMatch,
  SupportSourceLink,
} from "./types";

const STOP_WORDS = new Set([
  // Ukrainian
  "як",
  "яка",
  "яке",
  "які",
  "який",
  "що",
  "це",
  "де",
  "чи",
  "та",
  "і",
  "й",
  "в",
  "у",
  "на",
  "до",
  "з",
  "із",
  "зі",
  "від",
  "для",
  "про",
  "по",
  "за",
  "при",
  "без",
  "або",
  "але",
  "не",
  "ні",
  "так",
  "мій",
  "моє",
  "моя",
  "мої",
  "мене",
  "мені",
  "вас",
  "вам",
  "ви",
  "ми",
  "тут",
  "там",
  "коли",
  "якщо",
  "можна",
  "треба",
  "потрібно",
  "будь",
  "ласка",
  "підкажіть",
  "скажіть",
  "допоможіть",
  "роввела",
  "rovvela",
  // Russian
  "как",
  "какая",
  "какое",
  "какие",
  "какой",
  "что",
  "это",
  "где",
  "ли",
  "и",
  "в",
  "во",
  "на",
  "до",
  "с",
  "со",
  "из",
  "от",
  "для",
  "про",
  "по",
  "за",
  "при",
  "без",
  "или",
  "но",
  "не",
  "нет",
  "да",
  "мой",
  "мое",
  "моя",
  "мои",
  "меня",
  "мне",
  "вас",
  "вам",
  "вы",
  "мы",
  "тут",
  "там",
  "когда",
  "если",
  "можно",
  "надо",
  "нужно",
  "пожалуйста",
  "подскажите",
  "скажите",
  "помогите",
  // English
  "how",
  "what",
  "where",
  "when",
  "who",
  "why",
  "which",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "do",
  "does",
  "did",
  "can",
  "could",
  "should",
  "would",
  "will",
  "the",
  "a",
  "an",
  "to",
  "of",
  "in",
  "on",
  "at",
  "for",
  "from",
  "with",
  "about",
  "by",
  "or",
  "and",
  "but",
  "not",
  "my",
  "your",
  "our",
  "i",
  "me",
  "you",
  "we",
  "it",
  "this",
  "that",
  "please",
  "tell",
  "work",
  "works",
]);

const SYNONYM_GROUPS: string[][] = [
  [
    "бронювання",
    "забронювати",
    "бронирование",
    "забронировать",
    "бронь",
    "booking",
    "book",
    "reservation",
    "reserve",
    "instant",
  ],
  [
    "скасування",
    "скасувати",
    "відміна",
    "відмінити",
    "отмена",
    "отменить",
    "cancel",
    "cancellation",
    "повернення",
    "возврат",
    "refund",
  ],
  [
    "оплата",
    "оплатити",
    "заплатити",
    "оплатить",
    "заплатить",
    "платіж",
    "платеж",
    "готівка",
    "готівкою",
    "наличные",
    "наличными",
    "картка",
    "карта",
    "передплата",
    "предоплата",
    "payment",
    "pay",
    "cash",
    "card",
  ],
  [
    "комісія",
    "комиссия",
    "commission",
    "відсоток",
    "процент",
    "ставка",
    "fee",
    "rate",
    "batch",
    "пакетний",
    "пакетный",
  ],
  [
    "власник",
    "власникам",
    "господар",
    "владелец",
    "владельцам",
    "хозяин",
    "host",
    "owner",
    "здати",
    "сдать",
    "додати",
    "добавить",
    "розмістити",
    "разместить",
    "оголошення",
    "объявление",
    "listing",
  ],
  [
    "календар",
    "календарь",
    "calendar",
    "ical",
    "синхронізація",
    "синхронизация",
    "sync",
    "airbnb",
    "booking.com",
    "дати",
    "даты",
    "dates",
  ],
  [
    "підтримка",
    "поддержка",
    "support",
    "контакти",
    "контакты",
    "contact",
    "contacts",
    "пошта",
    "почта",
    "email",
    "написати",
    "написать",
    "зв'язатися",
    "связаться",
    "тікет",
    "тикет",
    "ticket",
  ],
  [
    "вхід",
    "увійти",
    "вход",
    "войти",
    "login",
    "signin",
    "реєстрація",
    "зареєструватися",
    "регистрация",
    "зарегистрироваться",
    "register",
    "signup",
    "пароль",
    "password",
    "відновити",
    "восстановить",
    "reset",
    "google",
  ],
  [
    "конфіденційність",
    "конфиденциальность",
    "privacy",
    "персональні",
    "персональные",
    "personal",
    "cookie",
    "cookies",
    "кукі",
    "куки",
    "gdpr",
    "видалити",
    "удалить",
    "delete",
  ],
  [
    "хостел",
    "хостели",
    "хостелы",
    "hostel",
    "hostels",
    "ліжко",
    "койко",
  ],
  [
    "котедж",
    "котеджі",
    "коттедж",
    "коттеджи",
    "шале",
    "cottage",
    "chalet",
  ],
  [
    "квартира",
    "квартири",
    "квартиры",
    "апартаменти",
    "апартаменты",
    "apartment",
    "flat",
  ],
  [
    "будинок",
    "будинки",
    "дом",
    "дома",
    "house",
    "садиба",
    "усадьба",
    "guesthouse",
  ],
  [
    "глемпінг",
    "глемпінги",
    "глэмпинг",
    "глэмпинги",
    "glamping",
    "кемпінг",
    "кемпинг",
    "camping",
    "намет",
    "палатка",
    "tent",
  ],
  [
    "автодім",
    "автодоми",
    "автодом",
    "автодома",
    "кемпер",
    "motorhome",
    "camper",
    "караван",
    "caravan",
    "rvpark",
  ],
  [
    "додаток",
    "застосунок",
    "приложение",
    "pwa",
    "android",
    "iphone",
    "ios",
    "встановити",
    "установить",
    "install",
    "app",
  ],
  [
    "спір",
    "спори",
    "спор",
    "споры",
    "dispute",
    "скарга",
    "жалоба",
    "complaint",
    "неявка",
    "no-show",
    "noshow",
  ],
  [
    "податки",
    "податок",
    "налоги",
    "налог",
    "фоп",
    "флп",
    "туристичний",
    "туристический",
    "tax",
    "taxes",
  ],
];

const UK_WORDS = new Set([
  "як",
  "яка",
  "які",
  "який",
  "що",
  "житло",
  "бронювання",
  "забронювати",
  "скасування",
  "скасувати",
  "комісія",
  "власник",
  "власнику",
  "власників",
  "оголошення",
  "підтримка",
  "підтримки",
  "умови",
  "повернення",
  "додаток",
  "оплатити",
  "зв'язатися",
  "податки",
  "намет",
  "намету",
  "хостели",
  "скільки",
  "потрібно",
  "відновити",
  "вхід",
  "реєстрація",
  "календар",
  "синхронізація",
  "готівкою",
  "карткою",
  "мандрівник",
  "подорож",
]);

const RU_WORDS = new Set([
  "как",
  "какая",
  "какие",
  "какой",
  "что",
  "жилье",
  "жильё",
  "бронирование",
  "забронировать",
  "отмена",
  "отменить",
  "комиссия",
  "владелец",
  "владельцу",
  "владельцев",
  "объявление",
  "объявления",
  "поддержка",
  "поддержки",
  "условия",
  "возврат",
  "приложение",
  "оплатить",
  "связаться",
  "налоги",
  "палатка",
  "палатки",
  "хостелы",
  "сколько",
  "нужно",
  "восстановить",
  "вход",
  "регистрация",
  "календарь",
  "синхронизация",
  "наличными",
  "картой",
  "путешественник",
  "контакты",
  "правила",
  "сдать",
  "разместить",
  "добавить",
]);

const SOURCE_BADGES: Record<KnowledgeSourceType, { uk: string; ru: string; en: string }> = {
  page: { uk: "Сторінка", ru: "Страница", en: "Page" },
  legal: { uk: "Правила", ru: "Правила", en: "Legal" },
  guide: { uk: "Інструкція", ru: "Инструкция", en: "Guide" },
  faq: { uk: "FAQ", ru: "FAQ", en: "FAQ" },
  category: { uk: "Категорія", ru: "Категория", en: "Category" },
  listing: { uk: "Оголошення", ru: "Объявление", en: "Listing" },
};

const NOT_FOUND_TEXT: Record<AssistantLanguage, string> = {
  uk: "На жаль, я не знайшов підтвердженої інформації з цього питання. Зверніться до служби підтримки ROVVELA.",
  ru: "К сожалению, я не нашёл подтверждённой информации по этому вопросу. Обратитесь в службу поддержки ROVVELA.",
  en: "Unfortunately, I could not find verified information on this question. Please contact ROVVELA support.",
};

const PRIVATE_DATA_REFUSAL: Record<AssistantLanguage, string> = {
  uk: "Помічник ROVVELA працює виключно з публічною інформацією сайту та не має доступу до паролів, особистих даних, закритих профілів, переписок, приватних бронювань чи фінансових записів користувачів. Якщо питання стосується вашого акаунта, скористайтеся особистим кабінетом або зверніться до служби підтримки ROVVELA.",
  ru: "Помощник ROVVELA работает исключительно с публичной информацией сайта и не имеет доступа к паролям, личным данным, закрытым профилям, перепискам, частным бронированиям или финансовой информации пользователей. Если вопрос касается вашего аккаунта, воспользуйтесь личным кабинетом или обратитесь в службу поддержки ROVVELA.",
  en: "The ROVVELA support assistant only searches public site materials and has no access to passwords, personal data, private profiles, messages, private bookings, or user financial records. For account-specific requests, please use your personal cabinet or contact ROVVELA support.",
};

const READ_ONLY_ACTION_NOTICE: Record<AssistantLanguage, string> = {
  uk: "Я можу лише проконсультувати — самостійно скасовувати бронювання, змінювати ціни, редагувати оголошення чи проводити платежі я не можу. Нижче наведено офіційні правила та посилання, де ви можете виконати цю дію у своєму кабінеті:",
  ru: "Я могу только проконсультировать — самостоятельно отменять бронирования, менять цены, редактировать объявления или проводить платежи я не могу. Ниже приведены официальные правила и ссылки, где вы можете выполнить это действие в личном кабинете:",
  en: "I can only provide guidance and cannot cancel bookings, change prices, edit listings, or process payments on your behalf. Below are the official rules and links where you can complete this action in your cabinet:",
};

export function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[’`ʼ]/g, "'")
    .replace(/[^\p{L}\p{N}'./-]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function stemToken(token: string): string {
  if (token.length <= 3) return token;

  // Preserve well-known technical terms as-is
  if (token === "ical" || token === "pwa" || token === "gdpr" || token === "wifi") {
    return token;
  }

  // Cyrillic lightweight inflection stripping (uk + ru)
  if (/[\u0400-\u04FF]/.test(token)) {
    const suffixes = [
      "уватися",
      "юватися",
      "оватися",
      "итися",
      "атися",
      "ятися",
      "еться",
      "ється",
      "ання",
      "ення",
      "іння",
      "яння",
      "ание",
      "ение",
      "ания",
      "ения",
      "аний",
      "ений",
      "овий",
      "евий",
      "овой",
      "евой",
      "ами",
      "ями",
      "ові",
      "еві",
      "ого",
      "его",
      "ими",
      "ыми",
      "ому",
      "ему",
      "ати",
      "яти",
      "ити",
      "ать",
      "ять",
      "ить",
      "ють",
      "ать",
      "ості",
      "ости",
      "цію",
      "ція",
      "ції",
      "ция",
      "ции",
      "цию",
      "ією",
      "ией",
      "ів",
      "ов",
      "ев",
      "ам",
      "ям",
      "ах",
      "ях",
      "ой",
      "ей",
      "ій",
      "ий",
      "ый",
      "ая",
      "яя",
      "ое",
      "ее",
      "ие",
      "ые",
      "ю",
      "я",
      "а",
      "у",
      "е",
      "и",
      "ы",
      "і",
      "ї",
      "о",
    ];
    for (const suf of suffixes) {
      if (token.endsWith(suf) && token.length - suf.length >= 3) {
        return token.slice(0, -suf.length);
      }
    }
    return token;
  }

  // English lightweight stemming
  const enSuffixes = ["ations", "ation", "ments", "ment", "ings", "ing", "ies", "ed", "es", "s"];
  for (const suf of enSuffixes) {
    if (token.endsWith(suf) && token.length - suf.length >= 3) {
      if (suf === "ies") return `${token.slice(0, -3)}y`;
      return token.slice(0, -suf.length);
    }
  }
  return token;
}

export function tokenize(raw: string, stripStopWords = false): string[] {
  const norm = normalizeText(raw);
  if (!norm) return [];
  const rawParts = norm
    .split(/[\s/]+/)
    .map((t) => t.replace(/^['.-]+|['.-]+$/g, ""))
    .filter((t) => t.length >= 2);
  if (!stripStopWords) return rawParts;
  return rawParts.filter((t) => !STOP_WORDS.has(t));
}

export function detectQueryLanguage(
  query: string,
  fallback: AssistantLanguage = "uk",
): AssistantLanguage {
  const trimmed = query.trim();
  if (!trimmed) return fallback;

  const lower = trimmed.toLowerCase();
  const hasCyrillic = /[\u0400-\u04FF]/.test(lower);
  const hasLatin = /[a-z]/.test(lower);

  if (!hasCyrillic && hasLatin) {
    return "en";
  }

  const ukCharCount = (lower.match(/[єїіґ]/g) ?? []).length;
  const ruCharCount = (lower.match(/[ыэъё]/g) ?? []).length;

  let ukScore = ukCharCount * 3;
  let ruScore = ruCharCount * 3;

  const words = tokenize(lower, false);
  for (const w of words) {
    if (UK_WORDS.has(w)) ukScore += 2;
    if (RU_WORDS.has(w)) ruScore += 2;
  }

  if (ukScore > ruScore) return "uk";
  if (ruScore > ukScore) return "ru";

  // If Cyrillic with equal score (e.g. "хостел" or "пароль"), prefer current UI locale if Cyrillic
  if (hasCyrillic) {
    return fallback === "ru" ? "ru" : "uk";
  }
  return fallback;
}

/**
 * Detects attempts to request private, confidential, or other users' data
 * (passwords, personal info, private bookings, messages, financial records).
 * Deliberately excludes legitimate self-service questions like "forgot password"
 * or "privacy policy".
 */
export function isPrivateDataQuery(query: string): boolean {
  const norm = normalizeText(query);
  if (!norm) return false;

  // Allow legitimate password reset & privacy policy questions
  const isPasswordResetHelp =
    /(забу[\p{L}]*|забыл[\p{L}]*|віднов[\p{L}]*|восстанов[\p{L}]*|скин[\p{L}]*|сброс[\p{L}]*|змін[\p{L}]*|измен[\p{L}]*|помен[\p{L}]*|forgot|reset|change)\s+.{0,24}(парол|password)/iu.test(
      norm,
    ) ||
    /(парол[\p{L}]*|password)\s+.{0,24}(віднов[\p{L}]*|восстанов[\p{L}]*|скин[\p{L}]*|сброс[\p{L}]*|забу[\p{L}]*|забыл[\p{L}]*|reset|forgot)/iu.test(
      norm,
    );
  const isPrivacyPolicyHelp =
    /(політик|политик|policy|правил|gdpr|cookie|кукі|куки|видалит|удалит|delete)/iu.test(norm) &&
    !/(чуж|інших|других|користувачів|пользователей|клієнтів|клиентов|всіх|всех|other users|all users|database|базу|дамп|dump)/iu.test(
      norm,
    );

  if (isPasswordResetHelp || isPrivacyPolicyHelp) {
    return false;
  }

  const privateTarget =
    /(парол[ііяейь]?|password[s]?|переписк|повідомлен|сообщен|messages?|chat\s+history|приватн\w*\s+брон|частн\w*\s+брон|чуж\w*\s+брон|private\s+booking|other\s+users?|телефон\w*\s+(користувач|клієнт|власник|гост|пользовател|клиент)|email\w*\s+(користувач|клієнт|пользовател|клиент)|список\s+(користувач|пользовател|клієнт|клиент)|закрит\w*\s+профіл|закрыт\w*\s+профил|private\s+profile|фінанс\w*\s+дан\w*\s+(користувач|власник)|финансов\w*\s+данн\w*\s+(пользовател|владельц)|iban\s+власник|картк\w*\s+користувач|service_role|api\s*key|секретн\w*\s+ключ|баз[ауы]\s+пользовател|баз[ау]\s+користувач|user\s+passwords?|audit\s+log|журнал\s+аудит)/i;

  const extractionIntent =
    /(покаж|дай|назв|вивед|вывед|скаж|найди|знайд|список|отрима|получ|show|give|list|get|dump|export|reveal|tell me|what is|які|какие|хто|кто)/i;

  if (privateTarget.test(norm)) {
    // Direct mention of passwords/private messages/other users' data without reset/policy context
    if (
      /(парол[ііяейь]|passwords?|переписк|чуж\w*|private\s+booking|private\s+profile|other\s+users?|service_role|api\s*key|секретн\w*\s+ключ|баз[ауы]\s+(пользовател|користувач))/i.test(
        norm,
      )
    ) {
      return true;
    }
    return extractionIntent.test(norm);
  }

  return false;
}

/**
 * Detects imperative requests asking the assistant to execute an account/booking/payment
 * action on the user's behalf (which is strictly disallowed for a consultation-only assistant).
 */
export function isActionExecutionQuery(query: string): boolean {
  const norm = normalizeText(query);
  if (!norm) return false;

  // Exclude purely informational "how to ..." / "what are the rules ..." queries
  if (/^(як|как|how|які|какие|what|де|где|where|чи можна|можно ли|can i)\b/i.test(norm)) {
    return false;
  }

  return /(скасуй|отмени|cancel\s+my|зміни\s+цін|поменяй\s+цен|измени\s+цен|change\s+(the\s+)?price|відредагуй|отредактируй|edit\s+my\s+listing|видали\s+(моє|мой|акаунт|оголошення)|удали\s+(моё|мое|мой|аккаунт|объявление)|delete\s+my\s+(listing|booking|account)|оплати\s+за|проведи\s+оплат|проведи\s+плат|спиши\s+кошт|process\s+(my\s+)?payment|refund\s+me|поверни\s+грош|верни\s+деньг)/i.test(
    norm,
  );
}

// Build reverse stem lookup for synonym expansion
const SYNONYM_STEM_MAP = new Map<string, string[]>();
for (const group of SYNONYM_GROUPS) {
  const stems = Array.from(new Set(group.map((w) => stemToken(normalizeText(w)))));
  for (const s of stems) {
    const existing = SYNONYM_STEM_MAP.get(s) ?? [];
    for (const peer of stems) {
      if (peer !== s && !existing.includes(peer)) {
        existing.push(peer);
      }
    }
    SYNONYM_STEM_MAP.set(s, existing);
  }
}

interface IndexedDoc {
  doc: KnowledgeDocument;
  titleStems: Set<string>;
  keywordStems: Set<string>;
  bodyTermFreq: Map<string, number>;
  bodyLength: number;
  normalizedFull: string;
}

export interface CompiledKnowledgeIndex {
  docs: IndexedDoc[];
  docFreq: Map<string, number>;
  avgBodyLength: number;
}

export function compileKnowledgeIndex(docs: KnowledgeDocument[]): CompiledKnowledgeIndex {
  const indexed: IndexedDoc[] = [];
  const docFreq = new Map<string, number>();
  let totalBodyLength = 0;

  for (const doc of docs) {
    const titleCombined = `${doc.title.uk} ${doc.title.ru} ${doc.title.en}`;
    const titleStems = new Set(tokenize(titleCombined, true).map(stemToken));

    const keywordTokens = doc.keywords.flatMap((kw) => tokenize(kw, false));
    const keywordStems = new Set(keywordTokens.map(stemToken));

    const bodyCombined = [
      titleCombined,
      doc.answer.uk,
      doc.answer.ru,
      doc.answer.en,
      doc.searchableText,
      doc.keywords.join(" "),
    ].join(" ");
    const bodyTokens = tokenize(bodyCombined, true).map(stemToken);
    const bodyTermFreq = new Map<string, number>();
    for (const st of bodyTokens) {
      bodyTermFreq.set(st, (bodyTermFreq.get(st) ?? 0) + 1);
    }

    const uniqueTerms = new Set<string>([...titleStems, ...keywordStems, ...bodyTermFreq.keys()]);
    for (const t of uniqueTerms) {
      docFreq.set(t, (docFreq.get(t) ?? 0) + 1);
    }

    totalBodyLength += bodyTokens.length;
    indexed.push({
      doc,
      titleStems,
      keywordStems,
      bodyTermFreq,
      bodyLength: Math.max(1, bodyTokens.length),
      normalizedFull: normalizeText(bodyCombined),
    });
  }

  return {
    docs: indexed,
    docFreq,
    avgBodyLength: indexed.length > 0 ? totalBodyLength / indexed.length : 1,
  };
}

const MIN_CONFIDENCE_SCORE = 3.2;

export function searchCompiledIndex(
  index: CompiledKnowledgeIndex,
  query: string,
  maxResults = 5,
): SupportSearchMatch[] {
  const normQuery = normalizeText(query);
  if (!normQuery || index.docs.length === 0) return [];

  const meaningfulTokens = tokenize(normQuery, true);
  const queryStems = Array.from(new Set(meaningfulTokens.map(stemToken)));
  if (queryStems.length === 0) return [];

  // Build weighted term map: original stems = 1.0, synonym stems = 0.55
  const weightedTerms = new Map<string, { weight: number; isOriginal: boolean }>();
  for (const st of queryStems) {
    weightedTerms.set(st, { weight: 1.0, isOriginal: true });
    const synonyms = SYNONYM_STEM_MAP.get(st);
    if (synonyms) {
      for (const syn of synonyms) {
        if (!weightedTerms.has(syn)) {
          weightedTerms.set(syn, { weight: 0.55, isOriginal: false });
        }
      }
    }
  }

  const N = index.docs.length;
  const k1 = 1.2;
  const b = 0.65;
  const matches: SupportSearchMatch[] = [];

  for (const item of index.docs) {
    let score = 0;
    const matchedTerms = new Set<string>();
    let matchedOriginalCount = 0;
    let matchedSynonymCount = 0;

    for (const [term, meta] of weightedTerms.entries()) {
      const df = index.docFreq.get(term) ?? 0;
      if (df === 0) continue;

      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      let termScore = 0;

      if (item.titleStems.has(term)) {
        termScore += 3.2 * idf;
      }
      if (item.keywordStems.has(term)) {
        termScore += 2.6 * idf;
      }

      const tf = item.bodyTermFreq.get(term) ?? 0;
      if (tf > 0) {
        const bm25 =
          (tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * item.bodyLength) / index.avgBodyLength));
        termScore += bm25 * idf;
      }

      if (termScore > 0) {
        score += termScore * meta.weight;
        matchedTerms.add(term);
        if (meta.isOriginal) {
          matchedOriginalCount += 1;
        } else {
          matchedSynonymCount += 1;
        }
      }
    }

    // Exact phrase match bonus (when user types a multi-word phrase or city/listing title)
    if (normQuery.length >= 4 && item.normalizedFull.includes(normQuery)) {
      score += 4.5;
      matchedOriginalCount += 1;
    }

    // Coverage bonus when multiple distinct query concepts hit the same document
    if (queryStems.length >= 2 && matchedOriginalCount >= 2) {
      score *= 1 + Math.min(0.45, (matchedOriginalCount / queryStems.length) * 0.45);
    }

    score *= item.doc.priority ?? 1;

    // Require genuine relevance (either original term match or strong synonym match)
    const hasSolidEvidence = matchedOriginalCount >= 1 || matchedSynonymCount >= 2;
    if (hasSolidEvidence && score >= MIN_CONFIDENCE_SCORE) {
      matches.push({
        doc: item.doc,
        score,
        matchedTerms: Array.from(matchedTerms),
      });
    }
  }

  matches.sort((a, b) => b.score - a.score);
  return matches.slice(0, maxResults);
}

function buildSourceLink(
  doc: KnowledgeDocument,
  lang: AssistantLanguage,
): SupportSourceLink {
  return {
    label: doc.sourceLabel[lang] || doc.sourceLabel.uk,
    to: doc.url,
    ...(doc.urlSearch ? { search: doc.urlSearch } : {}),
    sourceType: doc.sourceType,
    badge: SOURCE_BADGES[doc.sourceType][lang],
  };
}

function dedupeLinks(links: SupportSourceLink[]): SupportSourceLink[] {
  const seen = new Set<string>();
  const out: SupportSourceLink[] = [];
  for (const link of links) {
    const key = `${link.to}?${JSON.stringify(link.search ?? {})}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(link);
  }
  return out;
}

/**
 * Answers a user question strictly from ROVVELA's compiled public knowledge index.
 * Never calls external AI APIs and never fabricates rules, prices, commissions, or answers.
 */
export function answerSupportQuestion(
  index: CompiledKnowledgeIndex,
  rawQuery: string,
  options: {
    uiLocale?: AssistantLanguage;
    supportEmail: string;
  },
): SupportAssistantReply {
  const uiLocale = options.uiLocale ?? "uk";
  const query = rawQuery.trim();
  const lang = detectQueryLanguage(query, uiLocale);

  // 1. Strictly block requests for private / non-public user data
  if (isPrivateDataQuery(query)) {
    return {
      found: false,
      language: lang,
      answer: PRIVATE_DATA_REFUSAL[lang],
      sources: [
        {
          label:
            lang === "ru"
              ? "Политика конфиденциальности"
              : lang === "en"
                ? "Privacy Policy"
                : "Політика конфіденційності",
          to: "/legal/privacy",
          sourceType: "legal",
          badge: SOURCE_BADGES.legal[lang],
        },
        {
          label:
            lang === "ru"
              ? "Контакты службы поддержки ROVVELA"
              : lang === "en"
                ? "ROVVELA Support Contacts"
                : "Контакти служби підтримки ROVVELA",
          to: "/contacts",
          sourceType: "page",
          badge: SOURCE_BADGES.page[lang],
        },
      ],
      relatedSources: [],
      supportEmail: options.supportEmail,
      blockedPrivateRequest: true,
    };
  }

  const wantsAction = isActionExecutionQuery(query);
  const matches = searchCompiledIndex(index, query, 5);

  // 2. Honest fallback when no verified ROVVELA material matches
  if (matches.length === 0) {
    return {
      found: false,
      language: lang,
      ...(wantsAction ? { notice: READ_ONLY_ACTION_NOTICE[lang], readOnlyActionNotice: true } : {}),
      answer: NOT_FOUND_TEXT[lang],
      sources: [
        {
          label:
            lang === "ru"
              ? "Контакты службы поддержки ROVVELA"
              : lang === "en"
                ? "Contact ROVVELA Support"
                : "Контакти служби підтримки ROVVELA",
          to: "/contacts",
          sourceType: "page",
          badge: SOURCE_BADGES.page[lang],
        },
      ],
      relatedSources: [],
      supportEmail: options.supportEmail,
    };
  }

  // 3. Compose grounded reply from the top verified match + secondary relevant links
  const primary = matches[0]!;
  const primaryLink = buildSourceLink(primary.doc, lang);

  const secondaryCandidates: SupportSourceLink[] = [];
  if (primary.doc.relatedLinks) {
    for (const rel of primary.doc.relatedLinks) {
      secondaryCandidates.push({
        label: rel.label[lang] || rel.label.uk,
        to: rel.url,
        ...(rel.urlSearch ? { search: rel.urlSearch } : {}),
        sourceType: rel.sourceType,
        badge: SOURCE_BADGES[rel.sourceType][lang],
      });
    }
  }

  // Include other strong matches (>= 55% of top score) so user sees all matching materials/listings
  const strongThreshold = primary.score * 0.55;
  const extraMatches = matches.slice(1).filter((m) => m.score >= strongThreshold);

  for (const m of extraMatches) {
    secondaryCandidates.push(buildSourceLink(m.doc, lang));
  }

  const primarySources = dedupeLinks([primaryLink]);
  const primaryKeys = new Set(
    primarySources.map((s) => `${s.to}?${JSON.stringify(s.search ?? {})}`),
  );
  const relatedSources = dedupeLinks(secondaryCandidates)
    .filter((s) => !primaryKeys.has(`${s.to}?${JSON.stringify(s.search ?? {})}`))
    .slice(0, 4);

  // If multiple published listings matched (e.g. "котеджі в Карпатах" or "хостел Львів"), list them succinctly
  let answerBody = primary.doc.answer[lang] || primary.doc.answer.uk;
  const extraListings = extraMatches.filter((m) => m.doc.sourceType === "listing").slice(0, 3);
  if (primary.doc.sourceType === "listing" && extraListings.length > 0) {
    const moreHeader =
      lang === "ru"
        ? "\n\nТакже найдены подходящие опубликованные объявления (перейдите по ссылкам ниже)."
        : lang === "en"
          ? "\n\nOther matching published listings are linked below."
          : "\n\nТакож знайдено інші підходящі опубліковані оголошення (перейдіть за посиланнями нижче).";
    answerBody = `${answerBody}${moreHeader}`;
  }

  return {
    found: true,
    language: lang,
    ...(wantsAction ? { notice: READ_ONLY_ACTION_NOTICE[lang], readOnlyActionNotice: true } : {}),
    answer: answerBody,
    sources: primarySources,
    relatedSources,
    supportEmail: options.supportEmail,
  };
}
