import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const AdminModerationPage = lazyRoute(
  () => import("@/cabinets/admin/AdminInventoryAndBookings"),
  "AdminModerationPage",
);

export const Route = createFileRoute("/control/moderation")({
  component: AdminModerationPage,
});
