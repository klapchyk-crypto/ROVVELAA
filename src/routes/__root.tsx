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

const LEGACY_PATH_REDIRECTS: Record<string, string> = {
  "/register": "/login",
  "/signup": "/login",
  "/sign-up": "/login",
  "/signin": "/login",
  "/sign-in": "/login",
  "/auth": "/login",
  "/owner": "/host",
  "/owners": "/host",
  "/traveler": "/account",
  "/cabinet": "/account",
  "/dashboard": "/account",
  "/bookings": "/account/bookings",
  "/messages": "/account/messages",
  "/notifications": "/account/notifications",
  "/settings": "/account/profile",
  "/account/settings": "/account/profile",
  "/support": "/account/support",
  "/host/finance": "/host/income",
  "/host/finances": "/host/income",
  "/host/new": "/host/add",
  "/host/properties": "/host/listings",
  "/control/dashboard": "/control",
  "/control/finance": "/control/commissions",
  "/control/finances": "/control/commissions",
  "/control/disputes": "/control/complaints",
  "/control/profile": "/account/profile",
  "/admin/dashboard": "/control",
  "/admin/profile": "/account/profile",
  "/admin/finance": "/control/commissions",
  "/admin/disputes": "/control/complaints",
};

function getRescuedNotFoundHref(
  routerPathname?: string,
  routerSearch?: string,
  routerHash?: string,
): string | null {
  const rawPath =
    routerPathname || (typeof window !== "undefined" ? window.location.pathname : "");
  const rawSearch =
    routerSearch ?? (typeof window !== "undefined" ? window.location.search : "");
  const rawHash =
    routerHash ?? (typeof window !== "undefined" ? window.location.hash : "");
  if (!rawPath) return null;

  const normalized = normalizeSpaInitialPath(rawPath, rawSearch, rawHash);
  if (normalized) {
    const basePrefix = getAppBasePath();
    return basePrefix && normalized.startsWith(basePrefix)
      ? normalized.slice(basePrefix.length) || "/"
      : normalized;
  }
  const basePrefix = getAppBasePath();
  const relativePath =
    basePrefix && rawPath.startsWith(basePrefix) ? rawPath.slice(basePrefix.length) || "/" : rawPath;
  const trimmedPath = relativePath.replace(/\/+$/, "").toLowerCase();

  if (
    trimmedPath.endsWith("/auth/callback") ||
    hasAuthCallbackParams(rawSearch, rawHash)
  ) {
    return `/auth/callback${rawSearch}${rawHash}`;
  }

  if (trimmedPath in LEGACY_PATH_REDIRECTS) {
    return `${LEGACY_PATH_REDIRECTS[trimmedPath]}${rawSearch}`;
  }
  if (trimmedPath.startsWith("/admin/")) {
    const suffix = trimmedPath.slice("/admin".length);
    const mapped = `/control${suffix}`;
    return `${LEGACY_PATH_REDIRECTS[mapped] ?? mapped}${rawSearch}`;
  }
  if (trimmedPath.startsWith("/owner/")) {
    return `/host${trimmedPath.slice("/owner".length)}${rawSearch}`;
  }
  if (trimmedPath.startsWith("/traveler/")) {
    return `/account${trimmedPath.slice("/traveler".length)}${rawSearch}`;
  }
  if (trimmedPath.startsWith("/cabinet/")) {
    return `/account${trimmedPath.slice("/cabinet".length)}${rawSearch}`;
  }
  if (trimmedPath.startsWith("/account/")) {
    return `/account/bookings${rawSearch}`;
  }
  if (trimmedPath.startsWith("/host/")) {
    return `/host${rawSearch}`;
  }
  if (trimmedPath.startsWith("/control/")) {
    return `/control${rawSearch}`;
  }

  return null;
}

function NotFoundComponent() {
  const router = useRouter();
  const loc = router.state.location;
  const rescuedHref = getRescuedNotFoundHref(loc.pathname, loc.searchStr, loc.hash);

  useEffect(() => {
    if (!rescuedHref) return;
    void router.navigate({ href: rescuedHref, replace: true });
  }, [router, rescuedHref]);

  if (rescuedHref) {
    return (
      <div className="rovvela-canvas flex min-h-screen items-center justify-center px-4">
        <div className="glass-sheet w-full max-w-md rounded-3xl p-8 text-center">
          <div className="mx-auto size-9 animate-spin rounded-full border-2 border-neutral-300 border-t-[#0F4C45]" />
          <h1 className="mt-5 text-xl font-semibold text-neutral-950">Завершуємо перехід…</h1>
          <p className="mt-2 text-sm text-neutral-600">
            Перенаправляємо вас до відповідного розділу ROVVELA.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rovvela-canvas flex min-h-screen items-center justify-center px-4">
      <div className="glass-sheet w-full max-w-md rounded-3xl p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0F4C45]">ROVVELA</p>
        <h1 className="mt-2 font-display text-6xl font-bold text-neutral-950">404</h1>
        <h2 className="mt-3 text-xl font-semibold text-neutral-950">Сторінку не знайдено</h2>
        <p className="mt-2 text-sm text-neutral-600">
          Такої сторінки немає або її адресу було оновлено.
        </p>
        {typeof window !== "undefined" && window.location.pathname && (
          <p className="mt-2 break-all font-mono text-xs text-neutral-400">
            {window.location.pathname}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <Link
            to="/"
            search={{}}
            className="inline-flex h-11 items-center justify-center rounded-xl bg-[#0F4C45] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0B3B35]"
          >
            На головну
          </Link>
          <Link
            to="/account/bookings"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-neutral-300 bg-white/70 px-5 text-sm font-medium text-neutral-800 transition-colors hover:bg-white"
          >
            Мої бронювання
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
    <div className="rovvela-canvas flex min-h-screen items-center justify-center px-4">
      <div className="glass-sheet w-full max-w-md rounded-3xl p-8 text-center">
        <h1 className="text-xl font-semibold tracking-tight text-neutral-950">
          Сторінка не завантажилася
        </h1>
        <p className="mt-2 text-sm text-neutral-600">
          Щось пішло не так. Спробуйте оновити сторінку або поверніться на головну карту.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex h-11 items-center justify-center rounded-xl bg-[#0F4C45] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0B3B35]"
          >
            Спробувати ще раз
          </button>
          <a
            href={getAppBasePath() ? `${getAppBasePath()}/` : "/"}
            className="inline-flex h-11 items-center justify-center rounded-xl border border-neutral-300 bg-white/70 px-5 text-sm font-medium text-neutral-800 transition-colors hover:bg-white"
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
