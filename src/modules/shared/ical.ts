import { isValidISODate } from "./booking-rules";
import { addDays } from "./format";
import type { Booking, IcalCalendarBlock, IcalSourcePlatform, Listing } from "./types";

export interface ParsedIcsEvent {
  uid: string;
  startDate: string; // YYYY-MM-DD (inclusive check-in)
  endDate: string; // YYYY-MM-DD (exclusive check-out)
  summary: string;
  status?: string;
}

export interface IcalUrlValidationResult {
  ok: boolean;
  normalizedUrl?: string;
  error?: string;
}

const PRIVATE_HOST_PATTERNS: RegExp[] = [
  /^localhost$/i,
  /\.localhost$/i,
  /\.local$/i,
  /\.internal$/i,
  /\.home\.arpa$/i,
  /^127\./,
  /^10\./,
  /^0\./,
  /^169\.254\./, // Link-local / cloud metadata (169.254.169.254)
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./, // CGNAT 100.64.0.0/10
  /^198\.(18|19)\./, // Benchmark
  /^22[4-9]\.|^2[3-5]\d\./, // Multicast / reserved
];

function isPrivateOrLocalIpv6(host: string): boolean {
  const clean = host.replace(/^\[|\]$/g, "").toLowerCase();
  if (!clean.includes(":")) return false;
  if (clean === "::1" || clean === "::") return true;
  if (clean.startsWith("fe80:") || clean.startsWith("fc") || clean.startsWith("fd")) return true;
  if (clean.startsWith("::ffff:")) {
    const v4 = clean.slice("::ffff:".length);
    return PRIVATE_HOST_PATTERNS.some((re) => re.test(v4));
  }
  return false;
}

/**
 * Validates an external iCal URL with strict SSRF defenses:
 * - HTTPS only (no file://, http://, ftp://, data:, etc.)
 * - No embedded credentials
 * - Standard port 443 only
 * - Blocks localhost, loopback, RFC1918, CGNAT, cloud metadata (169.254.169.254), and IPv6 local addresses
 */
export function validateIcalFeedUrl(rawUrl: string): IcalUrlValidationResult {
  const trimmed = String(rawUrl ?? "").trim();
  if (!trimmed) {
    return { ok: false, error: "Вкажіть URL зовнішнього iCal-календаря (.ics)." };
  }
  if (trimmed.length > 2048) {
    return { ok: false, error: "URL календаря занадто довгий (макс. 2048 символів)." };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: "Некоректний формат URL. Використовуйте повне HTTPS-посилання." };
  }

  if (parsed.protocol !== "https:") {
    return {
      ok: false,
      error: "З міркувань безпеки підтримуються лише захищені посилання HTTPS (https://...).",
    };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: "URL календаря не може містити логін або пароль." };
  }
  if (parsed.port && parsed.port !== "443") {
    return { ok: false, error: "Дозволено лише стандартний HTTPS-порт (443)." };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!hostname || !hostname.includes(".")) {
    return { ok: false, error: "Вкажіть коректне публічне доменне ім'я календаря." };
  }
  if (
    PRIVATE_HOST_PATTERNS.some((re) => re.test(hostname)) ||
    isPrivateOrLocalIpv6(hostname) ||
    /^\d+$/.test(hostname) // Decimal IP obfuscation
  ) {
    return {
      ok: false,
      error: "Посилання на локальні або внутрішні мережеві адреси заборонені.",
    };
  }

  return { ok: true, normalizedUrl: parsed.toString() };
}

export function detectIcalSourcePlatform(rawUrl: string): IcalSourcePlatform {
  const lower = String(rawUrl ?? "").toLowerCase();
  if (lower.includes("airbnb.")) return "airbnb";
  if (lower.includes("booking.com")) return "booking";
  return "other";
}

function parseIcsDateValue(rawValue: string): string | null {
  const clean = rawValue.trim();
  // Match YYYYMMDD or YYYYMMDDTHHMMSS(Z)
  const m = clean.match(/^(\d{4})(\d{2})(\d{2})/);
  if (!m) return null;
  const iso = `${m[1]}-${m[2]}-${m[3]}`;
  return isValidISODate(iso) ? iso : null;
}

