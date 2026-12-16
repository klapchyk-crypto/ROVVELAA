import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerOverview = lazyRoute(
  () => import("@/modules/traveler/TravelerPages"),
  "TravelerOverview",
);

export const Route = createFileRoute("/account/")({
  component: TravelerOverview,
});
