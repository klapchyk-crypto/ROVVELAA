import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import {
  getCanonicalOrigin,
  getProductionOrigin,
  isDeprecatedOrigin,
  isVercelPreviewOrigin,
  SITE_EMAILS,
} from "../lib/site-config";
import {
  calcPrice,
  calcRefundQuote,
  DEFAULT_COMMISSION_PCT,
  DEFAULT_PROVIDER_FEE_PCT,
  resolveEffectiveCommissionPct,
  validatePayoutRequisites,
} from "../modules/shared/pricing";
import {
  buildBlocksFromIcsEvents,
  buildListingIcsFeed,
  detectIcalSourcePlatform,
  parseIcsEvents,
  validateIcalFeedUrl,
} from "../modules/shared/ical";
import {
  type GranularAdminPermissionKey,
  hasAdminPermission,
  isPrimaryAdminEmail,
  isProtectedPrimaryAdminTarget,
  normalizeAdminPermissions,
  toDbAdminPermissions,
} from "../modules/shared/rules";
import {
  computeCheckoutTimestampIso,
  hasCheckoutTimePassed,
  isValidISODate,
  normalizeCheckOutTime,
  normalizeTimezone,
} from "../modules/shared/booking-rules";
import { addDays, nightsBetween, toISODate } from "../modules/shared/format";
import type {
  Cancellation,
  Currency,
  IcalSourcePlatform,
  Listing,
  SeasonalPrice,
} from "../modules/shared/types";
import {
  findNearbySettlements,
  loadUkraineGeoCatalog,
  searchUkraineLocations,
} from "../modules/shared/ukraine-geo";
import { getPgAdmin, getPlatformModeFlags, isPgAdminConfigured } from "./pg-admin";
import {
  getPublicSupabaseRuntimeConfig,
  getSupabaseAdmin,
  isSupabaseServerConfigured,
} from "./supabase-admin";
import { type VerifiedCaller, verifyBearerAuth } from "./supabase-auth-verify";
import {
  dispatchPendingAutomationPushNotifications,
  dispatchWebPushNotification,
  getVapidConfig,
  removePushSubscription,
  sanitizeRelativePushUrl,
  savePushSubscription,
  type PushSubscriptionPayload,
} from "./web-push";
import {
  createPaymentStore,
  getPaymentStore,
  setPaymentStoreForTests,
  type ConfiguredPaymentProvider,
  type FinancialAuditEvent,
  type PaymentOrderRecord,
  type PaymentOrderStatus,
  type PaymentStore,
  type PaymentStoreMeta,
} from "./payment-store";

function callerHasPermission(
  caller: VerifiedCaller,
  permission: GranularAdminPermissionKey,
): boolean {
  return hasAdminPermission(
    {
      id: caller.uid,
      email: caller.email,
      role: caller.role ?? (caller.isAdmin ? "admin" : "traveler"),
      isAdmin: caller.isAdmin,
      isPrimaryAdmin: caller.isPrimaryAdmin,
      adminPermissions: caller.adminPermissions,
    },
    permission,
  );
}

const ALLOWED_PERMISSION_INPUT_KEYS = new Set([
  "siteSettings",
  "commissionsFinance",
  "bankingRequisites",
  "usersListings",
  "site_settings",
  "commissions_finance",
  "banking_requisites",
  "users_listings",
]);

function parseStrictPermissionsInput(
  raw: unknown,
): { ok: true; value: ReturnType<typeof normalizeAdminPermissions> } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "Передайте об'єкт прав доступу (permissions)." };
  }
  const obj = raw as Record<string, unknown>;
  for (const [k, v] of Object.entries(obj)) {
    if (!ALLOWED_PERMISSION_INPUT_KEYS.has(k)) {
      return { ok: false, error: `Невідоме право доступу: ${k}` };
    }
    if (typeof v !== "boolean") {
      return { ok: false, error: `Значення права «${k}» повинно бути булевим (true/false).` };
    }
  }
  return { ok: true, value: normalizeAdminPermissions(obj, false) };
}

async function syncBookingPaymentConfirmedInSupabase(order: PaymentOrderRecord | null): Promise<void> {
  if (!order || order.status !== "paid") return;
  try {
    if (isSupabaseServerConfigured()) {
      const admin = getSupabaseAdmin();
      if (admin) {
        await admin.rpc("confirm_booking_payment_atomic", {
          p_booking_id: order.bookingId,
          p_order_id: order.orderId,
          p_provider: order.provider,
          p_mode: order.isTest ? "test" : order.mode,
          p_transaction_ref: order.transactionRef ?? null,
        });
        return;
      }
    }
    const sql = getPgAdmin();
    if (sql) {
      await sql.begin(async (tx) => {
        const txSql = tx as unknown as typeof sql;
        await txSql`select set_config('request.jwt.claim.role', 'service_role', true)`;
        await txSql`
          select public.submit_booking_pay_atomic(
            ${order.bookingId},
            ${order.orderId},
            ${order.provider},
            ${order.isTest ? "test" : order.mode},
            ${order.transactionRef ?? null}
          )
        `;
      });
    }
  } catch {
    // Non-blocking sync: payment webhook ack must still succeed
  }
}

export {
  createPaymentStore,
  getPaymentStore,
  setPaymentStoreForTests,
  type ConfiguredPaymentProvider,
  type FinancialAuditEvent,
  type PaymentOrderRecord,
  type PaymentOrderStatus,
  type PaymentStore,
  type PaymentStoreMeta,
};

// Ephemeral fallback secret for local test_sandbox signatures when PAYMENT_WEBHOOK_SECRET is unset.
const SANDBOX_SECRET =
  process.env["PAYMENT_WEBHOOK_SECRET"]?.trim() || `rovela-sandbox-${randomBytes(16).toString("hex")}`;

function json(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...(extraHeaders ?? {}),
    },
  });
}

