import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const AdminHostsPage = lazyRoute(
  () => import("@/cabinets/admin/AdminAnalyticsAndPeople"),
  "AdminHostsPage",
);

export const Route = createFileRoute("/control/hosts")({
  component: AdminHostsPage,
});
