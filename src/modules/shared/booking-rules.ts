import { addDays, nightsBetween, toISODate } from "./format";
import { hasBlockedNight } from "./pricing";
import type { Booking, Listing } from "./types";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidISODate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return false;
  return new Date(parsed).toISOString().slice(0, 10) === value;
}

/**
 * Expands an inclusive [from, to] date interval into sorted ISO YYYY-MM-DD dates.
 * Returns empty array if invalid or if `from > to`. Caps at 730 days to stay safe.
 */
export function expandInclusiveDates(from: string, to: string): string[] {
  if (!isValidISODate(from) || !isValidISODate(to) || from > to) return [];
  const totalDays = Math.min(730, nightsBetween(from, to) + 1);
  const out: string[] = [];
  for (let i = 0; i < totalDays; i += 1) {
    out.push(addDays(from, i));
  }
  return out;
}

/** Returns every ISO YYYY-MM-DD date in a calendar month (month is 0-indexed: 0 = Jan, 11 = Dec). */
export function getMonthDates(year: number, monthIndex: number): string[] {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const out: string[] = [];
  for (let d = 1; d <= daysInMonth; d += 1) {
    out.push(toISODate(new Date(year, monthIndex, d)));
  }
  return out;
}

/** Returns every ISO YYYY-MM-DD date across `monthCount` consecutive months starting at (year, monthIndex). */
export function getMultiMonthDates(
  year: number,
  monthIndex: number,
  monthCount: number,
): string[] {
  const safeCount = Math.max(1, Math.min(12, Math.round(monthCount)));
  const out: string[] = [];
  for (let offset = 0; offset < safeCount; offset += 1) {
    const dt = new Date(year, monthIndex + offset, 1);
    out.push(...getMonthDates(dt.getFullYear(), dt.getMonth()));
  }
  return out;
}

/**
 * Returns true if a booking currently blocks calendar nights `[from, to)`.
 * - Active bookings: confirmed, checked_in, awaiting_stay_confirmation
 * - Unexpired legacy bookings: pending, awaiting_payment (when expiresAt is absent or in the future)
 * - NEVER blocks: cancelled, rejected, no_show, completed, early_checkout, needs_review
 */
export function isBookingBlockingDates(
  b: Pick<Booking, "status" | "expiresAt">,
  nowMs = Date.now(),
): boolean {
  if (
    b.status === "confirmed" ||
    b.status === "checked_in" ||
    b.status === "awaiting_stay_confirmation"
  ) {
    return true;
  }
  if (b.status === "pending" || b.status === "awaiting_payment") {
    if (!b.expiresAt) return true;
    const exp = Date.parse(b.expiresAt);
    return !Number.isFinite(exp) || exp > nowMs;
  }
  return false;
}

/**
 * Collects all occupied nights (`[checkIn, checkOut)`) for active bookings of a listing
 * (confirmed/checked_in/awaiting_stay_confirmation + unexpired legacy pending/awaiting_payment).
 * Checkout day itself is NOT occupied — a new guest can check in on the previous guest's check-out date.
 */
export function getBookedDatesForListing(
  listingId: string,
  bookings: Pick<Booking, "id" | "listingId" | "status" | "from" | "to" | "isTest" | "expiresAt">[],
  opts?: { includeTest?: boolean; nowMs?: number },
): {
  dates: Set<string>;
  byDate: Map<
    string,
    Pick<Booking, "id" | "listingId" | "status" | "from" | "to" | "isTest" | "expiresAt">
  >;
} {
  const dates = new Set<string>();
  const byDate = new Map<
    string,
    Pick<Booking, "id" | "listingId" | "status" | "from" | "to" | "isTest" | "expiresAt">
  >();
  const nowMs = opts?.nowMs ?? Date.now();
  for (const b of bookings) {
    if (b.listingId !== listingId) continue;
    if (!isBookingBlockingDates(b, nowMs)) continue;
    if (!opts?.includeTest && b.isTest) continue;
    const nights = nightsBetween(b.from, b.to);
    for (let i = 0; i < nights; i += 1) {
      const iso = addDays(b.from, i);
      dates.add(iso);
      byDate.set(iso, b);
    }
  }
  return { dates, byDate };
}

