import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerPayments = lazyRoute(
  () => import("@/modules/traveler/TravelerPages"),
  "TravelerPayments",
);

export const Route = createFileRoute("/account/payments")({
  component: TravelerPayments,
});
