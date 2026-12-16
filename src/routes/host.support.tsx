import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostSupport = lazyRoute(
  () => import("@/modules/host/HostAnalyticsAndSupport"),
  "HostSupport",
);

export const Route = createFileRoute("/host/support")({
  component: HostSupport,
});
