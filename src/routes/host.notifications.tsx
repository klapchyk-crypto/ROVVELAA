import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostNotificationsPage = lazyRoute(
  () => import("@/cabinets/host/HostFinanceAndSettings"),
  "HostNotificationsPage",
);

export const Route = createFileRoute("/host/notifications")({
  component: HostNotificationsPage,
});
