import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resolveEffectiveCommissionPct } from "@/modules/shared/pricing";
import {
  acceptHostLegalAgreement,
  addReview,
  adjustCommissionEntry,
  createBooking,
  emptyForm,
  getState,
  logoutAccount,
  markBookingCheckedIn,
  moderate,
  openBookingDispute,
  recordCommissionPayment,
  resetDemo,
  resolveBookingDispute,
  saveDraft,
  setAuthSessionForTests,
  setBlockedDatesBatch,
  setBookingStatus,
  setHostBookingRestriction,
  setHostCommissionOverride,
  setRole,
  setSeasonal,
  setState,
  submitDraft,
  submitStayConfirmation,
  updateHostPaymentStatus,
  updateListingCommissionOverride,
  updateSettings,
} from "@/modules/shared/store";
import type { User } from "@/modules/shared/types";
import { routeTree } from "@/routeTree.gen";

const NOW_ISO = new Date().toISOString();

const HOST_USER: User = {
  id: "ov-host-1",
  uid: "ov-host-uid-1",
  name: "Олег Карпатський",
  email: "oleg.host@rovvela.test",
  phone: "+380671112233",
  city: "Яремче",
  role: "host",
  canHost: true,
  status: "active",
  joinedAt: NOW_ISO,
  lastActive: NOW_ISO,
  about: "Власник гірського шале",
  activity: [],
};

const TRAVELER_USER: User = {
  id: "ov-guest-1",
  uid: "ov-guest-uid-1",
  name: "Ірина Мандрівниця",
  email: "iryna.guest@rovvela.test",
  phone: "+380679998877",
  city: "Київ",
  role: "traveler",
  canHost: false,
  status: "active",
  joinedAt: NOW_ISO,
  lastActive: NOW_ISO,
  about: "Подорожую Україною",
  activity: [],
};

const ADMIN_USER: User = {
  id: "ov-admin-1",
  uid: "ov-admin-uid-1",
  name: "Олександр Адмін",
  email: "admin.ov@rovvela.test",
  phone: "+380501234567",
  city: "Київ",
  role: "admin",
  canHost: true,
  status: "active",
  joinedAt: NOW_ISO,
  lastActive: NOW_ISO,
  about: "Адміністратор ROVVELA",
  activity: [],
};

function loginAs(user: User) {
  const isAdmin = user.role === "admin";
  setAuthSessionForTests({
    uid: user.uid ?? user.id,
    email: user.email,
    displayName: user.name,
    photoURL: null,
    emailVerified: true,
    authReady: true,
    syncing: false,
    isAdmin,
    canHost: Boolean(user.canHost || user.role === "host" || isAdmin),
    accountRole: isAdmin ? "admin" : user.role,
  });
  setRole(isAdmin ? "admin" : user.role);
}

async function renderAt(path: string) {
  const history = createMemoryHistory({ initialEntries: [path] });
  const router = createRouter({
    routeTree,
    history,
    context: { queryClient: new QueryClient() },
  });
  await router.load();
  render(<RouterProvider router={router} />);
  return router;
}

function seedCleanUsers() {
  resetDemo();
  setState((s) => ({
    ...s,
    users: [ADMIN_USER, HOST_USER, TRAVELER_USER],
    listings: [],
    bookings: [],
    commissionEntries: [],
    commissionPayments: [],
    commissionRateHistory: [],
    reviews: [],
    tickets: [],
    threads: [],
    notifications: [],
    audit: [],
  }));
}

