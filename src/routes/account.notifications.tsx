import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerNotifications = lazyRoute(
  () => import("@/modules/traveler/TravelerPages"),
  "TravelerNotifications",
);

export const Route = createFileRoute("/account/notifications")({
  component: TravelerNotifications,
});
