import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerHistoryPage = lazyRoute(
  () => import("@/cabinets/traveler/TravelerAccountPage"),
  "TravelerHistoryPage",
);

export const Route = createFileRoute("/account/history")({
  component: TravelerHistoryPage,
});
