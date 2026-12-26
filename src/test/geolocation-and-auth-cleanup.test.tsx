import { readFileSync } from "node:fs";
import path from "node:path";
import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_ACCOUNT } from "@/modules/shared/catalog";
import { CURRENT_HOST_LEGAL_VERSION } from "@/modules/shared/legal-defaults";
import { toast } from "sonner";
import {
  detectUserLocationAndSettlement,
  GEOLOCATION_MESSAGES,
  GPS_GEOLOCATION_OPTIONS,
  readStoredUserLocation,
  saveStoredUserLocation,
} from "@/modules/shared/geolocation";
import {
  createBooking,
  getState,
  resetDemo,
  setAuthSessionForTests,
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
    vi.restoreAllMocks();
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

  it("requests high-accuracy GPS with exact options (timeout: 15000, maximumAge: 0) and retries network geolocation on timeout", async () => {
    let attempts = 0;
    const getCurrentPosition = vi.fn(
      (
        success: PositionCallback,
        error?: PositionErrorCallback,
        options?: PositionOptions,
      ) => {
        attempts += 1;
        if (attempts === 1) {
          expect(options).toEqual(GPS_GEOLOCATION_OPTIONS);
          expect(options?.enableHighAccuracy).toBe(true);
          expect(options?.timeout).toBe(15_000);
          expect(options?.maximumAge).toBe(0);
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
        expect(options?.maximumAge).toBe(0);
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
      expect(res.source).toBe("gps");
      expect(res.approximate).toBe(false);
      expect(res.message).toBe(GEOLOCATION_MESSAGES.detected);
      expect(res.location.lat).toBeCloseTo(49.8397, 4);
      expect(res.location.lng).toBeCloseTo(24.0297, 4);
      expect(res.location.settlementName).toBe("Львів");
      expect(res.location.accuracyMeters).toBe(180);
    }
    expect(getCurrentPosition).toHaveBeenCalledTimes(2);
    expect(readStoredUserLocation()?.source).toBe("gps");
    expect(readStoredUserLocation()?.approximate).toBe(false);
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
      expect(res.message).toContain("Надайте дозвіл браузеру на доступ до геолокації");
    }
    expect(getCurrentPosition).toHaveBeenCalledTimes(1);
  });

  it("uses GPS first on HomePage without changing the selected city, renders exact marker, and shows loading/success statuses", async () => {
    const loadingSpy = vi.spyOn(toast, "loading");
    const successSpy = vi.spyOn(toast, "success");

    const getCurrentPosition = vi.fn(
      (success: PositionCallback, _error?: PositionErrorCallback, options?: PositionOptions) => {
        expect(options).toEqual({
          enableHighAccuracy: true,
          timeout: 15_000,
          maximumAge: 0,
        });
        success(makePosition(49.8397, 24.0297, 35));
      },
    );

    Object.defineProperty(navigator, "geolocation", {
      value: { getCurrentPosition },
      configurable: true,
    });

    // User already selected "Київ" in the search bar
    const { router, unmount } = await renderAt("/?q=%D0%9A%D0%B8%D1%97%D0%B2");

    // Must NOT have a duplicate geolocation button in the header
    expect(screen.queryByTestId("search-geolocate-button")).toBeNull();

    // Must use the existing map "Моє місцезнаходження" button
    const mapGeoBtn = await screen.findByTestId("map-geolocate-button");
    expect(mapGeoBtn.getAttribute("aria-label")).toBe("Моє місцезнаходження");

    fireEvent.click(mapGeoBtn);

    await waitFor(() => {
      expect(getCurrentPosition).toHaveBeenCalledTimes(1);
      expect(successSpy).toHaveBeenCalledWith(
        GEOLOCATION_MESSAGES.detected,
        expect.objectContaining({ id: expect.anything() }),
      );
    });

    expect(loadingSpy).toHaveBeenCalledWith(GEOLOCATION_MESSAGES.detecting);

    // Must preserve the user's selected city ("Київ") and NOT overwrite search filters with "Львів"
    expect(screen.getByTestId("search-trigger-destination").textContent).toContain("Київ");
    expect(router.state.location.searchStr).not.toContain("geo=UA46");

    // Exact GPS coordinates saved for the map's separate user marker
    const stored = readStoredUserLocation();
    expect(stored?.lat).toBeCloseTo(49.8397, 4);
    expect(stored?.lng).toBeCloseTo(24.0297, 4);
    expect(stored?.source).toBe("gps");
    expect(stored?.approximate).toBe(false);
    expect(stored?.label).toBe("Ви тут");
    unmount();
  });

  it("falls back to approximate IP geolocation via /api/geo/ip-locate when browser GPS is denied, without presenting it as exact or overwriting selected city", async () => {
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

    // 2. When browser GPS is denied by the user, HomePage falls back to IP and notifies honestly
    const infoSpy = vi.spyOn(toast, "info");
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
      expect(infoSpy).toHaveBeenCalledWith(
        GEOLOCATION_MESSAGES.ipFallback,
        expect.objectContaining({
          description: GEOLOCATION_MESSAGES.permissionDenied,
        }),
      );
    });

    // Must NOT automatically overwrite search filters on IP fallback either
    expect(router.state.location.searchStr).toBe("");

    const stored = readStoredUserLocation();
    expect(stored?.source).toBe("ip");
    expect(stored?.approximate).toBe(true);
    expect(stored?.label).toBe("Приблизно за IP");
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

  it("runs complete Traveler Instant Booking -> double-booking lock -> post-checkout completion -> commission accrual workflow", () => {
    const initial = getState();
    const listing = initial.listings.find((l) => l.status === "published");
    expect(listing).toBeTruthy();

    // 1. Traveler creates an Instant Booking (immediately confirmed, dates locked)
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

    const b1Id = createBooking(listing!.id, "2027-07-10", "2027-07-13", 2);
    expect(getState().bookings.find((b) => b.id === b1Id)?.status).toBe("confirmed");

    // Overlapping booking attempt is rejected immediately
    expect(() => createBooking(listing!.id, "2027-07-11", "2027-07-14", 2)).toThrow(/зайняті/i);

    // Zero commission before completed stay
    expect((getState().commissionEntries ?? []).some((c) => c.bookingId === b1Id)).toBe(false);

    // 2. Host context — before checkout date, completion is blocked with zero commission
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

    expect(() => submitStayConfirmation(b1Id, "host", "confirmed", { referenceDate: "2027-07-12" })).toThrow();
    expect((getState().commissionEntries ?? []).some((c) => c.bookingId === b1Id)).toBe(false);

    // 3. On checkout date, stay completes -> commission accrues once at admin-configured rate
    const hostConfirm = submitStayConfirmation(b1Id, "host", "confirmed", { referenceDate: "2027-07-13" });
    expect(hostConfirm.status).toBe("completed");
    expect(hostConfirm.commissionAccrued).toBe(true);

    const finalState = getState();
    const accrued = (finalState.commissionEntries ?? []).find((c) => c.bookingId === b1Id);
    expect(accrued).toBeTruthy();
    expect(accrued?.commissionPct).toBe(finalState.settings.commissionPct);
  });
});
