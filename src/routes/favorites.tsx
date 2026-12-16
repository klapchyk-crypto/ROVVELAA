import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerLayout = lazyRoute(
  () => import("@/modules/traveler/TravelerLayout"),
  "TravelerLayout",
);
const TravelerFavorites = lazyRoute(
  () => import("@/modules/traveler/TravelerPages"),
  "TravelerFavorites",
);

export const Route = createFileRoute("/favorites")({
  head: () => ({
    meta: [
      { title: "Обране — ROVVELA" },
      { name: "description", content: "Збережені об'єкти розміщення на ROVVELA." },
      { property: "og:title", content: "Обране — ROVVELA" },
      { property: "og:description", content: "Збережені об'єкти розміщення на ROVVELA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <TravelerLayout>
      <TravelerFavorites />
    </TravelerLayout>
  ),
});
