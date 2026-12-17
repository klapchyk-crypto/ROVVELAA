import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerNotificationsPage = lazyRoute(
  () => import("@/workspaces/traveler/TravelerCommsAndAccount"),
  "TravelerNotificationsPage",
);

export const Route = createFileRoute("/account/notifications")({
  component: TravelerNotificationsPage,
});