function createPublishedChalet(): string {
  loginAs(HOST_USER);
  acceptHostLegalAgreement();
  saveDraft({
    listingId: "",
    step: 7,
    agreed: true,
    savedAt: NOW_ISO,
    form: {
      ...emptyForm(),
      title: "Шале Смерековий Схил",
      category: "cottage",
      city: "Яремче",
      region: "Івано-Франківська область",
      address: "вул. Свободи 42, Яремче",
      lat: 48.4472,
      lng: 24.5528,
      price: 3000,
      guests: 4,
      sleeps: 4,
      bedrooms: 2,
      beds: 2,
      bathrooms: 1,
      minNights: 1,
      description:
        "Затишне дерев'яне шале серед смерек із терасою, каміном, Wi-Fi та панорамним видом на гори.",
      amenities: ["wifi", "kitchen", "parking", "heating"],
      photos: [
        "https://images.rovvela.test/chalet-1.jpg",
        "https://images.rovvela.test/chalet-2.jpg",
        "https://images.rovvela.test/chalet-3.jpg",
      ],
      acceptedPaymentMethods: ["cash", "card_to_owner"],
      paymentInstructions: "Пряма оплата власнику при заїзді.",
    },
  });
  const listingId = submitDraft();
  loginAs(ADMIN_USER);
  moderate(listingId, "approve", "Об'єкт перевірено");
  return listingId;
}

