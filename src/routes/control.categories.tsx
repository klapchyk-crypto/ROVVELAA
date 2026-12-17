import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlCategoriesPage = lazyRoute(
  () => import("@/workspaces/control/ControlOpsAndSystem"),
  "ControlCategoriesPage",
  { defaultTab: "categories" },
);

export const Route = createFileRoute("/control/categories")({ component: ControlCategoriesPage });
