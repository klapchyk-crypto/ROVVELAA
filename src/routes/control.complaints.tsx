import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const AdminDisputesPage = lazyRoute(
  () => import("@/cabinets/admin/AdminFinanceDisputesAndSystem"),
  "AdminDisputesPage",
);

export const Route = createFileRoute("/control/complaints")({
  component: AdminDisputesPage,
});
