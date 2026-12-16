import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlTravelers = lazyRoute(
  () => import("@/modules/control/ControlSections"),
  "ControlTravelers",
);

export const Route = createFileRoute("/control/travelers")({
  component: ControlTravelers,
});
