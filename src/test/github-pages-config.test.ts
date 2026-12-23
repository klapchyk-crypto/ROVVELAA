import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { getAppBasePath, resolvePublicAssetUrl } from "@/lib/site-config";
import { routeTree } from "@/routeTree.gen";

const ROOT = process.cwd();
const FORBIDDEN_SERVER_SECRET_KEY = ["SUPABASE", "SERVICE", "ROLE", "KEY"].join("_");

describe("GitHub Pages Static SPA Deployment Configuration", () => {
  it("normalizes Vite base paths and resolves public assets cleanly for root and subpath deployments", () => {
    expect(getAppBasePath("/")).toBe("");
    expect(getAppBasePath("")).toBe("");
    expect(getAppBasePath("/rovvela/")).toBe("/rovvela");
    expect(getAppBasePath("rovvela")).toBe("/rovvela");
    expect(getAppBasePath("/rovvela-next/")).toBe("/rovvela-next");

    expect(resolvePublicAssetUrl("data/ua-settlements.json", "/")).toBe("/data/ua-settlements.json");
    expect(resolvePublicAssetUrl("/data/ua-settlements.json", "/rovvela/")).toBe(
      "/rovvela/data/ua-settlements.json",
    );
    expect(resolvePublicAssetUrl("favicon.svg", "/rovvela/")).toBe("/rovvela/favicon.svg");
  });

  it("matches all key SPA routes cleanly and builds basepath-prefixed links under a GitHub Pages repository basepath", () => {
    const sampleInternalPaths = [
      "/",
      "/about",
      "/login",
      "/auth/callback",
      "/listing/l-1",
      "/host",
      "/host/bookings",
      "/host/income",
      "/control",
      "/control/payments",
      "/legal/host-terms",
    ];

    for (const internalPath of sampleInternalPaths) {
      const publicUrl = internalPath === "/" ? "/rovvela/" : `/rovvela${internalPath}`;
      const history = createMemoryHistory({ initialEntries: [publicUrl] });
      const router = createRouter({
        routeTree,
        basepath: "/rovvela",
        history,
        context: { queryClient: new QueryClient() },
      });

      const parsed = router.parseLocation(history.location);
      const matches = router.matchRoutes(parsed.pathname);
      expect(matches.length).toBeGreaterThan(0);
      expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);

      const built = router.buildLocation({ to: internalPath as "/" });
      expect(built.href.startsWith("/rovvela")).toBe(true);
    }
  });

  it("provides a valid HTML5 root index.html without secrets and with SPA redirect restoration", () => {
    const html = readFileSync(path.join(ROOT, "index.html"), "utf8");
    expect(html).toContain("<!doctype html>");
    expect(html).toContain('<meta charset="UTF-8"');
    expect(html).toContain('name="viewport"');
    expect(html).toContain("ROVVELA");
    expect(html).toContain('<div id="root"></div>');
    expect(html).toContain("/src/main.spa.tsx");
    expect(html).toContain("rovvela:gh-pages-redirect");
    expect(html).not.toContain(FORBIDDEN_SERVER_SECRET_KEY);
  });

  it("configures GitHub Actions deploy-pages workflow safely with Node 22, reproducible npm ci, and no server secrets", () => {
    const workflowPath = path.join(ROOT, ".github/workflows/deploy-pages.yml");
    if (existsSync(workflowPath)) {
      const workflow = readFileSync(workflowPath, "utf8");
      expect(workflow).toContain('node-version: "22"');
      expect(workflow).toContain('cache: "npm"');
      expect(workflow).toContain("npm ci --no-audit --no-fund");
      expect(workflow).toContain("actions/configure-pages@v5");
      expect(workflow).toContain("npm run build:pages");
      expect(workflow).toContain("actions/upload-pages-artifact@v3");
      expect(workflow).toContain("path: ./dist");
      expect(workflow).toContain("actions/deploy-pages@v4");
      expect(workflow).toContain("VITE_SUPABASE_URL");
      expect(workflow).toContain("VITE_SUPABASE_PUBLISHABLE_KEY");
      expect(workflow).not.toContain(FORBIDDEN_SERVER_SECRET_KEY);
      expect(workflow).not.toContain("SUPABASE_DB_URL");
    }

    const npmrc = readFileSync(path.join(ROOT, ".npmrc"), "utf8");
    expect(npmrc).toContain("legacy-peer-deps=true");

    const lockfile = JSON.parse(
      readFileSync(path.join(ROOT, "package-lock.json"), "utf8"),
    ) as { lockfileVersion?: number; packages?: Record<string, unknown> };
    expect(lockfile.lockfileVersion).toBe(3);
    expect(Object.keys(lockfile.packages ?? {}).length).toBeGreaterThan(100);
  });

  it("prevents /favicon.ico and /api/* 404 requests in GitHub Pages static SPA builds", () => {
    const html = readFileSync(path.join(ROOT, "index.html"), "utf8");
    expect(html).toContain('rel="icon" type="image/svg+xml" href="%BASE_URL%favicon.svg"');
    expect(html).toContain('rel="shortcut icon" type="image/svg+xml" href="%BASE_URL%favicon.svg"');

    const pagesConfig = readFileSync(path.join(ROOT, "vite.pages.config.ts"), "utf8");
    expect(pagesConfig).toContain("GITHUB_REPOSITORY");
    expect(pagesConfig).toContain('rel="shortcut icon"');

    const commercialClient = readFileSync(
      path.join(ROOT, "src/lib/commercial-client.ts"),
      "utf8",
    );
    const exportedAsyncFns = commercialClient.match(/export async function \w+/g) ?? [];
    const staticGuards = commercialClient.match(/if \(IS_STATIC_SPA\)/g) ?? [];
    expect(exportedAsyncFns.length).toBeGreaterThan(10);
    expect(staticGuards.length).toBeGreaterThanOrEqual(exportedAsyncFns.length);
  });

  it("configures Vercel full-server Nitro Build Output API v3 build without static SPA overrides", () => {
    const vercelConfig = JSON.parse(readFileSync(path.join(ROOT, "vercel.json"), "utf8")) as {
      framework?: string;
      installCommand?: string;
      buildCommand?: string;
      outputDirectory?: string;
      rewrites?: Array<{ source?: string; destination?: string }>;
    };
    expect(vercelConfig.installCommand).toBe("npm ci --no-audit --no-fund");
    expect(vercelConfig.buildCommand).toBe("npm run build:vercel");
    expect(vercelConfig.framework).toBeUndefined();
    expect(vercelConfig.outputDirectory).toBeUndefined();
    expect(vercelConfig.rewrites).toBeUndefined();

    const pkg = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8")) as {
      engines?: { node?: string };
      dependencies?: Record<string, string>;
      scripts?: Record<string, string>;
    };
    expect(pkg.engines?.node).toBe("22.x");
    expect(pkg.dependencies?.["tslib"]).toBeTruthy();
    expect(pkg.scripts?.["build:vercel"]).toBe(
      "NODE_ENV=production NITRO_PRESET=vercel vite build --mode production && node scripts/verify-vercel-output.mjs",
    );
    expect(pkg.scripts?.["verify:vercel"]).toBe("node scripts/verify-vercel-output.mjs");
    expect(pkg.scripts?.["build:pages"]).toContain("vite.pages.config.ts");

    const viteConfig = readFileSync(path.join(ROOT, "vite.config.ts"), "utf8");
    expect(viteConfig).toContain('process.env["VERCEL"]');
    expect(viteConfig).toContain('"vercel"');
    expect(viteConfig).toContain('runtime: "nodejs22.x"');
    expect(viteConfig).toContain("continue: true");
    expect(viteConfig).toContain('noExternals: ["tslib", /^@supabase\\//]');
    expect(viteConfig).toContain('traceDeps: ["!tslib"]');

    const gitignore = readFileSync(path.join(ROOT, ".gitignore"), "utf8");
    expect(gitignore).toMatch(/^\.vercel\/?$/m);

    const vercelIgnore = readFileSync(path.join(ROOT, ".vercelignore"), "utf8");
    expect(vercelIgnore).toMatch(/^\.vercel\/?$/m);

    expect(existsSync(path.join(ROOT, "scripts", "verify-vercel-output.mjs"))).toBe(true);

    // If a local build created .vercel/output, its __server.func/.vc-config.json must be intact
    const localVercelOutput = path.join(ROOT, ".vercel", "output");
    if (existsSync(localVercelOutput)) {
      const vcConfigPath = path.join(
        localVercelOutput,
        "functions",
        "__server.func",
        ".vc-config.json",
      );
      expect(existsSync(vcConfigPath)).toBe(true);
      const vcConfig = JSON.parse(readFileSync(vcConfigPath, "utf8")) as {
        handler?: string;
        launcherType?: string;
        runtime?: string;
      };
      expect(vcConfig.handler).toBe("index.mjs");
      expect(vcConfig.launcherType).toBe("Nodejs");
      expect(vcConfig.runtime).toBe("nodejs22.x");
    }
  });

  it("configures Cloudflare Workers deployment via Nitro cloudflare-module and root wrangler.jsonc without Wrangler autoconfig conflicts", () => {
    const wranglerConfig = JSON.parse(
      readFileSync(path.join(ROOT, "wrangler.jsonc"), "utf8"),
    ) as {
      name?: string;
      compatibility_date?: string;
      compatibility_flags?: string[];
      main?: string;
      assets?: unknown;
    };
    expect(wranglerConfig.name).toBe("rovvela");
    expect(wranglerConfig.compatibility_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(wranglerConfig.compatibility_flags).toContain("nodejs_compat");
    // main and assets are emitted by Nitro into .output/server/wrangler.json + .wrangler/deploy/config.json
    expect(wranglerConfig.main).toBeUndefined();
    expect(wranglerConfig.assets).toBeUndefined();

    const viteConfig = readFileSync(path.join(ROOT, "vite.config.ts"), "utf8");
    expect(viteConfig).toContain('process.env["WORKERS_CI"]');
    expect(viteConfig).toContain('"cloudflare-module"');
    expect(viteConfig).toContain("deployConfig: true");
    expect(viteConfig).toContain("nodeCompat: true");

    const pkg = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8")) as {
      scripts?: Record<string, string>;
    };
    expect(pkg.scripts?.["build:cloudflare"]).toContain("NITRO_PRESET=cloudflare-module");
    expect(pkg.scripts?.["deploy:cloudflare"]).toContain("wrangler deploy");
  });
});
