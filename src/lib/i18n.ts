import { useSyncExternalStore } from "react";

export type Locale = "uk" | "ru" | "en";

export const LOCALE_STORAGE_KEY = "rovvela_locale";

export const SUPPORTED_LOCALES: { code: Locale; short: string; label: string }[] = [
  { code: "uk", short: "UK", label: "Українська" },
  { code: "ru", short: "RU", label: "Русский" },
  { code: "en", short: "EN", label: "English" },
];

const listeners = new Set<() => void>();

function normalizeLocale(raw: string | null | undefined): Locale {
  if (!raw) return "uk";
  const lower = raw.trim().toLowerCase();
  if (lower.startsWith("ru")) return "ru";
  if (lower.startsWith("en")) return "en";
  return "uk";
}

function readStoredLocale(): Locale {
  if (typeof window === "undefined") return "uk";
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved) return normalizeLocale(saved);
  } catch {
    // ignore storage errors
  }
  return "uk";
}

let currentLocale: Locale = readStoredLocale();

function syncDocumentLang(locale: Locale) {
  if (typeof document !== "undefined") {
    document.documentElement.lang = locale;
  }
}

syncDocumentLang(currentLocale);

export function getLocale(): Locale {
  return currentLocale;
}

export function setLocale(next: Locale): void {
  const normalized = normalizeLocale(next);
  if (normalized === currentLocale) {
    syncDocumentLang(normalized);
    return;
  }
  currentLocale = normalized;
  syncDocumentLang(normalized);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, normalized);
    } catch {
      // ignore storage errors
    }
  }
  for (const fn of listeners) fn();
}

