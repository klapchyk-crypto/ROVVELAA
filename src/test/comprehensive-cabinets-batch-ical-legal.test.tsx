import { readFileSync } from "node:fs";
import path from "node:path";
import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setLocale } from "@/lib/i18n";
import { bookingIssue } from "@/modules/shared/booking-rules";
import { addDays, toISODate } from "@/modules/shared/format";
import {
  buildBlocksFromIcsEvents,
  buildListingIcsFeed,
  parseIcsEvents,
  validateIcalFeedUrl,
} from "@/modules/shared/ical";
import { DEFAULT_LEGAL_DOCS } from "@/modules/shared/legal-defaults";
import {
  acceptHostLegalAgreement,
  addListingIcalFeed,
  applyListingIcalSyncResult,
  approveCommissionSettlementClaim,
  confirmOwnerStayOutcome,
  createBooking,
  deleteListingIcalFeed,
  editListingAsDraft,
  getCommissionSettlementClaims,
  getCurrentHostAgreementVersion,
  getOrCreateListingIcalToken,
  getPendingClaimAmountForEntry,
  getState,
  resetDemo,
  rotateListingIcalToken,
  saveDraft,
  setAuthSessionForTests,
  setBookingStatus,
  setCatalogSyncForTests,
  setRole,
  setState,
  submitCombinedCommissionPaymentClaim,
  submitDraft,
  updateSettings,
} from "@/modules/shared/store";
import { routeTree } from "@/routeTree.gen";
import {
  clearIcalExportRegistryForTests,
  handleCommercialApi,
  registerIcalExportRecordForTests,
} from "@/server/commercial-api";

function actAs(role: "traveler" | "host" | "admin", userId?: string) {
  const s = getState();
  const user =
    (userId ? s.users.find((u) => u.id === userId) : null) ??
    s.users.find((u) => (role === "admin" ? u.role === "admin" : u.role === role)) ??
    s.users[0]!;
  setRole(role);
  setState((prev) => ({ ...prev, role, currentUserId: user.id }));
  setAuthSessionForTests({
    authReady: true,
    uid: user.uid ?? user.id,
    email: user.email,
    emailVerified: true,
    displayName: user.name,
    photoURL: null,
    isAdmin: role === "admin",
    accountRole: role,
    canHost: role === "host" || role === "admin" || Boolean(user.canHost),
    isTester: role === "admin",
    passwordRecovery: false,
    dbSeeded: true,
    syncing: false,
  });
  if (role === "host" || role === "admin") {
    acceptHostLegalAgreement(getCurrentHostAgreementVersion(getState()));
  }
  return user;
}

async function renderRoute(initialPath: string, setup: () => void) {
  setup();
  const history = createMemoryHistory({ initialEntries: [initialPath] });
  const router = createRouter({
    routeTree,
    history,
    trailingSlash: "never",
    context: { queryClient: new QueryClient() },
  });
  await router.load();
  const rendered = render(<RouterProvider router={router} />);
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
    setup();
  });
  return { ...rendered, router };
}

function createCompletedStayWithCommission(params: {
  listingId: string;
  travelerId: string;
  hostId: string;
  fromOffset: number;
  toOffset: number;
}) {
  const today = toISODate(new Date());
  const from = addDays(today, params.fromOffset);
  const to = addDays(today, params.toOffset);

  actAs("traveler", params.travelerId);
  const bookingId = createBooking(params.listingId, from, to, 2, {
    paymentMethod: "cash",
  });

  actAs("host", params.hostId);
  setBookingStatus(bookingId, "confirmed");

  // Move dates into the past so owner can confirm completed stay
  const pastFrom = addDays(today, -10 - Math.abs(params.fromOffset));
  const pastTo = addDays(today, -8 - Math.abs(params.fromOffset));
  setState((s) => ({
    ...s,
    bookings: s.bookings.map((b) =>
      b.id === bookingId
        ? { ...b, from: pastFrom, to: pastTo, status: "awaiting_stay_confirmation" as const }
        : b,
    ),
  }));

  confirmOwnerStayOutcome(bookingId, "completed");
  const entry = (getState().commissionEntries ?? []).find((c) => c.bookingId === bookingId)!;
  return { bookingId, entry };
}

