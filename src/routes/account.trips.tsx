import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerTrips = lazyRoute(
  () => import("@/modules/traveler/TravelerPages"),
  "TravelerTrips",
);

export const Route = createFileRoute("/account/trips")({
  component: TravelerTrips,
});