/** Finds any dates in `candidateDates` that already belong to a confirmed booking night. */
export function findBookedConflictsInDates(
  listingId: string,
  bookings: Pick<Booking, "id" | "listingId" | "status" | "from" | "to" | "isTest">[],
  candidateDates: string[],
  opts?: { includeTest?: boolean },
): string[] {
  const { dates } = getBookedDatesForListing(listingId, bookings, opts);
  return candidateDates.filter((d) => dates.has(d));
}

/**
 * Checks whether `candidateTo` is a valid check-out date for `selectedFrom`
 * given `bookedDates` and `blockedDates` sets.
 *
 * Rule: Every NIGHT in `[selectedFrom, candidateTo)` must be free (neither booked nor owner-blocked).
 * The check-out date `candidateTo` itself MAY be booked or blocked (another guest checking in that afternoon).
 */
export function isValidStayRange(
  selectedFrom: string,
  candidateTo: string,
  bookedDates: Set<string>,
  blockedDates: Set<string>,
): boolean {
  if (!isValidISODate(selectedFrom) || !isValidISODate(candidateTo)) return false;
  if (candidateTo <= selectedFrom) return false;
  const nights = nightsBetween(selectedFrom, candidateTo);
  for (let i = 0; i < nights; i += 1) {
    const night = addDays(selectedFrom, i);
    if (bookedDates.has(night) || blockedDates.has(night)) return false;
  }
  return true;
}

/** One availability check for catalogue, form and browser-store writes. */
export function bookingIssue(
  listing: Pick<Listing, "id" | "minNights" | "guests" | "blockedDates" | "icalBlocks">,
  bookings: Pick<Booking, "listingId" | "status" | "from" | "to" | "expiresAt">[],
  from: string,
  to: string,
  guests: number,
  today = toISODate(new Date()),
): string {
  if (!isValidISODate(from) || !isValidISODate(to)) return "Оберіть коректні дати";
  if (from < today) return "Дата заїзду не може бути в минулому";
  const nights = nightsBetween(from, to);
  if (nights < listing.minNights) return `Мінімальний термін — ${listing.minNights} ночей`;
  if (!Number.isInteger(guests) || guests < 1 || guests > listing.guests) {
    return "Перевищено кількість гостей";
  }
  if (hasBlockedNight(listing.blockedDates, from, to)) {
    return "Частина цих дат закрита власником";
  }
  // External iCal blocks (Airbnb, Booking.com, other synced calendars)
  if (listing.icalBlocks && listing.icalBlocks.length > 0) {
    const conflict = listing.icalBlocks.find(
      (blk) =>
        isValidISODate(blk.startDate) &&
        isValidISODate(blk.endDate) &&
        from < blk.endDate &&
        to > blk.startDate,
    );
    if (conflict) {
      const sourceLabel =
        conflict.sourcePlatform === "airbnb"
          ? "Airbnb"
          : conflict.sourcePlatform === "booking"
            ? "Booking.com"
            : "зовнішньому календарі";
      return `Обрані дати зайняті в синхронізованому календарі (${sourceLabel})`;
    }
  }
  // Half-open interval [from, to): allows check-out day === next check-in day!
  // Includes active confirmed/checked_in/awaiting_stay_confirmation AND unexpired legacy pending/awaiting_payment.
  const nowMs = Date.now();
  if (
    bookings.some(
      (b) =>
        b.listingId === listing.id &&
        isBookingBlockingDates(b, nowMs) &&
        from < b.to &&
        to > b.from,
    )
  ) {
    return "Ці дати вже зайняті, оберіть інші дати";
  }
  return "";
}

