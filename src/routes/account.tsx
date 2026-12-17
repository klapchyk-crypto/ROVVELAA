import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerWorkspace = lazyRoute(
  () => import("@/workspaces/traveler/TravelerWorkspace"),
  "TravelerWorkspace",
);

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [{ title: "Кабінет мандрівника — ROVVELA" }, { name: "robots", content: "noindex" }],
  }),
  component: TravelerWorkspace,
});
