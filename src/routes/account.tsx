import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerLayout = lazyRoute(
  () => import("@/cabinets/traveler/TravelerLayout"),
  "TravelerLayout",
);

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [{ title: "Кабінет мандрівника — ROVVELA" }, { name: "robots", content: "noindex" }],
  }),
  component: TravelerLayout,
});
