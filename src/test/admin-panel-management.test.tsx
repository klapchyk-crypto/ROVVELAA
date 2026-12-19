import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DEMO_ACCOUNT } from "@/modules/shared/catalog";
import {
  adminDeleteBooking,
  adminDeleteUser,
  adminUpdateListing,
  createBooking,
  deleteListing,
  getState,
  moderate,
  resetDemo,
  setAuthSessionForTests,
  setBookingStatus,
  setRole,
  setState,
  setUserStatus,
  updateSettings,
} from "@/modules/shared/store";
import { routeTree } from "@/routeTree.gen";
import { buildTestFixtureState } from "./fixtures";

async function renderAt(path: string, applySession?: () => void) {
  if (applySession) applySession();
  const history = createMemoryHistory({ initialEntries: [path] });
  const router = createRouter({
    routeTree,
    history,
    context: { queryClient: new QueryClient() },
  });
  await router.load();
  const res = render(<RouterProvider router={router} />);
  // Let root initAuth() settle once, then apply deterministic test session
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
    if (applySession) applySession();
  });
  return { router, ...res };
}

function signInAsAdmin() {
  setAuthSessionForTests({
    uid: DEMO_ACCOUNT.admin,
    email: "klapchyk@gmail.com",
    displayName: "Ірина Бондар",
    emailVerified: true,
    isAdmin: true,
    accountRole: "admin",
    canHost: true,
    authReady: true,
    syncing: false,
  });
  setRole("admin");
}

function signOutGuest() {
  setAuthSessionForTests({
    uid: null,
    email: null,
    displayName: null,
    photoURL: null,
    emailVerified: false,
    isAdmin: false,
    accountRole: null,
    canHost: false,
    authReady: true,
    syncing: false,
  });
}

