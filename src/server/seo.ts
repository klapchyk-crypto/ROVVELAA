import {
  buildCanonicalUrl,
  getCanonicalOrigin,
  SITE_BRAND,
  SITE_EMAILS,
} from "../lib/site-config";
import { getPublicSupabaseRuntimeConfig, getSupabaseAdmin } from "./supabase-admin";

const PRIVATE_NOINDEX_PREFIXES = [
  "/account",
  "/host",
  "/control",
  "/admin",
  "/login",
  "/auth",
  "/pay",
  "/favorites",
  "/trips",
  "/profile",
  "/api",
];

const PUBLIC_STATIC_SITEMAP_ROUTES: ReadonlyArray<{
  path: string;
  changefreq: "daily" | "weekly" | "monthly";
  priority: string;
}> = [
  { path: "/", changefreq: "daily", priority: "1.0" },
  { path: "/about", changefreq: "monthly", priority: "0.8" },
  { path: "/contacts", changefreq: "monthly", priority: "0.7" },
  { path: "/legal", changefreq: "monthly", priority: "0.5" },
  { path: "/legal/terms", changefreq: "monthly", priority: "0.4" },
  { path: "/legal/privacy", changefreq: "monthly", priority: "0.4" },
  { path: "/legal/cookies", changefreq: "monthly", priority: "0.4" },
  { path: "/legal/booking-rules", changefreq: "monthly", priority: "0.4" },
  { path: "/legal/host-terms", changefreq: "monthly", priority: "0.4" },
  { path: "/legal/commission-rules", changefreq: "monthly", priority: "0.4" },
];

const CATEGORY_LABELS: Record<string, string> = {
  apartment: "Квартира",
  house: "Будинок",
  cottage: "Котедж",
  guesthouse: "Гостьовий будинок",
  hostel: "Хостел",
  glamping: "Глемпінг",
  camping: "Кемпінг",
  motorhome: "Автодім",
  caravan: "Караван",
  rv: "Стоянка для автодомів",
  rvpark: "Стоянка для автодомів",
  tent: "Місце для намету",
};

const REGION_LABELS: Record<string, string> = {
  kyiv: "Київська",
  lviv: "Львівська",
  ivano: "Івано-Франківська",
  zakarpattia: "Закарпатська",
  odesa: "Одеська",
  chernivtsi: "Чернівецька",
  ternopil: "Тернопільська",
  volyn: "Волинська",
  rivne: "Рівненська",
  khmelnytskyi: "Хмельницька",
  vinnytsia: "Вінницька",
  zhytomyr: "Житомирська",
  chernihiv: "Чернігівська",
  sumy: "Сумська",
  poltava: "Полтавська",
  cherkasy: "Черкаська",
  kirovohrad: "Кіровоградська",
  dnipro: "Дніпропетровська",
  kharkiv: "Харківська",
  mykolaiv: "Миколаївська",
  kherson: "Херсонська",
  zaporizhzhia: "Запорізька",
  donetsk: "Донецька",
  luhansk: "Луганська",
  crimea: "АР Крим",
};

const LEGAL_TITLES: Record<string, string> = {
  terms: "Умови використання платформи ROVVELA",
  privacy: "Політика конфіденційності",
  cookies: "Політика використання файлів Cookie",
  "booking-rules": "Правила бронювання, скасування та проживання",
  "host-terms": "Умови для власників житла",
  "commission-rules": "Політика комісії та взаєморозрахунків",
};

export interface PublicListingSeoRecord {
  id: string;
  title: string;
  description: string;
  category: string;
  city: string;
  region: string;
  price: number;
  currency: string;
  guests: number;
  rating: number;
  reviews_count: number;
  photos: string[];
  status: string;
  is_demo?: boolean | null;
  is_test?: boolean | null;
  deleted_at?: string | null;
  updated_at?: string | null;
  created_at?: string | null;
}

