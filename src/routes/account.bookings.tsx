import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerBookingsPage = lazyRoute(
  () => import("@/cabinets/traveler/TravelerBookingsPage"),
  "TravelerBookingsPage",
);

export const Route = createFileRoute("/account/bookings")({
  component: TravelerBookingsPage,
});
