import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlOverviewPage = lazyRoute(
  () => import("@/workspaces/control/ControlDashboardAndPeople"),
  "ControlOverviewPage",
);

export const Route = createFileRoute("/control/")({ component: ControlOverviewPage });
