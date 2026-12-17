import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlPaymentsPage = lazyRoute(
  () => import("@/workspaces/control/ControlInventoryAndFinance"),
  "ControlPaymentsPage",
  { defaultTab: "payments" },
);

export const Route = createFileRoute("/control/payments")({ component: ControlPaymentsPage });
