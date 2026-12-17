import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerHistoryPage = lazyRoute(
  () => import("@/workspaces/traveler/TravelerCommsAndAccount"),
  "TravelerHistoryPage",
);

export const Route = createFileRoute("/account/history")({
  component: TravelerHistoryPage,
});
