import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const AdminTravelersPage = lazyRoute(
  () => import("@/cabinets/admin/AdminAnalyticsAndPeople"),
  "AdminTravelersPage",
);

export const Route = createFileRoute("/control/travelers")({
  component: AdminTravelersPage,
});
