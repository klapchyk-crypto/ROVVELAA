import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerPaymentsPage = lazyRoute(
  () => import("@/workspaces/traveler/TravelerCommsAndAccount"),
  "TravelerPaymentsPage",
);

export const Route = createFileRoute("/account/payments")({
  component: TravelerPaymentsPage,
});
