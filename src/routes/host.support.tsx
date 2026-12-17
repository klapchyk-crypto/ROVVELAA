import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostSupportPage = lazyRoute(
  () => import("@/workspaces/host/HostFinanceAndOps"),
  "HostSupportPage",
);

export const Route = createFileRoute("/host/support")({ component: HostSupportPage });
