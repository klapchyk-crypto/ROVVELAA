import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostRequestsPage = lazyRoute(
  () => import("@/workspaces/host/HostCalendarAndBookings"),
  "HostRequestsPage",
);

export const Route = createFileRoute("/host/requests")({ component: HostRequestsPage });
