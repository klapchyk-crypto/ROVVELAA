import { afterEach, describe, expect, it, vi } from "vitest";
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
import serverEntry from "@/server";
import {
  applySeoToHtmlResponse,
  buildListingSeoMetadata,
  buildRobotsTxt,
  buildSitemapXmlFromEntries,
  escapeJsonForScriptTag,
  generateDynamicSitemapResult,
  isPrivateNoindexPath,
  isPublicIndexableListingRow,
  resolvePublicListingSeo,
} from "@/server/seo";

const ORIGINAL_ENV = {
  VITE_SUPABASE_URL: process.env["VITE_SUPABASE_URL"],
  SUPABASE_URL: process.env["SUPABASE_URL"],
  VITE_SUPABASE_PUBLISHABLE_KEY: process.env["VITE_SUPABASE_PUBLISHABLE_KEY"],
  VITE_SUPABASE_ANON_KEY: process.env["VITE_SUPABASE_ANON_KEY"],
  SUPABASE_PUBLISHABLE_KEY: process.env["SUPABASE_PUBLISHABLE_KEY"],
  SUPABASE_SERVICE_ROLE_KEY: process.env["SUPABASE_SERVICE_ROLE_KEY"],
};

function restoreSupabaseEnv() {
  for (const [k, v] of Object.entries(ORIGINAL_ENV)) {
    if (v === undefined) {
      delete process.env[k];
    } else {
      process.env[k] = v;
    }
  }
}