describe("ROVVELA Cabinets Overhaul E2E — 4-tier commissions, RBAC, calendar, disputes & UI", () => {
  beforeEach(() => {
    seedCleanUsers();
  });

  afterEach(async () => {
    cleanup();
    await logoutAccount();
  });

  it("enforces 4-tier commission priority (listing > host > category > global) and preserves locked rates on existing bookings", () => {
    const listingId = createPublishedChalet();

    // 1. Global rate = 12%
    loginAs(ADMIN_USER);
    updateSettings({ commissionPct: 12 }, "Глобальна ставка 12%");

    loginAs(TRAVELER_USER);
    const bGlobalId = createBooking(listingId, "2027-03-01", "2027-03-03", 2);
    let bGlobal = getState().bookings.find((b) => b.id === bGlobalId)!;
    expect(bGlobal.commissionPct).toBe(12);
    expect(bGlobal.commission).toBe(Math.round(bGlobal.total * 0.12));

    // 2. Category override = 11% for "cottage"
    loginAs(ADMIN_USER);
    updateSettings({ categoryCommissions: { cottage: 11 } }, "Ставка категорії 11%");

    loginAs(TRAVELER_USER);
    const bCatId = createBooking(listingId, "2027-03-10", "2027-03-12", 2);
    const bCat = getState().bookings.find((b) => b.id === bCatId)!;
    expect(bCat.commissionPct).toBe(11);

    // 3. Individual host override = 7% (overrides category & global)
    loginAs(ADMIN_USER);
    setHostCommissionOverride(HOST_USER.id, 7, "Партнерська ставка для власника");

    const afterHostOverride = getState();
    const updatedHost = afterHostOverride.users.find((u) => u.id === HOST_USER.id)!;
    expect(updatedHost.commissionOverridePct).toBe(7);
    expect(
      (afterHostOverride.commissionRateHistory ?? []).some(
        (h) => h.scope === "host" && h.targetId === HOST_USER.id && h.newPct === 7,
      ),
    ).toBe(true);

    loginAs(TRAVELER_USER);
    const bHostId = createBooking(listingId, "2027-03-20", "2027-03-22", 2);
    const bHost = getState().bookings.find((b) => b.id === bHostId)!;
    expect(bHost.commissionPct).toBe(7);

    // 4. Per-listing override = 5% (highest priority)
    loginAs(ADMIN_USER);
    updateListingCommissionOverride(listingId, 5, "Промо-ставка на шале");

    const eff = resolveEffectiveCommissionPct(
      getState().settings,
      getState().listings.find((l) => l.id === listingId)!,
      getState().users.find((u) => u.id === HOST_USER.id),
    );
    expect(eff).toBe(5);

    loginAs(TRAVELER_USER);
    const bListingId = createBooking(listingId, "2027-04-01", "2027-04-03", 2);
    const bListing = getState().bookings.find((b) => b.id === bListingId)!;
    expect(bListing.commissionPct).toBe(5);

    // 5. Earlier bookings keep their original locked rates untouched!
    bGlobal = getState().bookings.find((b) => b.id === bGlobalId)!;
    expect(bGlobal.commissionPct).toBe(12);
    expect(getState().bookings.find((b) => b.id === bCatId)!.commissionPct).toBe(11);
    expect(getState().bookings.find((b) => b.id === bHostId)!.commissionPct).toBe(7);

    // 6. Resetting overrides cleanly falls back to category -> global
    loginAs(ADMIN_USER);
    updateListingCommissionOverride(listingId, null, "Скидання промо-ставки");
    setHostCommissionOverride(HOST_USER.id, null, "Повернення до стандартної");
    const effAfterReset = resolveEffectiveCommissionPct(
      getState().settings,
      getState().listings.find((l) => l.id === listingId)!,
      getState().users.find((u) => u.id === HOST_USER.id),
    );
    expect(effAfterReset).toBe(11);
  });

  it("handles full stay -> commission ledger -> partial/full payments -> host restriction lifecycle", () => {
    const listingId = createPublishedChalet();

    loginAs(TRAVELER_USER);
    const bookingId = createBooking(listingId, "2027-05-01", "2027-05-04", 2);

    // Host confirms booking, checks guest in, confirms direct payment & stay
    loginAs(HOST_USER);
    setBookingStatus(bookingId, "confirmed");
    markBookingCheckedIn(bookingId);
    updateHostPaymentStatus(bookingId, "owner_confirmed", "Оплачено готівкою при заїзді");
    submitStayConfirmation(bookingId, "host", "confirmed");

    // Traveler confirms stay -> completes booking & accrues commission entry
    loginAs(TRAVELER_USER);
    submitStayConfirmation(bookingId, "traveler", "confirmed");

    let s = getState();
    expect(s.bookings.find((b) => b.id === bookingId)?.status).toBe("completed");
    const entry = (s.commissionEntries ?? []).find((c) => c.bookingId === bookingId)!;
    expect(entry).toBeTruthy();
    expect(entry.status).toBe("unpaid");
    expect(entry.commissionAmount).toBeGreaterThan(0);

    // Traveler leaves a review on the completed stay
    addReview(listingId, 5, "Чудове шале, ідеальна чистота та краєвид!");
    expect(getState().reviews.some((r) => r.listingId === listingId && r.rating === 5)).toBe(true);

    // Admin records partial payment -> status becomes "partial"
    loginAs(ADMIN_USER);
    const half = Math.floor(entry.commissionAmount / 2);
    recordCommissionPayment(entry.id, {
      amount: half,
      paymentDate: "2027-05-05",
      reference: "IBAN-PART-01",
      note: "Частковий платіж",
    });

    s = getState();
    let updatedEntry = (s.commissionEntries ?? []).find((c) => c.id === entry.id)!;
    expect(updatedEntry.status).toBe("partial");
    expect(updatedEntry.paidAmount).toBe(half);
    expect((s.commissionPayments ?? []).length).toBe(1);

    // Admin records remaining balance -> status becomes "paid"
    const remaining = updatedEntry.commissionAmount - updatedEntry.paidAmount;
    recordCommissionPayment(entry.id, {
      amount: remaining,
      paymentDate: "2027-05-06",
      reference: "IBAN-FINAL-02",
      note: "Закриття боргу",
    });

    s = getState();
    updatedEntry = (s.commissionEntries ?? []).find((c) => c.id === entry.id)!;
    expect(updatedEntry.status).toBe("paid");
    expect(updatedEntry.paidAmount).toBe(updatedEntry.commissionAmount);
    expect((s.commissionPayments ?? []).length).toBe(2);

    // Admin restricts host for new bookings -> blocks new bookings while keeping existing history intact
    setHostBookingRestriction(HOST_USER.id, true, "Прострочена заборгованість по комісії");
    expect(getState().users.find((u) => u.id === HOST_USER.id)?.newBookingsRestricted).toBe(true);

    loginAs(TRAVELER_USER);
    expect(() => createBooking(listingId, "2027-06-01", "2027-06-03", 2)).toThrow(
      /обмеж|недоступ|призупин/i,
    );

    // Existing completed booking stays intact
    expect(getState().bookings.find((b) => b.id === bookingId)?.status).toBe("completed");

    // Admin lifts restriction -> new bookings succeed again
    loginAs(ADMIN_USER);
    setHostBookingRestriction(HOST_USER.id, false, "Борг погашено");

    loginAs(TRAVELER_USER);
    const newBookingId = createBooking(listingId, "2027-06-01", "2027-06-03", 2);
    expect(getState().bookings.some((b) => b.id === newBookingId)).toBe(true);
  });

  it("blocks non-admin users from calling admin commission, restriction, settings, and dispute-resolution mutations (RBAC)", () => {
    const listingId = createPublishedChalet();

    loginAs(TRAVELER_USER);
    const bId = createBooking(listingId, "2027-07-01", "2027-07-03", 2);
    expect(() => updateSettings({ commissionPct: 1 })).toThrow();
    expect(() => setHostCommissionOverride(HOST_USER.id, 1, "Зловживання")).toThrow();
    expect(() => setHostBookingRestriction(HOST_USER.id, true, "Зловживання")).toThrow();
    expect(() => updateListingCommissionOverride(listingId, 1, "Зловживання")).toThrow();

    // Host also cannot change global/host commissions or resolve disputes
    loginAs(HOST_USER);
    setBookingStatus(bId, "confirmed");
    expect(() => updateSettings({ commissionPct: 2 })).toThrow();
    expect(() => setHostCommissionOverride(HOST_USER.id, 0, "Самовільна знижка")).toThrow();
    expect(() => setHostBookingRestriction(HOST_USER.id, false, "Самовільне зняття")).toThrow();

    // Open dispute as host, confirm host cannot resolve it, then admin resolves it cleanly
    openBookingDispute(bId, "stay", "Гість не з'явився на заселення");
    expect(getState().bookings.find((b) => b.id === bId)?.status).toBe("needs_review");
    expect(() =>
      resolveBookingDispute(bId, "cancelled", "Спроба власника", { accrueCommission: false }),
    ).toThrow();

    loginAs(ADMIN_USER);
    resolveBookingDispute(bId, "completed", "Підтверджено фактичне проживання за документами", {
      accrueCommission: true,
    });
    const resolved = getState().bookings.find((b) => b.id === bId)!;
    expect(resolved.status).toBe("completed");
    const commEntry = (getState().commissionEntries ?? []).find((c) => c.bookingId === bId)!;
    expect(commEntry).toBeTruthy();

    // Non-admin cannot record commission payment or adjust commission
    loginAs(HOST_USER);
    expect(() =>
      recordCommissionPayment(commEntry.id, {
        amount: 100,
        paymentDate: "2027-07-05",
        reference: "FAKE",
      }),
    ).toThrow();
    expect(() => adjustCommissionEntry(commEntry.id, 0, "Самовільне списання")).toThrow();

    // Admin CAN adjust/waive commission with mandatory reason
    loginAs(ADMIN_USER);
    adjustCommissionEntry(commEntry.id, 0, "Промо-компенсація за рішенням адміністратора");
    expect((getState().commissionEntries ?? []).find((c) => c.id === commEntry.id)?.status).toBe(
      "waived",
    );
  });

  it("supports host calendar batch date blocking (protecting booked dates) and seasonal price add/delete", () => {
    const listingId = createPublishedChalet();

    // Confirmed booking on 2027-08-11..2027-08-13 (nights: 11, 12)
    loginAs(TRAVELER_USER);
    const bId = createBooking(listingId, "2027-08-11", "2027-08-13", 2);
    loginAs(HOST_USER);
    setBookingStatus(bId, "confirmed");

    // Batch block 2027-08-10..2027-08-14 -> 10, 13, 14 blocked; 11, 12 protected!
    const dates = ["2027-08-10", "2027-08-11", "2027-08-12", "2027-08-13", "2027-08-14"];
    const res = setBlockedDatesBatch(listingId, dates, "block", "Ремонт тераси");
    expect(res.skippedBooked).toContain("2027-08-11");
    expect(res.skippedBooked).toContain("2027-08-12");
    expect(res.changed).toContain("2027-08-10");
    expect(res.changed).toContain("2027-08-13");
    expect(res.changed).toContain("2027-08-14");

    const blockedAfter = getState().listings.find((l) => l.id === listingId)!.blockedDates;
    expect(blockedAfter).toContain("2027-08-10");
    expect(blockedAfter).not.toContain("2027-08-11");

    // Unblock batch
    setBlockedDatesBatch(listingId, dates, "unblock");
    expect(getState().listings.find((l) => l.id === listingId)!.blockedDates).not.toContain(
      "2027-08-10",
    );

    // Seasonal pricing add and delete
    setSeasonal(listingId, [
      { id: "sea-1", from: "2027-12-28", to: "2028-01-05", price: 5500, label: "Новорічний сезон" },
    ]);
    expect(getState().listings.find((l) => l.id === listingId)!.seasonal.length).toBe(1);
    setSeasonal(listingId, []);
    expect(getState().listings.find((l) => l.id === listingId)!.seasonal.length).toBe(0);
  });

  it("renders rebuilt Admin, Host, and Traveler cabinet routes cleanly with zero 404s", async () => {
    const listingId = createPublishedChalet();
    loginAs(TRAVELER_USER);
    createBooking(listingId, "2027-09-01", "2027-09-03", 2);

    // 1. Admin /control
    loginAs(ADMIN_USER);
    await renderAt("/control");
    loginAs(ADMIN_USER);
    await waitFor(
      () => {
        expect(screen.getByText(/Аналітика платформи/i)).toBeTruthy();
      },
      { timeout: 5000 },
    );
    cleanup();

    // 2. Admin /control/commissions
    loginAs(ADMIN_USER);
    await renderAt("/control/commissions");
    loginAs(ADMIN_USER);
    await waitFor(() => {
      expect(screen.getByText(/Фінанси та комісії/i)).toBeTruthy();
      expect(screen.getAllByText(/Олег Карпатський/i).length).toBeGreaterThan(0);
    });
    cleanup();

    // 3. Admin /control/users
    loginAs(ADMIN_USER);
    await renderAt("/control/users");
    loginAs(ADMIN_USER);
    await waitFor(() => {
      expect(screen.getByText(/Олег Карпатський/i)).toBeTruthy();
      expect(screen.getByText(/Ірина Мандрівниця/i)).toBeTruthy();
    });
    cleanup();

    // 4. Host /host/calendar
    loginAs(HOST_USER);
    await renderAt("/host/calendar");
    loginAs(HOST_USER);
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /Календар і ціни/i })).toBeTruthy();
      expect(screen.getAllByText(/Шале Смерековий Схил/i).length).toBeGreaterThan(0);
    });
    cleanup();

    // 5. Host /host/commissions
    loginAs(HOST_USER);
    await renderAt("/host/commissions");
    loginAs(HOST_USER);
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /Взаєморозрахунки/i })).toBeTruthy();
    });
    cleanup();

    // 6. Traveler /account/bookings & /account/profile
    loginAs(TRAVELER_USER);
    await renderAt("/account/bookings");
    loginAs(TRAVELER_USER);
    await waitFor(() => {
      expect(screen.getByText(/Шале Смерековий Схил/i)).toBeTruthy();
    });
    cleanup();

    loginAs(TRAVELER_USER);
    await renderAt("/account/profile");
    loginAs(TRAVELER_USER);
    await waitFor(() => {
      expect(screen.getByText(/Мій профіль/i)).toBeTruthy();
      expect(screen.getByText(/Стати власником/i)).toBeTruthy();
    });
  });
});
