import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerHomePage = lazyRoute(
  () => import("@/cabinets/traveler/TravelerHomePage"),
  "TravelerHomePage",
);

export const Route = createFileRoute("/account/")({
  component: TravelerHomePage,
});
