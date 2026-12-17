import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostDashboardPage = lazyRoute(
  () => import("@/workspaces/host/HostOverviewAndListings"),
  "HostDashboardPage",
);

export const Route = createFileRoute("/host/")({ component: HostDashboardPage });
