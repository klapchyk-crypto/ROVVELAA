import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const TravelerSecurity = lazyRoute(
  () => import("@/modules/traveler/TravelerPages"),
  "TravelerSecurity",
);

export const Route = createFileRoute("/account/security")({
  component: TravelerSecurity,
});
