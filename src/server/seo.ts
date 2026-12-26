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

export interface SitemapListingRow {
  id: string;
  updated_at?: string | null;
  created_at?: string | null;
  status?: string | null;
  is_demo?: boolean | null;
  is_test?: boolean | null;
  deleted_at?: string | null;
  category?: string | null;
  region?: string | null;
}

export interface DynamicSitemapResult {
  xml: string;
  fetchedListingsOk: boolean;
  listingsCount: number;
}

/**
 * Single source of truth determining whether a listing row is publicly indexable
 * (included in /sitemap.xml and served with index, follow on /listing/:id).
 * Excludes drafts, moderation, paused, rejected, blocked, archived, deleted, demo, and test listings.
 * Treats NULL is_demo / is_test safely as false so real published rows are never dropped.
 */
export function isPublicIndexableListingRow(
  row: Partial<SitemapListingRow> | null | undefined,
  options?: { disabledCategories?: ReadonlyArray<string>; disabledRegions?: ReadonlyArray<string> },
): row is SitemapListingRow {
  if (!row || typeof row.id !== "string") return false;
  const id = row.id.trim();
  if (!id || id.length > 128 || /[<>\\\s]/.test(id)) return false;
  if (/^demo[-_]/i.test(id)) return false;
  if (String(row.status ?? "").trim().toLowerCase() !== "published") return false;
  if (row.deleted_at) return false;
  if (row.is_demo === true) return false;
  if (row.is_test === true) return false;
  if (
    row.category &&
    options?.disabledCategories &&
    options.disabledCategories.includes(row.category)
  ) {
    return false;
  }
  if (row.region && options?.disabledRegions && options.disabledRegions.includes(row.region)) {
    return false;
  }
  return true;
}

function tryGetSupabaseAdmin() {
  if (typeof window !== "undefined") return null;
  try {
    return getSupabaseAdmin();
  } catch {
    return null;
  }
}

