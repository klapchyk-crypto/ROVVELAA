import { CATEGORY_MAP } from "./catalog";
import type { Listing, ListingForm, ListingStatus, Settings } from "./types";

export interface FormIssue {
  step: number;
  text: string;
}

/** Everything that still has to be filled before a listing can be published (9-step wizard). */
export function validateForm(form: ListingForm, settings: Settings): FormIssue[] {
  const issues: FormIssue[] = [];
  const add = (step: number, text: string) => issues.push({ step, text });
  // Step 1: Основна інформація
  if (!form.category) add(1, "Оберіть тип об'єкта");
  const def = form.category ? CATEGORY_MAP[form.category] : null;
  if (form.title.trim().length < 5) add(1, "Вкажіть назву (щонайменше 5 символів)");
  if (form.guests < 1) add(1, "Вкажіть кількість гостей");
  if (def?.fields.includes("bedrooms") && form.bedrooms < 1) add(1, "Вкажіть кількість спалень");
  // Step 2: Місцезнаходження
  if (!form.region) add(2, "Оберіть область");
  if (!form.city.trim()) add(2, "Вкажіть населений пункт");
  if (!form.address.trim()) add(2, "Вкажіть адресу");
  if (!form.lat || !form.lng) add(2, "Поставте точку на карті");
  // Step 3: Фотографії
  if (form.photos.length < settings.minPhotos)
    add(3, `Додайте щонайменше ${settings.minPhotos} фото (зараз ${form.photos.length})`);
  if (form.photos.length > settings.maxPhotos) add(3, `Максимум ${settings.maxPhotos} фото`);
  // Step 4: Зручності
  if (form.amenities.length < 1) add(4, "Позначте хоча б одну зручність");
  // Step 5: Опис
  if (form.description.trim().length < settings.minDescription)
    add(5, `Додайте опис (щонайменше ${settings.minDescription} символів)`);
  // Step 6: Правила проживання
  if (form.minNights < 1) add(6, "Мінімальний термін — щонайменше 1 ніч");
  if (!form.checkIn || !form.checkOut) add(6, "Вкажіть час заїзду та виїзду");
  // Step 7: Ціна
  if (form.price <= 0) add(7, "Вкажіть ціну");
  if (form.includedGuests < 1) add(7, "Вкажіть, скільки гостей включено в ціну");
  if (form.includedGuests > form.guests) add(7, "Гостей у ціні не може бути більше місткості об'єкта");
  if (form.extraGuestFee < 0 || form.deposit < 0) add(7, "Доплата та застава не можуть бути від'ємними");
  if (form.seasonal.some(s => !s.from || !s.to || s.to < s.from || s.price <= 0))
    add(7, "Перевірте дати та ціни сезонів");
  return issues;
}

export interface ListingSafetyResult {
  passed: boolean;
  status: ListingStatus;
  riskLevel: "low" | "medium" | "high";
  reasons: string[];
}

const EXTERNAL_URL_RE =
  /(?:https?:\/\/|www\.|t\.me\/|telegram\.me\/|bit\.ly\/|tinyurl\.com\/|wa\.me\/)/i;
const OFF_PLATFORM_SCAM_RE =
  /(?:передоплат\w*\s+на\s+карт|оплат\w*\s+на\s+карт|на\s+карт[ку]\s+(?:приват|моно|напряму)|без\s+комісії\s+на\s+карт|пишіть\s+у?\s*(?:телеграм|telegram|viber|вайбер|whatsapp|ватсап)|telegram\s*[:@]|viber\s*[:@]|whatsapp\s*[:@]|usdt|біткоїн|биткоин|crypto\b|крипт[ао]|казино|casino)/i;
const DIRECT_PHONE_RE = /(?:\+?38\s*0\d{2}|\b0[3-9]\d)[\s().-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}\b/;
const DIRECT_EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const REPEATED_CHARS_RE = /(.)\1{6,}/u;
const PLACEHOLDER_SPAM_RE = /\b(?:lorem\s+ipsum|qwerty|asdfgh|zxcvbn|фейк|скам|scam|шахрай)\b/i;

