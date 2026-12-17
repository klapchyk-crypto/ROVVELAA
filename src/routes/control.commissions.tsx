import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlCommissionsPage = lazyRoute(
  () => import("@/workspaces/control/ControlInventoryAndFinance"),
  "ControlCommissionsPage",
);

export const Route = createFileRoute("/control/commissions")({ component: ControlCommissionsPage });
