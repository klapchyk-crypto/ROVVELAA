import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerProfile = lazyRoute(
  () => import("@/modules/traveler/TravelerPages"),
  "TravelerProfile",
);

export const Route = createFileRoute("/account/profile")({
  component: TravelerProfile,
});
