import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { computeBookingStage } from "@/cabinets/shared/BookingDetailView";
import { setLocale } from "@/lib/i18n";
import { bookingIssue } from "@/modules/shared/booking-rules";
import { addDays, toISODate } from "@/modules/shared/format";
import {
  acceptHostLegalAgreement,
  cancelBookingWithPolicyRefund,
  confirmOwnerStayOutcome,
  createBooking,
  getCurrentHostAgreementVersion,
  getState,
  resetDemo,
  runStayAndCommissionAutomation,
  setAuthSessionForTests,
  setBookingStatus,
  setCatalogSyncForTests,
  setRole,
  setState,
  submitStayConfirmation,
  updateHostPaymentStatus,
  updateListingCommissionOverride,
} from "@/modules/shared/store";
import { routeTree } from "@/routeTree.gen";
import { handleCommercialApi, resetCommercialApiMemoryForTests } from "@/server/commercial-api";
import { setAuthVerifierForTests } from "@/server/supabase-auth-verify";
import { sanitizeRelativePushUrl, validatePushEndpoint } from "@/server/web-push";

function seedParticipantsAndListing() {
  const hostId = "host-lifecycle-1";
  const travelerId = "traveler-lifecycle-1";
  const adminId = "admin-lifecycle-1";
  const listingId = "listing-lifecycle-1";
  const hostAgreementVersion = getCurrentHostAgreementVersion(getState());

  setState((s) => ({
    ...s,
    users: [
      ...s.users.filter((u) => ![hostId, travelerId, adminId].includes(u.id)),
      {
        id: hostId,
        uid: "uid-host-lifecycle-1",
        name: "Олег Власник",
        email: "host.lifecycle@rovvela.test",
        phone: "+380671112233",
        role: "host",
        canHost: true,
        status: "active",
        city: "Славське",
        joinedAt: "2026-01-10",
        lastActive: new Date().toISOString(),
        about: "Власник шале",
        legalAcceptedVersion: "3.0",
        legalAcceptedAt: new Date().toISOString(),
        hostAgreementVersion,
        hostAgreementAcceptedAt: new Date().toISOString(),
        activity: [],
      },
      {
        id: travelerId,
        uid: "uid-traveler-lifecycle-1",
        name: "Марія Гостя",
        email: "guest.lifecycle@rovvela.test",
        phone: "+380931112233",
        role: "traveler",
        canHost: false,
        status: "active",
        city: "Київ",
        joinedAt: "2026-01-10",
        lastActive: new Date().toISOString(),
        about: "Мандрівниця",
        legalAcceptedVersion: "3.0",
        legalAcceptedAt: new Date().toISOString(),
        activity: [],
      },
      {
        id: adminId,
        uid: "uid-admin-lifecycle-1",
        name: "Адміністратор ROVVELA",
        email: "klapchyk@gmail.com",
        phone: "+380501112233",
        role: "admin",
        canHost: true,
        status: "active",
        city: "Київ",
        joinedAt: "2026-01-01",
        lastActive: new Date().toISOString(),
        about: "Адміністратор",
        legalAcceptedVersion: "3.0",
        legalAcceptedAt: new Date().toISOString(),
        hostAgreementVersion,
        hostAgreementAcceptedAt: new Date().toISOString(),
        activity: [],
      },
    ],
    listings: [
      ...s.listings.filter((l) => l.id !== listingId),
      {
        id: listingId,
        hostId,
        hostUid: "uid-host-lifecycle-1",
        category: "cottage",
        title: "Шале Смерека з краєвидом",
        description: "Затишне дерев'яне шале в горах для спокійного відпочинку.",
        guests: 4,
        sleeps: 4,
        bedrooms: 2,
        beds: 2,
        bathrooms: 1,
        features: ["Тераса", "Камін"],
        country: "Україна",
        region: "lviv",
        city: "Славське",
        address: "вул. Гірська, 7",
        lat: 48.847,
        lng: 23.448,
        photos: ["https://storage.example.com/chalet-1.jpg"],
        amenities: ["wifi", "parking", "kitchen"],
        price: 2500,
        currency: "UAH",
        includedGuests: 2,
        extraGuestFee: 250,
        minNights: 1,
        deposit: 0,
        cancellation: "moderate",
        checkIn: "14:00",
        checkOut: "12:00",
        acceptedPaymentMethods: ["cash", "card_to_owner"],
        paymentInstructions: "Оплата безпосередньо власнику під час заселення.",
        pausedBy: "",
        moderationNote: "",
        rating: 4.9,
        reviewsCount: 4,
        views: 12,
        status: "published",
        blockedDates: [],
        seasonal: [],
        history: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
    bookings: [],
    commissionEntries: [],
    commissionPayments: [],
    notifications: [],
    audit: [],
    role: "traveler",
    currentUserId: travelerId,
  }));

  return { hostId, travelerId, adminId, listingId };
}

function actAs(role: "traveler" | "host" | "admin", userId: string) {
  const user = getState().users.find((u) => u.id === userId);
  setRole(role);
  setState((s) => ({ ...s, role, currentUserId: userId }));
  setAuthSessionForTests({
    authReady: true,
    uid: user?.uid ?? userId,
    email: user?.email ?? `${role}@rovvela.test`,
    emailVerified: true,
    displayName: user?.name ?? role,
    photoURL: null,
    isAdmin: role === "admin",
    accountRole: role,
    canHost: role === "host" || role === "admin",
    isTester: role === "admin",
    passwordRecovery: false,
    dbSeeded: true,
    syncing: false,
  });
  if (role === "host" || role === "admin") {
    acceptHostLegalAgreement(getCurrentHostAgreementVersion(getState()));
  }
}

async function renderAtPath(initialUrl: string, onReady?: () => void) {
  if (onReady) onReady();
  const history = createMemoryHistory({ initialEntries: [initialUrl] });
  const router = createRouter({
    routeTree,
    history,
    trailingSlash: "never",
    context: { queryClient: new QueryClient() },
  });
  await router.load();
  const utils = render(<RouterProvider router={router} />);
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
    if (onReady) onReady();
  });
  return { router, ...utils };
}

