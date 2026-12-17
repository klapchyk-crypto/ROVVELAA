import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostReviewsPage = lazyRoute(
  () => import("@/workspaces/host/HostFinanceAndOps"),
  "HostReviewsPage",
);

export const Route = createFileRoute("/host/reviews")({ component: HostReviewsPage });
