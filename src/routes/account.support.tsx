import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerSupportPage = lazyRoute(
  () => import("@/workspaces/traveler/TravelerCommsAndAccount"),
  "TravelerSupportPage",
);

export const Route = createFileRoute("/account/support")({
  component: TravelerSupportPage,
});
