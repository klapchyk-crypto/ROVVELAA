import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostPricingPage = lazyRoute(
  () => import("@/cabinets/host/HostBookingsAndCalendar"),
  "HostPricingPage",
);

export const Route = createFileRoute("/host/pricing")({
  component: HostPricingPage,
});
