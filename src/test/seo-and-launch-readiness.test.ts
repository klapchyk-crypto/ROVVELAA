import { afterEach, describe, expect, it } from "vitest";
import { getAnalyticsConfig, isAnalyticsConfigured, syncAnalyticsConsent } from "@/lib/analytics";
import {
  getCanonicalProductionRedirectUrl,
  isAlternateWwwOrigin,
  resolveAuthOrigin,
} from "@/lib/site-config";
import {
  getCookiePreferences,
  saveCookiePreferences,
  withdrawOptionalCookieConsent,
} from "@/modules/shared/cookie-consent";
import {
  applySeoToHtmlResponse,
  buildListingSeoMetadata,
  buildRobotsTxt,
  buildSitemapXmlFromEntries,
  escapeJsonForScriptTag,
  isPrivateNoindexPath,
} from "@/server/seo";

describe("ROVVELA Launch Readiness: Custom Domain, SEO, Sitemap, Robots & Consent Mode v2", () => {
  afterEach(() => {
    withdrawOptionalCookieConsent();
    if (typeof document !== "undefined") {
      document.getElementById("rovvela-ga4-script")?.remove();
      document.getElementById("rovvela-gtm-script")?.remove();
    }
    if (typeof window !== "undefined") {
      delete window.__rovvelaGaLoaded;
      delete window.__rovvelaGtmLoaded;
      delete window.dataLayer;
      delete window.gtag;
    }
  });

  it("consolidates www <-> apex and superseded default vercel.app origin when custom domain is configured", () => {
    expect(isAlternateWwwOrigin("https://www.myrovvela.ua", "https://myrovvela.ua")).toBe(true);
    expect(isAlternateWwwOrigin("https://myrovvela.ua", "https://www.myrovvela.ua")).toBe(true);
    expect(isAlternateWwwOrigin("https://myrovvela.ua", "https://myrovvela.ua")).toBe(false);
    expect(isAlternateWwwOrigin("https://evil.com", "https://myrovvela.ua")).toBe(false);

    expect(
      getCanonicalProductionRedirectUrl(
        {
          origin: "https://www.myrovvela.ua",
          pathname: "/listing/abc",
          search: "",
          hash: "",
        },
        { configuredOrigin: "https://myrovvela.ua", isProd: true },
      ),
    ).toBe("https://myrovvela.ua/listing/abc");

    expect(
      getCanonicalProductionRedirectUrl(
        {
          origin: "https://rovvelaa.vercel.app",
          pathname: "/about",
          search: "",
          hash: "",
        },
        { configuredOrigin: "https://myrovvela.ua", isProd: true },
      ),
    ).toBe("https://myrovvela.ua/about");

    expect(
      resolveAuthOrigin({
        browserOrigin: "https://www.myrovvela.ua",
        configuredOrigin: "https://myrovvela.ua",
        isProd: true,
      }),
    ).toBe("https://myrovvela.ua");
  });

  it("generates dynamic robots.txt blocking private routes and pointing to active canonical sitemap", () => {
    const robots = buildRobotsTxt("https://rovvelaa.vercel.app");
    expect(robots).toContain("Allow: /");
    expect(robots).toContain("Disallow: /account/");
    expect(robots).toContain("Disallow: /host/");
    expect(robots).toContain("Disallow: /control/");
    expect(robots).toContain("Disallow: /admin/");
    expect(robots).toContain("Disallow: /login");
    expect(robots).toContain("Disallow: /auth/");
    expect(robots).toContain("Disallow: /pay/");
    expect(robots).toContain("Disallow: /api/");
    expect(robots).toContain("Sitemap: https://rovvelaa.vercel.app/sitemap.xml");

    const customRobots = buildRobotsTxt("https://myrovvela.ua");
    expect(customRobots).toContain("Sitemap: https://myrovvela.ua/sitemap.xml");
  });

  it("identifies all private/cabinet/auth/api routes as noindex", () => {
    for (const p of [
      "/account",
      "/account/bookings",
      "/host",
      "/host/commissions",
      "/control",
      "/control/settings",
      "/admin",
      "/login",
      "/auth/callback",
      "/pay/order-123",
      "/favorites",
      "/trips",
      "/profile",
      "/api/health",
    ]) {
      expect(isPrivateNoindexPath(p)).toBe(true);
    }

    for (const p of ["/", "/about", "/contacts", "/legal", "/legal/terms", "/listing/abc-123"]) {
      expect(isPrivateNoindexPath(p)).toBe(false);
    }
  });

  it("builds valid XML sitemap with public routes and published listings only", () => {
    const xml = buildSitemapXmlFromEntries("https://rovvelaa.vercel.app", [
      { id: "cottage-1", updated_at: "2026-12-20T10:00:00Z" },
      { id: "glamping-2", created_at: "2026-12-21T12:00:00Z" },
    ]);

    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain("<loc>https://rovvelaa.vercel.app/</loc>");
    expect(xml).toContain("<loc>https://rovvelaa.vercel.app/about</loc>");
    expect(xml).toContain("<loc>https://rovvelaa.vercel.app/contacts</loc>");
    expect(xml).toContain("<loc>https://rovvelaa.vercel.app/legal/terms</loc>");
    expect(xml).toContain("<loc>https://rovvelaa.vercel.app/listing/cottage-1</loc>");
    expect(xml).toContain("<lastmod>2026-12-20</lastmod>");
    expect(xml).toContain("<loc>https://rovvelaa.vercel.app/listing/glamping-2</loc>");
    expect(xml).not.toContain("/account");
    expect(xml).not.toContain("/control");
    expect(xml).not.toContain("/login");
  });

  it("builds SEO metadata and XSS-safe JSON-LD for published listings", () => {
    const seo = buildListingSeoMetadata(
      {
        id: "lst-1",
        title: "Котедж <script>alert(1)</script> Карпати",
        description: "Затишний дерев'яний будинок біля лісу з видом на гори.",
        category: "cottage",
        city: "Яремче",
        region: "ivano",
        price: 3500,
        currency: "UAH",
        guests: 6,
        rating: 4.9,
        reviews_count: 14,
        photos: ["https://cdn.example.com/photo1.jpg"],
        status: "published",
      },
      "https://rovvelaa.vercel.app",
    );

    expect(seo.canonical).toBe("https://rovvelaa.vercel.app/listing/lst-1");
    expect(seo.title).toContain("Яремче");
    expect(seo.primaryImage).toBe("https://cdn.example.com/photo1.jpg");
    expect(seo.jsonLd).toHaveLength(2);

    const serialized = escapeJsonForScriptTag(seo.jsonLd);
    expect(serialized).not.toContain("<script>");
    expect(serialized).toContain("\\u003cscript\\u003e");
  });

  it("adds X-Robots-Tag: noindex, nofollow on private routes and JSON-LD on public routes", async () => {
    const baseHtml =
      '<!doctype html><html><head><title>ROVVELA</title><meta name="robots" content="index"/></head><body></body></html>';

    const privateRes = await applySeoToHtmlResponse(
      new Response(baseHtml, {
        status: 200,
        headers: { "content-type": "text/html; charset=utf-8" },
      }),
      "/control/settings",
      "https://rovvelaa.vercel.app",
    );
    expect(privateRes.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    const privateHtml = await privateRes.text();
    expect(privateHtml).toContain('content="noindex, nofollow"');

    const homeRes = await applySeoToHtmlResponse(
      new Response(baseHtml, {
        status: 200,
        headers: { "content-type": "text/html; charset=utf-8" },
      }),
      "/",
      "https://rovvelaa.vercel.app",
    );
    expect(homeRes.headers.get("X-Robots-Tag")).toBeNull();
    const homeHtml = await homeRes.text();
    expect(homeHtml).toContain('application/ld+json');
    expect(homeHtml).toContain('"@type":"Organization"');
    expect(homeHtml).toContain('"@type":"WebSite"');
  });

  it("keeps analytics disabled by default, rejects invalid/empty IDs, and loads GA4/GTM only with valid IDs + explicit consent", () => {
    // Empty / fake IDs never load
    expect(isAnalyticsConfigured({ gaMeasurementId: "", gtmId: "" })).toBe(false);
    expect(getAnalyticsConfig({ gaMeasurementId: "FAKE-123", gtmId: "INVALID" })).toEqual({
      gaMeasurementId: "",
      gtmId: "",
    });
    expect(syncAnalyticsConsent(true, { gaMeasurementId: "", gtmId: "" })).toBe(false);
    expect(document.getElementById("rovvela-ga4-script")).toBeNull();

    // Valid ID without user consent -> denied, zero external scripts injected
    expect(syncAnalyticsConsent(false, { gaMeasurementId: "G-TEST123456" })).toBe(false);
    expect(document.getElementById("rovvela-ga4-script")).toBeNull();

    // Valid ID WITH explicit user consent -> script injected + Consent Mode updated
    expect(syncAnalyticsConsent(true, { gaMeasurementId: "G-TEST123456" })).toBe(true);
    expect(document.getElementById("rovvela-ga4-script")).not.toBeNull();

    // Cookie consent state toggles analytics accurately and withdraws cleanly
    saveCookiePreferences({ functional: true, analytics: true });
    expect(getCookiePreferences().analytics).toBe(true);
    expect(getCookiePreferences().functional).toBe(true);

    withdrawOptionalCookieConsent();
    expect(getCookiePreferences().analytics).toBe(false);
    expect(getCookiePreferences().functional).toBe(false);
  });
});
