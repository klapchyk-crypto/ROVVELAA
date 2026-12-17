import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlRegionsPage = lazyRoute(
  () => import("@/workspaces/control/ControlOpsAndSystem"),
  "ControlCategoriesPage",
  { defaultTab: "regions" },
);

export const Route = createFileRoute("/control/regions")({ component: ControlRegionsPage });