async function fetchPublicVisibilityFilters(): Promise<{
  disabledCategories: string[];
  disabledRegions: string[];
}> {
  const admin = tryGetSupabaseAdmin();
  if (admin) {
    try {
      const { data, error } = await admin
        .from("platform_settings")
        .select("disabled_categories,disabled_regions")
        .limit(1)
        .maybeSingle();
      if (!error && data) {
        return {
          disabledCategories: Array.isArray(data.disabled_categories)
            ? data.disabled_categories.filter((v): v is string => typeof v === "string")
            : [],
          disabledRegions: Array.isArray(data.disabled_regions)
            ? data.disabled_regions.filter((v): v is string => typeof v === "string")
            : [],
        };
      }
    } catch {
      // Non-fatal: fall through to public REST or empty defaults
    }
  }

  const pub = getPublicSupabaseRuntimeConfig();
  if (!pub.supabaseUrl || !pub.supabasePublishableKey) {
    return { disabledCategories: [], disabledRegions: [] };
  }

  try {
    const settingsUrl = new URL(`${pub.supabaseUrl}/rest/v1/platform_settings`);
    settingsUrl.searchParams.set("select", "disabled_categories,disabled_regions");
    settingsUrl.searchParams.set("limit", "1");
    const res = await fetch(settingsUrl.toString(), {
      headers: {
        apikey: pub.supabasePublishableKey,
        Authorization: `Bearer ${pub.supabasePublishableKey}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return { disabledCategories: [], disabledRegions: [] };
    const rows = (await res.json()) as unknown;
    const row = Array.isArray(rows) ? (rows[0] as Record<string, unknown> | undefined) : undefined;
    return {
      disabledCategories: Array.isArray(row?.disabled_categories)
        ? row.disabled_categories.filter((v): v is string => typeof v === "string")
        : [],
      disabledRegions: Array.isArray(row?.disabled_regions)
        ? row.disabled_regions.filter((v): v is string => typeof v === "string")
        : [],
    };
  } catch {
    return { disabledCategories: [], disabledRegions: [] };
  }
}

async function fetchPublishedListingsRestOnce(
  supabaseUrl: string,
  publishableKey: string,
): Promise<{ ok: boolean; rows: SitemapListingRow[] }> {
  const queryUrl = new URL(`${supabaseUrl}/rest/v1/listings`);
  queryUrl.searchParams.set(
    "select",
    "id,updated_at,created_at,status,is_demo,is_test,deleted_at,category,region",
  );
  queryUrl.searchParams.set("status", "eq.published");
  queryUrl.searchParams.set("is_demo", "not.is.true");
  queryUrl.searchParams.set("is_test", "not.is.true");
  queryUrl.searchParams.set("deleted_at", "is.null");
  queryUrl.searchParams.set("order", "updated_at.desc");
  queryUrl.searchParams.set("limit", "5000");

  const res = await fetch(queryUrl.toString(), {
    headers: {
      apikey: publishableKey,
      Authorization: `Bearer ${publishableKey}`,
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(6500),
  });
  if (!res.ok) return { ok: false, rows: [] };
  const rows = (await res.json()) as unknown;
  if (!Array.isArray(rows)) return { ok: false, rows: [] };
  return { ok: true, rows: rows as SitemapListingRow[] };
}

export async function fetchPublishedListingsForSitemapResult(): Promise<{
  ok: boolean;
  listings: SitemapListingRow[];
}> {
  const visibility = await fetchPublicVisibilityFilters();

  const filterRows = (rawRows: ReadonlyArray<SitemapListingRow>): SitemapListingRow[] => {
    const seen = new Set<string>();
    const out: SitemapListingRow[] = [];
    for (const row of rawRows) {
      if (!isPublicIndexableListingRow(row, visibility)) continue;
      const id = row.id.trim();
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ ...row, id });
    }
    return out;
  };

  // Prefer server admin client when configured (avoids any anon RLS mismatches while strictly filtering public rows)
  const admin = tryGetSupabaseAdmin();
  if (admin) {
    try {
      const { data, error } = await admin
        .from("listings")
        .select("id,updated_at,created_at,status,is_demo,is_test,deleted_at,category,region")
        .eq("status", "published")
        .not("is_demo", "is", true)
        .not("is_test", "is", true)
        .is("deleted_at", null)
        .order("updated_at", { ascending: false })
        .limit(5000);
      if (!error && Array.isArray(data)) {
        return { ok: true, listings: filterRows(data as SitemapListingRow[]) };
      }
    } catch {
      // Fall through to public REST query
    }
  }

  const pub = getPublicSupabaseRuntimeConfig();
  if (!pub.supabaseUrl || !pub.supabasePublishableKey) {
    return { ok: false, listings: [] };
  }

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const result = await fetchPublishedListingsRestOnce(
        pub.supabaseUrl,
        pub.supabasePublishableKey,
      );
      if (result.ok) {
        return { ok: true, listings: filterRows(result.rows) };
      }
    } catch {
      // Retry once on transient network/cold-start timeout
    }
  }

  return { ok: false, listings: [] };
}

export function buildSitemapXmlFromEntries(
  origin: string,
  listings: ReadonlyArray<Partial<SitemapListingRow> & { id: string }>,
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

  const seenIds = new Set<string>();
  for (const item of listings) {
    if (!item || typeof item.id !== "string") continue;
    const cleanId = item.id.trim();
    if (!cleanId || /^demo[-_]/i.test(cleanId) || seenIds.has(cleanId)) continue;
    // Defensive guard if caller passed rows with status/flags populated
    if (item.status !== undefined && String(item.status ?? "").trim().toLowerCase() !== "published") {
      continue;
    }
    if (item.is_demo === true || item.is_test === true || Boolean(item.deleted_at)) {
      continue;
    }
    seenIds.add(cleanId);

    const loc = `${base}/listing/${encodeURIComponent(cleanId)}`;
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

export async function generateDynamicSitemapResult(
  origin = getCanonicalOrigin(),
): Promise<DynamicSitemapResult> {
  const { ok, listings } = await fetchPublishedListingsForSitemapResult();
  return {
    xml: buildSitemapXmlFromEntries(origin, listings),
    fetchedListingsOk: ok,
    listingsCount: listings.length,
  };
}

export async function generateDynamicSitemapXml(origin = getCanonicalOrigin()): Promise<string> {
  const { xml } = await generateDynamicSitemapResult(origin);
  return xml;
}

interface RawListingPhotoRow {
  url?: unknown;
  sort_order?: unknown;
  is_cover?: unknown;
}

function normalizePhotos(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (u): u is string =>
      typeof u === "string" &&
      (u.startsWith("https://") || u.startsWith("http://") || u.startsWith("/")),
  );
}

function extractPhotosFromListingRow(row: Record<string, unknown>): string[] {
  if (Array.isArray(row["listing_photos"])) {
    const sorted = [...(row["listing_photos"] as RawListingPhotoRow[])].sort((a, b) => {
      const aCover = a?.is_cover === true ? 0 : 1;
      const bCover = b?.is_cover === true ? 0 : 1;
      if (aCover !== bCover) return aCover - bCover;
      const aOrder = Number.isFinite(Number(a?.sort_order)) ? Number(a?.sort_order) : 9999;
      const bOrder = Number.isFinite(Number(b?.sort_order)) ? Number(b?.sort_order) : 9999;
      return aOrder - bOrder;
    });
    return normalizePhotos(sorted.map((p) => p?.url));
  }
  return normalizePhotos(row["photos"]);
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

  const baseCols =
    "id,title,description,category,city,region,price,currency,guests,rating,reviews_count,status,is_demo,is_test,deleted_at,updated_at,created_at";
  const selectColsWithPhotos = `${baseCols},listing_photos(url,sort_order,is_cover)`;

  const classifyRow = (raw: Record<string, unknown>): ListingSeoLookupResult => {
    const row = raw as unknown as PublicListingSeoRecord;
    if (String(row.status ?? "").trim().toLowerCase() === "deleted" || row.deleted_at) {
      return { state: "deleted" };
    }
    if (!isPublicIndexableListingRow(row)) {
      return { state: "not_found" };
    }
    return {
      state: "published",
      listing: {
        ...row,
        rating: Number(row.rating ?? 0) || 0,
        reviews_count: Number(row.reviews_count ?? 0) || 0,
        price: Number(row.price ?? 0) || 0,
        guests: Number(row.guests ?? 1) || 1,
        photos: extractPhotosFromListingRow(raw),
      },
    };
  };

  const admin = tryGetSupabaseAdmin();
  if (admin) {
    try {
      let queryRes = await admin
        .from("listings")
        .select(selectColsWithPhotos)
        .eq("id", cleanId)
        .maybeSingle();
      if (queryRes.error) {
        queryRes = await admin
          .from("listings")
          .select(baseCols)
          .eq("id", cleanId)
          .maybeSingle();
      }
      if (!queryRes.error) {
        if (!queryRes.data) return { state: "not_found" };
        return classifyRow(queryRes.data as unknown as Record<string, unknown>);
      }
    } catch {
      // Fall through to public REST query
    }
  }

  const pub = getPublicSupabaseRuntimeConfig();
  if (!pub.supabaseUrl || !pub.supabasePublishableKey) {
    return { state: "unavailable" };
  }

  const fetchPublicRow = async (selectExpr: string): Promise<Response> => {
    const queryUrl = new URL(`${pub.supabaseUrl}/rest/v1/listings`);
    queryUrl.searchParams.set("select", selectExpr);
    queryUrl.searchParams.set("id", `eq.${cleanId}`);
    queryUrl.searchParams.set("limit", "1");
    return fetch(queryUrl.toString(), {
      headers: {
        apikey: pub.supabasePublishableKey,
        Authorization: `Bearer ${pub.supabasePublishableKey}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(4500),
    });
  };

  try {
    let res = await fetchPublicRow(selectColsWithPhotos);
    if (!res.ok) {
      res = await fetchPublicRow(baseCols);
    }
    if (!res.ok) return { state: "unavailable" };
    const rows = (await res.json()) as unknown;
    if (!Array.isArray(rows) || rows.length === 0) {
      return { state: "not_found" };
    }
    return classifyRow(rows[0] as Record<string, unknown>);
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
    } else {
      const base = origin.replace(/\/+$/, "");
      const fallbackCanonical = `${base}/listing/${encodeURIComponent(decodedId)}`;
      html = upsertMetaTag(html, "name", "robots", "index, follow");
      html = upsertCanonicalLink(html, fallbackCanonical);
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
