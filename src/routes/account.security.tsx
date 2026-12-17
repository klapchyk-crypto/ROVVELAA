import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerProfilePage = lazyRoute(
  () => import("@/workspaces/traveler/TravelerCommsAndAccount"),
  "TravelerProfilePage",
);

export const Route = createFileRoute("/account/security")({
  component: TravelerProfilePage,
});
