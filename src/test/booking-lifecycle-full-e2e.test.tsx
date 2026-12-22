import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addDays, toISODate } from "@/modules/shared/format";
import {
  acceptHostLegalAgreement,
  cancelBookingWithPolicyRefund,
  confirmBookingCheckIn,
  createBooking,
  getCurrentHostAgreementVersion,
  getState,
  openBookingDispute,
  resetDemo,
  resolveBookingDispute,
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

describe("ROVVELA Full Booking, Dual Check-In, Post-Stay Completion, Commission & Push Lifecycle", () => {
  beforeEach(async () => {
    resetDemo();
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
    setAuthVerifierForTests(null);
  });

  it("enforces complete end-to-end lifecycle: pending request -> host approval -> deduplicated check-in prompts -> mutual check-in (0 commission) -> mutual stay completion (single UAH commission)", () => {
    const { hostId, travelerId, adminId, listingId } = seedParticipantsAndListing();

    // Set listing-specific commission override (12%) to verify hierarchy (listing > host > category > global)
    actAs("admin", adminId);
    updateListingCommissionOverride(listingId, 12, "Тестова ставка об'єкта");

    const from = addDays(toISODate(new Date()), 5);
    const to = addDays(from, 3); // 3 nights * 2500 = 7500 UAH, 12% = 900 UAH

    // 1. Guest creates pending booking request
    actAs("traveler", travelerId);
    const bookingId = createBooking(listingId, from, to, 2, { initialStatus: "pending" });
    let booking = getState().bookings.find((b) => b.id === bookingId)!;
    expect(booking.status).toBe("pending");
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

    // 2. Host confirms booking request -> guest notified with details & check-in date
    actAs("host", hostId);
    setBookingStatus(bookingId, "confirmed");
    booking = getState().bookings.find((b) => b.id === bookingId)!;
    expect(booking.status).toBe("confirmed");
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

    // 3. Check-in day automation sends deduplicated prompts to both host and guest
    const auto1 = runStayAndCommissionAutomation(from);
    expect(auto1.checkInReminders).toBeGreaterThanOrEqual(1);
    const notifCountAfterAuto1 = getState().notifications.length;
    const auto2 = runStayAndCommissionAutomation(from);
    expect(auto2.checkInReminders).toBe(0);
    expect(getState().notifications.length).toBe(notifCountAfterAuto1);

    // 4. Actor isolation checks: host CANNOT confirm for guest; guest CANNOT confirm for host; admin CANNOT impersonate
    expect(() => confirmBookingCheckIn(bookingId, "traveler", "confirmed")).toThrow();
    expect(() => submitStayConfirmation(bookingId, "traveler", "confirmed")).toThrow();
    actAs("traveler", travelerId);
    expect(() => confirmBookingCheckIn(bookingId, "host", "confirmed")).toThrow();
    expect(() => submitStayConfirmation(bookingId, "host", "confirmed")).toThrow();
    actAs("admin", adminId);
    expect(() => confirmBookingCheckIn(bookingId, "host", "confirmed")).toThrow();
    expect(() => confirmBookingCheckIn(bookingId, "traveler", "confirmed")).toThrow();

    // 5. Single-side check-in (Host) -> does NOT accrue commission, sends reminder to Guest, idempotent on repeat
    actAs("host", hostId);
    const hostCi = confirmBookingCheckIn(bookingId, "host", "confirmed");
    expect(hostCi.mutualConfirmed).toBe(false);
    expect(hostCi.idempotent).toBe(false);
    expect(hostCi.commissionAccrued).toBe(false);
    booking = getState().bookings.find((b) => b.id === bookingId)!;
    expect(booking.hostCheckInStatus).toBe("confirmed");
    expect(booking.travelerCheckInStatus).toBe("pending");
    expect(booking.mutualCheckInConfirmedAt).toBeUndefined();
    expect(booking.status).toBe("confirmed");
    expect(getState().commissionEntries).toHaveLength(0);
    expect(
      getState().notifications.some(
        (n) =>
          n.bookingId === bookingId &&
          n.role === "traveler" &&
          n.event.includes("checkin"),
      ),
    ).toBe(true);

    // Repeat click is strictly idempotent
    const eventsBeforeRepeat = booking.lifecycleEvents?.length ?? 0;
    const hostCiRepeat = confirmBookingCheckIn(bookingId, "host", "confirmed");
    expect(hostCiRepeat.idempotent).toBe(true);
    expect(getState().bookings.find((b) => b.id === bookingId)!.lifecycleEvents?.length).toBe(
      eventsBeforeRepeat,
    );

    // 6. Second-side check-in (Guest) -> mutual check-in recorded, STILL 0 commission!
    actAs("traveler", travelerId);
    const guestCi = confirmBookingCheckIn(bookingId, "traveler", "confirmed");
    expect(guestCi.mutualConfirmed).toBe(true);
    expect(guestCi.commissionAccrued).toBe(false);
    booking = getState().bookings.find((b) => b.id === bookingId)!;
    expect(booking.status).toBe("checked_in");
    expect(booking.mutualCheckInConfirmedAt).toBeTruthy();
    expect(getState().commissionEntries ?? []).toHaveLength(0);

    // 7. Checkout date passes -> automation prompts stay completion, NEVER auto-accrues commission
    const autoCheckout = runStayAndCommissionAutomation(to);
    expect(autoCheckout.stayConfirmationRequested).toBe(1);
    expect(getState().commissionEntries ?? []).toHaveLength(0);

    // 8. Single-side stay confirmation (Host) -> still NO commission, sends reminder to Guest
    actAs("host", hostId);
    const hostStay = submitStayConfirmation(bookingId, "host", "confirmed");
    expect(hostStay.status).not.toBe("completed");
    expect(hostStay.commissionAccrued).toBe(false);
    expect(getState().commissionEntries ?? []).toHaveLength(0);

    // 9. Mutual stay confirmation (Guest) -> status completed, EXACTLY ONE UAH commission entry created
    actAs("traveler", travelerId);
    const guestStay = submitStayConfirmation(bookingId, "traveler", "confirmed");
    expect(guestStay.status).toBe("completed");
    expect(guestStay.commissionAccrued).toBe(true);

    booking = getState().bookings.find((b) => b.id === bookingId)!;
    expect(booking.status).toBe("completed");
    // Direct-to-owner payment must stay separate (NOT auto-marked paid/owner_confirmed)
    expect(booking.paymentStatus).not.toBe("paid");
    expect(booking.hostPaymentStatus).toBe("awaiting_onsite");
    actAs("host", hostId);
    updateHostPaymentStatus(bookingId, "owner_confirmed", "Отримано готівкою на місці");
    expect(getState().bookings.find((b) => b.id === bookingId)?.hostPaymentStatus).toBe(
      "owner_confirmed",
    );
    actAs("traveler", travelerId);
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

    // Repeating stay confirmation NEVER duplicates commission
    const guestStayRepeat = submitStayConfirmation(bookingId, "traveler", "confirmed");
    expect(guestStayRepeat.idempotent).toBe(true);
    expect((getState().commissionEntries ?? []).filter((c) => c.bookingId === bookingId)).toHaveLength(1);
  });

  it("handles no-response escalation, no-show, cancellation, early checkout, and admin dispute resolution with audit log", async () => {
    const { hostId, travelerId, adminId, listingId } = seedParticipantsAndListing();
    const base = addDays(toISODate(new Date()), 2);

    // Case A: Silent booking past confirmation deadline -> escalates to needs_review, NEVER accrues commission
    actAs("traveler", travelerId);
    const silentId = createBooking(listingId, base, addDays(base, 2), 2);
    const checkoutDate = addDays(base, 2);
    runStayAndCommissionAutomation(checkoutDate);
    const escalated = runStayAndCommissionAutomation(addDays(checkoutDate, 10));
    expect(escalated.escalatedToReview).toBe(1);
    expect(getState().bookings.find((b) => b.id === silentId)?.status).toBe("needs_review");
    expect((getState().commissionEntries ?? []).filter((c) => c.bookingId === silentId)).toHaveLength(0);

    // Case B: Mutual no_show -> status no_show, no commission
    actAs("traveler", travelerId);
    const noShowId = createBooking(listingId, addDays(base, 10), addDays(base, 12), 2);
    actAs("host", hostId);
    submitStayConfirmation(noShowId, "host", "no_show", { note: "Гість не прибув" });
    expect((getState().commissionEntries ?? []).filter((c) => c.bookingId === noShowId)).toHaveLength(0);
    actAs("traveler", travelerId);
    submitStayConfirmation(noShowId, "traveler", "no_show", { note: "Не зміг приїхати" });
    expect(getState().bookings.find((b) => b.id === noShowId)?.status).toBe("no_show");
    expect((getState().commissionEntries ?? []).filter((c) => c.bookingId === noShowId)).toHaveLength(0);

    // Case C: Cancellation -> no commission
    actAs("traveler", travelerId);
    const cancelId = createBooking(listingId, addDays(base, 15), addDays(base, 17), 2);
    await cancelBookingWithPolicyRefund(cancelId, "traveler", "Змінилися плани");
    expect(getState().bookings.find((b) => b.id === cancelId)?.status).toBe("cancelled");
    expect((getState().commissionEntries ?? []).filter((c) => c.bookingId === cancelId)).toHaveLength(0);

    // Case D: Dispute opened -> Admin notified with deep-link -> Admin resolves manually with mandatory audit log
    actAs("traveler", travelerId);
    const disputeId = createBooking(listingId, addDays(base, 20), addDays(base, 23), 2);
    openBookingDispute(disputeId, "stay", "Виїхали на добу раніше через поломку опалення");
    expect(getState().bookings.find((b) => b.id === disputeId)?.status).toBe("needs_review");
    expect(
      getState().notifications.some(
        (n) =>
          n.bookingId === disputeId &&
          n.role === "admin" &&
          n.link === `/control/bookings?booking=${disputeId}`,
      ),
    ).toBe(true);

    actAs("admin", adminId);
    resolveBookingDispute(
      disputeId,
      "completed",
      "Погоджено 2 фактичні ночі замість 3 після перевірки сторін",
      { adjustedTotal: 5000, accrueCommission: true },
    );
    const resolved = getState().bookings.find((b) => b.id === disputeId)!;
    expect(resolved.status).toBe("completed");
    expect(resolved.actualTotal).toBe(5000);
    const disputeComm = (getState().commissionEntries ?? []).filter((c) => c.bookingId === disputeId);
    expect(disputeComm).toHaveLength(1);
    expect(disputeComm[0]?.bookingTotal).toBe(5000);
    expect(
      getState().audit.some(
        (a) => a.target.includes(disputeId) && a.target.includes("Погоджено 2 фактичні ночі"),
      ),
    ).toBe(true);
  });

  it("secures Web Push API routes (auth, SSRF endpoint validation, relative deep-link sanitization)", async () => {
    // 1. Config reports honest state when VAPID keys are not set
    const cfgRes = await handleCommercialApi(new Request("http://localhost:3000/api/push/config"));
    expect(cfgRes.status).toBe(200);
    const cfg = (await cfgRes.json()) as { configured: boolean; publicKey: string | null };
    expect(typeof cfg.configured).toBe("boolean");

    // 2. Unauthenticated subscribe returns 401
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

    // 3. SSRF endpoint validation blocks private, IPv6, CGNAT, non-443, credentials, and non-allowlisted hosts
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

    // 4. Relative deep-link sanitizer blocks external redirects and preserves ?booking=
    expect(sanitizeRelativePushUrl("/host/bookings?booking=RV-1001")).toBe(
      "/host/bookings?booking=RV-1001",
    );
    expect(sanitizeRelativePushUrl("//evil.example/phish")).toBe("/account/notifications");
    expect(sanitizeRelativePushUrl("https://evil.example/phish")).toBe("/account/notifications");

    // 5. Vercel Cron GET /api/automation/run requires CRON_SECRET and succeeds with valid Bearer token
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

  it("audits SQL migration 0015, Vercel Cron config, check-in conflict blocking, and early_checkout resolution", () => {
    // 1. Static SQL audit of migration 0015
    const sql0015 = readFileSync(
      resolve(
        process.cwd(),
        "supabase/migrations/202604150015_booking_lifecycle_dual_checkin_push_and_audit.sql",
      ),
      "utf8",
    );
    // append_booking_lifecycle_event_json must be VOLATILE (not IMMUTABLE)
    expect(sql0015).toMatch(/append_booking_lifecycle_event_json[\s\S]*?\nvolatile\n/i);
    expect(sql0015).not.toMatch(/append_booking_lifecycle_event_json[\s\S]*?\nimmutable\n/i);
    const sqlCodeOnly = sql0015.replace(/--[^\n]*/g, "");
    // Must NEVER auto-set payment_status = 'paid' or host_payment_status = 'owner_confirmed'
    expect(sqlCodeOnly).not.toMatch(/payment_status\s*=\s*(?:case\b[^;]{0,160})?'paid'/i);
    expect(sqlCodeOnly).not.toMatch(/host_payment_status\s*=\s*(?:case\b[^;]{0,160})?'owner_confirmed'/i);
    // Must use profiles.auth_user_id = v_uid and platform_settings.id = 'platform'
    expect(sql0015).not.toMatch(/from\s+public\.profiles\s+where\s+id\s*=\s*v_uid/i);
    expect(sql0015).not.toMatch(/from\s+public\.platform_settings\s+where\s+id\s*=\s*1/i);
    expect(sql0015).toContain("where id = 'platform'");
    expect(sql0015).toContain("where auth_user_id = v_uid");
    // Must enforce unique booking_id index + ON CONFLICT DO NOTHING + admin/service_role guard on automation
    expect(sql0015).toContain("idx_commission_entries_booking_id_unique");
    expect(sql0015).toContain("on conflict (booking_id) do nothing");
    expect(sql0015).toContain("not public.is_admin()");

    // 2. Vercel Cron configuration audit
    const vercelConfig = JSON.parse(
      readFileSync(resolve(process.cwd(), "vercel.json"), "utf8"),
    ) as { crons?: Array<{ path: string; schedule: string }> };
    expect(vercelConfig.crons?.some((c) => c.path === "/api/automation/run")).toBe(true);

    // 3. Check-in conflict blocks auto-completion and commission accrual
    const { hostId, travelerId, adminId, listingId } = seedParticipantsAndListing();
    const base = addDays(toISODate(new Date()), 3);

    actAs("traveler", travelerId);
    const conflictId = createBooking(listingId, base, addDays(base, 2), 2);
    actAs("host", hostId);
    confirmBookingCheckIn(conflictId, "host", "no_show", "Гість не приїхав на заселення");
    expect(getState().bookings.find((b) => b.id === conflictId)?.status).toBe("needs_review");
    expect(getState().bookings.find((b) => b.id === conflictId)?.disputeType).toBe("no_show");

    // Even if both sides try to confirm stay afterwards, check-in conflict blocks auto-completion & commission
    submitStayConfirmation(conflictId, "host", "confirmed");
    actAs("traveler", travelerId);
    const conflictStay = submitStayConfirmation(conflictId, "traveler", "confirmed");
    expect(conflictStay.status).toBe("needs_review");
    expect(conflictStay.commissionAccrued).toBe(false);
    expect((getState().commissionEntries ?? []).filter((c) => c.bookingId === conflictId)).toHaveLength(0);

    // 4. Early checkout -> needs_review -> admin resolves as early_checkout with adjusted total -> single commission
    actAs("traveler", travelerId);
    const earlyId = createBooking(listingId, addDays(base, 10), addDays(base, 13), 2);
    actAs("host", hostId);
    submitStayConfirmation(earlyId, "host", "early_checkout", {
      actualNights: 1,
      note: "Гість виїхав після 1 ночі",
    });
    expect(getState().bookings.find((b) => b.id === earlyId)?.status).toBe("needs_review");
    expect((getState().commissionEntries ?? []).filter((c) => c.bookingId === earlyId)).toHaveLength(0);

    actAs("admin", adminId);
    resolveBookingDispute(earlyId, "early_checkout", "Підтверджено фактичну 1 ніч проживання", {
      adjustedTotal: 2500,
      accrueCommission: true,
    });
    const earlyBooking = getState().bookings.find((b) => b.id === earlyId)!;
    expect(earlyBooking.status).toBe("early_checkout");
    expect(earlyBooking.hostPaymentStatus).toBe("awaiting_onsite");
    const earlyComms = (getState().commissionEntries ?? []).filter((c) => c.bookingId === earlyId);
    expect(earlyComms).toHaveLength(1);
    expect(earlyComms[0]?.bookingTotal).toBe(2500);
    expect(earlyComms[0]?.commissionAmount).toBe(250);
  });

  it("deep-links Guest, Host, Admin, and Notifications UI directly to exact booking and executes 1-click check-in", async () => {
    const { hostId, travelerId, adminId, listingId } = seedParticipantsAndListing();
    const from = addDays(toISODate(new Date()), 1);
    const to = addDays(from, 2);

    actAs("traveler", travelerId);
    const bookingId = createBooking(listingId, from, to, 2);

    // 1. Guest opens deep-linked booking & clicks 1-click "Підтвердити заселення"
    const guestView = await renderAtPath(`/account/bookings?booking=${bookingId}`, () =>
      actAs("traveler", travelerId),
    );
    const guestCard = await screen.findByTestId(`traveler-booking-card-${bookingId}`);
    expect(guestCard.className).toContain("ring-[#0F4C45]");
    const guestCheckInBtn = screen.getByTestId(`traveler-confirm-checkin-btn-${bookingId}`);
    fireEvent.click(guestCheckInBtn);

    await waitFor(() => {
      expect(getState().bookings.find((b) => b.id === bookingId)?.travelerCheckInStatus).toBe(
        "confirmed",
      );
    });
    expect(getState().commissionEntries).toHaveLength(0);
    guestView.unmount();

    // 2. Host opens notifications -> clicks "Відкрити" -> navigates to /host/bookings?booking=<id> -> confirms check-in
    const hostNotifView = await renderAtPath("/host/notifications", () => actAs("host", hostId));
    const openBtns = await screen.findAllByRole("button", { name: "Відкрити" });
    fireEvent.click(openBtns[0]!);

    await waitFor(() => {
      expect(hostNotifView.router.state.location.pathname).toBe("/host/bookings");
      expect(hostNotifView.router.state.location.searchStr).toContain(`booking=${bookingId}`);
    });

    const hostCheckInBtn = await screen.findByTestId(`host-confirm-checkin-btn-${bookingId}`);
    fireEvent.click(hostCheckInBtn);

    await waitFor(() => {
      const updated = getState().bookings.find((b) => b.id === bookingId)!;
      expect(updated.hostCheckInStatus).toBe("confirmed");
      expect(updated.mutualCheckInConfirmedAt).toBeTruthy();
      expect(updated.status).toBe("checked_in");
    });
    // Still ZERO commission after mutual check-in!
    expect(getState().commissionEntries).toHaveLength(0);
    hostNotifView.unmount();

    // 3. Admin opens deep-linked booking -> detail drawer opens automatically with timeline & controls
    const adminView = await renderAtPath(`/control/bookings?booking=${bookingId}`, () =>
      actAs("admin", adminId),
    );
    const detailPanel = await screen.findByTestId(`admin-booking-detail-${bookingId}`);
    expect(detailPanel).toBeTruthy();
    expect(screen.getByTestId(`booking-timeline-${bookingId}`)).toBeTruthy();
    adminView.unmount();
  });
});
