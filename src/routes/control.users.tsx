import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlUsersPage = lazyRoute(
  () => import("@/workspaces/control/ControlDashboardAndPeople"),
  "ControlUsersPage",
);

export const Route = createFileRoute("/control/users")({ component: ControlUsersPage });
