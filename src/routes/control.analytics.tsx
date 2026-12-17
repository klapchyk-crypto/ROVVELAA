import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlAnalyticsPage = lazyRoute(
  () => import("@/workspaces/control/ControlOpsAndSystem"),
  "ControlAnalyticsPage",
);

export const Route = createFileRoute("/control/analytics")({ component: ControlAnalyticsPage });
