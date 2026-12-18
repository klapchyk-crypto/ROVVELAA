import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const AdminAuditPage = lazyRoute(
  () => import("@/cabinets/admin/AdminFinanceDisputesAndSystem"),
  "AdminAuditPage",
);

export const Route = createFileRoute("/control/audit")({
  component: AdminAuditPage,
});