function isValidPhotoUrl(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("data:image/")
  );
}

function uppercaseRatio(text: string): number {
  const letters = text.match(/\p{L}/gu);
  if (!letters || letters.length === 0) return 0;
  const upper = letters.filter((ch) => ch === ch.toUpperCase() && ch !== ch.toLowerCase()).length;
  return upper / letters.length;
}

function isPriceSuspicious(price: number, currency: ListingForm["currency"]): boolean {
  if (currency === "UAH") return price < 100 || price > 250_000;
  return price < 3 || price > 10_000;
}

/**
 * Automated safety and anti-fraud checks before auto-publishing a listing.
 * Normal valid listings pass cleanly and publish immediately; suspicious listings
 * are routed to manual review ("moderation") with clear reasons.
 */
export function evaluateListingSafety(
  form: ListingForm,
  settings: Settings,
  options?: {
    existingListings?: Pick<Listing, "id" | "title" | "city" | "address" | "status">[];
    editingListingId?: string;
  },
): ListingSafetyResult {
  const reasons: string[] = [];
  const title = form.title.trim();
  const description = form.description.trim();
  const combined = `${title}\n${description}`;

  // 1. External links / off-platform redirects
  if (EXTERNAL_URL_RE.test(combined)) {
    reasons.push("Виявлено зовнішні посилання в назві або описі");
  }

  // 2. Off-platform payment solicitation / scam keywords
  if (OFF_PLATFORM_SCAM_RE.test(combined)) {
    reasons.push("Виявлено ознаки обходу платформи або підозрілі фінансові пропозиції");
  }

  // 3. Direct phone numbers or emails embedded in listing copy
  if (DIRECT_PHONE_RE.test(combined) || DIRECT_EMAIL_RE.test(combined)) {
    reasons.push("Вказано прямі контакти (телефон або email) у тексті оголошення");
  }

  // 4. Suspicious or unrealistic price (base or seasonal)
  if (isPriceSuspicious(form.price, form.currency)) {
    reasons.push("Підозріла ціна за ніч (занадто низька або аномально висока)");
  } else if (form.seasonal.some((s) => isPriceSuspicious(s.price, form.currency))) {
    reasons.push("Підозріла сезонна ціна (поза реалістичним діапазоном)");
  }

  // 5. Spam / gibberish / placeholder copy
  if (REPEATED_CHARS_RE.test(combined) || PLACEHOLDER_SPAM_RE.test(combined)) {
    reasons.push("Текст оголошення схожий на спам або шаблон-заглушку");
  } else {
    if (title.length >= 12 && uppercaseRatio(title) > 0.8) {
      reasons.push("Назва написана переважно ВЕЛИКИМИ ЛІТЕРАМИ");
    }
    if (description.length >= 30 && uppercaseRatio(description) > 0.75) {
      reasons.push("Опис написаний переважно ВЕЛИКИМИ ЛІТЕРАМИ");
    }
    const words = description.toLowerCase().match(/\p{L}{2,}/gu) ?? [];
    if (words.length >= 10) {
      const uniqueRatio = new Set(words).size / words.length;
      if (uniqueRatio < 0.28) {
        reasons.push("Опис містить занадто багато повторів однакових слів");
      }
    }
  }

  // 6. Coordinates outside Ukraine when Ukraine is selected
  if (
    form.country.trim().toLowerCase() === "україна" &&
    (form.lat < 44.0 || form.lat > 52.5 || form.lng < 22.0 || form.lng > 40.5)
  ) {
    reasons.push("Координати на карті виходять за межі України");
  }

  // 7. Photo integrity (invalid URL or duplicated images to bypass minPhotos)
  const normalizedPhotos = form.photos.map((p) => p.trim()).filter(Boolean);
  if (normalizedPhotos.some((p) => !isValidPhotoUrl(p))) {
    reasons.push("Некоректний формат посилання на фотографію");
  }
  if (new Set(normalizedPhotos).size < normalizedPhotos.length) {
    reasons.push("Виявлено дубльовані фотографії в оголошенні");
  }

  // 8. Potential duplicate listing (same title + city + address)
  if (options?.existingListings?.length) {
    const norm = (v: string) => v.trim().toLowerCase().replace(/\s+/g, " ");
    const targetTitle = norm(title);
    const targetCity = norm(form.city);
    const targetAddress = norm(form.address);
    const hasDuplicate = options.existingListings.some(
      (l) =>
        l.id !== options.editingListingId &&
        l.status !== "rejected" &&
        norm(l.title) === targetTitle &&
        norm(l.city) === targetCity &&
        norm(l.address) === targetAddress,
    );
    if (hasDuplicate) {
      reasons.push("Знайдено дублікат уже існуючого оголошення за цією адресою");
    }
  }

  if (reasons.length > 0) {
    return {
      passed: false,
      status: "moderation",
      riskLevel: reasons.length >= 2 ? "high" : "medium",
      reasons,
    };
  }

  if (settings.premoderation === true) {
    return {
      passed: true,
      status: "moderation",
      riskLevel: "low",
      reasons: [],
    };
  }

  return {
    passed: true,
    status: "published",
    riskLevel: "low",
    reasons: [],
  };
}