function subscribeLocale(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export const DICT = {
  uk: {
    // Common & Brand
    "brand.tagline": "Приватне житло України без переплат",
    "common.save": "Зберегти",
    "common.cancel": "Скасувати",
    "common.close": "Закрити",
    "common.copy": "Копіювати",
    "common.copied": "Скопійовано",
    "common.apply": "Застосувати",
    "common.search": "Пошук",
    "common.loading": "Завантаження…",
    "common.backHome": "На головну",
    "common.exportCsv": "Експорт CSV",
    "common.yes": "Так",
    "common.no": "Ні",
    "common.language": "Мова інтерфейсу",
    "common.menu": "Меню",
    "common.openMenu": "Відкрити меню",
    "common.closeMenu": "Закрити меню",
    "common.all": "Усі",
    "common.send": "Надіслати",
    "common.refresh": "Оновити",

    // Public Navigation & Shell
    "nav.catalog": "Каталог",
    "nav.map": "Карта",
    "nav.bookings": "Мої бронювання",
    "nav.hostCabinet": "Кабінет власника",
    "nav.addListing": "Додати житло",
    "nav.admin": "Адмін",
    "nav.adminPanel": "Адмін-панель",
    "nav.login": "Увійти",
    "nav.logout": "Вийти",
    "nav.register": "Зареєструватися",
    "nav.toMap": "На карту житла",
    "nav.searchMap": "Пошук житла",

    // RoleMenu
    "roleMenu.traveler": "Подорожі та профіль",
    "roleMenu.myBookings": "Мої бронювання",
    "roleMenu.favorites": "Обране",
    "roleMenu.messages": "Повідомлення",
    "roleMenu.notifications": "Сповіщення",
    "roleMenu.profile": "Мій профіль",
    "roleMenu.cabinets": "Кабінети",
    "roleMenu.becomeHost": "Стати власником",
    "roleMenu.becomeHostFull": "Стати власником / Здавати житло",
    "roleMenu.hostTitle": "Кабінет власника",
    "roleMenu.hostSettlements": "Взаєморозрахунки",
    "roleMenu.adminTitle": "Адмін-панель",
    "roleMenu.installApp": "Встановити застосунок",
    "roleMenu.account": "Акаунт",
    "roleMenu.roleAdmin": "Адміністратор",
    "roleMenu.roleHost": "Власник",
    "roleMenu.roleTraveler": "Мандрівник",

    // Homepage & Search
    "home.heroTitle": "Знайдіть своє житло по всій Україні",
    "home.heroSubtitle": "Пряме бронювання у перевірених власників. Оплата за проживання напряму власнику без прихованих зборів.",
    "home.where": "Куди?",
    "home.wherePlaceholder": "Місто, область або курорт…",
    "home.checkin": "Заїзд",
    "home.checkout": "Виїзд",
    "home.guests": "Гості",
    "home.find": "Знайти",
    "home.filters": "Фільтри",
    "home.showMap": "Карта",
    "home.showList": "Список",
    "home.perNight": "/ ніч",
    "home.emptyTitle": "За цими параметрами житла не знайдено",
    "home.emptySubtitle": "Спробуйте змінити дати, місто або скинути фільтри.",
    "home.resetFilters": "Скинути фільтри",

    // Traveler Cabinet
    "traveler.nav.bookings": "Бронювання",
    "traveler.nav.favorites": "Обране",
    "traveler.nav.messages": "Повідомлення",
    "traveler.nav.chatsShort": "Чати",
    "traveler.nav.profile": "Профіль",
    "traveler.nav.search": "Пошук",
    "traveler.profile.title": "Мій профіль",
    "traveler.profile.subtitle": "Особисті дані, безпека акаунту та сповіщення.",

    // Host Cabinet
    "host.nav.overview": "Огляд",
    "host.nav.listings": "Об'єкти",
    "host.nav.calendar": "Календар",
    "host.nav.bookings": "Бронювання",
    "host.nav.bookingsShort": "Броні",
    "host.nav.settlements": "Взаєморозрахунки",
    "host.nav.settlementsShort": "Комісії",
    "host.addListing": "Додати об'єкт",

    // Host Settlements
    "settlements.host.title": "Взаєморозрахунки",
    "settlements.host.settingsTitle": "Налаштування власника",
    "settlements.host.tabFinance": "Взаєморозрахунки",
    "settlements.host.tabSettings": "Налаштування",
    "settlements.host.rateInfo": "Ваша ставка комісії: {rate}% ({rateType}) · Термін сплати: {days} дн. після завершення проживання.",
    "settlements.host.rateIndividual": "індивідуальна умова",
    "settlements.host.rateGlobal": "базова ставка платформи",
    "settlements.host.kpiTurnover": "Завершений оборот",
    "settlements.host.kpiTrips": "Поїздок: {count}",
    "settlements.host.kpiAccrued": "Нараховано комісії",
    "settlements.host.kpiAccruals": "Нарахувань: {count}",
    "settlements.host.kpiPaid": "Сплачено",
    "settlements.host.kpiPayments": "Підтверджених оплат: {count}",
    "settlements.host.kpiDebt": "До сплати",
    "settlements.host.overdue": "Прострочено: {amount}",
    "settlements.host.dueBy": "Сплатити до {date}",
    "settlements.host.settled": "Усе врегульовано",
    "settlements.host.modelNote": "Гості оплачують проживання напряму власнику. Комісія ROVVELAA нараховується лише після фактичного проживання та взаємного підтвердження завершення бронювання. Платформа не приймає оплату за проживання гостей і не зберігає дані банківських карток.",
    "settlements.host.requisitesTitle": "Реквізити ROVVELAA для сплати комісії",
    "settlements.host.requisitesMissing": "Банківські реквізити платформи ще налаштовуються адміністратором. Ви все одно можете надіслати підтвердження оплати або звернутися в підтримку.",
    "settlements.host.iban": "IBAN рахунок",
    "settlements.host.bankName": "Банк",
    "settlements.host.mfo": "МФО",
    "settlements.host.recipient": "Отримувач",
    "settlements.host.edrpou": "ЄДРПОУ / РНОКПП",
    "settlements.host.purpose": "Призначення платежу",
    "settlements.host.payCommission": "Оплатити комісію",
    "settlements.host.payOnlineLink": "Перейти до безпечної оплати",
    "settlements.host.payDrawerTitle": "Оплата комісії за бронюванням {bookingId}",
    "settlements.host.payMethodBank": "Банківський переказ (IBAN)",
    "settlements.host.payMethodOnline": "Онлайн-оплата (зовнішній сервіс)",
    "settlements.host.payAmount": "Сума переказу (макс. {max} UAH)",
    "settlements.host.payDate": "Дата оплати",
    "settlements.host.payRef": "Номер платіжки / референс *",
    "settlements.host.payNote": "Коментар (необов'язково)",
    "settlements.host.submitClaim": "Підтвердити оплату",
    "settlements.host.claimSubmitted": "Підтвердження оплати надіслано адміністратору на перевірку",
    "settlements.host.claimsTitle": "Мої заявки на підтвердження оплати ({count})",
    "settlements.host.claimPending": "Очікує підтвердження",
    "settlements.host.claimApproved": "Підтверджено",
    "settlements.host.claimRejected": "Відхилено",
    "settlements.host.noAccrualsTitle": "Нарахувань комісії поки немає",
    "settlements.host.noAccrualsDesc": "Комісія нараховується лише після взаємного підтвердження завершеного проживання.",
    "settlements.host.tableListing": "Об'єкт і бронювання",
    "settlements.host.tableStayTotal": "Сума проживання",
    "settlements.host.tableRate": "Ставка",
    "settlements.host.tableCommission": "Комісія / Залишок",
    "settlements.host.tableDue": "Термін",
    "settlements.host.tableStatus": "Статус",
    "settlements.host.tableAction": "Оплата",
    "settlements.host.remaining": "Залишок: {amount}",
    "settlements.host.pendingBadge": "На перевірці: {amount}",
    "settlements.host.historyTitle": "Історія підтверджених оплат комісії ({count})",

    // Admin Cabinet
    "admin.nav.overview": "Огляд",
    "admin.nav.listings": "Об'єкти",
    "admin.nav.bookings": "Бронювання",
    "admin.nav.bookingsShort": "Броні",
    "admin.nav.users": "Користувачі",
    "admin.nav.usersShort": "Люди",
    "admin.nav.system": "Фінанси і система",
    "admin.nav.systemShort": "Система",
    "admin.commissionBadge": "Комісія {pct}%",

    // Admin Settlements
    "settlements.admin.claimsTitle": "Заявки власників на підтвердження оплати ({count})",
    "settlements.admin.claimsSubtitle": "Перевірте надходження коштів на рахунок ROVVELAA та підтвердьте або відхиліть заявку.",
    "settlements.admin.noPendingClaims": "Немає заявок, що очікують підтвердження.",
    "settlements.admin.approve": "Підтвердити надходження",
    "settlements.admin.reject": "Відхилити",
    "settlements.admin.rejectReason": "Причина відхилення (напр.: платіж не надійшов)",
    "settlements.admin.confirmReject": "Підтвердити відхилення",
    "settlements.admin.requisitesTitle": "Реквізити та способи отримання комісії ROVVELAA",
    "settlements.admin.requisitesSubtitle": "Ці реквізити бачать власники в розділі «Взаєморозрахунки». Платформа не приймає оплату гостей і не зберігає карткові дані.",
    "settlements.admin.saveRequisites": "Зберегти реквізити",
    "settlements.admin.channelBank": "Банківський переказ за IBAN із підтвердженням",
    "settlements.admin.channelHosted": "Безпечне зовнішнє посилання на оплату (HTTPS)",
    "settlements.admin.paymentUrl": "Посилання платіжного провайдера (лише https://)",
    "settlements.admin.purposeTemplate": "Шаблон призначення платежу",

    // Statuses
    "status.pending": "Очікує власника",
    "status.awaiting_payment": "Пряма оплата",
    "status.confirmed": "Підтверджено",
    "status.checked_in": "Заселено",
    "status.awaiting_stay_confirmation": "Підтвердження проживання",
    "status.completed": "Завершено",
    "status.cancelled": "Скасовано",
    "status.rejected": "Відхилено",
    "status.no_show": "Неявка",
    "status.needs_review": "Спір",
    "commission.unpaid": "До сплати",
    "commission.accrued": "До сплати",
    "commission.partially_paid": "Частково сплачено",
    "commission.paid": "Сплачено",
    "commission.overdue": "Прострочено",
    "commission.disputed": "На перевірці",
    "commission.waived": "Списано",
    "commission.cancelled": "Скасовано",

    // Auth & Routing
    "auth.loginRequired": "Потрібна авторизація",
    "auth.loginPrompt": "Увійдіть у свій акаунт ROVVELAA, щоб відкрити цей розділ.",
    "auth.signInBtn": "Увійти в акаунт",
    "auth.accessDenied": "Недостатньо прав доступу",
    "auth.hostRequired": "Цей розділ доступний власникам житла.",
    "auth.adminRequired": "Цей розділ доступний лише адміністратору платформи.",
    "error.notFoundTitle": "Сторінку не знайдено",
    "error.notFoundDesc": "Перевірте адресу або поверніться на головну сторінку ROVVELAA.",
    "error.unexpectedTitle": "Сталася непередбачена помилка",
    "error.reload": "Оновити сторінку",

    // PWA & Push
    "pwa.install": "Встановити застосунок",
    "pwa.installShort": "Додаток",
    "pwa.installed": "Встановлено",
    "pwa.iosTitle": "Встановлення ROVVELAA на iPhone / iPad",
    "pwa.iosStep1": "Натисніть кнопку «Поділитися» у нижній панелі Safari.",
    "pwa.iosStep2": "Оберіть пункт «На початковий екран» (Add to Home Screen).",
    "pwa.iosStep3": "Натисніть «Додати» — іконка ROVVELAA з'явиться на головному екрані.",
    "pwa.manualHint": "Відкрийте меню браузера (⋮) та оберіть «Встановити застосунок» або «Додати на головний екран».",
    "pwa.updateAvailable": "Доступна нова версія ROVVELAA",
    "pwa.updateNow": "Оновити зараз",
    "pwa.offlineBanner": "Немає з'єднання з інтернетом. Показано збережені дані.",
    "pwa.pushTitle": "Push-сповіщення браузера",
    "pwa.pushDesc": "Миттєві сповіщення про бронювання, повідомлення та підтвердження комісій.",
    "pwa.pushEnable": "Увімкнути сповіщення",
    "pwa.pushEnabled": "Push-сповіщення увімкнено",
    "pwa.pushTest": "Тестове сповіщення",
    "pwa.pushDenied": "Сповіщення заблоковано в налаштуваннях браузера.",
    "pwa.pushUnsupported": "Цей браузер не підтримує Push-сповіщення (на iPhone спочатку додайте ROVVELAA на головний екран).",

    // RoleMenu guest & verification
    "roleMenu.guestTitle": "Гість ROVVELAA",
    "roleMenu.loginOrRegister": "Увійти або зареєструватися",
    "roleMenu.loginSubtitle": "Google або Email",
    "roleMenu.continueGoogle": "Продовжити з Google",
    "roleMenu.continueGoogleSub": "Швидкий вхід в один клік",
    "roleMenu.becomeHostSub": "Опублікуйте своє житло на ROVVELAA",
    "roleMenu.verifyEmail": "Підтвердити електронну пошту",
    "roleMenu.verifyEmailSub": "Потрібно для бронювань і профілю",

    // Listing & Booking Form
    "listing.allPhotos": "Усі фото",
    "listing.checkin": "Заїзд",
    "listing.checkout": "Виїзд",
    "listing.guests": "Гості",
    "listing.paymentMethodLabel": "Спосіб оплати власнику при заселенні",
    "listing.extraGuests": "Додаткові гості",
    "listing.totalToHost": "Разом (власнику)",
    "listing.directPaymentTitle": "Оплата безпосередньо власнику при заселенні",
    "listing.directPaymentNote": "ROVVELAA не приймає онлайн-оплату за проживання. Умови скасування:",
    "listing.reserveBtn": "Забронювати",
    "listing.reserveTestBtn": "Забронювати (TEST)",
    "listing.loginToBook": "Увійти для бронювання",
    "listing.verifyToBook": "Підтвердіть email для бронювання",
    "listing.unavailableBtn": "Бронювання тимчасово недоступне",
    "listing.hostRestrictedBtn": "Нові бронювання тимчасово недоступні",
    "listing.loginHintPrefix": "Доступний вхід через Google або Email",
    "listing.loginHintLink": "на сторінці входу",

    // Traveler Bookings
    "traveler.bookings.greeting": "Вітаємо, {name}",
    "traveler.bookings.title": "Мої бронювання",
    "traveler.bookings.summary": "Усього бронювань: {total} · Активних: {active}",
    "traveler.bookings.findStay": "Знайти житло",
    "traveler.bookings.tabAll": "Усі",
    "traveler.bookings.tabActive": "Активні",
    "traveler.bookings.tabCompleted": "Завершені",
    "traveler.bookings.tabCancelled": "Скасовані",
    "traveler.bookings.emptyActive": "Поки немає запланованих поїздок",
    "traveler.bookings.emptyCompleted": "Завершених поїздок ще немає",
    "traveler.bookings.emptyCancelled": "Скасованих бронювань немає",
    "traveler.bookings.emptyHint": "Оберіть житло на інтерактивній карті України — ваші запити та підтверджені поїздки з'являться тут.",
    "traveler.bookings.openMap": "Відкрити карту житла",

    // Host Dashboard
    "host.home.welcome": "Вітаємо, {name}",
    "host.home.addListing": "Додати об'єкт",
    "host.home.rateCustom": "індивідуальна",
    "host.home.rateBase": "базова",
    "host.home.summary": "Ваша ставка комісії: {rate}% ({kind}) · Активних об'єктів: {count}",
    "host.home.kpiTurnover": "Завершений оборот",
    "host.home.kpiUpcoming": "Найближчі заїзди",
    "host.home.kpiPending": "Очікують відповіді",
    "host.home.kpiCommissionDue": "Комісія до сплати",
    "host.home.goToSettlements": "Перейти до комісій",

    // Admin Overview
    "admin.home.eyebrow": "ROVVELAA CONTROL · Операційний огляд",
    "admin.home.title": "Аналітика платформи",
    "admin.home.summary": "Глобальна комісія: {rate}% · Термін сплати: {days} дн. · Користувачів: {users}",
    "admin.home.checkOverdue": "Перевірити прострочення",
    "admin.home.commissionsAndDebts": "Комісії та борги",
  },

  ru: {
    // Common & Brand
    "brand.tagline": "Частное жильё Украины без переплат",
    "common.save": "Сохранить",
    "common.cancel": "Отмена",
    "common.close": "Закрыть",
    "common.copy": "Копировать",
    "common.copied": "Скопировано",
    "common.apply": "Применить",
    "common.search": "Поиск",
    "common.loading": "Загрузка…",
    "common.backHome": "На главную",
    "common.exportCsv": "Экспорт CSV",
    "common.yes": "Да",
    "common.no": "Нет",
    "common.language": "Язык интерфейса",
    "common.menu": "Меню",
    "common.openMenu": "Открыть меню",
    "common.closeMenu": "Закрыть меню",
    "common.all": "Все",
    "common.send": "Отправить",
    "common.refresh": "Обновить",

    // Public Navigation & Shell
    "nav.catalog": "Каталог",
    "nav.map": "Карта",
    "nav.bookings": "Мои бронирования",
    "nav.hostCabinet": "Кабинет владельца",
    "nav.addListing": "Добавить жильё",
    "nav.admin": "Админ",
    "nav.adminPanel": "Админ-панель",
    "nav.login": "Войти",
    "nav.logout": "Выйти",
    "nav.register": "Регистрация",
    "nav.toMap": "На карту жилья",
    "nav.searchMap": "Поиск жилья",

    // RoleMenu
    "roleMenu.traveler": "Поездки и профиль",
    "roleMenu.myBookings": "Мои бронирования",
    "roleMenu.favorites": "Избранное",
    "roleMenu.messages": "Сообщения",
    "roleMenu.notifications": "Уведомления",
    "roleMenu.profile": "Мой профиль",
    "roleMenu.cabinets": "Кабинеты",
    "roleMenu.becomeHost": "Стать владельцем",
    "roleMenu.becomeHostFull": "Стать владельцем / Сдать жильё",
    "roleMenu.hostTitle": "Кабинет владельца",
    "roleMenu.hostSettlements": "Взаиморасчёты",
    "roleMenu.adminTitle": "Админ-панель",
    "roleMenu.installApp": "Установить приложение",
    "roleMenu.account": "Аккаунт",
    "roleMenu.roleAdmin": "Администратор",
    "roleMenu.roleHost": "Владелец",
    "roleMenu.roleTraveler": "Путешественник",

    // Homepage & Search
    "home.heroTitle": "Найдите своё жильё по всей Украине",
    "home.heroSubtitle": "Прямое бронирование у проверенных владельцев. Оплата за проживание напрямую владельцу без скрытых сборов.",
    "home.where": "Куда?",
    "home.wherePlaceholder": "Город, область или курорт…",
    "home.checkin": "Заезд",
    "home.checkout": "Выезд",
    "home.guests": "Гости",
    "home.find": "Найти",
    "home.filters": "Фильтры",
    "home.showMap": "Карта",
    "home.showList": "Список",
    "home.perNight": "/ ночь",
    "home.emptyTitle": "По этим параметрам жильё не найдено",
    "home.emptySubtitle": "Попробуйте изменить даты, город или сбросить фильтры.",
    "home.resetFilters": "Сбросить фильтры",

    // Traveler Cabinet
    "traveler.nav.bookings": "Бронирования",
    "traveler.nav.favorites": "Избранное",
    "traveler.nav.messages": "Сообщения",
    "traveler.nav.chatsShort": "Чаты",
    "traveler.nav.profile": "Профиль",
    "traveler.nav.search": "Поиск",
    "traveler.profile.title": "Мой профиль",
    "traveler.profile.subtitle": "Личные данные, безопасность аккаунта и уведомления.",

    // Host Cabinet
    "host.nav.overview": "Обзор",
    "host.nav.listings": "Объекты",
    "host.nav.calendar": "Календарь",
    "host.nav.bookings": "Бронирования",
    "host.nav.bookingsShort": "Брони",
    "host.nav.settlements": "Взаиморасчёты",
    "host.nav.settlementsShort": "Комиссии",
    "host.addListing": "Добавить объект",

    // Host Settlements
    "settlements.host.title": "Взаиморасчёты",
    "settlements.host.settingsTitle": "Настройки владельца",
    "settlements.host.tabFinance": "Взаиморасчёты",
    "settlements.host.tabSettings": "Настройки",
    "settlements.host.rateInfo": "Ваша ставка комиссии: {rate}% ({rateType}) · Срок оплаты: {days} дн. после завершения проживания.",
    "settlements.host.rateIndividual": "индивидуальные условия",
    "settlements.host.rateGlobal": "базовая ставка платформы",
    "settlements.host.kpiTurnover": "Завершённый оборот",
    "settlements.host.kpiTrips": "Поездок: {count}",
    "settlements.host.kpiAccrued": "Начислено комиссии",
    "settlements.host.kpiAccruals": "Начислений: {count}",
    "settlements.host.kpiPaid": "Оплачено",
    "settlements.host.kpiPayments": "Подтверждённых оплат: {count}",
    "settlements.host.kpiDebt": "К оплате",
    "settlements.host.overdue": "Просрочено: {amount}",
    "settlements.host.dueBy": "Оплатить до {date}",
    "settlements.host.settled": "Всё урегулировано",
    "settlements.host.modelNote": "Гости оплачивают проживание напрямую владельцу. Комиссия ROVVELAA начисляется только после фактического проживания и взаимного подтверждения завершения бронирования. Платформа не принимает оплату за проживание гостей и не хранит данные банковских карт.",
    "settlements.host.requisitesTitle": "Реквизиты ROVVELAA для оплаты комиссии",
    "settlements.host.requisitesMissing": "Банковские реквизиты платформы ещё настраиваются администратором. Вы можете отправить подтверждение оплаты или обратиться в поддержку.",
    "settlements.host.iban": "Счёт IBAN",
    "settlements.host.bankName": "Банк",
    "settlements.host.mfo": "МФО",
    "settlements.host.recipient": "Получатель",
    "settlements.host.edrpou": "ЕГРПОУ / ИНН",
    "settlements.host.purpose": "Назначение платежа",
    "settlements.host.payCommission": "Оплатить комиссию",
    "settlements.host.payOnlineLink": "Перейти к безопасной оплате",
    "settlements.host.payDrawerTitle": "Оплата комиссии по бронированию {bookingId}",
    "settlements.host.payMethodBank": "Банковский перевод (IBAN)",
    "settlements.host.payMethodOnline": "Онлайн-оплата (внешний сервис)",
    "settlements.host.payAmount": "Сумма перевода (макс. {max} UAH)",
    "settlements.host.payDate": "Дата оплаты",
    "settlements.host.payRef": "Номер платёжки / референс *",
    "settlements.host.payNote": "Комментарий (необязательно)",
    "settlements.host.submitClaim": "Подтвердить оплату",
    "settlements.host.claimSubmitted": "Подтверждение оплаты отправлено администратору на проверку",
    "settlements.host.claimsTitle": "Мои заявки на подтверждение оплаты ({count})",
    "settlements.host.claimPending": "Ожидает подтверждения",
    "settlements.host.claimApproved": "Подтверждено",
    "settlements.host.claimRejected": "Отклонено",
    "settlements.host.noAccrualsTitle": "Начислений комиссии пока нет",
    "settlements.host.noAccrualsDesc": "Комиссия начисляется только после взаимного подтверждения завершённого проживания.",
    "settlements.host.tableListing": "Объект и бронирование",
    "settlements.host.tableStayTotal": "Сумма проживания",
    "settlements.host.tableRate": "Ставка",
    "settlements.host.tableCommission": "Комиссия / Остаток",
    "settlements.host.tableDue": "Срок",
    "settlements.host.tableStatus": "Статус",
    "settlements.host.tableAction": "Оплата",
    "settlements.host.remaining": "Остаток: {amount}",
    "settlements.host.pendingBadge": "На проверке: {amount}",
    "settlements.host.historyTitle": "История подтверждённых оплат комиссии ({count})",

    // Admin Cabinet
    "admin.nav.overview": "Обзор",
    "admin.nav.listings": "Объекты",
    "admin.nav.bookings": "Бронирования",
    "admin.nav.bookingsShort": "Брони",
    "admin.nav.users": "Пользователи",
    "admin.nav.usersShort": "Люди",
    "admin.nav.system": "Финансы и система",
    "admin.nav.systemShort": "Система",
    "admin.commissionBadge": "Комиссия {pct}%",

    // Admin Settlements
    "settlements.admin.claimsTitle": "Заявки владельцев на подтверждение оплаты ({count})",
    "settlements.admin.claimsSubtitle": "Проверьте поступление средств на счёт ROVVELAA и подтвердите или отклоните заявку.",
    "settlements.admin.noPendingClaims": "Нет заявок, ожидающих подтверждения.",
    "settlements.admin.approve": "Подтвердить поступление",
    "settlements.admin.reject": "Отклонить",
    "settlements.admin.rejectReason": "Причина отклонения (напр.: платёж не поступил)",
    "settlements.admin.confirmReject": "Подтвердить отклонение",
    "settlements.admin.requisitesTitle": "Реквизиты и способы получения комиссии ROVVELAA",
    "settlements.admin.requisitesSubtitle": "Эти реквизиты видят владельцы в разделе «Взаиморасчёты». Платформа не принимает оплату гостей и не хранит данные карт.",
    "settlements.admin.saveRequisites": "Сохранить реквизиты",
    "settlements.admin.channelBank": "Банковский перевод по IBAN с подтверждением",
    "settlements.admin.channelHosted": "Безопасная внешняя ссылка оплаты (HTTPS)",
    "settlements.admin.paymentUrl": "Ссылка платёжного провайдера (только https://)",
    "settlements.admin.purposeTemplate": "Шаблон назначения платежа",

    // Statuses
    "status.pending": "Ожидает владельца",
    "status.awaiting_payment": "Прямая оплата",
    "status.confirmed": "Подтверждено",
    "status.checked_in": "Заселён",
    "status.awaiting_stay_confirmation": "Подтверждение проживания",
    "status.completed": "Завершено",
    "status.cancelled": "Отменено",
    "status.rejected": "Отклонено",
    "status.no_show": "Неявка",
    "status.needs_review": "Спор",
    "commission.unpaid": "К оплате",
    "commission.accrued": "К оплате",
    "commission.partially_paid": "Частично оплачено",
    "commission.paid": "Оплачено",
    "commission.overdue": "Просрочено",
    "commission.disputed": "На проверке",
    "commission.waived": "Списано",
    "commission.cancelled": "Отменено",

    // Auth & Routing
    "auth.loginRequired": "Требуется авторизация",
    "auth.loginPrompt": "Войдите в свой аккаунт ROVVELAA, чтобы открыть этот раздел.",
    "auth.signInBtn": "Войти в аккаунт",
    "auth.accessDenied": "Недостаточно прав доступа",
    "auth.hostRequired": "Этот раздел доступен владельцам жилья.",
    "auth.adminRequired": "Этот раздел доступен только администратору платформы.",
    "error.notFoundTitle": "Страница не найдена",
    "error.notFoundDesc": "Проверьте адрес или вернитесь на главную страницу ROVVELAA.",
    "error.unexpectedTitle": "Произошла непредвиденная ошибка",
    "error.reload": "Обновить страницу",

    // PWA & Push
    "pwa.install": "Установить приложение",
    "pwa.installShort": "Приложение",
    "pwa.installed": "Установлено",
    "pwa.iosTitle": "Установка ROVVELAA на iPhone / iPad",
    "pwa.iosStep1": "Нажмите кнопку «Поделиться» в нижней панели Safari.",
    "pwa.iosStep2": "Выберите пункт «На экран «Домой»» (Add to Home Screen).",
    "pwa.iosStep3": "Нажмите «Добавить» — иконка ROVVELAA появится на главном экране.",
    "pwa.manualHint": "Откройте меню браузера (⋮) и выберите «Установить приложение» или «Добавить на главный экран».",
    "pwa.updateAvailable": "Доступна новая версия ROVVELAA",
    "pwa.updateNow": "Обновить сейчас",
    "pwa.offlineBanner": "Нет подключения к интернету. Показаны сохранённые данные.",
    "pwa.pushTitle": "Push-уведомления браузера",
    "pwa.pushDesc": "Мгновенные уведомления о бронированиях, сообщениях и подтверждениях комиссий.",
    "pwa.pushEnable": "Включить уведомления",
    "pwa.pushEnabled": "Push-уведомления включены",
    "pwa.pushTest": "Тестовое уведомление",
    "pwa.pushDenied": "Уведомления заблокированы в настройках браузера.",
    "pwa.pushUnsupported": "Этот браузер не поддерживает Push-уведомления (на iPhone сначала добавьте ROVVELAA на главный экран).",

    // RoleMenu guest & verification
    "roleMenu.guestTitle": "Гость ROVVELAA",
    "roleMenu.loginOrRegister": "Войти или зарегистрироваться",
    "roleMenu.loginSubtitle": "Google или Email",
    "roleMenu.continueGoogle": "Продолжить с Google",
    "roleMenu.continueGoogleSub": "Быстрый вход в один клик",
    "roleMenu.becomeHostSub": "Опубликуйте своё жильё на ROVVELAA",
    "roleMenu.verifyEmail": "Подтвердить электронную почту",
    "roleMenu.verifyEmailSub": "Нужно для бронирований и профиля",

    // Listing & Booking Form
    "listing.allPhotos": "Все фото",
    "listing.checkin": "Заезд",
    "listing.checkout": "Выезд",
    "listing.guests": "Гости",
    "listing.paymentMethodLabel": "Способ оплаты владельцу при заселении",
    "listing.extraGuests": "Дополнительные гости",
    "listing.totalToHost": "Итого (владельцу)",
    "listing.directPaymentTitle": "Оплата напрямую владельцу при заселении",
    "listing.directPaymentNote": "ROVVELAA не принимает онлайн-оплату за проживание. Условия отмены:",
    "listing.reserveBtn": "Забронировать",
    "listing.reserveTestBtn": "Забронировать (TEST)",
    "listing.loginToBook": "Войти для бронирования",
    "listing.verifyToBook": "Подтвердите email для бронирования",
    "listing.unavailableBtn": "Бронирование временно недоступно",
    "listing.hostRestrictedBtn": "Новые бронирования временно недоступны",
    "listing.loginHintPrefix": "Доступен вход через Google или Email",
    "listing.loginHintLink": "на странице входа",

    // Traveler Bookings
    "traveler.bookings.greeting": "Здравствуйте, {name}",
    "traveler.bookings.title": "Мои бронирования",
    "traveler.bookings.summary": "Всего бронирований: {total} · Активных: {active}",
    "traveler.bookings.findStay": "Найти жильё",
    "traveler.bookings.tabAll": "Все",
    "traveler.bookings.tabActive": "Активные",
    "traveler.bookings.tabCompleted": "Завершённые",
    "traveler.bookings.tabCancelled": "Отменённые",
    "traveler.bookings.emptyActive": "Пока нет запланированных поездок",
    "traveler.bookings.emptyCompleted": "Завершённых поездок ещё нет",
    "traveler.bookings.emptyCancelled": "Отменённых бронирований нет",
    "traveler.bookings.emptyHint": "Выберите жильё на интерактивной карте Украины — ваши запросы и подтверждённые поездки появятся здесь.",
    "traveler.bookings.openMap": "Открыть карту жилья",

    // Host Dashboard
    "host.home.welcome": "Здравствуйте, {name}",
    "host.home.addListing": "Добавить объект",
    "host.home.rateCustom": "индивидуальная",
    "host.home.rateBase": "базовая",
    "host.home.summary": "Ваша ставка комиссии: {rate}% ({kind}) · Активных объектов: {count}",
    "host.home.kpiTurnover": "Завершённый оборот",
    "host.home.kpiUpcoming": "Ближайшие заезды",
    "host.home.kpiPending": "Ожидают ответа",
    "host.home.kpiCommissionDue": "Комиссия к оплате",
    "host.home.goToSettlements": "Перейти к комиссиям",

    // Admin Overview
    "admin.home.eyebrow": "ROVVELAA CONTROL · Операционный обзор",
    "admin.home.title": "Аналитика платформы",
    "admin.home.summary": "Глобальная комиссия: {rate}% · Срок оплаты: {days} дн. · Пользователей: {users}",
    "admin.home.checkOverdue": "Проверить просрочки",
    "admin.home.commissionsAndDebts": "Комиссии и долги",
  },

  en: {
    // Common & Brand
    "brand.tagline": "Private stays across Ukraine without markups",
    "common.save": "Save",
    "common.cancel": "Cancel",
    "common.close": "Close",
    "common.copy": "Copy",
    "common.copied": "Copied",
    "common.apply": "Apply",
    "common.search": "Search",
    "common.loading": "Loading…",
    "common.backHome": "Back home",
    "common.exportCsv": "Export CSV",
    "common.yes": "Yes",
    "common.no": "No",
    "common.language": "Interface language",
    "common.menu": "Menu",
    "common.openMenu": "Open menu",
    "common.closeMenu": "Close menu",
    "common.all": "All",
    "common.send": "Send",
    "common.refresh": "Refresh",

    // Public Navigation & Shell
    "nav.catalog": "Catalog",
    "nav.map": "Map",
    "nav.bookings": "My bookings",
    "nav.hostCabinet": "Host cabinet",
    "nav.addListing": "List property",
    "nav.admin": "Admin",
    "nav.adminPanel": "Admin panel",
    "nav.login": "Sign in",
    "nav.logout": "Sign out",
    "nav.register": "Sign up",
    "nav.toMap": "Explore stays",
    "nav.searchMap": "Explore stays",

    // RoleMenu
    "roleMenu.traveler": "Trips & profile",
    "roleMenu.myBookings": "My bookings",
    "roleMenu.favorites": "Favorites",
    "roleMenu.messages": "Messages",
    "roleMenu.notifications": "Notifications",
    "roleMenu.profile": "My profile",
    "roleMenu.cabinets": "Workspaces",
    "roleMenu.becomeHost": "Become a host",
    "roleMenu.becomeHostFull": "Become a host / List your stay",
    "roleMenu.hostTitle": "Host cabinet",
    "roleMenu.hostSettlements": "Settlements",
    "roleMenu.adminTitle": "Admin panel",
    "roleMenu.installApp": "Install app",
    "roleMenu.account": "Account",
    "roleMenu.roleAdmin": "Administrator",
    "roleMenu.roleHost": "Host",
    "roleMenu.roleTraveler": "Traveler",

    // Homepage & Search
    "home.heroTitle": "Find your stay across Ukraine",
    "home.heroSubtitle": "Direct bookings with verified hosts. Guests pay hosts directly with zero hidden fees.",
    "home.where": "Where?",
    "home.wherePlaceholder": "City, region, or resort…",
    "home.checkin": "Check-in",
    "home.checkout": "Check-out",
    "home.guests": "Guests",
    "home.find": "Search",
    "home.filters": "Filters",
    "home.showMap": "Map",
    "home.showList": "List",
    "home.perNight": "/ night",
    "home.emptyTitle": "No properties match these filters",
    "home.emptySubtitle": "Try adjusting dates, city, or clearing filters.",
    "home.resetFilters": "Reset filters",

    // Traveler Cabinet
    "traveler.nav.bookings": "Bookings",
    "traveler.nav.favorites": "Favorites",
    "traveler.nav.messages": "Messages",
    "traveler.nav.chatsShort": "Chats",
    "traveler.nav.profile": "Profile",
    "traveler.nav.search": "Explore",
    "traveler.profile.title": "My profile",
    "traveler.profile.subtitle": "Personal info, account security, and notifications.",

    // Host Cabinet
    "host.nav.overview": "Overview",
    "host.nav.listings": "Listings",
    "host.nav.calendar": "Calendar",
    "host.nav.bookings": "Bookings",
    "host.nav.bookingsShort": "Trips",
    "host.nav.settlements": "Settlements",
    "host.nav.settlementsShort": "Billing",
    "host.addListing": "Add listing",

    // Host Settlements
    "settlements.host.title": "Settlements",
    "settlements.host.settingsTitle": "Host settings",
    "settlements.host.tabFinance": "Settlements",
    "settlements.host.tabSettings": "Settings",
    "settlements.host.rateInfo": "Your commission rate: {rate}% ({rateType}) · Payment term: {days} days after stay completion.",
    "settlements.host.rateIndividual": "custom rate",
    "settlements.host.rateGlobal": "platform base rate",
    "settlements.host.kpiTurnover": "Completed turnover",
    "settlements.host.kpiTrips": "Stays: {count}",
    "settlements.host.kpiAccrued": "Accrued commission",
    "settlements.host.kpiAccruals": "Entries: {count}",
    "settlements.host.kpiPaid": "Paid",
    "settlements.host.kpiPayments": "Confirmed payments: {count}",
    "settlements.host.kpiDebt": "Amount due",
    "settlements.host.overdue": "Overdue: {amount}",
    "settlements.host.dueBy": "Due by {date}",
    "settlements.host.settled": "All settled",
    "settlements.host.modelNote": "Guests pay hosts directly for accommodation. ROVVELAA commission is accrued only after a mutually confirmed completed stay. The platform never collects guest stay payments or stores card details.",
    "settlements.host.requisitesTitle": "ROVVELAA bank details for commission settlement",
    "settlements.host.requisitesMissing": "Platform bank details are being configured by the administrator. You can still submit a transfer confirmation or contact support.",
    "settlements.host.iban": "IBAN account",
    "settlements.host.bankName": "Bank",
    "settlements.host.mfo": "Bank code (MFO)",
    "settlements.host.recipient": "Recipient",
    "settlements.host.edrpou": "Tax ID / EDRPOU",
    "settlements.host.purpose": "Payment purpose",
    "settlements.host.payCommission": "Pay commission",
    "settlements.host.payOnlineLink": "Open secure payment page",
    "settlements.host.payDrawerTitle": "Commission payment for booking {bookingId}",
    "settlements.host.payMethodBank": "Bank transfer (IBAN)",
    "settlements.host.payMethodOnline": "Online payment (hosted link)",
    "settlements.host.payAmount": "Transfer amount (max {max} UAH)",
    "settlements.host.payDate": "Payment date",
    "settlements.host.payRef": "Transfer reference / Receipt # *",
    "settlements.host.payNote": "Note (optional)",
    "settlements.host.submitClaim": "Confirm payment",
    "settlements.host.claimSubmitted": "Payment confirmation submitted for admin review",
    "settlements.host.claimsTitle": "My payment confirmations ({count})",
    "settlements.host.claimPending": "Pending review",
    "settlements.host.claimApproved": "Confirmed",
    "settlements.host.claimRejected": "Rejected",
    "settlements.host.noAccrualsTitle": "No commission accruals yet",
    "settlements.host.noAccrualsDesc": "Commission is accrued only after both host and guest confirm stay completion.",
    "settlements.host.tableListing": "Listing & booking",
    "settlements.host.tableStayTotal": "Stay total",
    "settlements.host.tableRate": "Rate",
    "settlements.host.tableCommission": "Commission / Balance",
    "settlements.host.tableDue": "Due date",
    "settlements.host.tableStatus": "Status",
    "settlements.host.tableAction": "Payment",
    "settlements.host.remaining": "Balance: {amount}",
    "settlements.host.pendingBadge": "In review: {amount}",
    "settlements.host.historyTitle": "Confirmed commission payments ({count})",

    // Admin Cabinet
    "admin.nav.overview": "Overview",
    "admin.nav.listings": "Listings",
    "admin.nav.bookings": "Bookings",
    "admin.nav.bookingsShort": "Trips",
    "admin.nav.users": "Users",
    "admin.nav.usersShort": "Users",
    "admin.nav.system": "Finance & system",
    "admin.nav.systemShort": "System",
    "admin.commissionBadge": "Fee {pct}%",

    // Admin Settlements
    "settlements.admin.claimsTitle": "Host payment confirmations awaiting review ({count})",
    "settlements.admin.claimsSubtitle": "Verify incoming funds on ROVVELAA account and confirm or reject each payment submission.",
    "settlements.admin.noPendingClaims": "No pending payment confirmations.",
    "settlements.admin.approve": "Confirm receipt",
    "settlements.admin.reject": "Reject",
    "settlements.admin.rejectReason": "Rejection reason (e.g., transfer not received)",
    "settlements.admin.confirmReject": "Confirm rejection",
    "settlements.admin.requisitesTitle": "ROVVELAA settlement bank details & payment channels",
    "settlements.admin.requisitesSubtitle": "Displayed to hosts under Settlements. The platform never accepts guest stay funds or stores card data.",
    "settlements.admin.saveRequisites": "Save requisites",
    "settlements.admin.channelBank": "IBAN bank transfer with confirmation",
    "settlements.admin.channelHosted": "Secure hosted payment link (HTTPS)",
    "settlements.admin.paymentUrl": "Hosted payment provider URL (https:// only)",
    "settlements.admin.purposeTemplate": "Payment purpose template",

    // Statuses
    "status.pending": "Awaiting host",
    "status.awaiting_payment": "Direct payment",
    "status.confirmed": "Confirmed",
    "status.checked_in": "Checked in",
    "status.awaiting_stay_confirmation": "Stay confirmation",
    "status.completed": "Completed",
    "status.cancelled": "Cancelled",
    "status.rejected": "Rejected",
    "status.no_show": "No show",
    "status.needs_review": "Dispute",
    "commission.unpaid": "Due",
    "commission.accrued": "Due",
    "commission.partially_paid": "Partially paid",
    "commission.paid": "Paid",
    "commission.overdue": "Overdue",
    "commission.disputed": "Disputed",
    "commission.waived": "Waived",
    "commission.cancelled": "Cancelled",

    // Auth & Routing
    "auth.loginRequired": "Sign in required",
    "auth.loginPrompt": "Sign in to your ROVVELAA account to access this section.",
    "auth.signInBtn": "Sign in",
    "auth.accessDenied": "Access denied",
    "auth.hostRequired": "This workspace is available to hosts.",
    "auth.adminRequired": "This workspace is restricted to platform administrators.",
    "error.notFoundTitle": "Page not found",
    "error.notFoundDesc": "Check the address or return to the ROVVELAA home page.",
    "error.unexpectedTitle": "Something went wrong",
    "error.reload": "Reload page",

    // PWA & Push
    "pwa.install": "Install app",
    "pwa.installShort": "Install",
    "pwa.installed": "Installed",
    "pwa.iosTitle": "Install ROVVELAA on iPhone / iPad",
    "pwa.iosStep1": "Tap the Share button in Safari's toolbar.",
    "pwa.iosStep2": "Select “Add to Home Screen”.",
    "pwa.iosStep3": "Tap “Add” — the ROVVELAA icon will appear on your home screen.",
    "pwa.manualHint": "Open your browser menu (⋮) and choose “Install app” or “Add to Home screen”.",
    "pwa.updateAvailable": "A new version of ROVVELAA is available",
    "pwa.updateNow": "Update now",
    "pwa.offlineBanner": "You are offline. Showing saved data.",
    "pwa.pushTitle": "Browser Push Notifications",
    "pwa.pushDesc": "Instant alerts for bookings, messages, and commission confirmations.",
    "pwa.pushEnable": "Enable notifications",
    "pwa.pushEnabled": "Push notifications enabled",
    "pwa.pushTest": "Send test notification",
    "pwa.pushDenied": "Notifications are blocked in your browser settings.",
    "pwa.pushUnsupported": "Push notifications are not supported in this browser (on iPhone, add ROVVELAA to your Home Screen first).",

    // RoleMenu guest & verification
    "roleMenu.guestTitle": "ROVVELAA Guest",
    "roleMenu.loginOrRegister": "Sign in or sign up",
    "roleMenu.loginSubtitle": "Google or Email",
    "roleMenu.continueGoogle": "Continue with Google",
    "roleMenu.continueGoogleSub": "One-click quick sign in",
    "roleMenu.becomeHostSub": "Publish your property on ROVVELAA",
    "roleMenu.verifyEmail": "Verify your email",
    "roleMenu.verifyEmailSub": "Required for bookings and profile",

    // Listing & Booking Form
    "listing.allPhotos": "All photos",
    "listing.checkin": "Check-in",
    "listing.checkout": "Check-out",
    "listing.guests": "Guests",
    "listing.paymentMethodLabel": "Direct payment method to host at check-in",
    "listing.extraGuests": "Extra guests",
    "listing.totalToHost": "Total (to host)",
    "listing.directPaymentTitle": "Pay directly to the host upon check-in",
    "listing.directPaymentNote": "ROVVELAA does not collect online stay payments. Cancellation policy:",
    "listing.reserveBtn": "Reserve",
    "listing.reserveTestBtn": "Reserve (TEST)",
    "listing.loginToBook": "Sign in to book",
    "listing.verifyToBook": "Verify email to book",
    "listing.unavailableBtn": "Booking temporarily unavailable",
    "listing.hostRestrictedBtn": "New bookings temporarily unavailable",
    "listing.loginHintPrefix": "Sign in with Google or Email",
    "listing.loginHintLink": "on the login page",

    // Traveler Bookings
    "traveler.bookings.greeting": "Welcome, {name}",
    "traveler.bookings.title": "My bookings",
    "traveler.bookings.summary": "Total bookings: {total} · Active: {active}",
    "traveler.bookings.findStay": "Find a stay",
    "traveler.bookings.tabAll": "All",
    "traveler.bookings.tabActive": "Active",
    "traveler.bookings.tabCompleted": "Completed",
    "traveler.bookings.tabCancelled": "Cancelled",
    "traveler.bookings.emptyActive": "No upcoming trips yet",
    "traveler.bookings.emptyCompleted": "No completed trips yet",
    "traveler.bookings.emptyCancelled": "No cancelled bookings",
    "traveler.bookings.emptyHint": "Choose a stay on the interactive map of Ukraine — your requests and confirmed trips will appear here.",
    "traveler.bookings.openMap": "Open stays map",

    // Host Dashboard
    "host.home.welcome": "Welcome, {name}",
    "host.home.addListing": "Add listing",
    "host.home.rateCustom": "custom",
    "host.home.rateBase": "standard",
    "host.home.summary": "Your commission rate: {rate}% ({kind}) · Active listings: {count}",
    "host.home.kpiTurnover": "Completed turnover",
    "host.home.kpiUpcoming": "Upcoming check-ins",
    "host.home.kpiPending": "Awaiting response",
    "host.home.kpiCommissionDue": "Commission due",
    "host.home.goToSettlements": "Go to settlements",

    // Admin Overview
    "admin.home.eyebrow": "ROVVELAA CONTROL · Operations overview",
    "admin.home.title": "Platform analytics",
    "admin.home.summary": "Global commission: {rate}% · Due window: {days} d · Users: {users}",
    "admin.home.checkOverdue": "Run overdue check",
    "admin.home.commissionsAndDebts": "Commissions & debts",
  },
} as const;

export type TranslationKey = keyof (typeof DICT)["uk"];

export function translate(
  locale: Locale,
  key: TranslationKey,
  vars?: Record<string, string | number>,
): string {
  const table = DICT[locale] ?? DICT.uk;
  let str: string = table[key] ?? DICT.uk[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replaceAll(`{${k}}`, String(v));
    }
  }
  return str;
}

export function useI18n() {
  const locale = useSyncExternalStore(subscribeLocale, getLocale, () => "uk" as Locale);
  return {
    locale,
    setLocale,
    t: (key: TranslationKey, vars?: Record<string, string | number>) =>
      translate(locale, key, vars),
  };
}
