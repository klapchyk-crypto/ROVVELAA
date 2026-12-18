import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Toaster } from "@/components/ui/sonner";
import {
  getAppBasePath,
  hasAuthCallbackParams,
  normalizeSpaInitialPath,
  resolvePublicAssetUrl,
  SITE_BRAND,
} from "@/lib/site-config";
import { toast } from "sonner";
import { initSupabaseSync, onSaveError } from "@/modules/shared/store";

const IS_STATIC_SPA = import.meta.env.VITE_STATIC_SPA === "true";

function getRescuedNotFoundHref(): string | null {
  if (typeof window === "undefined") return null;
  const normalized = normalizeSpaInitialPath(
    window.location.pathname,
    window.location.search,
    window.location.hash,
  );
  if (normalized) {
    const basePrefix = getAppBasePath();
    return basePrefix && normalized.startsWith(basePrefix)
      ? normalized.slice(basePrefix.length) || "/"
      : normalized;
  }
  const trimmedPath = window.location.pathname.replace(/\/+$/, "");
  if (
    trimmedPath.endsWith("/auth/callback") ||
    hasAuthCallbackParams(window.location.search, window.location.hash)
  ) {
    return `/auth/callback${window.location.search}${window.location.hash}`;
  }
  return null;
}

function NotFoundComponent() {
  const router = useRouter();
  const rescuedHref = getRescuedNotFoundHref();

  useEffect(() => {
    if (!rescuedHref) return;
    void router.navigate({ href: rescuedHref, replace: true });
  }, [router, rescuedHref]);

  if (rescuedHref) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="max-w-md text-center">
          <div className="mx-auto size-9 animate-spin rounded-full border-2 border-border border-t-primary" />
          <h1 className="mt-5 text-xl font-semibold text-foreground">Завершуємо перехід…</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Перенаправляємо вас до відповідного розділу ROVVELA.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Сторінку не знайдено</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Такої сторінки немає або її перенесено.
        </p>
        {typeof window !== "undefined" && window.location.pathname && (
          <p className="mt-1 font-mono text-xs text-muted-foreground/70 break-all">
            {window.location.pathname}
          </p>
        )}
        <div className="mt-6">
          <Link
            to="/"
            search={{}}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            На головну
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Сторінка не завантажилася
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Щось пішло не так. Спробуйте оновити сторінку або поверніться на головну.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Спробувати ще раз
          </button>
          <a
            href={getAppBasePath() ? `${getAppBasePath()}/` : "/"}
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            На головну
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "ROVVELA — житло, глемпінги та кемпінги на карті України" },
      {
        name: "description",
        content:
          "ROVVELA — туристична платформа: квартири, котеджі, глемпінги, кемпінги та стоянки для автодомів на інтерактивній карті України.",
      },
      { name: "author", content: SITE_BRAND },
      { property: "og:site_name", content: SITE_BRAND },
      { property: "og:locale", content: "uk_UA" },
      { property: "og:title", content: "ROVVELA — житло, глемпінги та кемпінги на карті України" },
      {
        property: "og:description",
        content:
          "Туристична платформа ROVVELA: житло та місця на природі на інтерактивній карті України.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: resolvePublicAssetUrl("favicon.svg"), type: "image/svg+xml" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Geologica:wght@400;500;600;700&family=Onest:wght@400;500;600;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  if (IS_STATIC_SPA || import.meta.env.MODE === "test") {
    return <>{children}</>;
  }
  return (
    <html lang="uk">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  useEffect(() => {
    onSaveError(() =>
      toast.error("Не вдалося зберегти зміни в браузері", {
        description: "Сховище переповнене — спробуйте видалити частину фото.",
      }),
    );
    return initSupabaseSync();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!hasAuthCallbackParams(window.location.search, window.location.hash)) return;
    const normalized = normalizeSpaInitialPath(
      window.location.pathname,
      window.location.search,
      window.location.hash,
    );
    if (!normalized) return;
    const basePrefix = getAppBasePath();
    const relativeHref =
      basePrefix && normalized.startsWith(basePrefix)
        ? normalized.slice(basePrefix.length) || "/"
        : normalized;
    void router.navigate({ href: relativeHref, replace: true });
  }, [router]);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <Toaster position="top-center" richColors />
    </QueryClientProvider>
  );
}
