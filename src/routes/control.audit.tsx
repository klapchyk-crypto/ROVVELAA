import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlAuditPage = lazyRoute(
  () => import("@/workspaces/control/ControlOpsAndSystem"),
  "ControlAuditPage",
);

export const Route = createFileRoute("/control/audit")({ component: ControlAuditPage });
