import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const AdminReviewsPage = lazyRoute(
  () => import("@/cabinets/admin/AdminFinanceDisputesAndSystem"),
  "AdminReviewsPage",
);

export const Route = createFileRoute("/control/reviews")({
  component: AdminReviewsPage,
});
