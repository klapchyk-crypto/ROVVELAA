import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { bookingIssue } from "@/modules/shared/booking-rules";
import { addDays, toISODate } from "@/modules/shared/format";
import { calcControlCommissionMetrics, calcHostCommissionSummary } from "@/modules/shared/pricing";
import { isVisibleToTravelers } from "@/modules/shared/rules";
import {
  acceptHostLegalAgreement,
  archiveListing,
  cancelBookingWithPolicyRefund,
  createBooking,
  createTicket,
  emptyForm,
  getState,
  hostPause,
  logoutAccount,
  markBookingCheckedIn,
  openBookingDispute,
  recordCommissionPayment,
  rejectBooking,
  resetDemo,
  saveDraft,
  sendThreadMessage,
  sendTravelerMessage,
  setAuthSessionForTests,
  setBlockedDatesBatch,
  setBookingStatus,
  setRole,
  setState,
  submitDraft,
  submitStayConfirmation,
  toggleFavorite,
  updateHostPaymentStatus,
  updateProfile,
} from "@/modules/shared/store";
import type { CategoryId, ListingForm, User } from "@/modules/shared/types";
import { routeTree } from "@/routeTree.gen";

function buildListingForm(
  overrides: Partial<ListingForm> & {
    category: CategoryId;
    title: string;
    city: string;
    region: string;
    price: number;
    guests: number;
    lat: number;
    lng: number;
  },
): ListingForm {
  return {
    ...emptyForm(),
    description:
      "Перевірений тестовий об'єкт для повного наскрізного тестування платформи ROVVELA: зручний під'їзд, Wi-Fi, автономне опалення, чиста білизна та пряма оплата власнику.",
    sleeps: overrides.guests,
    bedrooms: Math.max(1, Math.ceil(overrides.guests / 2)),
    beds: Math.max(1, Math.ceil(overrides.guests / 2)),
    bathrooms: 1,
    address: "вул. Тестова, 10",
    photos: [
      "https://images.rovvela.test/photo-1.jpg",
      "https://images.rovvela.test/photo-2.jpg",
      "https://images.rovvela.test/photo-3.jpg",
    ],
    amenities: ["wifi", "parking", "kitchen", "heating"],
    currency: "UAH",
    includedGuests: Math.min(2, overrides.guests),
    extraGuestFee: 0,
    minNights: 2,
    cancellation: "moderate",
    acceptedPaymentMethods: ["cash", "card_to_owner"],
    paymentInstructions: "Пряма оплата власнику готівкою або на картку під час заселення.",
    ...overrides,
  };
}

async function renderAt(initialPath: string) {
  const history = createMemoryHistory({ initialEntries: [initialPath] });
  const router = createRouter({
    routeTree,
    history,
    context: { queryClient: new QueryClient() },
  });
  await router.load();
  const utils = render(<RouterProvider router={router} />);
  return { router, ...utils };
}

function seedCleanE2EActors() {
  const now = new Date().toISOString();
  const hostUser: User = {
    id: "u-e2e-host",
    uid: "uid-e2e-host",
    name: "Тестовий Власник Карпат",
    email: "e2e.host@rovvela.test",
    phone: "+380671112233",
    role: "host",
    canHost: true,
    status: "active",
    city: "Славське",
    about: "Тестовий власник житла",
    joinedAt: now,
    lastActive: now,
    activity: [],
  };
  const travelerUser: User = {
    id: "u-e2e-traveler",
    uid: "uid-e2e-traveler",
    name: "Тестовий Мандрівник",
    email: "e2e.traveler@rovvela.test",
    phone: "+380931112233",
    role: "traveler",
    canHost: false,
    status: "active",
    city: "Київ",
    about: "Люблю подорожі Україною",
    joinedAt: now,
    lastActive: now,
    activity: [],
  };
  const adminUser: User = {
    id: "u-e2e-admin",
    uid: "uid-e2e-admin",
    name: "Адміністратор ROVVELA",
    email: "klapchyk@gmail.com",
    phone: "+380501112233",
    role: "admin",
    canHost: true,
    status: "active",
    city: "Львів",
    about: "Адміністратор платформи",
    joinedAt: now,
    lastActive: now,
    activity: [],
  };
  const realTravelerGuard: User = {
    id: "u-real-buyallse",
    uid: "uid-real-buyallse",
    name: "Real Traveler",
    email: "buyallse@gmail.com",
    phone: "",
    role: "traveler",
    canHost: false,
    status: "active",
    city: "",
    about: "",
    joinedAt: now,
    lastActive: now,
    activity: [],
  };

  setState((s) => ({
    ...s,
    role: "host",
    users: [hostUser, travelerUser, adminUser, realTravelerGuard],
    listings: [],
    bookings: [],
    payments: [],
    payoutRequests: [],
    commissionEntries: [],
    commissionPayments: [],
    commissionRateHistory: [],
    reviews: [],
    threads: [],
    notifications: [],
    tickets: [],
    audit: [],
    favorites: [],
    draft: null,
  }));

  return { hostUser, travelerUser, adminUser, realTravelerGuard };
}

