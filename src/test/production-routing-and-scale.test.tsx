import { readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { QueryClient } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRouter,
  rootRouteId,
  RouterProvider,
} from "@tanstack/react-router";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  acceptHostLegalAgreement,
  getCurrentHostAgreementVersion,
  getState,
  logoutAccount,
  resetDemo,
  setAuthSessionForTests,
  setRole,
  setState,
} from "@/modules/shared/store";
import type { User } from "@/modules/shared/types";
import { routeTree } from "@/routeTree.gen";
import { resolveDefaultPaymentStorePath } from "@/server/payment-store";

const ROOT = process.cwd();
const NOW_ISO = new Date().toISOString();

const TRAVELER_USER: User = {
  id: "prod-traveler-1",
  uid: "prod-traveler-uid-1",
  name: "Марія Подорожня",
  email: "maria.traveler@rovvela.test",
  phone: "+380671234567",
  city: "Київ",
  role: "traveler",
  canHost: false,
  status: "active",
  joinedAt: NOW_ISO,
  lastActive: NOW_ISO,
  about: "Мандрівниця",
  activity: [],
};

const HOST_USER: User = {
  id: "prod-host-1",
  uid: "prod-host-uid-1",
  name: "Тарас Власник",
  email: "taras.host@rovvela.test",
  phone: "+380672345678",
  city: "Яремче",
  role: "host",
  canHost: true,
  status: "active",
  joinedAt: NOW_ISO,
  lastActive: NOW_ISO,
  about: "Власник котеджу",
  activity: [],
};

const ADMIN_USER: User = {
  id: "prod-admin-1",
  uid: "prod-admin-uid-1",
  name: "Олена Адмін",
  email: "olena.admin@rovvela.test",
  phone: "+380503456789",
  city: "Львів",
  role: "admin",
  canHost: true,
  status: "active",
  joinedAt: NOW_ISO,
  lastActive: NOW_ISO,
  about: "Адміністратор",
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
  setState((prev) => ({
    ...prev,
    role: user.role,
    userId: user.id,
    users: prev.users.some((u) => u.id === user.id) ? prev.users : [...prev.users, user],
  }));
  setRole(user.role);
}

async function renderCabinetRouter(initialPath: string) {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [initialPath] }),
    context: { queryClient: new QueryClient() },
  });
  await router.load();
  await act(async () => {
    render(<RouterProvider router={router} />);
    await Promise.resolve();
  });
  return router;
}