function safeHexEqual(aHex: string, bHex: string): boolean {
  const a = Buffer.from(aHex.trim().toLowerCase(), "utf8");
  const b = Buffer.from(bHex.trim().toLowerCase(), "utf8");
  if (a.length === 0 || a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

interface IcalExportMemoryRecord {
  listingId: string;
  title: string;
  token: string;
  blockedDates: string[];
  bookings: Array<{
    id: string;
    listingId: string;
    status: "confirmed" | "checked_in" | "awaiting_stay_confirmation" | "completed" | "cancelled" | "pending";
    from: string;
    to: string;
    isTest?: boolean;
  }>;
}

const icalExportMemoryRegistry = new Map<string, IcalExportMemoryRecord>();

export function registerIcalExportRecordForTests(record: IcalExportMemoryRecord): void {
  icalExportMemoryRegistry.set(record.listingId, record);
}

export function clearIcalExportRegistryForTests(): void {
  icalExportMemoryRegistry.clear();
}

export interface InstantBookingMemoryListing {
  listingId: string;
  title: string;
  hostId: string;
  hostUid?: string;
  price: number;
  currency?: Currency;
  includedGuests?: number;
  extraGuestFee?: number;
  minNights?: number;
  maxGuests?: number;
  checkOutTime?: string;
  timezone?: string;
  commissionPct?: number;
  blockedDates?: string[];
  icalBlocks?: Array<{ startDate: string; endDate: string; sourcePlatform?: string }>;
  hostRestricted?: boolean;
  isDemo?: boolean;
}

export interface InstantBookingMemoryRecord {
  id: string;
  listingId: string;
  travelerId: string;
  travelerUid: string;
  hostId: string;
  hostUid: string;
  from: string;
  to: string;
  checkOutTime: string;
  timezone: string;
  checkoutAt: string;
  guests: number;
  nights: number;
  total: number;
  commission: number;
  commissionPct: number;
  currency: Currency;
  status:
    | "pending"
    | "awaiting_payment"
    | "confirmed"
    | "checked_in"
    | "awaiting_stay_confirmation"
    | "completed"
    | "cancelled"
    | "rejected"
    | "no_show"
    | "needs_review"
    | "early_checkout";
  expiresAt?: string;
  hostStayConfirmation?: "pending" | "confirmed" | "no_show" | "early_checkout";
  hostPaymentStatus?: "awaiting_onsite" | "guest_marked_paid" | "owner_confirmed" | "owner_disputed";
  mutualCheckInConfirmedAt?: string;
  stayVerifiedAt?: string;
  stayVerifiedBy?: "host" | "host_payment" | "mutual_checkin" | "admin";
  commissionEligible?: boolean | null;
  disputeOpenedAt?: string;
  disputeResolvedAt?: string;
  disputeReason?: string;
  disputeResolution?: string;
  completedAt?: string;
  autoCompletedAt?: string;
  createdAt: string;
  isTest?: boolean;
}

export interface InstantBookingMemoryCommission {
  id: string;
  bookingId: string;
  listingId: string;
  hostId: string;
  bookingTotal: number;
  commissionPct: number;
  commissionAmount: number;
  currency: Currency;
  status: "accrued" | "paid";
  accruedAt: string;
}

export interface InstantBookingMemoryNotification {
  role: "traveler" | "host" | "admin";
  userId: string;
  event: string;
  title: string;
  body: string;
  bookingId: string;
  dedupeKey: string;
  createdAt: string;
}

const instantBookingMemory = {
  listings: new Map<string, InstantBookingMemoryListing>(),
  bookings: new Map<string, InstantBookingMemoryRecord>(),
  lockedNights: new Set<string>(),
  commissions: new Map<string, InstantBookingMemoryCommission>(),
  notifications: [] as InstantBookingMemoryNotification[],
};

let automationRunInFlight = false;

export function registerInstantBookingListingForTests(listing: InstantBookingMemoryListing): void {
  instantBookingMemory.listings.set(listing.listingId, listing);
}

export function seedLegacyBookingInMemoryForTests(record: InstantBookingMemoryRecord): void {
  instantBookingMemory.bookings.set(record.id, record);
}

export function getInstantBookingMemoryStateForTests() {
  return {
    listings: instantBookingMemory.listings,
    bookings: instantBookingMemory.bookings,
    lockedNights: instantBookingMemory.lockedNights,
    commissions: instantBookingMemory.commissions,
    notifications: instantBookingMemory.notifications,
  };
}

export function cancelInstantBookingInMemoryForTests(bookingId: string): boolean {
  const b = instantBookingMemory.bookings.get(bookingId);
  if (!b || b.status === "cancelled" || b.status === "completed") return false;
  b.status = "cancelled";
  b.commissionEligible = false;
  for (let i = 0; i < b.nights; i += 1) {
    instantBookingMemory.lockedNights.delete(`${b.listingId}:${addDays(b.from, i)}`);
  }
  return true;
}

export function openDisputeInMemoryForTests(bookingId: string, reason: string): boolean {
  const b = instantBookingMemory.bookings.get(bookingId);
  if (!b) return false;
  b.status = "needs_review";
  b.disputeOpenedAt = new Date().toISOString();
  b.disputeReason = reason;
  return true;
}

export function verifyStayInMemoryForTests(
  bookingId: string,
  mode: "host" | "host_payment" | "mutual_checkin" = "host",
  verifiedAtIso = new Date().toISOString(),
): boolean {
  const b = instantBookingMemory.bookings.get(bookingId);
  if (!b) return false;
  if (b.status === "cancelled" || b.status === "rejected" || b.status === "no_show") return false;
  if (mode === "host") {
    b.hostStayConfirmation = "confirmed";
  } else if (mode === "host_payment") {
    b.hostPaymentStatus = "owner_confirmed";
  } else {
    b.mutualCheckInConfirmedAt = verifiedAtIso;
  }
  b.stayVerifiedAt = verifiedAtIso;
  b.stayVerifiedBy = mode;
  b.commissionEligible = true;
  return true;
}

export function markNoShowInMemoryForTests(bookingId: string): boolean {
  const b = instantBookingMemory.bookings.get(bookingId);
  if (!b) return false;
  if (b.stayVerifiedAt || b.hostStayConfirmation === "confirmed") return false;
  b.status = "no_show";
  b.hostStayConfirmation = "no_show";
  b.commissionEligible = false;
  for (let i = 0; i < b.nights; i += 1) {
    instantBookingMemory.lockedNights.delete(`${b.listingId}:${addDays(b.from, i)}`);
  }
  return true;
}

export function resolveDisputeInMemoryForTests(
  bookingId: string,
  opts: {
    resolution: string;
    outcomeStatus?: "completed" | "no_show" | "cancelled";
    accrueCommission: boolean;
    resolvedAt?: string;
  },
): boolean {
  const b = instantBookingMemory.bookings.get(bookingId);
  if (!b) return false;
  const at = opts.resolvedAt ?? new Date().toISOString();
  const status = opts.outcomeStatus ?? (opts.accrueCommission ? "completed" : "no_show");
  b.status = status;
  b.disputeResolvedAt = at;
  b.disputeResolution = opts.resolution;
  if (status === "completed") {
    b.completedAt = b.completedAt ?? at;
  }
  if (status === "completed" && opts.accrueCommission) {
    b.commissionEligible = true;
    b.stayVerifiedAt = b.stayVerifiedAt ?? at;
    b.stayVerifiedBy = b.stayVerifiedBy ?? "admin";
  } else {
    b.commissionEligible = false;
  }
  return true;
}

export function updateCheckoutTimingInMemoryForTests(
  bookingId: string,
  patch: { to?: string; checkOutTime?: string; timezone?: string },
): string | null {
  const b = instantBookingMemory.bookings.get(bookingId);
  if (!b) return null;
  if (patch.to) b.to = patch.to;
  if (patch.checkOutTime) b.checkOutTime = normalizeCheckOutTime(patch.checkOutTime);
  if (patch.timezone) b.timezone = normalizeTimezone(patch.timezone);
  b.checkoutAt = computeCheckoutTimestampIso(b.to, b.checkOutTime, b.timezone);
  return b.checkoutAt;
}

export function clearInstantBookingMemoryForTests(): void {
  instantBookingMemory.listings.clear();
  instantBookingMemory.bookings.clear();
  instantBookingMemory.lockedNights.clear();
  instantBookingMemory.commissions.clear();
  instantBookingMemory.notifications.length = 0;
  automationRunInFlight = false;
}

function isMemoryBookingBlocking(b: InstantBookingMemoryRecord, nowMs: number): boolean {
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

function isMemoryBookingVerifiedForCommission(b: InstantBookingMemoryRecord): boolean {
  if (b.commissionEligible === false) return false;
  if (b.stayVerifiedAt) return true;
  if (b.hostStayConfirmation === "confirmed") return true;
  if (b.hostPaymentStatus === "owner_confirmed") return true;
  if (b.mutualCheckInConfirmedAt) return true;
  if (
    b.commissionEligible === true &&
    Boolean(b.disputeResolvedAt) &&
    Boolean(b.disputeResolution && b.disputeResolution.trim().length >= 5)
  ) {
    return true;
  }
  return false;
}

function pushMemoryNotificationOnce(item: InstantBookingMemoryNotification): boolean {
  if (
    instantBookingMemory.notifications.some(
      (n) => n.dedupeKey === item.dedupeKey && n.role === item.role,
    )
  ) {
    return false;
  }
  instantBookingMemory.notifications.push(item);
  return true;
}

function runMemoryAutomationCycle(referenceNowIso: string): {
  autoCompletedStays: number;
  commissionsAccrued: number;
  skippedDisputed: number;
  skippedUnverified: number;
  referenceNow: string;
} {
  let autoCompletedStays = 0;
  let commissionsAccrued = 0;
  let skippedDisputed = 0;
  let skippedUnverified = 0;

  // Step A (Separate Event A): Auto-complete ended stays after check-out date + check-out time.
  // NEVER marks stay as verified and NEVER accrues commission purely because checkout elapsed.
  for (const b of instantBookingMemory.bookings.values()) {
    if (b.isTest) continue;
    if (b.status !== "confirmed") continue;
    if (!hasCheckoutTimePassed(b, referenceNowIso)) continue;
    if (b.disputeOpenedAt && !b.disputeResolvedAt) {
      skippedDisputed += 1;
      continue;
    }

    const listing = instantBookingMemory.listings.get(b.listingId);
    const title = listing?.title ?? "Об'єкт";
    b.status = "completed";
    b.completedAt = referenceNowIso;
    b.autoCompletedAt = referenceNowIso;
    autoCompletedStays += 1;

    pushMemoryNotificationOnce({
      role: "traveler",
      userId: b.travelerId,
      event: "booking_completed",
      title: `Проживання ${b.id} завершено`,
      body: `Ваше проживання в «${title}» (${b.from} — ${b.to}) автоматично завершено та перенесено в історію.`,
      bookingId: b.id,
      dedupeKey: `booking_completed:traveler:${b.id}`,
      createdAt: referenceNowIso,
    });
    pushMemoryNotificationOnce({
      role: "host",
      userId: b.hostId,
      event: "booking_completed",
      title: `Проживання ${b.id} завершено`,
      body: `Бронювання «${title}» (${b.from} — ${b.to}) автоматично завершено після часу виїзду.`,
      bookingId: b.id,
      dedupeKey: `booking_completed:host:${b.id}`,
      createdAt: referenceNowIso,
    });
  }

  // Step B (Separate Event B): Accrue ROVVELA commission strictly once per VERIFIED completed stay.
  // NEVER accrue solely from checkout elapsed or absence of complaint.
  for (const b of instantBookingMemory.bookings.values()) {
    if (b.isTest) continue;
    if (b.status !== "completed") continue;
    if (b.disputeOpenedAt && !b.disputeResolvedAt) continue;
    if (b.commissionEligible === false) continue;
    const listing = instantBookingMemory.listings.get(b.listingId);
    if (listing?.isDemo) continue;
    if (!hasCheckoutTimePassed(b, referenceNowIso)) continue;
    if (instantBookingMemory.commissions.has(b.id)) continue;

    if (!isMemoryBookingVerifiedForCommission(b)) {
      skippedUnverified += 1;
      continue;
    }

    const entry: InstantBookingMemoryCommission = {
      id: `CE-${b.id}`,
      bookingId: b.id,
      listingId: b.listingId,
      hostId: b.hostId,
      bookingTotal: b.total,
      commissionPct: b.commissionPct,
      commissionAmount: b.commission,
      currency: b.currency,
      status: b.commission <= 0 ? "paid" : "accrued",
      accruedAt: referenceNowIso,
    };
    instantBookingMemory.commissions.set(b.id, entry);
    commissionsAccrued += 1;

    pushMemoryNotificationOnce({
      role: "host",
      userId: b.hostId,
      event: "commission_accrued",
      title: `Нараховано комісію за ${b.id}`,
      body: `Нараховано комісію ROVVELA ${entry.commissionAmount} ${entry.currency} (${entry.commissionPct}%) за підтверджене проживання.`,
      bookingId: b.id,
      dedupeKey: `commission_accrued:host:${b.id}`,
      createdAt: referenceNowIso,
    });
  }

  return {
    autoCompletedStays,
    commissionsAccrued,
    skippedDisputed,
    skippedUnverified,
    referenceNow: referenceNowIso,
  };
}

async function fetchExternalIcsSafe(feedUrl: string): Promise<string> {
  const checked = validateIcalFeedUrl(feedUrl);
  if (!checked.ok || !checked.normalizedUrl) {
    throw new Error(checked.error || "Невалідний URL iCal-календаря");
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(checked.normalizedUrl, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        accept: "text/calendar, text/plain;q=0.9, */*;q=0.1",
        "user-agent": "ROVVELA-iCal-Sync/1.0",
      },
    });
    // Re-validate final URL after any HTTP redirect to prevent SSRF via 302 -> private IP
    if (res.url) {
      const finalCheck = validateIcalFeedUrl(res.url);
      if (!finalCheck.ok) {
        throw new Error("Перенаправлення на заборонену внутрішню або незахищену адресу заблоковано.");
      }
    }
    if (!res.ok) {
      throw new Error(`Зовнішній сервер календаря повернув HTTP ${res.status}`);
    }
    const text = await res.text();
    if (text.length > 1_500_000) {
      throw new Error("Файл iCal перевищує допустимий розмір (1.5 МБ).");
    }
    if (!/BEGIN:VCALENDAR/i.test(text)) {
      throw new Error("Відповідь за посиланням не є валідним файлом iCalendar (відсутній BEGIN:VCALENDAR).");
    }
    return text;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("Перевищено час очікування відповіді зовнішнього календаря (8 с).");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function runScheduledIcalFeedsSync(): Promise<{
  feedsChecked: number;
  feedsSynced: number;
  feedsFailed: number;
  eventsImported: number;
  conflictsDetected: number;
}> {
  const stats = {
    feedsChecked: 0,
    feedsSynced: 0,
    feedsFailed: 0,
    eventsImported: 0,
    conflictsDetected: 0,
  };
  const sql = getPgAdmin();
  const sb = isSupabaseServerConfigured() ? getSupabaseAdmin() : null;
  if (!sql && !sb) return stats;

  type FeedRow = {
    id: string;
    listing_id: string;
    source_platform: string;
    feed_url: string;
  };

  let feeds: FeedRow[] = [];
  try {
    if (sql) {
      feeds = await sql<FeedRow[]>`
        select id, listing_id, source_platform, feed_url
        from public.listing_ical_feeds
        where enabled = true
        order by coalesce(last_synced_at, '1970-01-01'::timestamptz) asc
        limit 40
      `;
    } else if (sb) {
      const { data } = await sb
        .from("listing_ical_feeds")
        .select("id, listing_id, source_platform, feed_url")
        .eq("enabled", true)
        .limit(40);
      feeds = (data as FeedRow[] | null) ?? [];
    }
  } catch {
    // Table not provisioned yet in Supabase -> gracefully skip
    return stats;
  }

  for (const feed of feeds) {
    stats.feedsChecked += 1;
    const syncedAt = new Date().toISOString();
    try {
      const icsText = await fetchExternalIcsSafe(feed.feed_url);
      const events = parseIcsEvents(icsText);
      const platform: IcalSourcePlatform =
        feed.source_platform === "airbnb" || feed.source_platform === "booking"
          ? feed.source_platform
          : detectIcalSourcePlatform(feed.feed_url);
      const blocks = buildBlocksFromIcsEvents(feed.listing_id, feed.id, platform, events, syncedAt);
      const rpcBlocksPayload = blocks.map((blk) => ({
        id: blk.id,
        external_uid: blk.externalUid,
        summary: blk.summary,
        start_date: blk.startDate,
        end_date: blk.endDate,
      }));

      let importedCount = blocks.length;
      let conflictsCount = 0;

      if (sql) {
        const [rpcRow] = await sql<
          Array<{
            result: {
              imported_count?: number;
              conflicts_count?: number;
            } | null;
          }>
        >`
          select public.sync_listing_ical_feed_blocks_atomic(
            ${feed.id},
            ${JSON.stringify(rpcBlocksPayload)}::jsonb
          ) as result
        `;
        importedCount = Number(rpcRow?.result?.imported_count ?? 0);
        conflictsCount = Number(rpcRow?.result?.conflicts_count ?? 0);
      } else if (sb) {
        const { data: rpcData, error: rpcErr } = await sb.rpc(
          "sync_listing_ical_feed_blocks_atomic",
          {
            p_feed_id: feed.id,
            p_blocks: rpcBlocksPayload,
          },
        );
        if (rpcErr) {
          throw new Error(rpcErr.message);
        }
        const parsed = (rpcData ?? {}) as {
          imported_count?: number;
          conflicts_count?: number;
        };
        importedCount = Number(parsed.imported_count ?? 0);
        conflictsCount = Number(parsed.conflicts_count ?? 0);
      }

      stats.feedsSynced += 1;
      stats.eventsImported += importedCount;
      stats.conflictsDetected += conflictsCount;
    } catch (err) {
      stats.feedsFailed += 1;
      const errMsg = err instanceof Error ? err.message.slice(0, 300) : "Помилка синхронізації";
      try {
        if (sql) {
          await sql`
            update public.listing_ical_feeds
            set last_synced_at = now(), last_sync_status = 'error', last_sync_error = ${errMsg}, updated_at = now()
            where id = ${feed.id}
          `;
        } else if (sb) {
          await sb
            .from("listing_ical_feeds")
            .update({
              last_synced_at: syncedAt,
              last_sync_status: "error",
              last_sync_error: errMsg,
              updated_at: syncedAt,
            })
            .eq("id", feed.id);
        }
      } catch {
        // ignore secondary update failure
      }
    }
  }

  return stats;
}

function getDefaultProviderFeePct(): number {
  const raw = Number(process.env["PAYMENT_PROVIDER_FEE_PCT"]);
  if (Number.isFinite(raw) && raw >= 0 && raw <= 15) {
    return Math.round(raw * 100) / 100;
  }
  return DEFAULT_PROVIDER_FEE_PCT;
}

function getEnvConfig(origin = "") {
  const requestedProviderRaw = (process.env["PAYMENT_PROVIDER"] ?? "test_sandbox").trim().toLowerCase();
  const requestedProvider: ConfiguredPaymentProvider =
    requestedProviderRaw === "wayforpay" || requestedProviderRaw === "webfp"
      ? "wayforpay"
      : requestedProviderRaw === "liqpay"
        ? "liqpay"
        : "test_sandbox";

  // Safe-by-default: PAYMENT_MODE defaults to "test" unless explicitly set to "live".
  const requestedMode: "test" | "live" =
    (process.env["PAYMENT_MODE"] ?? "test").trim().toLowerCase() === "live" ? "live" : "test";

  const hasLiqPay = Boolean(
    process.env["LIQPAY_PUBLIC_KEY"]?.trim() && process.env["LIQPAY_PRIVATE_KEY"]?.trim(),
  );
  const hasWayForPay = Boolean(
    process.env["WAYFORPAY_MERCHANT_ACCOUNT"]?.trim() &&
      process.env["WAYFORPAY_SECRET_KEY"]?.trim(),
  );
  const wayforpayUseInvoiceApi =
    (process.env["WAYFORPAY_USE_INVOICE_API"] ?? "false").trim().toLowerCase() === "true";
  const wayforpayPayoutsEnabled =
    hasWayForPay &&
    (process.env["WAYFORPAY_PAYOUTS_ENABLED"] ?? "false").trim().toLowerCase() === "true";

  const hasEmailResend = Boolean(process.env["RESEND_API_KEY"]?.trim());
  const hasEmailWebhook = Boolean(process.env["EMAIL_WEBHOOK_URL"]?.trim());
  const hasExternalPayoutApi = Boolean(
    process.env["PAYOUT_API_URL"]?.trim() && process.env["PAYOUT_API_KEY"]?.trim(),
  );
  const hasPayoutApi = wayforpayPayoutsEnabled || hasExternalPayoutApi;

  let activeProvider: ConfiguredPaymentProvider = "test_sandbox";
  let paymentMode: "test" | "live" = "test";
  if (requestedProvider === "wayforpay" && hasWayForPay) {
    activeProvider = "wayforpay";
    paymentMode = requestedMode;
  } else if (requestedProvider === "liqpay" && hasLiqPay) {
    activeProvider = "liqpay";
    paymentMode = requestedMode;
  }

  const configuredAppUrl = process.env["APP_URL"]?.trim();
  const safeConfiguredOrigin = configuredAppUrl ? getProductionOrigin(configuredAppUrl) : "";
  const safeRequestOrigin =
    origin && !isDeprecatedOrigin(origin) && !isVercelPreviewOrigin(origin) ? origin : "";
  const baseOrigin = safeConfiguredOrigin || safeRequestOrigin || getCanonicalOrigin();
  const webhookBase = baseOrigin ? baseOrigin.replace(/\/+$/, "") : "";

  return {
    requestedProvider,
    activeProvider,
    paymentMode,
    defaultCommissionPct: DEFAULT_COMMISSION_PCT,
    defaultProviderFeePct: getDefaultProviderFeePct(),
    hasLiqPay,
    hasWayForPay,
    wayforpayConfigured: hasWayForPay,
    wayforpayUseInvoiceApi,
    wayforpayPayoutsEnabled,
    wayforpayWebhookUrl: `${webhookBase}/api/webhooks/payments?provider=wayforpay`,
    wayforpayCapabilities: {
      hostedCheckout: true,
      createInvoiceApi: true,
      signedWebhooks: true,
      checkStatusApi: true,
      fullAndPartialRefunds: true,
      splitPayments: false,
      splitPaymentsNote:
        "Спліт-платежі маркетплейсу не активні за замовчуванням у WayForPay і потребують окремого партнерського договору.",
      automatedHostPayouts: hasPayoutApi,
      automatedHostPayoutsNote: wayforpayPayoutsEnabled
        ? "Активовано WayForPay P2P_ACCOUNT (WAYFORPAY_PAYOUTS_ENABLED=true)."
        : hasExternalPayoutApi
          ? "Активовано зовнішній API виплат (PAYOUT_API_URL)."
          : "Автоматичні виплати на рахунки третіх осіб (P2P_ACCOUNT / банківський API) потребують окремої активації; доступний облік зобов'язань та підтвердження банківським переказом із № квитанції.",
    },
    emailConfigured: hasEmailResend || hasEmailWebhook,
    emailProvider: hasEmailResend ? "resend" : hasEmailWebhook ? "webhook" : "none",
    payoutApiConfigured: hasPayoutApi,
    automatedPayoutsAvailable: hasPayoutApi,
    payoutApiStatus: hasPayoutApi ? "connected" : "not_connected",
    supportedCurrencies: ["UAH", "EUR", "USD"] as Currency[],
    supportedLocales: ["uk", "en", "de"],
    supabaseConfigured: Boolean(
      process.env["VITE_SUPABASE_URL"]?.trim() || process.env["SUPABASE_URL"]?.trim(),
    ),
    supabaseServerConfigured: isSupabaseServerConfigured(),
    paymentStorage: getPaymentStore().getMeta(),
  };
}

export function signSandboxPayload(payload: string): string {
  return createHmac("sha256", SANDBOX_SECRET).update(payload).digest("hex");
}

export function verifySandboxSignature(payload: string, signature: string): boolean {
  if (!signature) return false;
  return safeHexEqual(signSandboxPayload(payload), signature);
}

export function signLiqPayData(dataBase64: string, privateKey: string): string {
  return createHash("sha1")
    .update(privateKey + dataBase64 + privateKey)
    .digest("base64");
}

export function verifyLiqPaySignature(
  dataBase64: string,
  signature: string,
  privateKey: string,
): boolean {
  if (!dataBase64 || !signature || !privateKey) return false;
  const expected = signLiqPayData(dataBase64, privateKey);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function signWayForPayFields(fields: Array<string | number>, secretKey: string): string {
  return createHmac("md5", secretKey)
    .update(fields.map((v) => String(v ?? "")).join(";"))
    .digest("hex");
}

export function verifyWayForPaySignature(
  fields: Array<string | number>,
  signature: string,
  secretKey: string,
): boolean {
  if (!signature || !secretKey) return false;
  const expected = signWayForPayFields(fields, secretKey);
  return safeHexEqual(expected, signature);
}

export function buildWayForPayAcceptResponse(
  orderReference: string,
  secretKey: string,
  timestampSec = Math.floor(Date.now() / 1000),
): { orderReference: string; status: "accept"; time: number; signature: string } {
  const signature = signWayForPayFields([orderReference, "accept", timestampSec], secretKey);
  return {
    orderReference,
    status: "accept",
    time: timestampSec,
    signature,
  };
}

export function mapWayForPayTransactionStatus(txStatus: string): PaymentOrderStatus {
  const normalized = txStatus.trim();
  if (normalized === "Approved") return "paid";
  if (normalized === "Refunded" || normalized === "Voided") return "refunded";
  if (
    normalized === "InProcessing" ||
    normalized === "Pending" ||
    normalized === "WaitingAuthComplete"
  ) {
    return "pending";
  }
  return "failed";
}

export function detectImageMagicBytes(
  bytes: Uint8Array,
): "image/jpeg" | "image/png" | "image/webp" | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

function buildSandboxTokens(order: PaymentOrderRecord) {
  // Never emit sandbox self-signed shortcut tokens when an external gateway (WayForPay/LiqPay) is active!
  if (order.provider !== "test_sandbox" || order.mode !== "test" || order.status !== "pending") {
    return {};
  }
  const payPayload = JSON.stringify({
    eventId: `evt-pay-${order.orderId}`,
    orderId: order.orderId,
    bookingId: order.bookingId,
    status: "paid",
    amount: order.amount,
    currency: order.currency,
    transactionRef: `SBX-${order.orderId.slice(-8)}`,
  });
  const failPayload = JSON.stringify({
    eventId: `evt-fail-${order.orderId}`,
    orderId: order.orderId,
    bookingId: order.bookingId,
    status: "failed",
    amount: order.amount,
    currency: order.currency,
    transactionRef: `SBX-FAIL-${order.orderId.slice(-6)}`,
  });
  return {
    sandboxWebhookPay: {
      payload: payPayload,
      signature: signSandboxPayload(payPayload),
    },
    sandboxWebhookFail: {
      payload: failPayload,
      signature: signSandboxPayload(failPayload),
    },
  };
}

export async function resetCommercialApiMemoryForTests(): Promise<void> {
  await getPaymentStore().resetForTests();
}

async function handleWayForPayWebhook(rawBody: string): Promise<Response> {
  const secretKey = process.env["WAYFORPAY_SECRET_KEY"]?.trim() ?? "";
  const configuredAccount = process.env["WAYFORPAY_MERCHANT_ACCOUNT"]?.trim() ?? "";
  if (!secretKey || !configuredAccount) {
    return json(
      { error: "WAYFORPAY_MERCHANT_ACCOUNT або WAYFORPAY_SECRET_KEY не налаштовано на сервері" },
      503,
    );
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    // Some WayForPay setups post JSON as the single key of a form-encoded payload.
    const params = new URLSearchParams(rawBody);
    const firstKey = Array.from(params.keys())[0];
    if (firstKey && firstKey.trim().startsWith("{")) {
      try {
        payload = JSON.parse(firstKey) as Record<string, unknown>;
      } catch {
        return json({ error: "Невалідний формат webhook WayForPay" }, 400);
      }
    } else if (params.has("orderReference")) {
      payload = Object.fromEntries(params.entries());
    } else {
      return json({ error: "Невалідний JSON у webhook WayForPay" }, 400);
    }
  }

  const merchantAccount = String(payload["merchantAccount"] ?? "");
  const orderReference = String(payload["orderReference"] ?? "");
  const rawAmount = payload["amount"];
  const amountStr = rawAmount === undefined || rawAmount === null ? "" : String(rawAmount);
  const amountNum = Number(rawAmount);
  const currency = String(payload["currency"] ?? "");
  const authCode = String(payload["authCode"] ?? "");
  const cardPan = String(payload["cardPan"] ?? "");
  const transactionStatus = String(payload["transactionStatus"] ?? "");
  const reasonCode =
    payload["reasonCode"] === undefined || payload["reasonCode"] === null
      ? ""
      : String(payload["reasonCode"]);
  const merchantSignature = String(payload["merchantSignature"] ?? "");

  if (!merchantAccount || !orderReference || !transactionStatus || !Number.isFinite(amountNum)) {
    return json({ error: "Відсутні обов'язкові поля webhook WayForPay" }, 400);
  }

  const store = getPaymentStore();

  if (merchantAccount !== configuredAccount) {
    await store.appendAuditEvent({
      type: "webhook_rejected",
      orderId: orderReference,
      provider: "wayforpay",
      status: "rejected",
      details: "Невідповідність merchantAccount у webhook WayForPay",
    });
    return json({ error: "Невідповідність merchantAccount WayForPay" }, 401);
  }

  // Official WayForPay serviceUrl callback signature order:
  // merchantAccount;orderReference;amount;currency;authCode;cardPan;transactionStatus;reasonCode
  const validSig = verifyWayForPaySignature(
    [
      merchantAccount,
      orderReference,
      amountStr,
      currency,
      authCode,
      cardPan,
      transactionStatus,
      reasonCode,
    ],
    merchantSignature,
    secretKey,
  );

  if (!validSig) {
    await store.appendAuditEvent({
      type: "webhook_rejected",
      orderId: orderReference,
      provider: "wayforpay",
      status: "rejected",
      details: "Відхилено webhook WayForPay: недійсний HMAC-MD5 підпис",
    });
    return json({ error: "Недійсний криптографічний HMAC-MD5 підпис WayForPay" }, 401);
  }

  const nextStatus = mapWayForPayTransactionStatus(transactionStatus);
  const eventId = `wayforpay:${orderReference}:${transactionStatus}:${authCode}:${reasonCode}`;

  const applied = await store.applyWebhookEventAtomic({
    eventId,
    orderId: orderReference,
    provider: "wayforpay",
    nextStatus,
    transactionRef: authCode ? `WFP-${authCode}` : `WFP-${orderReference.slice(-8)}`,
    expectedAmount: amountNum,
    expectedCurrency: currency,
  });

  if (!applied.ok) {
    await store.appendAuditEvent({
      type: "webhook_rejected",
      orderId: orderReference,
      provider: "wayforpay",
      status: "rejected",
      details: `Відхилено webhook WayForPay: ${applied.error}`,
    });
    return json({ error: applied.error }, applied.code);
  }

  if (!applied.duplicate && applied.order?.status === "paid") {
    await syncBookingPaymentConfirmedInSupabase(applied.order);
  }

  // Mandatory official WayForPay signed JSON acknowledgment response
  const ack = buildWayForPayAcceptResponse(orderReference, secretKey);
  return json(ack, 200, {
    "x-rovela-webhook-verified": "true",
    "x-rovela-webhook-duplicate": applied.duplicate ? "true" : "false",
    "x-rovela-order-status": applied.order?.status ?? nextStatus,
  });
}

export async function handleCommercialApi(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();
  const store = getPaymentStore();

  if (path === "/api/health" && method === "GET") {
    return json({
      ok: true,
      service: "rovela-commercial-api",
      storage: store.getMeta().engine,
      persistent: store.getMeta().persistent,
      ts: new Date().toISOString(),
    });
  }

  if (path === "/api/public-config" && method === "GET") {
    const pub = getPublicSupabaseRuntimeConfig();
    return json(pub, 200, { "cache-control": "no-store" });
  }

  if (path === "/api/system/integrations" && method === "GET") {
    const cfg = getEnvConfig(url.origin);
    const modeFlags = await getPlatformModeFlags();
    const notice =
      "Оплата проживання на ROVVELA здійснюється безпосередньо власнику при заселенні або за взаємною домовленістю. Онлайн-оплата проживання вимкнена (livePaymentsEnabled = false). Дохід ROVVELA формується за рахунок комісії власників за фактично завершені проживання.";

    const vapid = getVapidConfig();
    return json({
      ...cfg,
      defaultProviderFeePct: 0,
      dbAdminConfigured: isPgAdminConfigured() || isSupabaseServerConfigured(),
      pushConfigured: vapid.configured,
      vapidPublicKeyConfigured: Boolean(vapid.publicKey),
      cronSecretConfigured: Boolean(process.env["CRON_SECRET"]?.trim()),
      showDemoListings: modeFlags.showDemoListings,
      testModeEnabled: modeFlags.testModeEnabled,
      livePaymentsEnabled: false,
      liveChargesActive: false,
      stayPaymentModel: "direct_to_owner" as const,
      hostCommissionOnlinePayEnabled: false,
      notice,
    });
  }

  if (path === "/api/push/config" && method === "GET") {
    const vapid = getVapidConfig();
    return json(
      {
        configured: vapid.configured,
        vapidPublicKey: vapid.publicKey,
      },
      200,
      { "cache-control": "no-store" },
    );
  }

  if (path === "/api/push/subscribe" && method === "POST") {
    const caller = await verifyBearerAuth(request);
    if (!caller) {
      return json({ error: "Потрібна авторизація для активації push-сповіщень" }, 401);
    }
    try {
      const body = (await request.json()) as {
        subscription?: PushSubscriptionPayload;
        userId?: string;
      };
      if (!body.subscription?.endpoint || !body.subscription?.keys?.p256dh || !body.subscription?.keys?.auth) {
        return json({ error: "Відсутні дані push-підписки" }, 400);
      }
      const res = await savePushSubscription({
        userAuthUid: caller.uid,
        userId: caller.uid,
        subscription: body.subscription,
        userAgent: request.headers.get("user-agent") ?? "",
      });
      if (!res.ok) {
        return json({ error: res.error || "Не вдалося зберегти push-підписку" }, 400);
      }
      return json({ ok: true, persisted: res.persisted });
    } catch {
      return json({ error: "Некоректний JSON у запиті push-підписки" }, 400);
    }
  }

  if (path === "/api/push/unsubscribe" && method === "POST") {
    const caller = await verifyBearerAuth(request);
    if (!caller) {
      return json({ error: "Потрібна авторизація" }, 401);
    }
    try {
      const body = (await request.json()) as { endpoint?: string };
      await removePushSubscription({
        userAuthUid: caller.uid,
        endpoint: String(body.endpoint ?? ""),
      });
      return json({ ok: true });
    } catch {
      return json({ error: "Некоректний JSON у запиті відписки" }, 400);
    }
  }

  if (path === "/api/push/send" && method === "POST") {
    const caller = await verifyBearerAuth(request);
    if (!caller) {
      return json({ error: "Потрібна авторизація для надсилання push-сповіщень" }, 401);
    }
    try {
      const body = (await request.json()) as {
        targetUserId?: string;
        targetUserUid?: string;
        title?: string;
        body?: string;
        url?: string;
        tag?: string;
        bookingId?: string;
      };
      const title = String(body.title ?? "").trim().slice(0, 140);
      const text = String(body.body ?? "").trim().slice(0, 400);
      if (!title || !text) {
        return json({ error: "Потрібні заголовок та текст push-сповіщення" }, 400);
      }
      let resolvedTargetUserId = String(body.targetUserId ?? caller.uid).trim();
      let resolvedTargetUserUid = body.targetUserUid ? String(body.targetUserUid).trim() : undefined;

      // Prevent push-spam relay: non-admin callers may only push to themselves or to a DB-verified booking counterpart
      const isSelfTarget =
        resolvedTargetUserId === caller.uid || resolvedTargetUserUid === caller.uid;
      if (!caller.isAdmin && !isSelfTarget) {
        const bookingId = String(body.bookingId ?? "").trim();
        if (!bookingId) {
          return json({ error: "Надсилання push стороннім користувачам заборонено" }, 403);
        }

        let bRow:
          | {
              host_id: string | null;
              host_auth_uid: string | null;
              traveler_id: string | null;
              traveler_auth_uid: string | null;
            }
          | null = null;

        if (isSupabaseServerConfigured()) {
          const sb = getSupabaseAdmin();
          if (sb) {
            const { data } = await sb
              .from("bookings")
              .select("host_id, host_auth_uid, traveler_id, traveler_auth_uid")
              .eq("id", bookingId)
              .maybeSingle();
            if (data) {
              bRow = {
                host_id: (data["host_id"] as string | null) ?? null,
                host_auth_uid: (data["host_auth_uid"] as string | null) ?? null,
                traveler_id: (data["traveler_id"] as string | null) ?? null,
                traveler_auth_uid: (data["traveler_auth_uid"] as string | null) ?? null,
              };
            }
          }
        } else {
          const sql = getPgAdmin();
          if (sql) {
            const [row] = await sql<
              Array<{
                host_id: string | null;
                host_auth_uid: string | null;
                traveler_id: string | null;
                traveler_auth_uid: string | null;
              }>
            >`
              select host_id, host_auth_uid::text as host_auth_uid, traveler_id, traveler_auth_uid::text as traveler_auth_uid
              from public.bookings
              where id = ${bookingId}
              limit 1
            `;
            bRow = row ?? null;
          }
        }

        // Fail closed if booking cannot be verified on server
        if (!bRow) {
          return json({ error: "Не вдалося підтвердити участь у цьому бронюванні" }, 403);
        }

        const callerIsHost = bRow.host_auth_uid === caller.uid;
        const callerIsTraveler = bRow.traveler_auth_uid === caller.uid;
        if (!callerIsHost && !callerIsTraveler) {
          return json({ error: "Ви не є учасником цього бронювання" }, 403);
        }

        // Pin target strictly to the verified counterpart from the database row
        const counterpartId = callerIsHost ? bRow.traveler_id : bRow.host_id;
        const counterpartUid = callerIsHost ? bRow.traveler_auth_uid : bRow.host_auth_uid;
        const matchesCounterpart =
          (counterpartUid &&
            (resolvedTargetUserUid === counterpartUid || resolvedTargetUserId === counterpartUid)) ||
          (counterpartId && resolvedTargetUserId === counterpartId);
        if (!matchesCounterpart || (!counterpartId && !counterpartUid)) {
          return json({ error: "Отримувач не є другою стороною цього бронювання" }, 403);
        }
        resolvedTargetUserId = counterpartId ?? counterpartUid ?? resolvedTargetUserId;
        resolvedTargetUserUid = counterpartUid ?? undefined;
      }

      const result = await dispatchWebPushNotification({
        targetUserId: resolvedTargetUserId,
        ...(resolvedTargetUserUid ? { targetUserUid: resolvedTargetUserUid } : {}),
        title,
        body: text,
        url: sanitizeRelativePushUrl(body.url),
        ...(body.tag ? { tag: String(body.tag).slice(0, 120) } : {}),
        ...(body.bookingId ? { bookingId: String(body.bookingId).slice(0, 64) } : {}),
      });
      return json(result, 200, { "cache-control": "no-store" });
    } catch {
      return json({ error: "Некоректний JSON у запиті push-сповіщення" }, 400);
    }
  }

  if (path === "/api/payments/audit" && method === "GET") {
    const caller = await verifyBearerAuth(request);
    if (!caller) {
      return json({ error: "Потрібна авторизація Supabase" }, 401);
    }
    if (!caller.isAdmin) {
      return json({ error: "Доступ до фінансового аудиту дозволено лише адміністратору" }, 403);
    }
    if (!callerHasPermission(caller, "commissionsFinance")) {
      return json(
        { error: "Недостатньо прав: потрібен доступ до «Комісії та фінансові налаштування»" },
        403,
      );
    }
    const [orders, auditEvents] = await Promise.all([
      store.listOrders(),
      store.listAuditEvents(150),
    ]);
    return json({ ok: true, orders, auditEvents });
  }

  if (path === "/api/geo/stats" && method === "GET") {
    try {
      const geo = await loadUkraineGeoCatalog(url.origin);
      return json({ ok: true, sources: geo.sources, stats: geo.stats });
    } catch (err) {
      return json(
        { error: err instanceof Error ? err.message : "Помилка завантаження геобази" },
        500,
      );
    }
  }

  if (path === "/api/geo/search" && method === "GET") {
    try {
      const geo = await loadUkraineGeoCatalog(url.origin);
      const q = url.searchParams.get("q") ?? "";
      const regionId = url.searchParams.get("region") ?? undefined;
      const limit = Number(url.searchParams.get("limit") ?? 10);
      const includeRegions = url.searchParams.get("regions") !== "0";
      const items = searchUkraineLocations(geo, q, {
        regionId,
        limit: Number.isFinite(limit) ? limit : 10,
        includeRegions,
      });
      return json({
        ok: true,
        query: q,
        totalCatalog: geo.stats.totalSettlements,
        items,
      });
    } catch (err) {
      return json(
        { error: err instanceof Error ? err.message : "Помилка геопошуку" },
        500,
      );
    }
  }

  if (path === "/api/geo/nearby" && method === "GET") {
    try {
      const geo = await loadUkraineGeoCatalog(url.origin);
      const lat = Number(url.searchParams.get("lat"));
      const lng = Number(url.searchParams.get("lng"));
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        return json({ error: "Некоректні координати lat/lng" }, 400);
      }
      const radiusKm = Number(url.searchParams.get("radiusKm") ?? 25);
      const limit = Number(url.searchParams.get("limit") ?? 8);
      const excludeCode = url.searchParams.get("excludeCode") ?? undefined;
      const items = findNearbySettlements(geo, lat, lng, {
        radiusKm: Number.isFinite(radiusKm) ? radiusKm : 25,
        limit: Number.isFinite(limit) ? limit : 8,
        excludeCode,
      });
      return json({ ok: true, items });
    } catch (err) {
      return json(
        { error: err instanceof Error ? err.message : "Помилка пошуку найближчих населених пунктів" },
        500,
      );
    }
  }

  if (path === "/api/geo/ip-locate" && method === "GET") {
    const parseCoord = (raw: string | null, min: number, max: number): number | null => {
      if (!raw) return null;
      const n = Number(raw.trim());
      return Number.isFinite(n) && n >= min && n <= max ? n : null;
    };
    const decodeHeaderCity = (raw: string | null): string => {
      if (!raw) return "";
      try {
        return decodeURIComponent(raw.trim());
      } catch {
        return raw.trim();
      }
    };

    // 1. Prefer zero-latency Vercel Edge geolocation headers in Production
    const vercelLat = parseCoord(request.headers.get("x-vercel-ip-latitude"), -90, 90);
    const vercelLng = parseCoord(request.headers.get("x-vercel-ip-longitude"), -180, 180);
    if (vercelLat !== null && vercelLng !== null && (vercelLat !== 0 || vercelLng !== 0)) {
      return json({
        ok: true,
        lat: vercelLat,
        lng: vercelLng,
        city: decodeHeaderCity(request.headers.get("x-vercel-ip-city")),
        countryCode: request.headers.get("x-vercel-ip-country")?.trim() || "",
        source: "vercel_ip",
      });
    }

    // 2. Cloudflare geolocation headers when running on Workers
    const cfLat = parseCoord(request.headers.get("cf-iplatitude"), -90, 90);
    const cfLng = parseCoord(request.headers.get("cf-iplongitude"), -180, 180);
    if (cfLat !== null && cfLng !== null && (cfLat !== 0 || cfLng !== 0)) {
      return json({
        ok: true,
        lat: cfLat,
        lng: cfLng,
        city: decodeHeaderCity(request.headers.get("cf-ipcity")),
        countryCode: request.headers.get("cf-ipcountry")?.trim() || "",
        source: "cloudflare_ip",
      });
    }

    // 3. Fallback for Cloud Run / AI Studio Preview / local dev via client IP lookup
    const isPrivateIp = (ip: string): boolean => {
      const lower = ip.toLowerCase();
      return (
        lower === "::1" ||
        lower.startsWith("127.") ||
        lower.startsWith("10.") ||
        lower.startsWith("192.168.") ||
        lower.startsWith("fc") ||
        lower.startsWith("fd") ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(lower)
      );
    };
    const forwardedRaw = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
    const realIpRaw = request.headers.get("x-real-ip")?.trim() ?? "";
    const candidateIp = forwardedRaw || realIpRaw;
    const validPublicIp =
      candidateIp &&
      candidateIp.length <= 64 &&
      /^[0-9a-fA-F:.]+$/.test(candidateIp) &&
      !isPrivateIp(candidateIp)
        ? candidateIp
        : "";

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2500);
      const targetUrl = validPublicIp
        ? `https://ipwho.is/${encodeURIComponent(validPublicIp)}`
        : "https://ipwho.is/";
      const lookupRes = await fetch(targetUrl, {
        signal: controller.signal,
        headers: { accept: "application/json" },
      });
      clearTimeout(timer);
      if (lookupRes.ok) {
        const data = (await lookupRes.json()) as {
          success?: boolean;
          latitude?: number;
          longitude?: number;
          city?: string;
          country_code?: string;
        };
        if (
          data.success !== false &&
          typeof data.latitude === "number" &&
          typeof data.longitude === "number" &&
          Number.isFinite(data.latitude) &&
          Number.isFinite(data.longitude) &&
          (data.latitude !== 0 || data.longitude !== 0)
        ) {
          return json({
            ok: true,
            lat: data.latitude,
            lng: data.longitude,
            city: typeof data.city === "string" ? data.city : "",
            countryCode: typeof data.country_code === "string" ? data.country_code : "",
            source: "ip_lookup",
          });
        }
      }
    } catch {
      // Ignore upstream timeout or offline errors cleanly
    }

    return json({ ok: false, reason: "ip_unavailable" }, 200);
  }

  if (path === "/api/bookings/quote" && method === "POST") {
    try {
      const body = (await request.json()) as {
        price: number;
        seasonal?: SeasonalPrice[];
        includedGuests?: number;
        extraGuestFee?: number;
        from: string;
        to: string;
        guests: number;
        commissionPct?: number;
        listingCommissionPct?: number | null;
        hostCommissionPct?: number | null;
        categoryCommissionPct?: number | null;
        globalCommissionPct?: number | null;
        providerFeePct?: number;
        cancellation?: Cancellation;
        currency?: Currency;
      };
      if (!body.from || !body.to || typeof body.price !== "number" || body.price <= 0) {
        return json({ error: "Некоректні параметри для розрахунку вартості" }, 400);
      }
      const resolvedRate =
        typeof body.listingCommissionPct === "number"
          ? body.listingCommissionPct
          : typeof body.hostCommissionPct === "number"
            ? body.hostCommissionPct
            : typeof body.categoryCommissionPct === "number"
              ? body.categoryCommissionPct
              : typeof body.globalCommissionPct === "number"
                ? body.globalCommissionPct
                : Number(body.commissionPct ?? DEFAULT_COMMISSION_PCT);
      const commissionPct = Math.min(50, Math.max(0, resolvedRate));
      const providerFeePct = Math.min(
        15,
        Math.max(0, Number(body.providerFeePct ?? 0)),
      );
      const breakdown = calcPrice(
        {
          price: body.price,
          seasonal: Array.isArray(body.seasonal) ? body.seasonal : [],
          includedGuests: Math.max(1, Number(body.includedGuests ?? 2)),
          extraGuestFee: Math.max(0, Number(body.extraGuestFee ?? 0)),
        },
        body.from,
        body.to,
        Math.max(1, Number(body.guests ?? 1)),
        commissionPct,
        providerFeePct,
      );
      if (breakdown.nights <= 0) {
        return json({ error: "Дата виїзду має бути пізніше дати заїзду" }, 400);
      }
      const refundPreview = calcRefundQuote(
        breakdown.total,
        body.cancellation ?? "moderate",
        body.from,
      );
      return json({
        verifiedByServer: true,
        stayPaymentModel: "direct_to_owner",
        currency: body.currency ?? "UAH",
        ...breakdown,
        refundPreview,
      });
    } catch {
      return json({ error: "Невірний JSON у запиті розрахунку" }, 400);
    }
  }

  if (path === "/api/payments/create" && method === "POST") {
    return json(
      {
        error:
          "Онлайн-оплата проживання вимкнена. На ROVVELA оплата проживання здійснюється безпосередньо власнику при заселенні.",
        code: "STAY_ONLINE_PAYMENTS_DISABLED",
        stayPaymentModel: "direct_to_owner",
        livePaymentsEnabled: false,
      },
      410,
    );
  }

  if (path.startsWith("/api/payments/status/") && method === "GET") {
    let orderId = "";
    try {
      orderId = decodeURIComponent(path.slice("/api/payments/status/".length)).trim();
    } catch {
      return json({ error: "Некоректний ідентифікатор замовлення" }, 400);
    }
    if (!orderId || orderId.length > 128 || /[\r\n\0]/.test(orderId)) {
      return json({ error: "Некоректний ідентифікатор замовлення" }, 400);
    }
    const order = await store.getOrder(orderId);
    if (!order) {
      return json({ error: "Платіжне замовлення не знайдено" }, 404);
    }
    return json({ order, ...buildSandboxTokens(order) });
  }

  if (path === "/api/payments/check-status" && method === "POST") {
    try {
      const body = (await request.json()) as { orderId?: string };
      const orderId = body.orderId?.trim();
      if (!orderId) {
        return json({ error: "Потрібен orderId для перевірки статусу" }, 400);
      }
      const order = await store.getOrder(orderId);
      if (!order) {
        return json({ error: "Платіжне замовлення не знайдено" }, 404);
      }

      if (
        order.provider === "wayforpay" &&
        process.env["WAYFORPAY_MERCHANT_ACCOUNT"]?.trim() &&
        process.env["WAYFORPAY_SECRET_KEY"]?.trim()
      ) {
        const merchantAccount = process.env["WAYFORPAY_MERCHANT_ACCOUNT"].trim();
        const secretKey = process.env["WAYFORPAY_SECRET_KEY"].trim();
        const merchantSignature = signWayForPayFields([merchantAccount, order.orderId], secretKey);

        const wfpRes = await fetch("https://api.wayforpay.com/api", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            transactionType: "CHECK_STATUS",
            merchantAccount,
            orderReference: order.orderId,
            merchantSignature,
            apiVersion: 1,
          }),
        });
        if (!wfpRes.ok) {
          return json(
            { error: `WayForPay CHECK_STATUS повернув HTTP ${wfpRes.status}` },
            502,
          );
        }
        const wfpData = (await wfpRes.json()) as Record<string, unknown>;
        const txStatus = String(wfpData["transactionStatus"] ?? "");
        const respSig = String(wfpData["merchantSignature"] ?? "");
        if (respSig) {
          const validRespSig = verifyWayForPaySignature(
            [
              String(wfpData["merchantAccount"] ?? merchantAccount),
              String(wfpData["orderReference"] ?? order.orderId),
              String(wfpData["amount"] ?? order.amount),
              String(wfpData["currency"] ?? order.currency),
              String(wfpData["authCode"] ?? ""),
              String(wfpData["cardPan"] ?? ""),
              txStatus,
              String(wfpData["reasonCode"] ?? ""),
            ],
            respSig,
            secretKey,
          );
          if (!validRespSig) {
            return json({ error: "Недійсний підпис відповіді WayForPay CHECK_STATUS" }, 502);
          }
        }

        const respAmount = Number(wfpData["amount"]);
        if (Number.isFinite(respAmount) && respAmount > 0 && Math.abs(respAmount - order.amount) > 0.009) {
          return json({ error: "Сума у відповіді WayForPay CHECK_STATUS не збігається із замовленням" }, 502);
        }

        const mappedStatus = txStatus ? mapWayForPayTransactionStatus(txStatus) : order.status;
        const authCode = String(wfpData["authCode"] ?? "");
        const updated =
          (await store.updateOrderStatusAtomic(order.orderId, {
            status: mappedStatus,
            webhookVerified: mappedStatus === "paid" || mappedStatus === "refunded",
            ...(authCode ? { transactionRef: `WFP-${authCode}` } : {}),
          })) ?? order;

        return json({
          ok: true,
          provider: "wayforpay",
          providerStatus: txStatus || updated.status,
          reasonCode: wfpData["reasonCode"] ?? null,
          verified: true,
          order: updated,
        });
      }

      return json({
        ok: true,
        provider: order.provider,
        providerStatus: order.status,
        verified: order.webhookVerified,
        order,
      });
    } catch {
      return json({ error: "Помилка перевірки статусу платежу" }, 400);
    }
  }

  // Dedicated aliases `/api/webhooks/wayforpay` and `/api/webhooks/webfp`
  if ((path === "/api/webhooks/wayforpay" || path === "/api/webhooks/webfp") && method === "POST") {
    const rawBody = await request.text();
    return handleWayForPayWebhook(rawBody);
  }

  if (path === "/api/webhooks/payments" && method === "POST") {
    const providerParam = (url.searchParams.get("provider") ?? "test_sandbox").toLowerCase();
    const rawBody = await request.text();

    if (providerParam === "wayforpay" || providerParam === "webfp") {
      return handleWayForPayWebhook(rawBody);
    }

    if (providerParam === "liqpay") {
      const privateKey = process.env["LIQPAY_PRIVATE_KEY"]?.trim() ?? "";
      if (!privateKey) {
        return json({ error: "LIQPAY_PRIVATE_KEY не налаштовано на сервері" }, 503);
      }
      const params = new URLSearchParams(rawBody);
      const data = params.get("data") ?? "";
      const signature = params.get("signature") ?? "";
      if (!verifyLiqPaySignature(data, signature, privateKey)) {
        return json({ error: "Недійсний криптографічний підпис LiqPay" }, 401);
      }
      const parsed = JSON.parse(Buffer.from(data, "base64").toString("utf8")) as {
        order_id: string;
        status: string;
        amount?: number;
        currency?: string;
        payment_id?: string | number;
      };
      const eventId = `liqpay:${parsed.order_id}:${parsed.status}:${parsed.payment_id ?? ""}`;
      const nextStatus: PaymentOrderStatus =
        parsed.status === "success" || parsed.status === "sandbox"
          ? "paid"
          : parsed.status === "reversed"
            ? "refunded"
            : "failed";
      const applied = await store.applyWebhookEventAtomic({
        eventId,
        orderId: parsed.order_id,
        provider: "liqpay",
        nextStatus,
        transactionRef: String(parsed.payment_id ?? parsed.order_id),
        ...(typeof parsed.amount === "number" ? { expectedAmount: parsed.amount } : {}),
        ...(parsed.currency ? { expectedCurrency: parsed.currency } : {}),
      });
      if (!applied.ok) {
        return json({ error: applied.error }, applied.code);
      }
      if (!applied.duplicate && applied.order?.status === "paid") {
        await syncBookingPaymentConfirmedInSupabase(applied.order);
      }
      return json({
        ok: true,
        verified: true,
        duplicate: applied.duplicate,
        order: applied.order,
      });
    }

    // Default / ROVELA Sandbox HMAC-SHA256 verified webhook
    const signature = request.headers.get("x-rovela-signature") ?? "";
    if (!verifySandboxSignature(rawBody, signature)) {
      return json({ error: "Недійсний HMAC-SHA256 підпис вебхука" }, 401);
    }

    try {
      const event = JSON.parse(rawBody) as {
        eventId: string;
        orderId: string;
        bookingId?: string;
        status: "paid" | "failed" | "refunded" | "cancelled";
        amount?: number;
        currency?: string;
        transactionRef?: string;
      };
      if (!event.eventId || !event.orderId) {
        return json({ error: "Некоректний формат вебхука" }, 400);
      }

      const applied = await store.applyWebhookEventAtomic({
        eventId: event.eventId,
        orderId: event.orderId,
        provider: "test_sandbox",
        nextStatus: event.status,
        ...(event.transactionRef ? { transactionRef: event.transactionRef } : {}),
        ...(typeof event.amount === "number" ? { expectedAmount: event.amount } : {}),
        ...(event.currency ? { expectedCurrency: event.currency } : {}),
      });

      if (!applied.ok) {
        return json({ error: applied.error }, applied.code);
      }

      if (!applied.duplicate && applied.order?.status === "paid") {
        await syncBookingPaymentConfirmedInSupabase(applied.order);
      }

      return json({
        ok: true,
        verified: true,
        duplicate: applied.duplicate,
        order: applied.order,
      });
    } catch {
      return json({ error: "Невалідний JSON у тілі вебхука" }, 400);
    }
  }

  if (path === "/api/payments/refund" && method === "POST") {
    const caller = await verifyBearerAuth(request);
    if (!caller) {
      return json({ error: "Потрібна авторизація Supabase для оформлення повернення" }, 401);
    }

    try {
      const body = (await request.json()) as {
        bookingId: string;
        orderId?: string;
        total: number;
        cancellation: Cancellation;
        checkInDate: string;
        initiator?: "traveler" | "host" | "admin";
        reason?: string;
        requestedRefundAmount?: number;
        refundIdempotencyKey?: string;
      };
      if (!body.bookingId || typeof body.total !== "number" || !body.checkInDate) {
        return json({ error: "Некоректні параметри повернення" }, 400);
      }

      // Only verified admins with `commissionsFinance` can request initiator="admin" or custom partial override amounts
      const canAdminFinanceRefund = callerHasPermission(caller, "commissionsFinance");
      if (body.initiator === "admin" && caller.isAdmin && !canAdminFinanceRefund) {
        return json(
          { error: "Недостатньо прав: потрібен доступ до «Комісії та фінансові налаштування»" },
          403,
        );
      }
      const initiator =
        body.initiator === "admin" && !canAdminFinanceRefund ? "traveler" : (body.initiator ?? "traveler");
      const refundIdempotencyKey = body.refundIdempotencyKey?.trim() || undefined;

      const existingRefund = await store.getRefundByBooking(body.bookingId, refundIdempotencyKey);
      if (existingRefund) {
        return json({
          ok: true,
          duplicate: true,
          bookingId: body.bookingId,
          mode: existingRefund.mode,
          provider: existingRefund.provider,
          refundStatus: existingRefund.status,
          refundRef: existingRefund.refundRef,
          refundAmount: existingRefund.amount,
          refundPercent: existingRefund.refundPercent,
          reason: existingRefund.reason,
        });
      }

      const cfg = getEnvConfig(url.origin);
      const existingOrder = body.orderId
        ? await store.getOrder(body.orderId)
        : await store.getOrderByBooking(body.bookingId);

      const baseTotal = existingOrder?.amount ?? Math.max(0, Math.round(body.total));
      const alreadyRefunded = existingOrder?.refundedTotal ?? existingOrder?.refundAmount ?? 0;
      const remainingRefundable = Math.max(0, baseTotal - alreadyRefunded);

      if (existingOrder && remainingRefundable <= 0 && alreadyRefunded > 0) {
        return json({ error: "За цим замовленням вже виконано повне повернення" }, 409);
      }

      const policyQuote = calcRefundQuote(
        baseTotal,
        body.cancellation ?? "moderate",
        body.checkInDate,
        undefined,
        initiator,
      );

      let refundAmount = policyQuote.refundAmount;
      let refundPercent = policyQuote.refundPercent;
      let reason = body.reason?.trim() || policyQuote.reason;

      if (typeof body.requestedRefundAmount === "number") {
        if (!canAdminFinanceRefund) {
          return json(
            {
              error:
                "Довільна сума часткового повернення доступна лише адміністратору з правом «Комісії та фінансові налаштування»",
            },
            403,
          );
        }
        const customAmt = Math.round(body.requestedRefundAmount);
        if (!Number.isFinite(customAmt) || customAmt <= 0) {
          return json({ error: "Сума повернення має бути більшою за 0" }, 400);
        }
        if (customAmt > remainingRefundable) {
          return json(
            {
              error: `Сума повернення (${customAmt}) перевищує залишок до повернення (${remainingRefundable})`,
            },
            400,
          );
        }
        refundAmount = customAmt;
        refundPercent = baseTotal > 0 ? Math.round((customAmt / baseTotal) * 100) : 0;
        if (!body.reason?.trim()) {
          reason =
            customAmt < baseTotal
              ? `Часткове повернення адміністратором (${refundPercent}%).`
              : "Повне повернення адміністратором (100%).";
        }
      } else if (refundAmount > remainingRefundable) {
        refundAmount = remainingRefundable;
        refundPercent = baseTotal > 0 ? Math.round((refundAmount / baseTotal) * 100) : 0;
      }

      const isPartial = refundAmount > 0 && alreadyRefunded + refundAmount < baseTotal;

      let providerRefundStatus =
        refundAmount > 0
          ? cfg.paymentMode === "live"
            ? "processing"
            : isPartial
              ? "sandbox_partial_refunded"
              : "sandbox_refunded"
          : "no_refund_due";
      let refundRef =
        refundAmount > 0
          ? `REF-${body.bookingId}-${Date.now().toString(36).toUpperCase()}`
          : "";

      // Execute real WayForPay REFUND API call when order was processed via WayForPay
      if (
        existingOrder?.provider === "wayforpay" &&
        refundAmount > 0 &&
        process.env["WAYFORPAY_MERCHANT_ACCOUNT"]?.trim() &&
        process.env["WAYFORPAY_SECRET_KEY"]?.trim()
      ) {
        const merchantAccount = process.env["WAYFORPAY_MERCHANT_ACCOUNT"].trim();
        const secretKey = process.env["WAYFORPAY_SECRET_KEY"].trim();
        const merchantSignature = signWayForPayFields(
          [merchantAccount, existingOrder.orderId, refundAmount, existingOrder.currency],
          secretKey,
        );
        const wfpRes = await fetch("https://api.wayforpay.com/api", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            transactionType: "REFUND",
            merchantAccount,
            orderReference: existingOrder.orderId,
            amount: refundAmount,
            currency: existingOrder.currency,
            comment: reason,
            merchantSignature,
            apiVersion: 1,
          }),
        });
        if (!wfpRes.ok) {
          return json({ error: `WayForPay REFUND повернув HTTP ${wfpRes.status}` }, 502);
        }
        const wfpData = (await wfpRes.json()) as {
          merchantAccount?: string;
          orderReference?: string;
          transactionStatus?: string;
          reasonCode?: number;
          reason?: string;
          merchantSignature?: string;
        };
        if (wfpData.merchantSignature) {
          const validRefSig = verifyWayForPaySignature(
            [
              wfpData.merchantAccount ?? merchantAccount,
              wfpData.orderReference ?? existingOrder.orderId,
              wfpData.transactionStatus ?? "",
              wfpData.reasonCode ?? "",
            ],
            wfpData.merchantSignature,
            secretKey,
          );
          if (!validRefSig) {
            return json({ error: "Недійсний підпис відповіді WayForPay REFUND" }, 502);
          }
        }
        const okStatus =
          wfpData.transactionStatus === "Refunded" ||
          wfpData.transactionStatus === "Voided" ||
          wfpData.reasonCode === 1100;
        if (!okStatus) {
          return json(
            {
              error: `WayForPay відхилив повернення (${wfpData.reason || wfpData.transactionStatus || "error"})`,
            },
            502,
          );
        }
        providerRefundStatus =
          existingOrder.mode === "test"
            ? isPartial
              ? "wayforpay_test_partial_refunded"
              : "wayforpay_test_refunded"
            : isPartial
              ? "wayforpay_partial_refunded"
              : "wayforpay_refunded";
        refundRef = `WFP-REF-${existingOrder.orderId.slice(-8)}-${Date.now().toString(36).slice(-4).toUpperCase()}`;
      }

      const { refund, duplicate, order: updatedOrder } = await store.recordRefundAtomic(
        body.bookingId,
        (order) => ({
          refundRef,
          ...(refundIdempotencyKey ? { idempotencyKey: refundIdempotencyKey } : {}),
          bookingId: body.bookingId,
          ...(order ? { orderId: order.orderId } : {}),
          amount: refundAmount,
          refundPercent,
          currency: order?.currency ?? "UAH",
          reason,
          provider: order?.provider ?? cfg.activeProvider,
          mode: order?.mode ?? cfg.paymentMode,
          status: providerRefundStatus,
          createdAt: new Date().toISOString(),
          initiator,
        }),
        {
          ...(refundIdempotencyKey ? { refundIdempotencyKey } : {}),
          ...(existingOrder ? { orderId: existingOrder.orderId } : {}),
        },
      );

      return json({
        ok: true,
        duplicate,
        bookingId: body.bookingId,
        mode: refund.mode,
        provider: refund.provider,
        refundStatus: refund.status,
        refundRef: refund.refundRef,
        isPartial,
        cumulativeRefunded: updatedOrder?.refundedTotal ?? refund.amount,
        remainingRefundable: Math.max(0, baseTotal - (updatedOrder?.refundedTotal ?? refund.amount)),
        cancellation: policyQuote.cancellation,
        daysUntilCheckIn: policyQuote.daysUntilCheckIn,
        refundPercent: refund.refundPercent,
        refundAmount: refund.amount,
        retainedAmount: Math.max(0, baseTotal - (updatedOrder?.refundedTotal ?? refund.amount)),
        reason: refund.reason,
      });
    } catch {
      return json({ error: "Помилка оформлення повернення" }, 400);
    }
  }

  if (path === "/api/payouts/provider-dispatch" && method === "POST") {
    const caller = await verifyBearerAuth(request);
    if (!caller) {
      return json({ error: "Потрібна авторизація адміністратора" }, 401);
    }
    if (!caller.isAdmin) {
      return json(
        { error: "Недостатньо прав: виплати доступні лише адміністратору ROVVELA CONTROL" },
        403,
      );
    }
    if (!callerHasPermission(caller, "commissionsFinance")) {
      return json(
        { error: "Недостатньо прав: потрібен доступ до «Комісії та фінансові налаштування»" },
        403,
      );
    }

    try {
      const body = (await request.json()) as {
        payoutRequestId: string;
        amount: number;
        currency: Currency;
        method?: "iban" | "card";
        destination: string;
        okpo?: string;
        recipientName: string;
      };
      if (!body.payoutRequestId || !body.destination || !body.amount || body.amount <= 0) {
        return json({ error: "Некоректні реквізити для виплати" }, 400);
      }

      const cfg = getEnvConfig(url.origin);

      // Adapter 1: WayForPay Partner P2P_ACCOUNT (ONLY when explicitly enabled by WAYFORPAY_PAYOUTS_ENABLED=true)
      if (cfg.wayforpayPayoutsEnabled) {
        const cleanDest = body.destination.replace(/\s+/g, "").toUpperCase();
        const cleanOkpo = (body.okpo ?? "").replace(/\s+/g, "");
        const validationErr = validatePayoutRequisites({
          method: body.method ?? (cleanDest.startsWith("UA") ? "iban" : "card"),
          destination: cleanDest,
          okpo: cleanOkpo,
          recipientName: body.recipientName,
        });
        if (validationErr) {
          return json({ error: validationErr }, 400);
        }
        if (!cleanDest.startsWith("UA") || !cleanOkpo) {
          return json(
            {
              error:
                "Для виплати через WayForPay P2P_ACCOUNT обов'язкові коректний IBAN (UA...) та ЄДРПОУ/ІПН отримувача.",
            },
            400,
          );
        }

        const merchantAccount = process.env["WAYFORPAY_MERCHANT_ACCOUNT"]!.trim();
        const secretKey = process.env["WAYFORPAY_SECRET_KEY"]!.trim();
        const merchantSignature = signWayForPayFields(
          [
            merchantAccount,
            body.payoutRequestId,
            body.amount,
            body.currency,
            cleanDest,
            cleanOkpo,
            body.recipientName.trim(),
          ],
          secretKey,
        );

        const wfpRes = await fetch("https://api.wayforpay.com/api", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            transactionType: "P2P_ACCOUNT",
            merchantAccount,
            orderReference: body.payoutRequestId,
            amount: body.amount,
            currency: body.currency,
            iban: cleanDest,
            okpo: cleanOkpo,
            accountName: body.recipientName.trim(),
            description: `Виплата власнику ROVVELA ${body.payoutRequestId}`,
            merchantSignature,
            apiVersion: 1,
          }),
        });
        if (!wfpRes.ok) {
          return json(
            {
              dispatched: false,
              automatedPayoutsAvailable: true,
              payoutApiStatus: "provider_error",
              mode: "provider_api",
              status: "provider_error",
              message: `WayForPay P2P_ACCOUNT повернув HTTP ${wfpRes.status}`,
            },
            502,
          );
        }
        const wfpData = (await wfpRes.json()) as {
          transactionStatus?: string;
          reasonCode?: number;
          reason?: string;
          authCode?: string;
        };
        const approved =
          wfpData.transactionStatus === "Approved" || wfpData.reasonCode === 1100;
        if (!approved) {
          return json(
            {
              dispatched: false,
              automatedPayoutsAvailable: true,
              payoutApiStatus: "provider_rejected",
              mode: "provider_api",
              status: "provider_error",
              message: `WayForPay P2P_ACCOUNT відхилив виплату: ${wfpData.reason || wfpData.transactionStatus || "error"}`,
            },
            502,
          );
        }
        const transferRef = wfpData.authCode
          ? `WFP-P2P-${wfpData.authCode}`
          : `WFP-P2P-${body.payoutRequestId}`;
        await store.appendAuditEvent({
          type: "payout_dispatched",
          bookingId: body.payoutRequestId,
          amount: body.amount,
          currency: body.currency,
          provider: "wayforpay",
          status: "paid",
          details: `Виконано WayForPay P2P_ACCOUNT переказ ${transferRef}`,
        });
        return json({
          dispatched: true,
          automatedPayoutsAvailable: true,
          payoutApiStatus: "connected",
          mode: "provider_api",
          status: "paid",
          transferRef,
        });
      }

      // Adapter 2: Generic external Payout API (if PAYOUT_API_URL + PAYOUT_API_KEY configured)
      if (!cfg.payoutApiConfigured) {
        return json({
          dispatched: false,
          automatedPayoutsAvailable: false,
          payoutApiStatus: "not_connected",
          mode: "manual_bank",
          status: "manual_confirmation_required",
          message:
            "Автоматичний платіжний API виплат не підключено (WAYFORPAY_PAYOUTS_ENABLED=false, PAYOUT_API_URL відсутній). Проведіть реальний переказ через банк та введіть підтверджений номер квитанції (IBAN/транзакції) для зміни статусу на «Виплачено».",
        });
      }

      const payoutUrlRaw = process.env["PAYOUT_API_URL"]!;
      let payoutUrlObj: URL;
      try {
        payoutUrlObj = new URL(payoutUrlRaw);
      } catch {
        return json({ error: "Некоректний формат PAYOUT_API_URL на сервері" }, 500);
      }
      if (
        payoutUrlObj.protocol !== "https:" ||
        /^(169\.254\.|127\.|10\.|192\.168\.|localhost$)/i.test(payoutUrlObj.hostname)
      ) {
        return json({ error: "PAYOUT_API_URL має використовувати безпечний HTTPS-адрес" }, 500);
      }

      const resp = await fetch(payoutUrlObj.toString(), {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${process.env["PAYOUT_API_KEY"]!}`,
        },
        body: JSON.stringify(body),
      });
      if (!resp.ok) {
        return json(
          {
            dispatched: false,
            automatedPayoutsAvailable: true,
            payoutApiStatus: "provider_error",
            mode: "provider_api",
            status: "provider_error",
            message: `Провайдер виплат повернув статус ${resp.status}`,
          },
          502,
        );
      }
      const providerResp = (await resp.json()) as { transferRef?: string };
      if (!providerResp.transferRef || providerResp.transferRef.trim().length < 4) {
        return json(
          {
            dispatched: false,
            automatedPayoutsAvailable: true,
            payoutApiStatus: "provider_missing_ref",
            mode: "provider_api",
            status: "provider_error",
            message: "Провайдер виплат не повернув підтверджений номер транзакції (transferRef).",
          },
          502,
        );
      }
      await store.appendAuditEvent({
        type: "payout_dispatched",
        bookingId: body.payoutRequestId,
        amount: body.amount,
        currency: body.currency,
        provider: "external_payout_api",
        status: "paid",
        details: `Виконано зовнішній переказ ${providerResp.transferRef.trim()}`,
      });
      return json({
        dispatched: true,
        automatedPayoutsAvailable: true,
        payoutApiStatus: "connected",
        mode: "provider_api",
        status: "paid",
        transferRef: providerResp.transferRef.trim(),
      });
    } catch {
      return json({ error: "Помилка обробки запиту на виплату" }, 400);
    }
  }

  if (path === "/api/notifications/send" && method === "POST") {
    const caller = await verifyBearerAuth(request);
    if (!caller) {
      return json({ error: "Потрібна авторизація для надсилання сповіщень" }, 401);
    }

    try {
      const body = (await request.json()) as {
        to?: string;
        subject: string;
        text: string;
        event: string;
      };
      const cleanSubject = String(body.subject ?? "")
        .replace(/[\r\n]+/g, " ")
        .trim()
        .slice(0, 200);
      const cleanText = String(body.text ?? "").trim().slice(0, 4000);
      const cleanEvent = String(body.event ?? "notification")
        .replace(/[^a-zA-Z0-9_.:-]/g, "")
        .slice(0, 80);
      if (!cleanSubject || !cleanText) {
        return json({ error: "Потрібні тема та текст повідомлення" }, 400);
      }

      const resendKey = process.env["RESEND_API_KEY"]?.trim();
      const webhookUrl = process.env["EMAIL_WEBHOOK_URL"]?.trim();
      const fromAddress = process.env["EMAIL_FROM"]?.trim() || SITE_EMAILS.defaultFrom;
      const cleanTo = String(body.to ?? "").replace(/[\r\n]+/g, "").trim();
      const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanTo) && cleanTo.length <= 254;

      if (!cleanTo || !isValidEmail) {
        return json({
          delivered: false,
          emailStatus: "not_applicable",
          provider: "none",
          note: "Отримувач не має коректної електронної пошти для надсилання.",
        });
      }

      // Prevent open email-relay abuse when a live mail provider is configured:
      // non-admin / non-host callers may only trigger emails to their own verified email address.
      if (
        (resendKey || webhookUrl) &&
        !caller.isAdmin &&
        !caller.canHost &&
        caller.email.toLowerCase() !== cleanTo.toLowerCase()
      ) {
        return json(
          { error: "Надсилання листів стороннім отримувачам обмежено політикою безпеки" },
          403,
        );
      }

      if (resendKey) {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${resendKey}`,
          },
          body: JSON.stringify({
            from: fromAddress,
            to: [cleanTo],
            subject: cleanSubject,
            text: cleanText,
          }),
        });
        if (!res.ok) {
          return json({
            delivered: false,
            emailStatus: "failed",
            provider: "resend",
            note: `Помилка Resend API (${res.status})`,
          });
        }
        return json({
          delivered: true,
          emailStatus: "sent",
          provider: "resend",
          note: "Лист успішно надіслано через Resend.",
        });
      }

      if (webhookUrl) {
        let parsedWebhook: URL;
        try {
          parsedWebhook = new URL(webhookUrl);
        } catch {
          return json({
            delivered: false,
            emailStatus: "failed",
            provider: "webhook",
            note: "Некоректний EMAIL_WEBHOOK_URL у конфігурації сервера.",
          });
        }
        if (
          parsedWebhook.protocol !== "https:" ||
          /^(169\.254\.|127\.|10\.|192\.168\.|localhost$)/i.test(parsedWebhook.hostname)
        ) {
          return json({
            delivered: false,
            emailStatus: "failed",
            provider: "webhook",
            note: "EMAIL_WEBHOOK_URL має вказувати на зовнішній HTTPS-endpoint.",
          });
        }
        const res = await fetch(parsedWebhook.toString(), {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            from: fromAddress,
            to: cleanTo,
            subject: cleanSubject,
            text: cleanText,
            event: cleanEvent,
          }),
        });
        if (!res.ok) {
          return json({
            delivered: false,
            emailStatus: "failed",
            provider: "webhook",
            note: `Помилка поштового вебхука (${res.status})`,
          });
        }
        return json({
          delivered: true,
          emailStatus: "sent",
          provider: "webhook",
          note: "Лист передано у поштовий шлюз.",
        });
      }

      return json({
        delivered: false,
        emailStatus: "queued_unconfigured",
        provider: "none",
        note: "Email не підключено (RESEND_API_KEY або EMAIL_WEBHOOK_URL не задані). Сповіщення збережено в кабінеті ROVVELA зі статусом очікування підключення пошти.",
      });
    } catch {
      return json({ error: "Помилка сервісу сповіщень" }, 400);
    }
  }

  if (path === "/api/uploads/validate" && method === "POST") {
    try {
      const body = (await request.json()) as {
        fileName: string;
        mimeType: string;
        sizeBytes: number;
        headerBase64: string;
      };
      const MAX_BYTES = 10 * 1024 * 1024;
      const allowedMimes = new Set(["image/jpeg", "image/png", "image/webp"]);
      if (!body.fileName || typeof body.sizeBytes !== "number" || body.sizeBytes <= 0) {
        return json({ valid: false, error: "Некоректний файл зображення" }, 400);
      }
      if (body.sizeBytes > MAX_BYTES) {
        return json({ valid: false, error: "Максимальний розмір одного фото — 10 МБ" }, 400);
      }
      if (!allowedMimes.has(body.mimeType)) {
        return json(
          { valid: false, error: "Дозволені лише зображення JPG, PNG або WebP (SVG/скрипти заборонені)" },
          400,
        );
      }
      const headerBytes = new Uint8Array(Buffer.from(body.headerBase64 || "", "base64"));
      const detected = detectImageMagicBytes(headerBytes);
      if (!detected) {
        return json(
          {
            valid: false,
            error: "Вміст файлу не відповідає дійсному формату JPG/PNG/WebP. Завантаження заблоковано.",
          },
          400,
        );
      }
      return json({
        valid: true,
        detectedMime: detected,
        maxSizeMb: 10,
      });
    } catch {
      return json({ valid: false, error: "Помилка перевірки файлу" }, 400);
    }
  }

  // ---------- Admin-only TEST MODE & Safe Cleanup APIs ----------
  if (path === "/api/admin/testers" && method === "POST") {
    const caller = await verifyBearerAuth(request);
    if (!caller) return json({ error: "Потрібна авторизація адміністратора" }, 401);
    if (!caller.isAdmin) {
      return json({ error: "Керування тестувальниками дозволено лише адміністратору" }, 403);
    }
    if (!callerHasPermission(caller, "usersListings")) {
      return json(
        { error: "Недостатньо прав: потрібен доступ до «Користувачі та оголошення»" },
        403,
      );
    }
    try {
      const body = (await request.json()) as { userId?: string; isTester?: boolean };
      const userId = body.userId?.trim();
      if (!userId || typeof body.isTester !== "boolean") {
        return json({ error: "Вкажіть userId та boolean isTester" }, 400);
      }

      const sql = getPgAdmin();
      const sb = getSupabaseAdmin();
      if (sql) {
        const updated = await sql<Array<{ id: string; full_name: string; is_tester: boolean }>>`
          update public.profiles
          set is_tester = ${body.isTester}, updated_at = now()
          where id = ${userId} or auth_user_id::text = ${userId}
          returning id, full_name, is_tester
        `;
        const target = updated[0];
        if (!target) return json({ error: "Користувача не знайдено" }, 404);
        await sql`
          insert into public.admin_logs (id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result)
          values (
            ${`au-${Date.now().toString(36)}`},
            ${caller.uid},
            ${caller.uid}::uuid,
            ${caller.email || "Адміністратор"},
            ${body.isTester ? "Надано права тестувальника (TEST MODE)" : "Відкликано права тестувальника (TEST MODE)"},
            ${"profile"},
            ${target.id},
            ${"success"}
          )
        `;
        return json({ ok: true, userId: target.id, isTester: target.is_tester });
      }
      if (sb) {
        const { error } = await sb
          .from("profiles")
          .update({ is_tester: body.isTester })
          .eq("id", userId);
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true, userId, isTester: body.isTester });
      }
      return json({ ok: true, userId, isTester: body.isTester, localOnly: true });
    } catch {
      return json({ error: "Помилка оновлення прав тестувальника" }, 400);
    }
  }

  if (path === "/api/admin/platform-modes" && method === "POST") {
    const caller = await verifyBearerAuth(request);
    if (!caller) return json({ error: "Потрібна авторизація адміністратора" }, 401);
    if (!caller.isAdmin) {
      return json({ error: "Керування режимами платформи дозволено лише адміністратору" }, 403);
    }
    if (!callerHasPermission(caller, "siteSettings")) {
      return json(
        { error: "Недостатньо прав: потрібен доступ до «Налаштування сайту»" },
        403,
      );
    }
    try {
      const body = (await request.json()) as {
        showDemoListings?: boolean;
        testModeEnabled?: boolean;
        livePaymentsEnabled?: boolean;
      };
      if (body.livePaymentsEnabled === true) {
        return json(
          {
            error:
              "Онлайн-оплата проживання вимкнена бізнес-моделлю ROVVELA (оплата безпосередньо власнику при заселенні).",
            code: "STAY_ONLINE_PAYMENTS_DISABLED",
          },
          400,
        );
      }

      const sql = getPgAdmin();
      if (sql) {
        const [updated] = await sql<
          Array<{
            show_demo_listings: boolean;
            test_mode_enabled: boolean;
            live_payments_enabled: boolean;
          }>
        >`
          update public.platform_settings
          set
            show_demo_listings = false,
            test_mode_enabled = coalesce(${body.testModeEnabled ?? null}::boolean, test_mode_enabled),
            live_payments_enabled = false,
            updated_at = now()
          where id = ${"platform"}
          returning show_demo_listings, test_mode_enabled, live_payments_enabled
        `;
        await sql`
          insert into public.admin_logs (id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result)
          values (
            ${`au-${Date.now().toString(36)}`},
            ${caller.uid},
            ${caller.uid}::uuid,
            ${caller.email || "Адміністратор"},
            ${"Оновлено режими платформи"},
            ${"platform_settings"},
            ${"platform"},
            ${"success"}
          )
        `;
        return json({
          ok: true,
          showDemoListings: false,
          testModeEnabled: updated?.test_mode_enabled === true,
          livePaymentsEnabled: false,
        });
      }

      return json({
        ok: true,
        showDemoListings: false,
        testModeEnabled: Boolean(body.testModeEnabled),
        livePaymentsEnabled: false,
        localOnly: true,
      });
    } catch {
      return json({ error: "Помилка оновлення режимів платформи" }, 400);
    }
  }

  if (path === "/api/admin/test-data/cleanup" && method === "POST") {
    const caller = await verifyBearerAuth(request);
    if (!caller) return json({ error: "Потрібна авторизація адміністратора" }, 401);
    if (!caller.isAdmin) {
      return json({ error: "Очищення тестових даних дозволено лише адміністратору" }, 403);
    }
    if (!callerHasPermission(caller, "siteSettings")) {
      return json(
        { error: "Недостатньо прав: потрібен доступ до «Налаштування сайту»" },
        403,
      );
    }
    try {
      const storePurge = await store.purgeTestOrders();
      let dbDeleted: Record<string, number> = {
        payment_transactions: 0,
        payments: 0,
        bookings: 0,
        notifications: 0,
        listings: 0,
      };

      const sql = getPgAdmin();
      if (sql) {
        const [res] = await sql.begin(async (tx) => {
          const txSql = tx as unknown as typeof sql;
          await txSql`select set_config('request.jwt.claim.role', 'service_role', true)`;
          return txSql<Array<{ result: { ok?: boolean; deleted?: Record<string, number> } }>>`
            select public.cleanup_test_data_atomic() as result
          `;
        });
        if (res?.result?.deleted) {
          dbDeleted = res.result.deleted;
        }
        await sql`
          insert into public.admin_logs (id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result)
          values (
            ${`au-${Date.now().toString(36)}`},
            ${caller.uid},
            ${caller.uid}::uuid,
            ${caller.email || "Адміністратор"},
            ${"Очищено тестові дані (TEST MODE)"},
            ${"test_data"},
            ${JSON.stringify(dbDeleted)},
            ${"success"}
          )
        `;
      } else if (isSupabaseServerConfigured()) {
        const sb = getSupabaseAdmin();
        if (sb) {
          const { data } = await sb.rpc("cleanup_test_data_atomic");
          if (data && typeof data === "object" && "deleted" in data) {
            dbDeleted = (data as { deleted: Record<string, number> }).deleted;
          }
        }
      }

      return json({
        ok: true,
        deleted: {
          ...dbDeleted,
          sandboxOrders: storePurge.ordersRemoved,
        },
      });
    } catch {
      return json({ error: "Помилка очищення тестових даних" }, 500);
    }
  }

  if (path === "/api/admin/access" && method === "GET") {
    const caller = await verifyBearerAuth(request);
    if (!caller) {
      return json({ authorized: false, error: "Потрібна авторизація" }, 401);
    }
    if (!caller.emailVerified) {
      return json(
        { authorized: false, error: "Необхідно підтвердити електронну пошту" },
        403,
      );
    }
    if (!caller.isAdmin) {
      return json(
        { authorized: false, role: caller.role ?? "traveler", error: "Доступ лише для адміністраторів" },
        403,
      );
    }
    const isPrimary = Boolean(
      caller.isPrimaryAdmin || (caller.isAdmin && isPrimaryAdminEmail(caller.email)),
    );
    const adminPermissions = normalizeAdminPermissions(
      caller.adminPermissions ?? null,
      isPrimary,
    );
    return json({
      authorized: true,
      uid: caller.uid,
      email: caller.email,
      role: "admin",
      isPrimaryAdmin: isPrimary,
      adminPermissions,
    });
  }

  if (path === "/api/admin/admins" && method === "POST") {
    const caller = await verifyBearerAuth(request);
    if (!caller) {
      return json({ ok: false, error: "Потрібна авторизація адміністратора" }, 401);
    }
    if (!caller.emailVerified || !caller.isAdmin) {
      return json(
        { ok: false, error: "Доступ дозволено лише підтвердженому адміністратору" },
        403,
      );
    }
    const callerIsPrimary = Boolean(
      caller.isPrimaryAdmin || isPrimaryAdminEmail(caller.email),
    );
    if (!callerIsPrimary) {
      return json(
        {
          ok: false,
          error:
            "Лише головний адміністратор має право призначати, змінювати права або видаляти інших адміністраторів.",
        },
        403,
      );
    }

    try {
      const body = (await request.json()) as {
        userId?: unknown;
        email?: unknown;
        action?: unknown;
        reason?: unknown;
        permissions?: unknown;
      };
      const userId = typeof body.userId === "string" ? body.userId.trim() : "";
      const email =
        typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      const action = typeof body.action === "string" ? body.action.trim() : "";
      const reason =
        typeof body.reason === "string" ? body.reason.trim().slice(0, 500) : "";

      const validActions = [
        "grant",
        "revoke",
        "block",
        "unblock",
        "delete",
        "update_permissions",
      ];
      if (!validActions.includes(action)) {
        return json(
          { ok: false, error: "Некоректна дія керування адміністратором." },
          400,
        );
      }

      const hasValidUserId =
        Boolean(userId) && userId.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(userId);
      const hasValidEmail =
        Boolean(email) &&
        email.length <= 254 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

      if (!hasValidUserId && !hasValidEmail) {
        return json(
          {
            ok: false,
            error: "Вкажіть коректний userId або email зареєстрованого користувача.",
          },
          400,
        );
      }
      if (userId && !hasValidUserId) {
        return json(
          { ok: false, error: "Некоректний ідентифікатор користувача." },
          400,
        );
      }
      if (email && !hasValidEmail) {
        return json(
          { ok: false, error: "Вкажіть коректну email-адресу користувача." },
          400,
        );
      }

      let parsedPermissions: ReturnType<typeof normalizeAdminPermissions> | undefined;
      if (action === "update_permissions") {
        const parsed = parseStrictPermissionsInput(body.permissions);
        if (!parsed.ok) {
          return json({ ok: false, error: parsed.error }, 400);
        }
        parsedPermissions = parsed.value;
      } else if (action === "grant" && body.permissions !== undefined) {
        const parsed = parseStrictPermissionsInput(body.permissions);
        if (!parsed.ok) {
          return json({ ok: false, error: parsed.error }, 400);
        }
        parsedPermissions = parsed.value;
      }

      if (
        (hasValidUserId && userId === caller.uid) ||
        (hasValidEmail &&
          (email === caller.email.trim().toLowerCase() || isPrimaryAdminEmail(email)))
      ) {
        return json(
          {
            ok: false,
            error:
              "Неможливо змінювати власну роль адміністратора, обмежувати права або блокувати акаунт головного адміністратора.",
          },
          403,
        );
      }

      const sql = getPgAdmin();
      if (sql) {
        interface TargetProfileRow {
          id: string;
          auth_user_id: string | null;
          full_name: string | null;
          email: string | null;
          role: string;
          status: string;
          can_host: boolean | null;
          is_primary_admin?: boolean | null;
          admin_permissions?: Record<string, unknown> | null;
        }
        let targetRows: TargetProfileRow[] = [];
        try {
          targetRows = hasValidUserId
            ? await sql<TargetProfileRow[]>`
                select id, auth_user_id::text as auth_user_id, full_name, email, role, status, can_host, is_primary_admin, admin_permissions
                from public.profiles
                where id = ${userId} or auth_user_id::text = ${userId}
                limit 1
              `
            : await sql<TargetProfileRow[]>`
                select id, auth_user_id::text as auth_user_id, full_name, email, role, status, can_host, is_primary_admin, admin_permissions
                from public.profiles
                where lower(trim(coalesce(email, ''))) = ${email}
                limit 1
              `;
        } catch {
          targetRows = hasValidUserId
            ? await sql<TargetProfileRow[]>`
                select id, auth_user_id::text as auth_user_id, full_name, email, role, status, can_host
                from public.profiles
                where id = ${userId} or auth_user_id::text = ${userId}
                limit 1
              `
            : await sql<TargetProfileRow[]>`
                select id, auth_user_id::text as auth_user_id, full_name, email, role, status, can_host
                from public.profiles
                where lower(trim(coalesce(email, ''))) = ${email}
                limit 1
              `;
        }

        const target = targetRows[0];
        if (!target) {
          return json(
            {
              ok: false,
              error: hasValidEmail
                ? `Користувача з email ${email} не знайдено. Користувач має спочатку зареєструватися.`
                : "Користувача не знайдено.",
            },
            404,
          );
        }

        if (
          target.id === caller.uid ||
          target.auth_user_id === caller.uid ||
          isProtectedPrimaryAdminTarget({
            id: target.id,
            uid: target.auth_user_id,
            email: target.email,
            role: target.role,
            status: target.status,
            isPrimaryAdmin: target.is_primary_admin,
          })
        ) {
          return json(
            {
              ok: false,
              error: "Неможливо змінювати права, блокувати або видаляти головного адміністратора.",
            },
            403,
          );
        }

        const targetLabel = `${target.full_name ?? target.id} (${target.email ?? ""})`;

        if (action === "grant") {
          if (target.status === "blocked") {
            return json(
              {
                ok: false,
                error: "Спочатку розблокуйте користувача перед призначенням адміністратором.",
              },
              409,
            );
          }
          const finalPerms = normalizeAdminPermissions(
            parsedPermissions ?? target.admin_permissions ?? null,
            false,
          );
          const dbPerms = toDbAdminPermissions(finalPerms);
          try {
            await sql`
              update public.profiles
              set role = 'admin', can_host = true, admin_permissions = ${JSON.stringify(dbPerms)}::jsonb, updated_at = now()
              where id = ${target.id}
            `;
          } catch {
            await sql`
              update public.profiles
              set role = 'admin', can_host = true, updated_at = now()
              where id = ${target.id}
            `;
          }
          await sql`
            insert into public.admin_logs (id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result)
            values (
              ${`au-${Date.now().toString(36)}`},
              ${caller.uid},
              ${caller.uid}::uuid,
              ${caller.email || "Головний адміністратор"},
              ${hasValidEmail ? "Призначено адміністратора за email" : "Призначено адміністратора"},
              ${"profile"},
              ${`${targetLabel}${reason ? ` — ${reason}` : ""}`},
              ${"success"}
            )
          `;
          return json({
            ok: true,
            userId: target.id,
            email: target.email ?? "",
            role: "admin",
            canHost: true,
            adminPermissions: finalPerms,
          });
        }

        if (action === "update_permissions") {
          if (target.role !== "admin") {
            return json(
              { ok: false, error: "Оновлювати права доступу можна лише для активного адміністратора." },
              409,
            );
          }
          const finalPerms = parsedPermissions!;
          const dbPerms = toDbAdminPermissions(finalPerms);
          try {
            await sql`
              update public.profiles
              set admin_permissions = ${JSON.stringify(dbPerms)}::jsonb, updated_at = now()
              where id = ${target.id}
            `;
          } catch {
            return json(
              {
                ok: false,
                error:
                  "Застосуйте SQL-міграцію 0020 (колонка profiles.admin_permissions) для збереження індивідуальних прав адміністратора.",
              },
              503,
            );
          }
          await sql`
            insert into public.admin_logs (id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result)
            values (
              ${`au-${Date.now().toString(36)}`},
              ${caller.uid},
              ${caller.uid}::uuid,
              ${caller.email || "Головний адміністратор"},
              ${"Оновлено права доступу адміністратора"},
              ${"profile"},
              ${`${targetLabel}${reason ? ` — ${reason}` : ""}`},
              ${"success"}
            )
          `;
          return json({
            ok: true,
            userId: target.id,
            email: target.email ?? "",
            adminPermissions: finalPerms,
          });
        }

        if (action === "revoke") {
          const [listingAgg] = await sql<Array<{ cnt: string }>>`
            select count(*)::text as cnt
            from public.listings
            where (host_id = ${target.id} or host_auth_uid::text = ${target.auth_user_id ?? target.id})
              and status <> 'deleted'
              and deleted_at is null
          `;
          const hasListings = Number(listingAgg?.cnt ?? 0) > 0;
          const nextRole = hasListings ? "host" : "traveler";
          try {
            await sql`
              update public.profiles
              set role = ${nextRole}, can_host = ${hasListings}, admin_permissions = null, updated_at = now()
              where id = ${target.id}
            `;
          } catch {
            await sql`
              update public.profiles
              set role = ${nextRole}, can_host = ${hasListings}, updated_at = now()
              where id = ${target.id}
            `;
          }
          await sql`
            insert into public.admin_logs (id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result)
            values (
              ${`au-${Date.now().toString(36)}`},
              ${caller.uid},
              ${caller.uid}::uuid,
              ${caller.email || "Головний адміністратор"},
              ${"Знято роль адміністратора"},
              ${"profile"},
              ${`${targetLabel}${reason ? ` — ${reason}` : ""}`},
              ${"success"}
            )
          `;
          return json({ ok: true, userId: target.id, role: nextRole, canHost: hasListings });
        }

        if (action === "block" || action === "unblock") {
          const nextStatus = action === "block" ? "blocked" : "active";
          await sql`
            update public.profiles
            set status = ${nextStatus}, updated_at = now()
            where id = ${target.id}
          `;
          await sql`
            insert into public.admin_logs (id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result)
            values (
              ${`au-${Date.now().toString(36)}`},
              ${caller.uid},
              ${caller.uid}::uuid,
              ${caller.email || "Головний адміністратор"},
              ${nextStatus === "blocked" ? "Заблоковано адміністратора" : "Відновлено доступ адміністратора"},
              ${"profile"},
              ${`${targetLabel}${reason ? ` — ${reason}` : ""}`},
              ${"success"}
            )
          `;
          return json({ ok: true, userId: target.id, status: nextStatus });
        }

        if (action === "delete") {
          const uidMatch = target.auth_user_id ?? target.id;
          const [realListings] = await sql<Array<{ cnt: string }>>`
            select count(*)::text as cnt
            from public.listings
            where (host_id = ${target.id} or host_auth_uid::text = ${uidMatch})
              and coalesce(is_demo, false) = false
              and coalesce(is_test, false) = false
              and status <> 'deleted'
              and deleted_at is null
          `;
          if (Number(realListings?.cnt ?? 0) > 0) {
            return json(
              {
                ok: false,
                error:
                  "Неможливо видалити акаунт: у користувача є реальні об'єкти. Спочатку видаліть об'єкти або заблокуйте доступ.",
              },
              409,
            );
          }

          const [realBookings] = await sql<Array<{ cnt: string }>>`
            select count(*)::text as cnt
            from public.bookings
            where (traveler_id = ${target.id} or traveler_auth_uid::text = ${uidMatch}
              or host_id = ${target.id} or host_auth_uid::text = ${uidMatch})
              and coalesce(is_test, false) = false
          `;
          if (Number(realBookings?.cnt ?? 0) > 0) {
            return json(
              {
                ok: false,
                error:
                  "Неможливо видалити акаунт: є пов'язані реальні бронювання. Використайте «Блокувати».",
              },
              409,
            );
          }

          const [realCommissions] = await sql<Array<{ cnt: string }>>`
            select count(*)::text as cnt
            from public.commission_entries
            where (host_id = ${target.id} or host_auth_uid::text = ${uidMatch})
              and coalesce(is_test, false) = false
          `.catch(() => [{ cnt: "0" }]);
          if (Number(realCommissions?.cnt ?? 0) > 0) {
            return json(
              {
                ok: false,
                error:
                  "Неможливо видалити акаунт: є пов'язані комісійні нарахування. Використайте «Блокувати».",
              },
              409,
            );
          }

          await sql`delete from public.profiles where id = ${target.id}`;
          await sql`
            insert into public.admin_logs (id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result)
            values (
              ${`au-${Date.now().toString(36)}`},
              ${caller.uid},
              ${caller.uid}::uuid,
              ${caller.email || "Головний адміністратор"},
              ${"Видалено адміністратора"},
              ${"profile"},
              ${`${targetLabel}${reason ? ` — ${reason}` : ""}`},
              ${"success"}
            )
          `;
          const sb = getSupabaseAdmin();
          if (sb && target.auth_user_id) {
            await sb.auth.admin.deleteUser(target.auth_user_id).catch(() => {});
          }
          return json({ ok: true, userId: target.id, deleted: true });
        }
      }

      if (isSupabaseServerConfigured()) {
        const sb = getSupabaseAdmin();
        if (sb) {
          const selectCols =
            "id, auth_user_id, full_name, email, role, status, can_host, is_primary_admin, admin_permissions";
          const targetRes = hasValidUserId
            ? await sb
                .from("profiles")
                .select(selectCols)
                .or(`id.eq.${userId},auth_user_id.eq.${userId}`)
                .limit(1)
            : await sb
                .from("profiles")
                .select(selectCols)
                .ilike("email", email)
                .limit(1);
          let target: Record<string, unknown> | null =
            ((targetRes.data?.[0] ?? null) as Record<string, unknown> | null);
          if (targetRes.error && /column|schema cache/i.test(targetRes.error.message)) {
            const fallbackCols = "id, auth_user_id, full_name, email, role, status, can_host";
            const fallbackRes = hasValidUserId
              ? await sb
                  .from("profiles")
                  .select(fallbackCols)
                  .or(`id.eq.${userId},auth_user_id.eq.${userId}`)
                  .limit(1)
              : await sb
                  .from("profiles")
                  .select(fallbackCols)
                  .ilike("email", email)
                  .limit(1);
            target = (fallbackRes.data?.[0] ?? null) as Record<string, unknown> | null;
          }
          if (!target) {
            return json(
              {
                ok: false,
                error: hasValidEmail
                  ? `Користувача з email ${email} не знайдено. Користувач має спочатку зареєструватися.`
                  : "Користувача не знайдено.",
              },
              404,
            );
          }
          const targetId = String(target["id"] ?? "");
          const targetAuthUid =
            typeof target["auth_user_id"] === "string" ? target["auth_user_id"] : null;
          const targetEmail = String(target["email"] ?? "");
          const targetRole = String(target["role"] ?? "traveler");
          const targetStatus = String(target["status"] ?? "active");

          if (
            targetId === caller.uid ||
            targetAuthUid === caller.uid ||
            isProtectedPrimaryAdminTarget({
              id: targetId,
              uid: targetAuthUid,
              email: targetEmail,
              role: targetRole,
              status: targetStatus,
              isPrimaryAdmin: Boolean(target["is_primary_admin"]),
            })
          ) {
            return json(
              {
                ok: false,
                error: "Неможливо змінювати права, блокувати або видаляти головного адміністратора.",
              },
              403,
            );
          }

          if (action === "grant") {
            if (targetStatus === "blocked") {
              return json(
                {
                  ok: false,
                  error: "Спочатку розблокуйте користувача перед призначенням адміністратором.",
                },
                409,
              );
            }
            const finalPerms = normalizeAdminPermissions(
              parsedPermissions ??
                ((target["admin_permissions"] as Record<string, unknown> | null) ?? null),
              false,
            );
            const dbPerms = toDbAdminPermissions(finalPerms);
            let upd = await sb
              .from("profiles")
              .update({ role: "admin", can_host: true, admin_permissions: dbPerms })
              .eq("id", targetId);
            if (upd.error && /column|schema cache/i.test(upd.error.message)) {
              upd = await sb
                .from("profiles")
                .update({ role: "admin", can_host: true })
                .eq("id", targetId);
            }
            if (upd.error) {
              return json({ ok: false, error: upd.error.message }, 500);
            }
            return json({
              ok: true,
              userId: targetId,
              email: targetEmail,
              role: "admin",
              canHost: true,
              adminPermissions: finalPerms,
            });
          }

          if (action === "update_permissions") {
            if (targetRole !== "admin") {
              return json(
                { ok: false, error: "Оновлювати права доступу можна лише для активного адміністратора." },
                409,
              );
            }
            const finalPerms = parsedPermissions!;
            const dbPerms = toDbAdminPermissions(finalPerms);
            const upd = await sb
              .from("profiles")
              .update({ admin_permissions: dbPerms })
              .eq("id", targetId);
            if (upd.error) {
              return json({ ok: false, error: upd.error.message }, 500);
            }
            return json({
              ok: true,
              userId: targetId,
              email: targetEmail,
              adminPermissions: finalPerms,
            });
          }

          if (action === "revoke") {
            const listingsRes = await sb
              .from("listings")
              .select("id")
              .eq("host_id", targetId)
              .neq("status", "deleted")
              .is("deleted_at", null)
              .limit(1);
            const hasListings = (listingsRes.data?.length ?? 0) > 0;
            const nextRole = hasListings ? "host" : "traveler";
            let upd = await sb
              .from("profiles")
              .update({ role: nextRole, can_host: hasListings, admin_permissions: null })
              .eq("id", targetId);
            if (upd.error && /column|schema cache/i.test(upd.error.message)) {
              upd = await sb
                .from("profiles")
                .update({ role: nextRole, can_host: hasListings })
                .eq("id", targetId);
            }
            if (upd.error) {
              return json({ ok: false, error: upd.error.message }, 500);
            }
            return json({ ok: true, userId: targetId, role: nextRole, canHost: hasListings });
          }

          if (action === "block" || action === "unblock") {
            const nextStatus = action === "block" ? "blocked" : "active";
            const upd = await sb
              .from("profiles")
              .update({ status: nextStatus })
              .eq("id", targetId);
            if (upd.error) {
              return json({ ok: false, error: upd.error.message }, 500);
            }
            return json({ ok: true, userId: targetId, status: nextStatus });
          }

          if (action === "delete") {
            const listingsCheck = await sb
              .from("listings")
              .select("id")
              .eq("host_id", targetId)
              .neq("status", "deleted")
              .is("deleted_at", null)
              .eq("is_demo", false)
              .eq("is_test", false)
              .limit(1);
            if ((listingsCheck.data?.length ?? 0) > 0) {
              return json(
                {
                  ok: false,
                  error:
                    "Неможливо видалити акаунт: у користувача є реальні об'єкти. Спочатку видаліть об'єкти або заблокуйте доступ.",
                },
                409,
              );
            }
            const bookingsCheck = await sb
              .from("bookings")
              .select("id")
              .or(`traveler_id.eq.${targetId},host_id.eq.${targetId}`)
              .eq("is_test", false)
              .limit(1);
            if ((bookingsCheck.data?.length ?? 0) > 0) {
              return json(
                {
                  ok: false,
                  error:
                    "Неможливо видалити акаунт: є пов'язані реальні бронювання. Використайте «Блокувати».",
                },
                409,
              );
            }
            const commissionsCheck = await sb
              .from("commission_entries")
              .select("id")
              .eq("host_id", targetId)
              .eq("is_test", false)
              .limit(1);
            if (!commissionsCheck.error && (commissionsCheck.data?.length ?? 0) > 0) {
              return json(
                {
                  ok: false,
                  error:
                    "Неможливо видалити акаунт: є пов'язані комісійні нарахування. Використайте «Блокувати».",
                },
                409,
              );
            }

            const del = await sb.from("profiles").delete().eq("id", targetId);
            if (del.error) {
              return json({ ok: false, error: del.error.message }, 500);
            }
            if (targetAuthUid) {
              await sb.auth.admin.deleteUser(targetAuthUid).catch(() => {});
            }
            return json({ ok: true, deleted: true });
          }
        }
      }

      return json(
        {
          ok: false,
          fallbackAllowed: true,
          error: "Серверне підключення БД не налаштовано; використайте RLS-запис Supabase.",
        },
        503,
      );
    } catch {
      return json({ ok: false, error: "Помилка обробки запиту керування адміністратором." }, 400);
    }
  }

  if (path === "/api/commissions/calculate" && method === "POST") {
    try {
      const body = (await request.json()) as {
        total?: number;
        listingCommissionPct?: number | null;
        hostCommissionPct?: number | null;
        categoryCommissionPct?: number | null;
        globalCommissionPct?: number | null;
      };
      const total = Number(body.total ?? 0);
      if (!Number.isFinite(total) || total <= 0) {
        return json({ error: "Некоректна сума бронювання для розрахунку комісії" }, 400);
      }
      const priorityApplied: "listing" | "host" | "category" | "global" | "default" =
        typeof body.listingCommissionPct === "number"
          ? "listing"
          : typeof body.hostCommissionPct === "number"
            ? "host"
            : typeof body.categoryCommissionPct === "number"
              ? "category"
              : typeof body.globalCommissionPct === "number"
                ? "global"
                : "default";

      const commissionPct = resolveEffectiveCommissionPct(
        {
          commissionPct:
            typeof body.globalCommissionPct === "number"
              ? body.globalCommissionPct
              : DEFAULT_COMMISSION_PCT,
          ...(typeof body.categoryCommissionPct === "number"
            ? { categoryCommissions: { house: body.categoryCommissionPct } }
            : {}),
        },
        {
          category: "house",
          ...(typeof body.listingCommissionPct === "number"
            ? { commissionOverridePct: body.listingCommissionPct }
            : {}),
        },
        typeof body.hostCommissionPct === "number"
          ? { commissionOverridePct: body.hostCommissionPct }
          : null,
      );
      const commissionAmount = Math.round((total * commissionPct) / 100);
      const hostNetEstimate = Math.max(0, Math.round(total) - commissionAmount);

      return json({
        verifiedByServer: true,
        total: Math.round(total),
        commissionPct,
        commissionAmount,
        hostNetEstimate,
        priorityApplied,
      });
    } catch {
      return json({ error: "Невірний JSON у запиті розрахунку комісії" }, 400);
    }
  }

  // ---------- iCal Export (secret-token protected, zero guest PII) ----------
  if (path.startsWith("/api/ical/export/") && method === "GET") {
    let rawListingSegment = "";
    try {
      rawListingSegment = decodeURIComponent(path.slice("/api/ical/export/".length)).trim();
    } catch {
      return json({ error: "Некоректний ідентифікатор об'єкта" }, 400);
    }
    const listingId = rawListingSegment.replace(/\.ics$/i, "").trim();
    const token = (url.searchParams.get("token") ?? "").trim();
    if (!listingId || listingId.length > 128 || /[\r\n\0/]/.test(listingId)) {
      return json({ error: "Некоректний ідентифікатор об'єкта" }, 400);
    }
    if (!token || token.length < 16) {
      return json({ error: "Відсутній або недійсний токен експорту iCal" }, 403);
    }

    // 1) Check in-memory registry (used by tests & local preview)
    const mem = icalExportMemoryRegistry.get(listingId);
    if (mem) {
      if (!safeHexEqual(mem.token, token)) {
        return json({ error: "Недійсний або відкликаний токен експорту iCal" }, 403);
      }
      const icsBody = buildListingIcsFeed({
        listing: { id: mem.listingId, title: mem.title, blockedDates: mem.blockedDates },
        bookings: mem.bookings,
      });
      return new Response(icsBody, {
        status: 200,
        headers: {
          "content-type": "text/calendar; charset=utf-8",
          "content-disposition": `inline; filename="rovvela-${listingId.replace(/[^a-zA-Z0-9_-]/g, "")}.ics"`,
          "cache-control": "no-store, max-age=0",
        },
      });
    }

    // 2) Production / Supabase lookup
    try {
      const sql = getPgAdmin();
      const sb = isSupabaseServerConfigured() ? getSupabaseAdmin() : null;
      let storedToken = "";
      let listingTitle = listingId;
      let blockedDates: string[] = [];
      let bookings: Array<{
        id: string;
        listingId: string;
        status: "confirmed" | "checked_in" | "awaiting_stay_confirmation";
        from: string;
        to: string;
        isTest?: boolean;
      }> = [];

      if (sql) {
        const [tokRow] = await sql<Array<{ export_token: string }>>`
          select export_token from public.listing_ical_tokens where listing_id = ${listingId} limit 1
        `;
        storedToken = tokRow?.export_token ?? "";
        if (!storedToken || !safeHexEqual(storedToken, token)) {
          return json({ error: "Недійсний або відкликаний токен експорту iCal" }, 403);
        }
        const [lRow] = await sql<Array<{ title: string }>>`
          select title from public.listings where id = ${listingId} limit 1
        `;
        listingTitle = lRow?.title ?? listingId;
        const bRows = await sql<
          Array<{ id: string; status: string; check_in: string; check_out: string; is_test: boolean }>
        >`
          select id, status, check_in::text as check_in, check_out::text as check_out, coalesce(is_test, false) as is_test
          from public.bookings
          where listing_id = ${listingId}
            and coalesce(is_test, false) = false
            and status in ('confirmed', 'checked_in', 'awaiting_stay_confirmation')
        `;
        bookings = bRows.map((r) => ({
          id: r.id,
          listingId,
          status: r.status as "confirmed" | "checked_in" | "awaiting_stay_confirmation",
          from: r.check_in.slice(0, 10),
          to: r.check_out.slice(0, 10),
          isTest: r.is_test,
        }));
        const avRows = await sql<Array<{ day: string }>>`
          select day::text as day from public.availability
          where listing_id = ${listingId} and status = 'blocked'
        `;
        blockedDates = avRows.map((r) => r.day.slice(0, 10));
      } else if (sb) {
        const { data: tokData } = await sb
          .from("listing_ical_tokens")
          .select("export_token")
          .eq("listing_id", listingId)
          .maybeSingle();
        storedToken = String((tokData as { export_token?: string } | null)?.export_token ?? "");
        if (!storedToken || !safeHexEqual(storedToken, token)) {
          return json({ error: "Недійсний або відкликаний токен експорту iCal" }, 403);
        }
        const { data: lData } = await sb
          .from("listings")
          .select("title")
          .eq("id", listingId)
          .maybeSingle();
        listingTitle = String((lData as { title?: string } | null)?.title ?? listingId);
        const { data: bData } = await sb
          .from("bookings")
          .select("id, status, check_in, check_out, is_test")
          .eq("listing_id", listingId)
          .in("status", ["confirmed", "checked_in", "awaiting_stay_confirmation"]);
        bookings = ((bData as Array<Record<string, unknown>> | null) ?? [])
          .filter((r) => !r["is_test"])
          .map((r) => ({
            id: String(r["id"]),
            listingId,
            status: String(r["status"]) as "confirmed" | "checked_in" | "awaiting_stay_confirmation",
            from: String(r["check_in"]).slice(0, 10),
            to: String(r["check_out"]).slice(0, 10),
          }));
        const { data: avData } = await sb
          .from("availability")
          .select("day")
          .eq("listing_id", listingId)
          .eq("status", "blocked");
        blockedDates = ((avData as Array<{ day: string }> | null) ?? []).map((r) =>
          String(r.day).slice(0, 10),
        );
      } else {
        return json({ error: "Серверний експорт iCal потребує підключеної бази даних" }, 503);
      }

      const icsBody = buildListingIcsFeed({
        listing: { id: listingId, title: listingTitle, blockedDates },
        bookings,
      });
      return new Response(icsBody, {
        status: 200,
        headers: {
          "content-type": "text/calendar; charset=utf-8",
          "content-disposition": `inline; filename="rovvela-${listingId.replace(/[^a-zA-Z0-9_-]/g, "")}.ics"`,
          "cache-control": "no-store, max-age=0",
        },
      });
    } catch (err) {
      return json(
        { error: err instanceof Error ? err.message : "Помилка генерації iCal-експорту" },
        500,
      );
    }
  }

  // ---------- iCal Manual Import / Sync (authenticated host or admin, SSRF-protected) ----------
  if (path === "/api/ical/sync" && method === "POST") {
    const caller = await verifyBearerAuth(request);
    if (!caller) {
      return json({ error: "Потрібна авторизація для синхронізації зовнішнього календаря" }, 401);
    }
    try {
      const body = (await request.json()) as {
        listingId?: string;
        feedId?: string;
        feedUrl?: string;
        sourcePlatform?: IcalSourcePlatform;
      };
      const listingId = String(body.listingId ?? "").trim();
      const feedId = String(body.feedId ?? "").trim() || `feed-${Date.now().toString(36)}`;
      const feedUrl = String(body.feedUrl ?? "").trim();
      if (!listingId) {
        return json({ error: "Вкажіть ідентифікатор об'єкта (listingId)" }, 400);
      }
      const urlCheck = validateIcalFeedUrl(feedUrl);
      if (!urlCheck.ok || !urlCheck.normalizedUrl) {
        return json({ error: urlCheck.error ?? "Невалідний URL iCal-календаря" }, 400);
      }

      // Verify real listing ownership (via public.listings + public.profiles) & feed binding when DB is configured
      const sql = getPgAdmin();
      const sb = isSupabaseServerConfigured() ? getSupabaseAdmin() : null;
      if (!callerHasPermission(caller, "usersListings") && (sql || sb)) {
        let isOwner = false;
        if (sql) {
          const [row] = await sql<Array<{ is_owner: boolean }>>`
            select exists (
              select 1
              from public.listings l
              where l.id = ${listingId}
                and l.deleted_at is null
                and l.status <> 'deleted'
                and (
                  l.host_auth_uid = ${caller.uid}::uuid
                  or exists (
                    select 1
                    from public.profiles p
                    where p.id = l.host_id
                      and p.auth_user_id = ${caller.uid}::uuid
                      and p.status = 'active'
                  )
                )
            ) as is_owner
          `;
          isOwner = Boolean(row?.is_owner);
        } else if (sb) {
          const { data: listingRow } = await sb
            .from("listings")
            .select("host_id, host_auth_uid, deleted_at, status")
            .eq("id", listingId)
            .maybeSingle();
          const typedListing = listingRow as {
            host_id?: string | null;
            host_auth_uid?: string | null;
            deleted_at?: string | null;
            status?: string | null;
          } | null;
          if (typedListing && !typedListing.deleted_at && typedListing.status !== "deleted") {
            if (typedListing.host_auth_uid === caller.uid) {
              isOwner = true;
            } else if (typedListing.host_id) {
              const { data: profileRow } = await sb
                .from("profiles")
                .select("id")
                .eq("id", typedListing.host_id)
                .eq("auth_user_id", caller.uid)
                .eq("status", "active")
                .maybeSingle();
              isOwner = Boolean(profileRow);
            }
          }
        }
        if (!isOwner) {
          return json({ error: "Ви можете синхронізувати календарі лише власних об'єктів" }, 403);
        }
      }

      // Guard against attaching or syncing a feed that belongs to a different listing
      if (sql || sb) {
        try {
          let existingFeedListingId: string | null = null;
          if (sql) {
            const [feedRow] = await sql<Array<{ listing_id: string }>>`
              select listing_id from public.listing_ical_feeds where id = ${feedId} limit 1
            `;
            existingFeedListingId = feedRow?.listing_id ?? null;
          } else if (sb) {
            const { data: feedRow } = await sb
              .from("listing_ical_feeds")
              .select("listing_id")
              .eq("id", feedId)
              .maybeSingle();
            existingFeedListingId =
              (feedRow as { listing_id?: string | null } | null)?.listing_id ?? null;
          }
          if (existingFeedListingId && existingFeedListingId !== listingId) {
            return json(
              { error: "iCal-фід належить іншому об'єкту та не може бути прив'язаний сюди" },
              403,
            );
          }
        } catch {
          // Table may not yet be applied in preview
        }
      }

      const icsText = await fetchExternalIcsSafe(urlCheck.normalizedUrl);
      const events = parseIcsEvents(icsText);
      const platform: IcalSourcePlatform =
        body.sourcePlatform === "airbnb" || body.sourcePlatform === "booking"
          ? body.sourcePlatform
          : detectIcalSourcePlatform(urlCheck.normalizedUrl);
      const syncedAt = new Date().toISOString();
      const blocks = buildBlocksFromIcsEvents(listingId, feedId, platform, events, syncedAt);
      const rpcBlocksPayload = blocks.map((blk) => ({
        id: blk.id,
        external_uid: blk.externalUid,
        summary: blk.summary,
        start_date: blk.startDate,
        end_date: blk.endDate,
      }));

      let conflictsCount = 0;
      let conflicts: Array<{
        booking_id: string;
        start_date: string;
        end_date: string;
        source_platform: string;
      }> = [];

      // Persist updated blocks atomically via hardened Migration 0017 RPC (locks listing & logs conflicts)
      try {
        if (sql) {
          const [rpcRow] = await sql<
            Array<{
              result: {
                conflicts_count?: number;
                conflicts?: Array<{
                  booking_id: string;
                  start_date: string;
                  end_date: string;
                  source_platform: string;
                }>;
              } | null;
            }>
          >`
            select public.sync_listing_ical_feed_blocks_atomic(
              ${feedId},
              ${JSON.stringify(rpcBlocksPayload)}::jsonb
            ) as result
          `;
          conflictsCount = Number(rpcRow?.result?.conflicts_count ?? 0);
          conflicts = Array.isArray(rpcRow?.result?.conflicts) ? rpcRow.result.conflicts : [];
        } else if (sb) {
          const { data: rpcData } = await sb.rpc("sync_listing_ical_feed_blocks_atomic", {
            p_feed_id: feedId,
            p_blocks: rpcBlocksPayload,
          });
          const parsed = (rpcData ?? {}) as {
            conflicts_count?: number;
            conflicts?: Array<{
              booking_id: string;
              start_date: string;
              end_date: string;
              source_platform: string;
            }>;
          };
          conflictsCount = Number(parsed.conflicts_count ?? 0);
          conflicts = Array.isArray(parsed.conflicts) ? parsed.conflicts : [];
        }
      } catch {
        // RPC/tables may not yet be applied in preview; still return parsed blocks to client
      }

      return json({
        ok: true,
        listingId,
        feedId,
        sourcePlatform: platform,
        syncedAt,
        eventsCount: blocks.length,
        conflictsCount,
        conflicts,
        blocks,
      });
    } catch (err) {
      return json(
        {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : "Не вдалося завантажити або розпарсити зовнішній iCal-календар",
        },
        400,
      );
    }
  }

  // =========================================================================
  // Atomic Instant Booking endpoint (server + PostgreSQL row-lock protection)
  // =========================================================================
  if (path === "/api/bookings/instant" && method === "POST") {
    const caller = await verifyBearerAuth(request);
    if (!caller) {
      return json({ error: "Для бронювання увійдіть у свій акаунт." }, 401);
    }

    let body: {
      bookingId?: string;
      listingId?: string;
      from?: string;
      to?: string;
      guests?: number;
      paymentMethod?: string;
      isTest?: boolean;
    };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return json({ error: "Некоректний JSON у запиті бронювання." }, 400);
    }

    const listingId = String(body.listingId ?? "").trim();
    const from = String(body.from ?? "").trim();
    const to = String(body.to ?? "").trim();
    const guests = Number(body.guests ?? 0);
    const paymentMethod =
      body.paymentMethod === "card_to_owner" || body.paymentMethod === "other_agreed"
        ? body.paymentMethod
        : "cash";
    const isTest = Boolean(body.isTest);

    if (!listingId || !isValidISODate(from) || !isValidISODate(to)) {
      return json({ error: "Оберіть коректні дати заїзду та виїзду." }, 400);
    }
    if (to <= from) {
      return json({ error: "Дата виїзду має бути пізніше за дату заїзду." }, 400);
    }
    const todayIso = toISODate(new Date());
    if (from < todayIso) {
      return json({ error: "Дата заїзду не може бути в минулому." }, 400);
    }
    if (!Number.isInteger(guests) || guests < 1 || guests > 50) {
      return json({ error: "Вкажіть коректну кількість гостей." }, 400);
    }

    const nights = nightsBetween(from, to);
    const safeBookingId =
      typeof body.bookingId === "string" && /^[A-Za-z0-9_-]{4,40}$/.test(body.bookingId.trim())
        ? body.bookingId.trim()
        : `${isTest ? "TB" : "RV"}-${randomBytes(4).toString("hex").toUpperCase()}`;

    // 1. Atomic PostgreSQL transaction path (production with DATABASE_URL)
    const sql = getPgAdmin();
    if (sql) {
      try {
        const created = await sql.begin(async (tx) => {
          const txSql = tx as unknown as typeof sql;
          const [profile] = await txSql<
            Array<{
              id: string;
              full_name: string | null;
              status: string | null;
              role: string | null;
              is_tester: boolean | null;
            }>
          >`
            select id, full_name, status, role, is_tester
            from public.profiles
            where auth_user_id = ${caller.uid}::uuid
            limit 1
          `;
          if (!profile) {
            throw Object.assign(new Error("Профіль користувача не знайдено."), { httpStatus: 403 });
          }
          if (profile.status === "blocked") {
            throw Object.assign(new Error("Заблокований користувач не може створювати бронювання."), {
              httpStatus: 403,
            });
          }

          const [settingsRow] = await txSql<
            Array<{
              commission_pct: number | null;
              category_commissions: Record<string, number> | null;
              test_mode_enabled: boolean | null;
            }>
          >`
            select commission_pct, category_commissions, test_mode_enabled
            from public.platform_settings
            where id = 'platform'
            limit 1
          `;

          // Row-level lock FOR UPDATE serializes concurrent Instant Booking requests on the same listing
          const [listing] = await txSql<
            Array<{
              id: string;
              title: string;
              host_id: string;
              host_auth_uid: string | null;
              status: string;
              is_demo: boolean | null;
              is_test: boolean | null;
              price: number;
              currency: string | null;
              included_guests: number | null;
              extra_guest_fee: number | null;
              min_nights: number | null;
              guests: number | null;
              check_out_time: string | null;
              timezone: string | null;
              category: string | null;
              commission_override_pct: number | null;
            }>
          >`
            select id, title, host_id, host_auth_uid, status, is_demo, is_test, price, currency,
                   included_guests, extra_guest_fee, min_nights, guests, check_out_time,
                   coalesce(to_jsonb(listings)->>'timezone', 'Europe/Kyiv') as timezone,
                   category, commission_override_pct
            from public.listings
            where id = ${listingId}
              and deleted_at is null
              and status <> 'deleted'
            for update
          `;
          if (!listing) {
            throw Object.assign(new Error("Об'єкт не знайдено."), { httpStatus: 404 });
          }

          const effectiveIsTest = isTest || Boolean(listing.is_test);
          const canUseTestMode =
            (profile.role === "admin" || profile.is_tester === true) &&
            Boolean(settingsRow?.test_mode_enabled);
          if (effectiveIsTest && !canUseTestMode) {
            throw Object.assign(
              new Error(
                "Тестовий режим (TEST MODE) доступний лише адміністратору або дозволеному тестувальнику.",
              ),
              { httpStatus: 403 },
            );
          }

          if (listing.status !== "published" && !effectiveIsTest) {
            throw Object.assign(new Error("Об'єкт недоступний для бронювання."), { httpStatus: 400 });
          }
          if (listing.is_demo && !effectiveIsTest) {
            throw Object.assign(new Error("Демонстраційні оголошення недоступні для бронювання."), {
              httpStatus: 400,
            });
          }

          const [hostProfile] = await txSql<
            Array<{ id: string; commission_override_pct: number | null; new_bookings_restricted: boolean | null }>
          >`
            select id, commission_override_pct, new_bookings_restricted
            from public.profiles
            where id = ${listing.host_id}
               or (${listing.host_auth_uid}::uuid is not null and auth_user_id = ${listing.host_auth_uid}::uuid)
            limit 1
          `;
          if (hostProfile?.new_bookings_restricted && !effectiveIsTest) {
            throw Object.assign(
              new Error(
                "Прийом нових бронювань для цього власника тимчасово обмежено через прострочену комісію платформи.",
              ),
              { httpStatus: 403 },
            );
          }

          const minNights = Math.max(1, Number(listing.min_nights ?? 1));
          const maxGuests = Math.max(1, Number(listing.guests ?? 1));
          if (nights < minNights) {
            throw Object.assign(new Error(`Мінімальний термін — ${minNights} ночей.`), {
              httpStatus: 400,
            });
          }
          if (guests > maxGuests) {
            throw Object.assign(new Error("Перевищено максимальну кількість гостей."), {
              httpStatus: 400,
            });
          }

          if (!effectiveIsTest) {
            const [availConflict] = await txSql<Array<{ cnt: string }>>`
              select count(*)::text as cnt
              from public.availability
              where listing_id = ${listingId}
                and day >= ${from}::date
                and day < ${to}::date
                and status in ('blocked', 'booked')
            `;
            if (Number(availConflict?.cnt ?? 0) > 0) {
              throw Object.assign(new Error("Ці дати вже зайняті, оберіть інші дати."), {
                httpStatus: 409,
                conflict: true,
              });
            }

            // Include confirmed/active bookings AND unexpired legacy pending/awaiting_payment holds
            // Half-open [check_in, check_out): checkout day remains available for next guest
            const [bookingConflict] = await txSql<Array<{ cnt: string }>>`
              select count(*)::text as cnt
              from public.bookings
              where listing_id = ${listingId}
                and is_test = false
                and is_demo = false
                and (
                  status in ('confirmed', 'checked_in', 'awaiting_stay_confirmation')
                  or (
                    status in ('pending', 'awaiting_payment')
                    and (expires_at is null or expires_at > now())
                  )
                )
                and ${from}::date < check_out
                and ${to}::date > check_in
            `;
            if (Number(bookingConflict?.cnt ?? 0) > 0) {
              throw Object.assign(new Error("Ці дати вже зайняті, оберіть інші дати."), {
                httpStatus: 409,
                conflict: true,
              });
            }

            const [icalReg] = await txSql<Array<{ exists: boolean }>>`
              select (to_regclass('public.listing_calendar_blocks') is not null) as exists
            `;
            if (icalReg?.exists) {
              const [icalConflict] = await txSql<Array<{ cnt: string }>>`
                select count(*)::text as cnt
                from public.listing_calendar_blocks
                where listing_id = ${listingId}
                  and ${from}::date < end_date
                  and ${to}::date > start_date
              `;
              if (Number(icalConflict?.cnt ?? 0) > 0) {
                throw Object.assign(
                  new Error("Обрані дати зайняті в синхронізованому зовнішньому календарі."),
                  { httpStatus: 409, conflict: true },
                );
              }
            }
          } else {
            // Test bookings check overlap only against other test bookings and NEVER touch live availability
            const [testBookingConflict] = await txSql<Array<{ cnt: string }>>`
              select count(*)::text as cnt
              from public.bookings
              where listing_id = ${listingId}
                and is_test = true
                and status in ('pending', 'awaiting_payment', 'confirmed', 'checked_in', 'awaiting_stay_confirmation')
                and ${from}::date < check_out
                and ${to}::date > check_in
            `;
            if (Number(testBookingConflict?.cnt ?? 0) > 0) {
              throw Object.assign(new Error("Тестові дати вже зайняті іншим тестовим бронюванням."), {
                httpStatus: 409,
                conflict: true,
              });
            }
          }

          const seasonalRows = await txSql<
            Array<{ id: string; start_date: string; end_date: string; price: number; label: string | null }>
          >`
            select id, start_date::text as start_date, end_date::text as end_date, price, label
            from public.seasonal_prices
            where listing_id = ${listingId}
          `;
          const seasonal: SeasonalPrice[] = seasonalRows.map((s) => ({
            id: s.id,
            from: s.start_date,
            to: s.end_date,
            price: Number(s.price),
            label: s.label ?? "",
          }));

          const baseCommissionPct = Number(settingsRow?.commission_pct ?? DEFAULT_COMMISSION_PCT);
          const effectivePct = resolveEffectiveCommissionPct(
            {
              commissionPct: baseCommissionPct,
              ...(settingsRow?.category_commissions
                ? {
                    categoryCommissions: settingsRow.category_commissions as Partial<
                      Record<Listing["category"], number>
                    >,
                  }
                : {}),
            },
            {
              category: (listing.category ?? "house") as Listing["category"],
              commissionOverridePct: listing.commission_override_pct,
            },
            { commissionOverridePct: hostProfile?.commission_override_pct ?? null },
          );
          const priced = calcPrice(
            {
              price: Number(listing.price ?? 0),
              seasonal,
              includedGuests: Number(listing.included_guests ?? 2),
              extraGuestFee: Number(listing.extra_guest_fee ?? 0),
            },
            from,
            to,
            guests,
            effectivePct,
            0,
          );

          const checkOutTime = normalizeCheckOutTime(listing.check_out_time);
          const timezone = normalizeTimezone(listing.timezone);
          const checkoutAt = computeCheckoutTimestampIso(to, checkOutTime, timezone);
          const currency: Currency =
            listing.currency === "EUR" || listing.currency === "USD" ? listing.currency : "UAH";
          const createdAtIso = new Date().toISOString();

          const lifecycleJson = JSON.stringify([
            {
              id: `ev_${randomBytes(6).toString("hex")}`,
              type: "booking_auto_confirmed",
              actorRole: "traveler",
              actorId: profile.id,
              actorName: profile.full_name ?? "Гість",
              note: `Миттєве бронювання підтверджено автоматично (${from} — ${to}, виїзд до ${checkOutTime})`,
              at: createdAtIso,
            },
          ]);

          await txSql`select set_config('request.jwt.claim.role', 'service_role', true)`;
          await txSql`
            insert into public.bookings (
              id, listing_id, traveler_id, traveler_auth_uid, host_id, host_auth_uid,
              check_in, check_out, guests, nights, total_amount, commission_amount, commission_pct,
              provider_fee_pct, provider_fee, net_platform_revenue, currency, status,
              payment_status, payment_method, host_payment_status, host_stay_confirmation,
              traveler_stay_confirmation, is_demo, is_test, lifecycle_events
            ) values (
              ${safeBookingId}, ${listingId}, ${profile.id}, ${caller.uid}::uuid,
              ${listing.host_id}, ${listing.host_auth_uid}::uuid,
              ${from}::date, ${to}::date, ${guests}, ${priced.nights}, ${priced.total},
              ${priced.commission}, ${priced.commissionPct}, 0, 0, ${priced.commission},
              ${currency}, 'confirmed', 'unpaid', ${paymentMethod}, 'awaiting_onsite',
              'pending', 'pending', false, ${effectiveIsTest}, ${lifecycleJson}::jsonb
            )
          `;

          // Persist checkout timing columns when Migration 0019 is applied (graceful if not yet migrated)
          const [hasCheckoutCol] = await txSql<Array<{ exists: boolean }>>`
            select exists(
              select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'bookings' and column_name = 'checkout_at'
            ) as exists
          `;
          if (hasCheckoutCol?.exists) {
            await txSql`
              update public.bookings
              set check_out_time = ${checkOutTime},
                  timezone = ${timezone},
                  checkout_at = ${checkoutAt}::timestamptz
              where id = ${safeBookingId}
            `;
          }

          if (!effectiveIsTest) {
            for (let i = 0; i < nights; i += 1) {
              const dayIso = addDays(from, i);
              const lockedRows = await txSql<Array<{ day: string }>>`
                insert into public.availability (listing_id, day, status, booking_id, host_auth_uid, reason)
                values (${listingId}, ${dayIso}::date, 'booked', ${safeBookingId}, ${listing.host_auth_uid}::uuid, '')
                on conflict (listing_id, day) do update
                  set status = 'booked', booking_id = excluded.booking_id, reason = ''
                where public.availability.status = 'available'
                returning day::text as day
              `;
              if (lockedRows.length === 0) {
                throw Object.assign(new Error("Ці дати вже зайняті, оберіть інші дати."), {
                  httpStatus: 409,
                  conflict: true,
                });
              }
            }
          }

          // Instant notifications for BOTH traveler and owner (deduplicated; zero commission info to traveler)
          await txSql`
            insert into public.notifications (
              id, user_id, user_auth_uid, role, event, title, body,
              channel, email_status, is_read, link, booking_id, dedupe_key, is_test
            ) values (
              ${`ntf_ib_tr_${safeBookingId}`}, ${profile.id}, ${caller.uid}::uuid, 'traveler',
              'booking_confirmed',
              ${`Бронювання ${safeBookingId} підтверджено`},
              ${`Ваше бронювання «${listing.title}» (${from} — ${to}, гостей: ${guests}) автоматично підтверджено. Оплата проживання — власнику на місці.`},
              'in_app', 'not_applicable', false,
              ${`/account/bookings?booking=${safeBookingId}`},
              ${safeBookingId}, ${`booking_created:traveler:${safeBookingId}`}, ${effectiveIsTest}
            ) on conflict do nothing
          `;
          await txSql`
            insert into public.notifications (
              id, user_id, user_auth_uid, role, event, title, body,
              channel, email_status, is_read, link, booking_id, dedupe_key, is_test
            ) values (
              ${`ntf_ib_ho_${safeBookingId}`}, ${listing.host_id}, ${listing.host_auth_uid}::uuid, 'host',
              'booking_confirmed',
              ${`Нове підтверджене бронювання ${safeBookingId}`},
              ${`Нове миттєве бронювання об'єкта «${listing.title}» (${from} — ${to}, гостей: ${guests}). Дати автоматично закрито в календарі.`},
              'in_app', 'not_applicable', false,
              ${`/host/bookings?booking=${safeBookingId}`},
              ${safeBookingId}, ${`booking_created:host:${safeBookingId}`}, ${effectiveIsTest}
            ) on conflict do nothing
          `;

          return {
            id: safeBookingId,
            listingId,
            from,
            to,
            guests,
            nights: priced.nights,
            total: priced.total,
            commission: priced.commission,
            commissionPct: priced.commissionPct,
            currency,
            status: "confirmed" as const,
            checkOutTime,
            timezone,
            checkoutAt,
            isTest: effectiveIsTest,
          };
        });

        return json({ ok: true, mode: "postgres_atomic", booking: created }, 201);
      } catch (err) {
        const typed = err as { httpStatus?: number; conflict?: boolean; code?: string; message?: string };
        const msg = typed?.message || "Не вдалося виконати миттєве бронювання.";
        const isConflict =
          typed?.conflict ||
          typed?.httpStatus === 409 ||
          typed?.code === "23P01" ||
          typed?.code === "23505" ||
          /зайняті|заброньовано|overlap|conflict/i.test(msg);
        if (isConflict) {
          return json(
            { ok: false, conflict: true, error: "Ці дати вже зайняті, оберіть інші дати." },
            409,
          );
        }
        return json({ ok: false, error: msg }, typed?.httpStatus ?? 500);
      }
    }

    // 2. Atomic in-memory path for integration/race-condition tests (synchronous critical section)
    const memListing = instantBookingMemory.listings.get(listingId);
    if (memListing) {
      if (isTest && !(caller.isAdmin || caller.isTester)) {
        return json(
          {
            ok: false,
            error:
              "Тестовий режим (TEST MODE) доступний лише адміністратору або дозволеному тестувальнику.",
          },
          403,
        );
      }
      if (memListing.isDemo && !isTest) {
        return json({ ok: false, error: "Демонстраційні оголошення недоступні для бронювання." }, 400);
      }
      if (memListing.hostRestricted && !isTest) {
        return json(
          {
            ok: false,
            error:
              "Прийом нових бронювань для цього власника тимчасово обмежено через прострочену комісію платформи.",
          },
          403,
        );
      }
      const minNights = Math.max(1, memListing.minNights ?? 1);
      const maxGuests = Math.max(1, memListing.maxGuests ?? 10);
      if (nights < minNights) {
        return json({ ok: false, error: `Мінімальний термін — ${minNights} ночей.` }, 400);
      }
      if (guests > maxGuests) {
        return json({ ok: false, error: "Перевищено максимальну кількість гостей." }, 400);
      }

      const nowMs = Date.now();
      const nightKeys: string[] = [];
      const blockedSet = new Set(memListing.blockedDates ?? []);
      for (let i = 0; i < nights; i += 1) {
        const d = addDays(from, i);
        if (!isTest && blockedSet.has(d)) {
          return json(
            { ok: false, conflict: true, error: "Частина цих дат закрита власником." },
            409,
          );
        }
        const key = `${listingId}:${d}`;
        if (!isTest && instantBookingMemory.lockedNights.has(key)) {
          return json(
            { ok: false, conflict: true, error: "Ці дати вже зайняті, оберіть інші дати." },
            409,
          );
        }
        nightKeys.push(key);
      }

      // Check overlapping active bookings (including unexpired legacy pending/awaiting_payment)
      // Half-open [from, to) — checkout date remains bookable; cancelled/rejected/no_show/completed never block
      for (const existing of instantBookingMemory.bookings.values()) {
        if (existing.listingId !== listingId) continue;
        if (Boolean(existing.isTest) !== isTest) continue;
        if (!isMemoryBookingBlocking(existing, nowMs)) continue;
        if (from < existing.to && to > existing.from) {
          return json(
            { ok: false, conflict: true, error: "Ці дати вже зайняті, оберіть інші дати." },
            409,
          );
        }
      }

      if (!isTest && memListing.icalBlocks?.length) {
        const icalHit = memListing.icalBlocks.some(
          (blk) => from < blk.endDate && to > blk.startDate,
        );
        if (icalHit) {
          return json(
            {
              ok: false,
              conflict: true,
              error: "Обрані дати зайняті в синхронізованому зовнішньому календарі.",
            },
            409,
          );
        }
      }

      // Atomically claim all nights in one synchronous step (prevents concurrent race double-bookings)
      if (!isTest) {
        for (const k of nightKeys) {
          instantBookingMemory.lockedNights.add(k);
        }
      }

      const checkOutTime = normalizeCheckOutTime(memListing.checkOutTime);
      const timezone = normalizeTimezone(memListing.timezone);
      const checkoutAt = computeCheckoutTimestampIso(to, checkOutTime, timezone);
      const commissionPct = memListing.commissionPct ?? DEFAULT_COMMISSION_PCT;
      const priced = calcPrice(
        {
          price: memListing.price,
          seasonal: [],
          includedGuests: memListing.includedGuests ?? 2,
          extraGuestFee: memListing.extraGuestFee ?? 0,
        },
        from,
        to,
        guests,
        commissionPct,
        0,
      );
      const currency: Currency = memListing.currency ?? "UAH";
      const createdAt = new Date().toISOString();

      const record: InstantBookingMemoryRecord = {
        id: safeBookingId,
        listingId,
        travelerId: caller.uid,
        travelerUid: caller.uid,
        hostId: memListing.hostId,
        hostUid: memListing.hostUid ?? memListing.hostId,
        from,
        to,
        checkOutTime,
        timezone,
        checkoutAt,
        guests,
        nights: priced.nights,
        total: priced.total,
        commission: priced.commission,
        commissionPct: priced.commissionPct,
        currency,
        status: "confirmed",
        hostStayConfirmation: "pending",
        hostPaymentStatus: "awaiting_onsite",
        createdAt,
        ...(isTest ? { isTest: true } : {}),
      };
      instantBookingMemory.bookings.set(record.id, record);

      pushMemoryNotificationOnce({
        role: "traveler",
        userId: caller.uid,
        event: "booking_confirmed",
        title: `Бронювання ${record.id} підтверджено`,
        body: `Ваше бронювання «${memListing.title}» (${from} — ${to}, гостей: ${guests}) автоматично підтверджено. Оплата проживання — власнику на місці.`,
        bookingId: record.id,
        dedupeKey: `booking_created:traveler:${record.id}`,
        createdAt,
      });
      pushMemoryNotificationOnce({
        role: "host",
        userId: memListing.hostId,
        event: "booking_confirmed",
        title: `Нове підтверджене бронювання ${record.id}`,
        body: `Нове миттєве бронювання об'єкта «${memListing.title}» (${from} — ${to}, гостей: ${guests}). Дати автоматично закрито в календарі.`,
        bookingId: record.id,
        dedupeKey: `booking_created:host:${record.id}`,
        createdAt,
      });

      return json({ ok: true, mode: "memory_atomic", booking: record }, 201);
    }

    return json(
      {
        ok: false,
        fallbackAllowed: true,
        error: "Серверне підключення до БД не налаштоване; використовується Supabase RPC.",
      },
      503,
    );
  }

  // Supports both GET (Vercel Cron with Authorization: Bearer $CRON_SECRET) and POST (manual admin / webhook)
  if (path === "/api/automation/run" && (method === "GET" || method === "POST")) {
    const authHeader = request.headers.get("authorization") ?? "";
    const cronHeader = request.headers.get("x-cron-secret")?.trim() ?? "";
    const cronSecret = process.env["CRON_SECRET"]?.trim();
    let authorizedByCron = false;
    const providedCron =
      cronHeader ||
      (authHeader.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : "");
    if (cronSecret && providedCron) {
      const a = Buffer.from(providedCron, "utf8");
      const b = Buffer.from(cronSecret, "utf8");
      if (a.length === b.length && timingSafeEqual(a, b)) {
        authorizedByCron = true;
      }
    }

    if (!authorizedByCron) {
      const caller = await verifyBearerAuth(request);
      if (!caller) {
        return json(
          { error: "Потрібна авторизація адміністратора або CRON_SECRET" },
          401,
          { "cache-control": "no-store" },
        );
      }
      if (!caller.isAdmin || !caller.emailVerified) {
        return json(
          { error: "Запуск автоматичної перевірки дозволено лише підтвердженому адміністратору" },
          403,
          { "cache-control": "no-store" },
        );
      }
      if (!callerHasPermission(caller, "commissionsFinance")) {
        return json(
          {
            error:
              "Недостатньо прав: потрібен доступ до «Комісії та фінансові налаштування»",
          },
          403,
          { "cache-control": "no-store" },
        );
      }
    }

    let referenceDate: string | null = null;
    let referenceNow: string | null = null;
    const queryRefDate = url.searchParams.get("referenceDate")?.trim() ?? "";
    if (queryRefDate) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(queryRefDate)) {
        return json({ error: "Некоректний формат referenceDate (очікується YYYY-MM-DD)." }, 400);
      }
      referenceDate = queryRefDate;
    }
    const queryRefNow = url.searchParams.get("referenceNow")?.trim() ?? "";
    if (queryRefNow) {
      if (!Number.isFinite(Date.parse(queryRefNow))) {
        return json({ error: "Некоректний формат referenceNow (очікується ISO-8601)." }, 400);
      }
      referenceNow = new Date(Date.parse(queryRefNow)).toISOString();
    }

    if (method === "POST") {
      try {
        const text = await request.text();
        if (text.trim()) {
          const parsed = JSON.parse(text) as { referenceDate?: string; referenceNow?: string };
          if (parsed.referenceDate !== undefined) {
            if (typeof parsed.referenceDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(parsed.referenceDate)) {
              return json({ error: "Некоректний формат referenceDate (очікується YYYY-MM-DD)." }, 400);
            }
            referenceDate = parsed.referenceDate;
          }
          if (parsed.referenceNow !== undefined) {
            if (typeof parsed.referenceNow !== "string" || !Number.isFinite(Date.parse(parsed.referenceNow))) {
              return json({ error: "Некоректний формат referenceNow (очікується ISO-8601)." }, 400);
            }
            referenceNow = new Date(Date.parse(parsed.referenceNow)).toISOString();
          }
        }
      } catch {
        return json({ error: "Некоректний JSON у тілі запиту" }, 400);
      }
    }

    const nowDate = new Date();
    const startedAtIso = nowDate.toISOString();
    const todayKyiv = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Kyiv",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(nowDate);
    const isTestTimeTravelAllowed =
      (process.env["NODE_ENV"] === "test" || Boolean(process.env["VITEST"])) &&
      process.env["FORCE_PROD_AUTOMATION_TIME_GUARD"] !== "1";

    // Anti-future-time spoofing: NEVER allow future timestamps in production runtime
    if (!isTestTimeTravelAllowed) {
      if (referenceNow && Date.parse(referenceNow) > nowDate.getTime() + 60_000) {
        return json(
          { error: "Заборонено передавати майбутній час (referenceNow) для запуску автоматизації." },
          400,
          { "cache-control": "no-store" },
        );
      }
      if (referenceDate && referenceDate > todayKyiv) {
        return json(
          { error: "Заборонено передавати майбутню дату (referenceDate) для запуску автоматизації." },
          400,
          { "cache-control": "no-store" },
        );
      }
    }

    // Parallel invocation guard (prevents concurrent Cron runs from racing inside one Node instance;
    // PostgreSQL side additionally uses pg_try_advisory_xact_lock)
    if (automationRunInFlight) {
      return json(
        {
          ok: true,
          skippedConcurrent: true,
          message: "Автоматична перевірка вже виконується в паралельному запиті.",
        },
        200,
        { "cache-control": "no-store" },
      );
    }

    const effectiveNowIso =
      referenceNow ?? (referenceDate ? `${referenceDate}T23:59:59.999Z` : startedAtIso);

    const runServerCommissionDelinquencyEscalation = async (
      refDayIso: string,
    ): Promise<{ overdueWarnings: number; hostsRestored: number }> => {
      const sb = getSupabaseAdmin();
      if (!sb) return { overdueWarnings: 0, hostsRestored: 0 };
      const refDay = refDayIso.slice(0, 10);
      let overdueWarnings = 0;
      let hostsRestored = 0;

      try {
        const { data: settingsRow } = await sb
          .from("site_settings")
          .select("overdue_restriction_days")
          .eq("id", 1)
          .maybeSingle();
        const restrictDays = Math.max(
          1,
          Math.round(Number(settingsRow?.overdue_restriction_days ?? 14) || 14),
        );
        const stage2Day = restrictDays >= 4 ? Math.max(2, Math.floor(restrictDays / 2)) : null;
        const candidateFinal = restrictDays >= 2 ? restrictDays - 1 : null;
        const stage3Day =
          candidateFinal !== null &&
          candidateFinal > 1 &&
          (stage2Day === null || candidateFinal > stage2Day)
            ? candidateFinal
            : null;

        const { data: entriesRows } = await sb
          .from("commission_entries")
          .select(
            "id, booking_id, host_id, host_auth_uid, commission_amount, paid_amount, currency, status, due_at, is_test",
          )
          .eq("is_test", false)
          .not("status", "in", "(paid,waived,cancelled)");

        const openEntries = (entriesRows ?? []) as Array<{
          id: string;
          booking_id: string;
          host_id: string;
          host_auth_uid: string | null;
          commission_amount: number;
          paid_amount: number;
          currency: string;
          status: string;
          due_at: string;
          is_test: boolean;
        }>;

        const hostsWithOverdue = new Set<string>();
        const overdueCandidates: Array<{
          entry: (typeof openEntries)[number];
          remaining: number;
          daysOverdue: number;
          dueDay: string;
          restrictionDate: string;
        }> = [];

        for (const entry of openEntries) {
          const remaining = Math.max(
            0,
            Number(entry.commission_amount ?? 0) - Number(entry.paid_amount ?? 0),
          );
          if (remaining <= 0) continue;
          const dueDay = String(entry.due_at ?? "").slice(0, 10);
          if (!dueDay) continue;
          if (entry.status === "overdue" || dueDay < refDay) {
            hostsWithOverdue.add(entry.host_id);
            if (entry.host_auth_uid) hostsWithOverdue.add(entry.host_auth_uid);
          }
          if (dueDay < refDay) {
            const diffDays = Math.max(
              1,
              Math.floor(
                (Date.parse(`${refDay}T00:00:00.000Z`) - Date.parse(`${dueDay}T00:00:00.000Z`)) /
                  86_400_000,
              ),
            );
            overdueCandidates.push({
              entry,
              remaining,
              daysOverdue: diffDays,
              dueDay,
              restrictionDate: addDays(dueDay, restrictDays),
            });
          }
        }

        const dedupeKeysToCheck: string[] = [];
        for (const c of overdueCandidates) {
          dedupeKeysToCheck.push(
            `commission_overdue_warning:host:${c.entry.booking_id}`,
            `commission_overdue_final_warning:host:${c.entry.booking_id}`,
          );
        }

        const existingKeys = new Set<string>();
        if (dedupeKeysToCheck.length > 0) {
          const { data: existingNotifs } = await sb
            .from("notifications")
            .select("dedupe_key")
            .in("dedupe_key", dedupeKeysToCheck);
          for (const row of existingNotifs ?? []) {
            if (row?.dedupe_key) existingKeys.add(String(row.dedupe_key));
          }
        }

        const nowIso = new Date().toISOString();
        for (const c of overdueCandidates) {
          const { entry, remaining, daysOverdue, restrictionDate } = c;
          const daysLeft = Math.max(0, restrictDays - daysOverdue);

          if (stage2Day !== null && daysOverdue >= stage2Day && daysOverdue < restrictDays) {
            const key = `commission_overdue_warning:host:${entry.booking_id}`;
            if (!existingKeys.has(key)) {
              const { error: insErr } = await sb.from("notifications").insert({
                id: `ntf_ovw_${entry.booking_id}`,
                user_id: entry.host_id,
                user_auth_uid: entry.host_auth_uid,
                role: "host",
                event: "commission_overdue_warning",
                title: `Повторне попередження про заборгованість (${entry.booking_id})`,
                body: `Заборгованість по комісії ${remaining} ${entry.currency} прострочена вже ${daysOverdue} дн. До автоматичного обмеження нових бронювань залишилось ${daysLeft} дн. (до ${restrictionDate}).`,
                channel: "in_app",
                email_status: "not_applicable",
                is_read: false,
                link: `/host/commissions?booking=${encodeURIComponent(entry.booking_id)}`,
                booking_id: entry.booking_id,
                dedupe_key: key,
                is_test: false,
                created_at: nowIso,
              });
              if (!insErr) {
                overdueWarnings += 1;
                existingKeys.add(key);
                await sb.from("audit_logs").insert({
                  id: `au_ovw_${Date.now().toString(36)}_${randomBytes(3).toString("hex")}`,
                  actor: "Автоматизація ROVVELA",
                  action: "Надіслано повторне попередження щодо заборгованості (етап 2)",
                  target: `${entry.host_id} · ${entry.booking_id} (${remaining} ${entry.currency}, до обмеження ${daysLeft} дн.)`,
                  result: "success",
                  created_at: nowIso,
                });
              }
            }
          }

          if (stage3Day !== null && daysOverdue >= stage3Day && daysOverdue < restrictDays) {
            const key = `commission_overdue_final_warning:host:${entry.booking_id}`;
            if (!existingKeys.has(key)) {
              const { error: insErr } = await sb.from("notifications").insert({
                id: `ntf_ovf_${entry.booking_id}`,
                user_id: entry.host_id,
                user_auth_uid: entry.host_auth_uid,
                role: "host",
                event: "commission_overdue_final_warning",
                title: `Останнє попередження перед обмеженням акаунта (${entry.booking_id})`,
                body: `Залишився 1 день до автоматичного обмеження нових бронювань (${restrictionDate}). Погасіть заборгованість ${remaining} ${entry.currency} за бронювання ${entry.booking_id}.`,
                channel: "in_app",
                email_status: "not_applicable",
                is_read: false,
                link: `/host/commissions?booking=${encodeURIComponent(entry.booking_id)}`,
                booking_id: entry.booking_id,
                dedupe_key: key,
                is_test: false,
                created_at: nowIso,
              });
              if (!insErr) {
                overdueWarnings += 1;
                existingKeys.add(key);
                await sb.from("audit_logs").insert({
                  id: `au_ovf_${Date.now().toString(36)}_${randomBytes(3).toString("hex")}`,
                  actor: "Автоматизація ROVVELA",
                  action: "Надіслано фінальне попередження перед обмеженням акаунта (етап 3)",
                  target: `${entry.host_id} · ${entry.booking_id} (${remaining} ${entry.currency}, обмеження ${restrictionDate})`,
                  result: "success",
                  created_at: nowIso,
                });
              }
            }
          }
        }

        // Automatically lift commission-related restrictions once all overdue debt is cleared
        const { data: restrictedProfiles } = await sb
          .from("profiles")
          .select("id, auth_user_id, full_name, new_bookings_restricted, restriction_reason")
          .eq("new_bookings_restricted", true);

        for (const prof of restrictedProfiles ?? []) {
          const reason = String(prof.restriction_reason ?? "").trim();
          const isCommissionRestriction =
            !reason || /коміс|заборгован|простроч|commission|overdue/i.test(reason);
          if (!isCommissionRestriction) continue;
          const stillOverdue =
            hostsWithOverdue.has(String(prof.id)) ||
            (Boolean(prof.auth_user_id) && hostsWithOverdue.has(String(prof.auth_user_id)));
          if (stillOverdue) continue;

          const { error: updErr } = await sb
            .from("profiles")
            .update({
              new_bookings_restricted: false,
              restriction_reason: null,
              restricted_at: null,
            })
            .eq("id", prof.id)
            .eq("new_bookings_restricted", true);
          if (!updErr) {
            hostsRestored += 1;
            const restoreKey = `host_bookings_restored:host:${prof.id}:${refDay}`;
            await sb.from("notifications").insert({
              id: `ntf_rst_${String(prof.id).slice(0, 12)}_${refDay.replace(/-/g, "")}`,
              user_id: prof.id,
              user_auth_uid: prof.auth_user_id ?? null,
              role: "host",
              event: "host_bookings_restored",
              title: "Прийом нових бронювань автоматично відновлено",
              body: "Прострочену заборгованість по комісії ROVVELA погашено — обмеження на прийом нових бронювань знято автоматично.",
              channel: "in_app",
              email_status: "not_applicable",
              is_read: false,
              link: "/host/commissions",
              dedupe_key: restoreKey,
              is_test: false,
              created_at: nowIso,
            });
            await sb.from("audit_logs").insert({
              id: `au_rst_${Date.now().toString(36)}_${randomBytes(3).toString("hex")}`,
              actor: "Автоматизація ROVVELA",
              action: "Автоматично знято обмеження нових бронювань (заборгованість погашено)",
              target: String(prof.full_name || prof.id),
              result: "success",
              created_at: nowIso,
            });
          }
        }
      } catch {
        // Non-fatal: never break main automation RPC response
      }

      return { overdueWarnings, hostsRestored };
    };

    automationRunInFlight = true;
    try {
      if (isSupabaseServerConfigured()) {
        const sb = getSupabaseAdmin();
        if (sb) {
          const { data, error } = await sb.rpc("run_stay_and_commission_automation", {
            p_reference_date: referenceDate,
            p_reference_now: referenceNow,
          });
          if (error) return json({ error: error.message }, 500, { "cache-control": "no-store" });
          const delinquency = await runServerCommissionDelinquencyEscalation(
            referenceDate ?? todayKyiv,
          );
          const [pushDispatch, icalSync] = await Promise.all([
            dispatchPendingAutomationPushNotifications(startedAtIso),
            runScheduledIcalFeedsSync(),
          ]);
          const mergedResult =
            data && typeof data === "object"
              ? { ...(data as Record<string, unknown>), ...delinquency }
              : delinquency;
          return json(
            { ok: true, mode: "supabase_rpc", result: mergedResult, pushDispatch, icalSync },
            200,
            { "cache-control": "no-store" },
          );
        }
      }
      const sql = getPgAdmin();
      if (sql) {
        const rows = await sql.begin(async (tx) => {
          const txSql = tx as unknown as typeof sql;
          await txSql`select set_config('request.jwt.claim.role', 'service_role', true)`;
          return txSql<Array<{ result: Record<string, unknown> }>>`
            select public.run_stay_and_commission_automation(${referenceDate}::date, ${referenceNow}::timestamptz) as result
          `;
        });
        const row = rows[0];
        const delinquency = await runServerCommissionDelinquencyEscalation(
          referenceDate ?? todayKyiv,
        );
        const [pushDispatch, icalSync] = await Promise.all([
          dispatchPendingAutomationPushNotifications(startedAtIso),
          runScheduledIcalFeedsSync(),
        ]);
        return json(
          {
            ok: true,
            mode: "postgres_rpc",
            result: { ...(row?.result ?? {}), ...delinquency },
            pushDispatch,
            icalSync,
          },
          200,
          { "cache-control": "no-store" },
        );
      }

      if (instantBookingMemory.bookings.size > 0) {
        const result = runMemoryAutomationCycle(effectiveNowIso);
        return json(
          { ok: true, mode: "memory_cron", result },
          200,
          { "cache-control": "no-store" },
        );
      }

      return json(
        {
          ok: true,
          mode: "local_only",
          note: "Серверні змінні SUPABASE_SERVICE_ROLE_KEY / DATABASE_URL не налаштовані; використовується локальна перевірка у браузері адміністратора.",
        },
        200,
        { "cache-control": "no-store" },
      );
    } catch (err) {
      return json(
        { error: err instanceof Error ? err.message : "Помилка запуску автоматичної перевірки" },
        500,
        { "cache-control": "no-store" },
      );
    } finally {
      automationRunInFlight = false;
    }
  }

  return json({ error: `Маршрут ${path} не знайдено` }, 404);
}
