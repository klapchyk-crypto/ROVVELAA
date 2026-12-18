import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerSecurityPage = lazyRoute(
  () => import("@/cabinets/traveler/TravelerAccountPage"),
  "TravelerSecurityPage",
);

export const Route = createFileRoute("/account/security")({
  component: TravelerSecurityPage,
});
