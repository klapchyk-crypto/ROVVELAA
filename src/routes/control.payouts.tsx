import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const AdminPayoutsPage = lazyRoute(
  () => import("@/cabinets/admin/AdminFinanceDisputesAndSystem"),
  "AdminPayoutsPage",
);

export const Route = createFileRoute("/control/payouts")({
  component: AdminPayoutsPage,
});
