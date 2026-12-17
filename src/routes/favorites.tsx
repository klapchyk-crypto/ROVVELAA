import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerWorkspace = lazyRoute(
  () => import("@/workspaces/traveler/TravelerWorkspace"),
  "TravelerWorkspace",
);
const TravelerFavoritesPage = lazyRoute(
  () => import("@/workspaces/traveler/TravelerHomeAndTrips"),
  "TravelerFavoritesPage",
);

export const Route = createFileRoute("/favorites")({
  head: () => ({
    meta: [{ title: "Обране — ROVVELA" }, { name: "robots", content: "noindex" }],
  }),
  component: () => (
    <TravelerWorkspace>
      <TravelerFavoritesPage />
    </TravelerWorkspace>
  ),
});
