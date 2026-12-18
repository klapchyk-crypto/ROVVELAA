import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const AdminRegionsPage = lazyRoute(
  () => import("@/cabinets/admin/AdminFinanceDisputesAndSystem"),
  "AdminRegionsPage",
);

export const Route = createFileRoute("/control/regions")({
  component: AdminRegionsPage,
});
