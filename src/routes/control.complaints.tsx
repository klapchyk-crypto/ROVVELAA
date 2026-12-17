import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlComplaintsPage = lazyRoute(
  () => import("@/workspaces/control/ControlOpsAndSystem"),
  "ControlComplaintsPage",
  { defaultTab: "tickets" },
);

export const Route = createFileRoute("/control/complaints")({ component: ControlComplaintsPage });
