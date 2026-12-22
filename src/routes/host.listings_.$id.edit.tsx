import { lazy, Suspense } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { LazyRouteErrorBoundary } from "@/modules/shared/ui/lazy-route";

const CHUNK_RELOAD_KEY = "rovvela:chunk-reload-attempted";

const LazyHostEditListingPage = lazy(async () => {
  try {
    const mod = await import("@/cabinets/host/HostDashboardAndListings");
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
      } catch {
        // ignore
      }
    }
    return { default: mod.HostEditListingPage };
  } catch (err) {
    const isChunkErr =
      err instanceof Error &&
      /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk|ChunkLoadError/i.test(
        err.message,
      );
    if (typeof window !== "undefined" && isChunkErr) {
      let alreadyReloaded = false;
      try {
        alreadyReloaded =
          window.sessionStorage.getItem(CHUNK_RELOAD_KEY) === window.location.pathname;
      } catch {
        alreadyReloaded = false;
      }
      if (!alreadyReloaded) {
        try {
          window.sessionStorage.setItem(CHUNK_RELOAD_KEY, window.location.pathname);
        } catch {
          // ignore
        }
        window.location.reload();
        return new Promise<never>(() => {});
      }
    }
    throw err;
  }
});

function HostEditListingRoute() {
  const { id } = Route.useParams();
  return (
    <LazyRouteErrorBoundary routeLabel="HostEditListingPage">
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
    </LazyRouteErrorBoundary>
  );
}

export const Route = createFileRoute("/host/listings_/$id/edit")({
  component: HostEditListingRoute,
});
