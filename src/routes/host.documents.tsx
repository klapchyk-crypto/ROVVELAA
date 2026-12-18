import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostDocumentsPage = lazyRoute(
  () => import("@/cabinets/host/HostFinanceAndSettings"),
  "HostDocumentsPage",
);

export const Route = createFileRoute("/host/documents")({
  component: HostDocumentsPage,
});
