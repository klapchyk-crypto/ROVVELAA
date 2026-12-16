import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerLayout = lazyRoute(
  () => import("@/modules/traveler/TravelerLayout"),
  "TravelerLayout",
);
const TravelerProfile = lazyRoute(
  () => import("@/modules/traveler/TravelerPages"),
  "TravelerProfile",
);

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Профіль мандрівника — ROVVELA" },
      { name: "description", content: "Особисті дані та налаштування мандрівника ROVVELA." },
      { property: "og:title", content: "Профіль мандрівника — ROVVELA" },
      { property: "og:description", content: "Особисті дані та налаштування мандрівника ROVVELA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <TravelerLayout>
      <TravelerProfile />
    </TravelerLayout>
  ),
});
