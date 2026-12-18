import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostRequestsPage = lazyRoute(
  () => import("@/cabinets/host/HostBookingsAndCalendar"),
  "HostRequestsPage",
);

export const Route = createFileRoute("/host/requests")({
  component: HostRequestsPage,
});
