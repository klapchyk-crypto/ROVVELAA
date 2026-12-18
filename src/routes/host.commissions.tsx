import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostCommissionsPage = lazyRoute(
  () => import("@/cabinets/host/HostFinanceAndSettings"),
  "HostCommissionsPage",
);

export const Route = createFileRoute("/host/commissions")({
  component: HostCommissionsPage,
});
