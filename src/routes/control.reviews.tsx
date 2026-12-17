import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlReviewsPage = lazyRoute(
  () => import("@/workspaces/control/ControlOpsAndSystem"),
  "ControlComplaintsPage",
  { defaultTab: "reviews" },
);

export const Route = createFileRoute("/control/reviews")({ component: ControlReviewsPage });