describe("ROVVELA Launch Readiness: Custom Domain, SEO, Sitemap, Robots & Consent Mode v2", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    restoreSupabaseEnv();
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
    const robots = buildRobotsTxt("https://rovvela.com");
    expect(robots).toContain("Allow: /");
    expect(robots).toContain("Disallow: /account/");
    expect(robots).toContain("Disallow: /host/");
    expect(robots).toContain("Disallow: /control/");
    expect(robots).toContain("Disallow: /admin/");
    expect(robots).toContain("Disallow: /login");
    expect(robots).toContain("Disallow: /auth/");
    expect(robots).toContain("Disallow: /pay/");
    expect(robots).toContain("Disallow: /api/");
    expect(robots).toContain("Sitemap: https://rovvela.com/sitemap.xml");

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

  it("classifies publicly indexable listings accurately (including NULL flags, excluding non-published/demo/test/disabled)", () => {
    expect(
      isPublicIndexableListingRow({
        id: "l-real-01",
        status: "published",
        is_demo: false,
        is_test: false,
        deleted_at: null,
        category: "house",
        region: "kyiv",
      }),
    ).toBe(true);

    // NULL boolean flags on genuine published rows must NOT be dropped
    expect(
      isPublicIndexableListingRow({
        id: "l-legacy-02",
        status: "published",
        is_demo: null,
        is_test: null,
        deleted_at: null,
        category: "hostel",
        region: "lviv",
      }),
    ).toBe(true);

    for (const badStatus of ["draft", "moderation", "paused", "rejected", "archived", "deleted", "demo"]) {
      expect(
        isPublicIndexableListingRow({
          id: `l-${badStatus}`,
          status: badStatus,
          is_demo: false,
          is_test: false,
          deleted_at: null,
        }),
      ).toBe(false);
    }

    expect(
      isPublicIndexableListingRow({
        id: "l-soft-deleted",
        status: "published",
        is_demo: false,
        is_test: false,
        deleted_at: "2026-12-25T10:00:00Z",
      }),
    ).toBe(false);

    expect(
      isPublicIndexableListingRow({
        id: "l-demo-flag",
        status: "published",
        is_demo: true,
        is_test: false,
        deleted_at: null,
      }),
    ).toBe(false);

    expect(
      isPublicIndexableListingRow({
        id: "l-test-flag",
        status: "published",
        is_demo: false,
        is_test: true,
        deleted_at: null,
      }),
    ).toBe(false);

    expect(
      isPublicIndexableListingRow({
        id: "demo-carpathians-1",
        status: "published",
        is_demo: false,
        is_test: false,
        deleted_at: null,
      }),
    ).toBe(false);

    expect(
      isPublicIndexableListingRow(
        {
          id: "l-tent-1",
          status: "published",
          is_demo: false,
          is_test: false,
          deleted_at: null,
          category: "tent",
          region: "kyiv",
        },
        { disabledCategories: ["tent"], disabledRegions: [] },
      ),
    ).toBe(false);
  });

  it("builds valid XML sitemap with public routes and published listings only", () => {
    const xml = buildSitemapXmlFromEntries("https://rovvela.com", [
      { id: "cottage-1", updated_at: "2026-12-20T10:00:00Z", status: "published" },
      { id: "glamping-2", created_at: "2026-12-21T12:00:00Z", status: "published" },
      { id: "draft-3", status: "draft", updated_at: "2026-12-22T12:00:00Z" },
      { id: "demo-4", status: "published", is_demo: true },
      { id: "test-5", status: "published", is_test: true },
      { id: "deleted-6", status: "published", deleted_at: "2026-12-22T12:00:00Z" },
    ]);

    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain("<loc>https://rovvela.com/</loc>");
    expect(xml).toContain("<loc>https://rovvela.com/about</loc>");
    expect(xml).toContain("<loc>https://rovvela.com/contacts</loc>");
    expect(xml).toContain("<loc>https://rovvela.com/legal/terms</loc>");
    expect(xml).toContain("<loc>https://rovvela.com/listing/cottage-1</loc>");
    expect(xml).toContain("<lastmod>2026-12-20</lastmod>");
    expect(xml).toContain("<loc>https://rovvela.com/listing/glamping-2</loc>");
    expect(xml).toContain("<lastmod>2026-12-21</lastmod>");
    expect(xml).not.toContain("draft-3");
    expect(xml).not.toContain("demo-4");
    expect(xml).not.toContain("test-5");
    expect(xml).not.toContain("deleted-6");
    expect(xml).not.toContain("/account");
    expect(xml).not.toContain("/control");
    expect(xml).not.toContain("/login");
  });

  it("dynamically fetches published listings from Supabase using NULL-safe filters, retries transient failures, and sets safe cache headers", async () => {
    process.env["VITE_SUPABASE_URL"] = "https://example-project.supabase.co";
    process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] = "sb_publishable_test_key";
    delete process.env["SUPABASE_SERVICE_ROLE_KEY"];

    const requestedUrls: string[] = [];
    let listingsCallCount = 0;

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      requestedUrls.push(url);

      if (url.includes("/rest/v1/platform_settings")) {
        return new Response(
          JSON.stringify([{ disabled_categories: ["tent"], disabled_regions: [] }]),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }

      if (url.includes("/rest/v1/listings")) {
        listingsCallCount += 1;
        // Simulate transient cold-start 503 on first attempt, then healthy 200 on retry
        if (listingsCallCount === 1) {
          return new Response("Service Unavailable", { status: 503 });
        }
        return new Response(
          JSON.stringify([
            {
              id: "l-pub-house-1",
              status: "published",
              is_demo: false,
              is_test: false,
              deleted_at: null,
              category: "house",
              region: "kyiv",
              updated_at: "2026-12-26T16:40:45Z",
              created_at: "2026-12-19T15:09:49Z",
            },
            {
              id: "l-pub-null-flags",
              status: "published",
              is_demo: null,
              is_test: null,
              deleted_at: null,
              category: "hostel",
              region: "lviv",
              updated_at: null,
              created_at: "2026-12-20T09:00:00Z",
            },
            {
              id: "l-disabled-tent",
              status: "published",
              is_demo: false,
              is_test: false,
              deleted_at: null,
              category: "tent",
              region: "kyiv",
              updated_at: "2026-12-24T09:00:00Z",
            },
            {
              id: "l-draft-hidden",
              status: "draft",
              is_demo: false,
              is_test: false,
              deleted_at: null,
              category: "house",
              region: "kyiv",
              updated_at: "2026-12-25T09:00:00Z",
            },
          ]),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }

      return new Response("Not Found", { status: 404 });
    });

    const result = await generateDynamicSitemapResult("https://rovvela.com");
    expect(result.fetchedListingsOk).toBe(true);
    expect(result.listingsCount).toBe(2);
    expect(listingsCallCount).toBe(2);

    const listingsUrl = requestedUrls.find((u) => u.includes("/rest/v1/listings"));
    expect(listingsUrl).toBeDefined();
    expect(listingsUrl).toContain("status=eq.published");
    expect(listingsUrl).toContain("is_demo=not.is.true");
    expect(listingsUrl).toContain("is_test=not.is.true");
    expect(listingsUrl).toContain("deleted_at=is.null");

    expect(result.xml).toContain("<loc>https://rovvela.com/listing/l-pub-house-1</loc>");
    expect(result.xml).toContain("<lastmod>2026-12-26</lastmod>");
    expect(result.xml).toContain("<loc>https://rovvela.com/listing/l-pub-null-flags</loc>");
    expect(result.xml).toContain("<lastmod>2026-12-20</lastmod>");
    expect(result.xml).not.toContain("l-disabled-tent");
    expect(result.xml).not.toContain("l-draft-hidden");

    // Verify server /sitemap.xml endpoint returns 200 XML + cacheable headers on success
    listingsCallCount = 2; // skip 503 for next call
    const okRes = await serverEntry.fetch(new Request("https://rovvela.com/sitemap.xml"), {}, {});
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get("content-type")).toBe("application/xml; charset=utf-8");
    expect(okRes.headers.get("cache-control")).toContain("max-age=300");
    const okXml = await okRes.text();
    expect(okXml).toContain("<loc>https://rovvela.com/listing/l-pub-house-1</loc>");

    // Verify server /sitemap.xml NEVER caches an empty/degraded sitemap when Supabase fails
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("Upstream Down", { status: 503 }));
    const degradedRes = await serverEntry.fetch(new Request("https://rovvela.com/sitemap.xml"), {}, {});
    expect(degradedRes.status).toBe(200);
    expect(degradedRes.headers.get("content-type")).toBe("application/xml; charset=utf-8");
    expect(degradedRes.headers.get("cache-control")).toBe("no-store, max-age=0");
    const degradedXml = await degradedRes.text();
    expect(degradedXml).toContain("<loc>https://rovvela.com/</loc>");
    expect(degradedXml).toContain("</urlset>");
  });

  it("resolves /listing/:id SSR SEO using listing_photos relation (not non-existent listings.photos) and emits indexable metadata", async () => {
    process.env["VITE_SUPABASE_URL"] = "https://example-project.supabase.co";
    process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] = "sb_publishable_test_key";
    delete process.env["SUPABASE_SERVICE_ROLE_KEY"];

    const requestedUrls: string[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      requestedUrls.push(url);

      if (url.includes("id=eq.l-real-123")) {
        return new Response(
          JSON.stringify([
            {
              id: "l-real-123",
              title: "Будинок для проживання",
              description: "Затишний будинок із садом та терасою для комфортного відпочинку.",
              category: "house",
              city: "Власівка",
              region: "kyiv",
              price: 2000,
              currency: "UAH",
              guests: 3,
              rating: 4.8,
              reviews_count: 5,
              status: "published",
              is_demo: false,
              is_test: false,
              deleted_at: null,
              updated_at: "2026-12-26T16:40:45Z",
              created_at: "2026-12-19T15:09:49Z",
              listing_photos: [
                { url: "https://cdn.example.com/photo-2.jpg", sort_order: 2, is_cover: false },
                { url: "https://cdn.example.com/photo-cover.jpg", sort_order: 5, is_cover: true },
                { url: "https://cdn.example.com/photo-1.jpg", sort_order: 1, is_cover: false },
              ],
            },
          ]),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }

      if (url.includes("id=eq.l-deleted-9")) {
        return new Response(
          JSON.stringify([
            {
              id: "l-deleted-9",
              status: "deleted",
              deleted_at: "2026-12-25T10:00:00Z",
            },
          ]),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }

      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });

    const lookup = await resolvePublicListingSeo("l-real-123");
    expect(lookup.state).toBe("published");
    if (lookup.state === "published") {
      expect(lookup.listing.photos).toEqual([
        "https://cdn.example.com/photo-cover.jpg",
        "https://cdn.example.com/photo-1.jpg",
        "https://cdn.example.com/photo-2.jpg",
      ]);
    }

    // Must query listing_photos relation and never non-existent listings.photos column
    expect(requestedUrls[0]).toContain("listing_photos%28url%2Csort_order%2Cis_cover%29");
    expect(requestedUrls[0]).not.toMatch(/[,=]photos(?:,|&|$)/);

    const baseHtml =
      '<!doctype html><html><head><title>Об&#39;єкт розміщення — ROVVELA</title><link rel="canonical" href="https://rovvela.com/"/></head><body><div id="root"></div></body></html>';

    const listingRes = await applySeoToHtmlResponse(
      new Response(baseHtml, {
        status: 200,
        headers: { "content-type": "text/html; charset=utf-8" },
      }),
      "/listing/l-real-123",
      "https://rovvela.com",
    );

    expect(listingRes.status).toBe(200);
    expect(listingRes.headers.get("X-Robots-Tag")).toBeNull();
    const listingHtml = await listingRes.text();
    expect(listingHtml).toContain('<meta name="robots" content="index, follow"/>');
    expect(listingHtml).toContain('<link rel="canonical" href="https://rovvela.com/listing/l-real-123"/>');
    expect(listingHtml).toContain("Будинок для проживання");
    expect(listingHtml).toContain("Власівка");
    expect(listingHtml).toContain("https://cdn.example.com/photo-cover.jpg");
    expect(listingHtml).toContain('application/ld+json');
    expect(listingHtml).toContain('"@type":"LodgingBusiness"');
    expect(listingHtml).toContain("<noscript>");

    const deletedRes = await applySeoToHtmlResponse(
      new Response(baseHtml, {
        status: 200,
        headers: { "content-type": "text/html; charset=utf-8" },
      }),
      "/listing/l-deleted-9",
      "https://rovvela.com",
    );
    expect(deletedRes.status).toBe(410);
    expect(deletedRes.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");

    const missingRes = await applySeoToHtmlResponse(
      new Response(baseHtml, {
        status: 200,
        headers: { "content-type": "text/html; charset=utf-8" },
      }),
      "/listing/l-does-not-exist",
      "https://rovvela.com",
    );
    expect(missingRes.status).toBe(404);
    expect(missingRes.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");

    // Transient backend outage must NOT deindex a live listing route
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("Upstream Down", { status: 503 }));
    const unavailableRes = await applySeoToHtmlResponse(
      new Response(baseHtml, {
        status: 200,
        headers: { "content-type": "text/html; charset=utf-8" },
      }),
      "/listing/l-real-123",
      "https://rovvela.com",
    );
    expect(unavailableRes.status).toBe(200);
    expect(unavailableRes.headers.get("X-Robots-Tag")).toBeNull();
    const unavailableHtml = await unavailableRes.text();
    expect(unavailableHtml).toContain('<meta name="robots" content="index, follow"/>');
    expect(unavailableHtml).toContain('<link rel="canonical" href="https://rovvela.com/listing/l-real-123"/>');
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
      "https://rovvela.com",
    );

    expect(seo.canonical).toBe("https://rovvela.com/listing/lst-1");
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
      "https://rovvela.com",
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
      "https://rovvela.com",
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
