import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const AdminCategoriesPage = lazyRoute(
  () => import("@/cabinets/admin/AdminFinanceDisputesAndSystem"),
  "AdminCategoriesPage",
);

export const Route = createFileRoute("/control/categories")({
  component: AdminCategoriesPage,
});
