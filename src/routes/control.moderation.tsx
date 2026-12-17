import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ControlModerationPage = lazyRoute(
  () => import("@/workspaces/control/ControlInventoryAndFinance"),
  "ControlModerationPage",
);

export const Route = createFileRoute("/control/moderation")({ component: ControlModerationPage });