export type ListingSeoLookupResult =
  | { state: "published"; listing: PublicListingSeoRecord }
  | { state: "deleted" }
  | { state: "not_found" }
  | { state: "unavailable" };

export function isPrivateNoindexPath(pathname: string): boolean {
  const lower = pathname.toLowerCase();
  return PRIVATE_NOINDEX_PREFIXES.some(
    (prefix) => lower === prefix || lower.startsWith(`${prefix}/`),
  );
}

export function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function escapeHtmlAttr(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function escapeJsonForScriptTag(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function formatIsoDate(raw?: string | null): string | null {
  if (!raw) return null;
  const ms = Date.parse(raw);
  if (!Number.isFinite(ms)) return null;
  return new Date(ms).toISOString().slice(0, 10);
}

function truncateText(text: string, maxLen: number): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, Math.max(0, maxLen - 1)).trimEnd()}…`;
}

function sanitizeVerificationToken(raw?: string): string {
  const cleaned = (raw ?? "").trim();
  if (!cleaned) return "";
  // Google Search Console verification tokens are URL-safe base64/alphanumeric strings
  return /^[A-Za-z0-9._-]{8,128}$/.test(cleaned) ? cleaned : "";
}

export function getGoogleSiteVerificationToken(): string {
  if (typeof process === "undefined" || !process.env) return "";
  return sanitizeVerificationToken(
    process.env["GOOGLE_SITE_VERIFICATION"] || process.env["VITE_GOOGLE_SITE_VERIFICATION"],
  );
}

/**
 * Generates dynamic robots.txt synchronized with the active canonical domain.
 */
export function buildRobotsTxt(origin = getCanonicalOrigin()): string {
  const base = origin.replace(/\/+$/, "");
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /account",
    "Disallow: /account/",
    "Disallow: /host",
    "Disallow: /host/",
    "Disallow: /control",
    "Disallow: /control/",
    "Disallow: /admin",
    "Disallow: /admin/",
    "Disallow: /login",
    "Disallow: /auth/",
    "Disallow: /pay/",
    "Disallow: /favorites",
    "Disallow: /trips",
    "Disallow: /profile",
    "Disallow: /api/",
    "",
    `Sitemap: ${base}/sitemap.xml`,
    "",
  ].join("\n");
}

interface SitemapListingRow {
  id: string;
  updated_at?: string | null;
  created_at?: string | null;
  status?: string | null;
  is_demo?: boolean | null;
  is_test?: boolean | null;
  deleted_at?: string | null;
}

async function fetchPublishedListingsForSitemap(): Promise<SitemapListingRow[]> {
  const pub = getPublicSupabaseRuntimeConfig();
  if (!pub.supabaseUrl || !pub.supabasePublishableKey) {
    return [];
  }
  try {
    const queryUrl = new URL(`${pub.supabaseUrl}/rest/v1/listings`);
    queryUrl.searchParams.set("select", "id,updated_at,created_at,status,is_demo,is_test,deleted_at");
    queryUrl.searchParams.set("status", "eq.published");
    queryUrl.searchParams.set("is_demo", "eq.false");
    queryUrl.searchParams.set("is_test", "eq.false");
    queryUrl.searchParams.set("deleted_at", "is.null");
    queryUrl.searchParams.set("order", "updated_at.desc");
    queryUrl.searchParams.set("limit", "5000");

    const res = await fetch(queryUrl.toString(), {
      headers: {
        apikey: pub.supabasePublishableKey,
        Authorization: `Bearer ${pub.supabasePublishableKey}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return [];
    const rows = (await res.json()) as unknown;
    if (!Array.isArray(rows)) return [];
    return (rows as SitemapListingRow[]).filter(
      (row) =>
        Boolean(row && typeof row.id === "string" && row.id.trim()) &&
        row.status === "published" &&
        !row.is_demo &&
        !row.is_test &&
        !row.deleted_at &&
        !/^demo[-_]/i.test(row.id),
    );
  } catch {
    return [];
  }
}

