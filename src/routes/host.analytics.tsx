import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostAnalyticsPage = lazyRoute(
  () => import("@/workspaces/host/HostFinanceAndOps"),
  "HostAnalyticsPage",
);

export const Route = createFileRoute("/host/analytics")({ component: HostAnalyticsPage });
