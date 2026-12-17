import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerTripsPage = lazyRoute(
  () => import("@/workspaces/traveler/TravelerHomeAndTrips"),
  "TravelerTripsPage",
);

export const Route = createFileRoute("/account/trips")({
  component: TravelerTripsPage,
});
