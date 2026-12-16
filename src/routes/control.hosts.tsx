import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlHosts = lazyRoute(
  () => import("@/modules/control/ControlSections"),
  "ControlHosts",
);

export const Route = createFileRoute("/control/hosts")({
  component: ControlHosts,
});
