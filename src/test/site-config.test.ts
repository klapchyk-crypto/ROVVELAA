import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildCanonicalUrl,
  getAuthRedirectUrl,
  getCanonicalOrigin,
  getCanonicalProductionRedirectUrl,
  getProductionOrigin,
  isDeprecatedOrigin,
  isLocalOrigin,
  isVercelPreviewOrigin,
  resolveAuthOrigin,
  resolvePublicSupportEmail,
  SITE_BRAND,
  SITE_CANONICAL_ORIGIN,
  SITE_EMAILS,
  SITE_PRODUCTION_AUTH_ORIGIN,
} from "@/lib/site-config";
import { buildSeed } from "@/modules/shared/seed";

const ROOT = process.cwd();

describe("ROVVELA Canonical Domain (https://rovvelaa.vercel.app), Auth & PKCE Configuration", () => {
  it("exports canonical brand, single Vercel Production Domain, and support email addresses", () => {
    expect(SITE_BRAND).toBe("ROVVELA");
    expect(SITE_CANONICAL_ORIGIN).toBe("https://rovvelaa.vercel.app");
    expect(SITE_PRODUCTION_AUTH_ORIGIN).toBe("https://rovvelaa.vercel.app");
    expect(SITE_EMAILS.info).toBe("rovvela@gmail.com");
    expect(SITE_EMAILS.support).toBe("rovvela@gmail.com");
    expect(SITE_EMAILS.noreply).toBe("noreply@rovvela.com");
    expect(SITE_EMAILS.defaultFrom).toBe("ROVVELA <noreply@rovvela.com>");
    expect(resolvePublicSupportEmail("support@rovvela.com")).toBe("rovvela@gmail.com");
    expect(resolvePublicSupportEmail("support@rovella.com")).toBe("rovvela@gmail.com");
    expect(resolvePublicSupportEmail("info@rovvela.com")).toBe("rovvela@gmail.com");
    expect(resolvePublicSupportEmail("admin.rovella@gmail.com")).toBe("rovvela@gmail.com");
    expect(resolvePublicSupportEmail("admin.rovela@gmail.com")).toBe("rovvela@gmail.com");
    expect(resolvePublicSupportEmail("")).toBe("rovvela@gmail.com");
    expect(resolvePublicSupportEmail("custom@example.org")).toBe("custom@example.org");
  });

  it("builds canonical URLs on https://rovvelaa.vercel.app by default and rejects deprecated/typo origins", () => {
    const prevAppUrl = process.env["APP_URL"];
    const prevViteAppUrl = process.env["VITE_APP_URL"];
    try {
      delete process.env["APP_URL"];
      delete process.env["VITE_APP_URL"];
      expect(getCanonicalOrigin()).toBe("https://rovvelaa.vercel.app");
      expect(buildCanonicalUrl("/")).toBe("https://rovvelaa.vercel.app/");
      expect(buildCanonicalUrl("/about")).toBe("https://rovvelaa.vercel.app/about");
      expect(buildCanonicalUrl("legal/terms")).toBe("https://rovvelaa.vercel.app/legal/terms");

      // Rejects legacy/typo env vars and transient Vercel preview URLs
      expect(getProductionOrigin("https://rovella.vercel.app")).toBe("https://rovvelaa.vercel.app");
      expect(getProductionOrigin("https://rovvela-aistudio.netlify.app")).toBe(
        "https://rovvelaa.vercel.app",
      );
      expect(getProductionOrigin("https://rovvela.com")).toBe("https://rovvelaa.vercel.app");
      expect(getProductionOrigin("https://rovvelaa-3fhihttrx-rovvela.vercel.app")).toBe(
        "https://rovvelaa.vercel.app",
      );
      expect(getProductionOrigin("http://localhost:3000")).toBe("https://rovvelaa.vercel.app");

      expect(isDeprecatedOrigin("https://rovella.vercel.app")).toBe(true);
      expect(isDeprecatedOrigin("https://rovvela-aistudio.netlify.app")).toBe(true);
      expect(isDeprecatedOrigin("https://rovvelaa.vercel.app")).toBe(false);

      const authRedirect = getAuthRedirectUrl("/auth/callback", {
        browserOrigin: "https://rovvelaa.vercel.app",
        isProd: true,
      });
      expect(authRedirect).toBe("https://rovvelaa.vercel.app/auth/callback");

      const recoveryRedirect = getAuthRedirectUrl("/auth/callback?type=recovery", {
        browserOrigin: "https://rovvelaa.vercel.app",
        isProd: true,
      });
      expect(recoveryRedirect).toBe("https://rovvelaa.vercel.app/auth/callback?type=recovery");
    } finally {
      if (prevAppUrl === undefined) {
        delete process.env["APP_URL"];
      } else {
        process.env["APP_URL"] = prevAppUrl;
      }
      if (prevViteAppUrl === undefined) {
        delete process.env["VITE_APP_URL"];
      } else {
        process.env["VITE_APP_URL"] = prevViteAppUrl;
      }
    }
  });

  it("enforces single Production Domain in production, detects Vercel Preview URLs, and keeps localhost and AI Studio Preview working", () => {
    expect(isLocalOrigin("http://localhost:3000")).toBe(true);
    expect(isLocalOrigin("http://127.0.0.1:3000")).toBe(true);
    expect(isLocalOrigin("https://rovvelaa.vercel.app")).toBe(false);

    expect(isVercelPreviewOrigin("https://rovvelaa-3fhihttrx-rovvela.vercel.app")).toBe(true);
    expect(isVercelPreviewOrigin("https://rovvelaa-git-main-rovvela.vercel.app")).toBe(true);
    expect(isVercelPreviewOrigin("https://rovella.vercel.app")).toBe(true);
    expect(isVercelPreviewOrigin("https://rovvelaa.vercel.app")).toBe(false);
    expect(isVercelPreviewOrigin("http://localhost:3000")).toBe(false);
    expect(isVercelPreviewOrigin("https://ais-dev-demo.europe-west3.run.app")).toBe(false);

    // Canonical Vercel Production Domain
    expect(
      resolveAuthOrigin({
        browserOrigin: "https://rovvelaa.vercel.app",
        isProd: true,
      }),
    ).toBe("https://rovvelaa.vercel.app");

    // Transient Vercel Preview URL resolves strictly to canonical Production Domain
    expect(
      resolveAuthOrigin({
        browserOrigin: "https://rovvelaa-3fhihttrx-rovvela.vercel.app",
        isProd: true,
      }),
    ).toBe("https://rovvelaa.vercel.app");

    // Legacy Netlify URL resolves strictly to canonical Production Domain
    expect(
      resolveAuthOrigin({
        browserOrigin: "https://rovvela-aistudio.netlify.app",
        isProd: true,
      }),
    ).toBe("https://rovvelaa.vercel.app");

    // Production fallback when browserOrigin/configuredOrigin accidentally points to localhost
    expect(
      resolveAuthOrigin({
        browserOrigin: "http://localhost:3000",
        configuredOrigin: "http://localhost:3000",
        isProd: true,
      }),
    ).toBe("https://rovvelaa.vercel.app");

    // Production SSR/non-browser fallback with no configured origin
    expect(
      resolveAuthOrigin({
        browserOrigin: "",
        configuredOrigin: "",
        isProd: true,
      }),
    ).toBe("https://rovvelaa.vercel.app");

    // Local development continues working on localhost
    expect(
      resolveAuthOrigin({
        browserOrigin: "http://localhost:3000",
        isProd: false,
      }),
    ).toBe("http://localhost:3000");

    // AI Studio preview origin continues working without forced bounce
    expect(
      resolveAuthOrigin({
        browserOrigin: "https://ais-dev-demo.europe-west3.run.app",
        isProd: true,
      }),
    ).toBe("https://ais-dev-demo.europe-west3.run.app");
  });

  it("redirects transient Vercel Preview visits to canonical Production Domain before PKCE starts, while never breaking local dev, AI Studio, or in-flight ?code= callbacks", () => {
    expect(
      getCanonicalProductionRedirectUrl(
        {
          origin: "https://rovvelaa-3fhihttrx-rovvela.vercel.app",
          pathname: "/login",
          search: "?mode=register&role=host",
          hash: "",
        },
        { isProd: true },
      ),
    ).toBe("https://rovvelaa.vercel.app/login?mode=register&role=host");

    expect(
      getCanonicalProductionRedirectUrl(
        {
          origin: "https://rovvela-aistudio.netlify.app",
          pathname: "/account/bookings",
          search: "",
          hash: "",
        },
        { isProd: true },
      ),
    ).toBe("https://rovvelaa.vercel.app/account/bookings");

    // Already on canonical Production Domain -> no redirect
    expect(
      getCanonicalProductionRedirectUrl(
        {
          origin: "https://rovvelaa.vercel.app",
          pathname: "/login",
          search: "",
          hash: "",
        },
        { isProd: true },
      ),
    ).toBeNull();

    // Never bounces an in-flight PKCE ?code= callback away from the origin that initiated it
    expect(
      getCanonicalProductionRedirectUrl(
        {
          origin: "https://rovvelaa-3fhihttrx-rovvela.vercel.app",
          pathname: "/auth/callback",
          search: "?code=pkce-xyz",
          hash: "",
        },
        { isProd: true },
      ),
    ).toBeNull();

    // Never redirects localhost or AI Studio Preview or non-prod builds
    expect(
      getCanonicalProductionRedirectUrl(
        { origin: "http://localhost:3000", pathname: "/login", search: "", hash: "" },
        { isProd: true },
      ),
    ).toBeNull();
    expect(
      getCanonicalProductionRedirectUrl(
        {
          origin: "https://ais-dev-demo.europe-west3.run.app",
          pathname: "/login",
          search: "",
          hash: "",
        },
        { isProd: true },
      ),
    ).toBeNull();
    expect(
      getCanonicalProductionRedirectUrl(
        {
          origin: "https://rovvelaa-3fhihttrx-rovvela.vercel.app",
          pathname: "/login",
          search: "",
          hash: "",
        },
        { isProd: false },
      ),
    ).toBeNull();
  });

  it("sets default platform settings to ROVVELA and rovvela@gmail.com", () => {
    const seed = buildSeed();
    expect(seed.settings.platformName).toBe("ROVVELA");
    expect(seed.settings.supportEmail).toBe("rovvela@gmail.com");
    expect(seed.settings.operatorLegalName).toBe("ROVVELA");
    expect(seed.settings.operatorContactEmail).toBe("rovvela@gmail.com");
  });

  it("configures .env.example and supabase/config.toml strictly for https://rovvelaa.vercel.app without legacy/typo domains", () => {
    const envExample = readFileSync(path.join(ROOT, ".env.example"), "utf8");
    expect(envExample).toContain("APP_URL=https://rovvelaa.vercel.app");
    expect(envExample).toContain("VITE_APP_URL=https://rovvelaa.vercel.app");
    expect(envExample).toContain("EMAIL_FROM=ROVVELA <noreply@rovvela.com>");
    expect(envExample).not.toMatch(/rovella\.vercel\.app/i);
    expect(envExample).not.toMatch(/rovvela-aistudio\.netlify\.app/i);
    expect(envExample).not.toMatch(/rovela\.ua/i);
    expect(envExample).not.toMatch(/rovvela\.ua/i);

    const supabaseConfig = readFileSync(path.join(ROOT, "supabase/config.toml"), "utf8");
    expect(supabaseConfig).toContain('site_url = "https://rovvelaa.vercel.app"');
    expect(supabaseConfig).toContain("https://rovvelaa.vercel.app/**");
    expect(supabaseConfig).toContain("https://rovvelaa.vercel.app/auth/callback");
    expect(supabaseConfig).toContain("https://rovvelaa.vercel.app/login");
    expect(supabaseConfig).toContain("http://localhost:3000/**");
    expect(supabaseConfig).not.toContain("rovvela-aistudio.netlify.app");
    expect(supabaseConfig).not.toContain("rovella.vercel.app");
    expect(supabaseConfig).not.toContain("klapchyk-crypto.github.io");
    expect(supabaseConfig).not.toContain("https://*.vercel.app/**");
  });
});