/**
 * Status a listing gets when its owner submits it.
 * Valid, clean listings auto-publish immediately ("published");
 * suspicious listings (or when strict pre-moderation is explicitly enabled)
 * are routed to manual review ("moderation").
 */
export function statusAfterSubmit(
  form?: ListingForm,
  settings?: Settings,
  options?: {
    existingListings?: Pick<Listing, "id" | "title" | "city" | "address" | "status">[];
    editingListingId?: string;
  },
): ListingStatus {
  if (form && settings) {
    return evaluateListingSafety(form, settings, options).status;
  }
  if (settings?.premoderation === true) {
    return "moderation";
  }
  return "published";
}

/** Returns true when a listing has been soft-deleted or marked deleted and must never be shown. */
export function isListingDeleted(l: Pick<Listing, "status" | "deletedAt">): boolean {
  return l.status === "deleted" || Boolean(l.deletedAt);
}

/** Only published listings of enabled categories and regions are shown to travellers. */
export function isVisibleToTravelers(
  l: Pick<Listing, "status" | "category" | "region" | "isDemo" | "isTest" | "deletedAt">,
  disabledCategories: string[],
  disabledRegions: string[],
  showDemoListings = false,
  allowTestListings = false,
): boolean {
  if (isListingDeleted(l)) return false;
  if (l.isTest && !allowTestListings) return false;
  const statusVisible =
    l.status === "published" || (l.status === "demo" && showDemoListings);
  if (!statusVisible) return false;
  if (l.isDemo && !showDemoListings) return false;
  return !disabledCategories.includes(l.category) && !disabledRegions.includes(l.region);
}

export type Decision = "approve" | "reject" | "fixes" | "pause" | "block" | "restore";

export const DECISIONS: Record<
  Decision,
  { status: ListingStatus; action: string; label: string; needsReason: boolean }
> = {
  approve: { status: "published", action: "Схвалено до публікації", label: "Схвалити", needsReason: false },
  reject: { status: "rejected", action: "Відхилено", label: "Відхилити", needsReason: true },
  fixes: { status: "needs_fixes", action: "Запитано виправлення", label: "Запросити виправлення", needsReason: true },
  pause: { status: "paused", action: "Публікацію призупинено", label: "Призупинити публікацію", needsReason: true },
  block: { status: "blocked", action: "Об'єкт заблоковано", label: "Заблокувати", needsReason: true },
  restore: { status: "published", action: "Публікацію відновлено", label: "Відновити публікацію", needsReason: false },
};

