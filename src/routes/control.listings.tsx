import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const AdminListingsPage = lazyRoute(
  () => import("@/cabinets/admin/AdminInventoryAndBookings"),
  "AdminListingsPage",
);

export const Route = createFileRoute("/control/listings")({
  component: AdminListingsPage,
});
