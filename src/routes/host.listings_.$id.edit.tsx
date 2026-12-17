import { lazy, Suspense } from "react";
import { createFileRoute } from "@tanstack/react-router";

const LazyHostEditListingPage = lazy(async () => {
  const mod = await import("@/workspaces/host/HostOverviewAndListings");
  return { default: mod.HostEditListingPage };
});

function HostEditListingRoute() {
  const { id } = Route.useParams();
  return (
    <Suspense
      fallback={
        <div
          className="flex min-h-[40vh] w-full items-center justify-center p-6"
          role="status"
          aria-live="polite"
          aria-label="Завантаження редактора об'єкта"
        >
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#085C5E]/20 border-t-[#085C5E]" />
        </div>
      }
    >
      <LazyHostEditListingPage listingId={id} />
    </Suspense>
  );
}

export const Route = createFileRoute("/host/listings/$id/edit")({
  component: HostEditListingRoute,
});
