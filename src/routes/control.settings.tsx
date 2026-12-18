import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const AdminSettingsPage = lazyRoute(
  () => import("@/cabinets/admin/AdminFinanceDisputesAndSystem"),
  "AdminSettingsPage",
);

export const Route = createFileRoute("/control/settings")({
  component: AdminSettingsPage,
});
