import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import {
  getCanonicalOrigin,
  getCanonicalProductionRedirectUrl,
  hasAuthCallbackParams,
  normalizeSpaInitialPath,
} from "./lib/site-config";
import { handleCommercialApi } from "./server/commercial-api";
import {
  applySeoToHtmlResponse,
  buildRobotsTxt,
  generateDynamicSitemapResult,
} from "./server/seo";
import { getPublicSupabaseRuntimeConfig } from "./server/supabase-admin";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

function escapeJsonForHtmlScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function resolveRequestOrigin(request: Request, fallbackUrl: URL): string {
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || request.headers.get("host")?.trim();
  if (!host || /[\s/\\]/.test(host)) {
    return fallbackUrl.origin;
  }
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
  const proto =
    forwardedProto === "http" || forwardedProto === "https"
      ? forwardedProto
      : fallbackUrl.protocol.replace(/:$/, "");
  return `${proto}://${host}`;
}

function withSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  if (!headers.has("x-content-type-options")) {
    headers.set("x-content-type-options", "nosniff");
  }
  if (!headers.has("referrer-policy")) {
    headers.set("referrer-policy", "strict-origin-when-cross-origin");
  }
  if (!headers.has("x-frame-options")) {
    headers.set("x-frame-options", "SAMEORIGIN");
  }
  if (!headers.has("permissions-policy")) {
    headers.set("permissions-policy", "camera=(), microphone=(), geolocation=*");
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function injectPublicRuntimeConfig(response: Response): Promise<Response> {
  if (response.status >= 400) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("text/html")) return response;

  const pub = getPublicSupabaseRuntimeConfig();
  if (!pub.supabaseUrl || !pub.supabasePublishableKey) return response;

  const html = await response.text();
  if (html.includes("__ROVVELA_PUBLIC_CONFIG__")) {
    return new Response(html, { status: response.status, headers: response.headers });
  }

  const scriptTag = `<script>window.__ROVVELA_PUBLIC_CONFIG__=${escapeJsonForHtmlScript(pub)};</script>`;
  const patched = html.includes("</head>")
    ? html.replace("</head>", `${scriptTag}</head>`)
    : `${scriptTag}${html}`;

  const headers = new Headers(response.headers);
  headers.delete("content-length");
  return new Response(patched, { status: response.status, headers });
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

// Hosting compresses every response at the edge. Never compress a body (gzip, brotli,
// CompressionStream) or set content-encoding here or in a server route: the body gets encoded
// twice and renders garbled.
export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const url = new URL(request.url);
      const pathname = url.pathname;
      if (pathname.startsWith("/api/")) {
        const apiRes = await handleCommercialApi(request);
        const headers = new Headers(apiRes.headers);
        headers.set("X-Robots-Tag", "noindex, nofollow");
        return withSecurityHeaders(
          new Response(apiRes.body, {
            status: apiRes.status,
            statusText: apiRes.statusText,
            headers,
          }),
        );
      }
      if (request.method === "GET" || request.method === "HEAD") {
        const isProdRuntime =
          process.env["NODE_ENV"] === "production" ||
          process.env["VERCEL"] === "1" ||
          process.env["VERCEL"] === "true";
        const effectiveOrigin = resolveRequestOrigin(request, url);
        const canonicalOrigin = getCanonicalOrigin();

        if (pathname === "/robots.txt") {
          const body = buildRobotsTxt(canonicalOrigin);
          return withSecurityHeaders(
            new Response(request.method === "HEAD" ? null : body, {
              status: 200,
              headers: {
                "content-type": "text/plain; charset=utf-8",
                "cache-control": "public, max-age=3600, stale-while-revalidate=86400",
              },
            }),
          );
        }

        if (pathname === "/sitemap.xml") {
          const { xml, fetchedListingsOk } = await generateDynamicSitemapResult(canonicalOrigin);
          return withSecurityHeaders(
            new Response(request.method === "HEAD" ? null : xml, {
              status: 200,
              headers: {
                "content-type": "application/xml; charset=utf-8",
                "cache-control": fetchedListingsOk
                  ? "public, max-age=300, s-maxage=300, stale-while-revalidate=600"
                  : "no-store, max-age=0",
              },
            }),
          );
        }

        const canonicalRedirect = getCanonicalProductionRedirectUrl(
          {
            origin: effectiveOrigin,
            pathname,
            search: url.search,
            hash: "",
          },
          { isProd: isProdRuntime },
        );
        if (canonicalRedirect) {
          const status = hasAuthCallbackParams(url.search, "") ? 302 : 301;
          return Response.redirect(canonicalRedirect, status);
        }

        const normalizedPath = normalizeSpaInitialPath(pathname, url.search, "", "/");
        if (normalizedPath) {
          const status = hasAuthCallbackParams(url.search, "") ? 302 : 301;
          return Response.redirect(new URL(normalizedPath, effectiveOrigin), status);
        }
      }
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      const normalized = await normalizeCatastrophicSsrResponse(response);
      const withConfig = await injectPublicRuntimeConfig(normalized);
      const withSeo = await applySeoToHtmlResponse(withConfig, pathname, getCanonicalOrigin());
      return withSecurityHeaders(withSeo);
    } catch (error) {
      console.error(error);
      return withSecurityHeaders(
        new Response(renderErrorPage(), {
          status: 500,
          headers: { "content-type": "text/html; charset=utf-8" },
        }),
      );
    }
  },
};
