import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const AdminSupportPage = lazyRoute(
  () => import("@/cabinets/admin/AdminFinanceDisputesAndSystem"),
  "AdminSupportPage",
);

export const Route = createFileRoute("/control/support")({
  component: AdminSupportPage,
});
