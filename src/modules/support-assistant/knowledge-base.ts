import { resolvePublicSupportEmail } from "@/lib/site-config";
import {
  AMENITY_LABELS,
  CANCELLATION,
  CATEGORIES,
  CATEGORY_MAP,
  DIRECT_PAYMENT_METHOD_LABELS,
} from "@/modules/shared/catalog";
import {
  getLegalDocList,
  interpolateOperatorRequisites,
  parseLegalDocumentContent,
} from "@/modules/shared/legal-defaults";
import { isVisibleToTravelers } from "@/modules/shared/rules";
import type { CategoryId } from "@/modules/shared/types";
import type {
  KnowledgeDocument,
  LocalizedText,
  PopularQuestion,
  PublicKnowledgeSource,
} from "./types";

const CATEGORY_TRANSLATIONS: Record<
  CategoryId,
  { uk: string; ru: string; en: string; synonyms: string[] }
> = {
  apartment: {
    uk: "Квартири та апартаменти",
    ru: "Квартиры и апартаменты",
    en: "Apartments",
    synonyms: ["квартира", "квартири", "квартиры", "апартаменти", "апартаменты", "apartment", "flat"],
  },
  house: {
    uk: "Будинки",
    ru: "Дома",
    en: "Houses",
    synonyms: ["будинок", "будинки", "дом", "дома", "house", "villa", "вілла", "вилла"],
  },
  cottage: {
    uk: "Котеджі та шале",
    ru: "Коттеджи и шале",
    en: "Cottages & Chalets",
    synonyms: ["котедж", "котеджі", "коттедж", "коттеджи", "шале", "cottage", "chalet"],
  },
  guesthouse: {
    uk: "Садиби та гостьові будинки",
    ru: "Усадьбы и гостевые дома",
    en: "Guesthouses",
    synonyms: [
      "садиба",
      "садиби",
      "гостьовий будинок",
      "гостевой дом",
      "усадьба",
      "guesthouse",
      "b&b",
    ],
  },
  hostel: {
    uk: "Хостели",
    ru: "Хостелы",
    en: "Hostels",
    synonyms: [
      "хостел",
      "хостели",
      "хостелы",
      "hostel",
      "hostels",
      "ліжко-місце",
      "койко-место",
      "капсульні ліжка",
    ],
  },
  glamping: {
    uk: "Глемпінги",
    ru: "Глэмпинги",
    en: "Glamping",
    synonyms: ["глемпінг", "глемпінги", "глэмпинг", "глэмпинги", "купол", "glamping", "dome"],
  },
  camping: {
    uk: "Кемпінги",
    ru: "Кемпинги",
    en: "Camping",
    synonyms: ["кемпінг", "кемпінги", "кемпинг", "кемпинги", "camping", "campsite"],
  },
  tent: {
    uk: "Місця для наметів",
    ru: "Места для палаток",
    en: "Tent pitches",
    synonyms: ["намет", "намети", "палатка", "палатки", "tent", "pitch"],
  },
  motorhome: {
    uk: "Автодоми та кемпери",
    ru: "Автодома и кемперы",
    en: "Motorhomes & Campers",
    synonyms: ["автодім", "автодоми", "автодом", "автодома", "кемпер", "motorhome", "camper", "rv"],
  },
  caravan: {
    uk: "Каравани та причепи",
    ru: "Караваны и прицепы",
    en: "Caravans & Trailers",
    synonyms: ["караван", "каравани", "караваны", "причіп", "прицеп", "caravan", "trailer"],
  },
  rvpark: {
    uk: "Стоянки для автодомів",
    ru: "Стоянки для автодомов",
    en: "RV Parks",
    synonyms: [
      "стоянка для автодому",
      "паркування для автодомів",
      "стоянка для автодомов",
      "rv park",
      "rvpark",
    ],
  },
};

const LEGAL_DOC_TRANSLATIONS: Record<
  string,
  { title: LocalizedText; shortLabel: LocalizedText; keywords: string[] }
> = {
  terms: {
    title: {
      uk: "Умови використання платформи ROVVELA",
      ru: "Условия использования платформы ROVVELA",
      en: "ROVVELA Terms of Use",
    },
    shortLabel: {
      uk: "Умови використання",
      ru: "Условия использования",
      en: "Terms of Use",
    },
    keywords: [
      "умови використання",
      "оферта",
      "правила платформи",
      "статус платформи",
      "відповідальність",
      "условия использования",
      "правила платформы",
      "ответственность",
      "terms of use",
      "platform rules",
      "liability",
    ],
  },
  privacy: {
    title: {
      uk: "Політика конфіденційності",
      ru: "Политика конфиденциальности",
      en: "Privacy Policy",
    },
    shortLabel: {
      uk: "Політика конфіденційності",
      ru: "Политика конфиденциальности",
      en: "Privacy Policy",
    },
    keywords: [
      "конфіденційність",
      "персональні дані",
      "захист даних",
      "видалити акаунт",
      "gdpr",
      "конфиденциальность",
      "персональные данные",
      "защита данных",
      "удалить аккаунт",
      "privacy policy",
      "personal data",
      "delete account",
    ],
  },
  cookies: {
    title: {
      uk: "Політика використання файлів Cookie",
      ru: "Политика использования файлов Cookie",
      en: "Cookie Policy",
    },
    shortLabel: {
      uk: "Політика Cookie",
      ru: "Политика Cookie",
      en: "Cookie Policy",
    },
    keywords: [
      "cookie",
      "cookies",
      "кукі",
      "куки",
      "файли cookie",
      "аналітика",
      "аналитика",
      "трекери",
      "трекеры",
      "consent",
    ],
  },
  "booking-rules": {
    title: {
      uk: "Правила бронювання, скасування та проживання",
      ru: "Правила бронирования, отмены и проживания",
      en: "Booking, Cancellation & Stay Rules",
    },
    shortLabel: {
      uk: "Правила бронювання та скасування",
      ru: "Правила бронирования и отмены",
      en: "Booking & Cancellation Rules",
    },
    keywords: [
      "правила бронювання",
      "скасування",
      "миттєве бронювання",
      "instant booking",
      "пряма оплата",
      "ical",
      "правила бронирования",
      "отмена",
      "мгновенное бронирование",
      "прямая оплата",
      "booking rules",
      "cancellation",
    ],
  },
  "host-terms": {
    title: {
      uk: "Умови для власників житла",
      ru: "Условия для владельцев жилья",
      en: "Host Terms",
    },
    shortLabel: {
      uk: "Умови для власників",
      ru: "Условия для владельцев",
      en: "Host Terms",
    },
    keywords: [
      "умови для власників",
      "власник житла",
      "вимоги до оголошень",
      "модерація",
      "податки",
      "туристичний збір",
      "условия для владельцев",
      "требования к объявлениям",
      "налоги",
      "туристический сбор",
      "host terms",
      "owner obligations",
      "taxes",
    ],
  },
  "commission-rules": {
    title: {
      uk: "Політика комісії та взаєморозрахунків",
      ru: "Политика комиссии и взаиморасчётов",
      en: "Commission & Settlement Policy",
    },
    shortLabel: {
      uk: "Політика комісії",
      ru: "Политика комиссии",
      en: "Commission Policy",
    },
    keywords: [
      "комісія",
      "ставка комісії",
      "пакетний платіж",
      "batch",
      "взаєморозрахунки",
      "прострочення",
      "неявка",
      "комиссия",
      "ставка комиссии",
      "пакетный платёж",
      "взаиморасчеты",
      "просрочка",
      "commission",
      "host fee",
      "settlement",
      "invoice",
    ],
  },
};