export interface ProfileLookupRowLike {
  id?: string | null;
  auth_user_id?: string | null;
  role?: string | null;
  status?: string | null;
}

/**
 * Deterministically selects the authoritative profile row when matching by `auth_user_id` or `id`:
 * active admin rows take priority first, then exact `auth_user_id` match, then `id` match.
 */
export function pickBestProfileRow<T extends ProfileLookupRowLike>(
  rows: readonly T[],
  uid: string,
): T | null {
  if (!rows.length) return null;
  const sorted = [...rows].sort((a, b) => {
    const aAdmin = a.role === "admin" && a.status !== "blocked" ? 0 : 1;
    const bAdmin = b.role === "admin" && b.status !== "blocked" ? 0 : 1;
    if (aAdmin !== bAdmin) return aAdmin - bAdmin;
    const aUid = a.auth_user_id === uid ? 0 : 1;
    const bUid = b.auth_user_id === uid ? 0 : 1;
    if (aUid !== bUid) return aUid - bUid;
    const aId = a.id === uid ? 0 : 1;
    const bId = b.id === uid ? 0 : 1;
    return aId - bId;
  });
  return sorted[0] ?? null;
}

/** Canonical email of the project owner / Primary Administrator. */
export const PRIMARY_ADMIN_EMAIL = "klapchyk@gmail.com";

export function isPrimaryAdminEmail(email?: string | null): boolean {
  return typeof email === "string" && email.trim().toLowerCase() === PRIMARY_ADMIN_EMAIL;
}

export interface AdminUserLike {
  id?: string | null | undefined;
  uid?: string | null | undefined;
  email?: string | null | undefined;
  role?: string | null | undefined;
  status?: string | null | undefined;
  isPrimaryAdmin?: boolean | null | undefined;
}

/**
 * Returns true strictly for the active Primary Administrator (project owner).
 * Checks explicit DB flag `isPrimaryAdmin` first, with safe canonical email fallback
 * so production works seamlessly even before Migration 0018 is applied.
 */
export function isPrimaryAdminUser(user?: AdminUserLike | null): boolean {
  if (!user) return false;
  if (user.role !== "admin") return false;
  if (user.status === "blocked") return false;
  return Boolean(user.isPrimaryAdmin) || isPrimaryAdminEmail(user.email);
}

/**
 * Returns true if the target account represents the Primary Administrator
 * regardless of current status check (used to protect the owner account from any mutation/deletion).
 */
export function isProtectedPrimaryAdminTarget(target?: AdminUserLike | null): boolean {
  if (!target) return false;
  return Boolean(target.isPrimaryAdmin) || (target.role === "admin" && isPrimaryAdminEmail(target.email));
}

/**
 * Enforces strict separation between Primary Admin and Appointed Admins:
 * - No one can demote, block, or delete the Primary Admin or themselves.
 * - Only the Primary Admin can appoint, demote, block, unblock, or delete another admin.
 * - Appointed admins can manage regular travelers and hosts only.
 */
export function canActorManageTargetAdmin(
  actorIsPrimaryAdmin: boolean,
  actorUidOrId: string | null | undefined,
  target: AdminUserLike,
): { allowed: boolean; reason?: string } {
  if (isProtectedPrimaryAdminTarget(target)) {
    return {
      allowed: false,
      reason: "Неможливо змінювати права, блокувати або видаляти головного адміністратора.",
    };
  }
  if (
    actorUidOrId &&
    (target.id === actorUidOrId || target.uid === actorUidOrId)
  ) {
    return {
      allowed: false,
      reason: "Неможливо змінювати власну роль адміністратора або блокувати власний акаунт.",
    };
  }
  if (target.role === "admin" && !actorIsPrimaryAdmin) {
    return {
      allowed: false,
      reason: "Лише головний адміністратор має право керувати іншими адміністраторами.",
    };
  }
  return { allowed: true };
}

