import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerWorkspace = lazyRoute(
  () => import("@/workspaces/traveler/TravelerWorkspace"),
  "TravelerWorkspace",
);
const TravelerProfilePage = lazyRoute(
  () => import("@/workspaces/traveler/TravelerCommsAndAccount"),
  "TravelerProfilePage",
);

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [{ title: "Профіль — ROVVELA" }, { name: "robots", content: "noindex" }],
  }),
  component: () => (
    <TravelerWorkspace>
      <TravelerProfilePage />
    </TravelerWorkspace>
  ),
});
