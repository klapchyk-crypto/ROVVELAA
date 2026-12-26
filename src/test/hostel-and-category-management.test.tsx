import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AdminCategoriesPage } from "@/cabinets/admin/AdminFinanceDisputesAndSystem";
import { AMENITY_LABELS, CATEGORIES, CATEGORY_MAP } from "@/modules/shared/catalog";
import { COVER, galleryFor } from "@/modules/shared/photos";
import { FULL_ADMIN_PERMISSIONS, isVisibleToTravelers, validateForm } from "@/modules/shared/rules";
import * as storeLib from "@/modules/shared/store";
import type { ListingForm } from "@/modules/shared/types";
import { CATEGORY_ICON } from "@/modules/shared/ui/category-icon";
import { routeTree } from "@/routeTree.gen";

const ROOT = process.cwd();

function futureDate(daysAhead: number): string {
  const d = new Date(Date.now() + daysAhead * 86_400_000);
  return d.toISOString().slice(0, 10);
}

function makeHostelForm(overrides: Partial<ListingForm> = {}): ListingForm {
  return {
    category: "hostel",
    title: "Затишний хостел у центрі Львова",
    description:
      "Сучасний хостел поруч із площею Ринок: просторі капсульні ліжка, індивідуальні шафки, швидкий інтернет, спільна кухня та рецепція 24/7.",
    guests: 12,
    sleeps: 12,
    bedrooms: 0,
    beds: 12,
    bathrooms: 3,
    features: ["Історичний центр", "Спільна зона відпочинку"],
    country: "Україна",
    region: "lviv",
    city: "Львів",
    address: "вул. Староєврейська, 18",
    lat: 49.8405,
    lng: 24.0322,
    photos: [
      "https://images.rovvela.test/hostel-1.jpg",
      "https://images.rovvela.test/hostel-2.jpg",
      "https://images.rovvela.test/hostel-3.jpg",
    ],
    amenities: ["wifi", "kitchen", "lockers", "reception24", "shower"],
    price: 480,
    currency: "UAH",
    includedGuests: 1,
    extraGuestFee: 450,
    minNights: 1,
    deposit: 0,
    cancellation: "flexible",
    checkIn: "14:00",
    checkOut: "11:00",
    blockedDates: [],
    seasonal: [],
    acceptedPaymentMethods: ["cash", "card_to_owner"],
    ...overrides,
  };
}

function signInAsHost(uid = "uid-host-hostel") {
  storeLib.setState((prev) => ({
    ...prev,
    role: "host",
    users: [
      ...prev.users.filter((u) => u.id !== uid && u.uid !== uid),
      {
        id: uid,
        uid,
        name: "Олег Власник Хостелу",
        email: "hostel-owner@rovvela.test",
        phone: "+380671112233",
        role: "host",
        canHost: true,
        status: "active",
        city: "Львів",
        joinedAt: "2026-01-10",
        lastActive: "2026-12-20T10:00:00",
        about: "Власник хостелу",
        activity: [],
      },
    ],
  }));

  storeLib.setAuthSessionForTests({
    authReady: true,
    uid,
    email: "hostel-owner@rovvela.test",
    emailVerified: true,
    displayName: "Олег Власник Хостелу",
    photoURL: null,
    isAdmin: false,
    accountRole: "host",
    canHost: true,
    isTester: false,
    passwordRecovery: false,
    dbSeeded: true,
    syncing: false,
  });

  const hostVersion = storeLib.getCurrentHostAgreementVersion(storeLib.getState());
  storeLib.acceptHostLegalAgreement(hostVersion);
}

function signInAsTraveler(uid = "uid-traveler-hostel") {
  storeLib.setState((prev) => ({
    ...prev,
    role: "traveler",
    users: [
      ...prev.users.filter((u) => u.id !== uid && u.uid !== uid),
      {
        id: uid,
        uid,
        name: "Марія Мандрівниця",
        email: "maria@rovvela.test",
        phone: "+380679998877",
        role: "traveler",
        canHost: false,
        status: "active",
        city: "Київ",
        joinedAt: "2026-01-15",
        lastActive: "2026-12-21T10:00:00",
        about: "Подорожую Україною",
        activity: [],
      },
    ],
  }));

  storeLib.setAuthSessionForTests({
    authReady: true,
    uid,
    email: "maria@rovvela.test",
    emailVerified: true,
    displayName: "Марія Мандрівниця",
    photoURL: null,
    isAdmin: false,
    accountRole: "traveler",
    canHost: false,
    isTester: false,
    passwordRecovery: false,
    dbSeeded: true,
    syncing: false,
  });
}

