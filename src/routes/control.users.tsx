import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const AdminUsersPage = lazyRoute(
  () => import("@/cabinets/admin/AdminAnalyticsAndPeople"),
  "AdminUsersPage",
);

export const Route = createFileRoute("/control/users")({
  component: AdminUsersPage,
});
