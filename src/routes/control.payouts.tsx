import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlPayouts = lazyRoute(
  () => import("@/modules/control/ControlSections"),
  "ControlPayouts",
);

export const Route = createFileRoute("/control/payouts")({
  component: ControlPayouts,
});
