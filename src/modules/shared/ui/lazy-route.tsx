import { type ComponentType, lazy, type ReactElement, type ReactNode, Suspense } from "react";

const CHUNK_RELOAD_KEY = "rovvela:chunk-reload-attempted";

function isDynamicImportError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk|ChunkLoadError/i.test(
    err.message,
  );
}

function RouteChunkFallback() {
  return (
    <div
      className="flex min-h-[40vh] w-full items-center justify-center p-6"
      role="status"
      aria-live="polite"
      aria-label="Завантаження сторінки"
    >
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#085C5E]/20 border-t-[#085C5E]" />
    </div>
  );
}

/**
 * Wraps a dynamically imported named React component in React.lazy + Suspense
 * with automatic recovery when a stale deployment chunk hash is requested after a Vercel redeploy.
 */
export function lazyRoute<
  TModule extends Record<string, unknown>,
  TKey extends keyof TModule,
>(
  loader: () => Promise<TModule>,
  exportName: TKey,
  props?: Record<string, unknown>,
): (wrapperProps?: { children?: ReactNode }) => ReactElement {
  const LazyComponent = lazy(async () => {
    try {
      const mod = await loader();
      if (typeof window !== "undefined") {
        try {
          window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
        } catch {
          // ignore storage errors
        }
      }
      return { default: mod[exportName] as ComponentType<Record<string, unknown>> };
    } catch (err) {
      if (typeof window !== "undefined" && isDynamicImportError(err)) {
        let alreadyReloaded = false;
        try {
          alreadyReloaded = window.sessionStorage.getItem(CHUNK_RELOAD_KEY) === window.location.pathname;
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

  function LazyRouteWrapper(wrapperProps?: { children?: ReactNode }): ReactElement {
    return (
      <Suspense fallback={<RouteChunkFallback />}>
        <LazyComponent {...(props ?? {})}>{wrapperProps?.children}</LazyComponent>
      </Suspense>
    );
  }

  LazyRouteWrapper.displayName = `LazyRoute(${String(exportName)})`;
  return LazyRouteWrapper;
}
