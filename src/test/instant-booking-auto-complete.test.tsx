// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { HostBookingsPage } from "../cabinets/host/HostBookingsAndCalendar";
import { BookingDetailView } from "../cabinets/shared/BookingDetailView";
import {
  bookingIssue,
  computeCheckoutTimestampIso,
  getBookedDatesForListing,
  hasCheckoutTimePassed,
  isBookingVerifiedForCommission,
  recalculateBookingCheckoutTiming,
} from "../modules/shared/booking-rules";
import { buildSeed } from "../modules/shared/seed";
import {
  createBooking,
  getLockedBookingsForAvailability,
  getState,
  openBookingDispute,
  resetDemo,
  resolveBookingDispute,
  runStayAndCommissionAutomation,
  setAuthSessionForTests,
  setBookingStatus,
  setRole,
  setState,
  submitStayConfirmation,
  updateHostPaymentStatus,
} from "../modules/shared/store";
import type { AppState, Booking, Listing, User } from "../modules/shared/types";
import {
  cancelInstantBookingInMemoryForTests,
  clearInstantBookingMemoryForTests,
  getInstantBookingMemoryStateForTests,
  handleCommercialApi,
  markNoShowInMemoryForTests,
  openDisputeInMemoryForTests,
  registerInstantBookingListingForTests,
  resolveDisputeInMemoryForTests,
  seedLegacyBookingInMemoryForTests,
  updateCheckoutTimingInMemoryForTests,
  verifyStayInMemoryForTests,
} from "../server/commercial-api";
import { setAuthVerifierForTests } from "../server/supabase-auth-verify";

function makeBaseState(): AppState {
  const base = buildSeed();
  const host: User = {
    id: "u-host-instant",
    uid: "u-host-instant",
    name: "Олег Власник",
    email: "host.instant@rovvela.test",
    role: "host",
    canHost: true,
    status: "active",
    phone: "+380671112233",
    city: "Яремче",
    joinedAt: "2026-01-10",
    lastActive: "2026-06-01",
    about: "Власник шале",
    activity: [],
  };
  const traveler: User = {
    id: "u-guest-instant",
    uid: "u-guest-instant",
    name: "Марія Мандрівниця",
    email: "guest.instant@rovvela.test",
    role: "traveler",
    status: "active",
    phone: "+380679998877",
    city: "Київ",
    joinedAt: "2026-02-01",
    lastActive: "2026-06-01",
    about: "Мандрівниця",
    activity: [],
  };
  const secondTraveler: User = {
    id: "u-guest-two",
    uid: "u-guest-two",
    name: "Іван Другий",
    email: "guest2.instant@rovvela.test",
    role: "traveler",
    status: "active",
    phone: "+380671234567",
    city: "Львів",
    joinedAt: "2026-02-05",
    lastActive: "2026-06-01",
    about: "Мандрівник",
    activity: [],
  };
  const listing: Listing = {
    id: "lst-instant-1",
    hostId: host.id,
    hostUid: host.id,
    title: "Шале Сосновий Вітер",
    city: "Яремче",
    region: "Івано-Франківська",
    address: "вул. Карпатська 12",
    category: "house",
    description: "Затишне шале в Карпатах",
    photos: ["https://images.unsplash.com/photo-1510798831971-661eb04b3739?w=800"],
    amenities: ["wifi", "parking"],
    status: "published",
    isDemo: false,
    price: 2500,
    currency: "UAH",
    minNights: 2,
    guests: 4,
    includedGuests: 4,
    extraGuestFee: 0,
    bedrooms: 2,
    beds: 2,
    bathrooms: 1,
    checkIn: "14:00",
    checkOut: "12:00",
    timezone: "Europe/Kyiv",
    seasonal: [],
    blockedDates: ["2027-08-10", "2027-08-11"],
    icalBlocks: [
      {
        id: "ext-1",
        listingId: "lst-instant-1",
        feedId: "feed-airbnb",
        sourceType: "ical_import",
        sourcePlatform: "airbnb",
        externalUid: "airbnb-ext-1",
        startDate: "2027-08-20",
        endDate: "2027-08-22",
        summary: "Airbnb reservation",
        updatedAt: "2026-06-01T00:00:00.000Z",
      },
    ],
    rating: 4.9,
    reviewsCount: 5,
    createdAt: "2026-01-15",
  };

  return {
    ...base,
    role: "traveler",
    users: [host, traveler, secondTraveler],
    listings: [listing],
    bookings: [],
    notifications: [],
    commissionEntries: [],
    commissionPayments: [],
    reviews: [],
    threads: [],
  };
}

function loginAs(user: User) {
  setAuthSessionForTests({
    uid: user.id,
    email: user.email,
    emailVerified: true,
    activeRole: user.role,
    canHost: user.canHost ?? user.role === "host",
    isAdmin: user.role === "admin",
  });
  setRole(user.role);
}

async function renderWithRouter(ui: ReactNode) {
  const rootRoute = createRootRoute({
    component: () => <>{ui}</>,
  });
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: () => null,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  await router.load();
  return render(<RouterProvider router={router} />);
}