export const POPULAR_QUESTIONS: PopularQuestion[] = [
  {
    id: "pop-booking",
    label: {
      uk: "Як забронювати та оплатити житло?",
      ru: "Как забронировать и оплатить жильё?",
      en: "How do booking and payment work?",
    },
    query: {
      uk: "Як забронювати житло та як здійснюється оплата проживання?",
      ru: "Как забронировать жильё и как проходит оплата проживания?",
      en: "How do I book accommodation and how does payment work?",
    },
  },
  {
    id: "pop-cancel",
    label: {
      uk: "Умови скасування бронювання",
      ru: "Условия отмены бронирования",
      en: "Cancellation policy",
    },
    query: {
      uk: "Які правила скасування бронювання на ROVVELA?",
      ru: "Какие правила отмены бронирования на ROVVELA?",
      en: "What are the cancellation rules on ROVVELA?",
    },
  },
  {
    id: "pop-host-add",
    label: {
      uk: "Як додати житло власнику?",
      ru: "Как владельцу добавить объявление?",
      en: "How to list a property as a host?",
    },
    query: {
      uk: "Як стати власником і додати оголошення на ROVVELA?",
      ru: "Как стать владельцем и добавить объявление на ROVVELA?",
      en: "How do I become a host and add a listing on ROVVELA?",
    },
  },
  {
    id: "pop-commission",
    label: {
      uk: "Як працює комісія для власників?",
      ru: "Как работает комиссия для владельцев?",
      en: "How does host commission work?",
    },
    query: {
      uk: "Яка комісія для власників житла і коли вона нараховується?",
      ru: "Какая комиссия для владельцев жилья и когда она начисляется?",
      en: "What is the host commission rate and when is it charged?",
    },
  },
  {
    id: "pop-ical",
    label: {
      uk: "Синхронізація календаря iCal",
      ru: "Синхронизация календаря iCal",
      en: "iCal calendar sync",
    },
    query: {
      uk: "Як працює синхронізація календаря iCal з Airbnb або Booking.com?",
      ru: "Как работает синхронизация календаря iCal с Airbnb или Booking.com?",
      en: "How does iCal calendar sync with Airbnb or Booking.com work?",
    },
  },
  {
    id: "pop-contacts",
    label: {
      uk: "Контакти служби підтримки",
      ru: "Контакты службы поддержки",
      en: "Support contacts",
    },
    query: {
      uk: "Як зв'язатися зі службою підтримки ROVVELA?",
      ru: "Как связаться со службой поддержки ROVVELA?",
      en: "How can I contact ROVVELA support?",
    },
  },
];

function stripMarkdownFormatting(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/^#{1,4}\s+/gm, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function summarizeText(raw: string, maxLength = 420): string {
  const clean = stripMarkdownFormatting(raw).replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) return clean;
  const slice = clean.slice(0, maxLength);
  const lastPeriod = Math.max(slice.lastIndexOf(". "), slice.lastIndexOf("! "), slice.lastIndexOf("? "));
  if (lastPeriod > maxLength * 0.55) {
    return slice.slice(0, lastPeriod + 1).trim();
  }
  return `${slice.trim()}…`;
}

/**
 * Builds the complete, strictly PUBLIC, read-only knowledge index from:
 * 1. Public pages of ROVVELA (/about, /contacts, /, /login, /legal)
 * 2. Official instructions & FAQ grounded strictly in ROVVELA's real rules & settings
 * 3. Live legal documents (parsed per section from Supabase/store)
 * 4. Active public accommodation categories (respecting admin disabledCategories)
 * 5. Live visible published listings (strictly filtered through isVisibleToTravelers)
 */
