import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerFavoritesPage = lazyRoute(
  () => import("@/cabinets/traveler/TravelerBookingsPage"),
  "TravelerFavoritesPage",
);

export const Route = createFileRoute("/account/favorites")({
  component: TravelerFavoritesPage,
});
