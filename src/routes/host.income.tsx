import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostIncomePage = lazyRoute(
  () => import("@/cabinets/host/HostFinanceAndSettings"),
  "HostIncomePage",
);

export const Route = createFileRoute("/host/income")({
  component: HostIncomePage,
});
