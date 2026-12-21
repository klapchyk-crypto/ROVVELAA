import { readFileSync } from "node:fs";
import path from "node:path";
import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_ACCOUNT } from "@/modules/shared/catalog";
import { CURRENT_HOST_LEGAL_VERSION } from "@/modules/shared/legal-defaults";
import {
  detectUserLocationAndSettlement,
  readActiveSearchContext,
  readStoredUserLocation,
  saveStoredUserLocation,
} from "@/modules/shared/geolocation";
import {
  createBooking,
  getState,
  resetDemo,
  setAuthSessionForTests,
  setBookingStatus,
  setState,
  submitStayConfirmation,
} from "@/modules/shared/store";
import {
  findNearestSettlement,
  loadUkraineGeoCatalog,
  type GeoCatalogPayload,
} from "@/modules/shared/ukraine-geo";
import { routeTree } from "@/routeTree.gen";
import { handleCommercialApi } from "@/server/commercial-api";
import { buildTestFixtureState } from "./fixtures";

const GEO_PAYLOAD = JSON.parse(
  readFileSync(path.resolve(process.cwd(), "public/data/ua-settlements.json"), "utf8"),
) as GeoCatalogPayload;

async function renderAt(initialPath: string) {
  const history = createMemoryHistory({ initialEntries: [initialPath] });
  const router = createRouter({
    routeTree,
    history,
    context: { queryClient: new QueryClient() },
  });
  await router.load();
  const view = render(<RouterProvider router={router} />);
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
  return { router, ...view };
}

function makePosition(latitude: number, longitude: number, accuracy = 50): GeolocationPosition {
  return {
    coords: {
      latitude,
      longitude,
      accuracy,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
      toJSON: () => ({}),
    },
    timestamp: Date.now(),
    toJSON: () => ({}),
  } as GeolocationPosition;
}