export function buildSitemapXmlFromEntries(
  origin: string,
  listings: ReadonlyArray<{ id: string; updated_at?: string | null; created_at?: string | null }>,
): string {
  const base = origin.replace(/\/+$/, "");
  const today = new Date().toISOString().slice(0, 10);
  const urlNodes: string[] = [];

  for (const route of PUBLIC_STATIC_SITEMAP_ROUTES) {
    const loc = `${base}${route.path}`;
    urlNodes.push(
      [
        "  <url>",
        `    <loc>${escapeXml(loc)}</loc>`,
        `    <lastmod>${today}</lastmod>`,
        `    <changefreq>${route.changefreq}</changefreq>`,
        `    <priority>${route.priority}</priority>`,
        "  </url>",
      ].join("\n"),
    );
  }

  for (const item of listings) {
    const loc = `${base}/listing/${encodeURIComponent(item.id)}`;
    const lastmod = formatIsoDate(item.updated_at) ?? formatIsoDate(item.created_at) ?? today;
    urlNodes.push(
      [
        "  <url>",
        `    <loc>${escapeXml(loc)}</loc>`,
        `    <lastmod>${lastmod}</lastmod>`,
        "    <changefreq>weekly</changefreq>",
        "    <priority>0.9</priority>",
        "  </url>",
      ].join("\n"),
    );
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urlNodes,
    "</urlset>",
    "",
  ].join("\n");
}

export async function generateDynamicSitemapXml(origin = getCanonicalOrigin()): Promise<string> {
  const listings = await fetchPublishedListingsForSitemap();
  return buildSitemapXmlFromEntries(origin, listings);
}

function normalizePhotos(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (u): u is string =>
      typeof u === "string" &&
      (u.startsWith("https://") || u.startsWith("http://") || u.startsWith("/")),
  );
}

/**
 * Resolves public-only catalog metadata for /listing/:id during SSR.
 * Returns ONLY non-PII listing fields. Never leaks host email, phone, or private account data.
 */
