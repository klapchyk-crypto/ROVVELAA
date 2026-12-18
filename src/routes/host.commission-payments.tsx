import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostCommissionPaymentsPage = lazyRoute(
  () => import("@/cabinets/host/HostFinanceAndSettings"),
  "HostCommissionPaymentsPage",
);

export const Route = createFileRoute("/host/commission-payments")({
  component: HostCommissionPaymentsPage,
});
