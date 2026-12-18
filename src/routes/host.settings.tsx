import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostSettingsPage = lazyRoute(
  () => import("@/cabinets/host/HostFinanceAndSettings"),
  "HostSettingsPage",
);

export const Route = createFileRoute("/host/settings")({
  component: HostSettingsPage,
});
