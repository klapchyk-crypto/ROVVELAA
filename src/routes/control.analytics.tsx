import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const AdminAnalyticsPage = lazyRoute(
  () => import("@/cabinets/admin/AdminAnalyticsAndPeople"),
  "AdminAnalyticsPage",
);

export const Route = createFileRoute("/control/analytics")({
  component: AdminAnalyticsPage,
});