function unescapeIcsText(value: string): string {
  return value
    .replace(/\\n/gi, " ")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\")
    .trim();
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function toIcsDateCompact(iso: string): string {
  return iso.replaceAll("-", "");
}

function formatUtcStamp(date = new Date()): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

/**
 * Parses an RFC 5545 iCalendar (.ics) string into deduplicated date ranges.
 * - Unfolds folded lines (CRLF/LF followed by space or tab)
 * - Skips STATUS:CANCELLED events
 * - Handles DATE and DATE-TIME values
 * - Guarantees endDate > startDate (for single-day events without DTEND, uses startDate + 1 day)
 */
export function parseIcsEvents(icsText: string): ParsedIcsEvent[] {
  if (!icsText || typeof icsText !== "string") return [];
  // RFC 5545 line unfolding
  const unfolded = icsText.replace(/\r\n[ \t]/g, "").replace(/\n[ \t]/g, "");
  const lines = unfolded.split(/\r?\n/);

  const events: ParsedIcsEvent[] = [];
  const seenKeys = new Set<string>();

  let inEvent = false;
  let uid = "";
  let dtStart = "";
  let dtEnd = "";
  let summary = "";
  let status = "";

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.toUpperCase() === "BEGIN:VEVENT") {
      inEvent = true;
      uid = "";
      dtStart = "";
      dtEnd = "";
      summary = "";
      status = "";
      continue;
    }

    if (line.toUpperCase() === "END:VEVENT") {
      if (inEvent) {
        const startIso = parseIcsDateValue(dtStart);
        let endIso = parseIcsDateValue(dtEnd);
        if (startIso) {
          if (!endIso || endIso <= startIso) {
            endIso = addDays(startIso, 1);
          }
          if (status.toUpperCase() !== "CANCELLED") {
            const cleanUid = uid.trim() || `${startIso}_${endIso}`;
            const dedupeKey = `${cleanUid}::${startIso}::${endIso}`;
            if (!seenKeys.has(dedupeKey)) {
              seenKeys.add(dedupeKey);
              events.push({
                uid: cleanUid.slice(0, 180),
                startDate: startIso,
                endDate: endIso,
                summary: unescapeIcsText(summary || "Зайнято (зовнішній календар)").slice(0, 120),
                ...(status ? { status: status.toUpperCase() } : {}),
              });
            }
          }
        }
      }
      inEvent = false;
      continue;
    }

    if (!inEvent) continue;

    const colonIdx = line.indexOf(":");
    if (colonIdx <= 0) continue;
    const rawProp = line.slice(0, colonIdx).toUpperCase();
    const value = line.slice(colonIdx + 1);
    const propName = rawProp.split(";")[0] ?? "";

    if (propName === "UID") uid = value;
    else if (propName === "DTSTART") dtStart = value;
    else if (propName === "DTEND") dtEnd = value;
    else if (propName === "SUMMARY") summary = value;
    else if (propName === "STATUS") status = value;
  }

  return events.sort((a, b) => a.startDate.localeCompare(b.startDate));
}

/** Converts parsed ICS events into normalized IcalCalendarBlock objects for a specific feed. */
export function buildBlocksFromIcsEvents(
  listingId: string,
  feedId: string,
  sourcePlatform: IcalSourcePlatform,
  events: ParsedIcsEvent[],
  syncedAt = new Date().toISOString(),
): IcalCalendarBlock[] {
  return events.map((ev, idx) => ({
    id: `icb-${feedId}-${idx + 1}-${ev.startDate.replaceAll("-", "")}`,
    listingId,
    feedId,
    sourceType: "ical_import",
    sourcePlatform,
    externalUid: ev.uid,
    summary: ev.summary || "Зайнято (зовнішній календар)",
    startDate: ev.startDate,
    endDate: ev.endDate,
    updatedAt: syncedAt,
  }));
}

