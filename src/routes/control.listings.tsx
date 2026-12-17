import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlListingsPage = lazyRoute(
  () => import("@/workspaces/control/ControlInventoryAndFinance"),
  "ControlListingsPage",
);

export const Route = createFileRoute("/control/listings")({ component: ControlListingsPage });
