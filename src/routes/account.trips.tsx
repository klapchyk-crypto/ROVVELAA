import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerTripsPage = lazyRoute(
  () => import("@/cabinets/traveler/TravelerBookingsPage"),
  "TravelerTripsPage",
);

export const Route = createFileRoute("/account/trips")({
  component: TravelerTripsPage,
});
