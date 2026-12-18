import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostBookingsPage = lazyRoute(
  () => import("@/cabinets/host/HostBookingsAndCalendar"),
  "HostBookingsPage",
);

export const Route = createFileRoute("/host/bookings")({
  component: HostBookingsPage,
});