function loginAs(user: User) {
  setAuthSessionForTests({
    uid: user.uid!,
    email: user.email,
    displayName: user.name,
    photoURL: null,
    emailVerified: true,
    authReady: true,
    syncing: false,
    accountRole: user.role,
    canHost: Boolean(user.canHost || user.role === "host" || user.role === "admin"),
    isAdmin: user.role === "admin",
  });
  setRole(user.role);
}

describe("ROVVELA Full End-to-End Platform Audit (SQL Schema, Host, Traveler, Admin, 10% Commission Lifecycle)", () => {
  beforeEach(() => {
    resetDemo();
  });

  afterEach(() => {
    cleanup();
    setAuthSessionForTests({
      uid: null,
      email: null,
      displayName: null,
      photoURL: null,
      emailVerified: false,
      authReady: true,
      syncing: false,
      accountRole: null,
      canHost: false,
      isAdmin: false,
    });
  });

  it("1. verifies Supabase SQL migrations match exact column names and supabase-service.ts RPC/query contracts", () => {
    const schema0001 = readFileSync(
      resolve(process.cwd(), "supabase/migrations/202604120001_initial_schema.sql"),
      "utf8",
    );
    const schema0012 = readFileSync(
      resolve(
        process.cwd(),
        "supabase/migrations/202604120012_direct_payment_commission_and_stay_control.sql",
      ),
      "utf8",
    );
    const serviceSrc = readFileSync(
      resolve(process.cwd(), "src/modules/shared/supabase-service.ts"),
      "utf8",
    );

    // Real schema uses host_id/traveler_id (never host_uid) and messages/platform_settings
    expect(schema0001).toContain("host_id text not null");
    expect(schema0001).toContain("traveler_id text not null");
    expect(schema0001).not.toMatch(/\bhost_uid\b/);
    expect(schema0001).toContain("create table if not exists public.messages");
    expect(schema0001).toContain("create table if not exists public.platform_settings");

    // Migration 0012 exact parameter names & columns
    expect(schema0012).toContain("p_commission_entry_id text");
    expect(schema0012).toContain("previous_pct numeric");
    expect(schema0012).toContain("recorded_by text");
    expect(schema0012).toContain("host_payment_marked_at timestamptz");
    expect(schema0012).toContain("stay_confirmation_deadline_at timestamptz");
    expect(schema0012).toContain("actual_total_amount numeric");

    // supabase-service.ts regressions are fixed
    expect(serviceSrc).not.toContain('.order("accrued_at"');
    expect(serviceSrc).not.toContain('.order("changed_at"');
    expect(serviceSrc).not.toContain("p_actor_role:");
    expect(serviceSrc).not.toContain("p_entry_id:");
    expect(serviceSrc).toContain("p_commission_entry_id:");
    expect(serviceSrc).toContain("previous_pct:");
    expect(serviceSrc).toContain('row["recorded_by"]');
    expect(serviceSrc).toContain('row["host_payment_marked_at"]');
    expect(serviceSrc).toContain('row["actual_total_amount"]');
  });

  it("2. executes complete Host + Traveler + Admin + 10% Dual-Confirmation Commission E2E lifecycle", async () => {
    const { hostUser, travelerUser, adminUser } = seedCleanE2EActors();
    const today = toISODate(new Date());

    // =========================================================================
    // PHASE A: HOST — Create 4 properties of different types, edit, pause, archive, calendar
    // =========================================================================
    loginAs(hostUser);
    acceptHostLegalAgreement();

    const listingSpecs = [
      {
        category: "cottage" as const,
        title: "Котедж Смерека в Карпатах (TEST)",
        city: "Славське",
        region: "lviv",
        price: 3500,
        guests: 6,
        lat: 48.847,
        lng: 23.448,
      },
      {
        category: "house" as const,
        title: "Заміський будинок біля річки (TEST)",
        city: "Яремче",
        region: "ivano-frankivsk",
        price: 4200,
        guests: 8,
        lat: 48.448,
        lng: 24.553,
      },
      {
        category: "apartment" as const,
        title: "Квартира в історичному центрі (TEST)",
        city: "Львів",
        region: "lviv",
        price: 2400,
        guests: 4,
        lat: 49.841,
        lng: 24.031,
      },
      {
        category: "glamping" as const,
        title: "Панорамний глемпінг під зорями (TEST)",
        city: "Буковель",
        region: "ivano-frankivsk",
        price: 3800,
        guests: 2,
        lat: 48.358,
        lng: 24.412,
      },
    ];

    const createdIds: string[] = [];
    for (const spec of listingSpecs) {
      saveDraft({
        listingId: "",
        step: 9,
        agreed: true,
        savedAt: "",
        form: buildListingForm(spec),
      });
      const id = submitDraft();
      createdIds.push(id);
    }

    expect(createdIds).toHaveLength(4);
    const [cottageId, houseId, apartmentId, glampingId] = createdIds as [
      string,
      string,
      string,
      string,
    ];

    // Edit apartment price & title
    const aptBefore = getState().listings.find((l) => l.id === apartmentId)!;
    saveDraft({
      listingId: apartmentId,
      step: 9,
      agreed: true,
      savedAt: "",
      form: {
        ...buildListingForm(listingSpecs[2]!),
        title: "Оновлена квартира біля Опери (TEST)",
        price: 2600,
        photos: aptBefore.photos,
      },
    });
    submitDraft();
    expect(getState().listings.find((l) => l.id === apartmentId)?.price).toBe(2600);
    expect(getState().listings.find((l) => l.id === apartmentId)?.title).toContain(
      "Оновлена квартира",
    );

    // Pause -> hidden from travelers -> Republish -> visible again
    hostPause(glampingId, true);
    expect(
      isVisibleToTravelers(getState().listings.find((l) => l.id === glampingId)!, [], []),
    ).toBe(false);
    hostPause(glampingId, false);
    expect(
      isVisibleToTravelers(getState().listings.find((l) => l.id === glampingId)!, [], []),
    ).toBe(true);

    // Archive -> hidden -> Restore -> visible
    await archiveListing(houseId, true);
    expect(getState().listings.find((l) => l.id === houseId)?.status).toBe("archived");
    await archiveListing(houseId, false);
    expect(getState().listings.find((l) => l.id === houseId)?.status).toBe("published");

    // Host calendar: block 2 dates -> verify blocked -> unblock
    const blockedDay1 = addDays(today, 12);
    const blockedDay2 = addDays(today, 13);
    setBlockedDatesBatch(cottageId, [blockedDay1, blockedDay2], "block", "Плановий ремонт");
    expect(getState().listings.find((l) => l.id === cottageId)?.blockedDates).toContain(
      blockedDay1,
    );
    expect(
      bookingIssue(
        getState().listings.find((l) => l.id === cottageId)!,
        getState().bookings,
        blockedDay1,
        addDays(blockedDay2, 1),
        2,
      ),
    ).toContain("закрита");
    setBlockedDatesBatch(cottageId, [blockedDay1, blockedDay2], "unblock");
    expect(getState().listings.find((l) => l.id === cottageId)?.blockedDates).not.toContain(
      blockedDay1,
    );

    // =========================================================================
    // PHASE B: TRAVELER — Discover listings, favorites, bookings, cancel, messaging, profile
    // =========================================================================
    loginAs(travelerUser);

    // All 4 created properties are discoverable by travelers across categories & cities
    const visibleCatalog = getState().listings.filter((l) => isVisibleToTravelers(l, [], []));
    expect(visibleCatalog).toHaveLength(4);
    expect(visibleCatalog.map((l) => l.category).sort()).toEqual([
      "apartment",
      "cottage",
      "glamping",
      "house",
    ]);

    // Favorites toggle
    toggleFavorite(cottageId);
    expect(getState().favorites).toContain(cottageId);
    toggleFavorite(cottageId);
    expect(getState().favorites).not.toContain(cottageId);
    toggleFavorite(cottageId);

    // Traveler updates profile
    updateProfile(travelerUser.id, { city: "Одеса", about: "Оновлений профіль мандрівника" });
    expect(getState().users.find((u) => u.id === travelerUser.id)?.city).toBe("Одеса");

    // Booking 1 (Cottage, 3 nights: 3 * 3500 = 10,500 UAH -> 10% commission = 1,050 UAH)
    const b1From = addDays(today, 15);
    const b1To = addDays(today, 18);
    const b1Id = createBooking(cottageId, b1From, b1To, 2, { paymentMethod: "cash" });
    const b1 = getState().bookings.find((b) => b.id === b1Id)!;
    expect(b1.total).toBe(10500);
    expect(b1.commissionPct).toBe(10);
    expect(b1.commission).toBe(1050);
    expect(b1.providerFee).toBe(0);
    expect(b1.status).toBe("confirmed");
    expect(
      getState().notifications.some(
        (n) => n.userId === travelerUser.id && Boolean(n.link?.startsWith("/account/bookings")),
      ),
    ).toBe(true);

    // Booking 2 (Apartment, 2 nights) — Traveler will cancel -> dates freed, 0 commission
    const b2From = addDays(today, 22);
    const b2To = addDays(today, 24);
    const b2Id = createBooking(apartmentId, b2From, b2To, 2, { paymentMethod: "card_to_owner" });
    await cancelBookingWithPolicyRefund(b2Id, "traveler", "Змінилися плани поїздки");
    expect(getState().bookings.find((b) => b.id === b2Id)?.status).toBe("cancelled");
    expect(
      bookingIssue(
        getState().listings.find((l) => l.id === apartmentId)!,
        getState().bookings,
        b2From,
        b2To,
        2,
      ),
    ).toBe("");
    expect((getState().commissionEntries ?? []).some((c) => c.bookingId === b2Id)).toBe(false);

    // Booking 3 (House, pending request) — Host will reject -> 0 commission
    const b3From = addDays(today, 28);
    const b3To = addDays(today, 30);
    const b3Id = createBooking(houseId, b3From, b3To, 4, {
      paymentMethod: "cash",
      initialStatus: "pending",
    });
    expect(getState().bookings.find((b) => b.id === b3Id)?.status).toBe("pending");

    // Booking 4 (Glamping, 2 nights) — No-show -> 0 commission
    const b4From = addDays(today, 35);
    const b4To = addDays(today, 37);
    const b4Id = createBooking(glampingId, b4From, b4To, 2, { paymentMethod: "cash" });

    // Traveler sends message to host -> Host replies
    sendTravelerMessage(cottageId, "Добрий день! Чи є можливість пізнього заїзду о 20:00?");
    const thread = getState().threads.find((t) => t.listingId === cottageId)!;
    expect(thread).toBeTruthy();
    expect(thread.messages).toHaveLength(1);

    loginAs(hostUser);
    sendThreadMessage(thread.id, "Вітаю! Так, зустрінемо вас о 20:00 без проблем.");
    expect(getState().threads.find((t) => t.id === thread.id)?.messages).toHaveLength(2);

    // Host rejects pending request B3 -> 0 commission
    rejectBooking(b3Id, "Об'єкт на технічному обслуговуванні");
    expect(getState().bookings.find((b) => b.id === b3Id)?.status).toBe("rejected");
    expect((getState().commissionEntries ?? []).some((c) => c.bookingId === b3Id)).toBe(false);

    // =========================================================================
    // PHASE C: 10% DIRECT-TO-OWNER COMMISSION DUAL-CONFIRMATION LIFECYCLE
    // =========================================================================
    // Host marks check-in for B1
    markBookingCheckedIn(b1Id);
    expect(getState().bookings.find((b) => b.id === b1Id)?.status).toBe("checked_in");

    // Step 3: Traveler confirms direct payment to host & stay (ONLY 1 side so far!)
    loginAs(travelerUser);
    const travConfirm = submitStayConfirmation(b1Id, "traveler", "confirmed", {
      note: "Оплатив власнику готівкою на місці, все чудово",
    });
    expect(travConfirm.status).toBe("awaiting_stay_confirmation");
    expect(travConfirm.commissionAccrued).toBe(false);
    // CRITICAL: Single-side confirmation MUST NOT accrue commission!
    expect((getState().commissionEntries ?? []).filter((c) => c.bookingId === b1Id)).toHaveLength(
      0,
    );

    // Step 4 & 5: Host ALSO confirms receiving direct payment & stay -> Paid + Completed + 10% Commission!
    loginAs(hostUser);
    const hostConfirm = submitStayConfirmation(b1Id, "host", "confirmed", {
      note: "Отримав повну оплату на місці",
    });
    expect(hostConfirm.status).toBe("completed");
    expect(hostConfirm.commissionAccrued).toBe(true);

    const completedB1 = getState().bookings.find((b) => b.id === b1Id)!;
    expect(completedB1.status).toBe("completed");
    // Direct guest-to-owner payment must NOT be auto-marked paid solely from stay confirmation
    expect(completedB1.hostPaymentStatus).toBe("awaiting_onsite");
    expect(completedB1.paymentStatus).not.toBe("paid");
    // Owner explicitly confirms receiving direct payment separately
    updateHostPaymentStatus(b1Id, "owner_confirmed", "Отримав повну оплату на місці");
    expect(getState().bookings.find((b) => b.id === b1Id)?.hostPaymentStatus).toBe(
      "owner_confirmed",
    );

    // Step 6: Verify EXACT 10% commission = 1,050 UAH accrued ONCE
    const b1Commissions = (getState().commissionEntries ?? []).filter((c) => c.bookingId === b1Id);
    expect(b1Commissions).toHaveLength(1);
    const entry = b1Commissions[0]!;
    expect(entry.bookingTotal).toBe(10500);
    expect(entry.commissionPct).toBe(10);
    expect(entry.commissionAmount).toBe(1050);
    expect(entry.paidAmount).toBe(0);
    expect(entry.status).toBe("unpaid");

    // Anti-duplication check: trying to re-complete MUST NOT duplicate commission
    loginAs(adminUser);
    setBookingStatus(b1Id, "completed");
    expect((getState().commissionEntries ?? []).filter((c) => c.bookingId === b1Id)).toHaveLength(
      1,
    );

    // Verify no-show (B4) accrues 0 commission
    loginAs(hostUser);
    submitStayConfirmation(b4Id, "host", "no_show", { note: "Гість не заїхав" });
    loginAs(travelerUser);
    submitStayConfirmation(b4Id, "traveler", "no_show", { note: "Не зміг приїхати" });
    expect(getState().bookings.find((b) => b.id === b4Id)?.status).toBe("no_show");
    expect((getState().commissionEntries ?? []).some((c) => c.bookingId === b4Id)).toBe(false);

    // Verify disputed booking accrues 0 automatic commission
    const b5Id = createBooking(apartmentId, addDays(today, 40), addDays(today, 42), 2);
    openBookingDispute(b5Id, "payment", "Неузгоджена сума");
    expect(getState().bookings.find((b) => b.id === b5Id)?.status).toBe("needs_review");
    expect((getState().commissionEntries ?? []).some((c) => c.bookingId === b5Id)).toBe(false);

    // Step 7: Host sees commission debt = 1,050 UAH & notifies transfer
    loginAs(hostUser);
    const hostSummaryBefore = calcHostCommissionSummary(
      getState().bookings.filter((b) => b.hostId === hostUser.id),
      (getState().commissionEntries ?? []).filter((c) => c.hostId === hostUser.id),
    );
    expect(hostSummaryBefore.totalAccrued).toBe(1050);
    expect(hostSummaryBefore.currentDebt).toBe(1050);
    expect(hostSummaryBefore.totalPaid).toBe(0);
    expect(
      getState().notifications.some(
        (n) =>
          n.userId === hostUser.id &&
          n.event === "commission_accrued" &&
          Boolean(n.link?.startsWith("/host/commissions")),
      ),
    ).toBe(true);

    createTicket(
      "host",
      "Підтвердження сплати комісії (PB-E2E-1050)",
      `Нарахування: ${entry.id}\nСума: 1050 UAH`,
    );

    // Step 8 & 9: Admin sees unpaid 1,050 UAH commission -> marks as received (paid)
    loginAs(adminUser);
    const controlBefore = calcControlCommissionMetrics(
      getState().bookings,
      getState().commissionEntries ?? [],
      getState().commissionPayments ?? [],
    );
    expect(controlBefore.totalAccrued).toBe(1050);
    expect(controlBefore.totalDebt).toBe(1050);
    expect(controlBefore.totalReceived).toBe(0);

    recordCommissionPayment(entry.id, {
      amount: 1050,
      paymentDate: today,
      reference: "PB-E2E-1050",
      note: "Підтверджено надходження комісії 10% на рахунок ROVVELA",
    });

    const paidEntry = (getState().commissionEntries ?? []).find((c) => c.id === entry.id)!;
    expect(paidEntry.status).toBe("paid");
    expect(paidEntry.paidAmount).toBe(1050);
    expect(paidEntry.paidAt).toBeTruthy();

    const controlAfter = calcControlCommissionMetrics(
      getState().bookings,
      getState().commissionEntries ?? [],
      getState().commissionPayments ?? [],
    );
    expect(controlAfter.totalAccrued).toBe(1050);
    expect(controlAfter.totalReceived).toBe(1050);
    expect(controlAfter.totalDebt).toBe(0);

    const hostSummaryAfter = calcHostCommissionSummary(
      getState().bookings.filter((b) => b.hostId === hostUser.id),
      (getState().commissionEntries ?? []).filter((c) => c.hostId === hostUser.id),
    );
    expect(hostSummaryAfter.currentDebt).toBe(0);
    expect(hostSummaryAfter.totalPaid).toBe(1050);

    // Verify real accounts untouched
    expect(getState().users.find((u) => u.email === "buyallse@gmail.com")?.role).toBe("traveler");
    expect(getState().users.find((u) => u.email === "klapchyk@gmail.com")?.role).toBe("admin");
  });

  it("3. renders Traveler, Host, and Admin workspace routes with mobile nav, real data, and clean sign-out", async () => {
    const { hostUser, travelerUser, adminUser } = seedCleanE2EActors();

    // Seed 1 listing + 1 completed booking with 10% commission so every cabinet has real content
    loginAs(hostUser);
    acceptHostLegalAgreement();
    saveDraft({
      listingId: "",
      step: 9,
      agreed: true,
      savedAt: "",
      form: buildListingForm({
        category: "cottage",
        title: "Вілла Карпатський Світанок (TEST)",
        city: "Яремче",
        region: "ivano-frankivsk",
        price: 3000,
        guests: 4,
        lat: 48.448,
        lng: 24.553,
      }),
    });
    const listingId = submitDraft();

    loginAs(travelerUser);
    const today = toISODate(new Date());
    const bookingId = createBooking(listingId, addDays(today, 10), addDays(today, 13), 2);
    submitStayConfirmation(bookingId, "traveler", "confirmed");
    loginAs(hostUser);
    submitStayConfirmation(bookingId, "host", "confirmed");

    // 1. Traveler Cabinet UI (/account/bookings)
    loginAs(travelerUser);
    await renderAt("/account/bookings");
    loginAs(travelerUser);
    await waitFor(() => {
      expect(screen.getByText(/Вілла Карпатський Світанок/i)).toBeTruthy();
      expect(
        screen.getByText(/Обидві сторони підтвердили проживання та пряму оплату/i),
      ).toBeTruthy();
      expect(screen.getByTestId("traveler-mobile-bottom-nav")).toBeTruthy();
    });
    cleanup();

    // 2. Host Cabinet UI (/host/commissions)
    loginAs(hostUser);
    await renderAt("/host/commissions");
    loginAs(hostUser);
    await waitFor(() => {
      expect(screen.getByText(/Вілла Карпатський Світанок/i)).toBeTruthy();
      expect(screen.getByTestId("host-mobile-bottom-nav")).toBeTruthy();
    });
    cleanup();

    // 3. Admin Cabinet UI (/control/commissions)
    loginAs(adminUser);
    await renderAt("/control/commissions");
    loginAs(adminUser);
    await waitFor(() => {
      expect(screen.getAllByText(/Тестовий Власник Карпат/i).length).toBeGreaterThan(0);
      expect(screen.getByTestId("control-mobile-bottom-nav")).toBeTruthy();
    });
    cleanup();

    // 4. Sign out cleanly resets auth session
    await logoutAccount();
    expect(getState().role).toBeNull();
  });
});
