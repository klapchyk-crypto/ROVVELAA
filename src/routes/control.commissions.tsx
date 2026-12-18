import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const AdminCommissionsPage = lazyRoute(
  () => import("@/cabinets/admin/AdminFinanceDisputesAndSystem"),
  "AdminCommissionsPage",
);

export const Route = createFileRoute("/control/commissions")({
  component: AdminCommissionsPage,
});
