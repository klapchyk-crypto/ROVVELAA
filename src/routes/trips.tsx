import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerWorkspace = lazyRoute(
  () => import("@/workspaces/traveler/TravelerWorkspace"),
  "TravelerWorkspace",
);
const TravelerTripsPage = lazyRoute(
  () => import("@/workspaces/traveler/TravelerHomeAndTrips"),
  "TravelerTripsPage",
);

export const Route = createFileRoute("/trips")({
  head: () => ({
    meta: [{ title: "Мої поїздки — ROVVELA" }, { name: "robots", content: "noindex" }],
  }),
  component: () => (
    <TravelerWorkspace>
      <TravelerTripsPage />
    </TravelerWorkspace>
  ),
});
