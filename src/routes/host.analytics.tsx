import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostAnalytics = lazyRoute(
  () => import("@/modules/host/HostAnalyticsAndSupport"),
  "HostAnalytics",
);

export const Route = createFileRoute("/host/analytics")({
  component: HostAnalytics,
});