describe("ROVVELA Instant Booking & Automatic Stay Completion (All 12 Scenarios)", () => {
  const originalCronSecret = process.env["CRON_SECRET"];

  beforeEach(() => {
    cleanup();
    clearInstantBookingMemoryForTests();
    setAuthVerifierForTests(null);
    process.env["CRON_SECRET"] = "test-instant-cron-secret";
    const s = makeBaseState();
    resetDemo(s);
    loginAs(s.users[1]!); // traveler
  });

  afterEach(() => {
    cleanup();
    clearInstantBookingMemoryForTests();
    setAuthVerifierForTests(null);
    if (originalCronSecret === undefined) {
      delete process.env["CRON_SECRET"];
    } else {
      process.env["CRON_SECRET"] = originalCronSecret;
    }
  });

  it("Scenario 1 & 5: Free dates create an immediate confirmed booking, lock dates, and notify both sides without showing commission to traveler", () => {
    const bookingId = createBooking("lst-instant-1", "2027-07-10", "2027-07-13", 2, {
      paymentMethod: "cash",
    });

    const state = getState();
    const booking = state.bookings.find((b) => b.id === bookingId);
    expect(booking).toBeDefined();
    expect(booking?.status).toBe("confirmed");
    expect(booking?.checkOutTime).toBe("12:00");
    expect(booking?.timezone).toBe("Europe/Kyiv");
    // 2027-07-13 12:00 Europe/Kyiv (UTC+3 DST) = 2027-07-13T09:00:00.000Z
    expect(booking?.checkoutAt).toBe("2027-07-13T09:00:00.000Z");

    // Calendar immediately locks 10, 11, 12 (checkout day 13 stays free for next check-in)
    const bookedDates = getBookedDatesForListing(
      "lst-instant-1",
      getLockedBookingsForAvailability("lst-instant-1", state.bookings).map((b, idx) => ({
        ...b,
        id: `lock-${idx}`,
      })),
    );
    expect(bookedDates.dates.has("2027-07-10")).toBe(true);
    expect(bookedDates.dates.has("2027-07-11")).toBe(true);
    expect(bookedDates.dates.has("2027-07-12")).toBe(true);
    expect(bookedDates.dates.has("2027-07-13")).toBe(false);

    // Both host and traveler receive confirmation notifications with listing title, dates, guests
    const hostNotif = state.notifications.find(
      (n) => n.userId === "u-host-instant" && n.bookingId === bookingId,
    );
    const travelerNotif = state.notifications.find(
      (n) => n.userId === "u-guest-instant" && n.bookingId === bookingId,
    );
    expect(hostNotif).toBeDefined();
    expect(travelerNotif).toBeDefined();
    expect(hostNotif?.body).toContain("Шале Сосновий Вітер");
    expect(hostNotif?.body).toContain("2027-07-10");
    expect(hostNotif?.body).toContain("2027-07-13");
    expect(hostNotif?.body).toContain("2");
    expect(travelerNotif?.body).toContain("Шале Сосновий Вітер");
    expect(travelerNotif?.body).toContain("2027-07-10");
    expect(travelerNotif?.body).toContain("2027-07-13");
    // Traveler notifications must NEVER mention ROVVELA commission
    expect(travelerNotif?.title.toLowerCase()).not.toContain("коміс");
    expect(travelerNotif?.body.toLowerCase()).not.toContain("коміс");
    expect(travelerNotif?.body.toLowerCase()).not.toContain("commission");

    // Zero commission before checkout
    expect(state.commissionEntries).toHaveLength(0);
  });

  it("Scenario 2 & 3: Overlapping booked dates, owner-blocked dates, and synced external iCal dates are rejected", () => {
    createBooking("lst-instant-1", "2027-07-10", "2027-07-13", 2);

    // Already booked dates
    expect(() => createBooking("lst-instant-1", "2027-07-11", "2027-07-14", 2)).toThrow(
      /Ці дати вже зайняті/i,
    );

    // Owner manually blocked dates (2027-08-10..2027-08-11)
    expect(() => createBooking("lst-instant-1", "2027-08-09", "2027-08-12", 2)).toThrow(
      /закрита власником|недоступні|зайняті/i,
    );

    // External iCal synced block (2027-08-20..2027-08-21)
    expect(() => createBooking("lst-instant-1", "2027-08-19", "2027-08-22", 2)).toThrow(
      /синхронізованому календарі|зовнішньому календарі|недоступні/i,
    );

    // Same-day turnover (checkout 13th -> check-in 13th) IS allowed
    const state = getState();
    const listing = state.listings[0]!;
    expect(bookingIssue(listing, state.bookings, "2027-07-13", "2027-07-15", 2)).toBe("");
  });

  it("Scenario 4: Two concurrent POST /api/bookings/instant requests result in strictly ONE 201 confirmed and ONE 409 conflict", async () => {
    registerInstantBookingListingForTests({
      listingId: "lst-race-1",
      hostId: "u-host-instant",
      title: "Карпатський Будинок",
      price: 3000,
      minNights: 2,
      maxGuests: 4,
      checkOutTime: "11:30",
      timezone: "Europe/Kyiv",
      isDemo: false,
      blockedDates: ["2027-09-01"],
    });

    setAuthVerifierForTests(async (token) => {
      if (token === "guest-1-jwt") {
        return {
          uid: "u-guest-1",
          email: "guest1@rovvela.test",
          emailVerified: true,
          isAdmin: false,
          role: "traveler",
        };
      }
      if (token === "guest-2-jwt") {
        return {
          uid: "u-guest-2",
          email: "guest2@rovvela.test",
          emailVerified: true,
          isAdmin: false,
          role: "traveler",
        };
      }
      return null;
    });

    // Unauthenticated call must fail with 401
    const unauthRes = await handleCommercialApi(
      new Request("https://rovvela.app/api/bookings/instant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          listingId: "lst-race-1",
          from: "2027-09-10",
          to: "2027-09-13",
          guests: 2,
        }),
      }),
    );
    expect(unauthRes.status).toBe(401);

    // Fire two concurrent overlapping Instant Booking requests simultaneously
    const req1 = handleCommercialApi(
      new Request("https://rovvela.app/api/bookings/instant", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: "Bearer guest-1-jwt",
        },
        body: JSON.stringify({
          listingId: "lst-race-1",
          from: "2027-09-10",
          to: "2027-09-13",
          guests: 2,
          paymentMethod: "cash",
        }),
      }),
    );
    const req2 = handleCommercialApi(
      new Request("https://rovvela.app/api/bookings/instant", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: "Bearer guest-2-jwt",
        },
        body: JSON.stringify({
          listingId: "lst-race-1",
          from: "2027-09-11",
          to: "2027-09-14",
          guests: 2,
          paymentMethod: "cash",
        }),
      }),
    );

    const [res1, res2] = await Promise.all([req1, req2]);
    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const winnerBody = (await (res1.status === 201 ? res1 : res2).json()) as {
      ok: boolean;
      booking: { id: string; status: string; checkoutAt: string };
    };
    const loserBody = (await (res1.status === 409 ? res1 : res2).json()) as {
      conflict: boolean;
      error: string;
    };

    expect(winnerBody.ok).toBe(true);
    expect(winnerBody.booking.status).toBe("confirmed");
    expect(loserBody.conflict).toBe(true);
    expect(loserBody.error).toContain("Ці дати вже зайняті");

    const mem = getInstantBookingMemoryStateForTests();
    expect(mem.bookings.size).toBe(1);
    expect(mem.notifications).toHaveLength(2);
  });

  it("Scenario 6 & 7: Timezone-aware check-out time prevents premature completion and auto-completes 1 min after checkout into History with review unlocked", async () => {
    // Verify DST winter (+02:00) and summer (+03:00) calculation for Europe/Kyiv
    expect(computeCheckoutTimestampIso("2027-01-15", "12:00", "Europe/Kyiv")).toBe(
      "2027-01-15T10:00:00.000Z",
    );
    expect(computeCheckoutTimestampIso("2027-07-15", "12:00", "Europe/Kyiv")).toBe(
      "2027-07-15T09:00:00.000Z",
    );

    const bookingId = createBooking("lst-instant-1", "2027-07-13", "2027-07-15", 2);
    const created = getState().bookings.find((b) => b.id === bookingId)!;

    // 1 minute BEFORE checkout (11:59 Kyiv = 08:59 UTC)
    const oneMinBefore = "2027-07-15T08:59:00.000Z";
    expect(hasCheckoutTimePassed(created, oneMinBefore)).toBe(false);
    const beforeRun = runStayAndCommissionAutomation(oneMinBefore);
    expect(beforeRun.autoCompletedStays).toBe(0);
    expect(beforeRun.commissionsAccrued).toBe(0);
    expect(getState().bookings.find((b) => b.id === bookingId)?.status).toBe("confirmed");
    expect(getState().commissionEntries).toHaveLength(0);

    // 1 minute AFTER checkout (12:01 Kyiv = 09:01 UTC):
    // Event A auto-completes stay & unlocks review; Event B does NOT accrue commission until actual stay is verified!
    const oneMinAfter = "2027-07-15T09:01:00.000Z";
    expect(hasCheckoutTimePassed(created, oneMinAfter)).toBe(true);
    const afterRun = runStayAndCommissionAutomation(oneMinAfter);
    expect(afterRun.autoCompletedStays).toBe(1);
    expect(afterRun.commissionsAccrued).toBe(0);
    expect(afterRun.skippedUnverified).toBe(1);

    const afterState = getState();
    const completed = afterState.bookings.find((b) => b.id === bookingId)!;
    expect(completed.status).toBe("completed");
    expect(completed.autoCompletedAt).toBeTruthy();
    expect(completed.completedAt).toBeTruthy();
    expect(completed.stayVerifiedAt).toBeUndefined();
    expect(afterState.commissionEntries).toHaveLength(0);

    // Both Traveler & Host received completion notification
    const guestDone = afterState.notifications.find(
      (n) =>
        n.userId === "u-guest-instant" &&
        n.bookingId === bookingId &&
        n.event === "booking_completed",
    );
    const hostDone = afterState.notifications.find(
      (n) =>
        n.userId === "u-host-instant" &&
        n.bookingId === bookingId &&
        n.event === "booking_completed",
    );
    expect(guestDone).toBeDefined();
    expect(hostDone).toBeDefined();
    // Guest completion notification never mentions commission
    expect(guestDone?.body.toLowerCase()).not.toContain("коміс");

    // Completed booking renders in History with Leave Review unlocked for Traveler and ZERO commission shown
    const { unmount } = await renderWithRouter(
      <BookingDetailView
        booking={completed}
        listing={afterState.listings[0]}
        host={afterState.users[0]}
        traveler={afterState.users[1]}
        viewerRole="traveler"
        commissionEntry={afterState.commissionEntries?.[0]}
        onLeaveReview={() => {}}
      />,
    );
    expect(await screen.findByRole("button", { name: /Залишити відгук/i })).toBeInTheDocument();
    expect(screen.queryByTestId(`booking-commission-card-${completed.id}`)).not.toBeInTheDocument();
    expect(document.body.textContent?.toLowerCase()).not.toContain("комісія rovvela");
    unmount();
  });

  it("Scenario 8: Headless server cron GET /api/automation/run completes ended stays without open browser and is idempotent", async () => {
    registerInstantBookingListingForTests({
      listingId: "lst-cron-1",
      hostId: "u-host-instant",
      title: "Лофт у Львові",
      price: 2000,
      minNights: 2,
      maxGuests: 3,
      checkOutTime: "12:00",
      timezone: "Europe/Kyiv",
      isDemo: false,
    });
    setAuthVerifierForTests(async (token) =>
      token === "guest-cron-jwt"
        ? {
            uid: "u-guest-cron",
            email: "guest.cron@rovvela.test",
            emailVerified: true,
            isAdmin: false,
            role: "traveler",
          }
        : null,
    );

    const createRes = await handleCommercialApi(
      new Request("https://rovvela.app/api/bookings/instant", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: "Bearer guest-cron-jwt",
        },
        body: JSON.stringify({
          listingId: "lst-cron-1",
          from: "2027-06-01",
          to: "2027-06-03",
          guests: 2,
        }),
      }),
    );
    expect(createRes.status).toBe(201);

    // Unauthorized cron call rejected
    const unauthCron = await handleCommercialApi(
      new Request("https://rovvela.app/api/automation/run", { method: "GET" }),
    );
    expect([401, 403]).toContain(unauthCron.status);

    // Headless cron BEFORE checkout (11:59 Kyiv = 08:59 UTC) -> 0 completed
    const earlyCron = await handleCommercialApi(
      new Request(
        "https://rovvela.app/api/automation/run?referenceNow=2027-06-03T08:59:00.000Z",
        {
          method: "GET",
          headers: { authorization: "Bearer test-instant-cron-secret" },
        },
      ),
    );
    expect(earlyCron.status).toBe(200);
    const earlyJson = (await earlyCron.json()) as {
      result: { autoCompletedStays: number; commissionsAccrued: number };
    };
    expect(earlyJson.result.autoCompletedStays).toBe(0);
    expect(earlyJson.result.commissionsAccrued).toBe(0);

    // Headless cron AFTER checkout (missed exact minute — catch-up 2 hours later):
    // Event A completes stay, Event B skips unverified stay (0 commissions accrued purely from elapsed checkout!)
    const catchupCron = await handleCommercialApi(
      new Request(
        "https://rovvela.app/api/automation/run?referenceNow=2027-06-03T11:00:00.000Z",
        {
          method: "GET",
          headers: { authorization: "Bearer test-instant-cron-secret" },
        },
      ),
    );
    expect(catchupCron.status).toBe(200);
    const catchupJson = (await catchupCron.json()) as {
      result: { autoCompletedStays: number; commissionsAccrued: number; skippedUnverified: number };
    };
    expect(catchupJson.result.autoCompletedStays).toBe(1);
    expect(catchupJson.result.commissionsAccrued).toBe(0);
    expect(catchupJson.result.skippedUnverified).toBe(1);

    const createdPayload = (await createRes.json()) as { booking: { id: string } };
    // Event B: Once actual stay is explicitly verified, next Cron run accrues strictly ONE commission!
    expect(verifyStayInMemoryForTests(createdPayload.booking.id, "host")).toBe(true);

    const verifiedCron = await handleCommercialApi(
      new Request(
        "https://rovvela.app/api/automation/run?referenceNow=2027-06-03T11:30:00.000Z",
        {
          method: "GET",
          headers: { authorization: "Bearer test-instant-cron-secret" },
        },
      ),
    );
    expect(verifiedCron.status).toBe(200);
    const verifiedJson = (await verifiedCron.json()) as {
      result: { autoCompletedStays: number; commissionsAccrued: number };
    };
    expect(verifiedJson.result.autoCompletedStays).toBe(0);
    expect(verifiedJson.result.commissionsAccrued).toBe(1);

    // Repeat cron run -> strictly idempotent (0 new completions, 0 duplicate commissions)
    const repeatCron = await handleCommercialApi(
      new Request(
        "https://rovvela.app/api/automation/run?referenceNow=2027-06-03T12:00:00.000Z",
        {
          method: "GET",
          headers: { authorization: "Bearer test-instant-cron-secret" },
        },
      ),
    );
    expect(repeatCron.status).toBe(200);
    const repeatJson = (await repeatCron.json()) as {
      result: { autoCompletedStays: number; commissionsAccrued: number };
    };
    expect(repeatJson.result.autoCompletedStays).toBe(0);
    expect(repeatJson.result.commissionsAccrued).toBe(0);

    const mem = getInstantBookingMemoryStateForTests();
    const firstBooking = Array.from(mem.bookings.values())[0];
    expect(firstBooking?.status).toBe("completed");
    expect(mem.commissions.size).toBe(1);
  });

  it("Scenario 9: Cancelled booking releases calendar dates immediately and NEVER auto-completes or accrues commission", async () => {
    const bookingId = createBooking("lst-instant-1", "2027-07-20", "2027-07-23", 2);
    setBookingStatus(bookingId, "cancelled");

    const afterCancel = getState();
    expect(afterCancel.bookings.find((b) => b.id === bookingId)?.status).toBe("cancelled");

    // Dates immediately released for another guest
    const bookedDates = getBookedDatesForListing(
      "lst-instant-1",
      getLockedBookingsForAvailability("lst-instant-1", afterCancel.bookings).map((b, idx) => ({
        ...b,
        id: `lock-${idx}`,
      })),
    );
    expect(bookedDates.dates.has("2027-07-20")).toBe(false);
    expect(bookedDates.dates.has("2027-07-21")).toBe(false);

    // Running automation well after checkout does NOT complete or accrue commission
    const run = runStayAndCommissionAutomation("2027-07-25T15:00:00.000Z");
    expect(run.autoCompletedStays).toBe(0);
    expect(run.commissionsAccrued).toBe(0);
    expect(getState().bookings.find((b) => b.id === bookingId)?.status).toBe("cancelled");
    expect(getState().commissionEntries).toHaveLength(0);

    // Server memory parity check for cancelled booking
    registerInstantBookingListingForTests({
      listingId: "lst-cancel-srv",
      hostId: "u-host-instant",
      title: "Будиночок біля озера",
      price: 2200,
      minNights: 2,
      maxGuests: 4,
      checkOutTime: "12:00",
      timezone: "Europe/Kyiv",
      isDemo: false,
    });
    setAuthVerifierForTests(async () => ({
      uid: "u-guest-cancel",
      email: "guest.cancel@rovvela.test",
      emailVerified: true,
      isAdmin: false,
      role: "traveler",
    }));
    const res = await handleCommercialApi(
      new Request("https://rovvela.app/api/bookings/instant", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: "Bearer ok" },
        body: JSON.stringify({
          listingId: "lst-cancel-srv",
          from: "2027-06-10",
          to: "2027-06-12",
          guests: 2,
        }),
      }),
    );
    const created = (await res.json()) as { booking: { id: string } };
    expect(cancelInstantBookingInMemoryForTests(created.booking.id)).toBe(true);

    const cronRes = await handleCommercialApi(
      new Request(
        "https://rovvela.app/api/automation/run?referenceNow=2027-06-13T12:00:00.000Z",
        {
          method: "GET",
          headers: { authorization: "Bearer test-instant-cron-secret" },
        },
      ),
    );
    const cronJson = (await cronRes.json()) as {
      result: { autoCompletedStays: number; commissionsAccrued: number };
    };
    expect(cronJson.result.autoCompletedStays).toBe(0);
    expect(cronJson.result.commissionsAccrued).toBe(0);
  });

  it("Scenario 10: Reported issue / open dispute blocks automatic completion and automatic commission accrual", async () => {
    const bookingId = createBooking("lst-instant-1", "2027-07-01", "2027-07-03", 2);
    openBookingDispute(bookingId, "stay", "Гость повідомив про проблему із заселенням");

    const run = runStayAndCommissionAutomation("2027-07-05T15:00:00.000Z");
    expect(run.autoCompletedStays).toBe(0);
    expect(run.commissionsAccrued).toBe(0);

    const disputed = getState().bookings.find((b) => b.id === bookingId)!;
    expect(disputed.status).toBe("needs_review");
    expect(getState().commissionEntries).toHaveLength(0);

    // Server parity check
    registerInstantBookingListingForTests({
      listingId: "lst-dispute-srv",
      hostId: "u-host-instant",
      title: "Котедж з каміном",
      price: 2600,
      minNights: 2,
      maxGuests: 4,
      checkOutTime: "12:00",
      timezone: "Europe/Kyiv",
      isDemo: false,
    });
    setAuthVerifierForTests(async () => ({
      uid: "u-guest-dispute",
      email: "guest.dispute@rovvela.test",
      emailVerified: true,
      isAdmin: false,
      role: "traveler",
    }));
    const res = await handleCommercialApi(
      new Request("https://rovvela.app/api/bookings/instant", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: "Bearer ok" },
        body: JSON.stringify({
          listingId: "lst-dispute-srv",
          from: "2027-06-15",
          to: "2027-06-17",
          guests: 2,
        }),
      }),
    );
    const created = (await res.json()) as { booking: { id: string } };
    expect(openDisputeInMemoryForTests(created.booking.id, "Проблема із заселенням")).toBe(true);

    const cronRes = await handleCommercialApi(
      new Request(
        "https://rovvela.app/api/automation/run?referenceNow=2027-06-19T12:00:00.000Z",
        {
          method: "GET",
          headers: { authorization: "Bearer test-instant-cron-secret" },
        },
      ),
    );
    const cronJson = (await cronRes.json()) as {
      result: { autoCompletedStays: number; commissionsAccrued: number };
    };
    expect(cronJson.result.autoCompletedStays).toBe(0);
    expect(cronJson.result.commissionsAccrued).toBe(0);
  });

  it("Scenario 11: Commission accrues strictly once per completed real stay; never for no_show, rejected, demo, or test bookings", () => {
    const realId = createBooking("lst-instant-1", "2027-07-01", "2027-07-03", 2);

    // Add a demo listing + demo booking, a test booking, a no_show booking, and a rejected booking
    setState((s) => ({
      ...s,
      listings: [
        ...s.listings,
        {
          ...s.listings[0]!,
          id: "lst-demo-zero",
          title: "Демо-об'єкт",
          isDemo: true,
          status: "demo",
        },
      ],
      bookings: [
        ...s.bookings,
        {
          id: "bk-demo-1",
          listingId: "lst-demo-zero",
          travelerId: "u-guest-instant",
          hostId: "u-host-instant",
          from: "2027-07-01",
          to: "2027-07-03",
          nights: 2,
          guests: 2,
          total: 4000,
          commission: 400,
          status: "confirmed",
          checkOutTime: "12:00",
          timezone: "Europe/Kyiv",
          checkoutAt: "2027-07-03T09:00:00.000Z",
          createdAt: "2027-06-01",
        },
        {
          id: "bk-test-1",
          listingId: "lst-instant-1",
          travelerId: "u-guest-instant",
          hostId: "u-host-instant",
          from: "2027-06-01",
          to: "2027-06-03",
          nights: 2,
          guests: 2,
          total: 4000,
          commission: 400,
          status: "confirmed",
          isTest: true,
          checkOutTime: "12:00",
          timezone: "Europe/Kyiv",
          checkoutAt: "2027-06-03T09:00:00.000Z",
          createdAt: "2027-05-01",
        },
        {
          id: "bk-noshow-1",
          listingId: "lst-instant-1",
          travelerId: "u-guest-instant",
          hostId: "u-host-instant",
          from: "2027-05-01",
          to: "2027-05-03",
          nights: 2,
          guests: 2,
          total: 5000,
          commission: 500,
          status: "no_show",
          checkoutAt: "2027-05-03T09:00:00.000Z",
          createdAt: "2027-04-01",
        },
        {
          id: "bk-rejected-1",
          listingId: "lst-instant-1",
          travelerId: "u-guest-instant",
          hostId: "u-host-instant",
          from: "2027-04-01",
          to: "2027-04-03",
          nights: 2,
          guests: 2,
          total: 5000,
          commission: 500,
          status: "rejected",
          checkoutAt: "2027-04-03T09:00:00.000Z",
          createdAt: "2027-03-01",
        },
      ],
    }));

    // Run automation 2 times BEFORE stay verification -> auto-completes real stay, ZERO commissions accrued yet!
    runStayAndCommissionAutomation("2027-07-04T12:00:00.000Z");
    runStayAndCommissionAutomation("2027-07-04T13:00:00.000Z");
    expect(getState().bookings.find((b) => b.id === realId)?.status).toBe("completed");
    expect(getState().commissionEntries ?? []).toHaveLength(0);

    // Verify ONLY the real stay as host -> strictly ONE commission; demo/test/no_show/rejected NEVER accrue
    loginAs(getState().users[0]!); // host
    submitStayConfirmation(realId, "host", "confirmed", { referenceDate: "2027-07-04" });
    runStayAndCommissionAutomation("2027-07-04T14:00:00.000Z");

    const finalState = getState();
    const entries = finalState.commissionEntries ?? [];
    expect(entries).toHaveLength(1);
    expect(entries[0]?.bookingId).toBe(realId);
    expect(entries[0]?.commissionAmount).toBeGreaterThan(0);
  });

  it("Scenario 12: UI removes legacy Accept/Reject and manual Stay-Confirmation buttons while keeping legacy historical bookings readable", async () => {
    const legacyHistoricalBookings: Booking[] = [
      {
        id: "bk-active-now",
        listingId: "lst-instant-1",
        travelerId: "u-guest-instant",
        hostId: "u-host-instant",
        from: "2027-07-10",
        to: "2027-07-12",
        nights: 2,
        guests: 2,
        total: 5000,
        commission: 500,
        status: "confirmed",
        checkOutTime: "12:00",
        timezone: "Europe/Kyiv",
        checkoutAt: "2027-07-12T09:00:00.000Z",
        createdAt: "2027-06-01",
      },
      {
        id: "bk-legacy-pending",
        listingId: "lst-instant-1",
        travelerId: "u-guest-instant",
        hostId: "u-host-instant",
        from: "2025-11-01",
        to: "2025-11-03",
        nights: 2,
        guests: 2,
        total: 4000,
        commission: 400,
        status: "pending",
        createdAt: "2025-10-01",
      },
      {
        id: "bk-legacy-rejected",
        listingId: "lst-instant-1",
        travelerId: "u-guest-instant",
        hostId: "u-host-instant",
        from: "2025-10-01",
        to: "2025-10-03",
        nights: 2,
        guests: 2,
        total: 4000,
        commission: 400,
        status: "rejected",
        createdAt: "2025-09-01",
      },
      {
        id: "bk-legacy-noshow",
        listingId: "lst-instant-1",
        travelerId: "u-guest-instant",
        hostId: "u-host-instant",
        from: "2025-09-01",
        to: "2025-09-03",
        nights: 2,
        guests: 2,
        total: 4000,
        commission: 400,
        status: "no_show",
        createdAt: "2025-08-01",
      },
    ];

    setState((s) => ({ ...s, bookings: legacyHistoricalBookings }));
    const state = getState();
    loginAs(state.users[0]!); // host

    // Render HostBookingsPage: historical records visible, ZERO legacy buttons
    const { unmount } = await renderWithRouter(<HostBookingsPage />);

    expect(await screen.findByText(/bk-active-now/i)).toBeInTheDocument();
    expect(screen.getByText(/bk-legacy-pending/i)).toBeInTheDocument();
    expect(screen.getByText(/bk-legacy-rejected/i)).toBeInTheDocument();
    expect(screen.getByText(/bk-legacy-noshow/i)).toBeInTheDocument();

    expect(screen.queryByTestId("host-accept-request")).not.toBeInTheDocument();
    expect(screen.queryByTestId("host-reject-request")).not.toBeInTheDocument();
    expect(screen.queryByTestId("host-stay-happened-btn")).not.toBeInTheDocument();
    expect(screen.queryByTestId("host-stay-not-happened-btn")).not.toBeInTheDocument();
    unmount();

    // Render BookingDetailView for host on an active stay: automatic completion note present, ZERO manual approval/stay-confirm buttons
    await renderWithRouter(
      <BookingDetailView
        booking={legacyHistoricalBookings[0]!}
        listing={state.listings[0]}
        host={state.users[0]}
        traveler={state.users[1]}
        viewerRole="host"
        onReportIssue={() => {}}
      />,
    );

    expect(await screen.findByText(/Автоматичне завершення проживання/i)).toBeInTheDocument();
    expect(screen.queryByTestId("host-accept-request")).not.toBeInTheDocument();
    expect(screen.queryByTestId("host-reject-request")).not.toBeInTheDocument();
    expect(screen.queryByTestId("host-stay-happened-btn")).not.toBeInTheDocument();
    expect(screen.queryByTestId("host-stay-not-happened-btn")).not.toBeInTheDocument();
    expect(screen.getByTestId("booking-report-issue-btn-bk-active-now")).toBeInTheDocument();
  });

  it("Scenario 13 (Security Audit): Migration 0019 SQL enforces service_role-only grants, search_path, real schema names, anti-future-time, checkout_at recalc trigger, p_is_test RBAC, and verified-stay commissions", () => {
    const sqlPath = resolve(
      process.cwd(),
      "supabase/migrations/202604190019_instant_booking_and_auto_completion.sql",
    );
    const sql = readFileSync(sqlPath, "utf8");
    const nonCommentSql = sql
      .split("\n")
      .filter((line) => !line.trim().startsWith("--"))
      .join("\n");

    // 0. CRITICAL: Zero current_user / session_user checks inside SECURITY DEFINER functions
    expect(nonCommentSql).not.toMatch(/\bcurrent_user\b/i);
    expect(nonCommentSql).not.toMatch(/\bsession_user\b/i);

    // 1. Service SQL functions strictly revoked from PUBLIC/anon/authenticated and granted ONLY to service_role
    for (const fnSig of [
      "public.accrue_commission_for_booking_internal(public.bookings, numeric)",
      "public.auto_complete_ended_stays_atomic(timestamptz)",
      "public.accrue_commissions_for_completed_stays_atomic(timestamptz)",
      "public.run_stay_and_commission_automation(date, timestamptz)",
    ]) {
      expect(sql).toContain(`revoke all on function ${fnSig} from public, anon, authenticated;`);
      expect(sql).toContain(`grant execute on function ${fnSig} to service_role;`);
    }
    // Drops insecure legacy 1-arg overload & mismatched internal overload
    expect(sql).toContain("drop function if exists public.run_stay_and_commission_automation(date);");
    expect(sql).toContain(
      "drop function if exists public.accrue_commission_for_booking_internal(public.bookings, timestamptz);",
    );

    // 2. Every function pins search_path = public & service functions enforce strict auth.role() = 'service_role'
    const fnCount = (nonCommentSql.match(/create or replace function /gi) || []).length;
    const searchPathCount = (nonCommentSql.match(/set search_path = public/gi) || []).length;
    expect(fnCount).toBeGreaterThanOrEqual(24);
    expect(searchPathCount).toBe(fnCount);
    expect(sql).toContain("AUTOMATION_FORBIDDEN");
    expect(sql).toContain("INTERNAL_RPC_FORBIDDEN");
    expect(sql).toContain("FUTURE_REFERENCE_TIME_FORBIDDEN");
    expect(sql).toContain("pg_try_advisory_xact_lock");

    // 3. Schema fidelity: zero references to non-existent legacy typos
    expect(sql).not.toMatch(/\bpublic\.app_settings\b/);
    expect(sql).not.toMatch(/\bpublic\.ical_blocks\b/);
    expect(sql).not.toMatch(/\bauth_uid\s*=\s*v_auth_uid\b/);
    expect(sql).not.toMatch(/\baccrued_at\b/);
    expect(sql).toContain("public.platform_settings");
    expect(sql).toContain("public.listing_calendar_blocks");
    expect(sql).toContain("public.seasonal_prices");
    expect(sql).toContain("auth_user_id");
    expect(sql).toContain("total_amount");
    expect(sql).toContain("commission_amount");
    expect(sql).toContain("check_out_time");

    // 4. checkout_at ALWAYS recalculated server-side (even if checkout_at itself is tampered on UPDATE)
    expect(sql).toContain("new.check_out is distinct from old.check_out");
    expect(sql).toContain("new.check_out_time is distinct from old.check_out_time");
    expect(sql).toContain("new.timezone is distinct from old.timezone");
    expect(sql).toContain("new.checkout_at is distinct from old.checkout_at");

    // 4b. Direct client UPDATE tamper protection covers ALL critical financial, schedule & verification columns
    for (const protectedCol of [
      "new.checkout_at is distinct from old.checkout_at",
      "new.completed_at is distinct from old.completed_at",
      "new.auto_completed_at is distinct from old.auto_completed_at",
      "new.host_stay_confirmation is distinct from old.host_stay_confirmation",
      "new.host_stay_confirmed_at is distinct from old.host_stay_confirmed_at",
      "new.stay_verified_at is distinct from old.stay_verified_at",
      "new.stay_verified_by is distinct from old.stay_verified_by",
      "new.commission_eligible is distinct from old.commission_eligible",
      "new.mutual_checkin_confirmed_at is distinct from old.mutual_checkin_confirmed_at",
      "new.total_amount is distinct from old.total_amount",
      "new.actual_total_amount is distinct from old.actual_total_amount",
      "new.commission_pct is distinct from old.commission_pct",
      "new.commission_amount is distinct from old.commission_amount",
      "new.provider_fee_pct is distinct from old.provider_fee_pct",
      "new.provider_fee is distinct from old.provider_fee",
      "new.net_platform_revenue is distinct from old.net_platform_revenue",
      "new.payment_status is distinct from old.payment_status",
      "new.refund_amount is distinct from old.refund_amount",
      "new.dispute_resolved_by is distinct from old.dispute_resolved_by",
      "new.dispute_resolved_at is distinct from old.dispute_resolved_at",
      "new.dispute_resolution is distinct from old.dispute_resolution",
      "new.is_test is distinct from old.is_test",
      "new.is_demo is distinct from old.is_demo",
    ]) {
      expect(sql).toContain(protectedCol);
    }

    // 5. Fail-closed test_mode_enabled default (FALSE, never TRUE) + strict p_is_test RBAC
    expect(nonCommentSql).not.toMatch(/coalesce\([^)]*test_mode_enabled[^)]*,\s*true\)/i);
    expect(sql).toContain("coalesce(v_settings.test_mode_enabled, false) = true");
    expect(sql).toContain("create or replace function public.is_test_mode_enabled()");
    expect(sql).toContain("v_profile.role = 'admin' or coalesce(v_profile.is_tester, false) = true");
    expect(sql).toContain("status in ('pending', 'awaiting_payment')");
    expect(sql).toContain("expires_at is null or expires_at > now()");

    // 6. Event B verified-stay proof required before commission accrual
    expect(sql).toContain("p_booking.stay_verified_at is not null");
    expect(sql).toContain("p_booking.host_stay_confirmation = 'confirmed'");
    expect(sql).toContain("p_booking.host_payment_status = 'owner_confirmed'");
    expect(sql).toContain("p_booking.mutual_checkin_confirmed_at is not null");
    expect(sql).toContain("if p_booking.commission_eligible = false then");

    // 7. Dispute resolution & inherited admin financial RPCs strictly require service_role or active is_admin()
    for (const remediatedFn of [
      "public.resolve_booking_dispute_atomic",
      "public.confirm_booking_payment_atomic",
      "public.cleanup_test_data_atomic",
      "public.record_commission_payment_atomic",
      "public.adjust_commission_entry_atomic",
      "public.set_host_commission_override_atomic",
      "public.set_host_booking_restriction_atomic",
      "public.approve_commission_payment_batch_atomic",
      "public.reject_commission_payment_batch_atomic",
      "public.trg_commission_batches_protect_history",
      "public.trg_commission_batch_items_protect_history",
      "public.trg_listings_preserve_owner",
    ]) {
      expect(sql).toContain(`create or replace function ${remediatedFn}`);
    }
  });

  it("Scenario 14 (Security): Regular users CANNOT pass isTest=true to bypass calendar; authorized admin/tester test bookings never block live calendar or accrue commissions", async () => {
    registerInstantBookingListingForTests({
      listingId: "lst-test-rbac",
      hostId: "u-host-instant",
      title: "Шале у Карпатах",
      price: 2500,
      minNights: 2,
      maxGuests: 4,
      checkOutTime: "12:00",
      timezone: "Europe/Kyiv",
      blockedDates: ["2027-08-10", "2027-08-11"],
      isDemo: false,
    });

    setAuthVerifierForTests(async (token) => {
      if (token === "regular-user-jwt") {
        return {
          uid: "u-guest-regular",
          email: "regular@rovvela.test",
          emailVerified: true,
          isAdmin: false,
          isTester: false,
          role: "traveler",
        };
      }
      if (token === "tester-jwt") {
        return {
          uid: "u-tester-ok",
          email: "tester@rovvela.test",
          emailVerified: true,
          isAdmin: false,
          isTester: true,
          role: "traveler",
        };
      }
      return null;
    });

    // Regular user attempting isTest: true -> strictly HTTP 403
    const attackRes = await handleCommercialApi(
      new Request("https://rovvela.app/api/bookings/instant", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: "Bearer regular-user-jwt",
        },
        body: JSON.stringify({
          listingId: "lst-test-rbac",
          from: "2027-08-10",
          to: "2027-08-12",
          guests: 2,
          isTest: true,
        }),
      }),
    );
    expect(attackRes.status).toBe(403);

    // Same protection in client store for regular traveler
    expect(() =>
      createBooking("lst-instant-1", "2027-08-10", "2027-08-12", 2, { isTest: true }),
    ).toThrow(/TEST MODE/i);

    // Approved tester CAN create test booking; it does NOT lock live calendar and NEVER creates commission
    const testerRes = await handleCommercialApi(
      new Request("https://rovvela.app/api/bookings/instant", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: "Bearer tester-jwt",
        },
        body: JSON.stringify({
          listingId: "lst-test-rbac",
          from: "2027-08-15",
          to: "2027-08-17",
          guests: 2,
          isTest: true,
        }),
      }),
    );
    expect(testerRes.status).toBe(201);
    const testerJson = (await testerRes.json()) as { booking: { id: string; isTest?: boolean } };
    expect(testerJson.booking.isTest).toBe(true);

    // Live calendar remains completely unblocked for a real user on those same dates!
    const liveRes = await handleCommercialApi(
      new Request("https://rovvela.app/api/bookings/instant", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: "Bearer regular-user-jwt",
        },
        body: JSON.stringify({
          listingId: "lst-test-rbac",
          from: "2027-08-15",
          to: "2027-08-17",
          guests: 2,
        }),
      }),
    );
    expect(liveRes.status).toBe(201);

    // Even if test booking is verified, Cron NEVER creates a commission for it
    verifyStayInMemoryForTests(testerJson.booking.id, "host");
    await handleCommercialApi(
      new Request(
        "https://rovvela.app/api/automation/run?referenceNow=2027-08-18T12:00:00.000Z",
        {
          method: "GET",
          headers: { authorization: "Bearer test-instant-cron-secret" },
        },
      ),
    );
    expect(getInstantBookingMemoryStateForTests().commissions.has(testerJson.booking.id)).toBe(false);
  });

  it("Scenario 15: Legacy unexpired pending/awaiting_payment bookings block overlapping dates, while expired pending, cancelled, rejected, no_show, and completed never block", async () => {
    registerInstantBookingListingForTests({
      listingId: "lst-legacy-overlap",
      hostId: "u-host-instant",
      title: "Будинок у Славському",
      price: 2000,
      minNights: 2,
      maxGuests: 4,
      checkOutTime: "12:00",
      timezone: "Europe/Kyiv",
      isDemo: false,
    });
    setAuthVerifierForTests(async () => ({
      uid: "u-guest-overlap",
      email: "guest.overlap@rovvela.test",
      emailVerified: true,
      isAdmin: false,
      role: "traveler",
    }));

    const futureExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const pastExpiry = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    // Unexpired legacy pending booking on 2027-09-10..2027-09-13 -> MUST block overlap!
    seedLegacyBookingInMemoryForTests({
      id: "bk-legacy-pend-active",
      listingId: "lst-legacy-overlap",
      travelerId: "u-old-guest",
      travelerUid: "u-old-guest",
      hostId: "u-host-instant",
      hostUid: "u-host-instant",
      from: "2027-09-10",
      to: "2027-09-13",
      checkOutTime: "12:00",
      timezone: "Europe/Kyiv",
      checkoutAt: "2027-09-13T09:00:00.000Z",
      guests: 2,
      nights: 3,
      total: 6000,
      commission: 600,
      commissionPct: 10,
      currency: "UAH",
      status: "pending",
      expiresAt: futureExpiry,
      createdAt: "2027-09-01T10:00:00.000Z",
    });

    // Expired pending + cancelled + rejected + no_show on 2027-09-20..2027-09-23 -> MUST NOT block!
    for (const [id, status, expiresAt] of [
      ["bk-legacy-pend-exp", "pending", pastExpiry],
      ["bk-legacy-canc", "cancelled", undefined],
      ["bk-legacy-rej", "rejected", undefined],
      ["bk-legacy-ns", "no_show", undefined],
    ] as const) {
      seedLegacyBookingInMemoryForTests({
        id,
        listingId: "lst-legacy-overlap",
        travelerId: "u-old-guest",
        travelerUid: "u-old-guest",
        hostId: "u-host-instant",
        hostUid: "u-host-instant",
        from: "2027-09-20",
        to: "2027-09-23",
        checkOutTime: "12:00",
        timezone: "Europe/Kyiv",
        checkoutAt: "2027-09-23T09:00:00.000Z",
        guests: 2,
        nights: 3,
        total: 6000,
        commission: 600,
        commissionPct: 10,
        currency: "UAH",
        status,
        ...(expiresAt ? { expiresAt } : {}),
        createdAt: "2027-09-01T10:00:00.000Z",
      });
    }

    // Overlapping unexpired pending -> HTTP 409 conflict
    const overlapRes = await handleCommercialApi(
      new Request("https://rovvela.app/api/bookings/instant", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: "Bearer ok" },
        body: JSON.stringify({
          listingId: "lst-legacy-overlap",
          from: "2027-09-12",
          to: "2027-09-15",
          guests: 2,
        }),
      }),
    );
    expect(overlapRes.status).toBe(409);

    // Same-day turnover starting on legacy pending checkout day (2027-09-13) -> allowed!
    const turnoverRes = await handleCommercialApi(
      new Request("https://rovvela.app/api/bookings/instant", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: "Bearer ok" },
        body: JSON.stringify({
          listingId: "lst-legacy-overlap",
          from: "2027-09-13",
          to: "2027-09-15",
          guests: 2,
        }),
      }),
    );
    expect(turnoverRes.status).toBe(201);

    // Dates with only expired pending / cancelled / rejected / no_show -> allowed!
    const freeRes = await handleCommercialApi(
      new Request("https://rovvela.app/api/bookings/instant", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: "Bearer ok" },
        body: JSON.stringify({
          listingId: "lst-legacy-overlap",
          from: "2027-09-20",
          to: "2027-09-22",
          guests: 2,
        }),
      }),
    );
    expect(freeRes.status).toBe(201);

    // Shared bookingIssue parity check for unexpired legacy pending
    const listing = getState().listings[0]!;
    expect(
      bookingIssue(
        listing,
        [
          {
            listingId: listing.id,
            status: "pending",
            from: "2027-09-10",
            to: "2027-09-13",
            expiresAt: futureExpiry,
          },
        ],
        "2027-09-11",
        "2027-09-14",
        2,
      ),
    ).toMatch(/зайняті/i);
  });

  it("Scenario 16: checkout_at automatically recalculates across check_out date, check_out_time, and timezone/DST updates", () => {
    // Winter in Europe/Kyiv (EET = UTC+2): 2027-01-15 12:00 -> 10:00Z
    const initial = recalculateBookingCheckoutTiming({
      to: "2027-01-15",
      checkOutTime: "12:00",
      timezone: "Europe/Kyiv",
    });
    expect(initial.checkoutAt).toBe("2027-01-15T10:00:00.000Z");

    // Change check-out time to 14:30 -> 12:30Z
    const timeChanged = recalculateBookingCheckoutTiming(initial, { checkOutTime: "14:30" });
    expect(timeChanged.checkoutAt).toBe("2027-01-15T12:30:00.000Z");

    // Move check-out date into Summer DST (EEST = UTC+3): 2027-07-15 14:30 -> 11:30Z
    const dstChanged = recalculateBookingCheckoutTiming(timeChanged, { to: "2027-07-15" });
    expect(dstChanged.checkoutAt).toBe("2027-07-15T11:30:00.000Z");

    // Change timezone to Europe/Warsaw (CEST = UTC+2 in summer): 2027-07-15 14:30 -> 12:30Z
    const tzChanged = recalculateBookingCheckoutTiming(dstChanged, { timezone: "Europe/Warsaw" });
    expect(tzChanged.checkoutAt).toBe("2027-07-15T12:30:00.000Z");

    // Memory helper parity check
    seedLegacyBookingInMemoryForTests({
      id: "bk-tz-recalc",
      listingId: "lst-instant-1",
      travelerId: "u-guest-instant",
      travelerUid: "u-guest-instant",
      hostId: "u-host-instant",
      hostUid: "u-host-instant",
      from: "2027-01-10",
      to: "2027-01-15",
      checkOutTime: "12:00",
      timezone: "Europe/Kyiv",
      checkoutAt: "2027-01-15T10:00:00.000Z",
      guests: 2,
      nights: 5,
      total: 10000,
      commission: 1000,
      commissionPct: 10,
      currency: "UAH",
      status: "confirmed",
      createdAt: "2027-01-01T10:00:00.000Z",
    });
    expect(
      updateCheckoutTimingInMemoryForTests("bk-tz-recalc", {
        to: "2027-07-15",
        checkOutTime: "11:00",
      }),
    ).toBe("2027-07-15T08:00:00.000Z");
  });

  it("Scenario 17 (Event A vs Event B): Auto-completed unverified stay allows host No-show (0 commission) or verification (1 commission); admin accrueCommission=false locks out Cron forever", () => {
    const bNoShowId = createBooking("lst-instant-1", "2027-10-01", "2027-10-03", 2);
    const bDisputeWaivedId = createBooking("lst-instant-1", "2027-10-05", "2027-10-07", 2);
    const bPaymentVerifiedId = createBooking("lst-instant-1", "2027-10-10", "2027-10-12", 2);

    // Open dispute on bDisputeWaivedId before checkout
    openBookingDispute(bDisputeWaivedId, "stay", "Спір щодо фактичного заїзду");

    // Event A after checkout for all 3 bookings
    const run1 = runStayAndCommissionAutomation("2027-10-15T15:00:00.000Z");
    expect(run1.autoCompletedStays).toBe(2); // bNoShowId + bPaymentVerifiedId
    expect(run1.commissionsAccrued).toBe(0); // ZERO commissions purely from checkout passing!
    expect(run1.skippedUnverified).toBe(2);
    expect(getState().commissionEntries ?? []).toHaveLength(0);

    // 1. Host marks auto-completed unverified bNoShowId as No-show -> status=no_show, ZERO commission even after Cron!
    loginAs(getState().users[0]!); // host
    submitStayConfirmation(bNoShowId, "host", "no_show", {
      note: "Гість не прибув",
      referenceDate: "2027-10-15",
    });
    expect(getState().bookings.find((b) => b.id === bNoShowId)?.status).toBe("no_show");
    expect(getState().bookings.find((b) => b.id === bNoShowId)?.commissionEligible).toBe(false);

    // 2. Host confirms receiving direct payment on bPaymentVerifiedId -> stay verified -> strictly ONE commission!
    updateHostPaymentStatus(bPaymentVerifiedId, "owner_confirmed", "Оплачено на місці");
    expect(
      isBookingVerifiedForCommission(
        getState().bookings.find((b) => b.id === bPaymentVerifiedId)!,
      ),
    ).toBe(true);
    expect(
      (getState().commissionEntries ?? []).filter((c) => c.bookingId === bPaymentVerifiedId),
    ).toHaveLength(1);

    // 3. Admin resolves bDisputeWaivedId as completed WITHOUT commission (accrueCommission: false) -> Cron NEVER overrides it!
    const adminUser: User = {
      ...getState().users[0]!,
      id: "u-admin-audit",
      uid: "u-admin-audit",
      role: "admin",
      email: "admin.audit@rovvela.test",
    };
    setState((s) => ({ ...s, users: [...s.users, adminUser] }));
    loginAs(adminUser);
    resolveBookingDispute(
      bDisputeWaivedId,
      "completed",
      "Спір врегульовано без нарахування комісії платформи",
      { accrueCommission: false },
    );
    expect(getState().bookings.find((b) => b.id === bDisputeWaivedId)?.commissionEligible).toBe(false);

    // Repeated Cron runs MUST NOT accrue commission for bNoShowId or bDisputeWaivedId and MUST NOT duplicate bPaymentVerifiedId
    runStayAndCommissionAutomation("2027-10-20T15:00:00.000Z");
    runStayAndCommissionAutomation("2027-10-25T15:00:00.000Z");

    const finalEntries = getState().commissionEntries ?? [];
    expect(finalEntries).toHaveLength(1);
    expect(finalEntries[0]?.bookingId).toBe(bPaymentVerifiedId);

    // Server memory parity check for no_show & dispute resolved with accrueCommission: false
    registerInstantBookingListingForTests({
      listingId: "lst-mem-evb",
      hostId: "u-host-instant",
      title: "Вілла у Буковелі",
      price: 3000,
      minNights: 2,
      maxGuests: 4,
      checkOutTime: "12:00",
      timezone: "Europe/Kyiv",
      isDemo: false,
    });
    seedLegacyBookingInMemoryForTests({
      id: "bk-mem-ns",
      listingId: "lst-mem-evb",
      travelerId: "u-g1",
      travelerUid: "u-g1",
      hostId: "u-host-instant",
      hostUid: "u-host-instant",
      from: "2027-10-01",
      to: "2027-10-03",
      checkOutTime: "12:00",
      timezone: "Europe/Kyiv",
      checkoutAt: "2027-10-03T09:00:00.000Z",
      guests: 2,
      nights: 2,
      total: 6000,
      commission: 600,
      commissionPct: 10,
      currency: "UAH",
      status: "completed",
      autoCompletedAt: "2027-10-03T10:00:00.000Z",
      createdAt: "2027-09-20T10:00:00.000Z",
    });
    expect(markNoShowInMemoryForTests("bk-mem-ns")).toBe(true);

    seedLegacyBookingInMemoryForTests({
      id: "bk-mem-disp-ok",
      listingId: "lst-mem-evb",
      travelerId: "u-g2",
      travelerUid: "u-g2",
      hostId: "u-host-instant",
      hostUid: "u-host-instant",
      from: "2027-10-04",
      to: "2027-10-06",
      checkOutTime: "12:00",
      timezone: "Europe/Kyiv",
      checkoutAt: "2027-10-06T09:00:00.000Z",
      guests: 2,
      nights: 2,
      total: 6000,
      commission: 600,
      commissionPct: 10,
      currency: "UAH",
      status: "needs_review",
      disputeOpenedAt: "2027-10-05T10:00:00.000Z",
      createdAt: "2027-09-20T10:00:00.000Z",
    });
    expect(
      resolveDisputeInMemoryForTests("bk-mem-disp-ok", {
        resolution: "Проживання підтверджено після перевірки",
        outcomeStatus: "completed",
        accrueCommission: true,
        resolvedAt: "2027-10-07T10:00:00.000Z",
      }),
    ).toBe(true);
  });

  it("Scenario 18 (Cron Security): /api/automation/run rejects future timestamps in production mode, rejects unverified-email admins, and deduplicates parallel Cron calls", async () => {
    registerInstantBookingListingForTests({
      listingId: "lst-cron-sec",
      hostId: "u-host-instant",
      title: "Лофт безпеки",
      price: 2000,
      minNights: 2,
      maxGuests: 4,
      checkOutTime: "12:00",
      timezone: "Europe/Kyiv",
      isDemo: false,
    });
    seedLegacyBookingInMemoryForTests({
      id: "bk-cron-par-1",
      listingId: "lst-cron-sec",
      travelerId: "u-g-par",
      travelerUid: "u-g-par",
      hostId: "u-host-instant",
      hostUid: "u-host-instant",
      from: "2027-11-01",
      to: "2027-11-03",
      checkOutTime: "12:00",
      timezone: "Europe/Kyiv",
      checkoutAt: "2027-11-03T10:00:00.000Z",
      guests: 2,
      nights: 2,
      total: 4000,
      commission: 400,
      commissionPct: 10,
      currency: "UAH",
      status: "confirmed",
      hostStayConfirmation: "confirmed",
      stayVerifiedAt: "2027-11-03T10:05:00.000Z",
      stayVerifiedBy: "host",
      commissionEligible: true,
      createdAt: "2027-10-20T10:00:00.000Z",
    });

    setAuthVerifierForTests(async (token) => {
      if (token === "unverified-admin-jwt") {
        return {
          uid: "u-adm-unverified",
          email: "unverified@rovvela.test",
          emailVerified: false,
          isAdmin: true,
          role: "admin",
        };
      }
      return null;
    });

    // Unverified-email admin MUST be rejected with 403
    const unverifiedRes = await handleCommercialApi(
      new Request("https://rovvela.app/api/automation/run", {
        method: "POST",
        headers: { authorization: "Bearer unverified-admin-jwt" },
      }),
    );
    expect(unverifiedRes.status).toBe(403);

    // Production future-time spoofing guard -> HTTP 400
    process.env["FORCE_PROD_AUTOMATION_TIME_GUARD"] = "1";
    try {
      const futureNowRes = await handleCommercialApi(
        new Request(
          "https://rovvela.app/api/automation/run?referenceNow=2099-01-01T12:00:00.000Z",
          {
            method: "GET",
            headers: { authorization: "Bearer test-instant-cron-secret" },
          },
        ),
      );
      expect(futureNowRes.status).toBe(400);

      const futureDateRes = await handleCommercialApi(
        new Request("https://rovvela.app/api/automation/run", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: "Bearer test-instant-cron-secret",
          },
          body: JSON.stringify({ referenceDate: "2099-01-01" }),
        }),
      );
      expect(futureDateRes.status).toBe(400);
    } finally {
      delete process.env["FORCE_PROD_AUTOMATION_TIME_GUARD"];
    }

    // Parallel Cron calls -> strictly 1 completion, 1 commission, zero duplicate notifications
    const [p1, p2, p3] = await Promise.all([
      handleCommercialApi(
        new Request(
          "https://rovvela.app/api/automation/run?referenceNow=2027-11-03T12:00:00.000Z",
          { method: "GET", headers: { authorization: "Bearer test-instant-cron-secret" } },
        ),
      ),
      handleCommercialApi(
        new Request(
          "https://rovvela.app/api/automation/run?referenceNow=2027-11-03T12:00:00.000Z",
          { method: "GET", headers: { authorization: "Bearer test-instant-cron-secret" } },
        ),
      ),
      handleCommercialApi(
        new Request(
          "https://rovvela.app/api/automation/run?referenceNow=2027-11-03T12:00:00.000Z",
          { method: "GET", headers: { authorization: "Bearer test-instant-cron-secret" } },
        ),
      ),
    ]);
    expect(p1.status).toBe(200);
    expect(p2.status).toBe(200);
    expect(p3.status).toBe(200);

    const mem = getInstantBookingMemoryStateForTests();
    expect(mem.commissions.size).toBe(1);
    const commNotifs = mem.notifications.filter(
      (n) => n.bookingId === "bk-cron-par-1" && n.event === "commission_accrued",
    );
    expect(commNotifs).toHaveLength(1);
    expect(commNotifs[0]?.role).toBe("host");
  });
});
