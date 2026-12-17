import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlSettingsPage = lazyRoute(
  () => import("@/workspaces/control/ControlOpsAndSystem"),
  "ControlSettingsPage",
);

export const Route = createFileRoute("/control/settings")({ component: ControlSettingsPage });