function signInAsAdmin(uid = "uid-primary-admin") {
  storeLib.setState((prev) => ({
    ...prev,
    role: "admin",
    users: [
      ...prev.users.filter((u) => u.id !== uid && u.uid !== uid),
      {
        id: uid,
        uid,
        name: "Головний Адмін",
        email: "klapchyk@gmail.com",
        phone: "+380501234567",
        role: "admin",
        canHost: true,
        isPrimaryAdmin: true,
        status: "active",
        city: "Київ",
        joinedAt: "2026-01-01",
        lastActive: "2026-12-25T10:00:00",
        about: "Primary Admin",
        activity: [],
      },
    ],
  }));

  storeLib.setAuthSessionForTests({
    authReady: true,
    uid,
    email: "klapchyk@gmail.com",
    emailVerified: true,
    displayName: "Головний Адмін",
    photoURL: null,
    isAdmin: true,
    isPrimaryAdmin: true,
    adminPermissions: FULL_ADMIN_PERMISSIONS,
    accountRole: "admin",
    canHost: true,
    isTester: false,
    passwordRecovery: false,
    dbSeeded: true,
    syncing: false,
  });
}

async function renderAt(initialEntry: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [initialEntry] }),
    context: { queryClient },
  });
  await router.load();
  const utils = render(<RouterProvider router={router} />);
  return { ...utils, router };
}

