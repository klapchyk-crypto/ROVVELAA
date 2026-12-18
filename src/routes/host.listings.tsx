import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostListingsPage = lazyRoute(
  () => import("@/cabinets/host/HostDashboardAndListings"),
  "HostListingsPage",
);

export const Route = createFileRoute("/host/listings")({
  component: HostListingsPage,
});