export type GranularAdminPermissionKey =
  | "siteSettings"
  | "commissionsFinance"
  | "bankingRequisites"
  | "usersListings";

export type GranularAdminPermissions = Record<GranularAdminPermissionKey, boolean>;

export const ADMIN_PERMISSION_KEYS: readonly GranularAdminPermissionKey[] = [
  "siteSettings",
  "commissionsFinance",
  "bankingRequisites",
  "usersListings",
] as const;

export const ADMIN_PERMISSION_DB_KEY_MAP: Record<GranularAdminPermissionKey, string> = {
  siteSettings: "site_settings",
  commissionsFinance: "commissions_finance",
  bankingRequisites: "banking_requisites",
  usersListings: "users_listings",
};

export const FULL_ADMIN_PERMISSIONS: GranularAdminPermissions = {
  siteSettings: true,
  commissionsFinance: true,
  bankingRequisites: true,
  usersListings: true,
};

export const NONE_ADMIN_PERMISSIONS: GranularAdminPermissions = {
  siteSettings: false,
  commissionsFinance: false,
  bankingRequisites: false,
  usersListings: false,
};

export interface AdminPermissionMeta {
  key: GranularAdminPermissionKey;
  dbKey: string;
  label: string;
  shortLabel: string;
  description: string;
}

export const ADMIN_PERMISSION_META: readonly AdminPermissionMeta[] = [
  {
    key: "siteSettings",
    dbKey: "site_settings",
    label: "Налаштування сайту",
    shortLabel: "Сайт",
    description: "Загальні параметри платформи, модерація, категорії, області, юридичні документи, режими та очищення тестових даних.",
  },
  {
    key: "commissionsFinance",
    dbKey: "commissions_finance",
    label: "Комісії та фінансові налаштування",
    shortLabel: "Комісії",
    description: "Глобальні, категорійні та індивідуальні ставки комісії, облік боргів, підтвердження оплат комісії, виплати, повернення та фінансовий аудит.",
  },
  {
    key: "bankingRequisites",
    dbKey: "banking_requisites",
    label: "Банківські картки та платіжні реквізити",
    shortLabel: "Реквізити",
    description: "IBAN, 16-значна банківська картка, отримувач, назва банку, МФО, шаблон призначення платежу, канали прийому та посилання на оплату комісії.",
  },
  {
    key: "usersListings",
    dbKey: "users_listings",
    label: "Користувачі та оголошення",
    shortLabel: "Користувачі й об'єкти",
    description: "Модерація, редагування та видалення оголошень, керування користувачами, блокування, тестувальники, бронювання, відгуки та підтримка.",
  },
] as const;

/**
 * Normalizes granular admin permissions from either camelCase (client/API) or snake_case (Postgres JSONB).
 * - Primary Administrator ALWAYS resolves to full access (all true).
 * - When `raw` is null/undefined (legacy appointed admin before Migration 0020), defaults to full access
 *   for backward compatibility until the Primary Admin restricts individual permissions.
 * - When `raw` is an explicit object, missing keys fail closed (`false`).
 */
export function normalizeAdminPermissions(
  raw?: Partial<Record<string, unknown>> | null,
  isPrimaryAdmin = false,
): GranularAdminPermissions {
  if (isPrimaryAdmin) {
    return { ...FULL_ADMIN_PERMISSIONS };
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ...FULL_ADMIN_PERMISSIONS };
  }
  const readBool = (camel: GranularAdminPermissionKey, snake: string): boolean => {
    if (typeof raw[camel] === "boolean") return raw[camel] as boolean;
    if (typeof raw[snake] === "boolean") return raw[snake] as boolean;
    return false;
  };
  return {
    siteSettings: readBool("siteSettings", "site_settings"),
    commissionsFinance: readBool("commissionsFinance", "commissions_finance"),
    bankingRequisites: readBool("bankingRequisites", "banking_requisites"),
    usersListings: readBool("usersListings", "users_listings"),
  };
}

