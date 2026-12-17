import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlNotificationsPage = lazyRoute(
  () => import("@/workspaces/control/ControlOpsAndSystem"),
  "ControlNotificationsPage",
);

export const Route = createFileRoute("/control/notifications")({
  component: ControlNotificationsPage,
});
