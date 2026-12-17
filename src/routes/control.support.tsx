import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlSupportPage = lazyRoute(
  () => import("@/workspaces/control/ControlOpsAndSystem"),
  "ControlComplaintsPage",
  { defaultTab: "tickets" },
);

export const Route = createFileRoute("/control/support")({ component: ControlSupportPage });
