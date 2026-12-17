import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlPayoutsPage = lazyRoute(
  () => import("@/workspaces/control/ControlInventoryAndFinance"),
  "ControlPaymentsPage",
  { defaultTab: "payouts" },
);

export const Route = createFileRoute("/control/payouts")({ component: ControlPayoutsPage });
