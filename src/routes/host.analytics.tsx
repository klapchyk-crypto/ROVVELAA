import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostAnalyticsPage = lazyRoute(
  () => import("@/cabinets/host/HostFinanceAndSettings"),
  "HostAnalyticsPage",
);

export const Route = createFileRoute("/host/analytics")({
  component: HostAnalyticsPage,
});