export async function resolvePublicListingSeo(listingId: string): Promise<ListingSeoLookupResult> {
  const cleanId = listingId.trim();
  if (!cleanId || cleanId.length > 128 || /[<>\\\s]/.test(cleanId)) {
    return { state: "not_found" };
  }

  const selectCols =
    "id,title,description,category,city,region,price,currency,guests,rating,reviews_count,photos,status,is_demo,is_test,deleted_at,updated_at,created_at";

  const admin = getSupabaseAdmin();
  if (admin) {
    try {
      const { data, error } = await admin
        .from("listings")
        .select(selectCols)
        .eq("id", cleanId)
        .maybeSingle();
      if (error) return { state: "unavailable" };
      if (!data) return { state: "not_found" };
      const row = data as unknown as PublicListingSeoRecord;
      if (row.status === "deleted" || row.deleted_at) {
        return { state: "deleted" };
      }
      if (
        row.status !== "published" ||
        row.is_demo ||
        row.is_test ||
        /^demo[-_]/i.test(row.id)
      ) {
        return { state: "not_found" };
      }
      return {
        state: "published",
        listing: { ...row, photos: normalizePhotos(row.photos) },
      };
    } catch {
      return { state: "unavailable" };
    }
  }

  const pub = getPublicSupabaseRuntimeConfig();
  if (!pub.supabaseUrl || !pub.supabasePublishableKey) {
    return { state: "unavailable" };
  }

  try {
    const queryUrl = new URL(`${pub.supabaseUrl}/rest/v1/listings`);
    queryUrl.searchParams.set("select", selectCols);
    queryUrl.searchParams.set("id", `eq.${cleanId}`);
    queryUrl.searchParams.set("limit", "1");

    const res = await fetch(queryUrl.toString(), {
      headers: {
        apikey: pub.supabasePublishableKey,
        Authorization: `Bearer ${pub.supabasePublishableKey}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return { state: "unavailable" };
    const rows = (await res.json()) as unknown;
    if (!Array.isArray(rows) || rows.length === 0) {
      return { state: "not_found" };
    }
    const row = rows[0] as PublicListingSeoRecord;
    if (row.status === "deleted" || row.deleted_at) {
      return { state: "deleted" };
    }
    if (row.status !== "published" || row.is_demo || row.is_test || /^demo[-_]/i.test(row.id)) {
      return { state: "not_found" };
    }
    return {
      state: "published",
      listing: { ...row, photos: normalizePhotos(row.photos) },
    };
  } catch {
    return { state: "unavailable" };
  }
}

export function buildListingSeoMetadata(listing: PublicListingSeoRecord, origin = getCanonicalOrigin()) {
  const base = origin.replace(/\/+$/, "");
  const canonical = `${base}/listing/${encodeURIComponent(listing.id)}`;
  const categoryLabel = CATEGORY_LABELS[listing.category] ?? "Житло";
  const regionLabel = REGION_LABELS[listing.region] ?? "";
  const locationText = regionLabel ? `${listing.city}, ${regionLabel} обл.` : listing.city;
  const priceNumber = Number.isFinite(Number(listing.price)) ? Number(listing.price) : 0;
  const currency = listing.currency || "UAH";
  const priceDisplay = priceNumber > 0 ? `${priceNumber} ${currency === "UAH" ? "грн" : currency}/доба` : "";

  const title = truncateText(`${listing.title} — ${categoryLabel} у ${listing.city} | ${SITE_BRAND}`, 72);
  const rawDesc = listing.description?.trim()
    ? `${categoryLabel} «${listing.title}» (${locationText}, до ${listing.guests} гостей${priceDisplay ? `, від ${priceDisplay}` : ""}). ${listing.description}`
    : `${categoryLabel} «${listing.title}» у ${locationText}: до ${listing.guests} гостей${priceDisplay ? `, ціна від ${priceDisplay}` : ""}. Фото, умови проживання та бронювання на ${SITE_BRAND}.`;
  const description = truncateText(rawDesc, 160);
  const primaryImage = listing.photos[0]
    ? listing.photos[0].startsWith("/")
      ? `${base}${listing.photos[0]}`
      : listing.photos[0]
    : null;

  const lodgingSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    name: listing.title,
    description,
    url: canonical,
    address: {
      "@type": "PostalAddress",
      addressLocality: listing.city,
      ...(regionLabel ? { addressRegion: `${regionLabel} область` } : {}),
      addressCountry: "UA",
    },
    ...(primaryImage ? { image: listing.photos.slice(0, 6).map((p) => (p.startsWith("/") ? `${base}${p}` : p)) } : {}),
    ...(priceNumber > 0 ? { priceRange: `${priceNumber} ${currency}` } : {}),
    ...(listing.rating > 0 && listing.reviews_count > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Number(listing.rating.toFixed(1)),
            reviewCount: listing.reviews_count,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Головна", item: `${base}/` },
      {
        "@type": "ListItem",
        position: 2,
        name: categoryLabel,
        item: `${base}/?cat=${encodeURIComponent(listing.category)}`,
      },
      { "@type": "ListItem", position: 3, name: listing.title, item: canonical },
    ],
  };

  return {
    title,
    description,
    canonical,
    primaryImage,
    categoryLabel,
    locationText,
    priceDisplay,
    jsonLd: [lodgingSchema, breadcrumbSchema],
  };
}

function buildStaticPageJsonLd(pathname: string, origin: string): unknown[] {
  const base = origin.replace(/\/+$/, "");
  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_BRAND,
    url: `${base}/`,
    logo: `${base}/icon-512.png`,
    email: SITE_EMAILS.support,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: SITE_EMAILS.support,
      availableLanguage: ["uk", "en"],
    },
  };

  if (pathname === "/") {
    return [
      organization,
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: SITE_BRAND,
        url: `${base}/`,
        inLanguage: "uk-UA",
        potentialAction: {
          "@type": "SearchAction",
          target: `${base}/?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
    ];
  }

  if (pathname === "/about") {
    return [
      organization,
      {
        "@context": "https://schema.org",
        "@type": "AboutPage",
        name: "Про нас — ROVVELA",
        url: `${base}/about`,
        inLanguage: "uk-UA",
      },
    ];
  }

  if (pathname === "/contacts") {
    return [
      organization,
      {
        "@context": "https://schema.org",
        "@type": "ContactPage",
        name: "Контакти — ROVVELA",
        url: `${base}/contacts`,
        inLanguage: "uk-UA",
      },
    ];
  }

  if (pathname === "/legal" || pathname.startsWith("/legal/")) {
    const slug = pathname.startsWith("/legal/") ? pathname.slice("/legal/".length) : "";
    const items = [
      { "@type": "ListItem", position: 1, name: "Головна", item: `${base}/` },
      { "@type": "ListItem", position: 2, name: "Юридичні документи", item: `${base}/legal` },
    ];
    if (slug && LEGAL_TITLES[slug]) {
      items.push({
        "@type": "ListItem",
        position: 3,
        name: LEGAL_TITLES[slug]!,
        item: `${base}/legal/${encodeURIComponent(slug)}`,
      });
    }
    return [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items,
      },
    ];
  }

  return [];
}

function upsertMetaTag(html: string, attr: "name" | "property", key: string, content: string): string {
  const escapedContent = escapeHtmlAttr(content);
  const pattern = new RegExp(
    `<meta\\b[^>]*\\b${attr}=["']${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'][^>]*>`,
    "i",
  );
  const tag = `<meta ${attr}="${key}" content="${escapedContent}"/>`;
  if (pattern.test(html)) {
    return html.replace(pattern, tag);
  }
  return html.includes("</head>") ? html.replace("</head>", `${tag}</head>`) : html;
}

function replaceTitleTag(html: string, title: string): string {
  const safe = escapeHtmlAttr(title);
  if (/<title>[\s\S]*?<\/title>/i.test(html)) {
    return html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safe}</title>`);
  }
  return html.includes("</head>") ? html.replace("</head>", `<title>${safe}</title></head>`) : html;
}

function upsertCanonicalLink(html: string, href: string): string {
  const safe = escapeHtmlAttr(href);
  const tag = `<link rel="canonical" href="${safe}"/>`;
  if (/<link\b[^>]*\brel=["']canonical["'][^>]*>/i.test(html)) {
    return html.replace(/<link\b[^>]*\brel=["']canonical["'][^>]*>/i, tag);
  }
  return html.includes("</head>") ? html.replace("</head>", `${tag}</head>`) : html;
}

function injectJsonLdScripts(html: string, schemas: unknown[]): string {
  if (!schemas.length || !html.includes("</head>")) return html;
  const tags = schemas
    .map((schema) => `<script type="application/ld+json">${escapeJsonForScriptTag(schema)}</script>`)
    .join("");
  return html.replace("</head>", `${tags}</head>`);
}

/**
 * Enhances SSR HTML responses with:
 * - Google Search Console verification meta tag (if configured in env)
 * - Schema.org JSON-LD for public pages
 * - Real per-listing SSR metadata, Open Graph, JSON-LD, and HTTP 200 / 404 / 410 status on /listing/:id
 * - X-Robots-Tag: noindex, nofollow on private/cabinet/auth/missing/deleted pages
 */
export async function applySeoToHtmlResponse(
  response: Response,
  pathname: string,
  origin = getCanonicalOrigin(),
): Promise<Response> {
  const headers = new Headers(response.headers);
  const isPrivate = isPrivateNoindexPath(pathname);

  if (isPrivate) {
    headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  const contentType = headers.get("content-type") ?? "";
  if (!contentType.includes("text/html")) {
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }

  let html = await response.text();
  let status = response.status;

  // Inject Google Search Console verification meta tag if set via env
  const verificationToken = getGoogleSiteVerificationToken();
  if (verificationToken && !html.includes('name="google-site-verification"')) {
    html = upsertMetaTag(html, "name", "google-site-verification", verificationToken);
  }

  if (isPrivate) {
    html = upsertMetaTag(html, "name", "robots", "noindex, nofollow");
    headers.delete("content-length");
    return new Response(html, { status, statusText: response.statusText, headers });
  }

  const listingMatch = /^\/listing\/([^/]+)$/.exec(pathname);
  if (listingMatch) {
    let decodedId = listingMatch[1] ?? "";
    try {
      decodedId = decodeURIComponent(decodedId);
    } catch {
      // keep raw
    }
    const lookup = await resolvePublicListingSeo(decodedId);
    if (lookup.state === "published") {
      const seo = buildListingSeoMetadata(lookup.listing, origin);
      status = 200;
      html = replaceTitleTag(html, seo.title);
      html = upsertMetaTag(html, "name", "description", seo.description);
      html = upsertMetaTag(html, "name", "robots", "index, follow");
      html = upsertMetaTag(html, "property", "og:title", seo.title);
      html = upsertMetaTag(html, "property", "og:description", seo.description);
      html = upsertMetaTag(html, "property", "og:type", "website");
      html = upsertMetaTag(html, "property", "og:url", seo.canonical);
      if (seo.primaryImage) {
        html = upsertMetaTag(html, "property", "og:image", seo.primaryImage);
        html = upsertMetaTag(html, "name", "twitter:image", seo.primaryImage);
        html = upsertMetaTag(html, "name", "twitter:card", "summary_large_image");
      }
      html = upsertCanonicalLink(html, seo.canonical);
      html = injectJsonLdScripts(html, seo.jsonLd);

      // Provide semantic crawler fallback content inside <noscript> for non-JS crawlers
      const noscriptSummary = `<noscript><article><h1>${escapeHtmlAttr(lookup.listing.title)}</h1><p>${escapeHtmlAttr(seo.categoryLabel)} · ${escapeHtmlAttr(seo.locationText)}${seo.priceDisplay ? ` · ${escapeHtmlAttr(seo.priceDisplay)}` : ""}</p><p>${escapeHtmlAttr(seo.description)}</p></article></noscript>`;
      if (html.includes("</body>")) {
        html = html.replace("</body>", `${noscriptSummary}</body>`);
      }
    } else if (lookup.state === "deleted") {
      status = 410;
      headers.set("X-Robots-Tag", "noindex, nofollow");
      html = replaceTitleTag(html, `Оголошення видалено — ${SITE_BRAND}`);
      html = upsertMetaTag(html, "name", "robots", "noindex, nofollow");
    } else if (lookup.state === "not_found") {
      status = 404;
      headers.set("X-Robots-Tag", "noindex, nofollow");
      html = replaceTitleTag(html, `Оголошення не знайдено — ${SITE_BRAND}`);
      html = upsertMetaTag(html, "name", "robots", "noindex, nofollow");
    }
    headers.delete("content-length");
    return new Response(html, { status, headers });
  }

  // Ensure canonical & JSON-LD for public static routes
  const schemas = buildStaticPageJsonLd(pathname, origin);
  if (schemas.length > 0) {
    html = injectJsonLdScripts(html, schemas);
  }
  if (pathname === "/" || pathname === "/about" || pathname === "/contacts" || pathname.startsWith("/legal")) {
    html = upsertCanonicalLink(html, buildCanonicalUrl(pathname));
  }

  headers.delete("content-length");
  return new Response(html, { status, statusText: response.statusText, headers });
}
