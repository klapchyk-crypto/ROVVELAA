import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlHostsPage = lazyRoute(
  () => import("@/workspaces/control/ControlDashboardAndPeople"),
  "ControlHostsPage",
);

export const Route = createFileRoute("/control/hosts")({ component: ControlHostsPage });
