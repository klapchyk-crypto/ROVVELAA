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
import { useEffect, useRef, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Toaster } from "@/components/ui/sonner";
import {
  getAppBasePath,
  getCanonicalProductionRedirectUrl,
  hasAuthCallbackParams,
  normalizeSpaInitialPath,
  resolvePublicAssetUrl,
  SITE_BRAND,
} from "@/lib/site-config";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { syncAnalyticsConsent, trackPageView } from "@/lib/analytics";
import { initPwaRuntime } from "@/lib/pwa";
import { useCookieConsent } from "@/modules/shared/cookie-consent";
import { initSupabaseSync, onSaveError } from "@/modules/shared/store";
import { PWAUpdateBanner } from "@/modules/shared/ui/pwa-controls";
import { CookieConsentManager } from "@/modules/shared/ui/cookie-banner";
import { SupportAssistantWidget } from "@/modules/support-assistant/SupportAssistantWidget";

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

function joinBasePath(basePrefix: string, internalPath: string): string {
  const cleanInternal = internalPath.startsWith("/") ? internalPath : `/${internalPath}`;
  if (!basePrefix) return cleanInternal;
  if (cleanInternal === "/") return `${basePrefix}/`;
  return `${basePrefix}${cleanInternal}`;
}

export function getRescuedNotFoundHref(
  routerPathname?: string,
  routerSearch?: string,
  routerHash?: string,
  rawBase?: string,
): string | null {
  const rawPath =
    routerPathname || (typeof window !== "undefined" ? window.location.pathname : "");
  const rawSearch =
    routerSearch ?? (typeof window !== "undefined" ? window.location.search : "");
  const rawHash =
    routerHash ?? (typeof window !== "undefined" ? window.location.hash : "");
  if (!rawPath) return null;

  const basePrefix = getAppBasePath(rawBase);
  const currentUrl = `${rawPath}${rawSearch}${rawHash}`;

  const normalized = normalizeSpaInitialPath(rawPath, rawSearch, rawHash, rawBase);
  if (normalized && normalized !== currentUrl) {
    return normalized;
  }

  const lowerRaw = rawPath.toLowerCase();
  const lowerBase = basePrefix.toLowerCase();
  const hasBasePrefix =
    Boolean(basePrefix) &&
    (lowerRaw === lowerBase || lowerRaw.startsWith(`${lowerBase}/`));
  const relativePath = hasBasePrefix ? rawPath.slice(basePrefix.length) || "/" : rawPath;
  const trimmedPath = relativePath.replace(/\/+$/, "").toLowerCase() || "/";

  const buildPublicTarget = (internalPath: string, includeHash = false): string | null => {
    const publicPath = joinBasePath(basePrefix, internalPath);
    const candidate = `${publicPath}${rawSearch}${includeHash ? rawHash : ""}`;
    // Prevent self-redirect infinite loops on both root and subpath deployments
    const currentComparable = `${rawPath.replace(/\/+$/, "") || "/"}${rawSearch}${includeHash ? rawHash : ""}`;
    const candidateComparable = `${publicPath.replace(/\/+$/, "") || "/"}${rawSearch}${includeHash ? rawHash : ""}`;
    if (candidate === currentUrl || candidateComparable === currentComparable) {
      return null;
    }
    return candidate;
  };

  if (
    trimmedPath.endsWith("/auth/callback") ||
    hasAuthCallbackParams(rawSearch, rawHash)
  ) {
    return buildPublicTarget("/auth/callback", true);
  }

  if (trimmedPath in LEGACY_PATH_REDIRECTS) {
    return buildPublicTarget(LEGACY_PATH_REDIRECTS[trimmedPath]!);
  }
  if (trimmedPath.startsWith("/admin/")) {
    const suffix = trimmedPath.slice("/admin".length);
    const mapped = `/control${suffix}`;
    return buildPublicTarget(LEGACY_PATH_REDIRECTS[mapped] ?? mapped);
  }
  if (trimmedPath.startsWith("/owner/")) {
    return buildPublicTarget(`/host${trimmedPath.slice("/owner".length)}`);
  }
  if (trimmedPath.startsWith("/traveler/")) {
    return buildPublicTarget(`/account${trimmedPath.slice("/traveler".length)}`);
  }
  if (trimmedPath.startsWith("/cabinet/")) {
    return buildPublicTarget(`/account${trimmedPath.slice("/cabinet".length)}`);
  }
  if (trimmedPath.startsWith("/account/") && trimmedPath !== "/account/bookings") {
    return buildPublicTarget("/account/bookings");
  }
  if (trimmedPath.startsWith("/host/")) {
    return buildPublicTarget("/host");
  }
  if (trimmedPath.startsWith("/control/")) {
    return buildPublicTarget("/control");
  }

  return null;
}

