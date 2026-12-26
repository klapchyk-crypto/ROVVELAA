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

describe("ROVVELA Canonical Domain (https://rovvela.com), Auth & PKCE Configuration", () => {
  it("exports canonical brand, single Production Domain, and support email addresses", () => {
    expect(SITE_BRAND).toBe("ROVVELA");
    expect(SITE_CANONICAL_ORIGIN).toBe("https://rovvela.com");
    expect(SITE_PRODUCTION_AUTH_ORIGIN).toBe("https://rovvela.com");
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

  it("builds canonical URLs on https://rovvela.com by default and rejects deprecated/typo/Vercel origins", () => {
    const prevAppUrl = process.env["APP_URL"];
    const prevViteAppUrl = process.env["VITE_APP_URL"];
    try {
      delete process.env["APP_URL"];
      delete process.env["VITE_APP_URL"];
      expect(getCanonicalOrigin()).toBe("https://rovvela.com");
      expect(buildCanonicalUrl("/")).toBe("https://rovvela.com/");
      expect(buildCanonicalUrl("/about")).toBe("https://rovvela.com/about");
      expect(buildCanonicalUrl("legal/terms")).toBe("https://rovvela.com/legal/terms");

      // Rejects legacy/typo env vars and transient Vercel preview URLs
      expect(getProductionOrigin("https://rovvelaa.vercel.app")).toBe("https://rovvela.com");
      expect(getProductionOrigin("https://rovella.vercel.app")).toBe("https://rovvela.com");
      expect(getProductionOrigin("https://rovvela-aistudio.netlify.app")).toBe(
        "https://rovvela.com",
      );
      expect(getProductionOrigin("https://rovvela.com")).toBe("https://rovvela.com");
      expect(getProductionOrigin("https://rovvelaa-3fhihttrx-rovvela.vercel.app")).toBe(
        "https://rovvela.com",
      );
      expect(getProductionOrigin("http://localhost:3000")).toBe("https://rovvela.com");

      expect(isDeprecatedOrigin("https://rovvelaa.vercel.app")).toBe(true);
      expect(isDeprecatedOrigin("https://www.rovvelaa.vercel.app")).toBe(true);
      expect(isDeprecatedOrigin("https://rovella.vercel.app")).toBe(true);
      expect(isDeprecatedOrigin("https://rovvela-aistudio.netlify.app")).toBe(true);
      expect(isDeprecatedOrigin("https://rovvela.com")).toBe(false);

      const authRedirect = getAuthRedirectUrl("/auth/callback", {
        browserOrigin: "https://rovvela.com",
        isProd: true,
      });
      expect(authRedirect).toBe("https://rovvela.com/auth/callback");

      const recoveryRedirect = getAuthRedirectUrl("/auth/callback?type=recovery", {
        browserOrigin: "https://rovvela.com",
        isProd: true,
      });
      expect(recoveryRedirect).toBe("https://rovvela.com/auth/callback?type=recovery");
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
    expect(isLocalOrigin("https://rovvela.com")).toBe(false);

    expect(isVercelPreviewOrigin("https://rovvelaa-3fhihttrx-rovvela.vercel.app")).toBe(true);
    expect(isVercelPreviewOrigin("https://rovvelaa-git-main-rovvela.vercel.app")).toBe(true);
    expect(isVercelPreviewOrigin("https://rovella.vercel.app")).toBe(true);
    expect(isVercelPreviewOrigin("https://rovvelaa.vercel.app")).toBe(true);
    expect(isVercelPreviewOrigin("https://rovvela.com")).toBe(false);
    expect(isVercelPreviewOrigin("http://localhost:3000")).toBe(false);
    expect(isVercelPreviewOrigin("https://ais-dev-demo.europe-west3.run.app")).toBe(false);

    // Canonical Production Domain
    expect(
      resolveAuthOrigin({
        browserOrigin: "https://rovvela.com",
        isProd: true,
      }),
    ).toBe("https://rovvela.com");

    // www alias resolves strictly to apex canonical Production Domain
    expect(
      resolveAuthOrigin({
        browserOrigin: "https://www.rovvela.com",
        isProd: true,
      }),
    ).toBe("https://rovvela.com");

    // Superseded Vercel domain resolves strictly to canonical Production Domain
    expect(
      resolveAuthOrigin({
        browserOrigin: "https://rovvelaa.vercel.app",
        isProd: true,
      }),
    ).toBe("https://rovvela.com");

    // Transient Vercel Preview URL resolves strictly to canonical Production Domain
    expect(
      resolveAuthOrigin({
        browserOrigin: "https://rovvelaa-3fhihttrx-rovvela.vercel.app",
        isProd: true,
      }),
    ).toBe("https://rovvela.com");

    // Legacy Netlify URL resolves strictly to canonical Production Domain
    expect(
      resolveAuthOrigin({
        browserOrigin: "https://rovvela-aistudio.netlify.app",
        isProd: true,
      }),
    ).toBe("https://rovvela.com");

    // Production fallback when browserOrigin/configuredOrigin accidentally points to localhost
    expect(
      resolveAuthOrigin({
        browserOrigin: "http://localhost:3000",
        configuredOrigin: "http://localhost:3000",
        isProd: true,
      }),
    ).toBe("https://rovvela.com");

    // Production SSR/non-browser fallback with no configured origin
    expect(
      resolveAuthOrigin({
        browserOrigin: "",
        configuredOrigin: "",
        isProd: true,
      }),
    ).toBe("https://rovvela.com");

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

  it("redirects legacy Vercel and www visits to canonical Production Domain before PKCE starts, while never breaking local dev, AI Studio, or in-flight ?code= callbacks", () => {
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
    ).toBe("https://rovvela.com/login");

    expect(
      getCanonicalProductionRedirectUrl(
        {
          origin: "https://www.rovvela.com",
          pathname: "/account/bookings",
          search: "",
          hash: "",
        },
        { isProd: true },
      ),
    ).toBe("https://rovvela.com/account/bookings");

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
    ).toBe("https://rovvela.com/login?mode=register&role=host");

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
    ).toBe("https://rovvela.com/account/bookings");

    // Already on canonical Production Domain -> no redirect
    expect(
      getCanonicalProductionRedirectUrl(
        {
          origin: "https://rovvela.com",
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

  it("configures .env.example, public/robots.txt, and supabase/config.toml strictly for https://rovvela.com without legacy/typo domains", () => {
    const envExample = readFileSync(path.join(ROOT, ".env.example"), "utf8");
    expect(envExample).toContain("APP_URL=https://rovvela.com");
    expect(envExample).toContain("VITE_APP_URL=https://rovvela.com");
    expect(envExample).toContain("EMAIL_FROM=ROVVELA <noreply@rovvela.com>");
    expect(envExample).not.toMatch(/rovvelaa\.vercel\.app/i);
    expect(envExample).not.toMatch(/rovella\.vercel\.app/i);
    expect(envExample).not.toMatch(/rovvela-aistudio\.netlify\.app/i);
    expect(envExample).not.toMatch(/rovela\.ua/i);
    expect(envExample).not.toMatch(/rovvela\.ua/i);

    const robotsTxt = readFileSync(path.join(ROOT, "public/robots.txt"), "utf8");
    expect(robotsTxt).toContain("Sitemap: https://rovvela.com/sitemap.xml");
    expect(robotsTxt).not.toContain("rovvelaa.vercel.app");

    const supabaseConfig = readFileSync(path.join(ROOT, "supabase/config.toml"), "utf8");
    expect(supabaseConfig).toContain('site_url = "https://rovvela.com"');
    expect(supabaseConfig).toContain("https://rovvela.com/**");
    expect(supabaseConfig).toContain("https://rovvela.com/auth/callback");
    expect(supabaseConfig).toContain("https://rovvela.com/login");
    expect(supabaseConfig).toContain("http://localhost:3000/**");
    expect(supabaseConfig).not.toContain("rovvelaa.vercel.app");
    expect(supabaseConfig).not.toContain("rovvela-aistudio.netlify.app");
    expect(supabaseConfig).not.toContain("rovella.vercel.app");
    expect(supabaseConfig).not.toContain("klapchyk-crypto.github.io");
    expect(supabaseConfig).not.toContain("https://*.vercel.app/**");
  });
});
