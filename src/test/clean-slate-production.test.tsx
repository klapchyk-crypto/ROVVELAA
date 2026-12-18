import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CURRENT_HOST_LEGAL_VERSION } from "@/modules/shared/legal-defaults";
import { buildCleanState, buildSeed, isDemoEmail, isLegacyDemoListingId } from "@/modules/shared/seed";
import * as storeLib from "@/modules/shared/store";
import { routeTree } from "@/routeTree.gen";

function buildTestRouter(initialEntry: string) {
  const history = createMemoryHistory({ initialEntries: [initialEntry] });
  const router = createRouter({
    routeTree,
    history,
    trailingSlash: "never",
    context: { queryClient: new QueryClient() },
  });
  return { router, history };
}

describe("ROVVELA Clean-Slate Production Launch (Zero Demo Data)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(storeLib, "initSupabaseSync").mockImplementation(() => () => {});
    storeLib.resetDemo(buildCleanState());
    storeLib.setCatalogSyncForTests({
      status: "ready",
      refreshing: false,
      error: null,
      lastLoadedAt: Date.now(),
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    storeLib.setAuthSessionForTests({
      authReady: false,
      uid: null,
      email: null,
      emailVerified: false,
      displayName: null,
      photoURL: null,
      isAdmin: false,
      accountRole: null,
      canHost: false,
      isTester: false,
      passwordRecovery: false,
      dbSeeded: null,
      syncing: false,
    });
    storeLib.resetDemo();
  });

  it("1. Production initial state contains zero demo listings, users, bookings, reviews, messages, tickets, notices, or fake stats", () => {
    const clean = buildSeed();
    expect(clean.listings).toEqual([]);
    expect(clean.users).toEqual([]);
    expect(clean.bookings).toEqual([]);
    expect(clean.payments).toEqual([]);
    expect(clean.payoutRequests).toEqual([]);
    expect(clean.commissionEntries).toEqual([]);
    expect(clean.commissionPayments).toEqual([]);
    expect(clean.commissionRateHistory).toEqual([]);
    expect(clean.notifications).toEqual([]);
    expect(clean.reviews).toEqual([]);
    expect(clean.tickets).toEqual([]);
    expect(clean.threads).toEqual([]);
    expect(clean.audit).toEqual([]);
    expect(clean.notices).toEqual([]);
    expect(clean.favorites).toEqual([]);
    expect(clean.draft).toBeNull();
    expect(clean.settings.showDemoListings).toBe(false);

    // Preserves real Ukrainian regions and legal documents
    expect(clean.regions.length).toBeGreaterThan(10);
    expect(clean.legalDocs.length).toBeGreaterThan(0);

    // Helper filters detect legacy demo IDs and demo emails accurately
    expect(isLegacyDemoListingId("l-1")).toBe(true);
    expect(isLegacyDemoListingId("l-21")).toBe(true);
    expect(isLegacyDemoListingId("real-uuid-123")).toBe(false);
    expect(isDemoEmail("host@demo.rovela.example")).toBe(true);
    expect(isDemoEmail("buyallse@gmail.com")).toBe(false);
    expect(isDemoEmail("klapchyk@gmail.com")).toBe(false);
  });

  it("2. Homepage renders cleanly with 0 listings in both map and list views without demo cards or false error banner", async () => {
    const { router: mapRouter } = buildTestRouter("/");
    await mapRouter.load();
    render(<RouterProvider router={mapRouter} />);

    const countBadge = await screen.findByTestId("result-count");
    expect(countBadge.textContent).toContain("0");
    expect(screen.queryByTestId("map-empty-overlay")).toBeNull();
    expect(screen.queryByText(/Демонстраційне оголошення/i)).toBeNull();
    expect(screen.queryByText(/Демо-дані/i)).toBeNull();

    cleanup();

    const { router: listRouter } = buildTestRouter("/?view=list");
    await listRouter.load();
    render(<RouterProvider router={listRouter} />);

    expect(await screen.findByText("Поки що немає об'єктів")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Додати перший об'єкт/i })).toBeTruthy();
  });

  it("3. Traveler cabinet (/account) renders clean empty states and 0 metrics for a real signed-in traveler", async () => {
    storeLib.setState((prev) => ({
      ...prev,
      role: "traveler",
      users: [
        {
          id: "uid-buyallse",
          uid: "uid-buyallse",
          name: "Олександр Мандрівник",
          email: "buyallse@gmail.com",
          phone: "",
          role: "traveler",
          canHost: false,
          status: "active",
          city: "Київ",
          joinedAt: "2026-04-12",
          lastActive: "2026-12-17T10:00:00",
          about: "",
          activity: [],
        },
      ],
    }));

    storeLib.setAuthSessionForTests({
      authReady: true,
      uid: "uid-buyallse",
      email: "buyallse@gmail.com",
      emailVerified: true,
      displayName: "Олександр Мандрівник",
      photoURL: null,
      isAdmin: false,
      accountRole: "traveler",
      canHost: false,
      isTester: false,
      passwordRecovery: false,
      dbSeeded: true,
      syncing: false,
    });

    const { router } = buildTestRouter("/account");
    await router.load();
    render(<RouterProvider router={router} />);

    expect(await screen.findByText(/Вітаємо, Олександр/i, {}, { timeout: 4000 })).toBeTruthy();
    expect(screen.getByText(/Поки немає запланованих поїздок/i)).toBeTruthy();
    expect(screen.getByText(/Усього бронювань: 0/i)).toBeTruthy();
  });

  it("4. Host cabinet (/host) renders clean empty state with CTA to add first property and 0 stats", async () => {
    storeLib.setState((prev) => ({
      ...prev,
      role: "host",
      users: [
        {
          id: "uid-real-host",
          uid: "uid-real-host",
          name: "Реальний Власник",
          email: "owner@example.com",
          phone: "",
          role: "host",
          canHost: true,
          status: "active",
          city: "Львів",
          joinedAt: "2026-04-12",
          lastActive: "2026-12-17T10:00:00",
          about: "",
          hostTermsVersion: CURRENT_HOST_LEGAL_VERSION,
          hostTermsAcceptedAt: "2026-04-12T10:00:00",
          activity: [],
        },
      ],
    }));

    storeLib.setAuthSessionForTests({
      authReady: true,
      uid: "uid-real-host",
      email: "owner@example.com",
      emailVerified: true,
      displayName: "Реальний Власник",
      photoURL: null,
      isAdmin: false,
      accountRole: "host",
      canHost: true,
      isTester: false,
      passwordRecovery: false,
      dbSeeded: true,
      syncing: false,
    });

    const { router } = buildTestRouter("/host/listings");
    await router.load();
    render(<RouterProvider router={router} />);

    expect(await screen.findByText("Поки що немає об'єктів")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /Додати об'єкт/i }).length).toBeGreaterThan(0);
  });

  it("5. Admin panel (/control/listings) renders clean empty state with zero demo objects or demo controls", async () => {
    storeLib.setState((prev) => ({
      ...prev,
      role: "admin",
      users: [
        {
          id: "uid-admin",
          uid: "uid-admin",
          name: "Адміністратор",
          email: "klapchyk@gmail.com",
          phone: "",
          role: "admin",
          canHost: true,
          isTester: true,
          status: "active",
          city: "Київ",
          joinedAt: "2026-01-01",
          lastActive: "2026-12-17T10:00:00",
          about: "",
          hostTermsVersion: CURRENT_HOST_LEGAL_VERSION,
          hostTermsAcceptedAt: "2026-01-01T10:00:00",
          activity: [],
        },
      ],
    }));

    storeLib.setAuthSessionForTests({
      authReady: true,
      uid: "uid-admin",
      email: "klapchyk@gmail.com",
      emailVerified: true,
      displayName: "Адміністратор",
      photoURL: null,
      isAdmin: true,
      accountRole: "admin",
      canHost: true,
      isTester: true,
      passwordRecovery: false,
      dbSeeded: true,
      syncing: false,
    });

    const { router } = buildTestRouter("/control/listings");
    await router.load();
    render(<RouterProvider router={router} />);

    expect(await screen.findByText("Поки що немає об'єктів")).toBeTruthy();
    expect(screen.queryByText(/Імпортувати демо-дані/i)).toBeNull();
    expect(screen.queryByText(/Показувати демо-об'єкти/i)).toBeNull();
  });
});
