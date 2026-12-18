import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const AdminNotificationsPage = lazyRoute(
  () => import("@/cabinets/admin/AdminFinanceDisputesAndSystem"),
  "AdminNotificationsPage",
);

export const Route = createFileRoute("/control/notifications")({
  component: AdminNotificationsPage,
});
