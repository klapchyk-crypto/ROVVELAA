import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const PropertyStudio = lazyRoute(
  () => import("@/workspaces/host/PropertyStudio"),
  "PropertyStudio",
);

export const Route = createFileRoute("/host/add")({ component: PropertyStudio });
