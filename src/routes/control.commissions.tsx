import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlCommissions = lazyRoute(
  () => import("@/modules/control/ControlSections"),
  "ControlCommissions",
);

export const Route = createFileRoute("/control/commissions")({
  component: ControlCommissions,
});
