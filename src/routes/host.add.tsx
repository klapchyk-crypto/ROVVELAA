import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const HostAddListingPage = lazyRoute(
  () => import("@/cabinets/host/ListingWizard"),
  "HostAddListingPage",
);

export const Route = createFileRoute("/host/add")({
  component: HostAddListingPage,
});
