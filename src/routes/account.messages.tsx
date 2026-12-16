import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerMessages = lazyRoute(
  () => import("@/modules/traveler/TravelerPages"),
  "TravelerMessages",
);

export const Route = createFileRoute("/account/messages")({
  component: TravelerMessages,
});
