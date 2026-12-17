import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostNotificationsPage = lazyRoute(
  () => import("@/workspaces/host/HostFinanceAndOps"),
  "HostNotificationsPage",
);

export const Route = createFileRoute("/host/notifications")({ component: HostNotificationsPage });
