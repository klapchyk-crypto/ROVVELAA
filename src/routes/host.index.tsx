import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostHomePage = lazyRoute(
  () => import("@/cabinets/host/HostDashboardAndListings"),
  "HostHomePage",
);

export const Route = createFileRoute("/host/")({
  component: HostHomePage,
});
