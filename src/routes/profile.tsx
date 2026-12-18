import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerLayout = lazyRoute(
  () => import("@/cabinets/traveler/TravelerLayout"),
  "TravelerLayout",
);
const TravelerProfilePage = lazyRoute(
  () => import("@/cabinets/traveler/TravelerAccountPage"),
  "TravelerProfilePage",
);

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [{ title: "Мій профіль — ROVVELA" }, { name: "robots", content: "noindex" }],
  }),
  component: () => (
    <TravelerLayout>
      <TravelerProfilePage />
    </TravelerLayout>
  ),
});
