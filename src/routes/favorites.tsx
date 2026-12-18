import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerLayout = lazyRoute(
  () => import("@/cabinets/traveler/TravelerLayout"),
  "TravelerLayout",
);
const TravelerFavoritesPage = lazyRoute(
  () => import("@/cabinets/traveler/TravelerBookingsPage"),
  "TravelerFavoritesPage",
);

export const Route = createFileRoute("/favorites")({
  head: () => ({
    meta: [{ title: "Обране — ROVVELA" }, { name: "robots", content: "noindex" }],
  }),
  component: () => (
    <TravelerLayout>
      <TravelerFavoritesPage />
    </TravelerLayout>
  ),
});
