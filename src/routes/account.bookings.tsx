import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerBookings = lazyRoute(
  () => import("@/modules/traveler/TravelerPages"),
  "TravelerBookings",
);

export const Route = createFileRoute("/account/bookings")({
  component: TravelerBookings,
});