export const DEFAULT_LISTING_TIMEZONE = "Europe/Kyiv";
export const DEFAULT_CHECKOUT_TIME = "12:00";

const HH_MM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Normalizes a check-out time string like "11:00" or "12:00", falling back to 12:00. */
export function normalizeCheckOutTime(value?: string | null): string {
  const trimmed = (value ?? "").trim();
  if (HH_MM_RE.test(trimmed)) return trimmed;
  const match = trimmed.match(/(\d{1,2}):(\d{2})/);
  if (match) {
    const h = Number(match[1]);
    const m = Number(match[2]);
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    }
  }
  return DEFAULT_CHECKOUT_TIME;
}

/** Validates an IANA timezone name, falling back to Europe/Kyiv. */
export function normalizeTimezone(value?: string | null): string {
  const candidate = (value ?? "").trim() || DEFAULT_LISTING_TIMEZONE;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: candidate }).format(new Date());
    return candidate;
  } catch {
    return DEFAULT_LISTING_TIMEZONE;
  }
}

function getTimeZoneOffsetMs(utcMs: number, timeZone: string): number {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const parts = dtf.formatToParts(new Date(utcMs));
  const map: Record<string, number> = {};
  for (const p of parts) {
    if (p.type !== "literal") map[p.type] = Number(p.value);
  }
  const asUtc = Date.UTC(
    map["year"] ?? 1970,
    (map["month"] ?? 1) - 1,
    map["day"] ?? 1,
    map["hour"] ?? 0,
    map["minute"] ?? 0,
    map["second"] ?? 0,
  );
  return asUtc - utcMs;
}

/**
 * Computes the exact UTC ISO timestamp for a local check-out date + HH:MM time in the listing's IANA timezone
 * (DST-safe via two-pass offset resolution).
 */
export function computeCheckoutTimestampIso(
  checkOutDate: string,
  checkOutTime?: string | null,
  timezone?: string | null,
): string {
  const safeDate = isValidISODate(checkOutDate) ? checkOutDate : toISODate(new Date());
  const safeTime = normalizeCheckOutTime(checkOutTime);
  const safeTz = normalizeTimezone(timezone);
  const [yStr, mStr, dStr] = safeDate.split("-");
  const [hStr, minStr] = safeTime.split(":");
  const wallUtcGuess = Date.UTC(
    Number(yStr),
    Number(mStr) - 1,
    Number(dStr),
    Number(hStr),
    Number(minStr),
    0,
    0,
  );
  // Two-pass resolution ensures exact accuracy across DST transitions (e.g. Europe/Kyiv EET <-> EEST)
  const offset1 = getTimeZoneOffsetMs(wallUtcGuess, safeTz);
  const candidate1 = wallUtcGuess - offset1;
  const offset2 = getTimeZoneOffsetMs(candidate1, safeTz);
  const finalUtcMs = wallUtcGuess - offset2;
  return new Date(finalUtcMs).toISOString();
}

/**
 * Returns true strictly when the booking's exact check-out timestamp (check-out date + check-out time in timezone)
 * is at or before `referenceNow`.
 */
export function hasCheckoutTimePassed(
  booking: Pick<Booking, "to" | "checkOutTime" | "timezone" | "checkoutAt">,
  referenceNow: Date | string = new Date(),
): boolean {
  const nowMs =
    typeof referenceNow === "string"
      ? isValidISODate(referenceNow)
        ? Date.parse(`${referenceNow}T23:59:59.999Z`)
        : Date.parse(referenceNow)
      : referenceNow.getTime();
  if (!Number.isFinite(nowMs)) return false;

  const checkoutMs =
    booking.checkoutAt && Number.isFinite(Date.parse(booking.checkoutAt))
      ? Date.parse(booking.checkoutAt)
      : Date.parse(computeCheckoutTimestampIso(booking.to, booking.checkOutTime, booking.timezone));
  if (!Number.isFinite(checkoutMs)) return false;

  return nowMs >= checkoutMs;
}

