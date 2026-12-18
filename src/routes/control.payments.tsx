import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const AdminFinancePage = lazyRoute(
  () => import("@/cabinets/admin/AdminFinanceDisputesAndSystem"),
  "AdminFinancePage",
);

export const Route = createFileRoute("/control/payments")({
  component: AdminFinancePage,
});