describe("ROVVELA CONTROL Admin Panel Management & Profile Navigation", () => {
  beforeEach(() => {
    resetDemo();
    setState(() => buildTestFixtureState());
    signInAsAdmin();
  });

  afterEach(() => {
    cleanup();
    signOutGuest();
    resetDemo();
  });

  it("updates global commission rate cleanly, records history, rejects invalid rates, and renders dynamically across admin pages", async () => {
    expect(() => updateSettings({ commissionPct: -5 })).toThrow();
    expect(() => updateSettings({ commissionPct: 65 })).toThrow();

    updateSettings({ commissionPct: 12 });

    const state = getState();
    expect(state.settings.commissionPct).toBe(12);
    expect(
      (state.commissionRateHistory ?? []).some((h) => h.newPct === 12 && h.scope === "global"),
    ).toBe(true);

    const view = await renderAt("/control/commissions", signInAsAdmin);
    await waitFor(() => {
      expect(screen.getAllByText(/Фінанси та комісії/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/12%/).length).toBeGreaterThan(0);
    });
    view.unmount();

    const settingsView = await renderAt("/control/settings", signInAsAdmin);
    await waitFor(() => {
      expect(screen.getAllByText(/Налаштування платформи/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/12%/).length).toBeGreaterThan(0);
    });
    settingsView.unmount();

    const analyticsView = await renderAt("/control/analytics", signInAsAdmin);
    await waitFor(() => {
      expect(screen.getAllByText(/Аналітика платформи/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/12%/).length).toBeGreaterThan(0);
    });
    analyticsView.unmount();
  });

  it("supports admin listing edit, moderation with mandatory reasons, and safe deletion", () => {
    // 1. Admin edit listing
    adminUpdateListing("l-2", {
      title: "Оновлений лофт у центрі Львова",
      price: 2450,
      guests: 5,
    });
    const updated = getState().listings.find((l) => l.id === "l-2");
    expect(updated?.title).toBe("Оновлений лофт у центрі Львова");
    expect(updated?.price).toBe(2450);
    expect(updated?.guests).toBe(5);
    expect(getState().audit[0]?.target).toBe("Оновлений лофт у центрі Львова");

    // 2. Moderation workflow: fixes -> approve -> reject
    moderate("l-2", "fixes", "Додайте чіткіші фото спальні");
    expect(getState().listings.find((l) => l.id === "l-2")?.status).toBe("needs_fixes");
    expect(getState().listings.find((l) => l.id === "l-2")?.moderationNote).toContain("фото");

    moderate("l-2", "approve", "Схвалено адміністратором");
    expect(getState().listings.find((l) => l.id === "l-2")?.status).toBe("published");

    moderate("l-2", "reject", "Некоректні умови");
    expect(getState().listings.find((l) => l.id === "l-2")?.status).toBe("rejected");

    // 3. Safe delete listing: blocks if active booking exists (l-7 has confirmed RV-1041)
    expect(() => deleteListing("l-7")).toThrow(/активними бронюваннями/i);
    expect(getState().listings.some((l) => l.id === "l-7")).toBe(true);

    // Allows safe delete when no active bookings exist (l-2 has none)
    deleteListing("l-2");
    expect(getState().listings.some((l) => l.id === "l-2")).toBe(false);
    expect(getState().audit[0]?.action).toMatch(/Видалено об'єкт/i);
  });

  it("protects real completed/active bookings while allowing cancel and safe deletion of test or erroneous bookings", () => {
    // Cannot delete active confirmed booking directly without cancelling first
    expect(() => adminDeleteBooking("RV-1041", "Тест")).toThrow(/активн|завершен|скасуйте/i);

    // Cannot delete completed paid booking with financial/commission history
    expect(() => adminDeleteBooking("RV-1040", "Тест")).toThrow(/історі|фінанс|завершен|коміс/i);

    // Can cancel active booking cleanly
    setBookingStatus("RV-1041", "cancelled");
    expect(getState().bookings.find((b) => b.id === "RV-1041")?.status).toBe("cancelled");

    // Once cancelled (and no paid/commission ledger attached), admin can safely delete erroneous record
    adminDeleteBooking("RV-1041", "Помилкове тестове бронювання");
    expect(getState().bookings.some((b) => b.id === "RV-1041")).toBe(false);
    expect(getState().audit[0]?.action).toMatch(/Видалено.*бронювання/i);

    // Real completed booking RV-1040 remains untouched
    expect(getState().bookings.some((b) => b.id === "RV-1040")).toBe(true);
  });

  it("blocks/unblocks users and guards safe user deletion against admins, self, and accounts with real records", () => {
    // Cannot delete admin or self
    expect(() => adminDeleteUser(DEMO_ACCOUNT.admin, "Тест")).toThrow(/адміністратора|власний/i);

    // Cannot delete host with real listings
    expect(() => adminDeleteUser(DEMO_ACCOUNT.host, "Тест")).toThrow(/об'єкти/i);

    // Cannot delete traveler with real bookings
    expect(() => adminDeleteUser(DEMO_ACCOUNT.traveler, "Тест")).toThrow(/бронювання/i);

    // Add a clean test user with zero real listings/bookings/commissions
    setState((current) => ({
      ...current,
      users: [
        ...current.users,
        {
          id: "u-test-err",
          uid: "u-test-err",
          name: "Тестовий Користувач",
          email: "erroneous@rovvela.test",
          phone: "",
          role: "traveler",
          canHost: false,
          status: "active",
          city: "Київ",
          joinedAt: "2026-04-01",
          lastActive: "2026-04-01T10:00:00",
          about: "",
          activity: [],
        },
      ],
    }));

    // Block -> Unblock works
    setUserStatus("u-test-err", "blocked", "Перевірка блокування");
    expect(getState().users.find((u) => u.id === "u-test-err")?.status).toBe("blocked");
    setUserStatus("u-test-err", "active", "Зняття блокування");
    expect(getState().users.find((u) => u.id === "u-test-err")?.status).toBe("active");

    // Safe delete works for empty/erroneous account
    adminDeleteUser("u-test-err", "Помилкова тестова реєстрація");
    expect(getState().users.some((u) => u.id === "u-test-err")).toBe(false);
    expect(getState().audit[0]?.action).toMatch(/Видалено.*користувача/i);
  });

  it("renders all key admin sections (/control/moderation, /control/listings, /control/bookings, /control/users, /control/commissions) without 404", async () => {
    const cases: Array<[string, RegExp]> = [
      ["/control/moderation", /Модерація об'єктів/i],
      ["/control/listings", /Об'єкти розміщення/i],
      ["/control/bookings", /Усі бронювання/i],
      ["/control/users", /Користувачі/i],
      ["/control/commissions", /Фінанси та комісії/i],
    ];

    for (const [path, heading] of cases) {
      const v = await renderAt(path, signInAsAdmin);
      await waitFor(() => {
        expect(screen.getAllByText(heading).length).toBeGreaterThan(0);
      });
      v.unmount();
    }
  });

  it("renders unified Airbnb profile menu accurately by role and never shows Кабінет мандрівника", async () => {
    const openMenu = (el: HTMLElement) => {
      fireEvent.pointerDown(el, { button: 0, ctrlKey: false });
      fireEvent.keyDown(el, { key: "Enter" });
    };

    // 1. Guest
    let v = await renderAt("/", signOutGuest);
    openMenu(await screen.findByTestId("profile-menu-trigger"));
    await waitFor(() => {
      expect(screen.getByText(/Увійти або зареєструватися/i)).toBeTruthy();
      expect(screen.getByText(/Стати власником \/ Здавати житло/i)).toBeTruthy();
    });
    expect(screen.queryByText(/Кабінет мандрівника/i)).toBeNull();
    expect(screen.queryByText(/Кабінет власника/i)).toBeNull();
    expect(screen.queryByText(/Адмін-панель/i)).toBeNull();
    v.unmount();

    // 2. Regular user (buyallse@gmail.com)
    const signInTraveler = () => {
      setAuthSessionForTests({
        uid: DEMO_ACCOUNT.traveler,
        email: "buyallse@gmail.com",
        displayName: "Мандрівник",
        emailVerified: true,
        isAdmin: false,
        accountRole: "traveler",
        canHost: false,
        authReady: true,
        syncing: false,
      });
      setRole("traveler");
    };
    v = await renderAt("/", signInTraveler);
    openMenu(await screen.findByTestId("profile-menu-trigger"));
    await waitFor(() => {
      expect(screen.getByText(/Мої бронювання/i)).toBeTruthy();
      expect(screen.getByText(/Мій профіль/i)).toBeTruthy();
      expect(screen.getByText(/Стати власником \/ Здавати житло/i)).toBeTruthy();
      expect(screen.getByText(/Вийти/i)).toBeTruthy();
    });
    expect(screen.queryByText(/Кабінет мандрівника/i)).toBeNull();
    expect(screen.queryByText(/Кабінет власника/i)).toBeNull();
    expect(screen.queryByText(/Адмін-панель/i)).toBeNull();
    v.unmount();

    // 3. Host
    const signInHost = () => {
      setAuthSessionForTests({
        uid: DEMO_ACCOUNT.host,
        email: "host1@rovvela.test",
        displayName: "Власник",
        emailVerified: true,
        isAdmin: false,
        accountRole: "host",
        canHost: true,
        authReady: true,
        syncing: false,
      });
      setRole("host");
    };
    v = await renderAt("/", signInHost);
    openMenu(await screen.findByTestId("profile-menu-trigger"));
    await waitFor(() => {
      expect(screen.getByText(/Мої бронювання/i)).toBeTruthy();
      expect(screen.getByText(/Мій профіль/i)).toBeTruthy();
      expect(screen.getAllByText(/Кабінет власника/i).length).toBeGreaterThan(0);
      expect(screen.getByText(/Вийти/i)).toBeTruthy();
    });
    expect(screen.queryByText(/Кабінет мандрівника/i)).toBeNull();
    expect(screen.queryByText(/Стати власником \/ Здавати житло/i)).toBeNull();
    expect(screen.queryByText(/Адмін-панель/i)).toBeNull();
    v.unmount();

    // 4. Admin (klapchyk@gmail.com)
    v = await renderAt("/", signInAsAdmin);
    openMenu(await screen.findByTestId("profile-menu-trigger"));
    await waitFor(() => {
      expect(screen.getByText(/Мої бронювання/i)).toBeTruthy();
      expect(screen.getByText(/Мій профіль/i)).toBeTruthy();
      expect(screen.getAllByText(/Кабінет власника/i).length).toBeGreaterThan(0);
      expect(screen.getByText(/Адмін-панель/i)).toBeTruthy();
      expect(screen.getByText(/Вийти/i)).toBeTruthy();
    });
    expect(screen.queryByText(/Кабінет мандрівника/i)).toBeNull();
    v.unmount();
  });

  it("preserves host role when browsing /account/* and lets hosts book stays directly on the same account", async () => {
    const signInHost = () => {
      setAuthSessionForTests({
        uid: DEMO_ACCOUNT.host,
        email: "host1@rovvela.test",
        displayName: "Власник",
        emailVerified: true,
        isAdmin: false,
        accountRole: "host",
        canHost: true,
        authReady: true,
        syncing: false,
      });
      setRole("host");
    };

    // Host opens /account/bookings -> renders cleanly, role remains "host"
    let v = await renderAt("/account/bookings", signInHost);
    await waitFor(() => {
      expect(screen.getAllByText(/Мої бронювання/i).length).toBeGreaterThan(0);
    });
    expect(screen.queryByText(/Кабінет мандрівника/i)).toBeNull();
    expect(screen.getByTestId("traveler-mobile-bottom-nav")).toBeTruthy();
    expect(getState().role).toBe("host");
    v.unmount();

    // Host opens /account/profile -> renders cleanly, role remains "host"
    v = await renderAt("/account/profile", signInHost);
    await waitFor(() => {
      expect(screen.getAllByText(/Мій профіль/i).length).toBeGreaterThan(0);
    });
    expect(getState().role).toBe("host");
    v.unmount();

    // Host books a stay directly without switching roles
    signInHost();
    const bookingId = createBooking("l-2", "2027-07-10", "2027-07-12", 2, {
      paymentMethod: "cash",
    });
    expect(bookingId).toBeTruthy();
    expect(getState().bookings.some((b) => b.id === bookingId)).toBe(true);
    expect(getState().role).toBe("host");
  });

  it("allows a regular user to become a host via /host on the same account without 404", async () => {
    const signInTraveler = () => {
      setAuthSessionForTests({
        uid: DEMO_ACCOUNT.traveler,
        email: "buyallse@gmail.com",
        displayName: "Мандрівник",
        emailVerified: true,
        isAdmin: false,
        accountRole: "traveler",
        canHost: false,
        authReady: true,
        syncing: false,
      });
      setRole("traveler");
    };

    const v = await renderAt("/host", signInTraveler);
    await waitFor(() => {
      expect(screen.getByText(/Стати власником на ROVVELA/i)).toBeTruthy();
    });
    expect(screen.queryByText(/Кабінет мандрівника/i)).toBeNull();
    expect(screen.queryByText(/Сторінку не знайдено/i)).toBeNull();
    v.unmount();
  });
});
