import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostMessagesPage = lazyRoute(
  () => import("@/workspaces/host/HostCalendarAndBookings"),
  "HostMessagesPage",
);

export const Route = createFileRoute("/host/messages")({ component: HostMessagesPage });
