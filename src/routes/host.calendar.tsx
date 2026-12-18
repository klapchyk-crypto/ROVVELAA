import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostCalendarPage = lazyRoute(
  () => import("@/cabinets/host/HostBookingsAndCalendar"),
  "HostCalendarPage",
);

export const Route = createFileRoute("/host/calendar")({
  component: HostCalendarPage,
});
