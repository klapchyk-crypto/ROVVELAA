import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostLayout = lazyRoute(
  () => import("@/cabinets/host/HostLayout"),
  "HostLayout",
);

export const Route = createFileRoute("/host")({
  head: () => ({
    meta: [{ title: "Кабінет власника — ROVVELA HOST" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: HostLayout,
});
