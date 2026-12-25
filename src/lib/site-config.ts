
/**
 * Centralized public brand, canonical domain, auth redirect, and email configuration
 * for ROVVELA.
 *
 * Canonical Production Domain: https://rovvela.com
 * Technical compatibility keys (storage keys, API headers, Realtime channels, SQL schema)
 * intentionally remain separate and unchanged.
 */

export const SITE_BRAND = "ROVVELA";
export const SITE_CANONICAL_ORIGIN = "https://rovvela.com";
export const SITE_PRODUCTION_AUTH_ORIGIN = "https://rovvela.com";

export const SITE_EMAILS = {
  info: "rovvela@gmail.com",
  support: "rovvela@gmail.com",
  noreply: "noreply@rovvela.com",
  defaultFrom: "ROVVELA <noreply@rovvela.com>",
} as const;

const LEGACY_PLACEHOLDER_EMAILS = new Set([
  "support@rovvela.com",
  "support@rovella.com",
  "info@rovvela.com",
  "info@rovella.com",
  "admin.rovella@gmail.com",
  "admin.rovela@gmail.com",
]);

/**
 * Resolves the public support/contact email, replacing empty or legacy addresses
 * with the unified contact email (rovvela@gmail.com).
 */
export function resolvePublicSupportEmail(
  primary?: string | null,
  fallback?: string | null,
): string {
  for (const raw of [primary, fallback]) {
    const cleaned = raw?.trim();
    if (cleaned && !LEGACY_PLACEHOLDER_EMAILS.has(cleaned.toLowerCase())) {
      return cleaned;
    }
  }
  return SITE_EMAILS.support;
}

const DEPRECATED_OR_INVALID_HOSTS = new Set([
  "rovella.vercel.app",
  "www.rovella.vercel.app",
  "rovvela-aistudio.netlify.app",
]);

function normalizeOrigin(raw: string | undefined): string {
  if (!raw) return "";
  const trimmed = raw.trim().replace(/\/+$/, "");
  return /^https?:\/\/[^/\s]+$/i.test(trimmed) ? trimmed : "";
}

export function isLocalOrigin(origin: string): boolean {
  try {
    const { hostname } = new URL(origin);
    const lower = hostname.toLowerCase();
    return (
      lower === "localhost" ||
      lower === "127.0.0.1" ||
      lower === "::1" ||
      lower === "[::1]" ||
      lower === "0.0.0.0" ||
      lower.endsWith(".localhost")
    );
  } catch {
    return false;
  }
}

