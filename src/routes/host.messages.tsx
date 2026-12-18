import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostMessagesPage = lazyRoute(
  () => import("@/cabinets/host/HostBookingsAndCalendar"),
  "HostMessagesPage",
);

export const Route = createFileRoute("/host/messages")({
  component: HostMessagesPage,
});