/**
 * Validates and converts an API/UI permissions object into PostgreSQL snake_case JSONB.
 * Rejects non-object inputs or unknown/non-boolean values when strict validation is requested.
 */
export function toDbAdminPermissions(
  perms: Partial<Record<string, unknown>>,
): Record<"site_settings" | "commissions_finance" | "banking_requisites" | "users_listings", boolean> {
  const normalized = normalizeAdminPermissions(perms, false);
  return {
    site_settings: normalized.siteSettings,
    commissions_finance: normalized.commissionsFinance,
    banking_requisites: normalized.bankingRequisites,
    users_listings: normalized.usersListings,
  };
}

export interface AdminPermissionActor extends AdminUserLike {
  isAdmin?: boolean | null | undefined;
  adminPermissions?: Partial<Record<string, unknown>> | null | undefined;
}

/**
 * Evaluates whether an active administrator has a specific granular permission.
 * Primary Admin always returns true; blocked or non-admin users always return false.
 */
export function hasAdminPermission(
  actor: AdminPermissionActor | null | undefined,
  permission: GranularAdminPermissionKey,
): boolean {
  if (!actor) return false;
  if (actor.status === "blocked") return false;
  const isAdminActor = actor.role === "admin" || Boolean(actor.isAdmin);
  if (!isAdminActor) return false;
  if (Boolean(actor.isPrimaryAdmin) || isPrimaryAdminEmail(actor.email)) {
    return true;
  }
  return normalizeAdminPermissions(actor.adminPermissions, false)[permission];
}

export const BANKING_REQUISITE_SETTINGS_KEYS = new Set<string>([
  "operatorIban",
  "operatorBankCard",
  "operatorCardHolder",
  "operatorBankName",
  "operatorMfo",
  "operatorPaymentPurposeTemplate",
  "operatorPaymentChannels",
  "operatorActivePaymentMethod",
  "operatorPaymentNote",
  "operatorCommissionPaymentUrl",
  "hostCommissionOnlinePayEnabled",
]);

export const COMMISSION_FINANCE_SETTINGS_KEYS = new Set<string>([
  "commissionPct",
  "providerFeePct",
  "categoryCommissions",
  "commissionDueDays",
  "overdueRestrictionDays",
  "stayConfirmationWindowDays",
]);

export const SITE_SETTINGS_KEYS = new Set<string>([
  "platformName",
  "supportEmail",
  "defaultCurrency",
  "premoderation",
  "minPhotos",
  "maxPhotos",
  "minDescription",
  "moderationSlaHours",
  "autoFlagComplaints",
  "notifyNewListing",
  "notifyComplaint",
  "notifyPayout",
  "notifyDigest",
  "showDemoListings",
  "testModeEnabled",
  "livePaymentsEnabled",
  "operatorLegalName",
  "operatorStatus",
  "operatorEdrpou",
  "operatorAddress",
  "operatorContactEmail",
]);

/**
 * Returns the exact list of granular permissions required to apply a partial `Settings` patch.
 */
export function getRequiredPermissionsForSettingsPatch(
  patch: Record<string, unknown>,
): GranularAdminPermissionKey[] {
  const required = new Set<GranularAdminPermissionKey>();
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    if (BANKING_REQUISITE_SETTINGS_KEYS.has(key)) {
      required.add("bankingRequisites");
    } else if (COMMISSION_FINANCE_SETTINGS_KEYS.has(key)) {
      required.add("commissionsFinance");
    } else if (SITE_SETTINGS_KEYS.has(key)) {
      required.add("siteSettings");
    } else {
      // Fail-closed: unknown settings field defaults to siteSettings
      required.add("siteSettings");
    }
  }
  return Array.from(required);
}


