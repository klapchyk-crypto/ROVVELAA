import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerProfilePage = lazyRoute(
  () => import("@/cabinets/traveler/TravelerAccountPage"),
  "TravelerProfilePage",
);

export const Route = createFileRoute("/account/profile")({
  component: TravelerProfilePage,
});
