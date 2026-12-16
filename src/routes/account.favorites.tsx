import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerFavorites = lazyRoute(
  () => import("@/modules/traveler/TravelerPages"),
  "TravelerFavorites",
);

export const Route = createFileRoute("/account/favorites")({
  component: TravelerFavorites,
});
