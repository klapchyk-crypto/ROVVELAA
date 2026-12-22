import {
  Component,
  type ComponentType,
  type ErrorInfo,
  lazy,
  type ReactElement,
  type ReactNode,
  Suspense,
} from "react";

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

interface LazyBoundaryState {
  hasError: boolean;
}

export class LazyRouteErrorBoundary extends Component<
  { children: ReactNode; routeLabel: string },
  LazyBoundaryState
> {
  override state: LazyBoundaryState = { hasError: false };

  static getDerivedStateFromError(): LazyBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[ROVVELA] Lazy route "${this.props.routeLabel}" failed:`, error, info);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex min-h-[40vh] w-full items-center justify-center p-6"
        >
          <div className="glass-sheet w-full max-w-md rounded-3xl p-6 text-center">
            <h2 className="font-display text-lg font-semibold text-neutral-950">
              Не вдалося завантажити розділ
            </h2>
            <p className="mt-2 text-sm text-neutral-600">
              Спробуйте повторити завантаження або оновити сторінку.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false })}
                className="inline-flex h-10 items-center justify-center rounded-xl bg-[#0F4C45] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0B3B35]"
              >
                Спробувати ще раз
              </button>
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== "undefined") window.location.reload();
                }}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-neutral-300 bg-white/80 px-4 text-sm font-medium text-neutral-800 transition-colors hover:bg-white"
              >
                Оновити сторінку
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

/**
 * Wraps a dynamically imported named React component in React.lazy + Suspense + ErrorBoundary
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
      const target = mod[exportName];
      if (typeof target !== "function") {
        throw new Error(`Route export "${String(exportName)}" was not found in loaded module`);
      }
      if (typeof window !== "undefined") {
        try {
          window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
        } catch {
          // ignore storage errors
        }
      }
      return { default: target as ComponentType<Record<string, unknown>> };
    } catch (err) {
      if (typeof window !== "undefined" && isDynamicImportError(err)) {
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

  function LazyRouteWrapper(wrapperProps?: { children?: ReactNode }): ReactElement {
    return (
      <LazyRouteErrorBoundary routeLabel={String(exportName)}>
        <Suspense fallback={<RouteChunkFallback />}>
          <LazyComponent {...(props ?? {})}>{wrapperProps?.children}</LazyComponent>
        </Suspense>
      </LazyRouteErrorBoundary>
    );
  }

  LazyRouteWrapper.displayName = `LazyRoute(${String(exportName)})`;
  return LazyRouteWrapper;
}
