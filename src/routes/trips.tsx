import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerLayout = lazyRoute(
  () => import("@/modules/traveler/TravelerLayout"),
  "TravelerLayout",
);
const TravelerBookings = lazyRoute(
  () => import("@/modules/traveler/TravelerPages"),
  "TravelerBookings",
);

export const Route = createFileRoute("/trips")({
  head: () => ({
    meta: [
      { title: "Мої бронювання — ROVVELA" },
      { name: "description", content: "Список бронювань мандрівника на ROVVELA." },
      { property: "og:title", content: "Мої бронювання — ROVVELA" },
      { property: "og:description", content: "Список бронювань мандрівника на ROVVELA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <TravelerLayout>
      <TravelerBookings />
    </TravelerLayout>
  ),
});