describe("Geolocation, Apple UI Removal, Unified RoleMenu & End-to-End Business Flow", () => {
  const origGeo = navigator.geolocation;
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    window.sessionStorage.clear();
    saveStoredUserLocation(null);
    resetDemo();
    setState(() => buildTestFixtureState());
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
    // Serve local Ukraine settlement catalog during test fetch
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("ua-settlements.json")) {
        return new Response(JSON.stringify(GEO_PAYLOAD), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(JSON.stringify({}), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }) as typeof fetch;
  });

  afterEach(() => {
    cleanup();
    window.sessionStorage.clear();
    saveStoredUserLocation(null);
    globalThis.fetch = origFetch;
    Object.defineProperty(navigator, "geolocation", {
      value: origGeo,
      configurable: true,
    });
    resetDemo();
  });

  it("finds the exact nearest Ukrainian settlement for user coordinates", async () => {
    const index = await loadUkraineGeoCatalog();

    const nearLviv = findNearestSettlement(index, 49.8397, 24.0297);
    expect(nearLviv).not.toBeNull();
    expect(nearLviv?.settlement.name).toBe("Львів");
    expect(nearLviv?.distanceKm).toBeLessThan(5);

    const nearKosmach = findNearestSettlement(index, 48.3292, 24.8194);
    expect(nearKosmach).not.toBeNull();
    expect(nearKosmach?.settlement.name).toBe("Космач");
    expect(nearKosmach?.distanceKm).toBeLessThan(5);
  });

  it("retries automatically with network geolocation when high-accuracy GPS times out (iOS/indoor fallback)", async () => {
    let attempts = 0;
    const getCurrentPosition = vi.fn(
      (
        success: PositionCallback,
        error?: PositionErrorCallback,
        options?: PositionOptions,
      ) => {
        attempts += 1;
        if (attempts === 1) {
          expect(options?.enableHighAccuracy).toBe(true);
          error?.({
            code: 3,
            message: "Timeout expired",
            PERMISSION_DENIED: 1,
            POSITION_UNAVAILABLE: 2,
            TIMEOUT: 3,
          } as GeolocationPositionError);
          return;
        }
        expect(options?.enableHighAccuracy).toBe(false);
        success(makePosition(49.8397, 24.0297, 180));
      },
    );

    Object.defineProperty(navigator, "geolocation", {
      value: { getCurrentPosition },
      configurable: true,
    });

    const res = await detectUserLocationAndSettlement();
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.location.settlementName).toBe("Львів");
      expect(res.location.accuracyMeters).toBe(180);
    }
    expect(getCurrentPosition).toHaveBeenCalledTimes(2);
    expect(readStoredUserLocation()?.settlementName).toBe("Львів");
  });

  it("returns permission_denied without retrying when user denies geolocation access", async () => {
    const getCurrentPosition = vi.fn((_success: PositionCallback, error?: PositionErrorCallback) => {
      error?.({
        code: 1,
        message: "User denied Geolocation",
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      } as GeolocationPositionError);
    });

    Object.defineProperty(navigator, "geolocation", {
      value: { getCurrentPosition },
      configurable: true,
    });

    const res = await detectUserLocationAndSettlement();
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.reason).toBe("permission_denied");
      expect(res.message).toContain("Доступ до геолокації заборонено");
    }
    expect(getCurrentPosition).toHaveBeenCalledTimes(1);
  });

  it("preserves original homepage header without duplicate button, uses existing map geolocation button, and preserves location across listing back navigation", async () => {
    const getCurrentPosition = vi.fn((success: PositionCallback) => {
      success(makePosition(49.8397, 24.0297, 45));
    });

    Object.defineProperty(navigator, "geolocation", {
      value: { getCurrentPosition },
      configurable: true,
    });

    const { router, unmount } = await renderAt("/");

    // Must NOT have a duplicate geolocation button in the header
    expect(screen.queryByTestId("search-geolocate-button")).toBeNull();

    // Must use the existing map "Моє положення" button
    const mapGeoBtn = await screen.findByTestId("map-geolocate-button");
    expect(mapGeoBtn.getAttribute("aria-label")).toBe("Моє положення");

    fireEvent.click(mapGeoBtn);

    await waitFor(() => {
      expect(getCurrentPosition).toHaveBeenCalledTimes(1);
    });

    await waitFor(() => {
      expect(router.state.location.searchStr).toContain("q=");
      expect(router.state.location.searchStr).toContain("geo=UA");
      expect(screen.getByTestId("search-trigger-destination").textContent).toContain("Львів");
    });

    expect(readActiveSearchContext()?.q).toBe("Львів");
    unmount();

    // Navigate to listing page and verify back link preserves the detected city
    await renderAt("/listing/l-2");
    const backLink = await screen.findByText(/До пошуку \(Львів\)/i);
    expect(backLink).toBeTruthy();
  });

  it("resolves approximate location via /api/geo/ip-locate and falls back gracefully on HomePage when browser geolocation is denied", async () => {
    // 1. Server endpoint reads Vercel Edge IP geolocation headers cleanly
    const vercelRes = await handleCommercialApi(
      new Request("http://localhost:3000/api/geo/ip-locate", {
        headers: {
          "x-vercel-ip-latitude": "49.8397",
          "x-vercel-ip-longitude": "24.0297",
          "x-vercel-ip-city": "Lviv",
          "x-vercel-ip-country": "UA",
        },
      }),
    );
    expect(vercelRes.status).toBe(200);
    const vercelJson = (await vercelRes.json()) as {
      ok: boolean;
      lat: number;
      lng: number;
      source: string;
    };
    expect(vercelJson.ok).toBe(true);
    expect(vercelJson.lat).toBeCloseTo(49.8397, 3);
    expect(vercelJson.lng).toBeCloseTo(24.0297, 3);
    expect(vercelJson.source).toBe("vercel_ip");

    // 2. When browser GPS is denied (e.g. iframe Permissions Policy or denied permission), HomePage uses IP fallback
    const getCurrentPosition = vi.fn((_success: PositionCallback, error?: PositionErrorCallback) => {
      error?.({
        code: 1,
        message: "Geolocation has been disabled in this document by permissions policy.",
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      } as GeolocationPositionError);
    });
    Object.defineProperty(navigator, "geolocation", {
      value: { getCurrentPosition },
      configurable: true,
    });

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("ua-settlements.json")) {
        return new Response(JSON.stringify(GEO_PAYLOAD), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (url.includes("/api/geo/ip-locate")) {
        return new Response(
          JSON.stringify({
            ok: true,
            lat: 49.8397,
            lng: 24.0297,
            city: "Lviv",
            countryCode: "UA",
            source: "vercel_ip",
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      return new Response(JSON.stringify({}), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }) as typeof fetch;

    const { router } = await renderAt("/");
    const mapGeoBtn = await screen.findByTestId("map-geolocate-button");
    fireEvent.click(mapGeoBtn);

    await waitFor(() => {
      expect(router.state.location.searchStr).toContain("geo=UA");
      expect(screen.getByTestId("search-trigger-destination").textContent).toContain("Львів");
    });

    const stored = readStoredUserLocation();
    expect(stored?.label).toBe("Ви тут (приблизно)");
    expect(stored?.settlementName).toBe("Львів");
  });

  it("renders /login with Google and Email/Password ONLY and zero Apple Sign In UI elements", async () => {
    await renderAt("/login");

    expect(await screen.findByText(/Продовжити з Google/i)).toBeTruthy();
    expect(screen.queryByText(/Продовжити з Apple/i)).toBeNull();
    expect(screen.queryByText(/Apple/i)).toBeNull();
  });

  it("renders the exact same unified RoleMenu across homepage, account, host cabinet, and admin control without 'Кабінет мандрівника'", async () => {
    const adminSession = {
      uid: DEMO_ACCOUNT.admin,
      email: "admin@rovvela.test",
      displayName: "Адміністратор",
      photoURL: null,
      emailVerified: true,
      isAdmin: true,
      accountRole: "admin" as const,
      canHost: true,
      authReady: true,
      syncing: false,
    };

    for (const route of ["/", "/account/bookings", "/host", "/control"]) {
      setState((s) => ({
        ...s,
        role: "admin",
        users: s.users.map((u) =>
          u.id === DEMO_ACCOUNT.admin
            ? {
                ...u,
                canHost: true,
                hostTermsVersion: CURRENT_HOST_LEGAL_VERSION,
                hostTermsAcceptedAt: "2026-01-10T10:00:00",
              }
            : u,
        ),
      }));
      setAuthSessionForTests(adminSession);
      const { unmount } = await renderAt(route);
      await act(async () => {
        setAuthSessionForTests(adminSession);
        await new Promise((r) => setTimeout(r, 0));
      });
      const triggers = await screen.findAllByTestId("profile-menu-trigger");
      expect(triggers.length).toBeGreaterThanOrEqual(1);
      expect(screen.queryByText(/Кабінет мандрівника/i)).toBeNull();
      expect(screen.queryByText(/Apple/i)).toBeNull();
      unmount();
    }
  });

  it("redirects legacy routes (/profile, /trips, /favorites, /host/finance, /control/finances) without 404", async () => {
    const cases: Array<[string, string]> = [
      ["/profile", "/account/profile"],
      ["/trips", "/account/trips"],
      ["/favorites", "/account/favorites"],
      ["/host/finance", "/host/income"],
      ["/control/finances", "/control/commissions"],
      ["/account/nonexistent-page", "/account/bookings"],
      ["/host/nonexistent-page", "/host"],
      ["/control/nonexistent-page", "/control"],
    ];

    for (const [from, expected] of cases) {
      const { router, unmount } = await renderAt(from);
      await waitFor(() => {
        expect(router.state.location.pathname).toBe(expected);
      });
      expect(screen.queryByText("Сторінку не знайдено")).toBeNull();
      unmount();
    }
  });

  it("runs complete Traveler pending request -> Host confirm/reject -> mutual stay confirmation -> commission accrual workflow", () => {
    const initial = getState();
    const listing = initial.listings.find((l) => l.status === "published");
    expect(listing).toBeTruthy();

    // 1. Traveler submits booking request (pending owner confirmation)
    setState((s) => ({ ...s, role: "traveler" }));
    setAuthSessionForTests({
      uid: DEMO_ACCOUNT.traveler,
      email: "traveler@rovvela.test",
      displayName: "Олена",
      photoURL: null,
      emailVerified: true,
      isAdmin: false,
      accountRole: "traveler",
      canHost: false,
      authReady: true,
      syncing: false,
    });

    const b1Id = createBooking(listing!.id, "2027-07-10", "2027-07-13", 2, {
      initialStatus: "pending",
    });
    expect(getState().bookings.find((b) => b.id === b1Id)?.status).toBe("pending");

    const b2Id = createBooking(listing!.id, "2027-07-11", "2027-07-14", 2, {
      initialStatus: "pending",
    });
    expect(getState().bookings.find((b) => b.id === b2Id)?.status).toBe("pending");

    // Zero commission before confirmed completed stay
    expect((getState().commissionEntries ?? []).some((c) => c.bookingId === b1Id)).toBe(false);

    // 2. Host confirms first request -> locks dates, prevents confirming overlapping request, rejects second
    setState((s) => ({ ...s, role: "host" }));
    setAuthSessionForTests({
      uid: listing!.hostUid ?? listing!.hostId,
      email: "h@rovvela.ua",
      displayName: "Власник",
      photoURL: null,
      emailVerified: true,
      isAdmin: false,
      accountRole: "host",
      canHost: true,
      authReady: true,
      syncing: false,
    });

    setBookingStatus(b1Id, "confirmed");
    expect(getState().bookings.find((b) => b.id === b1Id)?.status).toBe("confirmed");

    // Overlapping pending request cannot be confirmed while b1 holds the dates
    expect(() => setBookingStatus(b2Id, "confirmed")).toThrow();

    // Host rejects second request with reason
    setBookingStatus(b2Id, "rejected", { reason: "Дати вже зайняті" });
    expect(getState().bookings.find((b) => b.id === b2Id)?.status).toBe("rejected");

    // 3. Host confirms stay -> awaiting traveler confirmation (no commission yet)
    const hostConfirm = submitStayConfirmation(b1Id, "host", "confirmed");
    expect(hostConfirm.status).toBe("awaiting_stay_confirmation");
    expect(hostConfirm.commissionAccrued).toBe(false);
    expect((getState().commissionEntries ?? []).some((c) => c.bookingId === b1Id)).toBe(false);

    // 4. Traveler confirms stay -> completed + commission accrues at admin-configured rate
    setState((s) => ({ ...s, role: "traveler" }));
    setAuthSessionForTests({
      uid: DEMO_ACCOUNT.traveler,
      email: "traveler@rovvela.test",
      displayName: "Олена",
      photoURL: null,
      emailVerified: true,
      isAdmin: false,
      accountRole: "traveler",
      canHost: false,
      authReady: true,
      syncing: false,
    });

    const travelerConfirm = submitStayConfirmation(b1Id, "traveler", "confirmed");
    expect(travelerConfirm.status).toBe("completed");
    expect(travelerConfirm.commissionAccrued).toBe(true);

    const finalState = getState();
    const accrued = (finalState.commissionEntries ?? []).find((c) => c.bookingId === b1Id);
    expect(accrued).toBeTruthy();
    expect(accrued?.commissionPct).toBe(finalState.settings.commissionPct);
  });
});
