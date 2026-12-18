import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerPaymentsPage = lazyRoute(
  () => import("@/cabinets/traveler/TravelerAccountPage"),
  "TravelerPaymentsPage",
);

export const Route = createFileRoute("/account/payments")({
  component: TravelerPaymentsPage,
});