export function buildSupportKnowledgeIndex(source: PublicKnowledgeSource): KnowledgeDocument[] {
  const docs: KnowledgeDocument[] = [];
  const supportEmail = resolvePublicSupportEmail(
    source.settings.operatorContactEmail,
    source.settings.supportEmail,
  );
  const commissionPct = source.settings.commissionPct ?? 10;
  const dueDays = source.settings.commissionDueDays ?? 14;
  const confirmDays = source.settings.stayConfirmationWindowDays ?? 5;
  const disabledCategories = new Set<string>(source.disabledCategories ?? []);
  const disabledRegions = new Set<string>(
    (source.regions ?? []).filter((r) => !r.enabled).map((r) => r.id),
  );
  const regionNameById = new Map<string, string>(
    (source.regions ?? []).map((r) => [r.id, r.name]),
  );

  const activeCategories = CATEGORIES.filter((c) => !disabledCategories.has(c.id));
  const activeCategoryNamesUk = activeCategories.map((c) => c.plural).join(", ");
  const activeCategoryNamesRu = activeCategories
    .map((c) => CATEGORY_TRANSLATIONS[c.id]?.ru ?? c.plural)
    .join(", ");
  const activeCategoryNamesEn = activeCategories
    .map((c) => CATEGORY_TRANSLATIONS[c.id]?.en ?? c.plural)
    .join(", ");

  // -------------------------------------------------------------------------
  // 1. PUBLIC PAGES & VERIFIED PLATFORM INSTRUCTIONS / FAQ
  // -------------------------------------------------------------------------
  docs.push(
    {
      id: "page-about",
      sourceType: "page",
      priority: 1.15,
      title: {
        uk: "Що таке ROVVELA та як працює платформа",
        ru: "Что такое ROVVELA и как работает платформа",
        en: "What is ROVVELA and how the platform works",
      },
      answer: {
        uk: `ROVVELA — це інформаційна онлайн-платформа для пошуку та прямого бронювання приватного житла й місць відпочинку в Україні на інтерактивній карті.\nНа платформі доступні категорії: ${activeCategoryNamesUk}.\nROVVELA не стягує сервісних зборів із мандрівників і не приймає оплату за проживання — гість розраховується безпосередньо з власником житла.`,
        ru: `ROVVELA — это информационная онлайн-платформа для поиска и прямого бронирования частного жилья и мест отдыха в Украине на интерактивной карте.\nНа платформе доступны категории: ${activeCategoryNamesRu}.\nROVVELA не взимает сервисных сборов с путешественников и не принимает оплату за проживание — гость рассчитывается напрямую с владельцем жилья.`,
        en: `ROVVELA is an informational online platform for discovering and directly booking private accommodation and nature stays across Ukraine on an interactive map.\nAvailable categories include: ${activeCategoryNamesEn}.\nROVVELA charges no service fees to travelers and does not collect stay payments — guests settle payment directly with the property owner.`,
      },
      searchableText: `ROVVELA платформа подорожей Україною інтерактивна карта житло о нас про нас about platform ukraine direct booking ${activeCategoryNamesUk} ${activeCategoryNamesRu} ${activeCategoryNamesEn}`,
      keywords: [
        "що таке rovvela",
        "про нас",
        "про платформу",
        "як працює",
        "что такое rovvela",
        "о нас",
        "о платформе",
        "как работает",
        "what is rovvela",
        "about rovvela",
        "how it works",
        "карта",
        "map",
      ],
      url: "/about",
      sourceLabel: {
        uk: "Сторінка «Про ROVVELA»",
        ru: "Страница «О ROVVELA»",
        en: "About ROVVELA",
      },
      relatedLinks: [
        {
          url: "/",
          label: {
            uk: "Інтерактивна карта та каталог",
            ru: "Интерактивная карта и каталог",
            en: "Interactive Map & Catalog",
          },
          sourceType: "page",
        },
        {
          url: "/legal/terms",
          label: LEGAL_DOC_TRANSLATIONS["terms"]!.shortLabel,
          sourceType: "legal",
        },
      ],
    },
    {
      id: "page-contacts",
      sourceType: "page",
      priority: 1.25,
      title: {
        uk: "Контакти та служба підтримки ROVVELA",
        ru: "Контакты и служба поддержки ROVVELA",
        en: "ROVVELA Support & Contacts",
      },
      answer: {
        uk: `З питань роботи платформи, облікового запису, бронювань, розміщення оголошень або захисту персональних даних ви можете:\n• Написати на офіційну пошту підтримки: ${supportEmail}\n• Створити звернення (тікет) в особистому кабінеті у розділі «Підтримка».\nОрієнтовний час відповіді — у робочий час, до 1–2 робочих днів.`,
        ru: `По вопросам работы платформы, учётной записи, бронирований, размещения объявлений или защиты персональных данных вы можете:\n• Написать на официальную почту поддержки: ${supportEmail}\n• Создать обращение (тикет) в личном кабинете в разделе «Поддержка».\nОриентировочное время ответа — в рабочее время, до 1–2 рабочих дней.`,
        en: `For questions about the platform, your account, bookings, listing publication, or personal data protection, you can:\n• Email official support at: ${supportEmail}\n• Submit a support ticket in your personal cabinet under Support.\nEstimated response time is 1–2 business days during working hours.`,
      },
      searchableText: `контакти підтримка служба підтримки email пошта зв'язатися оператор тікет контакты поддержка почта связаться тикет support contact email helpdesk ${supportEmail}`,
      keywords: [
        "контакти",
        "підтримка",
        "служба підтримки",
        "пошта",
        "email",
        "написати",
        "зв'язатися",
        "тікет",
        "контакты",
        "поддержка",
        "служба поддержки",
        "почта",
        "написать",
        "связаться",
        "тикет",
        "contact",
        "contacts",
        "support",
        "help",
        "ticket",
        "operator",
        "оператор",
      ],
      url: "/contacts",
      sourceLabel: {
        uk: "Контакти та підтримка ROVVELA",
        ru: "Контакты и поддержка ROVVELA",
        en: "ROVVELA Contacts & Support",
      },
      relatedLinks: [
        {
          url: "/account/support",
          label: {
            uk: "Звернення у кабінеті мандрівника",
            ru: "Обращения в кабинете путешественника",
            en: "Traveler Support Tickets",
          },
          sourceType: "page",
        },
        {
          url: "/host/support",
          label: {
            uk: "Підтримка власників",
            ru: "Поддержка владельцев",
            en: "Host Support",
          },
          sourceType: "page",
        },
      ],
    },
    {
      id: "guide-booking-instant",
      sourceType: "guide",
      priority: 1.25,
      title: {
        uk: "Як оформити миттєве бронювання житла (Instant Booking)",
        ru: "Как оформить мгновенное бронирование жилья (Instant Booking)",
        en: "How to make an Instant Booking",
      },
      answer: {
        uk: "На ROVVELA діє миттєве підтвердження бронювання (Instant Booking):\n1. Оберіть житло на карті або в каталозі.\n2. Виберіть вільні дати заїзду й виїзду, кількість гостей і зручний спосіб прямої оплати власнику із переліку в оголошенні.\n3. Підтвердьте заявку — після перевірки доступності бронювання одразу отримує статус «Підтверджено», а дати миттєво блокуються в календарі об'єкта.\n4. Після підтвердження ви отримуєте сповіщення та доступ до чату з власником для узгодження деталей заселення.",
        ru: "На ROVVELA действует мгновенное подтверждение бронирования (Instant Booking):\n1. Выберите жильё на карте или в каталоге.\n2. Укажите свободные даты заезда и выезда, количество гостей и удобный способ прямой оплаты владельцу из списка в объявлении.\n3. Подтвердите заявку — после проверки доступности бронирование сразу получает статус «Подтверждено», а даты мгновенно блокируются в календаре объекта.\n4. После подтверждения обе стороны получают уведомления и доступ к чату для согласования деталей заселения.",
        en: "ROVVELA uses Instant Booking:\n1. Choose a property on the map or in the catalog.\n2. Select available check-in and check-out dates, number of guests, and your preferred direct payment method listed by the owner.\n3. Submit your booking — once availability is verified, it is immediately marked Confirmed and those dates are blocked on the listing calendar.\n4. Both sides receive notifications and can coordinate check-in details directly.",
      },
      searchableText:
        "як забронювати житло миттєве бронювання instant booking заїзд виїзд дати гості календар підтверджено как забронировать жилье мгновенное бронирование даты гости how to book reservation instant booking check-in check-out",
      keywords: [
        "бронювання",
        "забронювати",
        "миттєве бронювання",
        "як забронювати",
        "бронирование",
        "забронировать",
        "бронь",
        "мгновенное бронирование",
        "как забронировать",
        "booking",
        "book",
        "instant booking",
        "reservation",
        "reserve",
        "заселення",
        "заселение",
        "check-in",
      ],
      url: "/legal/booking-rules",
      sourceLabel: {
        uk: "Правила бронювання, скасування та проживання",
        ru: "Правила бронирования, отмены и проживания",
        en: "Booking, Cancellation & Stay Rules",
      },
      relatedLinks: [
        {
          url: "/",
          label: {
            uk: "Перейти до пошуку житла",
            ru: "Перейти к поиску жилья",
            en: "Browse Accommodations",
          },
          sourceType: "page",
        },
        {
          url: "/account/bookings",
          label: {
            uk: "Мої бронювання",
            ru: "Мои бронирования",
            en: "My Bookings",
          },
          sourceType: "page",
        },
      ],
    },
    {
      id: "guide-direct-payment",
      sourceType: "guide",
      priority: 1.3,
      title: {
        uk: "Як здійснюється оплата проживання на ROVVELA",
        ru: "Как проходит оплата проживания на ROVVELA",
        en: "How accommodation payment works on ROVVELA",
      },
      answer: {
        uk: "На ROVVELA діє модель прямих розрахунків за проживання:\n• Вартість проживання сплачується мандрівником безпосередньо власнику житла (готівкою при заселенні, переказом на картку / рахунок власника або іншим способом, погодженим між сторонами).\n• ROVVELA не приймає оплату за проживання, не утримує кошти мандрівників і не виступає платіжним посередником чи ескроу-агентом.\n• Платформа не стягує з мандрівника додаткових сервісних зборів поверх ціни, вказаної власником.",
        ru: "На ROVVELA действует модель прямых расчётов за проживание:\n• Стоимость проживания оплачивается путешественником напрямую владельцу жилья (наличными при заселении, переводом на карту / счёт владельца или другим способом по договорённости).\n• ROVVELA не принимает оплату за проживание, не удерживает средства путешественников и не выступает платёжным посредником или эскроу-агентом.\n• Платформа не взимает с путешественника дополнительных сервисных сборов сверх цены, указанной владельцем.",
        en: "ROVVELA operates on a direct-settlement model for stays:\n• Travelers pay the stay cost directly to the property owner (in cash upon check-in, via transfer to the owner's card/bank account, or another method agreed between guest and host).\n• ROVVELA does not collect stay payments, does not hold guest funds, and is not a payment intermediary or escrow agent.\n• Travelers pay no extra platform service fee on top of the price set by the owner.",
      },
      searchableText:
        "оплата проживання пряма оплата готівкою на картку власнику при заселенні без сервісних зборів ескроу оплата проживания наличными перевод на карту владельцу при заселении без сборов предоплата payment direct pay cash card service fee escrow",
      keywords: [
        "оплата",
        "оплатити",
        "заплатити",
        "готівкою",
        "карткою",
        "передплата",
        "застава",
        "сервісний збір",
        "оплатить",
        "заплатить",
        "наличными",
        "перевод",
        "предоплата",
        "залог",
        "сервисный сбор",
        "payment",
        "pay",
        "cash",
        "card",
        "deposit",
        "service fee",
      ],
      url: "/legal/booking-rules",
      sourceLabel: {
        uk: "Правила бронювання — розділ «Прямі розрахунки»",
        ru: "Правила бронирования — раздел «Прямые расчёты»",
        en: "Booking Rules — Direct Settlements",
      },
      relatedLinks: [
        {
          url: "/contacts",
          label: {
            uk: "Інформація про розрахунки та контакти",
            ru: "Информация о расчётах и контакты",
            en: "Settlement Info & Contacts",
          },
          sourceType: "page",
        },
        {
          url: "/legal/terms",
          label: LEGAL_DOC_TRANSLATIONS["terms"]!.shortLabel,
          sourceType: "legal",
        },
      ],
    },
    {
      id: "guide-cancellation",
      sourceType: "guide",
      priority: 1.3,
      title: {
        uk: "Правила скасування, зміни дат та повернення коштів",
        ru: "Правила отмены, изменения дат и возврата средств",
        en: "Cancellation, date changes & refund rules",
      },
      answer: {
        uk: "Скасування підтвердженого бронювання здійснюється самостійно через особистий кабінет («Мої бронювання») до моменту заїзду — дати одразу звільняються в календарі.\nНа ROVVELA власник вказує у картці об'єкта одну з трьох політик скасування:\n• Гнучка — безкоштовне скасування за 24 години до заїзду.\n• Помірна — безкоштовне скасування за 5 днів до заїзду.\n• Сувора — безкоштовне скасування за 14 днів до заїзду (або індивідуальні умови в оголошенні).\nОскільки ROVVELA не приймає оплату за проживання, питання повернення прямої передплати чи застави вирішуються безпосередньо між мандрівником і власником. Зміна дат або кількості гостей можлива за взаємною згодою сторін.",
        ru: "Отмена подтверждённого бронирования выполняется самостоятельно в личном кабинете («Мои бронирования») до момента заезда — даты сразу освобождаются в календаре.\nВ карточке объекта владелец указывает одну из трёх политик отмены:\n• Гибкая — бесплатная отмена за 24 часа до заезда.\n• Умеренная — бесплатная отмена за 5 дней до заезда.\n• Строгая — бесплатная отмена за 14 дней до заезда (или индивидуальные условия в объявлении).\nПоскольку ROVVELA не принимает оплату за проживание, возврат прямой предоплаты или залога решается напрямую между путешественником и владельцем. Изменение дат или количества гостей возможно по взаимному согласию сторон.",
        en: "You can cancel a confirmed booking directly in your personal cabinet (My Bookings) before check-in — the dates are immediately released on the calendar.\nEach listing specifies one of three cancellation policies set by the owner:\n• Flexible — free cancellation up to 24 hours before check-in.\n• Moderate — free cancellation up to 5 days before check-in.\n• Strict — free cancellation up to 14 days before check-in (or specific terms stated in the listing).\nBecause ROVVELA does not collect stay payments, any direct prepayment or deposit refund is settled directly between guest and owner. Date or guest count changes require mutual agreement.",
      },
      searchableText:
        "скасування бронювання скасувати змінити дати повернення коштів передплати гнучка помірна сувора політика скасування отмена бронирования отменить изменить даты возврат средств предоплаты гибкая умеренная строгая cancel booking cancellation refund change dates flexible moderate strict",
      keywords: [
        "скасування",
        "скасувати",
        "повернення",
        "змінити дати",
        "гнучка",
        "помірна",
        "сувора",
        "отмена",
        "отменить",
        "возврат",
        "изменить даты",
        "гибкая",
        "умеренная",
        "строгая",
        "cancel",
        "cancellation",
        "refund",
        "change dates",
        "reschedule",
      ],
      url: "/legal/booking-rules",
      sourceLabel: {
        uk: "Правила бронювання та скасування",
        ru: "Правила бронирования и отмены",
        en: "Booking & Cancellation Rules",
      },
      relatedLinks: [
        {
          url: "/account/bookings",
          label: {
            uk: "Мої бронювання (скасування в кабінеті)",
            ru: "Мои бронирования (отмена в кабинете)",
            en: "My Bookings",
          },
          sourceType: "page",
        },
      ],
    },
    {
      id: "guide-host-listing",
      sourceType: "guide",
      priority: 1.25,
      title: {
        uk: "Як стати власником і додати оголошення на ROVVELA",
        ru: "Как стать владельцем и добавить объявление на ROVVELA",
        en: "How to become a host and publish a listing",
      },
      answer: {
        uk: "Щоб розмістити житло на ROVVELA:\n1. Зареєструйтеся як власник житла на сторінці входу/реєстрації або активуйте кабінет власника у вже створеному акаунті.\n2. Прийміть Умови для власників житла та Політику комісії та взаєморозрахунків.\n3. Відкрийте «Додати оголошення» у кабінеті власника та заповніть майстер створення: категорію (квартира, будинок, котедж, хостел, глемпінг тощо), опис, локацію, фотографії, кількість місць, зручності, ціну, правила скасування та способи прямої оплати.\n4. Оголошення має містити достовірні дані й актуальні власні фото та може проходити перевірку (модерацію).",
        ru: "Чтобы разместить жильё на ROVVELA:\n1. Зарегистрируйтесь как владелец жилья на странице входа/регистрации или активируйте кабинет владельца в существующем аккаунте.\n2. Примите Условия для владельцев жилья и Политику комиссии и взаиморасчётов.\n3. Откройте «Добавить объявление» в кабинете владельца и заполните мастер создания: категорию (квартира, дом, коттедж, хостел, глэмпинг и др.), описание, локацию, фотографии, количество мест, удобства, цену, правила отмены и способы прямой оплаты.\n4. Объявление должно содержать достоверные данные и актуальные собственные фото и может проходить модерацию.",
        en: "To list your property on ROVVELA:\n1. Register as a host on the Login/Register page or activate the Host Cabinet from your existing account.\n2. Accept the Host Terms and the Commission & Settlement Policy.\n3. Open Add Listing in the Host Cabinet and complete the listing wizard: category (apartment, house, cottage, hostel, glamping, etc.), description, location, photos, capacity, amenities, pricing, cancellation policy, and direct payment methods.\n4. Listings must contain accurate information and real photos and may undergo moderation.",
      },
      searchableText:
        "як стати власником додати оголошення розмістити житло здати житло кабінет власника модерація как стать владельцем добавить объявление разместить сдать жилье кабинет владельца how to become host add listing publish property owner cabinet",
      keywords: [
        "власник",
        "стати власником",
        "додати оголошення",
        "розмістити житло",
        "здати житло",
        "кабінет власника",
        "владелец",
        "стать владельцем",
        "добавить объявление",
        "разместить жильё",
        "сдать жильё",
        "кабинет владельца",
        "host",
        "owner",
        "add listing",
        "list property",
        "publish listing",
      ],
      url: "/host/add",
      sourceLabel: {
        uk: "Додати оголошення (Кабінет власника)",
        ru: "Добавить объявление (Кабинет владельца)",
        en: "Add Listing (Host Cabinet)",
      },
      relatedLinks: [
        {
          url: "/legal/host-terms",
          label: LEGAL_DOC_TRANSLATIONS["host-terms"]!.shortLabel,
          sourceType: "legal",
        },
        {
          url: "/legal/commission-rules",
          label: LEGAL_DOC_TRANSLATIONS["commission-rules"]!.shortLabel,
          sourceType: "legal",
        },
        {
          url: "/login",
          urlSearch: { mode: "register", role: "host" },
          label: {
            uk: "Реєстрація власника",
            ru: "Регистрация владельца",
            en: "Host Registration",
          },
          sourceType: "page",
        },
      ],
    },
    {
      id: "guide-host-commission",
      sourceType: "guide",
      priority: 1.35,
      title: {
        uk: "Комісія ROVVELA для власників житла та порядок оплати",
        ru: "Комиссия ROVVELA для владельцев жилья и порядок оплаты",
        en: "ROVVELA host commission rate and payment rules",
      },
      answer: {
        uk: `Основні умови комісії ROVVELA (виключно для власників житла):\n• Базова глобальна ставка платформи зараз становить ${commissionPct}% від підтвердженої вартості проживання (можуть застосовуватися індивідуальні ставки для об'єкта, власника чи категорії; ставка фіксується при оформленні бронювання й не змінюється заднім числом).\n• Комісія нараховується лише після фактично завершеного проживання. Якщо бронювання скасовано до заїзду або зафіксовано неявку гостя (у межах ${confirmDays} днів), комісія становить 0 грн.\n• Комісія не стягується з мандрівника.\n• Стандартний строк сплати — ${dueDays} календарних днів. Власник може сплачувати окремі нарахування або кілька одразу пакетним (batch) платежем у розділі «Фінанси та комісії» із подальшою перевіркою адміністратором.`,
        ru: `Основные условия комиссии ROVVELA (исключительно для владельцев жилья):\n• Базовая глобальная ставка платформы сейчас составляет ${commissionPct}% от подтверждённой стоимости проживания (могут действовать индивидуальные ставки для объекта, владельца или категории; ставка фиксируется при оформлении бронирования и не меняется задним числом).\n• Комиссия начисляется только после фактически завершённого проживания. Если бронирование отменено до заезда или зафиксирована неявка гостя (в пределах ${confirmDays} дней), комиссия составляет 0 грн.\n• Комиссия не взимается с путешественника.\n• Стандартный срок оплаты — ${dueDays} календарных дней. Владелец может оплачивать отдельные начисления или несколько сразу пакетным (batch) платежом в разделе «Финансы и комиссии» с последующей проверкой администратором.`,
        en: `Key ROVVELA commission rules (for property owners only):\n• The current base platform rate is ${commissionPct}% of the confirmed stay amount (listing, host, or category overrides may apply; the rate is locked at booking creation and never changed retroactively).\n• Commission is accrued only after a completed stay. If a booking is cancelled before check-in or marked as a no-show (within ${confirmDays} days), the commission is 0 UAH.\n• Travelers are never charged this commission.\n• Standard payment term is ${dueDays} calendar days. Owners can pay entries individually or combine multiple entries in a batch payment under Host Finances & Commissions, verified by an administrator.`,
      },
      searchableText: `комісія власника ставка ${commissionPct}% коли нараховується пакетний платіж batch строк ${dueDays} днів неявка ${confirmDays} днів комісійні комиссия владельца ставка когда начисляется пакетный платёж срок неявка host commission rate fee batch payment due days no-show`,
      keywords: [
        "комісія",
        "ставка",
        "відсоток",
        "пакетний платіж",
        "batch",
        "неявка",
        "оплата комісії",
        "комиссия",
        "процент",
        "пакетный платёж",
        "оплата комиссии",
        "сколько стоит разместить",
        "скільки коштує розмістити",
        "commission",
        "fee",
        "percentage",
        "rate",
        "batch payment",
        "no-show",
      ],
      url: "/legal/commission-rules",
      sourceLabel: {
        uk: "Політика комісії та взаєморозрахунків",
        ru: "Политика комиссии и взаиморасчётов",
        en: "Commission & Settlement Policy",
      },
      relatedLinks: [
        {
          url: "/host/commissions",
          label: {
            uk: "Розділ «Комісії» у кабінеті власника",
            ru: "Раздел «Комиссии» в кабинете владельца",
            en: "Host Commissions",
          },
          sourceType: "page",
        },
        {
          url: "/legal/host-terms",
          label: LEGAL_DOC_TRANSLATIONS["host-terms"]!.shortLabel,
          sourceType: "legal",
        },
      ],
    },
    {
      id: "guide-ical-calendar",
      sourceType: "guide",
      priority: 1.25,
      title: {
        uk: "Синхронізація календаря доступності (iCal) з Airbnb, Booking.com та іншими сервісами",
        ru: "Синхронизация календаря доступности (iCal) с Airbnb, Booking.com и другими сервисами",
        en: "Calendar availability sync (iCal) with Airbnb, Booking.com & external platforms",
      },
      answer: {
        uk: "У кабінеті власника (розділ «Календар») підтримується синхронізація доступності дат у форматі iCal:\n• Ви можете імпортувати посилання на календарі з Airbnb, Booking.com та інших сервісів, а також експортувати календар ROVVELA.\n• Календар об'єкта автоматично поєднує підтверджені бронювання ROVVELA, ручні блокування власника та імпортовані зайняті дати iCal.\n• Зверніть увагу: оновлення зовнішніх календарів залежить від частоти сторонніх сервісів, тому можлива невелика технічна затримка — перевіряйте журнал конфліктів у кабінеті власника.",
        ru: "В кабинете владельца (раздел «Календарь») поддерживается синхронизация доступности дат в формате iCal:\n• Вы можете импортировать ссылки на календари из Airbnb, Booking.com и других платформ, а также экспортировать календарь ROVVELA.\n• Календарь объекта автоматически объединяет подтверждённые бронирования ROVVELA, ручные блокировки владельца и импортированные занятые даты iCal.\n• Учитывайте, что обновление внешних календарей зависит от частоты сторонних сервисов, поэтому возможна небольшая техническая задержка — проверяйте журнал конфликтов в кабинете владельца.",
        en: "The Host Cabinet (Calendar section) supports availability synchronization via iCal:\n• You can import calendar feed URLs from Airbnb, Booking.com, and other platforms, as well as export your ROVVELA calendar.\n• Each listing calendar combines confirmed ROVVELA bookings, manual owner blocks, and imported iCal busy dates.\n• Because external sync depends on third-party refresh intervals, minor delays are possible — check the conflict log in your Host Cabinet.",
      },
      searchableText:
        "синхронізація календаря ical airbnb booking.com блокування дат зайняті дати подвійне бронювання синхронизация календаря блокировка дат двойное бронирование calendar sync ical double booking availability",
      keywords: [
        "ical",
        "календар",
        "календарь",
        "calendar",
        "синхронізація",
        "синхронизация",
        "sync",
        "airbnb",
        "booking.com",
        "подвійне бронювання",
        "двойное бронирование",
        "double booking",
        "заблокувати дати",
        "заблокировать даты",
      ],
      url: "/host/calendar",
      sourceLabel: {
        uk: "Календар та iCal (Кабінет власника)",
        ru: "Календарь и iCal (Кабинет владельца)",
        en: "Host Calendar & iCal",
      },
      relatedLinks: [
        {
          url: "/legal/booking-rules",
          label: LEGAL_DOC_TRANSLATIONS["booking-rules"]!.shortLabel,
          sourceType: "legal",
        },
        {
          url: "/legal/host-terms",
          label: LEGAL_DOC_TRANSLATIONS["host-terms"]!.shortLabel,
          sourceType: "legal",
        },
      ],
    },
    {
      id: "guide-auth-login",
      sourceType: "guide",
      priority: 1.2,
      title: {
        uk: "Вхід, реєстрація, авторизація через Google та відновлення пароля",
        ru: "Вход, регистрация, авторизация через Google и восстановление пароля",
        en: "Sign in, registration, Google login & password reset",
      },
      answer: {
        uk: "На сторінці входу ROVVELA (/login) доступні:\n• Реєстрація або вхід за електронною поштою та паролем (для реєстрації потрібне підтвердження email і прийняття Умов використання та Політики конфіденційності).\n• Швидкий вхід через обліковий запис Google.\n• Вибір ролі під час реєстрації: «Мандрівник» або «Власник житла».\n• Відновлення пароля через кнопку «Забули пароль?» — на вашу пошту надійде лист із посиланням для встановлення нового пароля.",
        ru: "На странице входа ROVVELA (/login) доступны:\n• Регистрация или вход по электронной почте и паролю (при регистрации требуется подтверждение email и принятие Условий использования и Политики конфиденциальности).\n• Быстрый вход через аккаунт Google.\n• Выбор роли при регистрации: «Путешественник» или «Владелец жилья».\n• Восстановление пароля через кнопку «Забыли пароль?» — на почту придёт письмо со ссылкой для установки нового пароля.",
        en: "On the ROVVELA login page (/login), you can:\n• Register or sign in with email and password (registration requires email confirmation and acceptance of the Terms of Use and Privacy Policy).\n• Sign in quickly using Google.\n• Choose your role during sign-up: Traveler or Property Owner (Host).\n• Reset a forgotten password via the Forgot Password link — an email will be sent with a link to set a new password.",
      },
      searchableText:
        "вхід реєстрація акаунт гугл google пароль забули пароль відновити скинути підтвердження пошти вход регистрация аккаунт забыли пароль восстановить сбросить подтверждение почты login sign in register google oauth password reset forgot password",
      keywords: [
        "вхід",
        "увійти",
        "реєстрація",
        "зареєструватися",
        "пароль",
        "забули пароль",
        "відновити пароль",
        "google",
        "вход",
        "войти",
        "регистрация",
        "зарегистрироваться",
        "забыл пароль",
        "восстановить пароль",
        "сбросить пароль",
        "login",
        "sign in",
        "register",
        "sign up",
        "password",
        "forgot password",
        "reset password",
      ],
      url: "/login",
      sourceLabel: {
        uk: "Сторінка входу та реєстрації",
        ru: "Страница входа и регистрации",
        en: "Sign In & Registration",
      },
      relatedLinks: [
        {
          url: "/legal/terms",
          label: LEGAL_DOC_TRANSLATIONS["terms"]!.shortLabel,
          sourceType: "legal",
        },
        {
          url: "/legal/privacy",
          label: LEGAL_DOC_TRANSLATIONS["privacy"]!.shortLabel,
          sourceType: "legal",
        },
      ],
    },
    {
      id: "guide-pwa-install",
      sourceType: "guide",
      priority: 1.15,
      title: {
        uk: "Як встановити мобільний додаток ROVVELA (PWA) на телефон",
        ru: "Как установить мобильное приложение ROVVELA (PWA) на телефон",
        en: "How to install the ROVVELA mobile app (PWA)",
      },
      answer: {
        uk: "ROVVELA працює як прогресивний вебзастосунок (PWA), який можна встановити прямо з мобільного браузера без App Store чи Google Play:\n• На телефоні натисніть кнопку «Додаток» у верхній панелі сайту.\n• На Android відкриється системне вікно встановлення в один дотик.\n• На iPhone (Safari) відкриється коротка інструкція: натисніть «Поділитися» → «На екран Домой».\n• Після встановлення кнопка «Додаток» автоматично приховується.",
        ru: "ROVVELA работает как прогрессивное веб-приложение (PWA), которое можно установить прямо из мобильного браузера без App Store и Google Play:\n• На телефоне нажмите кнопку «Додаток» / «Приложение» в верхней панели сайта.\n• На Android откроется стандартное системное окно установки в одно касание.\n• На iPhone (Safari) откроется короткая инструкция: нажмите «Поделиться» → «На экран Домой».\n• После установки кнопка автоматически скрывается.",
        en: "ROVVELA is a Progressive Web App (PWA) you can install directly from your mobile browser without App Store or Google Play:\n• On your phone, tap the App install button in the top bar.\n• On Android, the native one-tap install dialog opens automatically.\n• On iPhone (Safari), a concise guide opens: tap Share → Add to Home Screen.\n• Once installed, the install button hides automatically.",
      },
      searchableText:
        "встановити додаток pwa мобільний застосунок android iphone safari на екран домой установить приложение мобильное на телефон скачать install app pwa mobile homescreen",
      keywords: [
        "додаток",
        "застосунок",
        "встановити",
        "pwa",
        "приложение",
        "установить",
        "скачать",
        "android",
        "iphone",
        "ios",
        "safari",
        "app",
        "install",
        "mobile app",
      ],
      url: "/",
      sourceLabel: {
        uk: "Головна сторінка ROVVELA",
        ru: "Главная страница ROVVELA",
        en: "ROVVELA Home",
      },
    },
    {
      id: "guide-disputes-no-show",
      sourceType: "faq",
      priority: 1.15,
      title: {
        uk: "Спори між гостем і власником, неявка гостя та перевірка статусу проживання",
        ru: "Споры между гостем и владельцем, неявка гостя и проверка статуса проживания",
        en: "Guest-host disputes, no-shows & stay status verification",
      },
      answer: {
        uk: `• ROVVELA є інформаційною онлайн-платформою і не виступає медіатором чи арбітром у фінансових, договірних або побутових спорах між мандрівником і власником.\n• Після часу виїзду нескасоване бронювання автоматично переходить у статус завершеного проживання. Якщо заїзд не відбувся (неявка гостя), власник може зафіксувати це в кабінеті протягом ${confirmDays} днів — тоді комісія становитиме 0 грн.\n• Якщо статус проживання в кабінеті відображається некоректно або виникло порушення правил платформи, повідомте службу підтримки на ${supportEmail}.`,
        ru: `• ROVVELA является информационной онлайн-платформой и не выступает медиатором или арбитром в финансовых, договорных или бытовых спорах между путешественником и владельцем.\n• После расчётного времени выезда неотменённое бронирование автоматически переходит в статус завершённого проживания. Если заезд не состоялся (неявка гостя), владелец может отметить это в кабинете в течение ${confirmDays} дней — комиссия в таком случае составит 0 грн.\n• Если статус проживания отображается некорректно или нарушены правила платформы, напишите в поддержку на ${supportEmail}.`,
        en: `• ROVVELA is an informational online platform and does not act as a mediator or arbitrator in financial, contractual, or stay disputes between travelers and hosts.\n• After checkout time, an uncancelled booking transitions automatically to completed stay status. If a guest did not arrive (no-show), the owner can report it within ${confirmDays} days so that commission is set to 0 UAH.\n• If a stay status is recorded inaccurately or platform rules were violated, please contact support at ${supportEmail}.`,
      },
      searchableText: `спір спори конфлікт скарга неявка гість не приїхав статус проживання ${confirmDays} днів спор споры конфликт жалоба неявка гость не приехал dispute complaint no-show stay status`,
      keywords: [
        "спір",
        "спори",
        "скарга",
        "конфлікт",
        "неявка",
        "не приїхав",
        "спор",
        "споры",
        "жалоба",
        "конфликт",
        "не приехал",
        "dispute",
        "complaint",
        "no-show",
        "no show",
      ],
      url: "/legal/booking-rules",
      sourceLabel: {
        uk: "Правила бронювання та проживання",
        ru: "Правила бронирования и проживания",
        en: "Booking & Stay Rules",
      },
      relatedLinks: [
        {
          url: "/legal/terms",
          label: LEGAL_DOC_TRANSLATIONS["terms"]!.shortLabel,
          sourceType: "legal",
        },
        {
          url: "/contacts",
          label: {
            uk: "Контакти служби підтримки",
            ru: "Контакты службы поддержки",
            en: "Support Contacts",
          },
          sourceType: "page",
        },
      ],
    },
    {
      id: "guide-privacy-delete-account",
      sourceType: "faq",
      priority: 1.15,
      title: {
        uk: "Персональні дані, Cookie та видалення облікового запису",
        ru: "Персональные данные, Cookie и удаление учётной записи",
        en: "Personal data, Cookies & account deletion",
      },
      answer: {
        uk: `• Обробка персональних даних здійснюється відповідно до Політики конфіденційності ROVVELA.\n• Ви можете будь-коли налаштувати категорії Cookie (необхідні, функціональні, аналітика) — рекламні трекери на ROVVELA не використовуються.\n• Ви можете припинити користування платформою та ініціювати видалення облікового запису після завершення активних бронювань і (для власників) виконання наявних комісійних зобов'язань, або звернутися на ${supportEmail}.`,
        ru: `• Обработка персональных данных регулируется Политикой конфиденциальности ROVVELA.\n• Вы можете в любой момент изменить настройки файлов Cookie (обязательные, функциональные, аналитика) — рекламные трекеры на ROVVELA не используются.\n• Вы можете прекратить использование платформы и инициировать удаление аккаунта после завершения активных бронирований и (для владельцев) выполнения комиссионных обязательств, либо написать на ${supportEmail}.`,
        en: `• Personal data processing is governed by the ROVVELA Privacy Policy.\n• You can adjust Cookie preferences (strictly necessary, functional, analytics) at any time — ROVVELA does not use advertising trackers.\n• You may stop using the platform and request account deletion once active bookings are completed and (for hosts) any accrued commission obligations are settled, or contact ${supportEmail}.`,
      },
      searchableText: `персональні дані політика конфіденційності cookie кукі видалити акаунт видалення профілю персональные данные политика конфиденциальности куки удалить аккаунт удаление профиля privacy personal data cookies delete account gdpr ${supportEmail}`,
      keywords: [
        "конфіденційність",
        "персональні дані",
        "видалити акаунт",
        "cookie",
        "кукі",
        "конфиденциальность",
        "персональные данные",
        "удалить аккаунт",
        "куки",
        "privacy",
        "personal data",
        "delete account",
        "cookies",
      ],
      url: "/legal/privacy",
      sourceLabel: {
        uk: "Політика конфіденційності",
        ru: "Политика конфиденциальности",
        en: "Privacy Policy",
      },
      relatedLinks: [
        {
          url: "/legal/cookies",
          label: LEGAL_DOC_TRANSLATIONS["cookies"]!.shortLabel,
          sourceType: "legal",
        },
        {
          url: "/contacts",
          label: {
            uk: "Контакти служби підтримки",
            ru: "Контакты службы поддержки",
            en: "Support Contacts",
          },
          sourceType: "page",
        },
      ],
    },
    {
      id: "guide-host-taxes",
      sourceType: "faq",
      priority: 1.1,
      title: {
        uk: "Податки, ФОП і туристичний збір для власників житла",
        ru: "Налоги, ФЛП и туристический сбор для владельцев жилья",
        en: "Taxes and tourist tax for property owners",
      },
      answer: {
        uk: "Відповідно до Умов для власників житла (розділ 7), власник діє як незалежний суб'єкт і самостійно відповідає за реєстрацію підприємницької діяльності (ФОП/юрособа, коли це вимагається законом), декларування доходів, сплату податків і місцевого туристичного збору (ст. 268 ПКУ). ROVVELA не є податковим агентом власника щодо доходів від надання житла.",
        ru: "Согласно Условиям для владельцев жилья (раздел 7), владелец действует как независимый субъект и самостоятельно отвечает за регистрацию предпринимательской деятельности (ФЛП/юрлицо, когда этого требует закон), декларирование доходов, уплату налогов и местного туристического сбора (ст. 268 НКУ). ROVVELA не является налоговым агентом владельца по доходам от сдачи жилья.",
        en: "Under the Host Terms (Section 7), each property owner acts independently and is solely responsible for business registration where required by law, income reporting, taxes, and local tourist tax. ROVVELA is not a tax agent for hosts' accommodation income.",
      },
      searchableText:
        "податки фоп туристичний збір податковий агент пку налоги флп туристический сбор налоговый агент taxes tourist tax host tax",
      keywords: [
        "податки",
        "фоп",
        "туристичний збір",
        "податковий агент",
        "налоги",
        "флп",
        "ип",
        "туристический сбор",
        "tax",
        "taxes",
        "tourist tax",
      ],
      url: "/legal/host-terms",
      sourceLabel: {
        uk: "Умови для власників житла (розділ 7)",
        ru: "Условия для владельцев жилья (раздел 7)",
        en: "Host Terms (Section 7)",
      },
    },
  );

  // -------------------------------------------------------------------------
  // 2. LIVE LEGAL DOCUMENTS (PARSED BY SECTION FROM SUPABASE / STORE)
  // -------------------------------------------------------------------------
  const legalList = getLegalDocList([...source.legalDocs]);
  for (const doc of legalList) {
    const interpolated = interpolateOperatorRequisites(doc.content, source.settings);
    const parsed = parseLegalDocumentContent(interpolated);
    const meta = LEGAL_DOC_TRANSLATIONS[doc.slug];
    const docUrl = `/legal/${doc.slug}`;

    // Summary entry for the entire legal document
    docs.push({
      id: `legal-doc-${doc.slug}`,
      sourceType: "legal",
      priority: 1.0,
      title: meta?.title ?? { uk: doc.title, ru: doc.title, en: doc.title },
      answer: {
        uk: `${doc.title} (версія ${doc.version}):\n${doc.summary}`,
        ru: `${meta?.title.ru ?? doc.title} (версия ${doc.version}):\n${doc.summary}`,
        en: `${meta?.title.en ?? doc.title} (version ${doc.version}):\n${doc.summary}`,
      },
      searchableText: `${doc.title} ${doc.summary} ${stripMarkdownFormatting(interpolated).slice(0, 1400)}`,
      keywords: [...(meta?.keywords ?? []), doc.slug, doc.shortTitle ?? doc.title],
      url: docUrl,
      sourceLabel: meta?.shortLabel ?? { uk: doc.title, ru: doc.title, en: doc.title },
      updatedAt: doc.updatedAt,
    });

    // Granular section entries so specific legal questions return the exact verified clause
    for (const section of parsed.sections) {
      const sectionBody = section.blocks
        .flatMap((b) => b.items)
        .join("\n")
        .trim();
      if (!sectionBody) continue;
      const excerpt = summarizeText(sectionBody, 480);

      docs.push({
        id: `legal-${doc.slug}-${section.id}`,
        sourceType: "legal",
        priority: 0.95,
        title: {
          uk: `${doc.shortTitle ?? doc.title} — ${section.heading}`,
          ru: `${meta?.shortLabel.ru ?? doc.title} — ${section.heading}`,
          en: `${meta?.shortLabel.en ?? doc.title} — ${section.heading}`,
        },
        answer: {
          uk: `${section.heading}\n${excerpt}`,
          ru: `${section.heading} (из официального документа ROVVELA):\n${excerpt}`,
          en: `${section.heading} (from official ROVVELA legal document):\n${excerpt}`,
        },
        searchableText: `${doc.title} ${section.heading} ${sectionBody}`,
        keywords: [...(meta?.keywords ?? []), section.heading],
        url: docUrl,
        sourceLabel: {
          uk: `${doc.shortTitle ?? doc.title}: ${section.heading}`,
          ru: `${meta?.shortLabel.ru ?? doc.title}: ${section.heading}`,
          en: `${meta?.shortLabel.en ?? doc.title}: ${section.heading}`,
        },
        updatedAt: doc.updatedAt,
      });
    }
  }

  // -------------------------------------------------------------------------
  // 3. ACTIVE ACCOMMODATION CATEGORIES (RESPECTING ADMIN TOGGLES)
  // -------------------------------------------------------------------------
  for (const cat of activeCategories) {
    const tr = CATEGORY_TRANSLATIONS[cat.id];
    const amenityText = cat.amenities
      .slice(0, 10)
      .map((a) => AMENITY_LABELS[a] ?? a)
      .join(", ");
    const featuresText = cat.features.join(", ");

    docs.push({
      id: `category-${cat.id}`,
      sourceType: "category",
      priority: 1.05,
      title: {
        uk: `Категорія розміщення: ${cat.plural}`,
        ru: `Категория размещения: ${tr?.ru ?? cat.plural}`,
        en: `Accommodation category: ${tr?.en ?? cat.plural}`,
      },
      answer: {
        uk: `${cat.plural} на ROVVELA — ${cat.hint.toLowerCase()} (одиниця бронювання: ${cat.unit}).\nТипові особливості: ${featuresText}.\nДоступні зручності для фільтрації: ${amenityText}.`,
        ru: `${tr?.ru ?? cat.plural} на ROVVELA — категория размещения (${cat.hint}; единица бронирования: ${cat.unit}).\nДоступна в поиске на карте и при создании объявлений владельцами.\nОсновные удобства: ${amenityText}.`,
        en: `${tr?.en ?? cat.plural} on ROVVELA — available in search filters on the map and for host listings.\nBooking unit: ${cat.unit}. Typical features: ${featuresText}.`,
      },
      searchableText: `${cat.label} ${cat.plural} ${cat.hint} ${featuresText} ${amenityText} ${tr?.ru ?? ""} ${tr?.en ?? ""} ${tr?.synonyms.join(" ") ?? ""}`,
      keywords: [cat.id, cat.label, cat.plural, ...(tr?.synonyms ?? [])],
      url: "/",
      urlSearch: { category: cat.id },
      sourceLabel: {
        uk: `Дивитися категорію «${cat.plural}»`,
        ru: `Смотреть категорию «${tr?.ru ?? cat.plural}»`,
        en: `Browse ${tr?.en ?? cat.plural}`,
      },
      relatedLinks: [
        {
          url: "/about",
          label: {
            uk: "Усі категорії на ROVVELA",
            ru: "Все категории на ROVVELA",
            en: "All categories on ROVVELA",
          },
          sourceType: "page",
        },
      ],
    });
  }

  // -------------------------------------------------------------------------
  // 4. PUBLISHED PUBLIC LISTINGS ONLY (STRICTLY FILTERED, ZERO PRIVATE FIELDS)
  // -------------------------------------------------------------------------
  const visibleListings = (source.listings ?? []).filter((l) =>
    isVisibleToTravelers(l, [...disabledCategories], [...disabledRegions], false, false),
  );

  for (const listing of visibleListings) {
    const catDef = CATEGORY_MAP[listing.category];
    const catTr = CATEGORY_TRANSLATIONS[listing.category];
    const regionName = regionNameById.get(listing.region) ?? "";
    const amenityLabels = (listing.amenities ?? [])
      .map((a) => AMENITY_LABELS[a] ?? a)
      .filter(Boolean);
    const features = (listing.features ?? []).filter(Boolean);
    const cancellationInfo = CANCELLATION[listing.cancellation];
    const paymentLabels = (listing.acceptedPaymentMethods ?? [])
      .map((m) => DIRECT_PAYMENT_METHOD_LABELS[m])
      .filter(Boolean);

    const locationStr = [listing.city, regionName].filter(Boolean).join(", ");
    const priceStr = `${listing.price} ${listing.currency} / ${catDef?.unit ?? "ніч"}`;
    const descExcerpt = listing.description
      ? summarizeText(listing.description, 260)
      : "";

    const ukParts = [
      `${listing.title} (${catDef?.label ?? listing.category}${locationStr ? `, ${locationStr}` : ""})`,
      `Ціна: ${priceStr} · До ${listing.guests || listing.sleeps} гостей · Мін. ночей: ${listing.minNights || 1}`,
      `Заїзд з ${listing.checkIn || "14:00"}, виїзд до ${listing.checkOut || "12:00"} · Скасування: ${cancellationInfo?.label ?? listing.cancellation}`,
    ];
    if (paymentLabels.length > 0) {
      ukParts.push(`Пряма оплата: ${paymentLabels.join(", ")}`);
    }
    if (descExcerpt) {
      ukParts.push(descExcerpt);
    }

    const ruParts = [
      `${listing.title} (${catTr?.ru ?? catDef?.label ?? listing.category}${locationStr ? `, ${locationStr}` : ""})`,
      `Цена: ${priceStr} · До ${listing.guests || listing.sleeps} гостей · Мин. ночей: ${listing.minNights || 1}`,
      `Заезд с ${listing.checkIn || "14:00"}, выезд до ${listing.checkOut || "12:00"}`,
    ];
    if (descExcerpt) {
      ruParts.push(descExcerpt);
    }

    const enParts = [
      `${listing.title} (${catTr?.en ?? listing.category}${locationStr ? `, ${locationStr}` : ""})`,
      `Price: ${priceStr} · Up to ${listing.guests || listing.sleeps} guests · Min nights: ${listing.minNights || 1}`,
      `Check-in from ${listing.checkIn || "14:00"}, check-out until ${listing.checkOut || "12:00"}`,
    ];
    if (descExcerpt) {
      enParts.push(descExcerpt);
    }

    docs.push({
      id: `listing-${listing.id}`,
      sourceType: "listing",
      priority: 1.0,
      title: {
        uk: listing.title,
        ru: listing.title,
        en: listing.title,
      },
      answer: {
        uk: ukParts.join("\n"),
        ru: ruParts.join("\n"),
        en: enParts.join("\n"),
      },
      searchableText: [
        listing.title,
        listing.description,
        listing.city,
        regionName,
        catDef?.label,
        catDef?.plural,
        catTr?.ru,
        catTr?.en,
        ...amenityLabels,
        ...features,
        ...paymentLabels,
      ]
        .filter(Boolean)
        .join(" "),
      keywords: [
        listing.city,
        regionName,
        listing.category,
        ...(catTr?.synonyms ?? []),
        ...amenityLabels.slice(0, 8),
      ].filter(Boolean),
      url: `/listing/${listing.id}`,
      sourceLabel: {
        uk: `Оголошення: ${listing.title}`,
        ru: `Объявление: ${listing.title}`,
        en: `Listing: ${listing.title}`,
      },
      updatedAt: listing.updatedAt,
    });
  }

  return docs;
}
