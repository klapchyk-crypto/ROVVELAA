import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostGuestsPage = lazyRoute(
  () => import("@/workspaces/host/HostCalendarAndBookings"),
  "HostGuestsPage",
);

export const Route = createFileRoute("/host/guests")({ component: HostGuestsPage });