describe("Hostels category («Хостели») & Admin category visibility management", () => {
  beforeEach(() => {
    storeLib.resetDemo();
  });

  afterEach(() => {
    cleanup();
    storeLib.resetDemo();
  });

  it("registers «Хостел» across catalog, icons, photos, validation, and Supabase migration 0021", () => {
    const def = CATEGORY_MAP.hostel;
    expect(def).toBeDefined();
    expect(def.label).toBe("Хостел");
    expect(def.plural).toBe("Хостели");
    expect(def.sleepsLabel).toBe("Кількість місць");
    expect(CATEGORIES.some((c) => c.id === "hostel")).toBe(true);
    expect(CATEGORY_ICON.hostel).toBeDefined();
    expect(COVER.hostel).toBeTruthy();
    expect(galleryFor("hostel", 0).length).toBeGreaterThanOrEqual(2);
    expect(AMENITY_LABELS["lockers"]).toBeTruthy();
    expect(AMENITY_LABELS["reception24"]).toBeTruthy();

    // Hostels should validate cleanly even with bedrooms = 0
    const issues = validateForm(makeHostelForm({ bedrooms: 0 }), storeLib.getState().settings);
    expect(issues).toEqual([]);

    // Supabase migration 0021 updates ONLY the single-column category CHECK constraint safely
    const migPath = resolve(ROOT, "supabase/migrations/202604210021_add_hostel_category.sql");
    expect(existsSync(migPath)).toBe(true);
    const sql = readFileSync(migPath, "utf-8");
    expect(sql).toContain("'hostel'");
    expect(sql).toContain("drop constraint if exists listings_category_check");
    expect(sql).toContain("add constraint listings_category_check");
    expect(sql).toContain("con.conkey = array[att.attnum]");
    expect(sql).toContain("ilike '%apartment%'");
    expect(sql).toContain("ilike '%rvpark%'");
    expect(sql).not.toContain("\\bcategory\\b");
  });

  it("supports creating, editing, filtering on HomePage, and booking a «Хостел» listing", async () => {
    signInAsHost();

    // 1. Create a hostel listing with photos, description, address, price, capacity & amenities
    const hostelId = await storeLib.submitDraftAsync({
      step: 9,
      form: makeHostelForm(),
      agreed: true,
      updatedAt: new Date().toISOString(),
    });
    const created = storeLib.getState().listings.find((l) => l.id === hostelId);
    expect(created).toBeDefined();
    expect(created?.category).toBe("hostel");
    expect(created?.status).toBe("published");
    expect(created?.sleeps).toBe(12);
    expect(created?.photos).toHaveLength(3);
    expect(created?.amenities).toContain("lockers");

    // 2. Edit the hostel listing (price, capacity, title)
    await storeLib.submitDraftAsync({
      listingId: hostelId,
      step: 9,
      form: makeHostelForm({
        title: "Оновлений хостел біля площі Ринок",
        price: 550,
        sleeps: 16,
        guests: 16,
      }),
      agreed: true,
      updatedAt: new Date().toISOString(),
    });
    const updated = storeLib.getState().listings.find((l) => l.id === hostelId);
    expect(updated?.title).toBe("Оновлений хостел біля площі Ринок");
    expect(updated?.price).toBe(550);
    expect(updated?.sleeps).toBe(16);

    // 3. Render HomePage in list mode and verify «Хостели» appears in category tabs AND search filters
    const { router } = await renderAt("/?view=list");
    const hostelTab = await screen.findByRole("tab", { name: "Хостели" });
    expect(hostelTab).toBeTruthy();

    // Open Filters popover and verify «Хостели» is inside search filters
    fireEvent.click(screen.getByTestId("filters-popover-trigger"));
    const filterHostelBtn = await screen.findByTestId("filter-cat-hostel");
    expect(filterHostelBtn.textContent).toContain("Хостели");

    // Filter by «Хостели» and verify the hostel listing is displayed
    fireEvent.click(filterHostelBtn);
    await waitFor(() => {
      expect(router.state.location.search).toMatchObject({ cat: "hostel" });
    });
    expect(await screen.findByText("Оновлений хостел біля площі Ринок")).toBeTruthy();

    // 4. Book the hostel listing as a traveler using the existing booking engine
    signInAsTraveler();
    const bookingId = storeLib.createBooking(hostelId, futureDate(5), futureDate(7), 2, {
      paymentMethod: "cash",
    });
    const booking = storeLib.getState().bookings.find((b) => b.id === bookingId);
    expect(booking).toBeDefined();
    expect(booking?.listingId).toBe(hostelId);
    expect(booking?.guests).toBe(2);
    expect(booking?.total).toBeGreaterThan(0);
  });

  it("lets admin toggle «Місце для намету» off & on without deleting listings, users, or booking history", async () => {
    // Prepare a real tent listing, host, traveler, and booking before disabling the category
    signInAsHost("uid-tent-host");
    const tentListingId = await storeLib.submitDraftAsync({
      step: 9,
      form: makeHostelForm({
        category: "tent",
        title: "Галявина для наметів біля Пруту",
        address: "ур. Поляна, 4",
        price: 350,
        guests: 6,
        sleeps: 6,
        amenities: ["parking", "water", "firepit"],
        features: ["Берег річки", "Дика природа"],
      }),
      agreed: true,
      updatedAt: new Date().toISOString(),
    });

    signInAsTraveler("uid-tent-guest");
    const tentBookingId = storeLib.createBooking(tentListingId, futureDate(10), futureDate(12), 2, {
      paymentMethod: "cash",
    });

    const usersCountBefore = storeLib.getState().users.length;
    const listingsCountBefore = storeLib.getState().listings.length;
    const bookingsCountBefore = storeLib.getState().bookings.length;

    // Sign in as admin and open AdminCategoriesPage (/control/categories)
    signInAsAdmin();
    render(<AdminCategoriesPage />);

    const tentSwitch = await screen.findByTestId("toggle-category-tent");
    expect(tentSwitch.getAttribute("aria-checked")).toBe("true");
    expect(screen.getByTestId("toggle-category-hostel").getAttribute("aria-checked")).toBe("true");

    // Disable «Місце для намету»
    fireEvent.click(tentSwitch);
    await waitFor(() => {
      expect(storeLib.getState().disabledCategories).toContain("tent");
      expect(screen.getByTestId("toggle-category-tent").getAttribute("aria-checked")).toBe("false");
    });

    // Verify ZERO data loss: listing, users, and booking history all remain completely intact
    const stateAfterDisable = storeLib.getState();
    expect(stateAfterDisable.listings.length).toBe(listingsCountBefore);
    expect(stateAfterDisable.listings.find((l) => l.id === tentListingId)).toBeDefined();
    expect(stateAfterDisable.users.length).toBe(usersCountBefore + 1); // +1 admin added above
    expect(stateAfterDisable.bookings.length).toBe(bookingsCountBefore);
    expect(stateAfterDisable.bookings.find((b) => b.id === tentBookingId)).toBeDefined();

    // Public catalog hides disabled category listing
    const tentListing = stateAfterDisable.listings.find((l) => l.id === tentListingId)!;
    expect(isVisibleToTravelers(tentListing, stateAfterDisable.disabledCategories, [])).toBe(false);

    // HomePage hides «Місця для наметів» from tabs & search filters while keeping «Хостели»
    cleanup();
    await renderAt("/?view=list");
    expect(await screen.findByRole("tab", { name: "Хостели" }, { timeout: 5000 })).toBeTruthy();
    expect(screen.queryByRole("tab", { name: "Місця для наметів" })).toBeNull();
    fireEvent.click(screen.getByTestId("filters-popover-trigger"));
    expect(await screen.findByTestId("filter-cat-hostel")).toBeTruthy();
    expect(screen.queryByTestId("filter-cat-tent")).toBeNull();

    // Host creating a new listing does NOT see disabled «Місце для намету», but DOES see «Хостел»
    cleanup();
    await renderAt("/host/add");
    act(() => {
      signInAsHost("uid-tent-host");
    });
    expect(await screen.findByTestId("wizard-cat-hostel", {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.queryByTestId("wizard-cat-tent")).toBeNull();

    // Host editing an existing tent listing STILL sees its assigned category with hidden notice
    cleanup();
    await renderAt(`/host/listings/${tentListingId}/edit`);
    act(() => {
      signInAsHost("uid-tent-host");
    });
    const existingTentBtn = await screen.findByTestId("wizard-cat-tent", {}, { timeout: 5000 });
    expect(existingTentBtn).toBeTruthy();
    expect(existingTentBtn.textContent).toContain("Приховано в каталозі");

    // Re-enable «Місце для намету» and confirm visibility immediately returns
    act(() => {
      signInAsAdmin();
      storeLib.toggleCategory("tent", "Місце для намету");
    });
    expect(storeLib.getState().disabledCategories).not.toContain("tent");
    expect(
      isVisibleToTravelers(tentListing, storeLib.getState().disabledCategories, []),
    ).toBe(true);
  }, 15_000);
});
