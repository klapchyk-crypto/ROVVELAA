import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const AdminBookingsPage = lazyRoute(
  () => import("@/cabinets/admin/AdminInventoryAndBookings"),
  "AdminBookingsPage",
);

export const Route = createFileRoute("/control/bookings")({
  component: AdminBookingsPage,
});
