import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  const routes = [
    "/",
    "/about",
    "/login",
    "/favorites",
    "/trips",
    "/profile",
    "/account",
    "/account/bookings",
    "/account/trips",
    "/account/favorites",
    "/account/messages",
    "/account/notifications",
    "/account/payments",
    "/account/history",
    "/account/profile",
    "/account/security",
    "/account/support",
    "/listing/l-1",
    "/host",
    "/host/listings",
    "/host/listings/l-1/edit",
    "/host/add",
    "/host/calendar",
    "/host/pricing",
    "/host/bookings",
    "/host/requests",
    "/host/guests",
    "/host/income",
    "/host/commissions",
    "/host/commission-payments",
    "/host/analytics",
    "/host/documents",
    "/host/messages",
    "/host/notifications",
    "/host/reviews",
    "/host/settings",
    "/host/support",
    "/control",
    "/control/moderation",
    "/control/listings",
    "/control/users",
    "/control/hosts",
    "/control/travelers",
    "/control/bookings",
    "/control/payments",
    "/control/commissions",
    "/control/payouts",
    "/control/complaints",
    "/control/reviews",
    "/control/support",
    "/control/notifications",
    "/control/categories",
    "/control/regions",
    "/control/legal",
    "/control/settings",
    "/control/analytics",
    "/control/audit",
  ];

  it.each(routes)("matches %s without falling back to not found", (path) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes(path);

    expect(matches.length).toBeGreaterThan(0);
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});