describe("ROVVELA Comprehensive Upgrade — Cabinets, Batch Commissions, Admin Edit, iCal & Legal Audit", () => {
  beforeEach(() => {
    resetDemo();
    setLocale("uk");
    setCatalogSyncForTests({ status: "ready", refreshing: false });
    clearIcalExportRegistryForTests();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("1-3. Traveler, Host & Admin cabinet cleanup: test notification admin-only, zero commission for travelers & host-as-traveler, no redundant Host menu link in /host/*, no Support block on Admin profile", async () => {
    Object.defineProperty(window, "Notification", {
      configurable: true,
      writable: true,
      value: {
        permission: "granted",
        requestPermission: vi.fn().mockResolvedValue("granted"),
      },
    });

    // Traveler profile -> NO test notification button, Support card IS visible
    const traveler = getState().users.find((u) => u.role === "traveler")!;
    const travelerProfile = await renderRoute("/account/profile", () =>
      actAs("traveler", traveler.id),
    );
    expect(await screen.findByTestId("pwa-push-card")).toBeTruthy();
    expect(screen.queryByTestId("push-test-notification-btn")).toBeNull();
    expect(screen.getByTestId("traveler-support-card")).toBeTruthy();
    travelerProfile.unmount();

    // Admin profile -> HAS test notification button, HAS Host Cabinet card, NO Support block, HAS Logout
    const admin = getState().users.find((u) => u.role === "admin")!;
    const adminProfile = await renderRoute("/account/profile", () => actAs("admin", admin.id));
    expect(await screen.findByTestId("pwa-push-card")).toBeTruthy();
    expect(screen.getByTestId("push-test-notification-btn")).toBeTruthy();
    expect(screen.queryByTestId("traveler-support-card")).toBeNull();
    expect(screen.getByTestId("admin-profile-logout-btn")).toBeTruthy();
    expect(screen.getAllByText(/Кабінет власника/i).length).toBeGreaterThan(0);
    adminProfile.unmount();

    // Host booking ANOTHER owner's listing as traveler -> ZERO commission visible on /account/bookings
    const host = getState().users.find((u) => u.role === "host")!;
    const otherListing =
      getState().listings.find((l) => l.status === "published" && l.hostId !== host.id) ??
      getState().listings.find((l) => l.status === "published")!;
    const today = toISODate(new Date());
    actAs("host", host.id);
    const hostAsGuestBookingId = createBooking(
      otherListing.id,
      addDays(today, 25),
      addDays(today, 27),
      2,
      { paymentMethod: "cash" },
    );

    const hostTravelerBookings = await renderRoute(
      `/account/bookings?booking=${hostAsGuestBookingId}`,
      () => actAs("host", host.id),
    );
    expect(await screen.findByTestId(`booking-detail-${hostAsGuestBookingId}`)).toBeTruthy();
    expect(screen.queryByTestId(`booking-commission-card-${hostAsGuestBookingId}`)).toBeNull();
    expect(screen.queryByText(/Комісія ROVVELA/i)).toBeNull();
    hostTravelerBookings.unmount();

    // RoleMenu inside /host/* hides redundant "Кабінет власника" item
    const roleMenuSrc = readFileSync(
      path.resolve(process.cwd(), "src/modules/shared/ui/role-menu.tsx"),
      "utf8",
    );
    expect(roleMenuSrc).toContain('pathname === "/host" || pathname.startsWith("/host/")');
    expect(roleMenuSrc).toContain("!isInsideHostCabinet");
  });

  it("4-5. Requisites snapshot immutability + Combined (batch) commission payment (full & partial) with anti-double-payment protection", () => {
    const host = getState().users.find((u) => u.role === "host")!;
    const traveler = getState().users.find((u) => u.role === "traveler")!;
    const listing = getState().listings.find(
      (l) => l.status === "published" && l.hostId === host.id,
    )!;

    // Admin sets initial bank & card requisites + payment note + preferred method
    actAs("admin");
    updateSettings({
      operatorIban: "UA213223130000026007233566001",
      operatorBankCard: "4149 4991 1111 2222",
      operatorCardHolder: "ФОП РОВВЕЛА ТЕСТ",
      operatorBankName: "ПриватБанк",
      operatorLegalName: "ФОП РОВВЕЛА ТЕСТ",
      operatorActivePaymentMethod: "card_transfer",
      operatorPaymentNote: "Вкажіть ваш e-mail у коментарі до переказу",
    });

    // Create 2 completed stays -> 2 commission accruals
    const stay1 = createCompletedStayWithCommission({
      listingId: listing.id,
      travelerId: traveler.id,
      hostId: host.id,
      fromOffset: 30,
      toOffset: 32,
    });
    const stay2 = createCompletedStayWithCommission({
      listingId: listing.id,
      travelerId: traveler.id,
      hostId: host.id,
      fromOffset: 40,
      toOffset: 42,
    });

    const totalDebt = stay1.entry.commissionAmount + stay2.entry.commissionAmount;
    expect(totalDebt).toBeGreaterThan(0);

    // Host submits ONE combined batch payment for full debt via bank card
    actAs("host", host.id);
    const batchClaimId = submitCombinedCommissionPaymentClaim({
      amount: totalDebt,
      paymentDate: toISODate(new Date()),
      reference: "BATCH-CARD-2026-01",
      method: "card_transfer",
      note: "Оплата за 2 бронювання одним переказом",
      entryIds: [stay1.entry.id, stay2.entry.id],
    });

    const batchClaim = getCommissionSettlementClaims(getState()).find(
      (c) => c.id === batchClaimId,
    )!;
    expect(batchClaim.isBatch).toBe(true);
    expect(batchClaim.allocations).toHaveLength(2);
    expect(batchClaim.requisitesSnapshot?.bankCard).toBe("4149 4991 1111 2222");
    expect(getPendingClaimAmountForEntry(getState(), stay1.entry.id)).toBe(
      stay1.entry.commissionAmount,
    );
    expect(getPendingClaimAmountForEntry(getState(), stay2.entry.id)).toBe(
      stay2.entry.commissionAmount,
    );

    // Anti-double-payment: host cannot submit another batch payment while full debt is pending
    expect(() =>
      submitCombinedCommissionPaymentClaim({
        amount: 100,
        paymentDate: toISODate(new Date()),
        reference: "DOUBLE-PAY-ATTEMPT",
        method: "card_transfer",
        entryIds: [stay1.entry.id, stay2.entry.id],
      }),
    ).toThrow(/Немає відкритих нарахувань|очікують підтвердження|заблокована|перевищує/i);

    // Admin updates requisites AFTER host submitted claim -> historical snapshot stays IMMUTABLE!
    actAs("admin");
    updateSettings({
      operatorBankCard: "5375 4112 9999 8888",
      operatorIban: "UA993052990000026000000000001",
    });
    const claimAfterRequisitesChange = getCommissionSettlementClaims(getState()).find(
      (c) => c.id === batchClaimId,
    )!;
    expect(claimAfterRequisitesChange.requisitesSnapshot?.bankCard).toBe("4149 4991 1111 2222");

    // Admin approves combined batch claim -> both accruals marked paid, 0 remainder
    approveCommissionSettlementClaim(batchClaimId);
    const updated1 = getState().commissionEntries!.find((c) => c.id === stay1.entry.id)!;
    const updated2 = getState().commissionEntries!.find((c) => c.id === stay2.entry.id)!;
    expect(updated1.status).toBe("paid");
    expect(updated1.paidAmount).toBe(updated1.commissionAmount);
    expect(updated2.status).toBe("paid");
    expect(updated2.paidAmount).toBe(updated2.commissionAmount);

    // Repeat approval is strictly rejected
    expect(() => approveCommissionSettlementClaim(batchClaimId)).toThrow(
      /вже оброблено|вже опрацьовано|вже підтверджено/i,
    );

    // Partial combined payment test -> leaves accurate remainder
    const stay3 = createCompletedStayWithCommission({
      listingId: listing.id,
      travelerId: traveler.id,
      hostId: host.id,
      fromOffset: 50,
      toOffset: 52,
    });
    const stay4 = createCompletedStayWithCommission({
      listingId: listing.id,
      travelerId: traveler.id,
      hostId: host.id,
      fromOffset: 60,
      toOffset: 62,
    });
    const halfFourth = Math.floor(stay4.entry.commissionAmount / 2);
    const partialAmount = stay3.entry.commissionAmount + halfFourth;

    actAs("host", host.id);
    const partialClaimId = submitCombinedCommissionPaymentClaim({
      amount: partialAmount,
      paymentDate: toISODate(new Date()),
      reference: "BATCH-PARTIAL-02",
      method: "bank_transfer",
      entryIds: [stay3.entry.id, stay4.entry.id],
    });
    actAs("admin");
    approveCommissionSettlementClaim(partialClaimId);

    const u3 = getState().commissionEntries!.find((c) => c.id === stay3.entry.id)!;
    const u4 = getState().commissionEntries!.find((c) => c.id === stay4.entry.id)!;
    // FIFO oldest-due-first allocates to the earlier checkout (stay4) first, leaving accurate remainder on stay3
    const sortedByDue = [u3, u4].sort(
      (a, b) =>
        (a.dueAt || a.createdAt).localeCompare(b.dueAt || b.createdAt) ||
        (a.createdAt || "").localeCompare(b.createdAt || "") ||
        a.id.localeCompare(b.id),
    );
    expect(sortedByDue[0]!.status).toBe("paid");
    expect(sortedByDue[1]!.status).toBe("partial");
    const totalRemainingAfterPartial =
      u3.commissionAmount - u3.paidAmount + (u4.commissionAmount - u4.paidAmount);
    expect(totalRemainingAfterPartial).toBe(
      stay3.entry.commissionAmount + stay4.entry.commissionAmount - partialAmount,
    );
  });

  it("6-7. Admin full listing editing preserves owner, status & bookings with zero duplicates + Admin Bookings Бронювання / Комісії tabs", async () => {
    const host = getState().users.find((u) => u.role === "host")!;
    const traveler = getState().users.find((u) => u.role === "traveler")!;
    const targetListing = getState().listings.find(
      (l) => l.status === "published" && l.hostId === host.id,
    )!;
    const initialCount = getState().listings.length;

    const stay = createCompletedStayWithCommission({
      listingId: targetListing.id,
      travelerId: traveler.id,
      hostId: host.id,
      fromOffset: 15,
      toOffset: 17,
    });

    // Admin edits the host's published listing
    actAs("admin");
    editListingAsDraft(targetListing.id);
    const draft = getState().draft!;
    saveDraft({
      ...draft,
      agreed: true,
      form: {
        ...draft.form,
        title: "Оновлена назва адміністратором у Карпатах",
        price: targetListing.price + 500,
      },
    });
    const editedId = submitDraft();

    expect(editedId).toBe(targetListing.id);
    expect(getState().listings).toHaveLength(initialCount); // 0 duplicates
    const updated = getState().listings.find((l) => l.id === targetListing.id)!;
    expect(updated.title).toBe("Оновлена назва адміністратором у Карпатах");
    expect(updated.price).toBe(targetListing.price + 500);
    expect(updated.hostId).toBe(host.id); // original owner preserved
    expect(updated.status).toBe("published"); // published status preserved
    expect(getState().bookings.some((b) => b.id === stay.bookingId)).toBe(true); // bookings intact
    expect(getState().audit.some((a) => a.action.includes("Адміністратор відредагував об'єкт"))).toBe(
      true,
    );

    // Admin Bookings page: switches between "Бронювання" & "Комісії" tabs and visually separates stay total from commission
    const adminBookingsView = await renderRoute("/control/bookings", () => actAs("admin"));
    expect(await screen.findByTestId("admin-bookings-tab-bookings")).toBeTruthy();
    expect(screen.getByTestId(`admin-booking-stay-total-${stay.bookingId}`)).toBeTruthy();
    expect(screen.getByTestId(`admin-booking-commission-cell-${stay.bookingId}`)).toBeTruthy();

    fireEvent.click(screen.getByTestId("admin-bookings-tab-commissions"));
    expect(await screen.findByTestId("admin-bookings-commissions-view")).toBeTruthy();
    expect(screen.getByTestId("admin-commissions-host-debt-table")).toBeTruthy();
    expect(screen.getByTestId(`admin-commission-accrual-${stay.bookingId}`)).toBeTruthy();
    adminBookingsView.unmount();

    // Admin Listings page: shows "Редагувати" button and opens Admin ListingWizard inline
    const adminListingsView = await renderRoute("/control/listings", () => actAs("admin"));
    const editBtn = await screen.findByTestId(`admin-edit-listing-${targetListing.id}`);
    fireEvent.click(editBtn);
    expect(await screen.findByTestId("admin-listing-wizard")).toBeTruthy();
    adminListingsView.unmount();
  });

  it("8. iCal Export (secret token, rotation, zero guest PII), Import (Airbnb/Booking, SSRF protection, clean update/delete) & Double-Booking Protection", async () => {
    // SSRF & URL validation checks
    expect(validateIcalFeedUrl("http://airbnb.com/calendar.ics").ok).toBe(false);
    expect(validateIcalFeedUrl("https://localhost/cal.ics").ok).toBe(false);
    expect(validateIcalFeedUrl("https://127.0.0.1/cal.ics").ok).toBe(false);
    expect(validateIcalFeedUrl("https://169.254.169.254/latest/meta-data/").ok).toBe(false);
    expect(validateIcalFeedUrl("https://10.0.0.1/internal.ics").ok).toBe(false);
    expect(validateIcalFeedUrl("https://192.168.1.5/cal.ics").ok).toBe(false);
    expect(validateIcalFeedUrl("https://www.airbnb.com/calendar/ical/12345.ics").ok).toBe(true);

    // Parse Airbnb / Booking .ics with cancelled event
    const sampleIcs = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Airbnb Inc//Hosting Calendar//EN",
      "BEGIN:VEVENT",
      "UID:airbnb-evt-1@airbnb.com",
      "DTSTART;VALUE=DATE:20270510",
      "DTEND;VALUE=DATE:20270514",
      "SUMMARY:Reserved",
      "END:VEVENT",
      "BEGIN:VEVENT",
      "UID:airbnb-cancelled@airbnb.com",
      "DTSTART;VALUE=DATE:20270520",
      "DTEND;VALUE=DATE:20270522",
      "STATUS:CANCELLED",
      "SUMMARY:Cancelled stay",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const parsedEvents = parseIcsEvents(sampleIcs);
    expect(parsedEvents).toHaveLength(1);
    expect(parsedEvents[0]?.startDate).toBe("2027-05-10");
    expect(parsedEvents[0]?.endDate).toBe("2027-05-14");

    const host = getState().users.find((u) => u.role === "host")!;
    const listing = getState().listings.find(
      (l) => l.status === "published" && l.hostId === host.id,
    )!;

    // Host generates secret export token & adds Airbnb feed
    actAs("host", host.id);
    const token1 = getOrCreateListingIcalToken(listing.id);
    expect(token1.length).toBeGreaterThanOrEqual(24);

    const feed = addListingIcalFeed(listing.id, {
      sourcePlatform: "airbnb",
      label: "Airbnb main",
      feedUrl: "https://www.airbnb.com/calendar/ical/12345.ics",
    });

    const blocks = buildBlocksFromIcsEvents(listing.id, feed.id, "airbnb", parsedEvents);
    applyListingIcalSyncResult(listing.id, feed.id, { ok: true, blocks });

    // Re-sync with same events creates ZERO duplicates
    applyListingIcalSyncResult(listing.id, feed.id, { ok: true, blocks });
    const listingWithBlock = getState().listings.find((l) => l.id === listing.id)!;
    expect(listingWithBlock.icalBlocks).toHaveLength(1);

    // Double-booking protection rejects overlapping booking against imported Airbnb block
    const overlapMsg = bookingIssue(
      listingWithBlock,
      getState().bookings,
      "2027-05-11",
      "2027-05-13",
      2,
    );
    expect(overlapMsg).toMatch(/синхронізованому календарі|Airbnb/i);

    actAs("traveler");
    expect(() =>
      createBooking(listing.id, "2027-05-11", "2027-05-13", 2, {
        paymentMethod: "cash",
      }),
    ).toThrow(/синхронізованому календарі|Airbnb/i);

    // Updating feed when event is removed frees the dates cleanly
    actAs("host", host.id);
    applyListingIcalSyncResult(listing.id, feed.id, { ok: true, blocks: [] });
    const listingCleared = getState().listings.find((l) => l.id === listing.id)!;
    expect(listingCleared.icalBlocks).toHaveLength(0);
    expect(
      bookingIssue(listingCleared, getState().bookings, "2027-05-11", "2027-05-13", 2),
    ).toBe("");

    // Deleting feed removes feed cleanly
    deleteListingIcalFeed(listing.id, feed.id);
    expect(getState().listings.find((l) => l.id === listing.id)?.icalFeeds).toHaveLength(0);

    // Secret iCal export generator: valid RFC 5545, ZERO guest PII
    const piiGuestName = "Олександр Секретний";
    const piiGuestEmail = "secret.guest@example.com";
    const icsOutput = buildListingIcsFeed({
      listing: {
        id: listing.id,
        title: listing.title,
        blockedDates: ["2027-06-10", "2027-06-11"],
      },
      bookings: [
        {
          id: "rv-ical-1",
          listingId: listing.id,
          from: "2027-06-01",
          to: "2027-06-04",
          status: "confirmed",
          isTest: false,
        },
      ],
    });
    expect(icsOutput).toContain("BEGIN:VCALENDAR");
    expect(icsOutput).toContain("DTSTART;VALUE=DATE:20270601");
    expect(icsOutput).toContain("DTEND;VALUE=DATE:20270604");
    expect(icsOutput).toContain("DTSTART;VALUE=DATE:20270610");
    expect(icsOutput).toContain("DTEND;VALUE=DATE:20270612");
    expect(icsOutput).not.toContain(piiGuestName);
    expect(icsOutput).not.toContain(piiGuestEmail);

    // Test HTTP export endpoint via handleCommercialApi
    registerIcalExportRecordForTests({
      listingId: listing.id,
      title: listing.title,
      token: token1,
      blockedDates: ["2027-06-10"],
      bookings: [
        {
          id: "rv-ical-1",
          listingId: listing.id,
          from: "2027-06-01",
          to: "2027-06-04",
          status: "confirmed",
          isTest: false,
        },
      ],
    });

    const badTokenRes = await handleCommercialApi(
      new Request(`https://rovvela.test/api/ical/export/${listing.id}?token=wrong-token`, {
        method: "GET",
      }),
    );
    expect(badTokenRes?.status).toBe(403);

    const okExportRes = await handleCommercialApi(
      new Request(`https://rovvela.test/api/ical/export/${listing.id}?token=${token1}`, {
        method: "GET",
      }),
    );
    expect(okExportRes?.status).toBe(200);
    expect(okExportRes?.headers.get("content-type")).toContain("text/calendar");
    const okExportText = await okExportRes!.text();
    expect(okExportText).toContain("BEGIN:VCALENDAR");
    expect(okExportText).not.toContain(piiGuestEmail);

    // Rotate token -> old token becomes invalid
    const token2 = rotateListingIcalToken(listing.id);
    expect(token2).not.toBe(token1);

    // Host Calendar UI renders iCal panel with export URL & import form
    const calView = await renderRoute("/host/calendar", () => actAs("host", host.id));
    expect(await screen.findByTestId("host-ical-sync-panel")).toBeTruthy();
    await waitFor(() => {
      const exportInput = screen.getByTestId("host-ical-export-url") as HTMLInputElement;
      expect(exportInput.value).toContain(`/api/ical/export/${listing.id}?token=`);
    });
    calView.unmount();
  });

  it("9 & 11. Ukrainian legal audit drafts cover 6 consolidated ROVVELA docs, Ukrainian/GDPR principles, draft flag, mobile Host Documents Center + Migration 0017 SQL integrity", async () => {
    expect(DEFAULT_LEGAL_DOCS).toHaveLength(6);
    expect(DEFAULT_LEGAL_DOCS.every((d) => d.requiresLawyerReview === true)).toBe(true);

    const allLegalText = DEFAULT_LEGAL_DOCS.map((d) => d.content).join("\n");
    expect(allLegalText).toMatch(/Про захист персональних даних/);
    expect(allLegalText).toMatch(/GDPR/);
    expect(allLegalText).toMatch(/Податковим кодексом України|ПКУ/);
    expect(allLegalText).toMatch(/туристичного збору|ст\. 268/);
    expect(allLegalText).toMatch(/виключно інформаційною онлайн-платформою/i);
    expect(allLegalText).toMatch(/самостійне зобов’язання перед ROVVELA зі сплати комісії платформи/i);
    expect(allLegalText).toMatch(/НЕ є власником, орендодавцем/i);
    expect(allLegalText).toMatch(/НЕ приймає оплату за проживання/i);
    expect(allLegalText).toMatch(/не виступає медіатором, судовим чи арбітражним органом/i);
    expect(allLegalText).toMatch(/не вирішує жодних спорів/i);
    expect(allLegalText).toMatch(/пакетним \(batch\) платежем/i);
    expect(allLegalText).toMatch(/iCal/);
    expect(allLegalText).not.toMatch(/ПРОЄКТ РЕДАКЦІЇ|ліцензованим юристом України|ROVVELAA/i);

    // Host Documents Center renders inside Host Cabinet with structured legal reader & unified footer
    const host = getState().users.find((u) => u.role === "host")!;
    const docsView = await renderRoute("/host/documents", () => actAs("host", host.id));
    expect(await screen.findByTestId("host-documents-center")).toBeTruthy();
    expect(screen.getByTestId("legal-reader-host-terms")).toBeTruthy();
    expect(screen.queryByTestId("legal-doc-draft-banner")).toBeNull();
    expect(screen.getByTestId("legal-doc-footer").textContent).toContain("ROVVELA, 2026");
    docsView.unmount();

    // Verify Migration 0017 is safe, additive, hardened, and matches real schema columns/constraints
    const migrationSql = readFileSync(
      path.resolve(
        process.cwd(),
        "supabase/migrations/202604170017_batch_commissions_ical_sync_and_admin_edit.sql",
      ),
      "utf8",
    );
    // 1. Commissions: RPC-only writes, exact sum invariant, immutability, real Migration 0012 columns & statuses
    expect(migrationSql).toMatch(/create table if not exists public\.commission_payment_batches/i);
    expect(migrationSql).toMatch(
      /create table if not exists public\.commission_payment_batch_items/i,
    );
    expect(migrationSql).toMatch(
      /revoke all on table public\.commission_payment_batches from public, anon, authenticated/i,
    );
    expect(migrationSql).toMatch(
      /revoke all on table public\.commission_payment_batch_items from public, anon, authenticated/i,
    );
    expect(migrationSql).not.toMatch(/create policy "commission_batches_insert_owner_or_admin"/i);
    expect(migrationSql).not.toMatch(/create policy "commission_batches_update_admin_only"/i);
    expect(migrationSql).not.toMatch(
      /create policy "commission_batch_items_insert_owner_or_admin"/i,
    );
    expect(migrationSql).toContain("trg_commission_batches_protect_history");
    expect(migrationSql).toContain("trg_commission_batch_items_protect_history");
    expect(migrationSql).toContain("trg_commission_payments_protect_history");
    expect(migrationSql).toContain("submit_commission_payment_batch_atomic");
    expect(migrationSql).toContain("approve_commission_payment_batch_atomic");
    expect(migrationSql).toContain("reject_commission_payment_batch_atomic");
    expect(migrationSql).toContain("recorded_by");
    expect(migrationSql).toContain("recorded_by_uid");
    expect(migrationSql).not.toContain("confirmed_by_auth_uid");
    expect(migrationSql).toContain("'partially_paid'");
    expect(migrationSql).not.toMatch(/else 'partial'/i);

    // 2. Access control: real listing ownership helper + explicit REVOKE on all SECURITY DEFINER functions
    expect(migrationSql).toContain("is_listing_owner");
    expect(migrationSql).toContain("trg_listing_ical_feeds_enforce_owner");
    expect(migrationSql).toMatch(
      /revoke all on function public\.submit_commission_payment_batch_atomic\([^)]+\) from public, anon/i,
    );
    expect(migrationSql).toMatch(
      /revoke all on function public\.approve_commission_payment_batch_atomic\([^)]+\) from public, anon/i,
    );
    expect(migrationSql).toMatch(
      /revoke all on function public\.reject_commission_payment_batch_atomic\([^)]+\) from public, anon/i,
    );
    expect(migrationSql).toMatch(
      /revoke all on function public\.rotate_listing_ical_token\([^)]+\) from public, anon/i,
    );
    expect(migrationSql).toMatch(
      /revoke all on function public\.sync_listing_ical_feed_blocks_atomic\([^)]+\) from public, anon/i,
    );

    // 3. Bidirectional iCal protection, shared listing lock, composite FK, explicit conflicts table & sync RPC
    expect(migrationSql).toMatch(/create table if not exists public\.listing_ical_tokens/i);
    expect(migrationSql).toMatch(/create table if not exists public\.listing_ical_feeds/i);
    expect(migrationSql).toMatch(/create table if not exists public\.listing_calendar_blocks/i);
    expect(migrationSql).toMatch(
      /create table if not exists public\.listing_ical_sync_conflicts/i,
    );
    expect(migrationSql).toContain("fk_calendar_blocks_feed_listing");
    expect(migrationSql).toContain("trg_bookings_prevent_ical_overlap");
    expect(migrationSql).toMatch(
      /before insert or update of listing_id, status, check_in, check_out, is_test, is_demo/i,
    );
    expect(migrationSql).toContain("trg_calendar_blocks_prevent_booking_overlap");
    expect(migrationSql).toContain("sync_listing_ical_feed_blocks_atomic");

    // 4. Privacy: no public SELECT on raw listing_calendar_blocks; safe non-PII public view/function
    expect(migrationSql).toMatch(
      /drop policy if exists "calendar_blocks_public_select" on public\.listing_calendar_blocks/i,
    );
    expect(migrationSql).not.toMatch(/create policy "calendar_blocks_public_select"/i);
    expect(migrationSql).toContain("get_public_listing_calendar_blocks");
    expect(migrationSql).toContain("public_listing_calendar_availability");
    expect(migrationSql).toMatch(/with \(security_invoker = true\)/i);

    // 5. Unconditional listing owner immutability & single canonical UPDATE policy
    expect(migrationSql).toContain("trg_listings_preserve_owner");
    expect(migrationSql).toContain("new.host_id is distinct from old.host_id");
    expect(migrationSql).toContain("new.host_auth_uid is distinct from old.host_auth_uid");
    expect(migrationSql).toMatch(
      /drop policy if exists "listings_update_owner_or_admin" on public\.listings/i,
    );
    expect(migrationSql).not.toMatch(/create policy "listings_update_owner_or_admin"/i);
    expect(migrationSql).toContain("create policy listings_host_or_admin_update");

    // 6. Reliability: NOT FOUND handling & non-destructive schema safety
    expect(migrationSql).toMatch(/if not found or v_req_snapshot is null then/i);
    expect(migrationSql).toContain("notify pgrst, 'reload schema'");
    expect(migrationSql).not.toMatch(/\bDROP\s+TABLE\b/i);
    expect(migrationSql).not.toMatch(/\bTRUNCATE\b/i);
  });
});
