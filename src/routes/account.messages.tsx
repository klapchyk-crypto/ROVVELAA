import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerMessagesPage = lazyRoute(
  () => import("@/cabinets/traveler/TravelerAccountPage"),
  "TravelerMessagesPage",
);

export const Route = createFileRoute("/account/messages")({
  component: TravelerMessagesPage,
});