describe("ROVVELA Simplified 5-Stage Booking, Post-Checkout Owner Confirmation, Commission & Push Lifecycle", () => {
  beforeEach(async () => {
    resetDemo();
    setLocale("uk");
    setCatalogSyncForTests({ status: "ready", refreshing: false });
    await resetCommercialApiMemoryForTests();
    setAuthVerifierForTests(async (token) => {
      if (token === "user-token") {
        return {
          uid: "uid-host-lifecycle-1",
          email: "host.lifecycle@rovvela.test",
          emailVerified: true,
          isAdmin: false,
        };
      }
      return null;
    });
  });

  afterEach(() => {
    cleanup();
    setLocale("uk");
    setAuthVerifierForTests(null);
  });

  it("enforces simplified 5-stage lifecycle: pending -> confirmed -> stay period -> awaiting owner -> completed with single UAH commission and strict future-stay block", () => {
    const { hostId, travelerId, adminId, listingId } = seedParticipantsAndListing();

    // Listing-specific commission override (12%) verifies hierarchy (listing > host > category > global)
    actAs("admin", adminId);
    updateListingCommissionOverride(listingId, 12, "Тестова ставка об'єкта");

    const from = addDays(toISODate(new Date()), 5);
    const to = addDays(from, 3); // 3 nights * 2500 = 7500 UAH, 12% = 900 UAH

    // Stage 1: Guest creates pending booking request
    actAs("traveler", travelerId);
    const bookingId = createBooking(listingId, from, to, 2, { initialStatus: "pending" });
    let booking = getState().bookings.find((b) => b.id === bookingId)!;
    expect(booking.status).toBe("pending");
    expect(computeBookingStage(booking, addDays(from, -2)).stageIndex).toBe(1);
    expect(booking.commissionPct).toBe(12);
    expect(booking.commission).toBe(900);
    expect(getState().commissionEntries).toHaveLength(0);

    // Both guest and host receive deep-linked notifications
    const initNotifs = getState().notifications.filter((n) => n.bookingId === bookingId);
    expect(
      initNotifs.some((n) => n.role === "host" && n.link === `/host/bookings?booking=${bookingId}`),
    ).toBe(true);
    expect(
      initNotifs.some(
        (n) => n.role === "traveler" && n.link === `/account/bookings?booking=${bookingId}`,
      ),
    ).toBe(true);

    // Stage 2: Host confirms booking request -> guest notified with direct-payment details
    actAs("host", hostId);
    setBookingStatus(bookingId, "confirmed");
    booking = getState().bookings.find((b) => b.id === bookingId)!;
    expect(booking.status).toBe("confirmed");
    expect(computeBookingStage(booking, addDays(from, -2)).stageIndex).toBe(2);
    expect(computeBookingStage(booking, addDays(from, -2)).canOwnerConfirmStay).toBe(false);
    expect(getState().commissionEntries).toHaveLength(0);
    expect(
      getState().notifications.some(
        (n) =>
          n.bookingId === bookingId &&
          n.role === "traveler" &&
          n.event === "booking_confirmed" &&
          n.link === `/account/bookings?booking=${bookingId}`,
      ),
    ).toBe(true);

    // Pre-checkin reminder (1 day before check-in) is sent once & deduplicated
    const preCheckinDay = addDays(from, -1);
    const auto1 = runStayAndCommissionAutomation(preCheckinDay);
    expect(auto1.checkInReminders).toBeGreaterThanOrEqual(1);
    const notifCountAfterAuto1 = getState().notifications.length;
    const auto2 = runStayAndCommissionAutomation(preCheckinDay);
    expect(auto2.checkInReminders).toBe(0);
    expect(getState().notifications.length).toBe(notifCountAfterAuto1);

    // Stage 3: Stay period (from <= today < to) — owner CANNOT complete future stay yet!
    expect(computeBookingStage(booking, from).stageIndex).toBe(3);
    expect(computeBookingStage(booking, from).canOwnerConfirmStay).toBe(false);
    expect(() =>
      confirmOwnerStayOutcome(bookingId, "completed", { referenceDate: from }),
    ).toThrow(/виїзду/i);
    expect(() =>
      confirmOwnerStayOutcome(bookingId, "no_show", { referenceDate: addDays(to, -1) }),
    ).toThrow(/виїзду/i);
    expect(getState().commissionEntries).toHaveLength(0);

    // Stage 4: On checkout date -> automation transitions to awaiting_stay_confirmation & notifies ONLY owner
    expect(computeBookingStage(booking, to).stageIndex).toBe(4);
    expect(computeBookingStage(booking, to).canOwnerConfirmStay).toBe(true);
    const autoCheckout = runStayAndCommissionAutomation(to);
    expect(autoCheckout.stayConfirmationRequested).toBe(1);
    expect(getState().bookings.find((b) => b.id === bookingId)?.status).toBe(
      "awaiting_stay_confirmation",
    );
    expect(getState().commissionEntries).toHaveLength(0);
    expect(
      getState().notifications.some(
        (n) =>
          n.bookingId === bookingId &&
          n.role === "host" &&
          n.event === "stay_confirmation_request",
      ),
    ).toBe(true);
    expect(
      getState().notifications.some(
        (n) =>
          n.bookingId === bookingId &&
          n.role === "traveler" &&
          n.event === "stay_confirmation_request",
      ),
    ).toBe(false);

    // Actor isolation: Guest and Admin CANNOT confirm stay on behalf of owner
    actAs("traveler", travelerId);
    expect(() =>
      submitStayConfirmation(bookingId, "traveler", "confirmed", { referenceDate: to }),
    ).toThrow();
    expect(() =>
      submitStayConfirmation(bookingId, "host", "confirmed", { referenceDate: to }),
    ).toThrow();
    actAs("admin", adminId);
    expect(() =>
      submitStayConfirmation(bookingId, "host", "confirmed", { referenceDate: to }),
    ).toThrow();

    // Stage 5: Owner clicks «Проживання відбулося» on checkout date -> completed + EXACTLY ONE commission
    actAs("host", hostId);
    const hostStay = confirmOwnerStayOutcome(bookingId, "completed", { referenceDate: to });
    expect(hostStay.status).toBe("completed");
    expect(hostStay.commissionAccrued).toBe(true);

    booking = getState().bookings.find((b) => b.id === bookingId)!;
    expect(booking.status).toBe("completed");
    expect(computeBookingStage(booking, to).stageIndex).toBe(5);
    // Direct-to-owner payment must stay separate (NOT auto-marked paid/owner_confirmed)
    expect(booking.paymentStatus).not.toBe("paid");
    expect(booking.hostPaymentStatus).toBe("awaiting_onsite");
    updateHostPaymentStatus(bookingId, "owner_confirmed", "Отримано готівкою на місці");
    expect(getState().bookings.find((b) => b.id === bookingId)?.hostPaymentStatus).toBe(
      "owner_confirmed",
    );

    const entries = (getState().commissionEntries ?? []).filter((c) => c.bookingId === bookingId);
    expect(entries).toHaveLength(1);
    expect(entries[0]?.commissionPct).toBe(12);
    expect(entries[0]?.commissionAmount).toBe(900);
    expect(entries[0]?.currency).toBe("UAH");

    // Host gets deep-linked commission notification pointing to /host/commissions?booking=<id>
    expect(
      getState().notifications.some(
        (n) =>
          n.bookingId === bookingId &&
          n.role === "host" &&
          n.event === "commission_accrued" &&
          n.link === `/host/commissions?booking=${bookingId}`,
      ),
    ).toBe(true);

    // Repeating owner confirmation NEVER duplicates commission
    const repeat = confirmOwnerStayOutcome(bookingId, "completed", {
      referenceDate: addDays(to, 1),
    });
    expect(repeat.idempotent).toBe(true);
    expect((getState().commissionEntries ?? []).filter((c) => c.bookingId === bookingId)).toHaveLength(1);
  });

  it("handles owner silence (no auto-commission, no dispute), owner no-show (0 commission, frees dates), guest cancel, and host reject", async () => {
    const { hostId, travelerId, listingId } = seedParticipantsAndListing();
    const base = addDays(toISODate(new Date()), 2);

    // Case A: Owner clicks neither button -> stays awaiting_stay_confirmation, NO auto-commission, NO needs_review dispute
    actAs("traveler", travelerId);
    const silentId = createBooking(listingId, base, addDays(base, 2), 2);
    const checkoutDate = addDays(base, 2);
    runStayAndCommissionAutomation(checkoutDate);
    const laterRun = runStayAndCommissionAutomation(addDays(checkoutDate, 10));
    expect(laterRun.escalatedToReview).toBe(0);
    expect(getState().bookings.find((b) => b.id === silentId)?.status).toBe(
      "awaiting_stay_confirmation",
    );
    expect((getState().commissionEntries ?? []).filter((c) => c.bookingId === silentId)).toHaveLength(0);

    // Case B: Owner clicks «Проживання не відбулося» with reason -> no_show, 0 commission, frees dates, logs reason
    actAs("traveler", travelerId);
    const noShowFrom = addDays(base, 10);
    const noShowTo = addDays(base, 12);
    const noShowId = createBooking(listingId, noShowFrom, noShowTo, 2);
    actAs("host", hostId);
    const noShowRes = confirmOwnerStayOutcome(noShowId, "no_show", {
      note: "Гість не прибув та скасував у день заїзду",
      referenceDate: noShowTo,
    });
    expect(noShowRes.status).toBe("no_show");
    expect(noShowRes.commissionAccrued).toBe(false);
    const noShowBooking = getState().bookings.find((b) => b.id === noShowId)!;
    expect(noShowBooking.status).toBe("no_show");
    expect(
      noShowBooking.lifecycleEvents?.some((ev) => ev.note?.includes("Гість не прибув")),
    ).toBe(true);
    expect((getState().commissionEntries ?? []).filter((c) => c.bookingId === noShowId)).toHaveLength(0);
    expect(
      bookingIssue(
        getState().listings.find((l) => l.id === listingId)!,
        getState().bookings,
        noShowFrom,
        noShowTo,
        2,
      ),
    ).toBe("");

    // Case C: Guest cancellation -> cancelled, 0 commission
    actAs("traveler", travelerId);
    const cancelId = createBooking(listingId, addDays(base, 15), addDays(base, 17), 2);
    await cancelBookingWithPolicyRefund(cancelId, "traveler", "Змінилися плани");
    expect(getState().bookings.find((b) => b.id === cancelId)?.status).toBe("cancelled");
    expect((getState().commissionEntries ?? []).filter((c) => c.bookingId === cancelId)).toHaveLength(0);

    // Case D: Host rejects pending booking -> rejected, 0 commission
    actAs("traveler", travelerId);
    const rejectId = createBooking(listingId, addDays(base, 20), addDays(base, 22), 2, {
      initialStatus: "pending",
    });
    actAs("host", hostId);
    setBookingStatus(rejectId, "rejected", { reason: "Плановий ремонт" });
    expect(getState().bookings.find((b) => b.id === rejectId)?.status).toBe("rejected");
    expect((getState().commissionEntries ?? []).filter((c) => c.bookingId === rejectId)).toHaveLength(0);
  });

  it("secures Web Push API routes (auth, SSRF endpoint validation, relative deep-link sanitization) and Vercel Cron GET /api/automation/run", async () => {
    const cfgRes = await handleCommercialApi(new Request("http://localhost:3000/api/push/config"));
    expect(cfgRes.status).toBe(200);
    const cfg = (await cfgRes.json()) as { configured: boolean; publicKey: string | null };
    expect(typeof cfg.configured).toBe("boolean");

    const unauthRes = await handleCommercialApi(
      new Request("http://localhost:3000/api/push/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          endpoint: "https://fcm.googleapis.com/fcm/send/abc",
          keys: { p256dh: "k1", auth: "k2" },
        }),
      }),
    );
    expect(unauthRes.status).toBe(401);

    expect(validatePushEndpoint("http://127.0.0.1:8080/push")).toBeNull();
    expect(validatePushEndpoint("https://169.254.169.254/latest/meta-data")).toBeNull();
    expect(validatePushEndpoint("https://[::1]/push")).toBeNull();
    expect(validatePushEndpoint("https://100.64.0.1/push")).toBeNull();
    expect(validatePushEndpoint("https://localhost/push")).toBeNull();
    expect(validatePushEndpoint("https://evil.example.com/push")).toBeNull();
    expect(validatePushEndpoint("https://fcm.googleapis.com:8443/fcm/send/token-123")).toBeNull();
    expect(validatePushEndpoint("https://user:pass@fcm.googleapis.com/fcm/send/token-123")).toBeNull();
    expect(validatePushEndpoint("javascript:alert(1)")).toBeNull();
    expect(validatePushEndpoint("https://fcm.googleapis.com/fcm/send/token-123")).toBe(
      "https://fcm.googleapis.com/fcm/send/token-123",
    );
    expect(
      validatePushEndpoint("https://updates.push.services.mozilla.com/wpush/v2/abc"),
    ).toBe("https://updates.push.services.mozilla.com/wpush/v2/abc");
    expect(validatePushEndpoint("https://web.push.apple.com/Q123456")).toBe(
      "https://web.push.apple.com/Q123456",
    );

    expect(sanitizeRelativePushUrl("/host/bookings?booking=RV-1001")).toBe(
      "/host/bookings?booking=RV-1001",
    );
    expect(sanitizeRelativePushUrl("//evil.example/phish")).toBe("/account/notifications");
    expect(sanitizeRelativePushUrl("https://evil.example/phish")).toBe("/account/notifications");

    const prevCronSecret = process.env["CRON_SECRET"];
    try {
      process.env["CRON_SECRET"] = "test-cron-secret-2026";
      const unauthCron = await handleCommercialApi(
        new Request("http://localhost:3000/api/automation/run", { method: "GET" }),
      );
      expect(unauthCron.status).toBe(401);

      const authCron = await handleCommercialApi(
        new Request("http://localhost:3000/api/automation/run", {
          method: "GET",
          headers: { authorization: "Bearer test-cron-secret-2026" },
        }),
      );
      expect(authCron.status).toBe(200);
      const cronJson = (await authCron.json()) as { ok: boolean };
      expect(cronJson.ok).toBe(true);
    } finally {
      if (prevCronSecret === undefined) delete process.env["CRON_SECRET"];
      else process.env["CRON_SECRET"] = prevCronSecret;
    }
  });

  it("audits SQL migrations 0015 & 0016 (server-side checkout-date guard, unique commission, no auto-paid) and Vercel Cron config", () => {
    // 1. Static SQL audit of migration 0015
    const sql0015 = readFileSync(
      resolve(
        process.cwd(),
        "supabase/migrations/202604150015_booking_lifecycle_dual_checkin_push_and_audit.sql",
      ),
      "utf8",
    );
    expect(sql0015).toMatch(/append_booking_lifecycle_event_json[\s\S]*?\nvolatile\n/i);
    expect(sql0015).not.toMatch(/append_booking_lifecycle_event_json[\s\S]*?\nimmutable\n/i);
    const sql0015Code = sql0015.replace(/--[^\n]*/g, "");
    expect(sql0015Code).not.toMatch(/payment_status\s*=\s*(?:case\b[^;]{0,160})?'paid'/i);
    expect(sql0015Code).not.toMatch(/host_payment_status\s*=\s*(?:case\b[^;]{0,160})?'owner_confirmed'/i);
    expect(sql0015).toContain("where id = 'platform'");
    expect(sql0015).toContain("where auth_user_id = v_uid");
    expect(sql0015).toContain("idx_commission_entries_booking_id_unique");
    expect(sql0015).toContain("on conflict (booking_id) do nothing");

    // 2. Static SQL audit of migration 0016 (simplified owner stay confirmation + checkout-date trigger)
    const sql0016 = readFileSync(
      resolve(
        process.cwd(),
        "supabase/migrations/202604160016_simplified_owner_stay_confirmation_and_commission.sql",
      ),
      "utf8",
    );
    const sql0016Code = sql0016.replace(/--[^\n]*/g, "");
    expect(sql0016).toContain("trg_enforce_booking_status_transitions");
    expect(sql0016).toContain("enforce_booking_status_transitions");
    expect(sql0016).toContain("current_date < new.check_out");
    expect(sql0016).toContain("current_date < v_booking.check_out");
    expect(sql0016).toContain("idx_commission_entries_booking_id_unique");
    expect(sql0016).toContain("on conflict (booking_id) do nothing");
    expect(sql0016).toContain("create or replace function public.submit_stay_confirmation_atomic");
    expect(sql0016).toContain("create or replace function public.confirm_booking_atomic");
    expect(sql0016).toContain("create or replace function public.reject_booking_atomic");
    expect(sql0016).toContain("create or replace function public.run_stay_and_commission_automation");
    expect(sql0016Code).not.toMatch(/payment_status\s*=\s*'paid'/i);
    expect(sql0016Code).not.toMatch(/host_payment_status\s*=\s*'owner_confirmed'/i);
    expect(sql0016).not.toMatch(/drop\s+table/i);
    expect(sql0016).not.toMatch(/truncate\s+table/i);

    // 3. Vercel Cron configuration audit
    const vercelConfig = JSON.parse(
      readFileSync(resolve(process.cwd(), "vercel.json"), "utf8"),
    ) as { crons?: Array<{ path: string; schedule: string }> };
    expect(vercelConfig.crons?.some((c) => c.path === "/api/automation/run")).toBe(true);
  });

  it("renders redesigned Airbnb-style UI across Guest, Host, and Admin cabinets with strict checkout-date gating and UK/RU/EN i18n", async () => {
    const { hostId, travelerId, adminId, listingId } = seedParticipantsAndListing();
    const today = toISODate(new Date());

    // Create 1 future confirmed booking + 2 bookings whose checkout date has already arrived
    actAs("traveler", travelerId);
    const futureId = createBooking(listingId, addDays(today, 5), addDays(today, 7), 2);
    const pastDoneId = createBooking(listingId, addDays(today, 10), addDays(today, 12), 2);
    const pastNoShowId = createBooking(listingId, addDays(today, 15), addDays(today, 17), 2);

    // Move pastDoneId & pastNoShowId checkout dates into the past to simulate post-checkout state
    setState((s) => ({
      ...s,
      bookings: s.bookings.map((b) => {
        if (b.id === pastDoneId) {
          return { ...b, from: addDays(today, -4), to: addDays(today, -1), status: "awaiting_stay_confirmation" };
        }
        if (b.id === pastNoShowId) {
          return { ...b, from: addDays(today, -8), to: addDays(today, -5), status: "awaiting_stay_confirmation" };
        }
        return b;
      }),
    }));

    // 1. Guest UI: opens future booking -> sees 5-step stepper & direct-payment info, ZERO commission card & ZERO check-in/stay/dispute buttons
    const guestView = await renderAtPath(`/account/bookings?booking=${futureId}`, () =>
      actAs("traveler", travelerId),
    );
    expect(await screen.findByTestId(`booking-detail-${futureId}`)).toBeTruthy();
    expect(screen.getByTestId(`booking-stepper-${futureId}`)).toBeTruthy();
    expect(screen.queryByTestId(`booking-commission-card-${futureId}`)).toBeNull();
    expect(screen.queryByTestId(`host-stay-happened-btn-${futureId}`)).toBeNull();
    expect(screen.queryByTestId(`host-stay-not-happened-btn-${futureId}`)).toBeNull();
    expect(screen.queryByTestId(`traveler-confirm-checkin-btn-${futureId}`)).toBeNull();
    expect(screen.queryByTestId(`traveler-confirm-stay-btn-${futureId}`)).toBeNull();
    expect(screen.queryByText(/Відкрити спір/i)).toBeNull();

    // Verify RU and EN translations render cleanly on the live booking detail card without showing commission to traveler
    act(() => setLocale("ru"));
    await waitFor(() => {
      expect(screen.getByText("Важная информация")).toBeTruthy();
      expect(screen.queryByText("Комиссия ROVVELA")).toBeNull();
    });
    act(() => setLocale("en"));
    await waitFor(() => {
      expect(screen.getByText("Important information")).toBeTruthy();
      expect(screen.queryByText("ROVVELA Commission")).toBeNull();
    });
    act(() => setLocale("uk"));
    guestView.unmount();

    // 2. Host UI on FUTURE booking: outcome buttons MUST BE HIDDEN, calm checkout-date note shown instead
    const hostFutureView = await renderAtPath(`/host/bookings?booking=${futureId}`, () =>
      actAs("host", hostId),
    );
    expect(await screen.findByTestId(`booking-detail-${futureId}`)).toBeTruthy();
    expect(screen.getByTestId(`host-before-checkout-note-${futureId}`)).toBeTruthy();
    expect(screen.queryByTestId(`host-stay-happened-btn-${futureId}`)).toBeNull();
    expect(screen.queryByTestId(`host-stay-not-happened-btn-${futureId}`)).toBeNull();
    hostFutureView.unmount();

    // 3. Host UI on POST-CHECKOUT booking: clicks «Проживання відбулося» -> completed + single commission + Settlements link
    const hostDoneView = await renderAtPath(`/host/bookings?booking=${pastDoneId}`, () =>
      actAs("host", hostId),
    );
    const stayHappenedBtn = await screen.findByTestId(`host-stay-happened-btn-${pastDoneId}`);
    fireEvent.click(stayHappenedBtn);

    await waitFor(() => {
      expect(getState().bookings.find((b) => b.id === pastDoneId)?.status).toBe("completed");
      expect(
        (getState().commissionEntries ?? []).filter((c) => c.bookingId === pastDoneId),
      ).toHaveLength(1);
    });
    expect(await screen.findByTestId(`booking-settlements-link-${pastDoneId}`)).toBeTruthy();
    hostDoneView.unmount();

    // 4. Host UI on second POST-CHECKOUT booking: clicks «Проживання не відбулося», enters reason -> no_show, 0 commission
    const hostNoShowView = await renderAtPath(`/host/bookings?booking=${pastNoShowId}`, () =>
      actAs("host", hostId),
    );
    const notHappenedBtn = await screen.findByTestId(`host-stay-not-happened-btn-${pastNoShowId}`);
    fireEvent.click(notHappenedBtn);
    const reasonInput = await screen.findByTestId(`host-no-show-reason-${pastNoShowId}`);
    fireEvent.change(reasonInput, { target: { value: "Гість скасував в останній момент" } });
    fireEvent.click(screen.getByTestId(`host-confirm-no-show-btn-${pastNoShowId}`));

    await waitFor(() => {
      expect(getState().bookings.find((b) => b.id === pastNoShowId)?.status).toBe("no_show");
    });
    expect(
      (getState().commissionEntries ?? []).filter((c) => c.bookingId === pastNoShowId),
    ).toHaveLength(0);
    hostNoShowView.unmount();

    // 5. Admin UI: opens deep-linked booking -> sees detail card & commission status, NO dispute resolution panel
    const adminView = await renderAtPath(`/control/bookings?booking=${pastDoneId}`, () =>
      actAs("admin", adminId),
    );
    expect(await screen.findByTestId(`admin-booking-detail-${pastDoneId}`)).toBeTruthy();
    expect(screen.getByTestId(`booking-detail-${pastDoneId}`)).toBeTruthy();
    expect(screen.getByTestId(`booking-settlements-link-${pastDoneId}`)).toBeTruthy();
    expect(screen.queryByTestId(`admin-resolve-panel-${pastDoneId}`)).toBeNull();
    adminView.unmount();
  });
});
