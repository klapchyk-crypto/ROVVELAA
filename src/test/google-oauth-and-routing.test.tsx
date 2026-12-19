import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hasAuthCallbackParams, normalizeSpaInitialPath } from "@/lib/site-config";
import * as supabaseLib from "@/lib/supabase";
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

describe("Google OAuth Callback, Role Routing, 404 Rescue, and Homepage Catalog Banner", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    supabaseLib.resetAuthCallbackCacheForTests();
    storeLib.resetDemo();
    storeLib.setCatalogSyncForTests({
      status: "ready",
      refreshing: false,
      error: null,
      lastLoadedAt: Date.now(),
    });
    window.history.replaceState({}, "", "/");
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    storeLib.resetDemo();
  });

  it("1. Normalizes OAuth callback URLs, trailing slashes, legacy subpaths, and rejects unsafe open-redirect paths", () => {
    expect(hasAuthCallbackParams("?code=pkce-123", "")).toBe(true);
    expect(hasAuthCallbackParams("", "#access_token=tok&refresh_token=ref")).toBe(true);
    expect(hasAuthCallbackParams("?token_hash=abc&type=signup", "")).toBe(true);
    expect(hasAuthCallbackParams("?error=access_denied&error_description=Cancelled", "")).toBe(
      true,
    );
    expect(hasAuthCallbackParams("?q=Львів", "")).toBe(false);

    // Trailing slash on callback & cabinets
    expect(normalizeSpaInitialPath("/auth/callback/", "?code=abc", "", "/")).toBe(
      "/auth/callback?code=abc",
    );
    expect(normalizeSpaInitialPath("/account/", "", "", "/")).toBe("/account");
    expect(normalizeSpaInitialPath("/host/", "", "", "/")).toBe("/host");
    expect(normalizeSpaInitialPath("/control/", "", "", "/")).toBe("/control");

    // Legacy repo subpath callbacks rescued on root Vercel deployment
    expect(normalizeSpaInitialPath("/rovvela-aistudio/auth/callback", "?code=abc", "", "/")).toBe(
      "/auth/callback?code=abc",
    );
    expect(normalizeSpaInitialPath("/ROVVELAA/auth/callback/", "?code=abc", "", "/")).toBe(
      "/auth/callback?code=abc",
    );

    // Root fallback (when Supabase Dashboard Site URL is hit) or /login fallback
    expect(normalizeSpaInitialPath("/", "?code=abc", "", "/")).toBe("/auth/callback?code=abc");
    expect(normalizeSpaInitialPath("/", "", "#access_token=a&refresh_token=b", "/")).toBe(
      "/auth/callback#access_token=a&refresh_token=b",
    );
    expect(normalizeSpaInitialPath("/login", "?code=abc", "", "/")).toBe("/auth/callback?code=abc");
    expect(normalizeSpaInitialPath("/unknown-404-path", "?code=abc", "", "/")).toBe(
      "/auth/callback?code=abc",
    );

    // Subpath deployment (GitHub Pages) preserves base prefix
    expect(normalizeSpaInitialPath("/ROVVELAA/", "?code=abc", "", "/ROVVELAA/")).toBe(
      "/ROVVELAA/auth/callback?code=abc",
    );

    // Normal clean routes remain untouched
    expect(normalizeSpaInitialPath("/", "", "", "/")).toBeNull();
    expect(normalizeSpaInitialPath("/auth/callback", "?code=abc", "", "/")).toBeNull();
    expect(normalizeSpaInitialPath("/account", "", "", "/")).toBeNull();

    // Open-redirect safety: protocol-relative or backslash paths are rejected
    expect(normalizeSpaInitialPath("//evil.com/auth/callback", "?code=abc", "", "/")).toBeNull();
    expect(normalizeSpaInitialPath("/\\evil.com", "?code=abc", "", "/")).toBeNull();
  });

  it("2. Completes Google OAuth callback cleanly under React StrictMode and redirects each role to its workspace", async () => {
    const cases: Array<{
      label: string;
      role: "admin" | "host" | "traveler";
      isAdmin: boolean;
      expectedPath: string;
    }> = [
      { label: "admin", role: "admin", isAdmin: true, expectedPath: "/control" },
      { label: "host", role: "host", isAdmin: false, expectedPath: "/host" },
      { label: "traveler", role: "traveler", isAdmin: false, expectedPath: "/account" },
    ];

    for (const c of cases) {
      cleanup();
      vi.restoreAllMocks();
      supabaseLib.resetAuthCallbackCacheForTests();
      storeLib.resetDemo();

      const mockUser: supabaseLib.SupabaseAuthUser = {
        uid: `uid-${c.role}`,
        email: c.isAdmin ? "klapchyk@gmail.com" : `${c.role}@rovvela.test`,
        emailVerified: true,
        displayName: `Test ${c.role}`,
        photoURL: null,
        requestedRole: c.role === "host" ? "host" : "traveler",
      };

      vi.spyOn(supabaseLib, "completeAuthCallback").mockResolvedValue({
        ok: true,
        user: mockUser,
        isRecovery: false,
        errorMessage: null,
      });

      vi.spyOn(storeLib, "syncAuthCallbackSession").mockResolvedValue({
        authReady: true,
        uid: mockUser.uid,
        email: mockUser.email,
        emailVerified: true,
        displayName: mockUser.displayName,
        photoURL: null,
        isAdmin: c.isAdmin,
        accountRole: c.role,
        canHost: c.role === "host" || c.isAdmin,
        isTester: c.isAdmin,
        passwordRecovery: false,
        dbSeeded: true,
        syncing: false,
      });

      const { router } = buildTestRouter("/auth/callback?code=google-pkce-code");
      await router.load();

      render(
        <StrictMode>
          <RouterProvider router={router} />
        </StrictMode>,
      );

      await waitFor(() => {
        expect(router.state.location.pathname).toBe(c.expectedPath);
      });
      expect(screen.queryByText("Сторінку не знайдено")).toBeNull();
    }
  });

  it("3. Navigating from 404 'На головну' opens clean homepage with real listings and NEVER shows 'За цими умовами об'єктів немає'", async () => {
    const { router } = buildTestRouter("/some-nonexistent-page");
    await router.load();

    render(<RouterProvider router={router} />);

    // Renders 404 for genuine non-auth unknown path
    expect(await screen.findByText("Сторінку не знайдено")).toBeTruthy();

    // Click 'На головну'
    fireEvent.click(screen.getByRole("link", { name: "На головну" }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/");
    });

    // Real listings render on the homepage map
    const countBadge = await screen.findByTestId("result-count");
    expect(Number.parseInt(countBadge.textContent ?? "0", 10)).toBeGreaterThan(0);

    // The empty-search banner MUST NOT appear on clean homepage
    expect(screen.queryByTestId("map-empty-overlay")).toBeNull();
    expect(screen.queryByText(/За цими умовами об'єктів немає/i)).toBeNull();
  });

  it("4. Shows 'За цими умовами об'єктів немає' ONLY when active search filters genuinely return 0 matches after catalog load", async () => {
    // 4a. Clean URL without filters NEVER shows banner even if catalog is refreshing
    storeLib.setCatalogSyncForTests({
      status: "ready",
      refreshing: true,
      error: null,
      lastLoadedAt: Date.now(),
    });
    const { router: rClean } = buildTestRouter("/");
    await rClean.load();
    render(<RouterProvider router={rClean} />);
    const countClean = await screen.findByTestId("result-count");
    expect(Number.parseInt(countClean.textContent ?? "0", 10)).toBeGreaterThan(0);
    expect(screen.queryByTestId("map-empty-overlay")).toBeNull();
    expect(screen.queryByText(/За цими умовами об'єктів немає/i)).toBeNull();

    // 4b. With empty catalog while refreshing, banner must NOT flash even with a filter
    cleanup();
    const { router: rRefreshingEmpty } = buildTestRouter("/?q=Карпати");
    await rRefreshingEmpty.load();
    render(<RouterProvider router={rRefreshingEmpty} />);
    await screen.findByTestId("result-count");
    act(() => {
      storeLib.setState((prev) => ({ ...prev, listings: [] }));
      storeLib.setCatalogSyncForTests({
        status: "ready",
        refreshing: true,
        error: null,
        lastLoadedAt: Date.now(),
      });
    });
    expect(screen.queryByTestId("map-empty-overlay")).toBeNull();

    // 4c. With active filter that matches 0 listings and catalog ready -> banner appears
    cleanup();
    storeLib.resetDemo();
    storeLib.setCatalogSyncForTests({
      status: "ready",
      refreshing: false,
      error: null,
      lastLoadedAt: Date.now(),
    });
    const { router: rFiltered } = buildTestRouter("/?q=НеіснуючеМісто99999");
    await rFiltered.load();
    render(<RouterProvider router={rFiltered} />);
    expect(await screen.findByTestId("map-empty-overlay")).toBeTruthy();
    expect(screen.getByText("За цими умовами об'єктів немає")).toBeTruthy();

    // Resetting filters clears the banner and restores real listings
    fireEvent.click(screen.getByTestId("map-reset-filters"));
    await waitFor(() => {
      expect(screen.queryByTestId("map-empty-overlay")).toBeNull();
    });
    expect(
      Number.parseInt((await screen.findByTestId("result-count")).textContent ?? "0", 10),
    ).toBeGreaterThan(0);
  });

  it("5. Routes trailing-slash /auth/callback/ without hitting 404", async () => {
    vi.spyOn(supabaseLib, "completeAuthCallback").mockResolvedValue({
      ok: true,
      user: {
        uid: "uid-trailing",
        email: "traveler@rovvela.test",
        emailVerified: true,
        displayName: "Traveler",
        photoURL: null,
      },
      isRecovery: false,
      errorMessage: null,
    });
    vi.spyOn(storeLib, "syncAuthCallbackSession").mockResolvedValue({
      authReady: true,
      uid: "uid-trailing",
      email: "traveler@rovvela.test",
      emailVerified: true,
      displayName: "Traveler",
      photoURL: null,
      isAdmin: false,
      accountRole: "traveler",
      canHost: false,
      isTester: false,
      passwordRecovery: false,
      dbSeeded: true,
      syncing: false,
    });

    const { router } = buildTestRouter("/auth/callback/?code=trailing-slash-code");
    await router.load();
    render(<RouterProvider router={router} />);

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/account");
    });
    expect(screen.queryByText("Сторінку не знайдено")).toBeNull();
  });

  it("6. Control scenario (buyallse@gmail.com via Google as Traveler): opens /account on 'Мандрівник' click without 404 and preserves data", async () => {
    // 6a. Verify toAuthUser treats Google identity as verified traveler even when provider is in providers[] or identities[]
    const mappedGoogleUser = supabaseLib.toAuthUser({
      id: "uid-buyallse",
      email: "buyallse@gmail.com",
      app_metadata: { provider: "email", providers: ["google"] },
      user_metadata: { full_name: "Buyallse Traveler" },
      identities: [{ provider: "google" }],
      aud: "authenticated",
      created_at: "2026-04-12T10:00:00Z",
    } as never);
    expect(mappedGoogleUser).toMatchObject({
      uid: "uid-buyallse",
      email: "buyallse@gmail.com",
      emailVerified: true,
      displayName: "Buyallse Traveler",
      requestedRole: "traveler",
    });

    // 6b. Set up signed-in traveler state for buyallse@gmail.com without touching existing data
    storeLib.setState((prev) => ({
      ...prev,
      role: "traveler",
      users: [
        ...prev.users,
        {
          id: "uid-buyallse",
          uid: "uid-buyallse",
          name: "Buyallse Traveler",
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

    vi.spyOn(storeLib, "useAuthSession").mockReturnValue({
      authReady: true,
      uid: "uid-buyallse",
      email: "buyallse@gmail.com",
      emailVerified: true,
      displayName: "Buyallse Traveler",
      photoURL: null,
      isAdmin: false,
      accountRole: "traveler",
      canHost: false,
      isTester: false,
      passwordRecovery: false,
      dbSeeded: true,
      syncing: false,
    });

    // 6c. Open /login, verify admin card is hidden, click «Мандрівник», and land in /account without 404
    const { router } = buildTestRouter("/login");
    await router.load();
    render(<RouterProvider router={router} />);

    expect(screen.queryByText("ROVVELA CONTROL")).toBeNull();
    const accountBtn = await screen.findByRole("button", { name: /Мої бронювання та профіль/i });
    fireEvent.click(accountBtn);

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/account");
    });

    // Traveler workspace loads cleanly with zero 404 and zero access denial
    expect(screen.queryByText("Сторінку не знайдено")).toBeNull();
    expect(await screen.findByText(/Вітаємо,/i)).toBeTruthy();

    // 6d. Navigate to homepage via «Знайти житло» -> clean catalog with real listings and no empty banner
    fireEvent.click(screen.getByRole("link", { name: /Знайти житло/i }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/");
    });
    expect(
      Number.parseInt((await screen.findByTestId("result-count")).textContent ?? "0", 10),
    ).toBeGreaterThan(0);
    expect(screen.queryByTestId("map-empty-overlay")).toBeNull();
  });
});