/** Collapses sorted individual ISO dates (e.g. manual host blockedDates) into contiguous [start, end) ranges. */
export function collapseIsoDatesToRanges(dates: string[]): Array<{ startDate: string; endDate: string }> {
  const uniqueSorted = Array.from(new Set(dates.filter(isValidISODate))).sort();
  if (uniqueSorted.length === 0) return [];

  const ranges: Array<{ startDate: string; endDate: string }> = [];
  let rangeStart = uniqueSorted[0]!;
  let prev = rangeStart;

  for (let i = 1; i < uniqueSorted.length; i += 1) {
    const cur = uniqueSorted[i]!;
    if (addDays(prev, 1) === cur) {
      prev = cur;
    } else {
      ranges.push({ startDate: rangeStart, endDate: addDays(prev, 1) });
      rangeStart = cur;
      prev = cur;
    }
  }
  ranges.push({ startDate: rangeStart, endDate: addDays(prev, 1) });
  return ranges;
}

/**
 * Generates an RFC 5545 iCalendar (.ics) feed for a listing.
 * PRIVACY GUARANTEE: NEVER includes guest names, phones, emails, booking totals, or commissions!
 * Exports only confirmed/active ROVVELA bookings and manual host blocks with generic summaries.
 */
export function buildListingIcsFeed(params: {
  listing: Pick<Listing, "id" | "title" | "blockedDates">;
  bookings: Array<Pick<Booking, "id" | "listingId" | "status" | "from" | "to" | "isTest">>;
  generatedAt?: Date;
}): string {
  const stamp = formatUtcStamp(params.generatedAt ?? new Date());
  const calName = escapeIcsText(`ROVVELA — ${params.listing.title || params.listing.id}`);
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ROVVELA//Calendar Sync 1.0//UK",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${calName}`,
  ];

  const activeBookingStatuses = new Set(["confirmed", "checked_in", "awaiting_stay_confirmation"]);
  const activeBookings = params.bookings
    .filter(
      (b) =>
        b.listingId === params.listing.id &&
        !b.isTest &&
        activeBookingStatuses.has(b.status) &&
        isValidISODate(b.from) &&
        isValidISODate(b.to) &&
        b.to > b.from,
    )
    .sort((a, b) => a.from.localeCompare(b.from));

  for (const b of activeBookings) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:rovvela-booking-${b.id}@rovvela.com`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${toIcsDateCompact(b.from)}`,
      `DTEND;VALUE=DATE:${toIcsDateCompact(b.to)}`,
      "SUMMARY:ROVVELA — Reserved",
      "DESCRIPTION:Unavailable dates synced from ROVVELA.",
      "STATUS:CONFIRMED",
      "TRANSP:OPAQUE",
      "END:VEVENT",
    );
  }

  const manualRanges = collapseIsoDatesToRanges(params.listing.blockedDates ?? []);
  for (const range of manualRanges) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:rovvela-block-${params.listing.id}-${toIcsDateCompact(range.startDate)}-${toIcsDateCompact(range.endDate)}@rovvela.com`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${toIcsDateCompact(range.startDate)}`,
      `DTEND;VALUE=DATE:${toIcsDateCompact(range.endDate)}`,
      "SUMMARY:ROVVELA — Blocked",
      "DESCRIPTION:Host unavailable dates on ROVVELA.",
      "STATUS:CONFIRMED",
      "TRANSP:OPAQUE",
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  return `${lines.join("\r\n")}\r\n`;
}

/** Checks whether a requested half-open stay [from, to) overlaps any external iCal block. */
export function findOverlappingIcalBlock(
  blocks: IcalCalendarBlock[] | undefined,
  from: string,
  to: string,
): IcalCalendarBlock | null {
  if (!blocks || blocks.length === 0 || !isValidISODate(from) || !isValidISODate(to)) return null;
  for (const block of blocks) {
    if (!isValidISODate(block.startDate) || !isValidISODate(block.endDate)) continue;
    if (from < block.endDate && to > block.startDate) {
      return block;
    }
  }
  return null;
}

/** Generates a browser/Node-safe random secret token (48 hex characters) for iCal export URLs. */
export function generateIcalExportToken(): string {
  const bytes = new Uint8Array(24);
  if (typeof globalThis.crypto !== "undefined" && typeof globalThis.crypto.getRandomValues === "function") {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
