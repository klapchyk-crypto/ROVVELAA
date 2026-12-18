import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerLayout = lazyRoute(
  () => import("@/cabinets/traveler/TravelerLayout"),
  "TravelerLayout",
);
const TravelerTripsPage = lazyRoute(
  () => import("@/cabinets/traveler/TravelerBookingsPage"),
  "TravelerTripsPage",
);

export const Route = createFileRoute("/trips")({
  head: () => ({
    meta: [{ title: "Мої поїздки — ROVVELA" }, { name: "robots", content: "noindex" }],
  }),
  component: () => (
    <TravelerLayout>
      <TravelerTripsPage />
    </TravelerLayout>
  ),
});
