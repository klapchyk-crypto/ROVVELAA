import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerMessagesPage = lazyRoute(
  () => import("@/workspaces/traveler/TravelerCommsAndAccount"),
  "TravelerMessagesPage",
);

export const Route = createFileRoute("/account/messages")({
  component: TravelerMessagesPage,
});
