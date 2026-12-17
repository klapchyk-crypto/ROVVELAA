import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlBookingsPage = lazyRoute(
  () => import("@/workspaces/control/ControlInventoryAndFinance"),
  "ControlBookingsPage",
);

export const Route = createFileRoute("/control/bookings")({ component: ControlBookingsPage });