/**
 * Returns true if the booking currently has an unresolved dispute, reported problem, or non-stay outcome
 * that MUST block automatic completion and automatic commission accrual until resolved.
 */
export function hasOpenBookingIssueOrDispute(
  booking: Pick<
    Booking,
    | "status"
    | "disputeOpenedAt"
    | "disputeResolvedAt"
    | "hostStayConfirmation"
    | "travelerStayConfirmation"
    | "hostPaymentStatus"
  >,
): boolean {
  if (booking.status === "needs_review" || booking.status === "no_show" || booking.status === "cancelled" || booking.status === "rejected") {
    return true;
  }
  if (booking.disputeOpenedAt && !booking.disputeResolvedAt) {
    return true;
  }
  if (booking.hostStayConfirmation === "no_show" || booking.hostStayConfirmation === "issue") {
    return true;
  }
  if (booking.travelerStayConfirmation === "no_show" || booking.travelerStayConfirmation === "issue") {
    return true;
  }
  if (booking.hostPaymentStatus === "disputed" && !booking.disputeResolvedAt) {
    return true;
  }
  return false;
}

/**
 * Recalculates checkOutTime, timezone, and UTC checkoutAt whenever check-out date,
 * check-out time, or timezone changes on a booking (DST-accurate).
 */
export function recalculateBookingCheckoutTiming<
  T extends Pick<Booking, "to" | "checkOutTime" | "timezone" | "checkoutAt">,
>(
  booking: T,
  patch?: { to?: string; checkOutTime?: string | null; timezone?: string | null },
): T & { checkOutTime: string; timezone: string; checkoutAt: string } {
  const nextTo = patch?.to ?? booking.to;
  const nextTime = normalizeCheckOutTime(
    patch?.checkOutTime !== undefined ? patch.checkOutTime : booking.checkOutTime,
  );
  const nextTz = normalizeTimezone(
    patch?.timezone !== undefined ? patch.timezone : booking.timezone,
  );
  const nextCheckoutAt = computeCheckoutTimestampIso(nextTo, nextTime, nextTz);
  return {
    ...booking,
    to: nextTo,
    checkOutTime: nextTime,
    timezone: nextTz,
    checkoutAt: nextCheckoutAt,
  };
}

/**
 * Event B guard: returns true ONLY when actual stay has been explicitly verified
 * (never solely because checkout time elapsed or because no complaint was filed).
 *
 * Verified proof sources:
 * 1. Explicit stayVerifiedAt timestamp (from host stay confirmation, host payment confirmation, mutual check-in, or admin resolution)
 * 2. hostStayConfirmation === "confirmed"
 * 3. hostPaymentStatus === "owner_confirmed"
 * 4. mutualCheckInConfirmedAt is set
 * 5. Admin dispute resolution explicitly confirming stay with commissionEligible === true
 */
export function isBookingVerifiedForCommission(
  booking: Pick<
    Booking,
    | "status"
    | "commissionEligible"
    | "stayVerifiedAt"
    | "hostStayConfirmation"
    | "hostPaymentStatus"
    | "mutualCheckInConfirmedAt"
    | "disputeResolvedAt"
    | "disputeResolution"
  >,
): boolean {
  if (booking.commissionEligible === false) return false;
  if (booking.status !== "completed" && booking.status !== "early_checkout") return false;
  if (booking.stayVerifiedAt) return true;
  if (booking.hostStayConfirmation === "confirmed") return true;
  if (booking.hostPaymentStatus === "owner_confirmed") return true;
  if (booking.mutualCheckInConfirmedAt) return true;
  if (
    booking.commissionEligible === true &&
    Boolean(booking.disputeResolvedAt) &&
    Boolean(booking.disputeResolution && booking.disputeResolution.trim().length >= 5)
  ) {
    return true;
  }
  return false;
}


