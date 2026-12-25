// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const explicitNitroPreset =
  process.env["NITRO_PRESET"] ||
  (process.env["VERCEL"] === "1" || process.env["VERCEL"] === "true"
    ? "vercel"
    : process.env["NETLIFY"] === "true" || process.env["NETLIFY"] === "1"
      ? "netlify"
      : process.env["WORKERS_CI"] === "1" ||
          process.env["WORKERS_CI"] === "true" ||
          process.env["CLOUDFLARE"] === "1" ||
          process.env["CLOUDFLARE"] === "true"
        ? "cloudflare-module"
        : undefined);

export default defineConfig({
  nitro: {
    ...(explicitNitroPreset ? { preset: explicitNitroPreset } : {}),
    compatibilityDate: "2025-11-01",
    cloudflare: {
      deployConfig: true,
      nodeCompat: true,
    },
    // Root index.html is only for GitHub Pages static SPA (vite.pages.config.ts).
    // Disabling Nitro's auto-detected HTML template ensures Nitro wires TanStack Start's
    // SSR service (src/server.ts) for all SSR pages and all /api/* routes.
    renderer: false,
    // nf3/db marks "tslib" as a NonBundleablePackage by default, which leaves bare
    // `import ... from "tslib"` statements in _libs/supabase__functions-js.mjs and
    // _libs/supabase__auth-js.mjs. Bundling tslib and @supabase/* inline guarantees
    // zero missing runtime package errors on Vercel Functions (/var/task).
    noExternals: ["tslib", /^@supabase\//],
    traceDeps: ["!tslib"],
    vercel: {
      functions: {
        runtime: "nodejs22.x",
      },
      config: {
        routes: [
          {
            src: "/(.*)",
            headers: {
              "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
              "X-Content-Type-Options": "nosniff",
              "Referrer-Policy": "strict-origin-when-cross-origin",
              "X-Frame-Options": "SAMEORIGIN",
              "Permissions-Policy": "camera=(), microphone=(), geolocation=*",
            },
            continue: true,
          },
          {
            src: "/assets/(.*)",
            headers: {
              "Cache-Control": "public, max-age=31536000, immutable",
            },
            continue: true,
          },
          {
            src: "/data/(.*)",
            headers: {
              "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
            },
            continue: true,
          },
          {
            src: "/(favicon\\.svg|apple-touch-icon\\.png|icon-192\\.png|icon-512\\.png)",
            headers: {
              "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
            },
            continue: true,
          },
          {
            src: "/sw.js",
            headers: {
              "Cache-Control": "no-cache, no-store, must-revalidate",
              "Service-Worker-Allowed": "/",
            },
            continue: true,
          },
          {
            src: "/manifest.webmanifest",
            headers: {
              "Content-Type": "application/manifest+json; charset=utf-8",
              "Cache-Control": "no-cache",
            },
            continue: true,
          },
          {
            src: "/manifest.json",
            headers: {
              "Content-Type": "application/manifest+json; charset=utf-8",
              "Cache-Control": "no-cache",
            },
            continue: true,
          },
        ],
      },
    },
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  vite: {
    server: {
      host: "0.0.0.0",
      port: 3000,
      allowedHosts: true,
    },
  },
});
