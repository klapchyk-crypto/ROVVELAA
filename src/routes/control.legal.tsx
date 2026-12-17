import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlLegalPage = lazyRoute(
  () => import("@/workspaces/control/ControlOpsAndSystem"),
  "ControlLegalPage",
);

export const Route = createFileRoute("/control/legal")({ component: ControlLegalPage });