function NotFoundComponent() {
  const router = useRouter();
  const { t } = useI18n();
  const loc = router.state.location;
  const routerBase = router.basepath && router.basepath !== "/" ? router.basepath : undefined;
  const rescuedHref = getRescuedNotFoundHref(
    loc.pathname,
    loc.searchStr,
    loc.hash,
    routerBase,
  );
  const [redirectFailed, setRedirectFailed] = useState(false);
  const attemptedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    setRedirectFailed(false);
    if (!rescuedHref) {
      attemptedKeyRef.current = null;
      return;
    }
    const attemptKey = `${loc.pathname}=>${rescuedHref}`;
    if (attemptedKeyRef.current === attemptKey) {
      setRedirectFailed(true);
      return;
    }
    attemptedKeyRef.current = attemptKey;

    let cancelled = false;
    const timeoutId = window.setTimeout(() => {
      if (!cancelled) setRedirectFailed(true);
    }, 1200);

    void Promise.resolve(router.navigate({ href: rescuedHref, replace: true })).catch(() => {
      if (!cancelled) setRedirectFailed(true);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [router, loc.pathname, rescuedHref]);

  if (rescuedHref && !redirectFailed) {
    return (
      <div className="rovvela-canvas flex min-h-screen items-center justify-center px-4">
        <div className="glass-sheet w-full max-w-md rounded-3xl p-8 text-center">
          <div className="mx-auto size-9 animate-spin rounded-full border-2 border-neutral-300 border-t-[#0F4C45]" />
          <h1 className="mt-5 text-xl font-semibold text-neutral-950">{t("common.loading")}</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="rovvela-canvas flex min-h-screen items-center justify-center px-4">
      <div className="glass-sheet w-full max-w-md rounded-3xl p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0F4C45]">ROVVELA</p>
        <h1 className="mt-2 font-display text-6xl font-bold text-neutral-950">404</h1>
        <h2 className="mt-3 text-xl font-semibold text-neutral-950">
          {t("error.notFoundTitle")}
        </h2>
        <p className="mt-2 text-sm text-neutral-600">{t("error.notFoundDesc")}</p>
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
            {t("common.backHome")}
          </Link>
          <Link
            to="/account/bookings"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-neutral-300 bg-white/70 px-5 text-sm font-medium text-neutral-800 transition-colors hover:bg-white"
          >
            {t("roleMenu.myBookings")}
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
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#0F4C45" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { name: "apple-mobile-web-app-title", content: "ROVVELA" },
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
      ...(import.meta.env["VITE_GOOGLE_SITE_VERIFICATION"]
        ? [
            {
              name: "google-site-verification",
              content: String(import.meta.env["VITE_GOOGLE_SITE_VERIFICATION"]).trim(),
            },
          ]
        : []),
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "manifest", href: resolvePublicAssetUrl("manifest.webmanifest") },
      { rel: "icon", href: resolvePublicAssetUrl("favicon.svg"), type: "image/svg+xml" },
      {
        rel: "apple-touch-icon",
        sizes: "180x180",
        href: resolvePublicAssetUrl("apple-touch-icon.png"),
      },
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
  const { preferences } = useCookieConsent();

  useEffect(() => {
    onSaveError(() =>
      toast.error("Не вдалося зберегти зміни в браузері", {
        description: "Сховище переповнене — спробуйте видалити частину фото.",
      }),
    );
    const stopSync = initSupabaseSync();
    const stopPwa = initPwaRuntime();
    return () => {
      stopSync();
      stopPwa();
    };
  }, []);

  useEffect(() => {
    syncAnalyticsConsent(preferences.analytics);
    if (!preferences.analytics) return;
    trackPageView(router.state.location.pathname, true);
    const unsubscribe = router.subscribe("onResolved", () => {
      trackPageView(router.state.location.pathname, true);
    });
    return () => {
      unsubscribe();
    };
  }, [preferences.analytics, router]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const canonicalHref = getCanonicalProductionRedirectUrl(window.location);
    if (canonicalHref) {
      window.location.replace(canonicalHref);
      return;
    }
    if (!hasAuthCallbackParams(window.location.search, window.location.hash)) return;
    const routerBase = router.basepath && router.basepath !== "/" ? router.basepath : undefined;
    const normalized = normalizeSpaInitialPath(
      window.location.pathname,
      window.location.search,
      window.location.hash,
      routerBase,
    );
    if (!normalized) return;
    void router.navigate({ href: normalized, replace: true });
  }, [router]);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <PWAUpdateBanner />
      <CookieConsentManager />
      <SupportAssistantWidget />
      <Toaster position="top-center" richColors />
    </QueryClientProvider>
  );
}