export function isDeprecatedOrigin(origin: string): boolean {
  try {
    const { hostname } = new URL(origin);
    return DEPRECATED_OR_INVALID_HOSTS.has(hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function isEphemeralPreviewOrigin(origin: string): boolean {
  try {
    const { hostname } = new URL(origin);
    const lower = hostname.toLowerCase();
    return lower.endsWith(".run.app") && /^(?:ais-dev-|ais-pre-)/.test(lower);
  } catch {
    return false;
  }
}

/**
 * Returns true when the given origin is a transient Vercel Preview/Deployment URL
 * rather than the canonical Production Domain (https://rovvela.com).
 */
export function isVercelPreviewOrigin(
  origin: string,
  canonicalOrigin = SITE_PRODUCTION_AUTH_ORIGIN,
): boolean {
  try {
    const parsed = new URL(origin);
    const canonical = new URL(canonicalOrigin);
    const host = parsed.hostname.toLowerCase();
    if (!host.endsWith(".vercel.app")) {
      return false;
    }
    if (parsed.origin.toLowerCase() === SITE_PRODUCTION_AUTH_ORIGIN.toLowerCase()) {
      return false;
    }
    return parsed.origin.toLowerCase() !== canonical.origin.toLowerCase();
  } catch {
    return false;
  }
}

/**
 * Returns true when browserOrigin is the www/apex counterpart of targetOrigin
 * (e.g. https://www.example.ua vs https://example.ua, or vice versa) so switching
 * to a custom domain automatically consolidates duplicate hosts to one canonical URL.
 */
export function isAlternateWwwOrigin(browserOrigin: string, targetOrigin: string): boolean {
  try {
    const parsed = new URL(browserOrigin);
    const target = new URL(targetOrigin);
    const bHost = parsed.hostname.toLowerCase();
    const tHost = target.hostname.toLowerCase();
    if (!bHost || !tHost || bHost === tHost) return false;
    return `www.${tHost}` === bHost || `www.${bHost}` === tHost;
  } catch {
    return false;
  }
}

function readConfiguredOrigin(explicit?: string): string {
  if (explicit !== undefined) {
    return normalizeOrigin(explicit);
  }
  const viteOrigin =
    typeof import.meta !== "undefined" && import.meta.env
      ? normalizeOrigin(import.meta.env.VITE_APP_URL)
      : "";
  if (viteOrigin) return viteOrigin;

  if (typeof process !== "undefined" && process.env) {
    return normalizeOrigin(process.env["APP_URL"] || process.env["VITE_APP_URL"]);
  }

  return "";
}

/**
 * Resolves the single trusted Production Domain for ROVVELA.
 * Rejects localhost, transient Vercel preview hosts, ephemeral AI Studio preview hosts,
 * and deprecated/typo domains.
 */
export function getProductionOrigin(configuredOrigin?: string): string {
  const candidate = readConfiguredOrigin(configuredOrigin);
  if (
    candidate &&
    !isLocalOrigin(candidate) &&
    !isDeprecatedOrigin(candidate) &&
    !isEphemeralPreviewOrigin(candidate) &&
    !isVercelPreviewOrigin(candidate, SITE_PRODUCTION_AUTH_ORIGIN)
  ) {
    return candidate;
  }
  return SITE_PRODUCTION_AUTH_ORIGIN;
}

/**
 * Resolves the canonical public origin for SEO metadata (canonical link, og:url).
 * Defaults to https://rovvela.com.
 */
export function getCanonicalOrigin(): string {
  return getProductionOrigin();
}

/**
 * Builds an absolute canonical URL for a given route pathname.
 */
export function buildCanonicalUrl(pathname = "/"): string {
  const base = getCanonicalOrigin();
  const normalizedPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${base}${normalizedPath}`;
}

export interface ResolveAuthOriginOptions {
  browserOrigin?: string;
  configuredOrigin?: string;
  isProd?: boolean;
}

export interface CanonicalRedirectLocation {
  origin?: string;
  pathname?: string;
  search?: string;
  hash?: string;
}

/**
 * When a production build is opened on a transient Vercel Preview URL
 * or a deprecated alias, redirects to the canonical Production Domain
 * (https://rovvela.com), preserving the requested path and query.
 *
 * Localhost development, test environments, AI Studio Preview (*.run.app),
 * and requests already on the canonical Production Domain return null.
 */
export function getCanonicalProductionRedirectUrl(
  locationLike?: CanonicalRedirectLocation,
  options?: { configuredOrigin?: string; isProd?: boolean },
): string | null {
  const isProd =
    options?.isProd ??
    Boolean(
      typeof import.meta !== "undefined" &&
      import.meta.env?.PROD &&
      import.meta.env?.MODE !== "test",
    );

  if (!isProd) {
    return null;
  }

  const browserOrigin = normalizeOrigin(
    locationLike?.origin !== undefined
      ? locationLike.origin
      : typeof window !== "undefined"
        ? window.location?.origin
        : undefined,
  );
  if (!browserOrigin || isLocalOrigin(browserOrigin)) {
    return null;
  }

  const targetOrigin = getProductionOrigin(options?.configuredOrigin);
  if (browserOrigin.toLowerCase() === targetOrigin.toLowerCase()) {
    return null;
  }

  const isSupersededDefaultVercel =
    targetOrigin.toLowerCase() !== SITE_PRODUCTION_AUTH_ORIGIN.toLowerCase() &&
    browserOrigin.toLowerCase() === SITE_PRODUCTION_AUTH_ORIGIN.toLowerCase();

  const shouldConsolidate =
    isVercelPreviewOrigin(browserOrigin, targetOrigin) ||
    isDeprecatedOrigin(browserOrigin) ||
    isAlternateWwwOrigin(browserOrigin, targetOrigin) ||
    isSupersededDefaultVercel;
  if (!shouldConsolidate) {
    return null;
  }

  const rawPathname =
    locationLike?.pathname !== undefined
      ? locationLike.pathname
      : typeof window !== "undefined"
        ? window.location?.pathname
        : "/";
  const rawSearch =
    locationLike?.search !== undefined
      ? locationLike.search
      : typeof window !== "undefined"
        ? window.location?.search
        : "";
  const rawHash =
    locationLike?.hash !== undefined
      ? locationLike.hash
      : typeof window !== "undefined"
        ? window.location?.hash
        : "";

  // Never bounce an in-flight PKCE ?code= callback away from the origin that holds its verifier
  const cleanSearch = rawSearch.startsWith("?") ? rawSearch.slice(1) : rawSearch;
  if (new URLSearchParams(cleanSearch).has("code")) {
    return null;
  }

  const safePath =
    rawPathname &&
    rawPathname.startsWith("/") &&
    !rawPathname.startsWith("//") &&
    !rawPathname.includes("\\")
      ? rawPathname.replace(/\/{2,}/g, "/")
      : "/";

  const normalizedRelative =
    normalizeSpaInitialPath(safePath, rawSearch, rawHash, "/") ??
    `${safePath}${rawSearch}${rawHash}`;

  return `${targetOrigin}${normalizedRelative}`;
}

/**
 * Resolves the origin for Supabase Auth callbacks
 * (email verification, OAuth, password recovery).
 *
 * - On the canonical Production Domain (https://rovvela.com), uses that exact origin.
 * - On transient Vercel Preview URLs or deprecated origins, resolves to the canonical
 *   Production Domain.
 * - During local development, preserves localhost.
 * - In production builds, forbids localhost and falls back to https://rovvela.com.
 */
export function resolveAuthOrigin(options?: ResolveAuthOriginOptions): string {
  const isProd =
    options?.isProd ??
    Boolean(
      typeof import.meta !== "undefined" &&
      import.meta.env?.PROD &&
      import.meta.env?.MODE !== "test",
    );

  const targetProdOrigin = getProductionOrigin(options?.configuredOrigin);

  const browserOrigin = normalizeOrigin(
    options?.browserOrigin !== undefined
      ? options.browserOrigin
      : typeof window !== "undefined"
        ? window.location?.origin
        : undefined,
  );

  if (browserOrigin) {
    if (isLocalOrigin(browserOrigin)) {
      return isProd ? targetProdOrigin : browserOrigin;
    }
    const isSupersededDefaultVercel =
      targetProdOrigin.toLowerCase() !== SITE_PRODUCTION_AUTH_ORIGIN.toLowerCase() &&
      browserOrigin.toLowerCase() === SITE_PRODUCTION_AUTH_ORIGIN.toLowerCase();
    if (
      isVercelPreviewOrigin(browserOrigin, targetProdOrigin) ||
      isDeprecatedOrigin(browserOrigin) ||
      isAlternateWwwOrigin(browserOrigin, targetProdOrigin) ||
      isSupersededDefaultVercel
    ) {
      return targetProdOrigin;
    }
    return browserOrigin;
  }

  return targetProdOrigin;
}

/**
 * Returns the normalized Vite base path prefix without a trailing slash:
 * - "" for root deployments ("/")
 * - "/repo-name" for subpath deployments
 */
export function getAppBasePath(rawBase?: string): string {
  const source =
    rawBase !== undefined
      ? rawBase
      : typeof import.meta !== "undefined" && import.meta.env
        ? String(import.meta.env.BASE_URL ?? "/")
        : "/";
  const trimmed = source.trim();
  if (!trimmed || trimmed === "/") return "";
  const withLeading = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return withLeading.replace(/\/+$/, "");
}

/**
 * Resolves a public/static asset path relative to the active Vite base path.
 */
export function resolvePublicAssetUrl(assetPath: string, rawBase?: string): string {
  const cleanAsset = assetPath.replace(/^\/+/, "");
  const basePrefix = getAppBasePath(rawBase);
  return `${basePrefix}/${cleanAsset}`;
}

/**
 * Resolves the safe runtime redirect URL for Supabase Auth callbacks
 * on the canonical domain.
 */
export function getAuthRedirectUrl(
  pathname = "/login",
  options?: ResolveAuthOriginOptions,
): string {
  const basePrefix = getAppBasePath();
  const normalizedPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${resolveAuthOrigin(options)}${basePrefix}${normalizedPath}`;
}

/**
 * Detects Supabase Auth / OAuth callback parameters in the URL query string or hash fragment.
 */
export function hasAuthCallbackParams(search: string, hash: string): boolean {
  const cleanSearch = search.startsWith("?") ? search.slice(1) : search;
  const cleanHash = hash.startsWith("#") ? hash.slice(1) : hash;
  const searchParams = new URLSearchParams(cleanSearch);
  const hashParams = new URLSearchParams(cleanHash);

  if (
    searchParams.has("code") ||
    searchParams.has("token_hash") ||
    hashParams.has("access_token") ||
    hashParams.has("refresh_token")
  ) {
    return true;
  }

  const hasError = Boolean(searchParams.get("error") || hashParams.get("error"));
  const hasErrorDetail = Boolean(
    searchParams.get("error_description") ||
    hashParams.get("error_description") ||
    searchParams.get("error_code") ||
    hashParams.get("error_code"),
  );
  return hasError && hasErrorDetail;
}

/**
 * Normalizes an incoming browser URL before TanStack Router initializes:
 * 1. Strips redundant trailing slashes on non-root SPA paths.
 * 2. Rescues legacy subpath auth callbacks.
 * 3. Routes Supabase OAuth / email callback parameters directly to /auth/callback.
 *
 * Strictly enforces same-origin relative pathnames.
 * Returns the normalized relative URL if rewriting is needed, or null.
 */
export function normalizeSpaInitialPath(
  pathname: string,
  search: string,
  hash: string,
  rawBase?: string,
): string | null {
  if (
    !pathname ||
    !pathname.startsWith("/") ||
    pathname.startsWith("//") ||
    pathname.includes("\\")
  ) {
    return null;
  }

  const basePrefix = getAppBasePath(rawBase);
  const callbackPath = `${basePrefix}/auth/callback`;
  const rootPath = basePrefix || "/";

  let targetPath = pathname.replace(/\/{2,}/g, "/");

  // On root deployments (Vercel, AI Studio), strip stale subpath repo prefixes
  if (!basePrefix) {
    const legacyPrefixMatch = targetPath.match(
      /^\/(?:rovvela-aistudio|rovvelaa|rovvela-next)(\/.*)?$/i,
    );
    if (legacyPrefixMatch) {
      targetPath = legacyPrefixMatch[1] || "/";
    }
  } else {
    const lowerTarget = targetPath.toLowerCase();
    const lowerBase = basePrefix.toLowerCase();
    if (lowerTarget === lowerBase) {
      targetPath = basePrefix;
    } else if (lowerTarget.startsWith(`${lowerBase}/`) && !targetPath.startsWith(`${basePrefix}/`)) {
      targetPath = `${basePrefix}${targetPath.slice(basePrefix.length)}`;
    }
  }

  if (targetPath.length > 1 && targetPath !== `${basePrefix}/` && targetPath.endsWith("/")) {
    targetPath = targetPath.replace(/\/+$/, "") || "/";
  }

  // Rescue /index.html landing to root path
  if (targetPath === "/index.html" || (basePrefix && targetPath === `${basePrefix}/index.html`)) {
    targetPath = rootPath;
  }

  // Rescue legacy subpath callbacks such as /any-prefix/auth/callback
  if (targetPath.endsWith("/auth/callback") && targetPath !== callbackPath) {
    targetPath = callbackPath;
  }

  // Rescue OAuth / email callbacks that bounced to /, /login, or an unmatched path
  if (hasAuthCallbackParams(search, hash) && targetPath !== callbackPath) {
    targetPath = callbackPath;
  }

  if (targetPath === pathname) {
    return null;
  }

  return `${targetPath}${search}${hash}`;
}