describe("Production Vercel SPA Routing & Desktop Scale Regression Guard", () => {
  beforeEach(() => {
    resetDemo();
  });

  afterEach(async () => {
    cleanup();
    await logoutAccount();
  });

  it("configures Vite + Nitro for Vercel full-server mode and keeps @tanstack/router-plugin/vite in vite.pages.config.ts for GitHub Pages", () => {
    const serverConfigSrc = readFileSync(path.join(ROOT, "vite.config.ts"), "utf8");
    expect(serverConfigSrc).toContain('process.env["VERCEL"]');
    expect(serverConfigSrc).toContain("renderer: false");

    const configSrc = readFileSync(path.join(ROOT, "vite.pages.config.ts"), "utf8");
    expect(configSrc).toContain("@tanstack/router-plugin/vite");
    expect(configSrc).toContain("tanstackRouter(");
    expect(configSrc).toContain("./src/routeTree.gen.ts");

    const routerPluginIdx = configSrc.indexOf("tanstackRouter(");
    const reactPluginIdx = configSrc.indexOf("viteReact()");
    expect(routerPluginIdx).toBeGreaterThan(-1);
    expect(reactPluginIdx).toBeGreaterThan(routerPluginIdx);
  });

  it("registers and matches every Traveler, Host, Admin, and legacy cabinet route without hitting 404", () => {
    const allCabinetAndCorePaths = [
      // Public & auth
      "/",
      "/about",
      "/login",
      "/auth/callback",
      "/listing/l-1",
      "/legal",
      "/legal/host-terms",
      "/pay/order-1",
      // Traveler cabinet (all 12 routes)
      "/account",
      "/account/bookings",
      "/account/favorites",
      "/account/history",
      "/account/messages",
      "/account/notifications",
      "/account/payments",
      "/account/profile",
      "/account/security",
      "/account/support",
      "/account/trips",
      // Legacy redirects
      "/profile",
      "/trips",
      "/favorites",
      "/admin",
      // Host cabinet (all 19 routes)
      "/host",
      "/host/add",
      "/host/analytics",
      "/host/bookings",
      "/host/calendar",
      "/host/commission-payments",
      "/host/commissions",
      "/host/documents",
      "/host/guests",
      "/host/income",
      "/host/listings",
      "/host/listings/l-1/edit",
      "/host/messages",
      "/host/notifications",
      "/host/pricing",
      "/host/requests",
      "/host/reviews",
      "/host/settings",
      "/host/support",
      // Admin cabinet (all 22 routes)
      "/control",
      "/control/analytics",
      "/control/audit",
      "/control/bookings",
      "/control/categories",
      "/control/commissions",
      "/control/complaints",
      "/control/hosts",
      "/control/legal",
      "/control/listings",
      "/control/moderation",
      "/control/notifications",
      "/control/payments",
      "/control/payouts",
      "/control/regions",
      "/control/reviews",
      "/control/settings",
      "/control/support",
      "/control/travelers",
      "/control/users",
    ];

    for (const pathname of allCabinetAndCorePaths) {
      const router = createRouter({
        routeTree,
        history: createMemoryHistory({ initialEntries: [pathname] }),
        context: { queryClient: new QueryClient() },
      });
      const matches = router.matchRoutes(pathname);
      expect(matches.length, `Route ${pathname} should match`).toBeGreaterThan(1);
      expect(matches.at(-1)?.routeId, `Route ${pathname} must not fall back to root`).not.toBe(
        rootRouteId,
      );
    }
  });

  it("renders real page content when navigating across Traveler cabinet routes (/account/*)", async () => {
    loginAs(TRAVELER_USER);
    const router = await renderCabinetRouter("/account/bookings");
    act(() => {
      loginAs(TRAVELER_USER);
    });

    // 1. /account/bookings
    await waitFor(() => {
      expect(screen.getByRole("main")).toBeInTheDocument();
      expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
      expect(screen.queryByText("404")).not.toBeInTheDocument();
    });

    // 2. /account/profile
    await act(async () => {
      await router.navigate({ to: "/account/profile" });
    });
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/account/profile");
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Профіль/i);
      expect(screen.queryByText("404")).not.toBeInTheDocument();
    });

    // 3. /account/messages
    await act(async () => {
      await router.navigate({ to: "/account/messages" });
    });
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/account/messages");
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Повідомлення/i);
    });

    // 4. /account/notifications
    await act(async () => {
      await router.navigate({ to: "/account/notifications" });
    });
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/account/notifications");
      const headings = screen.getAllByRole("heading", { level: 1 });
      expect(headings.some((h) => /Повідомлення|Сповіщення/i.test(h.textContent ?? ""))).toBe(true);
    });

    // 5. /account/favorites
    await act(async () => {
      await router.navigate({ to: "/account/favorites" });
    });
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/account/favorites");
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Обране/i);
    });
  }, 20000);

  it("renders real page content when navigating across Host cabinet routes including /host/commissions", async () => {
    loginAs(HOST_USER);
    acceptHostLegalAgreement(getCurrentHostAgreementVersion(getState()));

    const router = await renderCabinetRouter("/host");
    act(() => {
      loginAs(HOST_USER);
    });

    for (const target of [
      "/host",
      "/host/listings",
      "/host/calendar",
      "/host/bookings",
      "/host/commissions",
    ] as const) {
      await act(async () => {
        await router.navigate({ to: target });
      });
      await waitFor(() => {
        expect(router.state.location.pathname).toBe(target);
        expect(screen.getByRole("main").textContent?.trim().length).toBeGreaterThan(20);
        expect(screen.queryByText("404")).not.toBeInTheDocument();
      });
    }
  }, 20000);

  it("renders real page content when navigating across Admin cabinet routes including /control/commissions", async () => {
    loginAs(ADMIN_USER);

    const router = await renderCabinetRouter("/control");
    act(() => {
      loginAs(ADMIN_USER);
    });

    for (const target of [
      "/control",
      "/control/listings",
      "/control/bookings",
      "/control/users",
      "/control/commissions",
    ] as const) {
      await act(async () => {
        await router.navigate({ to: target });
      });
      await waitFor(() => {
        expect(router.state.location.pathname).toBe(target);
        expect(screen.getByRole("main").textContent?.trim().length).toBeGreaterThan(20);
        expect(screen.queryByText("404")).not.toBeInTheDocument();
      });
    }
  }, 20000);

  it("uses proportional desktop rem scaling without zoom/transform distortion and activates updated service worker immediately", () => {
    const css = readFileSync(path.join(ROOT, "src/styles.css"), "utf8");
    expect(css).toContain("font-size: 16px");
    expect(css).toContain("min-width: 1024px");
    expect(css).toContain("font-size: 18px");
    expect(css).toContain("min-width: 1440px");
    expect(css).toContain("font-size: 19px");
    expect(css).toContain("min-width: 1920px");
    expect(css).toContain("font-size: 20px");
    expect(css).not.toMatch(/html\s*\{[^}]*zoom\s*:/i);
    expect(css).not.toMatch(/body\s*\{[^}]*zoom\s*:/i);

    const sw = readFileSync(path.join(ROOT, "public/sw.js"), "utf8");
    expect(sw).toContain('CACHE_VERSION = "rovvelaa-v4"');
    expect(sw).toContain("self.skipWaiting()");
  });

  it("uses os.tmpdir() for fallback payment store path on Vercel read-only serverless filesystem", () => {
    const prevVercel = process.env["VERCEL"];
    const prevCustom = process.env["ROVELA_PAYMENT_STORE_PATH"];
    try {
      delete process.env["ROVELA_PAYMENT_STORE_PATH"];
      process.env["VERCEL"] = "1";
      const vercelPath = resolveDefaultPaymentStorePath();
      expect(vercelPath.startsWith(os.tmpdir())).toBe(true);
      expect(vercelPath).toContain("payment-store.json");
    } finally {
      if (prevVercel === undefined) delete process.env["VERCEL"];
      else process.env["VERCEL"] = prevVercel;
      if (prevCustom === undefined) delete process.env["ROVELA_PAYMENT_STORE_PATH"];
      else process.env["ROVELA_PAYMENT_STORE_PATH"] = prevCustom;
    }
  });
});
