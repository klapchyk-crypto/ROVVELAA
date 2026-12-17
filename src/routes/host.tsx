import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostWorkspace = lazyRoute(() => import("@/workspaces/host/HostWorkspace"), "HostWorkspace");

export const Route = createFileRoute("/host")({
  head: () => ({
    meta: [{ title: "Кабінет власника — ROVVELA HOST" }, { name: "robots", content: "noindex" }],
  }),
  component: HostWorkspace,
});
