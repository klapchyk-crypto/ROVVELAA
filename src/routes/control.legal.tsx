import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const AdminLegalPage = lazyRoute(
  () => import("@/cabinets/admin/AdminFinanceDisputesAndSystem"),
  "AdminLegalPage",
);

export const Route = createFileRoute("/control/legal")({
  component: AdminLegalPage,
});
