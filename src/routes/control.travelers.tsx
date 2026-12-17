import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlTravelersPage = lazyRoute(
  () => import("@/workspaces/control/ControlDashboardAndPeople"),
  "ControlTravelersPage",
);

export const Route = createFileRoute("/control/travelers")({ component: ControlTravelersPage });
