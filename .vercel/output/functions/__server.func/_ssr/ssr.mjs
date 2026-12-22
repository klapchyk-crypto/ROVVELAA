import { n as __exportAll } from "../_runtime.mjs";
import { t as src_default } from "../_libs/postgres.mjs";
import { t as createClient } from "../_libs/supabase__supabase-js.mjs";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdir, open, readFile, rename, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
//#region node_modules/.nitro/vite/services/ssr/index.js
var ssr_exports = /* @__PURE__ */ __exportAll({
	$: () => money,
	A: () => generateIcalExportToken,
	B: () => calcFinancialBreakdown,
	C: () => haversineKm,
	D: () => settlementShortType,
	E: () => searchUkraineLocations,
	F: () => getMonthDates,
	G: () => resolveEffectiveCommissionPct,
	H: () => calcPrice,
	I: () => isValidISODate,
	J: () => MONTHS_FULL,
	K: () => resolveProviderFeePct,
	L: () => isValidStayRange,
	M: () => validateIcalFeedUrl,
	N: () => bookingIssue,
	O: () => buildBlocksFromIcsEvents,
	P: () => findBookedConflictsInDates,
	Q: () => guestsLabel,
	R: () => buildFinancialReportCsv,
	S: () => getLoadedUkraineGeo,
	T: () => resolveLocationTarget,
	U: () => calcRefundQuote,
	V: () => calcHostCommissionSummary,
	W: () => priceForDate,
	X: () => fmtDate,
	Y: () => addDays,
	Z: () => fmtDateTime,
	_: () => defaultRadiusForSettlement,
	a: () => pickBestProfileRow,
	at: () => SITE_EMAILS,
	b: () => findNearestSettlement,
	c: () => CANCELLATION,
	ct: () => getAppBasePath,
	d: () => DEMO_ACCOUNT,
	default: () => server_default,
	dt: () => hasAuthCallbackParams,
	et: () => nightsBetween,
	f: () => DIRECT_PAYMENT_METHODS,
	ft: () => normalizeSpaInitialPath,
	g: () => CANONICAL_UKRAINE_REGIONS,
	h: () => STATUS_LABELS,
	i: () => isVisibleToTravelers,
	it: () => SITE_BRAND,
	j: () => parseIcsEvents,
	k: () => detectIcalSourcePlatform,
	l: () => CATEGORIES,
	lt: () => getAuthRedirectUrl,
	m: () => HOST_PAYMENT_STATUS_LABELS,
	mt: () => renderErrorPage,
	n: () => evaluateListingSafety,
	nt: () => plural,
	o: () => validateForm,
	ot: () => SITE_PRODUCTION_AUTH_ORIGIN,
	p: () => DIRECT_PAYMENT_METHOD_LABELS,
	pt: () => resolvePublicAssetUrl,
	q: () => validatePayoutRequisites,
	r: () => isListingDeleted,
	rt: () => toISODate,
	s: () => AMENITY_LABELS,
	st: () => buildCanonicalUrl,
	t: () => DECISIONS,
	tt: () => nightsLabel,
	u: () => CATEGORY_MAP,
	ut: () => getCanonicalProductionRedirectUrl,
	v: () => defaultZoomForTarget,
	w: () => loadUkraineGeoCatalog,
	x: () => foldCyrillic,
	y: () => findNearbySettlements,
	z: () => calcControlCommissionMetrics
});
var lastCapturedError;
var TTL_MS = 5e3;
function record(error) {
	lastCapturedError = {
		error,
		at: Date.now()
	};
}
var CAUSE_DEPTH_LIMIT = 5;
var DESCRIPTION_LENGTH_LIMIT = 8e3;
function describeError(error) {
	const parts = [];
	let current = error;
	for (let depth = 0; depth < CAUSE_DEPTH_LIMIT && current != null; depth++) {
		if (!(current instanceof Error)) {
			parts.push(typeof current === "string" ? current : safeStringify(current));
			break;
		}
		const label = depth === 0 ? "" : "caused by: ";
		const status = describeStatus(current);
		parts.push(`${label}${current.stack ?? `${current.name}: ${current.message}`}${status}`);
		current = current.cause;
	}
	return parts.join("\n").slice(0, DESCRIPTION_LENGTH_LIMIT);
}
function describeStatus(error) {
	const { status, statusCode } = error;
	const value = status ?? statusCode;
	return typeof value === "number" ? ` (status ${value})` : "";
}
function safeStringify(value) {
	try {
		return JSON.stringify(value) ?? String(value);
	} catch {
		return String(value);
	}
}
function isErrorLike(value) {
	return value instanceof Error;
}
var originalConsoleError = console.error.bind(console);
console.error = (...args) => {
	originalConsoleError(...args.map((arg) => {
		if (!isErrorLike(arg)) return arg;
		record(arg);
		return describeError(arg);
	}));
};
if (typeof globalThis.addEventListener === "function") {
	globalThis.addEventListener("error", (event) => record(event.error ?? event));
	globalThis.addEventListener("unhandledrejection", (event) => record(event.reason));
}
function consumeLastCapturedError() {
	if (!lastCapturedError) return void 0;
	if (Date.now() - lastCapturedError.at > TTL_MS) {
		lastCapturedError = void 0;
		return;
	}
	const { error } = lastCapturedError;
	lastCapturedError = void 0;
	return error;
}
function renderErrorPage() {
	return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>This page didn't load</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      body { font: 15px/1.5 system-ui, -apple-system, sans-serif; background: #fafafa; color: #111; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; }
      .card { max-width: 28rem; width: 100%; text-align: center; padding: 2rem; }
      h1 { font-size: 1.25rem; margin: 0 0 0.5rem; }
      p { color: #4b5563; margin: 0 0 1.5rem; }
      .actions { display: flex; gap: 0.5rem; justify-content: center; flex-wrap: wrap; }
      a, button { padding: 0.5rem 1rem; border-radius: 0.375rem; font: inherit; cursor: pointer; text-decoration: none; border: 1px solid transparent; }
      .primary { background: #111; color: #fff; }
      .secondary { background: #fff; color: #111; border-color: #d1d5db; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>This page didn't load</h1>
      <p>Something went wrong on our end. You can try refreshing or head back home.</p>
      <div class="actions">
        <button class="primary" onclick="location.reload()">Try again</button>
        <a class="secondary" href="/">Go home</a>
      </div>
    </div>
  </body>
</html>`;
}
/**
* Centralized public brand, canonical domain, auth redirect, and email configuration
* for ROVVELA.
*
* Canonical Production Domain: https://rovvelaa.vercel.app
* Technical compatibility keys (storage keys, API headers, Realtime channels, SQL schema)
* intentionally remain separate and unchanged.
*/
var SITE_BRAND = "ROVVELA";
var SITE_PRODUCTION_AUTH_ORIGIN = "https://rovvelaa.vercel.app";
var SITE_EMAILS = {
	info: "info@rovvela.com",
	support: "support@rovvela.com",
	noreply: "noreply@rovvela.com",
	defaultFrom: "ROVVELA <noreply@rovvela.com>"
};
var DEPRECATED_OR_INVALID_HOSTS = /* @__PURE__ */ new Set([
	"rovella.vercel.app",
	"www.rovella.vercel.app",
	"rovvela-aistudio.netlify.app",
	"rovvela.com",
	"www.rovvela.com"
]);
function normalizeOrigin(raw) {
	if (!raw) return "";
	const trimmed = raw.trim().replace(/\/+$/, "");
	return /^https?:\/\/[^/\s]+$/i.test(trimmed) ? trimmed : "";
}
function isLocalOrigin(origin) {
	try {
		const { hostname } = new URL(origin);
		const lower = hostname.toLowerCase();
		return lower === "localhost" || lower === "127.0.0.1" || lower === "::1" || lower === "[::1]" || lower === "0.0.0.0" || lower.endsWith(".localhost");
	} catch {
		return false;
	}
}
function isDeprecatedOrigin(origin) {
	try {
		const { hostname } = new URL(origin);
		return DEPRECATED_OR_INVALID_HOSTS.has(hostname.toLowerCase());
	} catch {
		return false;
	}
}
function isEphemeralPreviewOrigin(origin) {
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
* (e.g. https://rovvelaa-3fhihttrx-rovvela.vercel.app) rather than the single
* canonical Production Domain (https://rovvelaa.vercel.app).
*/
function isVercelPreviewOrigin(origin, canonicalOrigin = SITE_PRODUCTION_AUTH_ORIGIN) {
	try {
		const parsed = new URL(origin);
		const canonical = new URL(canonicalOrigin);
		if (!parsed.hostname.toLowerCase().endsWith(".vercel.app")) return false;
		if (parsed.origin.toLowerCase() === "https://rovvelaa.vercel.app".toLowerCase()) return false;
		return parsed.origin.toLowerCase() !== canonical.origin.toLowerCase();
	} catch {
		return false;
	}
}
function readConfiguredOrigin(explicit) {
	if (explicit !== void 0) return normalizeOrigin(explicit);
	const viteOrigin = typeof import.meta !== "undefined" && {
		"BASE_URL": "/",
		"DEV": false,
		"MODE": "production",
		"PROD": true,
		"SSR": true,
		"TSS_DEV_SERVER": "false",
		"TSS_DEV_SSR_STYLES_BASEPATH": "/",
		"TSS_DEV_SSR_STYLES_ENABLED": "true",
		"TSS_DISABLE_CSRF_MIDDLEWARE_WARNING": "false",
		"TSS_INLINE_CSS_ENABLED": "false",
		"TSS_ROUTER_BASEPATH": "",
		"TSS_SERVER_FN_BASE": "/_serverFn/"
	} ? normalizeOrigin(void 0) : "";
	if (viteOrigin) return viteOrigin;
	if (typeof process !== "undefined" && process.env) return normalizeOrigin(process.env["APP_URL"] || process.env["VITE_APP_URL"]);
	return "";
}
/**
* Resolves the single trusted Production Domain for ROVVELA.
* Rejects localhost, transient Vercel preview hosts, ephemeral AI Studio preview hosts,
* and deprecated/typo domains (such as rovella.vercel.app, rovvela-aistudio.netlify.app, or rovvela.com).
*/
function getProductionOrigin(configuredOrigin) {
	const candidate = readConfiguredOrigin(configuredOrigin);
	if (candidate && !isLocalOrigin(candidate) && !isDeprecatedOrigin(candidate) && !isEphemeralPreviewOrigin(candidate) && !isVercelPreviewOrigin(candidate, "https://rovvelaa.vercel.app")) return candidate;
	return SITE_PRODUCTION_AUTH_ORIGIN;
}
/**
* Resolves the canonical public origin for SEO metadata (canonical link, og:url).
* Defaults to https://rovvelaa.vercel.app.
*/
function getCanonicalOrigin() {
	return getProductionOrigin();
}
/**
* Builds an absolute canonical URL for a given route pathname (e.g. "/", "/about", "/legal/terms").
*/
function buildCanonicalUrl(pathname = "/") {
	return `${getCanonicalOrigin()}${pathname.startsWith("/") ? pathname : `/${pathname}`}`;
}
/**
* When a production build is opened on a transient Vercel Preview URL
* (e.g. https://rovvelaa-3fhihttrx-rovvela.vercel.app) or a deprecated alias,
* returns the exact equivalent URL on the single canonical Production Domain
* (https://rovvelaa.vercel.app) so authentication and PKCE always start and finish
* on the same origin without losing `code_verifier`.
*
* Localhost development, test environments, AI Studio Preview (*.run.app), and
* requests already on the canonical Production Domain return null.
*/
function getCanonicalProductionRedirectUrl(locationLike, options) {
	if (!(options?.isProd ?? Boolean(typeof import.meta !== "undefined" && true))) return null;
	const browserOrigin = normalizeOrigin(locationLike?.origin !== void 0 ? locationLike.origin : typeof window !== "undefined" ? window.location?.origin : void 0);
	if (!browserOrigin || isLocalOrigin(browserOrigin)) return null;
	const targetOrigin = getProductionOrigin(options?.configuredOrigin);
	if (browserOrigin.toLowerCase() === targetOrigin.toLowerCase()) return null;
	if (!(isVercelPreviewOrigin(browserOrigin, targetOrigin) || isDeprecatedOrigin(browserOrigin))) return null;
	const rawPathname = locationLike?.pathname !== void 0 ? locationLike.pathname : typeof window !== "undefined" ? window.location?.pathname : "/";
	const rawSearch = locationLike?.search !== void 0 ? locationLike.search : typeof window !== "undefined" ? window.location?.search : "";
	const rawHash = locationLike?.hash !== void 0 ? locationLike.hash : typeof window !== "undefined" ? window.location?.hash : "";
	const cleanSearch = rawSearch.startsWith("?") ? rawSearch.slice(1) : rawSearch;
	if (new URLSearchParams(cleanSearch).has("code")) return null;
	const safePath = rawPathname && rawPathname.startsWith("/") && !rawPathname.startsWith("//") && !rawPathname.includes("\\") ? rawPathname.replace(/\/{2,}/g, "/") : "/";
	return `${targetOrigin}${normalizeSpaInitialPath(safePath, rawSearch, rawHash, "/") ?? `${safePath}${rawSearch}${rawHash}`}`;
}
/**
* Resolves the origin for Supabase Auth callbacks (email verification, OAuth, password recovery).
*
* - On the canonical Production Domain (https://rovvelaa.vercel.app), uses that exact origin.
* - On transient Vercel Preview URLs or deprecated origins, resolves to the single canonical
*   Production Domain (paired with pre-auth canonical redirect so PKCE verifier stays same-origin).
* - During local development (non-production builds on localhost / 127.0.0.1), preserves localhost.
* - In production builds, strictly forbids localhost/127.0.0.1 and falls back to
*   https://rovvelaa.vercel.app.
*/
function resolveAuthOrigin(options) {
	const isProd = options?.isProd ?? Boolean(typeof import.meta !== "undefined" && true);
	const targetProdOrigin = getProductionOrigin(options?.configuredOrigin);
	const browserOrigin = normalizeOrigin(options?.browserOrigin !== void 0 ? options.browserOrigin : typeof window !== "undefined" ? window.location?.origin : void 0);
	if (browserOrigin) {
		if (isLocalOrigin(browserOrigin)) return isProd ? targetProdOrigin : browserOrigin;
		if (isVercelPreviewOrigin(browserOrigin, targetProdOrigin) || isDeprecatedOrigin(browserOrigin)) return targetProdOrigin;
		return browserOrigin;
	}
	return targetProdOrigin;
}
/**
* Returns the normalized Vite base path prefix without a trailing slash:
* - "" for root deployments ("/")
* - "/repo-name" for subpath deployments
*/
function getAppBasePath(rawBase) {
	const trimmed = (rawBase !== void 0 ? rawBase : typeof import.meta !== "undefined" && {
		"BASE_URL": "/",
		"DEV": false,
		"MODE": "production",
		"PROD": true,
		"SSR": true,
		"TSS_DEV_SERVER": "false",
		"TSS_DEV_SSR_STYLES_BASEPATH": "/",
		"TSS_DEV_SSR_STYLES_ENABLED": "true",
		"TSS_DISABLE_CSRF_MIDDLEWARE_WARNING": "false",
		"TSS_INLINE_CSS_ENABLED": "false",
		"TSS_ROUTER_BASEPATH": "",
		"TSS_SERVER_FN_BASE": "/_serverFn/"
	} ? String("/") : "/").trim();
	if (!trimmed || trimmed === "/") return "";
	return (trimmed.startsWith("/") ? trimmed : `/${trimmed}`).replace(/\/+$/, "");
}
/**
* Resolves a public/ static asset path relative to the active Vite base path
* (e.g. "data/ua-settlements.json" -> "/data/ua-settlements.json").
*/
function resolvePublicAssetUrl(assetPath, rawBase) {
	const cleanAsset = assetPath.replace(/^\/+/, "");
	return `${getAppBasePath(rawBase)}/${cleanAsset}`;
}
/**
* Resolves the safe runtime redirect URL for Supabase Auth callbacks
* (OAuth login, email confirmation, password recovery) on the single canonical domain.
*/
function getAuthRedirectUrl(pathname = "/login", options) {
	const basePrefix = getAppBasePath();
	const normalizedPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
	return `${resolveAuthOrigin(options)}${basePrefix}${normalizedPath}`;
}
/**
* Detects Supabase Auth / OAuth callback parameters in the URL query string or hash fragment.
*/
function hasAuthCallbackParams(search, hash) {
	const cleanSearch = search.startsWith("?") ? search.slice(1) : search;
	const cleanHash = hash.startsWith("#") ? hash.slice(1) : hash;
	const searchParams = new URLSearchParams(cleanSearch);
	const hashParams = new URLSearchParams(cleanHash);
	if (searchParams.has("code") || searchParams.has("token_hash") || hashParams.has("access_token") || hashParams.has("refresh_token")) return true;
	const hasError = Boolean(searchParams.get("error") || hashParams.get("error"));
	const hasErrorDetail = Boolean(searchParams.get("error_description") || hashParams.get("error_description") || searchParams.get("error_code") || hashParams.get("error_code"));
	return hasError && hasErrorDetail;
}
/**
* Normalizes an incoming browser URL before TanStack Router initializes:
* 1. Strips redundant trailing slashes on non-root SPA paths (e.g. /auth/callback/ -> /auth/callback).
* 2. Rescues legacy subpath auth callbacks (e.g. /rovvela-aistudio/auth/callback -> /auth/callback).
* 3. Routes any path carrying Supabase OAuth / email callback params (?code=, #access_token=, ?token_hash=)
*    directly to /auth/callback so authentication completes instead of landing on / or 404.
*
* Strictly enforces same-origin relative pathnames (rejects protocol-relative // and backslashes).
* Returns the normalized relative URL (`pathname + search + hash`) if rewriting is needed, or null.
*/
function normalizeSpaInitialPath(pathname, search, hash, rawBase) {
	if (!pathname || !pathname.startsWith("/") || pathname.startsWith("//") || pathname.includes("\\")) return null;
	const basePrefix = getAppBasePath(rawBase);
	const callbackPath = `${basePrefix}/auth/callback`;
	const rootPath = basePrefix || "/";
	let targetPath = pathname.replace(/\/{2,}/g, "/");
	if (!basePrefix) {
		const legacyPrefixMatch = targetPath.match(/^\/(?:rovvela-aistudio|rovvelaa|rovvela-next)(\/.*)?$/i);
		if (legacyPrefixMatch) targetPath = legacyPrefixMatch[1] || "/";
	} else {
		const lowerTarget = targetPath.toLowerCase();
		const lowerBase = basePrefix.toLowerCase();
		if (lowerTarget === lowerBase) targetPath = basePrefix;
		else if (lowerTarget.startsWith(`${lowerBase}/`) && !targetPath.startsWith(`${basePrefix}/`)) targetPath = `${basePrefix}${targetPath.slice(basePrefix.length)}`;
	}
	if (targetPath.length > 1 && targetPath !== `${basePrefix}/` && targetPath.endsWith("/")) targetPath = targetPath.replace(/\/+$/, "") || "/";
	if (targetPath === "/index.html" || basePrefix && targetPath === `${basePrefix}/index.html`) targetPath = rootPath;
	if (targetPath.endsWith("/auth/callback") && targetPath !== callbackPath) targetPath = callbackPath;
	if (hasAuthCallbackParams(search, hash) && targetPath !== callbackPath) targetPath = callbackPath;
	if (targetPath === pathname) return null;
	return `${targetPath}${search}${hash}`;
}
var SYMBOL = {
	UAH: "₴",
	EUR: "€",
	USD: "$"
};
var MONTHS = [
	"січ",
	"лют",
	"бер",
	"кві",
	"тра",
	"чер",
	"лип",
	"сер",
	"вер",
	"жов",
	"лис",
	"гру"
];
var MONTHS_FULL = [
	"Січень",
	"Лютий",
	"Березень",
	"Квітень",
	"Травень",
	"Червень",
	"Липень",
	"Серпень",
	"Вересень",
	"Жовтень",
	"Листопад",
	"Грудень"
];
function groupDigits(n) {
	return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\xA0");
}
function money(n, currency = "UAH") {
	return `${groupDigits(n)}\u00a0${SYMBOL[currency]}`;
}
/** "2026-12-11" or ISO timestamp → "11 гру 2026" */
function fmtDate(iso, withYear = true) {
	if (!iso) return "—";
	const [y, m, d] = iso.slice(0, 10).split("-");
	const month = MONTHS[Number(m) - 1] ?? "";
	return withYear ? `${Number(d)} ${month} ${y}` : `${Number(d)} ${month}`;
}
function fmtDateTime(iso) {
	if (!iso) return "—";
	return `${fmtDate(iso)}, ${iso.slice(11, 16)}`;
}
function toISODate(d) {
	const p = (x) => String(x).padStart(2, "0");
	return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function addDays(iso, days) {
	const d = /* @__PURE__ */ new Date(`${iso.slice(0, 10)}T12:00:00`);
	d.setDate(d.getDate() + days);
	return toISODate(d);
}
function nightsBetween(from, to) {
	if (!from || !to) return 0;
	const a = (/* @__PURE__ */ new Date(`${from}T12:00:00`)).getTime();
	const b = (/* @__PURE__ */ new Date(`${to}T12:00:00`)).getTime();
	return Math.max(0, Math.round((b - a) / 864e5));
}
function plural(n, one, few, many) {
	const m10 = n % 10;
	const m100 = n % 100;
	if (m10 === 1 && m100 !== 11) return `${n} ${one}`;
	if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${n} ${few}`;
	return `${n} ${many}`;
}
var guestsLabel = (n) => plural(n, "гість", "гості", "гостей");
var nightsLabel = (n) => plural(n, "ніч", "ночі", "ночей");
/**
* Resolves effective ROVVELA commission percentage with strict precedence:
* 1. Listing-specific override (`listing.commissionOverridePct`)
* 2. Individual host override (`host.commissionOverridePct`)
* 3. Category override (`settings.categoryCommissions[listing.category]`)
* 4. Platform-wide setting (`settings.commissionPct`)
* 5. Fallback default (10%)
*/
function resolveEffectiveCommissionPct(settings, listing, host) {
	if (listing && typeof listing.commissionOverridePct === "number" && Number.isFinite(listing.commissionOverridePct)) return clampPercent(listing.commissionOverridePct, 0, 50);
	if (host && typeof host.commissionOverridePct === "number" && Number.isFinite(host.commissionOverridePct)) return clampPercent(host.commissionOverridePct, 0, 50);
	const catRate = listing?.category && settings?.categoryCommissions ? settings.categoryCommissions[listing.category] : void 0;
	if (typeof catRate === "number" && Number.isFinite(catRate)) return clampPercent(catRate, 0, 50);
	if (settings && typeof settings.commissionPct === "number" && Number.isFinite(settings.commissionPct)) return clampPercent(settings.commissionPct, 0, 50);
	return 10;
}
function resolveProviderFeePct(settings) {
	if (settings && typeof settings.providerFeePct === "number" && Number.isFinite(settings.providerFeePct)) return clampPercent(settings.providerFeePct, 0, 15);
	return 2;
}
function clampPercent(value, min, max) {
	return Math.round(Math.min(max, Math.max(min, value)) * 100) / 100;
}
/**
* Nightly price for a date:
* When multiple seasonal/custom rules cover the same date, the most specific
* (shortest span — e.g. single-day price) takes precedence; ties prefer the latest entry.
*/
function priceForDate(listing, date) {
	let best = null;
	for (let i = 0; i < listing.seasonal.length; i += 1) {
		const s = listing.seasonal[i];
		if (s.from <= date && date <= s.to) {
			const span = Math.max(0, nightsBetween(s.from, s.to));
			if (!best || span < best.span || span === best.span && i > best.idx) best = {
				price: s.price,
				span,
				idx: i
			};
		}
	}
	return best ? best.price : listing.price;
}
function calcFinancialBreakdown(total, commissionPct = 10, providerFeePct = 2) {
	const safeTotal = Math.max(0, Math.round(total));
	const safeCommPct = clampPercent(commissionPct, 0, 50);
	const safeProviderPct = clampPercent(providerFeePct, 0, 15);
	const commission = Math.round(safeTotal * safeCommPct / 100);
	const providerFee = Math.round(safeTotal * safeProviderPct / 100);
	return {
		total: safeTotal,
		commissionPct: safeCommPct,
		commission,
		providerFeePct: safeProviderPct,
		providerFee,
		payout: Math.max(0, safeTotal - commission),
		netPlatformRevenue: commission - providerFee
	};
}
function calcPrice(listing, from, to, guests, commissionPct = 10, providerFeePct = 2) {
	const nights = nightsBetween(from, to);
	let base = 0;
	for (let i = 0; i < nights; i++) base += priceForDate(listing, addDays(from, i));
	const extraGuests = Math.max(0, guests - listing.includedGuests) * listing.extraGuestFee * nights;
	const fin = calcFinancialBreakdown(base + extraGuests, commissionPct, providerFeePct);
	return {
		nights,
		base,
		extraGuests,
		...fin
	};
}
/** Policy-based refund calculation used by both UI preview and server refund API. */
function calcRefundQuote(total, cancellation, checkInDate, nowDate = toISODate(/* @__PURE__ */ new Date()), initiator = "traveler") {
	const daysUntilCheckIn = nightsBetween(nowDate, checkInDate);
	if (initiator === "host" || initiator === "admin") return {
		cancellation,
		daysUntilCheckIn,
		refundPercent: 100,
		refundAmount: Math.max(0, Math.round(total)),
		retainedAmount: 0,
		reason: "Повне повернення (100%) при скасуванні з боку власника або адміністратора."
	};
	let refundPercent = 0;
	let reason = "";
	if (cancellation === "flexible") if (daysUntilCheckIn >= 1) {
		refundPercent = 100;
		reason = "Гнучка політика: 100% повернення при скасуванні щонайменше за 1 добу до заїзду.";
	} else {
		refundPercent = 50;
		reason = "Гнучка політика: 50% повернення у день заїзду.";
	}
	else if (cancellation === "moderate") if (daysUntilCheckIn >= 5) {
		refundPercent = 100;
		reason = "Помірна політика: 100% повернення при скасуванні за 5+ діб до заїзду.";
	} else if (daysUntilCheckIn >= 1) {
		refundPercent = 50;
		reason = "Помірна політика: 50% повернення за 1–4 доби до заїзду.";
	} else {
		refundPercent = 0;
		reason = "Помірна політика: без повернення у день заїзду.";
	}
	else if (daysUntilCheckIn >= 14) {
		refundPercent = 100;
		reason = "Сувора політика: 100% повернення при скасуванні за 14+ діб до заїзду.";
	} else if (daysUntilCheckIn >= 7) {
		refundPercent = 50;
		reason = "Сувора політика: 50% повернення за 7–13 діб до заїзду.";
	} else {
		refundPercent = 0;
		reason = "Сувора політика: без повернення менше ніж за 7 діб до заїзду.";
	}
	const refundAmount = Math.round(Math.max(0, total) * refundPercent / 100);
	return {
		cancellation,
		daysUntilCheckIn,
		refundPercent,
		refundAmount,
		retainedAmount: Math.max(0, Math.round(total) - refundAmount),
		reason
	};
}
/** Validates Ukrainian IBAN or 16-digit card + optional OKPO/RNOKPP + recipient name. */
function validatePayoutRequisites(input) {
	const dest = input.destination.replace(/\s+/g, "").toUpperCase();
	const recipient = input.recipientName.trim();
	const okpo = (input.okpo ?? "").replace(/\s+/g, "");
	if (recipient.length < 3 || recipient.length > 120) return "Вкажіть повне ПІБ або назву ФОП отримувача (від 3 символів).";
	if (input.method === "iban") {
		if (!/^UA\d{27}$/.test(dest)) return "Некоректний формат IBAN України: має починатися з UA та містити 29 символів (UA + 27 цифр).";
		if (okpo && !/^\d{8}$|^\d{10}$/.test(okpo)) return "ЄДРПОУ / РНОКПП (ІПН) має містити 8 або 10 цифр.";
	} else if (dest.replace(/\D/g, "").length !== 16) return "Номер банківської картки має містити рівно 16 цифр.";
	return null;
}
/** Safe CSV cell encoder neutralizing spreadsheet formula injection (=, +, -, @, tab, CR). */
function escapeCsvCell(value) {
	const raw = value === null || value === void 0 ? "" : String(value);
	const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
	if (/[",\r\n;]/.test(neutralized)) return `"${neutralized.replace(/"/g, "\"\"")}"`;
	return neutralized;
}
/** Builds a UTF-8 BOM CSV string ready for Excel with Ukrainian headers. */
function buildFinancialReportCsv(headers, rows) {
	return `\uFEFF${[headers.map(escapeCsvCell).join(","), ...rows.map((row) => row.map(escapeCsvCell).join(","))].join("\r\n")}`;
}
/** True when any night of the stay falls on a date the owner closed. */
function hasBlockedNight(blocked, from, to) {
	const nights = nightsBetween(from, to);
	for (let i = 0; i < nights; i++) if (blocked.includes(addDays(from, i))) return true;
	return false;
}
function calcHostCommissionSummary(bookings, entries, referenceIsoDate) {
	const nowIso = referenceIsoDate ? `${referenceIsoDate.slice(0, 10)}T23:59:59Z` : (/* @__PURE__ */ new Date()).toISOString();
	const liveBookings = bookings.filter((b) => !b.isTest);
	const liveEntries = entries.filter((e) => !e.isTest);
	let totalAccrued = 0;
	let totalPaid = 0;
	let currentDebt = 0;
	let overdueDebt = 0;
	let overdueCount = 0;
	let nextDueAt = null;
	for (const e of liveEntries) {
		if (e.status === "waived") continue;
		const dueAmount = Math.max(0, e.commissionAmount);
		const paid = Math.min(dueAmount, Math.max(0, e.paidAmount));
		const remaining = Math.max(0, Math.round((dueAmount - paid) * 100) / 100);
		totalAccrued += dueAmount;
		totalPaid += paid;
		if (e.status !== "paid" && remaining > 0) {
			currentDebt += remaining;
			if (e.status === "overdue" || e.dueAt < nowIso) {
				overdueDebt += remaining;
				overdueCount += 1;
			}
			if (!nextDueAt || e.dueAt < nextDueAt) nextDueAt = e.dueAt;
		}
	}
	let completedStayTurnover = 0;
	let upcomingCount = 0;
	let activeStaysCount = 0;
	let awaitingConfirmationCount = 0;
	let completedCount = 0;
	let cancelledCount = 0;
	let noShowCount = 0;
	let disputedCount = 0;
	for (const b of liveBookings) if (b.status === "confirmed" || b.status === "pending") upcomingCount += 1;
	else if (b.status === "checked_in") activeStaysCount += 1;
	else if (b.status === "awaiting_stay_confirmation") awaitingConfirmationCount += 1;
	else if (b.status === "completed" || b.status === "early_checkout") {
		completedCount += 1;
		completedStayTurnover += b.actualTotalAmount ?? b.total;
	} else if (b.status === "cancelled" || b.status === "rejected") cancelledCount += 1;
	else if (b.status === "no_show") noShowCount += 1;
	else if (b.status === "needs_review") disputedCount += 1;
	return {
		totalAccrued: Math.round(totalAccrued),
		totalPaid: Math.round(totalPaid),
		currentDebt: Math.round(currentDebt),
		overdueDebt: Math.round(overdueDebt),
		overdueCount,
		nextDueAt,
		completedStayTurnover: Math.round(completedStayTurnover),
		upcomingCount,
		activeStaysCount,
		awaitingConfirmationCount,
		completedCount,
		cancelledCount,
		noShowCount,
		disputedCount
	};
}
function calcControlCommissionMetrics(bookings, entries, payments, referenceIsoDate) {
	const nowIso = referenceIsoDate ? `${referenceIsoDate.slice(0, 10)}T23:59:59Z` : (/* @__PURE__ */ new Date()).toISOString();
	const liveEntries = entries.filter((e) => !e.isTest && e.status !== "waived");
	let totalAccrued = 0;
	let totalReceived = 0;
	let totalDebt = 0;
	let totalOverdue = 0;
	let overdueEntriesCount = 0;
	const hostsWithDebt = /* @__PURE__ */ new Set();
	for (const e of liveEntries) {
		const due = Math.max(0, e.commissionAmount);
		const paid = Math.min(due, Math.max(0, e.paidAmount));
		const rem = Math.max(0, due - paid);
		totalAccrued += due;
		totalReceived += paid;
		if (e.status !== "paid" && rem > 0) {
			totalDebt += rem;
			hostsWithDebt.add(e.hostId);
			if (e.status === "overdue" || e.dueAt < nowIso) {
				totalOverdue += rem;
				overdueEntriesCount += 1;
			}
		}
	}
	const liveBookings = bookings.filter((b) => !b.isTest);
	const disputedBookingsCount = liveBookings.filter((b) => b.status === "needs_review" || b.hostPaymentStatus === "disputed").length;
	const completedStaysTurnover = liveBookings.filter((b) => b.status === "completed" || b.status === "early_checkout").reduce((sum, b) => sum + (b.actualTotalAmount ?? b.total), 0);
	return {
		totalAccrued: Math.round(totalAccrued),
		totalReceived: Math.round(totalReceived),
		totalDebt: Math.round(totalDebt),
		totalOverdue: Math.round(totalOverdue),
		overdueEntriesCount,
		hostsWithDebtCount: hostsWithDebt.size,
		disputedBookingsCount,
		completedStaysTurnover: Math.round(completedStaysTurnover),
		receiptsCount: payments.length
	};
}
var ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
function isValidISODate(value) {
	if (!ISO_DATE_RE.test(value)) return false;
	const parsed = Date.parse(value);
	if (!Number.isFinite(parsed)) return false;
	return new Date(parsed).toISOString().slice(0, 10) === value;
}
/** Returns every ISO YYYY-MM-DD date in a calendar month (month is 0-indexed: 0 = Jan, 11 = Dec). */
function getMonthDates(year, monthIndex) {
	const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
	const out = [];
	for (let d = 1; d <= daysInMonth; d += 1) out.push(toISODate(new Date(year, monthIndex, d)));
	return out;
}
/**
* Collects all occupied nights (`[checkIn, checkOut)`) for confirmed bookings of a listing.
* Checkout day itself is NOT occupied — a new guest can check in on the previous guest's check-out date.
*/
function getBookedDatesForListing(listingId, bookings, opts) {
	const dates = /* @__PURE__ */ new Set();
	const byDate = /* @__PURE__ */ new Map();
	for (const b of bookings) {
		if (b.listingId !== listingId) continue;
		if (b.status !== "confirmed" && b.status !== "checked_in") continue;
		if (!opts?.includeTest && b.isTest) continue;
		const nights = nightsBetween(b.from, b.to);
		for (let i = 0; i < nights; i += 1) {
			const iso = addDays(b.from, i);
			dates.add(iso);
			byDate.set(iso, b);
		}
	}
	return {
		dates,
		byDate
	};
}
/** Finds any dates in `candidateDates` that already belong to a confirmed booking night. */
function findBookedConflictsInDates(listingId, bookings, candidateDates, opts) {
	const { dates } = getBookedDatesForListing(listingId, bookings, opts);
	return candidateDates.filter((d) => dates.has(d));
}
/**
* Checks whether `candidateTo` is a valid check-out date for `selectedFrom`
* given `bookedDates` and `blockedDates` sets.
*
* Rule: Every NIGHT in `[selectedFrom, candidateTo)` must be free (neither booked nor owner-blocked).
* The check-out date `candidateTo` itself MAY be booked or blocked (another guest checking in that afternoon).
*/
function isValidStayRange(selectedFrom, candidateTo, bookedDates, blockedDates) {
	if (!isValidISODate(selectedFrom) || !isValidISODate(candidateTo)) return false;
	if (candidateTo <= selectedFrom) return false;
	const nights = nightsBetween(selectedFrom, candidateTo);
	for (let i = 0; i < nights; i += 1) {
		const night = addDays(selectedFrom, i);
		if (bookedDates.has(night) || blockedDates.has(night)) return false;
	}
	return true;
}
/** One availability check for catalogue, form and browser-store writes. */
function bookingIssue(listing, bookings, from, to, guests, today = toISODate(/* @__PURE__ */ new Date())) {
	if (!isValidISODate(from) || !isValidISODate(to)) return "Оберіть коректні дати";
	if (from < today) return "Дата заїзду не може бути в минулому";
	if (nightsBetween(from, to) < listing.minNights) return `Мінімальний термін — ${listing.minNights} ночей`;
	if (!Number.isInteger(guests) || guests < 1 || guests > listing.guests) return "Перевищено кількість гостей";
	if (hasBlockedNight(listing.blockedDates, from, to)) return "Частина цих дат закрита власником";
	if (listing.icalBlocks && listing.icalBlocks.length > 0) {
		const conflict = listing.icalBlocks.find((blk) => isValidISODate(blk.startDate) && isValidISODate(blk.endDate) && from < blk.endDate && to > blk.startDate);
		if (conflict) return `Обрані дати зайняті в синхронізованому календарі (${conflict.sourcePlatform === "airbnb" ? "Airbnb" : conflict.sourcePlatform === "booking" ? "Booking.com" : "зовнішньому календарі"})`;
	}
	if (bookings.some((b) => b.listingId === listing.id && (b.status === "confirmed" || b.status === "checked_in" || b.status === "awaiting_stay_confirmation") && from < b.to && to > b.from)) return "Ці дати вже заброньовано";
	return "";
}
var PRIVATE_HOST_PATTERNS = [
	/^localhost$/i,
	/\.localhost$/i,
	/\.local$/i,
	/\.internal$/i,
	/\.home\.arpa$/i,
	/^127\./,
	/^10\./,
	/^0\./,
	/^169\.254\./,
	/^172\.(1[6-9]|2\d|3[01])\./,
	/^192\.168\./,
	/^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,
	/^198\.(18|19)\./,
	/^22[4-9]\.|^2[3-5]\d\./
];
function isPrivateOrLocalIpv6(host) {
	const clean = host.replace(/^\[|\]$/g, "").toLowerCase();
	if (!clean.includes(":")) return false;
	if (clean === "::1" || clean === "::") return true;
	if (clean.startsWith("fe80:") || clean.startsWith("fc") || clean.startsWith("fd")) return true;
	if (clean.startsWith("::ffff:")) {
		const v4 = clean.slice(7);
		return PRIVATE_HOST_PATTERNS.some((re) => re.test(v4));
	}
	return false;
}
/**
* Validates an external iCal URL with strict SSRF defenses:
* - HTTPS only (no file://, http://, ftp://, data:, etc.)
* - No embedded credentials
* - Standard port 443 only
* - Blocks localhost, loopback, RFC1918, CGNAT, cloud metadata (169.254.169.254), and IPv6 local addresses
*/
function validateIcalFeedUrl(rawUrl) {
	const trimmed = String(rawUrl ?? "").trim();
	if (!trimmed) return {
		ok: false,
		error: "Вкажіть URL зовнішнього iCal-календаря (.ics)."
	};
	if (trimmed.length > 2048) return {
		ok: false,
		error: "URL календаря занадто довгий (макс. 2048 символів)."
	};
	let parsed;
	try {
		parsed = new URL(trimmed);
	} catch {
		return {
			ok: false,
			error: "Некоректний формат URL. Використовуйте повне HTTPS-посилання."
		};
	}
	if (parsed.protocol !== "https:") return {
		ok: false,
		error: "З міркувань безпеки підтримуються лише захищені посилання HTTPS (https://...)."
	};
	if (parsed.username || parsed.password) return {
		ok: false,
		error: "URL календаря не може містити логін або пароль."
	};
	if (parsed.port && parsed.port !== "443") return {
		ok: false,
		error: "Дозволено лише стандартний HTTPS-порт (443)."
	};
	const hostname = parsed.hostname.toLowerCase();
	if (!hostname || !hostname.includes(".")) return {
		ok: false,
		error: "Вкажіть коректне публічне доменне ім'я календаря."
	};
	if (PRIVATE_HOST_PATTERNS.some((re) => re.test(hostname)) || isPrivateOrLocalIpv6(hostname) || /^\d+$/.test(hostname)) return {
		ok: false,
		error: "Посилання на локальні або внутрішні мережеві адреси заборонені."
	};
	return {
		ok: true,
		normalizedUrl: parsed.toString()
	};
}
function detectIcalSourcePlatform(rawUrl) {
	const lower = String(rawUrl ?? "").toLowerCase();
	if (lower.includes("airbnb.")) return "airbnb";
	if (lower.includes("booking.com")) return "booking";
	return "other";
}
function parseIcsDateValue(rawValue) {
	const m = rawValue.trim().match(/^(\d{4})(\d{2})(\d{2})/);
	if (!m) return null;
	const iso = `${m[1]}-${m[2]}-${m[3]}`;
	return isValidISODate(iso) ? iso : null;
}
function unescapeIcsText(value) {
	return value.replace(/\\n/gi, " ").replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\\\/g, "\\").trim();
}
function escapeIcsText(value) {
	return value.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}
function toIcsDateCompact(iso) {
	return iso.replaceAll("-", "");
}
function formatUtcStamp(date = /* @__PURE__ */ new Date()) {
	return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}
/**
* Parses an RFC 5545 iCalendar (.ics) string into deduplicated date ranges.
* - Unfolds folded lines (CRLF/LF followed by space or tab)
* - Skips STATUS:CANCELLED events
* - Handles DATE and DATE-TIME values
* - Guarantees endDate > startDate (for single-day events without DTEND, uses startDate + 1 day)
*/
function parseIcsEvents(icsText) {
	if (!icsText || typeof icsText !== "string") return [];
	const lines = icsText.replace(/\r\n[ \t]/g, "").replace(/\n[ \t]/g, "").split(/\r?\n/);
	const events = [];
	const seenKeys = /* @__PURE__ */ new Set();
	let inEvent = false;
	let uid = "";
	let dtStart = "";
	let dtEnd = "";
	let summary = "";
	let status = "";
	for (const rawLine of lines) {
		const line = rawLine.trim();
		if (!line) continue;
		if (line.toUpperCase() === "BEGIN:VEVENT") {
			inEvent = true;
			uid = "";
			dtStart = "";
			dtEnd = "";
			summary = "";
			status = "";
			continue;
		}
		if (line.toUpperCase() === "END:VEVENT") {
			if (inEvent) {
				const startIso = parseIcsDateValue(dtStart);
				let endIso = parseIcsDateValue(dtEnd);
				if (startIso) {
					if (!endIso || endIso <= startIso) endIso = addDays(startIso, 1);
					if (status.toUpperCase() !== "CANCELLED") {
						const cleanUid = uid.trim() || `${startIso}_${endIso}`;
						const dedupeKey = `${cleanUid}::${startIso}::${endIso}`;
						if (!seenKeys.has(dedupeKey)) {
							seenKeys.add(dedupeKey);
							events.push({
								uid: cleanUid.slice(0, 180),
								startDate: startIso,
								endDate: endIso,
								summary: unescapeIcsText(summary || "Зайнято (зовнішній календар)").slice(0, 120),
								...status ? { status: status.toUpperCase() } : {}
							});
						}
					}
				}
			}
			inEvent = false;
			continue;
		}
		if (!inEvent) continue;
		const colonIdx = line.indexOf(":");
		if (colonIdx <= 0) continue;
		const rawProp = line.slice(0, colonIdx).toUpperCase();
		const value = line.slice(colonIdx + 1);
		const propName = rawProp.split(";")[0] ?? "";
		if (propName === "UID") uid = value;
		else if (propName === "DTSTART") dtStart = value;
		else if (propName === "DTEND") dtEnd = value;
		else if (propName === "SUMMARY") summary = value;
		else if (propName === "STATUS") status = value;
	}
	return events.sort((a, b) => a.startDate.localeCompare(b.startDate));
}
/** Converts parsed ICS events into normalized IcalCalendarBlock objects for a specific feed. */
function buildBlocksFromIcsEvents(listingId, feedId, sourcePlatform, events, syncedAt = (/* @__PURE__ */ new Date()).toISOString()) {
	return events.map((ev, idx) => ({
		id: `icb-${feedId}-${idx + 1}-${ev.startDate.replaceAll("-", "")}`,
		listingId,
		feedId,
		sourceType: "ical_import",
		sourcePlatform,
		externalUid: ev.uid,
		summary: ev.summary || "Зайнято (зовнішній календар)",
		startDate: ev.startDate,
		endDate: ev.endDate,
		updatedAt: syncedAt
	}));
}
/** Collapses sorted individual ISO dates (e.g. manual host blockedDates) into contiguous [start, end) ranges. */
function collapseIsoDatesToRanges(dates) {
	const uniqueSorted = Array.from(new Set(dates.filter(isValidISODate))).sort();
	if (uniqueSorted.length === 0) return [];
	const ranges = [];
	let rangeStart = uniqueSorted[0];
	let prev = rangeStart;
	for (let i = 1; i < uniqueSorted.length; i += 1) {
		const cur = uniqueSorted[i];
		if (addDays(prev, 1) === cur) prev = cur;
		else {
			ranges.push({
				startDate: rangeStart,
				endDate: addDays(prev, 1)
			});
			rangeStart = cur;
			prev = cur;
		}
	}
	ranges.push({
		startDate: rangeStart,
		endDate: addDays(prev, 1)
	});
	return ranges;
}
/**
* Generates an RFC 5545 iCalendar (.ics) feed for a listing.
* PRIVACY GUARANTEE: NEVER includes guest names, phones, emails, booking totals, or commissions!
* Exports only confirmed/active ROVVELA bookings and manual host blocks with generic summaries.
*/
function buildListingIcsFeed(params) {
	const stamp = formatUtcStamp(params.generatedAt ?? /* @__PURE__ */ new Date());
	const lines = [
		"BEGIN:VCALENDAR",
		"VERSION:2.0",
		"PRODID:-//ROVVELA//Calendar Sync 1.0//UK",
		"CALSCALE:GREGORIAN",
		"METHOD:PUBLISH",
		`X-WR-CALNAME:${escapeIcsText(`ROVVELA — ${params.listing.title || params.listing.id}`)}`
	];
	const activeBookingStatuses = /* @__PURE__ */ new Set([
		"confirmed",
		"checked_in",
		"awaiting_stay_confirmation"
	]);
	const activeBookings = params.bookings.filter((b) => b.listingId === params.listing.id && !b.isTest && activeBookingStatuses.has(b.status) && isValidISODate(b.from) && isValidISODate(b.to) && b.to > b.from).sort((a, b) => a.from.localeCompare(b.from));
	for (const b of activeBookings) lines.push("BEGIN:VEVENT", `UID:rovvela-booking-${b.id}@rovvela.com`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${toIcsDateCompact(b.from)}`, `DTEND;VALUE=DATE:${toIcsDateCompact(b.to)}`, "SUMMARY:ROVVELA — Reserved", "DESCRIPTION:Unavailable dates synced from ROVVELA.", "STATUS:CONFIRMED", "TRANSP:OPAQUE", "END:VEVENT");
	const manualRanges = collapseIsoDatesToRanges(params.listing.blockedDates ?? []);
	for (const range of manualRanges) lines.push("BEGIN:VEVENT", `UID:rovvela-block-${params.listing.id}-${toIcsDateCompact(range.startDate)}-${toIcsDateCompact(range.endDate)}@rovvela.com`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${toIcsDateCompact(range.startDate)}`, `DTEND;VALUE=DATE:${toIcsDateCompact(range.endDate)}`, "SUMMARY:ROVVELA — Blocked", "DESCRIPTION:Host unavailable dates on ROVVELA.", "STATUS:CONFIRMED", "TRANSP:OPAQUE", "END:VEVENT");
	lines.push("END:VCALENDAR");
	return `${lines.join("\r\n")}\r\n`;
}
/** Generates a browser/Node-safe random secret token (48 hex characters) for iCal export URLs. */
function generateIcalExportToken() {
	const bytes = /* @__PURE__ */ new Uint8Array(24);
	if (typeof globalThis.crypto !== "undefined" && typeof globalThis.crypto.getRandomValues === "function") globalThis.crypto.getRandomValues(bytes);
	else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
	return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
/** All 25 Ukrainian regions (stable IDs backward-compatible with existing ROVELA Supabase listings). */
var CANONICAL_UKRAINE_REGIONS = [
	{
		id: "cri",
		code: "UA01000000000013043",
		name: "АР Крим",
		nameRu: "АР Крым",
		lat: 45.2106,
		lng: 34.4178
	},
	{
		id: "vin",
		code: "UA05000000000010236",
		name: "Вінницька",
		nameRu: "Винницкая",
		lat: 48.9773,
		lng: 28.5386
	},
	{
		id: "vol",
		code: "UA07000000000024379",
		name: "Волинська",
		nameRu: "Волынская",
		lat: 51.1282,
		lng: 24.9364
	},
	{
		id: "dni",
		code: "UA12000000000090473",
		name: "Дніпропетровська",
		nameRu: "Днепропетровская",
		lat: 48.3244,
		lng: 35.1656
	},
	{
		id: "don",
		code: "UA14000000000091971",
		name: "Донецька",
		nameRu: "Донецкая",
		lat: 47.9607,
		lng: 37.8344
	},
	{
		id: "zhy",
		code: "UA18000000000041385",
		name: "Житомирська",
		nameRu: "Житомирская",
		lat: 50.6323,
		lng: 28.3329
	},
	{
		id: "zak",
		code: "UA21000000000011690",
		name: "Закарпатська",
		nameRu: "Закарпатская",
		lat: 48.4972,
		lng: 23.0351
	},
	{
		id: "zap",
		code: "UA23000000000064947",
		name: "Запорізька",
		nameRu: "Запорожская",
		lat: 47.1457,
		lng: 35.7376
	},
	{
		id: "if",
		code: "UA26000000000069363",
		name: "Івано-Франківська",
		nameRu: "Ивано-Франковская",
		lat: 48.6359,
		lng: 24.6904
	},
	{
		id: "kyiv",
		code: "UA32000000000030281",
		name: "Київська",
		nameRu: "Киевская",
		lat: 50.3552,
		lng: 31.428
	},
	{
		id: "kir",
		code: "UA35000000000016081",
		name: "Кіровоградська",
		nameRu: "Кировоградская",
		lat: 48.4969,
		lng: 31.8662
	},
	{
		id: "luh",
		code: "UA44000000000018893",
		name: "Луганська",
		nameRu: "Луганская",
		lat: 48.9567,
		lng: 38.8903
	},
	{
		id: "lviv",
		code: "UA46000000000026241",
		name: "Львівська",
		nameRu: "Львовская",
		lat: 49.6842,
		lng: 23.8965
	},
	{
		id: "myk",
		code: "UA48000000000039575",
		name: "Миколаївська",
		nameRu: "Николаевская",
		lat: 47.2883,
		lng: 32.05
	},
	{
		id: "odesa",
		code: "UA51000000000030770",
		name: "Одеська",
		nameRu: "Одесская",
		lat: 46.6433,
		lng: 30.5679
	},
	{
		id: "pol",
		code: "UA53000000000028050",
		name: "Полтавська",
		nameRu: "Полтавская",
		lat: 49.6384,
		lng: 34.076
	},
	{
		id: "riv",
		code: "UA56000000000066151",
		name: "Рівненська",
		nameRu: "Ровенская",
		lat: 50.9772,
		lng: 26.6489
	},
	{
		id: "sum",
		code: "UA59000000000057109",
		name: "Сумська",
		nameRu: "Сумская",
		lat: 51.2385,
		lng: 33.6752
	},
	{
		id: "ter",
		code: "UA61000000000060328",
		name: "Тернопільська",
		nameRu: "Тернопольская",
		lat: 49.3872,
		lng: 25.5233
	},
	{
		id: "kha",
		code: "UA63000000000041885",
		name: "Харківська",
		nameRu: "Харьковская",
		lat: 49.4954,
		lng: 36.663
	},
	{
		id: "khe",
		code: "UA65000000000030969",
		name: "Херсонська",
		nameRu: "Херсонская",
		lat: 46.6784,
		lng: 33.3554
	},
	{
		id: "khm",
		code: "UA68000000000099709",
		name: "Хмельницька",
		nameRu: "Хмельницкая",
		lat: 49.5229,
		lng: 26.9484
	},
	{
		id: "chk",
		code: "UA71000000000010357",
		name: "Черкаська",
		nameRu: "Черкасская",
		lat: 49.3403,
		lng: 31.6103
	},
	{
		id: "chv",
		code: "UA73000000000044923",
		name: "Чернівецька",
		nameRu: "Черновицкая",
		lat: 48.2004,
		lng: 25.7766
	},
	{
		id: "chn",
		code: "UA74000000000025378",
		name: "Чернігівська",
		nameRu: "Черниговская",
		lat: 51.3622,
		lng: 31.8362
	}
];
var CYR_TO_LAT = {
	а: "a",
	б: "b",
	в: "v",
	г: "h",
	ґ: "h",
	д: "d",
	е: "e",
	є: "e",
	ё: "e",
	э: "e",
	ж: "z",
	з: "z",
	и: "i",
	і: "i",
	ї: "i",
	й: "i",
	ы: "i",
	к: "k",
	л: "l",
	м: "m",
	н: "n",
	о: "o",
	п: "p",
	р: "r",
	с: "s",
	т: "t",
	у: "u",
	ф: "f",
	х: "h",
	ц: "c",
	ч: "c",
	ш: "s",
	щ: "sc",
	ю: "u",
	я: "a",
	ь: "",
	ъ: ""
};
/**
* Strips diacritics, apostrophes, punctuation and normalizes whitespace.
*/
function normalizeText(input) {
	return input.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['ʼ’`"«»().,/\\]+/g, " ").replace(/[-–—]+/g, " ").replace(/\s+/g, " ").trim();
}
/**
* Phonetic Cyrillic fold uniting Ukrainian & Russian spellings:
*  - и/і/ї/й/ы -> і
*  - е/є/ё/э -> е
*  - г/ґ -> г
*  - removes ь/ъ and collapses doubled consonants (Одесса -> одеса)
*  - folds Russian -ов/-ев endings to -ів (Татаров -> татарів, Киев -> київ, Львов -> львів)
*  - folds -цк/-ск to -цьк/-ськ equivalent without soft sign
*/
function foldCyrillic(input) {
	return normalizeText(input).replace(/[ьъ]/g, "").replace(/[їийы]/g, "і").replace(/[єёэ]/g, "е").replace(/ґ/g, "г").replace(/([бвгджзклмнпрстфхцчшщ])\1+/g, "$1").replace(/(^|\s)([а-яії]+)ов(?=\s|$)/g, "$1$2ів").replace(/(^|\s)([а-яії]+)ев(?=\s|$)/g, "$1$2ів").replace(/(^|\s)([а-яії]+)іца(?=\s|$)/g, "$1$2іця").replace(/(^|\s)([а-яії]+)іца(?=\s|$)/g, "$1$2іця").replace(/(^|\s)([а-яії]+)ое(?=\s|$)/g, "$1$2е").replace(/(^|\s)([а-яії]+)ая(?=\s|$)/g, "$1$2а").replace(/(^|\s)([а-яії]+)скій(?=\s|$)/g, "$1$2скі").replace(/(^|\s)([а-яії]+)скії(?=\s|$)/g, "$1$2скі");
}
/**
* Canonical ASCII Latin fold so both Ukrainian/Russian Cyrillic and arbitrary Latin
* transliterations ("Kosmach", "Tatariv", "Tatarov", "Bukovel", "Vorokhta", "Kryvorivnia")
* map onto the same phonetic key.
*/
function toLatinFolded(input) {
	const clean = normalizeText(input);
	let out = "";
	for (let i = 0; i < clean.length; i++) {
		const ch = clean[i];
		out += CYR_TO_LAT[ch] ?? ch;
	}
	return out.replace(/shch|sch|szcz/g, "sc").replace(/kh|ch|zh|sh|ts|tz/g, (m) => {
		if (m === "kh") return "h";
		if (m === "ch") return "c";
		if (m === "zh") return "z";
		if (m === "sh") return "s";
		return "c";
	}).replace(/y([aeiuo])/g, "$1").replace(/j([aeiuo])/g, "$1").replace(/i([aeuo])/g, "$1").replace(/y|j/g, "i").replace(/w/g, "v").replace(/g/g, "h").replace(/q/g, "k").replace(/([a-z])\1+/g, "$1").replace(/(^|\s)([a-z]+)[oe]v(?=\s|$)/g, "$1$2iv").replace(/\s+/g, " ").trim();
}
/**
* Fast bounded Damerau-Levenshtein distance (returns maxDist + 1 immediately when exceeded).
*/
function boundedEditDistance(a, b, maxDist) {
	const la = a.length;
	const lb = b.length;
	if (Math.abs(la - lb) > maxDist) return maxDist + 1;
	if (a === b) return 0;
	if (la === 0) return lb <= maxDist ? lb : maxDist + 1;
	if (lb === 0) return la <= maxDist ? la : maxDist + 1;
	const dp = Array.from({ length: la + 1 }, () => new Array(lb + 1).fill(0));
	for (let i = 0; i <= la; i++) dp[i][0] = i;
	for (let j = 0; j <= lb; j++) dp[0][j] = j;
	for (let i = 1; i <= la; i++) {
		let rowMin = maxDist + 1;
		for (let j = 1; j <= lb; j++) {
			const cost = a[i - 1] === b[j - 1] ? 0 : 1;
			let val = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
			if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) val = Math.min(val, dp[i - 2][j - 2] + 1);
			dp[i][j] = val;
			if (val < rowMin) rowMin = val;
		}
		if (rowMin > maxDist) return maxDist + 1;
	}
	return dp[la][lb];
}
/** Exact Haversine distance between two WGS84 coordinates in kilometers. */
function haversineKm(lat1, lng1, lat2, lng2) {
	const toRad = (d) => d * Math.PI / 180;
	const dLat = toRad(lat2 - lat1);
	const dLng = toRad(lng2 - lng1);
	const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
	return 12742 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
function settlementShortType(type) {
	switch (type) {
		case "місто": return "м.";
		case "селище": return "с-ще";
		case "село": return "с.";
		case "курорт": return "курорт";
	}
}
function formatSettlementSubtitle(s) {
	const parts = [];
	if (s.hromada) parts.push(`${s.hromada} громада`);
	if (s.raion) parts.push(`${s.raion} р-н`);
	if (s.regionName) parts.push(s.regionName.startsWith("АР") ? s.regionName : `${s.regionName} обл.`);
	return parts.join(", ");
}
function buildIndex(payload) {
	const settlements = new Array(payload.s.length);
	const indexed = new Array(payload.s.length);
	const byCode = /* @__PURE__ */ new Map();
	for (let i = 0; i < payload.s.length; i++) {
		const t = payload.s[i];
		const reg = payload.regions[t[3]] ?? CANONICAL_UKRAINE_REGIONS[0];
		const raion = payload.raions[t[4]] ?? "";
		const hromada = payload.hromadas[t[5]] ?? "";
		const type = payload.types[t[2]] ?? "село";
		const pop = t[8] ?? 0;
		const aliases = t[9] ? t[9].split(",").map((x) => x.trim()).filter(Boolean) : [];
		const s = {
			code: t[0],
			name: t[1],
			type,
			regionId: reg.id,
			regionName: reg.name,
			raion,
			hromada,
			lat: t[6],
			lng: t[7],
			pop,
			aliases
		};
		settlements[i] = s;
		byCode.set(s.code, s);
		const nameNorm = normalizeText(s.name);
		const nameFold = foldCyrillic(s.name);
		const nameLat = toLatinFolded(s.name);
		const aliasFolds = aliases.map(foldCyrillic);
		const aliasLats = aliases.map(toLatinFolded);
		const metaText = `${hromada} ${raion} ${reg.name} ${reg.nameRu}`;
		const metaFold = foldCyrillic(metaText);
		const metaLat = toLatinFolded(metaText);
		indexed[i] = {
			s,
			nameNorm,
			nameFold,
			nameLat,
			aliasFolds,
			aliasLats,
			metaFold,
			metaLat,
			typeRank: type === "курорт" ? 4 : type === "місто" ? 3 : type === "селище" ? 2 : 1
		};
	}
	const indexedRegions = payload.regions.map((r) => {
		const extra = [
			r.name,
			r.nameRu,
			`${r.name} область`,
			`${r.nameRu} область`
		];
		if (r.id === "zak") extra.push("Закарпаття", "Закарпатье", "Transcarpathia");
		if (r.id === "if") extra.push("Прикарпаття", "Прикарпатье", "Карпати", "Карпаты");
		if (r.id === "cri") extra.push("Крим", "Крым", "Crimea");
		return {
			r,
			folds: extra.map(foldCyrillic),
			lats: extra.map(toLatinFolded)
		};
	});
	return {
		payload,
		stats: payload.stats,
		sources: payload.sources,
		regions: payload.regions,
		settlements,
		byCode,
		indexed,
		indexedRegions
	};
}
var cachedIndex = null;
var loadingPromise = null;
function getLoadedUkraineGeo() {
	return cachedIndex;
}
async function loadUkraineGeoCatalog(requestOrigin) {
	if (cachedIndex) return cachedIndex;
	if (loadingPromise) return loadingPromise;
	loadingPromise = (async () => {
		let payload;
		{
			const [{ readFile }, pathMod] = await Promise.all([import(
				/* @vite-ignore */
				"node:fs/promises"
), import(
				/* @vite-ignore */
				"node:path"
)]);
			const candidates = [
				pathMod.resolve(process.cwd(), "public/data/ua-settlements.json"),
				pathMod.resolve(process.cwd(), ".output/public/data/ua-settlements.json"),
				pathMod.resolve(process.cwd(), ".vercel/output/static/data/ua-settlements.json")
			];
			let raw = null;
			for (const p of candidates) try {
				raw = await readFile(p, "utf8");
				break;
			} catch {}
			if (raw) payload = JSON.parse(raw);
			else {
				const assetPath = resolvePublicAssetUrl("data/ua-settlements.json", "/");
				const fetchOrigins = [requestOrigin, getCanonicalOrigin()].filter((origin) => Boolean(origin && /^https?:\/\//i.test(origin)));
				const uniqueOrigins = Array.from(new Set(fetchOrigins.map((o) => o.replace(/\/+$/, ""))));
				let fetchedPayload = null;
				for (const origin of uniqueOrigins) try {
					const res = await fetch(`${origin}${assetPath}`);
					if (res.ok) {
						fetchedPayload = await res.json();
						break;
					}
				} catch {}
				if (!fetchedPayload) throw new Error("Не вдалося завантажити базу населених пунктів України (ua-settlements.json)");
				payload = fetchedPayload;
			}
		}
		cachedIndex = buildIndex(payload);
		return cachedIndex;
	})().catch((err) => {
		loadingPromise = null;
		throw err;
	});
	return loadingPromise;
}
var POPULAR_CODES = [
	"UA80000000000093317",
	"UA46060250010015970",
	"ROVELA-RESORT-BUKOVEL",
	"UA26100150010017121",
	"UA26080110010075290",
	"UA51100270010076757",
	"UA07060350150085686",
	"UA26020030010070323"
];
function stripAdminNoise(raw) {
	return raw.replace(/(^|\s)(область|обл|район|р-н|громада|тг|місто|селище|село|смт|с-ще|курорт|м|с)(?=\s|$)/gi, " ").replace(/\s+/g, " ").trim();
}
/**
* Searches all ~29,711 settlements + 25 regions of Ukraine with support for:
*  - Ukrainian, Russian, Latin transliteration
*  - Partial prefixes & substrings
*  - Typo tolerance (Damerau-Levenshtein) & diacritic-free input
*  - Multi-word queries combining settlement + hromada / raion / oblast
*/
function searchUkraineLocations(index, rawQuery, options = {}) {
	const limit = Math.max(1, Math.min(50, options.limit ?? 10));
	const disabledSet = new Set(options.disabledRegions ?? []);
	const regionFilter = options.regionId?.trim() || "";
	const includeRegions = options.includeRegions ?? !regionFilter;
	const trimmed = rawQuery.trim();
	if (!trimmed) {
		const defaults = [];
		if (regionFilter) {
			for (const item of index.indexed) {
				if (item.s.regionId !== regionFilter) continue;
				defaults.push({
					kind: "settlement",
					code: item.s.code,
					name: item.s.name,
					subtitle: formatSettlementSubtitle(item.s),
					type: item.s.type,
					regionId: item.s.regionId,
					regionName: item.s.regionName,
					raion: item.s.raion,
					hromada: item.s.hromada,
					lat: item.s.lat,
					lng: item.s.lng,
					score: item.typeRank * 1e4 + Math.min(item.s.pop, 1e5),
					settlement: item.s
				});
			}
			return defaults.sort((a, b) => b.score - a.score).slice(0, limit);
		}
		for (const code of POPULAR_CODES) {
			const s = index.byCode.get(code);
			if (s && !disabledSet.has(s.regionId)) defaults.push({
				kind: "settlement",
				code: s.code,
				name: s.name,
				subtitle: formatSettlementSubtitle(s),
				type: s.type,
				regionId: s.regionId,
				regionName: s.regionName,
				raion: s.raion,
				hromada: s.hromada,
				lat: s.lat,
				lng: s.lng,
				score: 1e3,
				settlement: s
			});
		}
		return defaults.slice(0, limit);
	}
	const qNorm = normalizeText(trimmed);
	const qFold = foldCyrillic(trimmed);
	const qLat = toLatinFolded(trimmed);
	const qClean = stripAdminNoise(qNorm);
	const qCleanFold = foldCyrillic(qClean || qNorm);
	const qCleanLat = toLatinFolded(qClean || qNorm);
	const isLatinQuery = /^[a-z0-9\s'-]+$/i.test(qNorm);
	const tokensFold = qCleanFold.split(" ").filter((t) => t.length >= 2);
	const tokensLat = qCleanLat.split(" ").filter((t) => t.length >= 2);
	const firstFold = tokensFold[0] ?? qCleanFold;
	const firstLat = tokensLat[0] ?? qCleanLat;
	const candidates = [];
	if (includeRegions) for (const ir of index.indexedRegions) {
		if (disabledSet.has(ir.r.id)) continue;
		let score = 0;
		if (!isLatinQuery) {
			if (ir.folds.some((f) => f === qFold || f === qCleanFold)) score = 920;
			else if (ir.folds.some((f) => f.startsWith(qCleanFold))) score = 740;
			else if (qCleanFold.length >= 3 && ir.folds.some((f) => f.includes(qCleanFold))) score = 520;
		}
		if (score === 0) {
			if (ir.lats.some((f) => f === qLat || f === qCleanLat)) score = 900;
			else if (ir.lats.some((f) => f.startsWith(qCleanLat))) score = 710;
			else if (qCleanLat.length >= 3 && ir.lats.some((f) => f.includes(qCleanLat))) score = 490;
		}
		if (score > 0) {
			const label = ir.r.name.startsWith("АР") ? ir.r.name : `${ir.r.name} область`;
			candidates.push({
				kind: "region",
				code: ir.r.code,
				name: label,
				subtitle: "Область · Україна",
				regionId: ir.r.id,
				regionName: ir.r.name,
				raion: "",
				hromada: "",
				lat: ir.r.lat,
				lng: ir.r.lng,
				score
			});
		}
	}
	for (let i = 0; i < index.indexed.length; i++) {
		const item = index.indexed[i];
		if (regionFilter && item.s.regionId !== regionFilter) continue;
		if (disabledSet.has(item.s.regionId)) continue;
		let baseScore = 0;
		if (!isLatinQuery) {
			if (item.nameNorm === qNorm || item.nameNorm === qClean) baseScore = 1e3;
			else if (item.nameFold === qCleanFold || item.aliasFolds.some((a) => a === qCleanFold)) baseScore = 960;
			else if (item.nameFold.startsWith(qCleanFold) || item.aliasFolds.some((a) => a.startsWith(qCleanFold))) baseScore = 820;
			else if (qCleanFold.length >= 2 && (item.nameFold.includes(qCleanFold) || item.aliasFolds.some((a) => a.includes(qCleanFold)))) baseScore = 640;
		}
		if (baseScore === 0 && qCleanLat.length >= 2) {
			if (item.nameLat === qCleanLat || item.aliasLats.some((a) => a === qCleanLat)) baseScore = 940;
			else if (item.nameLat.startsWith(qCleanLat) || item.aliasLats.some((a) => a.startsWith(qCleanLat))) baseScore = 790;
			else if (qCleanLat.length >= 3 && (item.nameLat.includes(qCleanLat) || item.aliasLats.some((a) => a.includes(qCleanLat)))) baseScore = 600;
		}
		if (baseScore === 0 && tokensFold.length >= 2) {
			const combinedFold = `${item.nameFold} ${item.aliasFolds.join(" ")} ${item.metaFold}`;
			const combinedLat = `${item.nameLat} ${item.aliasLats.join(" ")} ${item.metaLat}`;
			const allFoldMatch = !isLatinQuery && tokensFold.every((tok) => combinedFold.includes(tok));
			const allLatMatch = tokensLat.every((tok) => combinedLat.includes(tok));
			if (allFoldMatch || allLatMatch) baseScore = !isLatinQuery && item.nameFold.startsWith(firstFold) || item.nameLat.startsWith(firstLat) ? 880 : 560;
		}
		if (baseScore === 0 && qCleanFold.length >= 3) {
			if (!isLatinQuery && item.metaFold.includes(qCleanFold)) baseScore = 360;
			else if (qCleanLat.length >= 3 && item.metaLat.includes(qCleanLat)) baseScore = 340;
		}
		if (baseScore > 0) {
			const isHromadaCenter = item.s.hromada.length > 0 && item.nameFold.length >= 4 && foldCyrillic(item.s.hromada).startsWith(item.nameFold.slice(0, Math.min(5, item.nameFold.length)));
			const popBonus = Math.min(80, Math.log10(item.s.pop + 1) * 16);
			const rankScore = baseScore + item.typeRank * 18 + (isHromadaCenter ? 32 : 0) + popBonus;
			candidates.push({
				kind: "settlement",
				code: item.s.code,
				name: item.s.name,
				subtitle: formatSettlementSubtitle(item.s),
				type: item.s.type,
				regionId: item.s.regionId,
				regionName: item.s.regionName,
				raion: item.s.raion,
				hromada: item.s.hromada,
				lat: item.s.lat,
				lng: item.s.lng,
				score: rankScore,
				settlement: item.s
			});
		}
	}
	const queryKey = isLatinQuery ? firstLat : firstFold;
	if (candidates.filter((c) => c.score >= 600).length < 4 && queryKey.length >= 4) {
		const maxDist = queryKey.length >= 7 ? 2 : 1;
		const seen = new Set(candidates.map((c) => c.code));
		for (let i = 0; i < index.indexed.length; i++) {
			const item = index.indexed[i];
			if (seen.has(item.s.code)) continue;
			if (regionFilter && item.s.regionId !== regionFilter) continue;
			if (disabledSet.has(item.s.regionId)) continue;
			const target = isLatinQuery ? item.nameLat : item.nameFold;
			if (Math.abs(target.length - queryKey.length) > maxDist) continue;
			if (target[0] !== queryKey[0] && target[1] !== queryKey[1] && target[0] !== queryKey[1]) continue;
			const d = boundedEditDistance(queryKey, target, maxDist);
			if (d <= maxDist) {
				const isHromadaCenter = item.s.hromada.length > 0 && item.nameFold.length >= 4 && foldCyrillic(item.s.hromada).startsWith(item.nameFold.slice(0, Math.min(5, item.nameFold.length)));
				const popBonus = Math.min(60, Math.log10(item.s.pop + 1) * 12);
				const fuzzyScore = (d === 1 ? 520 : 410) + item.typeRank * 15 + (isHromadaCenter ? 25 : 0) + popBonus;
				candidates.push({
					kind: "settlement",
					code: item.s.code,
					name: item.s.name,
					subtitle: formatSettlementSubtitle(item.s),
					type: item.s.type,
					regionId: item.s.regionId,
					regionName: item.s.regionName,
					raion: item.s.raion,
					hromada: item.s.hromada,
					lat: item.s.lat,
					lng: item.s.lng,
					score: fuzzyScore,
					settlement: item.s
				});
			}
		}
	}
	candidates.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "uk"));
	return candidates.slice(0, limit);
}
/**
* Finds nearest settlements to given coordinates within `radiusKm` using a fast bounding-box pre-filter.
*/
function findNearbySettlements(index, lat, lng, options = {}) {
	const radiusKm = Math.max(1, Math.min(150, options.radiusKm ?? 25));
	const limit = Math.max(1, Math.min(30, options.limit ?? 8));
	const disabledSet = new Set(options.disabledRegions ?? []);
	const latDelta = radiusKm / 110.5;
	const lngDelta = radiusKm / (111.32 * Math.max(.2, Math.cos(lat * Math.PI / 180)));
	const hits = [];
	for (let i = 0; i < index.settlements.length; i++) {
		const s = index.settlements[i];
		if (s.code === options.excludeCode) continue;
		if (disabledSet.has(s.regionId)) continue;
		if (Math.abs(s.lat - lat) > latDelta || Math.abs(s.lng - lng) > lngDelta) continue;
		const d = haversineKm(lat, lng, s.lat, s.lng);
		if (d <= radiusKm) hits.push({
			settlement: s,
			distanceKm: Number(d.toFixed(1))
		});
	}
	hits.sort((a, b) => a.distanceKm - b.distanceKm || b.settlement.pop - a.settlement.pop);
	return hits.slice(0, limit);
}
/**
* Finds the single nearest Ukrainian settlement to the given WGS84 coordinates.
* Used by user geolocation to automatically fill the nearest city/town/village into the search bar.
*/
function findNearestSettlement(index, lat, lng, options = {}) {
	const maxRadiusKm = Math.max(5, Math.min(400, options.maxRadiusKm ?? 120));
	const disabledSet = new Set(options.disabledRegions ?? []);
	const latDelta = maxRadiusKm / 110.5;
	const lngDelta = maxRadiusKm / (111.32 * Math.max(.2, Math.cos(lat * Math.PI / 180)));
	let best = null;
	let bestDist = Infinity;
	for (let i = 0; i < index.settlements.length; i++) {
		const s = index.settlements[i];
		if (disabledSet.has(s.regionId)) continue;
		if (Math.abs(s.lat - lat) > latDelta || Math.abs(s.lng - lng) > lngDelta) continue;
		const d = haversineKm(lat, lng, s.lat, s.lng);
		if (d > maxRadiusKm) continue;
		if (d < bestDist - .3 || Math.abs(d - bestDist) <= .3 && best && s.pop > best.pop) {
			best = s;
			bestDist = d;
		}
	}
	return best ? {
		settlement: best,
		distanceKm: Number(bestDist.toFixed(1))
	} : null;
}
/**
* Resolves a KATOTTG code or free-text query into a focused geographic target for the TRAVEL map & filter.
*/
function resolveLocationTarget(index, params) {
	const code = params.geoCode?.trim();
	if (code) {
		const s = index.byCode.get(code);
		if (s) return {
			kind: "settlement",
			code: s.code,
			name: s.name,
			subtitle: formatSettlementSubtitle(s),
			type: s.type,
			regionId: s.regionId,
			regionName: s.regionName,
			raion: s.raion,
			hromada: s.hromada,
			lat: s.lat,
			lng: s.lng,
			score: 1e3,
			settlement: s
		};
		const r = index.regions.find((x) => x.code === code || x.id === code);
		if (r) return {
			kind: "region",
			code: r.code,
			name: r.name.startsWith("АР") ? r.name : `${r.name} область`,
			subtitle: "Область · Україна",
			regionId: r.id,
			regionName: r.name,
			raion: "",
			hromada: "",
			lat: r.lat,
			lng: r.lng,
			score: 950
		};
	}
	const q = params.query?.trim();
	if (!q) return null;
	const top = searchUkraineLocations(index, q, {
		limit: 1,
		includeRegions: true,
		disabledRegions: params.disabledRegions
	})[0];
	return top && top.score >= 410 ? top : null;
}
/** Recommended default search radius in km for a given settlement type. */
function defaultRadiusForSettlement(type) {
	if (type === "місто") return 25;
	if (type === "курорт") return 15;
	if (type === "селище") return 18;
	return 15;
}
/** Recommended Leaflet zoom level for a selected location target. */
function defaultZoomForTarget(target) {
	if (target.kind === "region") return 8.25;
	if (target.type === "місто") return 11;
	if (target.type === "курорт") return 12.25;
	return 12;
}
var cachedSql = null;
function getDbUrl() {
	if (process.env["VITEST"] === "true" && process.env["ROVVELA_ALLOW_TEST_PG"] !== "true") return "";
	return process.env["SUPABASE_DB_URL"]?.trim() ?? "";
}
function isPgAdminConfigured() {
	return Boolean(getDbUrl());
}
/**
* Strictly server-side PostgreSQL client using SUPABASE_DB_URL.
* NEVER import this module from browser/client code.
*/
function getPgAdmin() {
	const url = getDbUrl();
	if (!url) return null;
	if (!cachedSql) cachedSql = src_default(url, {
		ssl: "require",
		max: 5,
		idle_timeout: 20,
		connect_timeout: 10,
		prepare: false
	});
	return cachedSql;
}
var DEFAULT_PLATFORM_MODE_FLAGS = {
	showDemoListings: false,
	testModeEnabled: true,
	livePaymentsEnabled: false
};
async function getPlatformModeFlags() {
	const sql = getPgAdmin();
	if (!sql) return DEFAULT_PLATFORM_MODE_FLAGS;
	try {
		const row = (await sql`
      select show_demo_listings, test_mode_enabled, live_payments_enabled
      from public.platform_settings
      where id = ${"platform"}
      limit 1
    `)[0];
		if (!row) return DEFAULT_PLATFORM_MODE_FLAGS;
		return {
			showDemoListings: false,
			testModeEnabled: row.test_mode_enabled !== false,
			livePaymentsEnabled: row.live_payments_enabled === true
		};
	} catch {
		return DEFAULT_PLATFORM_MODE_FLAGS;
	}
}
var adminClient = null;
var cachedConfigKey = "";
function isStaleLovableUrl(url) {
	return /\.lovable\.cloud(?:\/|$)/i.test(url);
}
function normalizeServerSupabaseUrl(raw) {
	if (!raw) return "";
	const cleaned = raw.trim().replace(/^['"`]+|['"`]+$/g, "").trim();
	if (!cleaned || isStaleLovableUrl(cleaned)) return "";
	try {
		const parsed = new URL(cleaned);
		if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "";
		if (!parsed.hostname || isStaleLovableUrl(parsed.hostname)) return "";
		return parsed.origin;
	} catch {
		return "";
	}
}
function normalizeServerKey(raw) {
	if (!raw) return "";
	return raw.trim().replace(/^['"`]+|['"`]+$/g, "").trim();
}
function getSupabaseServerUrl() {
	const viteUrl = normalizeServerSupabaseUrl(process.env["VITE_SUPABASE_URL"]);
	if (viteUrl) return viteUrl;
	const srvUrl = normalizeServerSupabaseUrl(process.env["SUPABASE_URL"]);
	if (srvUrl) return srvUrl;
	return "";
}
function getPublicSupabaseRuntimeConfig() {
	const supabaseUrl = getSupabaseServerUrl();
	const viteKey = normalizeServerKey(process.env["VITE_SUPABASE_PUBLISHABLE_KEY"]);
	const viteAnon = normalizeServerKey(process.env["VITE_SUPABASE_ANON_KEY"]);
	const srvKey = normalizeServerKey(process.env["SUPABASE_PUBLISHABLE_KEY"]);
	const candidate = viteKey || viteAnon || srvKey;
	return {
		supabaseUrl,
		supabasePublishableKey: /^sb_secret_/i.test(candidate) ? "" : candidate
	};
}
function getSupabaseServiceRoleKey() {
	return process.env["SUPABASE_SERVICE_ROLE_KEY"]?.trim() || "";
}
function isSupabaseServerConfigured() {
	const url = getSupabaseServerUrl();
	const key = getSupabaseServiceRoleKey();
	return Boolean(url && key && /^https?:\/\//i.test(url));
}
/**
* Server-only Supabase admin client using SUPABASE_SERVICE_ROLE_KEY.
* Must NEVER be imported in browser bundles.
*/
function getSupabaseAdmin() {
	if (typeof window !== "undefined") throw new Error("getSupabaseAdmin() must only run on the server");
	const url = getSupabaseServerUrl();
	const key = getSupabaseServiceRoleKey();
	if (!url || !key || !/^https?:\/\//i.test(url)) return null;
	const cfgKey = `${url}::${key.slice(0, 12)}`;
	if (!adminClient || cachedConfigKey !== cfgKey) {
		adminClient = createClient(url, key, { auth: {
			persistSession: false,
			autoRefreshToken: false,
			detectSessionInUrl: false
		} });
		cachedConfigKey = cfgKey;
	}
	return adminClient;
}
var HOME_AMENITIES = [
	"wifi",
	"parking",
	"kitchen",
	"heating",
	"ac",
	"washer",
	"tv",
	"workspace",
	"pool",
	"sauna",
	"bbq",
	"terrace",
	"fireplace",
	"meals",
	"pets",
	"accessible",
	"kids"
];
var NATURE_AMENITIES = [
	"wifi",
	"parking",
	"heating",
	"shower",
	"toilet",
	"bbq",
	"terrace",
	"firepit",
	"meals",
	"pets",
	"electricity",
	"water",
	"lake",
	"kids"
];
var CAMP_AMENITIES = [
	"parking",
	"shower",
	"toilet",
	"electricity",
	"water",
	"firepit",
	"bbq",
	"wifi",
	"shop",
	"lake",
	"pets",
	"security",
	"accessible"
];
var VEHICLE_AMENITIES = [
	"kitchen",
	"heating",
	"ac",
	"shower",
	"toilet",
	"fridge",
	"solar",
	"bikerack",
	"awning",
	"pets",
	"insurance",
	"wifi"
];
var CATEGORIES = [
	{
		id: "apartment",
		label: "Квартира",
		plural: "Квартири",
		hint: "Окреме житло в багатоквартирному будинку",
		unit: "за ніч",
		fields: [
			"sleeps",
			"bedrooms",
			"beds",
			"bathrooms"
		],
		sleepsLabel: "Спальних місць",
		amenities: HOME_AMENITIES.filter((a) => ![
			"pool",
			"sauna",
			"bbq",
			"fireplace"
		].includes(a)).concat("elevator", "balcony"),
		features: [
			"Історичний центр",
			"Вид на місто",
			"Поруч метро",
			"Самостійне заселення",
			"Тихий двір"
		]
	},
	{
		id: "house",
		label: "Будинок",
		plural: "Будинки",
		hint: "Будинок цілком, із подвір'ям або садом",
		unit: "за ніч",
		fields: [
			"sleeps",
			"bedrooms",
			"beds",
			"bathrooms"
		],
		sleepsLabel: "Спальних місць",
		amenities: HOME_AMENITIES,
		features: [
			"Власний сад",
			"Біля води",
			"Автентичний інтер'єр",
			"Закрита територія",
			"Підходить для компаній"
		]
	},
	{
		id: "cottage",
		label: "Котедж",
		plural: "Котеджі",
		hint: "Котедж або шале для відпочинку",
		unit: "за ніч",
		fields: [
			"sleeps",
			"bedrooms",
			"beds",
			"bathrooms"
		],
		sleepsLabel: "Спальних місць",
		amenities: HOME_AMENITIES.concat("hottub"),
		features: [
			"Вид на гори",
			"Поруч підйомник",
			"Панорамні вікна",
			"Чан на території",
			"Закрита територія"
		]
	},
	{
		id: "guesthouse",
		label: "Гостьовий будинок",
		plural: "Гостьові будинки",
		hint: "Кімнати в садибі з господарями поруч",
		unit: "за ніч",
		fields: [
			"sleeps",
			"bedrooms",
			"beds",
			"bathrooms"
		],
		sleepsLabel: "Спальних місць",
		amenities: HOME_AMENITIES,
		features: [
			"Домашня кухня",
			"Господарі поруч",
			"Екскурсії від господарів",
			"Спільна вітальня",
			"Власна ферма"
		]
	},
	{
		id: "glamping",
		label: "Глемпінг",
		plural: "Глемпінги",
		hint: "Купол, сафарі-намет або будиночок на природі",
		unit: "за ніч",
		fields: [
			"sleeps",
			"beds",
			"bathrooms"
		],
		sleepsLabel: "Спальних місць",
		amenities: NATURE_AMENITIES.concat("hottub", "ac"),
		features: [
			"Прозорий купол",
			"Вид на гори",
			"Біля води",
			"Усамітнення",
			"Зоряне небо"
		]
	},
	{
		id: "camping",
		label: "Кемпінг",
		plural: "Кемпінги",
		hint: "Облаштована територія з кількома місцями",
		unit: "за місце / ніч",
		fields: ["sleeps"],
		sleepsLabel: "Кількість місць на території",
		amenities: CAMP_AMENITIES,
		features: [
			"Берег озера",
			"Сосновий ліс",
			"Прокат спорядження",
			"Місця для автодомів",
			"Дитячий майданчик"
		]
	},
	{
		id: "tent",
		label: "Місце для намету",
		plural: "Місця для наметів",
		hint: "Окрема ділянка для власного намету",
		unit: "за місце / ніч",
		fields: ["sleeps"],
		sleepsLabel: "Скільки наметів уміщується",
		amenities: CAMP_AMENITIES.filter((a) => !["shop", "security"].includes(a)),
		features: [
			"Вид на гори",
			"Берег річки",
			"Дика природа",
			"Під'їзд авто",
			"Рівна ділянка"
		]
	},
	{
		id: "motorhome",
		label: "Автодім",
		plural: "Автодоми",
		hint: "Оренда автодому для подорожі",
		unit: "за добу",
		fields: ["sleeps", "beds"],
		sleepsLabel: "Спальних місць",
		amenities: VEHICLE_AMENITIES,
		features: [
			"Автоматична коробка",
			"Категорія B",
			"Без обмеження пробігу",
			"Доставка до клієнта",
			"Повне спорядження"
		]
	},
	{
		id: "caravan",
		label: "Караван",
		plural: "Каравани",
		hint: "Причіп-дача, стаціонарний або в оренду",
		unit: "за ніч",
		fields: ["sleeps", "beds"],
		sleepsLabel: "Спальних місць",
		amenities: VEHICLE_AMENITIES.filter((a) => a !== "insurance").concat("parking", "bbq"),
		features: [
			"Стаціонарно на ділянці",
			"Можна буксирувати",
			"Біля води",
			"Ретро-стиль",
			"Маркіза та меблі"
		]
	},
	{
		id: "rvpark",
		label: "Стоянка для автодому",
		plural: "Стоянки для автодомів",
		hint: "Майданчик із підключенням для кемперів",
		unit: "за місце / ніч",
		fields: ["sleeps"],
		sleepsLabel: "Кількість майданчиків",
		amenities: [
			"electricity",
			"water",
			"greywater",
			"chemtoilet",
			"shower",
			"toilet",
			"wifi",
			"security",
			"shop",
			"bbq",
			"pets",
			"accessible"
		],
		features: [
			"Довжина до 8 м",
			"Тверде покриття",
			"Цілодобовий заїзд",
			"Поруч траса",
			"Тінь від дерев"
		]
	}
];
var CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
var AMENITY_LABELS = {
	wifi: "Wi-Fi",
	parking: "Парковка",
	kitchen: "Кухня",
	heating: "Опалення",
	ac: "Кондиціонер",
	washer: "Пральна машина",
	tv: "Телевізор",
	workspace: "Робоче місце",
	pool: "Басейн",
	sauna: "Сауна",
	bbq: "Мангал",
	terrace: "Тераса",
	fireplace: "Камін",
	meals: "Харчування",
	pets: "Можна з тваринами",
	accessible: "Доступність для маломобільних",
	kids: "Зручності для дітей",
	elevator: "Ліфт",
	balcony: "Балкон",
	hottub: "Чан / джакузі",
	shower: "Душ",
	toilet: "Туалет",
	firepit: "Місце для вогнища",
	electricity: "Електрика 220 В",
	water: "Питна вода",
	lake: "Вихід до води",
	shop: "Магазин поруч",
	security: "Охорона",
	fridge: "Холодильник",
	solar: "Сонячні панелі",
	bikerack: "Кріплення для велосипедів",
	awning: "Маркіза",
	insurance: "Страхування включено",
	greywater: "Злив сірої води",
	chemtoilet: "Злив біотуалета"
};
var STATUS_LABELS = {
	demo: "Демо-вітрина",
	draft: "Чернетка",
	pending: "Очікує перевірки",
	moderation: "На модерації",
	approved: "Схвалено",
	published: "Опубліковано",
	needs_fixes: "Потрібні виправлення",
	rejected: "Відхилено",
	paused: "Призупинено",
	blocked: "Заблоковано",
	archived: "В архіві",
	deleted: "Видалено"
};
var DIRECT_PAYMENT_METHODS = [
	{
		id: "cash",
		label: "Готівкою власнику при заселенні"
	},
	{
		id: "card_to_owner",
		label: "Переказ на картку / рахунок власника"
	},
	{
		id: "other_agreed",
		label: "Інший спосіб за домовленістю з власником"
	}
];
var DIRECT_PAYMENT_METHOD_LABELS = {
	cash: "Готівкою при заселенні",
	card_to_owner: "На картку / рахунок власника",
	other_agreed: "За домовленістю з власником"
};
var HOST_PAYMENT_STATUS_LABELS = {
	awaiting_onsite: "Очікується оплата на місці",
	owner_confirmed: "Отримано (підтвердив власник)",
	unconfirmed: "Не підтверджено власником",
	disputed: "Оплата оскаржується (спір)"
};
var CANCELLATION = {
	flexible: {
		label: "Гнучкі",
		text: "Безкоштовне скасування за 24 години до заїзду. Оплата проживання здійснюється безпосередньо власнику при заселенні."
	},
	moderate: {
		label: "Помірні",
		text: "Безкоштовне скасування за 5 днів до заїзду. Пізніше скасування або незаїзд регулюються правилами власника."
	},
	strict: {
		label: "Суворі",
		text: "Безкоштовне скасування за 14 днів до заїзду. Пізніше скасування або незаїзд фіксуються відповідно до правил об'єкта."
	}
};
/** Ids of the demo accounts each role signs in as. */
var DEMO_ACCOUNT = {
	traveler: "t-1",
	host: "h-1",
	admin: "a-1"
};
/** Everything that still has to be filled before a listing can be published (9-step wizard). */
function validateForm(form, settings) {
	const issues = [];
	const add = (step, text) => issues.push({
		step,
		text
	});
	if (!form.category) add(1, "Оберіть тип об'єкта");
	const def = form.category ? CATEGORY_MAP[form.category] : null;
	if (form.title.trim().length < 5) add(1, "Вкажіть назву (щонайменше 5 символів)");
	if (form.guests < 1) add(1, "Вкажіть кількість гостей");
	if (def?.fields.includes("bedrooms") && form.bedrooms < 1) add(1, "Вкажіть кількість спалень");
	if (!form.region) add(2, "Оберіть область");
	if (!form.city.trim()) add(2, "Вкажіть населений пункт");
	if (!form.address.trim()) add(2, "Вкажіть адресу");
	if (!form.lat || !form.lng) add(2, "Поставте точку на карті");
	if (form.photos.length < settings.minPhotos) add(3, `Додайте щонайменше ${settings.minPhotos} фото (зараз ${form.photos.length})`);
	if (form.photos.length > settings.maxPhotos) add(3, `Максимум ${settings.maxPhotos} фото`);
	if (form.amenities.length < 1) add(4, "Позначте хоча б одну зручність");
	if (form.description.trim().length < settings.minDescription) add(5, `Додайте опис (щонайменше ${settings.minDescription} символів)`);
	if (form.minNights < 1) add(6, "Мінімальний термін — щонайменше 1 ніч");
	if (!form.checkIn || !form.checkOut) add(6, "Вкажіть час заїзду та виїзду");
	if (form.price <= 0) add(7, "Вкажіть ціну");
	if (form.includedGuests < 1) add(7, "Вкажіть, скільки гостей включено в ціну");
	if (form.includedGuests > form.guests) add(7, "Гостей у ціні не може бути більше місткості об'єкта");
	if (form.extraGuestFee < 0 || form.deposit < 0) add(7, "Доплата та застава не можуть бути від'ємними");
	if (form.seasonal.some((s) => !s.from || !s.to || s.to < s.from || s.price <= 0)) add(7, "Перевірте дати та ціни сезонів");
	return issues;
}
var EXTERNAL_URL_RE = /(?:https?:\/\/|www\.|t\.me\/|telegram\.me\/|bit\.ly\/|tinyurl\.com\/|wa\.me\/)/i;
var OFF_PLATFORM_SCAM_RE = /(?:передоплат\w*\s+на\s+карт|оплат\w*\s+на\s+карт|на\s+карт[ку]\s+(?:приват|моно|напряму)|без\s+комісії\s+на\s+карт|пишіть\s+у?\s*(?:телеграм|telegram|viber|вайбер|whatsapp|ватсап)|telegram\s*[:@]|viber\s*[:@]|whatsapp\s*[:@]|usdt|біткоїн|биткоин|crypto\b|крипт[ао]|казино|casino)/i;
var DIRECT_PHONE_RE = /(?:\+?38\s*0\d{2}|\b0[3-9]\d)[\s().-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}\b/;
var DIRECT_EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
var REPEATED_CHARS_RE = /(.)\1{6,}/u;
var PLACEHOLDER_SPAM_RE = /\b(?:lorem\s+ipsum|qwerty|asdfgh|zxcvbn|фейк|скам|scam|шахрай)\b/i;
function isValidPhotoUrl(url) {
	const trimmed = url.trim();
	return trimmed.startsWith("https://") || trimmed.startsWith("http://") || trimmed.startsWith("/") || trimmed.startsWith("data:image/");
}
function uppercaseRatio(text) {
	const letters = text.match(/\p{L}/gu);
	if (!letters || letters.length === 0) return 0;
	return letters.filter((ch) => ch === ch.toUpperCase() && ch !== ch.toLowerCase()).length / letters.length;
}
function isPriceSuspicious(price, currency) {
	if (currency === "UAH") return price < 100 || price > 25e4;
	return price < 3 || price > 1e4;
}
/**
* Automated safety and anti-fraud checks before auto-publishing a listing.
* Normal valid listings pass cleanly and publish immediately; suspicious listings
* are routed to manual review ("moderation") with clear reasons.
*/
function evaluateListingSafety(form, settings, options) {
	const reasons = [];
	const title = form.title.trim();
	const description = form.description.trim();
	const combined = `${title}\n${description}`;
	if (EXTERNAL_URL_RE.test(combined)) reasons.push("Виявлено зовнішні посилання в назві або описі");
	if (OFF_PLATFORM_SCAM_RE.test(combined)) reasons.push("Виявлено ознаки обходу платформи або підозрілі фінансові пропозиції");
	if (DIRECT_PHONE_RE.test(combined) || DIRECT_EMAIL_RE.test(combined)) reasons.push("Вказано прямі контакти (телефон або email) у тексті оголошення");
	if (isPriceSuspicious(form.price, form.currency)) reasons.push("Підозріла ціна за ніч (занадто низька або аномально висока)");
	else if (form.seasonal.some((s) => isPriceSuspicious(s.price, form.currency))) reasons.push("Підозріла сезонна ціна (поза реалістичним діапазоном)");
	if (REPEATED_CHARS_RE.test(combined) || PLACEHOLDER_SPAM_RE.test(combined)) reasons.push("Текст оголошення схожий на спам або шаблон-заглушку");
	else {
		if (title.length >= 12 && uppercaseRatio(title) > .8) reasons.push("Назва написана переважно ВЕЛИКИМИ ЛІТЕРАМИ");
		if (description.length >= 30 && uppercaseRatio(description) > .75) reasons.push("Опис написаний переважно ВЕЛИКИМИ ЛІТЕРАМИ");
		const words = description.toLowerCase().match(/\p{L}{2,}/gu) ?? [];
		if (words.length >= 10) {
			if (new Set(words).size / words.length < .28) reasons.push("Опис містить занадто багато повторів однакових слів");
		}
	}
	if (form.country.trim().toLowerCase() === "україна" && (form.lat < 44 || form.lat > 52.5 || form.lng < 22 || form.lng > 40.5)) reasons.push("Координати на карті виходять за межі України");
	const normalizedPhotos = form.photos.map((p) => p.trim()).filter(Boolean);
	if (normalizedPhotos.some((p) => !isValidPhotoUrl(p))) reasons.push("Некоректний формат посилання на фотографію");
	if (new Set(normalizedPhotos).size < normalizedPhotos.length) reasons.push("Виявлено дубльовані фотографії в оголошенні");
	if (options?.existingListings?.length) {
		const norm = (v) => v.trim().toLowerCase().replace(/\s+/g, " ");
		const targetTitle = norm(title);
		const targetCity = norm(form.city);
		const targetAddress = norm(form.address);
		if (options.existingListings.some((l) => l.id !== options.editingListingId && l.status !== "rejected" && norm(l.title) === targetTitle && norm(l.city) === targetCity && norm(l.address) === targetAddress)) reasons.push("Знайдено дублікат уже існуючого оголошення за цією адресою");
	}
	if (reasons.length > 0) return {
		passed: false,
		status: "moderation",
		riskLevel: reasons.length >= 2 ? "high" : "medium",
		reasons
	};
	if (settings.premoderation === true) return {
		passed: true,
		status: "moderation",
		riskLevel: "low",
		reasons: []
	};
	return {
		passed: true,
		status: "published",
		riskLevel: "low",
		reasons: []
	};
}
/** Returns true when a listing has been soft-deleted or marked deleted and must never be shown. */
function isListingDeleted(l) {
	return l.status === "deleted" || Boolean(l.deletedAt);
}
/** Only published listings of enabled categories and regions are shown to travellers. */
function isVisibleToTravelers(l, disabledCategories, disabledRegions, showDemoListings = false, allowTestListings = false) {
	if (isListingDeleted(l)) return false;
	if (l.isTest && !allowTestListings) return false;
	if (!(l.status === "published" || l.status === "demo" && showDemoListings)) return false;
	if (l.isDemo && !showDemoListings) return false;
	return !disabledCategories.includes(l.category) && !disabledRegions.includes(l.region);
}
var DECISIONS = {
	approve: {
		status: "published",
		action: "Схвалено до публікації",
		label: "Схвалити",
		needsReason: false
	},
	reject: {
		status: "rejected",
		action: "Відхилено",
		label: "Відхилити",
		needsReason: true
	},
	fixes: {
		status: "needs_fixes",
		action: "Запитано виправлення",
		label: "Запросити виправлення",
		needsReason: true
	},
	pause: {
		status: "paused",
		action: "Публікацію призупинено",
		label: "Призупинити публікацію",
		needsReason: true
	},
	block: {
		status: "blocked",
		action: "Об'єкт заблоковано",
		label: "Заблокувати",
		needsReason: true
	},
	restore: {
		status: "published",
		action: "Публікацію відновлено",
		label: "Відновити публікацію",
		needsReason: false
	}
};
/**
* Deterministically selects the authoritative profile row when matching by `auth_user_id` or `id`:
* active admin rows take priority first, then exact `auth_user_id` match, then `id` match.
*/
function pickBestProfileRow(rows, uid) {
	if (!rows.length) return null;
	return [...rows].sort((a, b) => {
		const aAdmin = a.role === "admin" && a.status !== "blocked" ? 0 : 1;
		const bAdmin = b.role === "admin" && b.status !== "blocked" ? 0 : 1;
		if (aAdmin !== bAdmin) return aAdmin - bAdmin;
		const aUid = a.auth_user_id === uid ? 0 : 1;
		const bUid = b.auth_user_id === uid ? 0 : 1;
		if (aUid !== bUid) return aUid - bUid;
		return (a.id === uid ? 0 : 1) - (b.id === uid ? 0 : 1);
	})[0] ?? null;
}
var testVerifierOverride = null;
function extractBearerToken(request) {
	const header = request.headers.get("authorization") ?? "";
	return /^Bearer\s+(.+)$/i.exec(header.trim())?.[1]?.trim() ?? "";
}
function normalizeResolvedProfile(row) {
	const rawRole = typeof row?.role === "string" ? row.role : "traveler";
	const role = rawRole === "admin" || rawRole === "host" ? rawRole : "traveler";
	return {
		role,
		status: typeof row?.status === "string" ? row.status : "active",
		isTester: Boolean(row?.is_tester),
		canHost: Boolean(row?.can_host) || role === "host" || role === "admin"
	};
}
async function resolveProfileViaRestWithUserJwt(uid, accessToken) {
	const { supabaseUrl, supabasePublishableKey } = getPublicSupabaseRuntimeConfig();
	if (!supabaseUrl || !supabasePublishableKey || !accessToken) return null;
	const base = supabaseUrl.replace(/\/+$/, "");
	const safeUid = encodeURIComponent(uid);
	const filter = `(auth_user_id.eq.${safeUid},id.eq.${safeUid})`;
	const headers = {
		apikey: supabasePublishableKey,
		authorization: `Bearer ${accessToken}`,
		accept: "application/json"
	};
	try {
		let resp = await fetch(`${base}/rest/v1/profiles?select=id,auth_user_id,role,status,is_tester,can_host&or=${filter}&limit=5`, {
			headers,
			cache: "no-store"
		});
		if (!resp.ok && resp.status === 400) resp = await fetch(`${base}/rest/v1/profiles?select=id,auth_user_id,role,status,is_tester&or=${filter}&limit=5`, {
			headers,
			cache: "no-store"
		});
		if (!resp.ok) return null;
		const payload = await resp.json();
		return pickBestProfileRow(Array.isArray(payload) ? payload : [], uid);
	} catch {
		return null;
	}
}
async function resolveProfileRole(uid, accessToken) {
	const admin = getSupabaseAdmin();
	if (admin) {
		const initial = await admin.from("profiles").select("id, auth_user_id, role, status, is_tester, can_host").or(`auth_user_id.eq.${uid},id.eq.${uid}`).limit(5);
		let rows = initial.data ?? [];
		if (initial.error && /column|schema cache/i.test(initial.error.message)) rows = (await admin.from("profiles").select("id, auth_user_id, role, status, is_tester").or(`auth_user_id.eq.${uid},id.eq.${uid}`).limit(5)).data ?? [];
		const picked = pickBestProfileRow(rows, uid);
		if (picked) return normalizeResolvedProfile(picked);
	}
	const sql = getPgAdmin();
	if (sql) try {
		const picked = pickBestProfileRow(await sql`
        select id, auth_user_id::text as auth_user_id, role, status, is_tester
        from public.profiles
        where auth_user_id = ${uid}::uuid or id = ${uid}::text
        limit 5
      `, uid);
		if (picked) return normalizeResolvedProfile(picked);
	} catch {}
	const restRow = await resolveProfileViaRestWithUserJwt(uid, accessToken);
	if (restRow) return normalizeResolvedProfile(restRow);
	return {
		role: "traveler",
		status: "active",
		isTester: false,
		canHost: false
	};
}
/**
* Verifies a Supabase Auth JWT Bearer token on the server.
* Admin and tester privileges are verified strictly against public.profiles (never trusted from client input).
*/
async function verifySupabaseToken(token) {
	if (!token) return null;
	if (testVerifierOverride) return testVerifierOverride(token);
	const admin = getSupabaseAdmin();
	let uid = "";
	let email = "";
	let emailVerified = false;
	if (admin) {
		const { data, error } = await admin.auth.getUser(token);
		if (error || !data.user) return null;
		uid = data.user.id;
		email = data.user.email ?? "";
		const provider = String(data.user.app_metadata?.["provider"] ?? "").toLowerCase();
		const isOAuth = provider === "google" || provider === "apple" || provider === "facebook";
		emailVerified = Boolean(data.user.email_confirmed_at || data.user.confirmed_at || isOAuth);
	} else {
		const { supabaseUrl: url, supabasePublishableKey: apiKey } = getPublicSupabaseRuntimeConfig();
		if (!url || !apiKey) return null;
		try {
			const resp = await fetch(`${url.replace(/\/+$/, "")}/auth/v1/user`, {
				headers: {
					apikey: apiKey,
					authorization: `Bearer ${token}`
				},
				cache: "no-store"
			});
			if (!resp.ok) return null;
			const userJson = await resp.json();
			if (!userJson.id) return null;
			uid = userJson.id;
			email = userJson.email ?? "";
			const provider = String(userJson.app_metadata?.provider ?? "").toLowerCase();
			const isOAuth = provider === "google" || provider === "apple" || provider === "facebook";
			emailVerified = Boolean(userJson.email_confirmed_at || userJson.confirmed_at || isOAuth);
		} catch {
			return null;
		}
	}
	const profile = await resolveProfileRole(uid, token);
	if (profile.status === "blocked") return null;
	const isAdmin = profile.role === "admin" && profile.status === "active";
	const isTester = (profile.isTester || isAdmin) && profile.status === "active";
	return {
		uid,
		email,
		emailVerified,
		isAdmin,
		canHost: profile.canHost,
		isTester,
		role: profile.role
	};
}
async function verifyBearerAuth(request) {
	const token = extractBearerToken(request);
	if (!token) return null;
	return verifySupabaseToken(token);
}
function getVapidConfig() {
	const publicKey = process.env["VAPID_PUBLIC_KEY"]?.trim() || process.env["VITE_VAPID_PUBLIC_KEY"]?.trim() || null;
	const privateKey = process.env["VAPID_PRIVATE_KEY"]?.trim() || null;
	const subject = process.env["VAPID_SUBJECT"]?.trim() || "mailto:noreply@rovvela.com";
	return {
		configured: Boolean(publicKey && privateKey),
		publicKey,
		privateKey,
		subject
	};
}
var ALLOWED_PUSH_EXACT_HOSTS = /* @__PURE__ */ new Set([
	"fcm.googleapis.com",
	"android.googleapis.com",
	"updates.push.services.mozilla.com",
	"push.services.mozilla.com",
	"web.push.apple.com"
]);
var ALLOWED_PUSH_SUFFIXES = [
	".push.apple.com",
	".notify.windows.com",
	".wns.windows.com",
	".push.services.mozilla.com",
	".push.samsungosp.com",
	".push.opera.com"
];
function isAllowedWebPushHost(host) {
	if (ALLOWED_PUSH_EXACT_HOSTS.has(host)) return true;
	return ALLOWED_PUSH_SUFFIXES.some((suffix) => host.endsWith(suffix) && host.length > suffix.length);
}
function validatePushEndpoint(endpoint) {
	const trimmed = String(endpoint ?? "").trim();
	if (!trimmed || trimmed.length > 2048) return null;
	try {
		const parsed = new URL(trimmed);
		if (parsed.protocol !== "https:") return null;
		if (parsed.username || parsed.password) return null;
		if (parsed.port && parsed.port !== "443") return null;
		const host = parsed.hostname.toLowerCase();
		if (!host || host.includes(":") || host.startsWith("[") || /^\d+\.\d+\.\d+\.\d+$/.test(host) || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal") || /^127\./.test(host) || /^0\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host) || /^169\.254\./.test(host) || /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(host)) return null;
		if (!isAllowedWebPushHost(host)) return null;
		return parsed.toString();
	} catch {
		return null;
	}
}
function sanitizeRelativePushUrl(rawUrl) {
	const clean = String(rawUrl ?? "").trim();
	if (!clean || !clean.startsWith("/") || clean.startsWith("//") || /[\r\n]/.test(clean)) return "/account/notifications";
	return clean.slice(0, 300);
}
async function savePushSubscription(params) {
	const validEndpoint = validatePushEndpoint(params.subscription.endpoint);
	const p256dh = String(params.subscription.keys?.p256dh ?? "").trim();
	const auth = String(params.subscription.keys?.auth ?? "").trim();
	if (!validEndpoint || p256dh.length < 16 || auth.length < 8) return {
		ok: false,
		persisted: false,
		error: "Некоректні параметри підписки Web Push"
	};
	const ua = String(params.userAgent ?? "").slice(0, 300);
	try {
		if (isSupabaseServerConfigured()) {
			const sb = getSupabaseAdmin();
			if (sb) {
				const { error } = await sb.from("push_subscriptions").upsert({
					user_auth_uid: params.userAuthUid,
					user_id: params.userId,
					endpoint: validEndpoint,
					p256dh,
					auth,
					user_agent: ua,
					updated_at: (/* @__PURE__ */ new Date()).toISOString()
				}, { onConflict: "endpoint" });
				if (error) {
					if (/does not exist|schema cache|relation/i.test(error.message)) return {
						ok: true,
						persisted: false
					};
					return {
						ok: false,
						persisted: false,
						error: error.message
					};
				}
				return {
					ok: true,
					persisted: true
				};
			}
		}
		const sql = getPgAdmin();
		if (sql) {
			await sql`
        insert into public.push_subscriptions (user_auth_uid, user_id, endpoint, p256dh, auth, user_agent, updated_at)
        values (${params.userAuthUid}::uuid, ${params.userId}, ${validEndpoint}, ${p256dh}, ${auth}, ${ua}, now())
        on conflict (endpoint) do update set
          user_auth_uid = excluded.user_auth_uid,
          user_id = excluded.user_id,
          p256dh = excluded.p256dh,
          auth = excluded.auth,
          user_agent = excluded.user_agent,
          updated_at = now()
      `;
			return {
				ok: true,
				persisted: true
			};
		}
		return {
			ok: true,
			persisted: false
		};
	} catch (err) {
		return {
			ok: false,
			persisted: false,
			error: err instanceof Error ? err.message : "Помилка збереження push-підписки"
		};
	}
}
async function removePushSubscription(params) {
	const validEndpoint = validatePushEndpoint(params.endpoint);
	if (!validEndpoint) return { ok: true };
	try {
		if (isSupabaseServerConfigured()) {
			const sb = getSupabaseAdmin();
			if (sb) {
				await sb.from("push_subscriptions").delete().eq("user_auth_uid", params.userAuthUid).eq("endpoint", validEndpoint);
				return { ok: true };
			}
		}
		const sql = getPgAdmin();
		if (sql) await sql`
        delete from public.push_subscriptions
        where user_auth_uid = ${params.userAuthUid}::uuid and endpoint = ${validEndpoint}
      `;
		return { ok: true };
	} catch {
		return { ok: true };
	}
}
var SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
async function listUserPushSubscriptions(targetUserId, targetUserUid) {
	const cleanUserId = SAFE_ID_RE.test(targetUserId) ? targetUserId : "";
	const cleanUserUid = targetUserUid && SAFE_ID_RE.test(targetUserUid) ? targetUserUid : void 0;
	if (!cleanUserId && !cleanUserUid) return [];
	try {
		if (isSupabaseServerConfigured()) {
			const sb = getSupabaseAdmin();
			if (sb) {
				const query = sb.from("push_subscriptions").select("id, endpoint, p256dh, auth");
				const { data, error } = cleanUserId && cleanUserUid ? await query.or(`user_id.eq.${cleanUserId},user_auth_uid.eq.${cleanUserUid}`) : cleanUserId ? await query.eq("user_id", cleanUserId) : await query.eq("user_auth_uid", cleanUserUid);
				if (error || !data) return [];
				return data.map((row) => ({
					id: String(row["id"] ?? ""),
					endpoint: String(row["endpoint"] ?? ""),
					p256dh: String(row["p256dh"] ?? ""),
					auth: String(row["auth"] ?? "")
				}));
			}
		}
		const sql = getPgAdmin();
		if (sql) return targetUserUid ? await sql`
            select id::text, endpoint, p256dh, auth
            from public.push_subscriptions
            where user_id = ${targetUserId} or user_auth_uid::text = ${targetUserUid}
          ` : await sql`
            select id::text, endpoint, p256dh, auth
            from public.push_subscriptions
            where user_id = ${targetUserId}
          `;
	} catch {
		return [];
	}
	return [];
}
async function deleteStaleEndpoints(endpoints) {
	if (endpoints.length === 0) return;
	try {
		if (isSupabaseServerConfigured()) {
			const sb = getSupabaseAdmin();
			if (sb) {
				await sb.from("push_subscriptions").delete().in("endpoint", endpoints);
				return;
			}
		}
		const sql = getPgAdmin();
		if (sql) await sql`delete from public.push_subscriptions where endpoint = any(${endpoints}::text[])`;
	} catch {}
}
async function dispatchWebPushNotification(params) {
	const vapid = getVapidConfig();
	if (!vapid.configured || !vapid.publicKey || !vapid.privateKey) return {
		delivered: false,
		pushStatus: "unconfigured",
		sentCount: 0,
		removedStale: 0,
		note: "Серверні VAPID-ключі не налаштовані (VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY)."
	};
	const subs = await listUserPushSubscriptions(params.targetUserId, params.targetUserUid);
	if (subs.length === 0) return {
		delivered: false,
		pushStatus: "not_applicable",
		sentCount: 0,
		removedStale: 0,
		note: "Користувач не має активних Web Push підписок."
	};
	try {
		const webpushMod = await import("../_libs/web-push.mjs").then((n) => n.t);
		const webpush = webpushMod.default ?? webpushMod;
		webpush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);
		const payload = JSON.stringify({
			title: params.title.slice(0, 140),
			body: params.body.slice(0, 400),
			url: sanitizeRelativePushUrl(params.url),
			tag: (params.tag || `rovvela-${params.bookingId || "notice"}`).slice(0, 120),
			bookingId: params.bookingId ?? null
		});
		let sentCount = 0;
		const staleEndpoints = [];
		await Promise.all(subs.map(async (sub) => {
			const validEndpoint = validatePushEndpoint(sub.endpoint);
			if (!validEndpoint) return;
			try {
				await webpush.sendNotification({
					endpoint: validEndpoint,
					keys: {
						p256dh: sub.p256dh,
						auth: sub.auth
					}
				}, payload, { TTL: 86400 });
				sentCount += 1;
			} catch (err) {
				const statusCode = typeof err === "object" && err !== null && "statusCode" in err ? Number(err.statusCode) : 0;
				if (statusCode === 404 || statusCode === 410) staleEndpoints.push(validEndpoint);
			}
		}));
		if (staleEndpoints.length > 0) await deleteStaleEndpoints(staleEndpoints);
		return {
			delivered: sentCount > 0,
			pushStatus: sentCount > 0 ? "sent" : "failed",
			sentCount,
			removedStale: staleEndpoints.length,
			note: sentCount > 0 ? `Web Push надіслано на ${sentCount} пристр.` : "Не вдалося доставити Web Push на активні підписки."
		};
	} catch (err) {
		return {
			delivered: false,
			pushStatus: "failed",
			sentCount: 0,
			removedStale: 0,
			note: err instanceof Error ? err.message : "Помилка відправки Web Push"
		};
	}
}
var AUTOMATION_PUSH_EVENTS = [
	"checkin_day_prompt",
	"checkin_reminder",
	"stay_confirmation_request",
	"stay_confirmation_reminder",
	"stay_needs_review",
	"commission_overdue",
	"commission_due_reminder"
];
/**
* Dispatches real Web Push notifications for newly created automation rows
* (invoked right after run_stay_and_commission_automation in Vercel Cron / admin trigger).
*/
async function dispatchPendingAutomationPushNotifications(sinceIso) {
	if (!getVapidConfig().configured) return {
		attempted: 0,
		sent: 0,
		unconfigured: true
	};
	let rows = [];
	try {
		if (isSupabaseServerConfigured()) {
			const sb = getSupabaseAdmin();
			if (sb) {
				const { data } = await sb.from("notifications").select("id, user_id, user_auth_uid, title, body, link, booking_id, dedupe_key").eq("push_status", "not_applicable").in("event", [...AUTOMATION_PUSH_EVENTS]).gte("created_at", sinceIso).limit(100);
				rows = data ?? [];
			}
		} else {
			const sql = getPgAdmin();
			if (sql) rows = await sql`
          select id, user_id, user_auth_uid::text as user_auth_uid, title, body, link, booking_id, dedupe_key
          from public.notifications
          where push_status = 'not_applicable'
            and event = any(${[...AUTOMATION_PUSH_EVENTS]}::text[])
            and created_at >= ${sinceIso}::timestamptz
          limit 100
        `;
		}
	} catch {
		return {
			attempted: 0,
			sent: 0,
			unconfigured: false
		};
	}
	let sent = 0;
	for (const row of rows) {
		const res = await dispatchWebPushNotification({
			targetUserId: row.user_id,
			...row.user_auth_uid ? { targetUserUid: row.user_auth_uid } : {},
			title: row.title,
			body: row.body,
			url: sanitizeRelativePushUrl(row.link ?? void 0),
			...row.dedupe_key ? { tag: row.dedupe_key } : {},
			...row.booking_id ? { bookingId: row.booking_id } : {}
		});
		if (res.delivered) sent += 1;
		try {
			if (isSupabaseServerConfigured()) {
				const sb = getSupabaseAdmin();
				if (sb) await sb.from("notifications").update({ push_status: res.pushStatus }).eq("id", row.id);
			} else {
				const sql = getPgAdmin();
				if (sql) await sql`
            update public.notifications
            set push_status = ${res.pushStatus}
            where id = ${row.id}
          `;
			}
		} catch {}
	}
	return {
		attempted: rows.length,
		sent,
		unconfigured: false
	};
}
/**
* Monotonic payment state machine preventing out-of-order webhooks or stale retries
* from downgrading paid/partial_refund/refunded/cancelled financial states.
*/
function canTransitionPaymentStatus(current, next) {
	if (current === next) return true;
	if (current === "pending") return true;
	if (current === "failed") return next === "paid" || next === "cancelled";
	if (current === "paid") return next === "partial_refund" || next === "refunded";
	if (current === "partial_refund") return next === "partial_refund" || next === "refunded";
	return false;
}
function computeSnapshotChecksum(data) {
	const canonical = JSON.stringify({
		version: data.version,
		orders: data.orders,
		idempotencyKeys: data.idempotencyKeys,
		webhookEvents: data.webhookEvents,
		refunds: data.refunds,
		...data.auditLog ? { auditLog: data.auditLog } : {}
	});
	return createHash("sha256").update(canonical).digest("hex");
}
function emptySnapshot() {
	const data = {
		version: 1,
		orders: {},
		idempotencyKeys: {},
		webhookEvents: {},
		refunds: {},
		auditLog: []
	};
	return {
		...data,
		updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
		checksum: computeSnapshotChecksum(data)
	};
}
function cloneSnapshot(s) {
	return structuredClone(s);
}
function pushAudit(snap, event) {
	snap.auditLog = [{
		id: `FA-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
		at: (/* @__PURE__ */ new Date()).toISOString(),
		...event
	}, ...Array.isArray(snap.auditLog) ? snap.auditLog : []].slice(0, 500);
}
function parseAndVerifySnapshot(raw) {
	try {
		const parsed = JSON.parse(raw);
		if (!parsed || typeof parsed !== "object") return null;
		if (parsed.version !== 1) return null;
		if (!parsed.orders || typeof parsed.orders !== "object" || !parsed.idempotencyKeys || typeof parsed.idempotencyKeys !== "object" || !parsed.webhookEvents || typeof parsed.webhookEvents !== "object" || !parsed.refunds || typeof parsed.refunds !== "object") return null;
		const data = {
			version: 1,
			orders: parsed.orders,
			idempotencyKeys: parsed.idempotencyKeys,
			webhookEvents: parsed.webhookEvents,
			refunds: parsed.refunds,
			...Array.isArray(parsed.auditLog) ? { auditLog: parsed.auditLog } : {}
		};
		const expectedChecksum = computeSnapshotChecksum(data);
		if (typeof parsed.checksum === "string" && parsed.checksum.length > 0) {
			if (parsed.checksum !== expectedChecksum) return null;
		}
		return {
			...data,
			auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : [],
			updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : (/* @__PURE__ */ new Date()).toISOString(),
			checksum: expectedChecksum
		};
	} catch {
		return null;
	}
}
async function writeFileFsyncAtomic(targetPath, content) {
	const dir = path.dirname(targetPath);
	await mkdir(dir, { recursive: true });
	const tmpPath = `${targetPath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
	const handle = await open(tmpPath, "w", 384);
	try {
		await handle.writeFile(content, "utf8");
		await handle.sync();
	} finally {
		await handle.close();
	}
	await rename(tmpPath, targetPath);
}
function selectPrimaryOrderForBooking(orders, bookingId) {
	const matching = Object.values(orders).filter((o) => o.bookingId === bookingId);
	if (matching.length === 0) return null;
	const priority = {
		paid: 5,
		partial_refund: 4,
		refunded: 3,
		pending: 2,
		failed: 1,
		cancelled: 0
	};
	matching.sort((a, b) => {
		const pDiff = (priority[b.status] ?? 0) - (priority[a.status] ?? 0);
		if (pDiff !== 0) return pDiff;
		return b.createdAt.localeCompare(a.createdAt);
	});
	return matching[0] ?? null;
}
function resolveDefaultPaymentStorePath() {
	const configured = process.env["ROVELA_PAYMENT_STORE_PATH"]?.trim();
	if (configured) return configured;
	const baseDir = process.env["VERCEL"] === "1" || process.env["VERCEL"] === "true" || Boolean(process.env["AWS_LAMBDA_FUNCTION_NAME"]) ? os.tmpdir() : process.cwd();
	return path.resolve(baseDir, ".rovela-data", "payment-store.json");
}
function createPaymentStore(customFilePath) {
	const filePath = customFilePath || resolveDefaultPaymentStorePath();
	const backupPath = `${filePath}.bak`;
	let queue = Promise.resolve();
	let recoveredFromBackup = false;
	async function tryReadVerified(target) {
		try {
			return parseAndVerifySnapshot(await readFile(target, "utf8"));
		} catch {
			return null;
		}
	}
	async function loadSnapshotFromDisk() {
		const primary = await tryReadVerified(filePath);
		if (primary) return primary;
		const backup = await tryReadVerified(backupPath);
		if (backup) {
			recoveredFromBackup = true;
			await writeFileFsyncAtomic(filePath, JSON.stringify(backup, null, 2));
			return backup;
		}
		return emptySnapshot();
	}
	async function saveSnapshotAtomically(snapshot) {
		const dataToPersist = {
			version: 1,
			orders: snapshot.orders,
			idempotencyKeys: snapshot.idempotencyKeys,
			webhookEvents: snapshot.webhookEvents,
			refunds: snapshot.refunds,
			auditLog: Array.isArray(snapshot.auditLog) ? snapshot.auditLog.slice(0, 500) : []
		};
		const nextSnapshot = {
			...dataToPersist,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			checksum: computeSnapshotChecksum(dataToPersist)
		};
		const serialized = JSON.stringify(nextSnapshot, null, 2);
		await writeFileFsyncAtomic(filePath, serialized);
		await writeFileFsyncAtomic(backupPath, serialized);
	}
	function runExclusive(fn) {
		const result = queue.then(fn, fn);
		queue = result.then(() => void 0, () => void 0);
		return result;
	}
	return {
		getMeta() {
			return {
				persistent: true,
				engine: "atomic_disk_store",
				supabaseConfigured: false,
				supabaseTable: "payments",
				survivesServerRestart: true,
				backupEnabled: true,
				checksumVerified: true,
				recoveredFromBackup,
				storePath: filePath
			};
		},
		async getOrder(orderId) {
			return runExclusive(async () => {
				const found = (await loadSnapshotFromDisk()).orders[orderId];
				return found ? structuredClone(found) : null;
			});
		},
		async getOrderByBooking(bookingId) {
			return runExclusive(async () => {
				const found = selectPrimaryOrderForBooking((await loadSnapshotFromDisk()).orders, bookingId);
				return found ? structuredClone(found) : null;
			});
		},
		async getRefundByBooking(bookingId, refundKey) {
			return runExclusive(async () => {
				const snap = await loadSnapshotFromDisk();
				const key = refundKey ? `${bookingId}:${refundKey}` : bookingId;
				const found = snap.refunds[key] ?? (refundKey ? void 0 : snap.refunds[bookingId]);
				return found ? structuredClone(found) : null;
			});
		},
		async listOrders() {
			return runExclusive(async () => {
				const snap = await loadSnapshotFromDisk();
				return Object.values(snap.orders).map((o) => structuredClone(o)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
			});
		},
		async listAuditEvents(limitCount = 100) {
			return runExclusive(async () => {
				const snap = await loadSnapshotFromDisk();
				const list = Array.isArray(snap.auditLog) ? snap.auditLog : [];
				return structuredClone(list.slice(0, Math.max(1, Math.min(500, limitCount))));
			});
		},
		async appendAuditEvent(event) {
			return runExclusive(async () => {
				const next = cloneSnapshot(await loadSnapshotFromDisk());
				pushAudit(next, event);
				await saveSnapshotAtomically(next);
			});
		},
		async createOrderAtomic(idempotencyKey, factory) {
			return runExclusive(async () => {
				const snap = await loadSnapshotFromDisk();
				const existingId = snap.idempotencyKeys[idempotencyKey];
				if (existingId && snap.orders[existingId]) return {
					order: structuredClone(snap.orders[existingId]),
					idempotentHit: true
				};
				const order = factory();
				const existingPaid = Object.values(snap.orders).find((o) => o.bookingId === order.bookingId && (o.status === "paid" || o.status === "partial_refund"));
				if (existingPaid) return {
					order: structuredClone(existingPaid),
					idempotentHit: true,
					alreadyPaid: true
				};
				const next = cloneSnapshot(snap);
				next.orders[order.orderId] = order;
				next.idempotencyKeys[idempotencyKey] = order.orderId;
				pushAudit(next, {
					type: "order_created",
					bookingId: order.bookingId,
					orderId: order.orderId,
					amount: order.amount,
					currency: order.currency,
					provider: order.provider,
					status: order.status,
					details: `Створено платіжну сесію (${order.provider}/${order.mode}), комісія ${order.commissionPct ?? 10}% (${order.commission} ${order.currency})`
				});
				await saveSnapshotAtomically(next);
				return {
					order: structuredClone(order),
					idempotentHit: false
				};
			});
		},
		async applyWebhookEventAtomic(params) {
			return runExclusive(async () => {
				const snap = await loadSnapshotFromDisk();
				if (snap.webhookEvents[params.eventId]) {
					const existing = snap.orders[params.orderId] ?? null;
					return {
						ok: true,
						duplicate: true,
						order: existing ? structuredClone(existing) : null
					};
				}
				const order = snap.orders[params.orderId];
				if (!order) return {
					ok: false,
					code: 404,
					error: "Замовлення не знайдено"
				};
				if (typeof params.expectedAmount === "number" && Math.abs(params.expectedAmount - order.amount) > .009) return {
					ok: false,
					code: 400,
					error: "Сума у вебхуку не відповідає сумі замовлення"
				};
				if (params.expectedCurrency && params.expectedCurrency.toUpperCase() !== order.currency.toUpperCase()) return {
					ok: false,
					code: 400,
					error: "Валюта у вебхуку не відповідає валюті замовлення"
				};
				const next = cloneSnapshot(snap);
				const nowIso = (/* @__PURE__ */ new Date()).toISOString();
				const effectiveStatus = canTransitionPaymentStatus(order.status, params.nextStatus) ? params.nextStatus : order.status;
				const updated = {
					...order,
					status: effectiveStatus,
					webhookVerified: true,
					transactionRef: params.transactionRef || order.transactionRef || `WH-${Date.now().toString(36).toUpperCase()}`,
					updatedAt: nowIso
				};
				next.orders[params.orderId] = updated;
				next.webhookEvents[params.eventId] = {
					eventId: params.eventId,
					orderId: params.orderId,
					provider: params.provider,
					status: effectiveStatus,
					processedAt: nowIso,
					...typeof params.expectedAmount === "number" ? { amount: params.expectedAmount } : {},
					...params.expectedCurrency ? { currency: params.expectedCurrency } : {},
					...updated.transactionRef ? { transactionRef: updated.transactionRef } : {}
				};
				pushAudit(next, {
					type: "webhook_verified",
					bookingId: updated.bookingId,
					orderId: updated.orderId,
					amount: updated.amount,
					currency: updated.currency,
					provider: params.provider,
					status: effectiveStatus,
					details: `Вебхук підтверджено (${params.provider}), статус: ${effectiveStatus}, ref: ${updated.transactionRef ?? ""}`
				});
				await saveSnapshotAtomically(next);
				return {
					ok: true,
					duplicate: false,
					order: structuredClone(updated)
				};
			});
		},
		async updateOrderStatusAtomic(orderId, patch) {
			return runExclusive(async () => {
				const snap = await loadSnapshotFromDisk();
				const existing = snap.orders[orderId];
				if (!existing) return null;
				const nextStatus = patch.status && canTransitionPaymentStatus(existing.status, patch.status) ? patch.status : existing.status;
				const next = cloneSnapshot(snap);
				const updated = {
					...existing,
					...patch,
					status: nextStatus,
					updatedAt: (/* @__PURE__ */ new Date()).toISOString()
				};
				next.orders[orderId] = updated;
				pushAudit(next, {
					type: "status_checked",
					bookingId: updated.bookingId,
					orderId: updated.orderId,
					amount: updated.amount,
					currency: updated.currency,
					provider: updated.provider,
					status: updated.status,
					details: `Оновлення статусу замовлення (${updated.provider}): ${existing.status} → ${updated.status}`
				});
				await saveSnapshotAtomically(next);
				return structuredClone(updated);
			});
		},
		async recordRefundAtomic(bookingId, factory, opts) {
			return runExclusive(async () => {
				const snap = await loadSnapshotFromDisk();
				const existingOrder = (opts?.orderId ? snap.orders[opts.orderId] : void 0) ?? selectPrimaryOrderForBooking(snap.orders, bookingId);
				const refundStorageKey = opts?.refundIdempotencyKey ? `${bookingId}:${opts.refundIdempotencyKey}` : bookingId;
				const existingRefund = snap.refunds[refundStorageKey];
				if (existingRefund) return {
					refund: structuredClone(existingRefund),
					duplicate: true,
					order: existingOrder ? structuredClone(existingOrder) : null
				};
				if (!opts?.refundIdempotencyKey && snap.refunds[bookingId]) return {
					refund: structuredClone(snap.refunds[bookingId]),
					duplicate: true,
					order: existingOrder ? structuredClone(existingOrder) : null
				};
				const refund = factory(existingOrder);
				const next = cloneSnapshot(snap);
				next.refunds[refundStorageKey] = refund;
				if (!next.refunds[bookingId]) next.refunds[bookingId] = refund;
				let updatedOrder = existingOrder;
				if (existingOrder) {
					const prevRefunded = existingOrder.refundedTotal ?? existingOrder.refundAmount ?? 0;
					const cumulativeRefunded = Math.min(existingOrder.amount, prevRefunded + refund.amount);
					const nextStatus = cumulativeRefunded >= existingOrder.amount && cumulativeRefunded > 0 ? "refunded" : cumulativeRefunded > 0 ? "partial_refund" : "cancelled";
					const prevHistory = Array.isArray(existingOrder.refundHistory) ? existingOrder.refundHistory : [];
					updatedOrder = {
						...existingOrder,
						status: canTransitionPaymentStatus(existingOrder.status, nextStatus) ? nextStatus : existingOrder.status,
						refundAmount: cumulativeRefunded,
						refundedTotal: cumulativeRefunded,
						refundReason: refund.reason,
						refundRef: refund.refundRef,
						refundHistory: [...prevHistory, refund],
						updatedAt: (/* @__PURE__ */ new Date()).toISOString()
					};
					next.orders[existingOrder.orderId] = updatedOrder;
				}
				pushAudit(next, {
					type: "refund_recorded",
					bookingId,
					...existingOrder ? { orderId: existingOrder.orderId } : {},
					amount: refund.amount,
					currency: refund.currency,
					provider: refund.provider,
					status: refund.status,
					details: `Повернення ${refund.amount} ${refund.currency} (${refund.refundPercent}%), ref: ${refund.refundRef || "N/A"}`
				});
				await saveSnapshotAtomically(next);
				return {
					refund: structuredClone(refund),
					duplicate: false,
					order: updatedOrder ? structuredClone(updatedOrder) : null
				};
			});
		},
		async purgeTestOrders() {
			return runExclusive(async () => {
				const next = cloneSnapshot(await loadSnapshotFromDisk());
				const testOrderIds = /* @__PURE__ */ new Set();
				const testBookingIds = /* @__PURE__ */ new Set();
				for (const [id, ord] of Object.entries(next.orders)) if (ord.isTest || id.startsWith("TEST-ORD-")) {
					testOrderIds.add(id);
					testBookingIds.add(ord.bookingId);
					delete next.orders[id];
				}
				for (const [k, oid] of Object.entries(next.idempotencyKeys)) if (testOrderIds.has(oid)) delete next.idempotencyKeys[k];
				for (const [evId, ev] of Object.entries(next.webhookEvents)) if (testOrderIds.has(ev.orderId)) delete next.webhookEvents[evId];
				for (const [rk, rf] of Object.entries(next.refunds)) if (testBookingIds.has(rf.bookingId) || rf.orderId && testOrderIds.has(rf.orderId)) delete next.refunds[rk];
				if (testOrderIds.size > 0) await saveSnapshotAtomically(next);
				return { ordersRemoved: testOrderIds.size };
			});
		},
		async resetForTests() {
			return runExclusive(async () => {
				recoveredFromBackup = false;
				await rm(filePath, { force: true });
				await rm(backupPath, { force: true });
			});
		}
	};
}
function mapSupabaseRowToOrder(row) {
	const payload = row["provider_payload"] && typeof row["provider_payload"] === "object" ? row["provider_payload"] : {};
	const meta = payload["__meta"] && typeof payload["__meta"] === "object" ? payload["__meta"] : {};
	const providerFields = meta.providerFields && typeof meta.providerFields === "object" ? meta.providerFields : void 0;
	const orderId = String(row["order_id"] ?? row["id"] ?? "");
	const statusRaw = String(row["status"] ?? "pending");
	const status = statusRaw === "success" ? "paid" : statusRaw === "paid" || statusRaw === "failed" || statusRaw === "partial_refund" || statusRaw === "refunded" || statusRaw === "cancelled" ? statusRaw : "pending";
	const refundAmount = Number(row["refund_amount"] ?? 0);
	return {
		orderId,
		idempotencyKey: String(row["idempotency_key"] ?? `pay:${String(row["booking_id"] ?? "")}`),
		bookingId: String(row["booking_id"] ?? ""),
		listingId: String(row["listing_id"] ?? ""),
		listingTitle: meta.listingTitle || "Об'єкт ROVVELA",
		...meta.listingCategory ? { listingCategory: meta.listingCategory } : {},
		...row["host_id"] ? { hostId: String(row["host_id"]) } : {},
		...row["host_auth_uid"] ? { hostUid: String(row["host_auth_uid"]) } : {},
		travelerName: String(row["party"] ?? "Мандрівник"),
		travelerEmail: meta.travelerEmail ?? "",
		amount: Number(row["amount"] ?? 0),
		...row["commission_pct"] !== null && row["commission_pct"] !== void 0 ? { commissionPct: Number(row["commission_pct"]) } : {},
		commission: Number(row["commission_amount"] ?? 0),
		...row["provider_fee_pct"] !== null && row["provider_fee_pct"] !== void 0 ? { providerFeePct: Number(row["provider_fee_pct"]) } : {},
		providerFee: Number(row["provider_fee"] ?? 0),
		netPlatformRevenue: Number(row["net_platform_revenue"] ?? 0),
		hostAmount: Number(row["host_amount"] ?? 0),
		currency: row["currency"] === "EUR" || row["currency"] === "USD" ? row["currency"] : "UAH",
		provider: row["provider"] === "wayforpay" || row["provider"] === "liqpay" ? row["provider"] : "test_sandbox",
		mode: row["mode"] === "live" ? "live" : "test",
		status,
		createdAt: String(row["created_at"] ?? (/* @__PURE__ */ new Date()).toISOString()),
		updatedAt: String(row["updated_at"] ?? (/* @__PURE__ */ new Date()).toISOString()),
		checkoutUrl: meta.checkoutUrl || `/pay/${orderId}`,
		...meta.invoiceUrl ? { invoiceUrl: meta.invoiceUrl } : {},
		webhookVerified: Boolean(row["webhook_verified"]),
		...row["transaction_ref"] ? { transactionRef: String(row["transaction_ref"]) } : {},
		...refundAmount > 0 ? {
			refundAmount,
			refundedTotal: refundAmount
		} : {},
		...row["refund_reason"] ? { refundReason: String(row["refund_reason"]) } : {},
		...row["refund_ref"] ? { refundRef: String(row["refund_ref"]) } : {},
		...Array.isArray(meta.refundHistory) ? { refundHistory: meta.refundHistory } : {},
		...providerFields ? { providerPayload: providerFields } : {},
		...row["is_test"] ? { isTest: true } : {}
	};
}
function buildProviderPayloadColumn(order) {
	return { __meta: {
		listingTitle: order.listingTitle,
		travelerEmail: order.travelerEmail,
		checkoutUrl: order.checkoutUrl,
		refundHistory: order.refundHistory ?? [],
		...order.listingCategory ? { listingCategory: order.listingCategory } : {},
		...order.invoiceUrl ? { invoiceUrl: order.invoiceUrl } : {},
		...order.providerPayload ? { providerFields: order.providerPayload } : {}
	} };
}
function mapAuditTypeToTxType(type) {
	if (type === "order_created" || type === "webhook_verified" || type === "status_checked" || type === "refund_recorded" || type === "payout_dispatched") return type;
	return "error";
}
function createSupabasePaymentStore() {
	const admin = () => {
		const client = getSupabaseAdmin();
		if (!client) throw new Error("Supabase server client is not configured");
		return client;
	};
	const insertTx = async (event, extra) => {
		await admin().from("payment_transactions").insert({
			payment_id: extra?.paymentId ?? event.orderId ?? null,
			order_id: event.orderId ?? null,
			booking_id: event.bookingId ?? null,
			event_id: extra?.eventId ?? null,
			tx_type: mapAuditTypeToTxType(event.type),
			provider: event.provider ?? "test_sandbox",
			amount: typeof event.amount === "number" ? event.amount : null,
			currency: event.currency ?? "UAH",
			status: event.status,
			provider_ref: extra?.providerRef ?? null,
			details: event.details,
			raw_payload: {
				auditType: event.type,
				...extra?.rawPayload ?? {}
			}
		});
	};
	const findOrderById = async (orderId) => {
		const { data, error } = await admin().from("payments").select("*").eq("order_id", orderId).maybeSingle();
		if (error || !data) return null;
		return mapSupabaseRowToOrder(data);
	};
	const findPrimaryOrderForBooking = async (bookingId) => {
		const { data, error } = await admin().from("payments").select("*").eq("booking_id", bookingId).eq("payment_type", "payment");
		if (error || !data || data.length === 0) return null;
		const map = {};
		for (const row of data) {
			const order = mapSupabaseRowToOrder(row);
			map[order.orderId] = order;
		}
		return selectPrimaryOrderForBooking(map, bookingId);
	};
	return {
		getMeta() {
			return {
				persistent: true,
				engine: "supabase_postgres",
				supabaseConfigured: true,
				supabaseTable: "payments",
				survivesServerRestart: true,
				backupEnabled: true,
				checksumVerified: true,
				recoveredFromBackup: false,
				storePath: "supabase://public.payments"
			};
		},
		async getOrder(orderId) {
			return findOrderById(orderId);
		},
		async getOrderByBooking(bookingId) {
			return findPrimaryOrderForBooking(bookingId);
		},
		async getRefundByBooking(bookingId, refundKey) {
			const sb = admin();
			const eventId = refundKey ? `refund:${bookingId}:${refundKey}` : `refund:${bookingId}`;
			const { data } = await sb.from("payment_transactions").select("*").eq("event_id", eventId).maybeSingle();
			if (!data) return null;
			const raw = data["raw_payload"];
			if (raw && raw["refund"] && typeof raw["refund"] === "object") return raw["refund"];
			return null;
		},
		async listOrders() {
			const { data, error } = await admin().from("payments").select("*").eq("payment_type", "payment").order("created_at", { ascending: false }).limit(500);
			if (error || !data) return [];
			return data.map(mapSupabaseRowToOrder);
		},
		async listAuditEvents(limitCount = 100) {
			const { data, error } = await admin().from("payment_transactions").select("*").order("created_at", { ascending: false }).limit(Math.max(1, Math.min(500, limitCount)));
			if (error || !data) return [];
			return data.map((row) => {
				const raw = row["raw_payload"] ?? {};
				const auditType = typeof raw["auditType"] === "string" ? raw["auditType"] : String(row["tx_type"] ?? "status_checked");
				return {
					id: String(row["id"] ?? ""),
					at: String(row["created_at"] ?? (/* @__PURE__ */ new Date()).toISOString()),
					type: auditType,
					...row["booking_id"] ? { bookingId: String(row["booking_id"]) } : {},
					...row["order_id"] ? { orderId: String(row["order_id"]) } : {},
					...row["amount"] !== null && row["amount"] !== void 0 ? { amount: Number(row["amount"]) } : {},
					...row["currency"] ? { currency: String(row["currency"]) } : {},
					...row["provider"] ? { provider: String(row["provider"]) } : {},
					status: String(row["status"] ?? ""),
					details: String(row["details"] ?? "")
				};
			});
		},
		async appendAuditEvent(event) {
			try {
				await insertTx(event);
			} catch {}
		},
		async createOrderAtomic(idempotencyKey, factory) {
			const sb = admin();
			const { data: existingByKey } = await sb.from("payments").select("*").eq("idempotency_key", idempotencyKey).maybeSingle();
			if (existingByKey) return {
				order: mapSupabaseRowToOrder(existingByKey),
				idempotentHit: true
			};
			const fresh = factory();
			const { data: paidRows } = await sb.from("payments").select("*").eq("booking_id", fresh.bookingId).eq("payment_type", "payment").in("status", ["paid", "partial_refund"]).limit(1);
			if (paidRows && paidRows.length > 0) return {
				order: mapSupabaseRowToOrder(paidRows[0]),
				idempotentHit: true,
				alreadyPaid: true
			};
			const { error } = await sb.from("payments").insert({
				id: fresh.orderId,
				order_id: fresh.orderId,
				idempotency_key: idempotencyKey,
				booking_id: fresh.bookingId,
				listing_id: fresh.listingId || null,
				host_id: fresh.hostId || null,
				payment_type: "payment",
				amount: fresh.amount,
				commission_pct: fresh.commissionPct ?? null,
				commission_amount: fresh.commission,
				provider_fee_pct: fresh.providerFeePct ?? null,
				provider_fee: fresh.providerFee ?? 0,
				host_amount: fresh.hostAmount,
				net_platform_revenue: fresh.netPlatformRevenue ?? fresh.commission,
				currency: fresh.currency,
				provider: fresh.provider,
				mode: fresh.mode,
				status: fresh.status,
				party: fresh.travelerName,
				webhook_verified: false,
				is_test: Boolean(fresh.isTest),
				provider_payload: buildProviderPayloadColumn(fresh)
			});
			if (error) {
				const { data: raced } = await sb.from("payments").select("*").eq("idempotency_key", idempotencyKey).maybeSingle();
				if (raced) return {
					order: mapSupabaseRowToOrder(raced),
					idempotentHit: true
				};
				throw new Error(error.message);
			}
			await insertTx({
				type: "order_created",
				bookingId: fresh.bookingId,
				orderId: fresh.orderId,
				amount: fresh.amount,
				currency: fresh.currency,
				provider: fresh.provider,
				status: fresh.status,
				details: `Створено платіжну сесію (${fresh.provider}/${fresh.mode}), комісія ${fresh.commissionPct ?? 10}% (${fresh.commission} ${fresh.currency})`
			}, { paymentId: fresh.orderId });
			return {
				order: fresh,
				idempotentHit: false
			};
		},
		async applyWebhookEventAtomic(params) {
			const sb = admin();
			const { data: existingEvent } = await sb.from("payment_transactions").select("id").eq("event_id", params.eventId).maybeSingle();
			if (existingEvent) return {
				ok: true,
				duplicate: true,
				order: await findOrderById(params.orderId)
			};
			const order = await findOrderById(params.orderId);
			if (!order) return {
				ok: false,
				code: 404,
				error: "Замовлення не знайдено"
			};
			if (typeof params.expectedAmount === "number" && Math.abs(params.expectedAmount - order.amount) > .009) return {
				ok: false,
				code: 400,
				error: "Сума у вебхуку не відповідає сумі замовлення"
			};
			if (params.expectedCurrency && params.expectedCurrency.toUpperCase() !== order.currency.toUpperCase()) return {
				ok: false,
				code: 400,
				error: "Валюта у вебхуку не відповідає валюті замовлення"
			};
			const effectiveStatus = canTransitionPaymentStatus(order.status, params.nextStatus) ? params.nextStatus : order.status;
			const transactionRef = params.transactionRef || order.transactionRef || `WH-${Date.now().toString(36).toUpperCase()}`;
			const { error: txErr } = await sb.from("payment_transactions").insert({
				payment_id: order.orderId,
				order_id: order.orderId,
				booking_id: order.bookingId,
				event_id: params.eventId,
				tx_type: "webhook_verified",
				provider: params.provider,
				amount: order.amount,
				currency: order.currency,
				status: effectiveStatus,
				provider_ref: transactionRef,
				details: `Вебхук підтверджено (${params.provider}), статус: ${effectiveStatus}, ref: ${transactionRef}`,
				raw_payload: {
					auditType: "webhook_verified",
					expectedAmount: params.expectedAmount,
					expectedCurrency: params.expectedCurrency
				}
			});
			if (txErr && txErr.code === "23505") return {
				ok: true,
				duplicate: true,
				order
			};
			const nowIso = (/* @__PURE__ */ new Date()).toISOString();
			await sb.from("payments").update({
				status: effectiveStatus,
				webhook_verified: true,
				transaction_ref: transactionRef,
				updated_at: nowIso
			}).eq("order_id", order.orderId);
			return {
				ok: true,
				duplicate: false,
				order: {
					...order,
					status: effectiveStatus,
					webhookVerified: true,
					transactionRef,
					updatedAt: nowIso
				}
			};
		},
		async updateOrderStatusAtomic(orderId, patch) {
			const sb = admin();
			const existing = await findOrderById(orderId);
			if (!existing) return null;
			const nextStatus = patch.status && canTransitionPaymentStatus(existing.status, patch.status) ? patch.status : existing.status;
			const updated = {
				...existing,
				...patch,
				status: nextStatus,
				updatedAt: (/* @__PURE__ */ new Date()).toISOString()
			};
			await sb.from("payments").update({
				status: updated.status,
				webhook_verified: updated.webhookVerified,
				transaction_ref: updated.transactionRef ?? null,
				refund_amount: updated.refundedTotal ?? updated.refundAmount ?? 0,
				refund_reason: updated.refundReason ?? null,
				refund_ref: updated.refundRef ?? null,
				provider_payload: buildProviderPayloadColumn(updated),
				updated_at: updated.updatedAt
			}).eq("order_id", orderId);
			await insertTx({
				type: "status_checked",
				bookingId: updated.bookingId,
				orderId: updated.orderId,
				amount: updated.amount,
				currency: updated.currency,
				provider: updated.provider,
				status: updated.status,
				details: `Оновлення статусу замовлення (${updated.provider}): ${existing.status} → ${updated.status}`
			}, { paymentId: updated.orderId });
			return updated;
		},
		async recordRefundAtomic(bookingId, factory, opts) {
			const sb = admin();
			const existingOrder = (opts?.orderId ? await findOrderById(opts.orderId) : null) ?? await findPrimaryOrderForBooking(bookingId);
			const eventId = opts?.refundIdempotencyKey ? `refund:${bookingId}:${opts.refundIdempotencyKey}` : `refund:${bookingId}`;
			const { data: existingTx } = await sb.from("payment_transactions").select("*").eq("event_id", eventId).maybeSingle();
			if (existingTx) {
				const raw = existingTx["raw_payload"];
				if (raw?.["refund"]) return {
					refund: raw["refund"],
					duplicate: true,
					order: existingOrder
				};
			}
			const refund = factory(existingOrder);
			let updatedOrder = existingOrder;
			if (existingOrder) {
				const prevRefunded = existingOrder.refundedTotal ?? existingOrder.refundAmount ?? 0;
				const cumulativeRefunded = Math.min(existingOrder.amount, prevRefunded + refund.amount);
				const nextStatus = cumulativeRefunded >= existingOrder.amount && cumulativeRefunded > 0 ? "refunded" : cumulativeRefunded > 0 ? "partial_refund" : "cancelled";
				const prevHistory = Array.isArray(existingOrder.refundHistory) ? existingOrder.refundHistory : [];
				updatedOrder = {
					...existingOrder,
					status: canTransitionPaymentStatus(existingOrder.status, nextStatus) ? nextStatus : existingOrder.status,
					refundAmount: cumulativeRefunded,
					refundedTotal: cumulativeRefunded,
					refundReason: refund.reason,
					refundRef: refund.refundRef,
					refundHistory: [...prevHistory, refund],
					updatedAt: (/* @__PURE__ */ new Date()).toISOString()
				};
				await sb.from("payments").update({
					status: updatedOrder.status,
					refund_amount: cumulativeRefunded,
					refund_reason: refund.reason,
					refund_ref: refund.refundRef,
					provider_payload: buildProviderPayloadColumn(updatedOrder),
					updated_at: updatedOrder.updatedAt
				}).eq("order_id", existingOrder.orderId);
			}
			await insertTx({
				type: "refund_recorded",
				bookingId,
				...existingOrder ? { orderId: existingOrder.orderId } : {},
				amount: refund.amount,
				currency: refund.currency,
				provider: refund.provider,
				status: refund.status,
				details: `Повернення ${refund.amount} ${refund.currency} (${refund.refundPercent}%), ref: ${refund.refundRef || "N/A"}`
			}, {
				eventId,
				...existingOrder ? { paymentId: existingOrder.orderId } : {},
				providerRef: refund.refundRef,
				rawPayload: { refund }
			});
			return {
				refund,
				duplicate: false,
				order: updatedOrder
			};
		},
		async purgeTestOrders() {
			const { data } = await admin().from("payments").delete().eq("is_test", true).select("id");
			return { ordersRemoved: Array.isArray(data) ? data.length : 0 };
		},
		async resetForTests() {}
	};
}
var activeStore = null;
var activeStoreKey = null;
var testStoreOverride = null;
function getPaymentStore() {
	if (testStoreOverride) return testStoreOverride;
	if (isSupabaseServerConfigured()) {
		if (!activeStore || activeStoreKey !== "supabase") {
			activeStore = createSupabasePaymentStore();
			activeStoreKey = "supabase";
		}
		return activeStore;
	}
	const configuredPath = resolveDefaultPaymentStorePath();
	if (!activeStore || activeStoreKey !== configuredPath) {
		activeStore = createPaymentStore(configuredPath);
		activeStoreKey = configuredPath;
	}
	return activeStore;
}
async function syncBookingPaymentConfirmedInSupabase(order) {
	if (!order || order.status !== "paid") return;
	try {
		if (isSupabaseServerConfigured()) {
			const admin = getSupabaseAdmin();
			if (admin) {
				await admin.rpc("confirm_booking_payment_atomic", {
					p_booking_id: order.bookingId,
					p_order_id: order.orderId,
					p_provider: order.provider,
					p_mode: order.isTest ? "test" : order.mode,
					p_transaction_ref: order.transactionRef ?? null
				});
				return;
			}
		}
		const sql = getPgAdmin();
		if (sql) await sql`
        select public.submit_booking_pay_atomic(
          ${order.bookingId},
          ${order.orderId},
          ${order.provider},
          ${order.isTest ? "test" : order.mode},
          ${order.transactionRef ?? null}
        )
      `;
	} catch {}
}
var SANDBOX_SECRET = process.env["PAYMENT_WEBHOOK_SECRET"]?.trim() || `rovela-sandbox-${randomBytes(16).toString("hex")}`;
function json(data, status = 200, extraHeaders) {
	return new Response(JSON.stringify(data), {
		status,
		headers: {
			"content-type": "application/json; charset=utf-8",
			"cache-control": "no-store",
			...extraHeaders ?? {}
		}
	});
}
function safeHexEqual(aHex, bHex) {
	const a = Buffer.from(aHex.trim().toLowerCase(), "utf8");
	const b = Buffer.from(bHex.trim().toLowerCase(), "utf8");
	if (a.length === 0 || a.length !== b.length) return false;
	return timingSafeEqual(a, b);
}
var icalExportMemoryRegistry = /* @__PURE__ */ new Map();
async function fetchExternalIcsSafe(feedUrl) {
	const checked = validateIcalFeedUrl(feedUrl);
	if (!checked.ok || !checked.normalizedUrl) throw new Error(checked.error || "Невалідний URL iCal-календаря");
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), 8e3);
	try {
		const res = await fetch(checked.normalizedUrl, {
			method: "GET",
			redirect: "follow",
			signal: controller.signal,
			headers: {
				accept: "text/calendar, text/plain;q=0.9, */*;q=0.1",
				"user-agent": "ROVVELA-iCal-Sync/1.0"
			}
		});
		if (res.url) {
			if (!validateIcalFeedUrl(res.url).ok) throw new Error("Перенаправлення на заборонену внутрішню або незахищену адресу заблоковано.");
		}
		if (!res.ok) throw new Error(`Зовнішній сервер календаря повернув HTTP ${res.status}`);
		const text = await res.text();
		if (text.length > 15e5) throw new Error("Файл iCal перевищує допустимий розмір (1.5 МБ).");
		if (!/BEGIN:VCALENDAR/i.test(text)) throw new Error("Відповідь за посиланням не є валідним файлом iCalendar (відсутній BEGIN:VCALENDAR).");
		return text;
	} catch (err) {
		if (err instanceof Error && err.name === "AbortError") throw new Error("Перевищено час очікування відповіді зовнішнього календаря (8 с).");
		throw err;
	} finally {
		clearTimeout(timer);
	}
}
async function runScheduledIcalFeedsSync() {
	const stats = {
		feedsChecked: 0,
		feedsSynced: 0,
		feedsFailed: 0,
		eventsImported: 0,
		conflictsDetected: 0
	};
	const sql = getPgAdmin();
	const sb = isSupabaseServerConfigured() ? getSupabaseAdmin() : null;
	if (!sql && !sb) return stats;
	let feeds = [];
	try {
		if (sql) feeds = await sql`
        select id, listing_id, source_platform, feed_url
        from public.listing_ical_feeds
        where enabled = true
        order by coalesce(last_synced_at, '1970-01-01'::timestamptz) asc
        limit 40
      `;
		else if (sb) {
			const { data } = await sb.from("listing_ical_feeds").select("id, listing_id, source_platform, feed_url").eq("enabled", true).limit(40);
			feeds = data ?? [];
		}
	} catch {
		return stats;
	}
	for (const feed of feeds) {
		stats.feedsChecked += 1;
		const syncedAt = (/* @__PURE__ */ new Date()).toISOString();
		try {
			const events = parseIcsEvents(await fetchExternalIcsSafe(feed.feed_url));
			const platform = feed.source_platform === "airbnb" || feed.source_platform === "booking" ? feed.source_platform : detectIcalSourcePlatform(feed.feed_url);
			const blocks = buildBlocksFromIcsEvents(feed.listing_id, feed.id, platform, events, syncedAt);
			const rpcBlocksPayload = blocks.map((blk) => ({
				id: blk.id,
				external_uid: blk.externalUid,
				summary: blk.summary,
				start_date: blk.startDate,
				end_date: blk.endDate
			}));
			let importedCount = blocks.length;
			let conflictsCount = 0;
			if (sql) {
				const [rpcRow] = await sql`
          select public.sync_listing_ical_feed_blocks_atomic(
            ${feed.id},
            ${JSON.stringify(rpcBlocksPayload)}::jsonb
          ) as result
        `;
				importedCount = Number(rpcRow?.result?.imported_count ?? 0);
				conflictsCount = Number(rpcRow?.result?.conflicts_count ?? 0);
			} else if (sb) {
				const { data: rpcData, error: rpcErr } = await sb.rpc("sync_listing_ical_feed_blocks_atomic", {
					p_feed_id: feed.id,
					p_blocks: rpcBlocksPayload
				});
				if (rpcErr) throw new Error(rpcErr.message);
				const parsed = rpcData ?? {};
				importedCount = Number(parsed.imported_count ?? 0);
				conflictsCount = Number(parsed.conflicts_count ?? 0);
			}
			stats.feedsSynced += 1;
			stats.eventsImported += importedCount;
			stats.conflictsDetected += conflictsCount;
		} catch (err) {
			stats.feedsFailed += 1;
			const errMsg = err instanceof Error ? err.message.slice(0, 300) : "Помилка синхронізації";
			try {
				if (sql) await sql`
            update public.listing_ical_feeds
            set last_synced_at = now(), last_sync_status = 'error', last_sync_error = ${errMsg}, updated_at = now()
            where id = ${feed.id}
          `;
				else if (sb) await sb.from("listing_ical_feeds").update({
					last_synced_at: syncedAt,
					last_sync_status: "error",
					last_sync_error: errMsg,
					updated_at: syncedAt
				}).eq("id", feed.id);
			} catch {}
		}
	}
	return stats;
}
function getDefaultProviderFeePct() {
	const raw = Number(process.env["PAYMENT_PROVIDER_FEE_PCT"]);
	if (Number.isFinite(raw) && raw >= 0 && raw <= 15) return Math.round(raw * 100) / 100;
	return 2;
}
function getEnvConfig(origin = "") {
	const requestedProviderRaw = (process.env["PAYMENT_PROVIDER"] ?? "test_sandbox").trim().toLowerCase();
	const requestedProvider = requestedProviderRaw === "wayforpay" || requestedProviderRaw === "webfp" ? "wayforpay" : requestedProviderRaw === "liqpay" ? "liqpay" : "test_sandbox";
	const requestedMode = (process.env["PAYMENT_MODE"] ?? "test").trim().toLowerCase() === "live" ? "live" : "test";
	const hasLiqPay = Boolean(process.env["LIQPAY_PUBLIC_KEY"]?.trim() && process.env["LIQPAY_PRIVATE_KEY"]?.trim());
	const hasWayForPay = Boolean(process.env["WAYFORPAY_MERCHANT_ACCOUNT"]?.trim() && process.env["WAYFORPAY_SECRET_KEY"]?.trim());
	const wayforpayUseInvoiceApi = (process.env["WAYFORPAY_USE_INVOICE_API"] ?? "false").trim().toLowerCase() === "true";
	const wayforpayPayoutsEnabled = hasWayForPay && (process.env["WAYFORPAY_PAYOUTS_ENABLED"] ?? "false").trim().toLowerCase() === "true";
	const hasEmailResend = Boolean(process.env["RESEND_API_KEY"]?.trim());
	const hasEmailWebhook = Boolean(process.env["EMAIL_WEBHOOK_URL"]?.trim());
	const hasExternalPayoutApi = Boolean(process.env["PAYOUT_API_URL"]?.trim() && process.env["PAYOUT_API_KEY"]?.trim());
	const hasPayoutApi = wayforpayPayoutsEnabled || hasExternalPayoutApi;
	let activeProvider = "test_sandbox";
	let paymentMode = "test";
	if (requestedProvider === "wayforpay" && hasWayForPay) {
		activeProvider = "wayforpay";
		paymentMode = requestedMode;
	} else if (requestedProvider === "liqpay" && hasLiqPay) {
		activeProvider = "liqpay";
		paymentMode = requestedMode;
	}
	const baseOrigin = process.env["APP_URL"]?.trim() || origin;
	const webhookBase = baseOrigin ? baseOrigin.replace(/\/+$/, "") : "";
	return {
		requestedProvider,
		activeProvider,
		paymentMode,
		defaultCommissionPct: 10,
		defaultProviderFeePct: getDefaultProviderFeePct(),
		hasLiqPay,
		hasWayForPay,
		wayforpayConfigured: hasWayForPay,
		wayforpayUseInvoiceApi,
		wayforpayPayoutsEnabled,
		wayforpayWebhookUrl: `${webhookBase}/api/webhooks/payments?provider=wayforpay`,
		wayforpayCapabilities: {
			hostedCheckout: true,
			createInvoiceApi: true,
			signedWebhooks: true,
			checkStatusApi: true,
			fullAndPartialRefunds: true,
			splitPayments: false,
			splitPaymentsNote: "Спліт-платежі маркетплейсу не активні за замовчуванням у WayForPay і потребують окремого партнерського договору.",
			automatedHostPayouts: hasPayoutApi,
			automatedHostPayoutsNote: wayforpayPayoutsEnabled ? "Активовано WayForPay P2P_ACCOUNT (WAYFORPAY_PAYOUTS_ENABLED=true)." : hasExternalPayoutApi ? "Активовано зовнішній API виплат (PAYOUT_API_URL)." : "Автоматичні виплати на рахунки третіх осіб (P2P_ACCOUNT / банківський API) потребують окремої активації; доступний облік зобов'язань та підтвердження банківським переказом із № квитанції."
		},
		emailConfigured: hasEmailResend || hasEmailWebhook,
		emailProvider: hasEmailResend ? "resend" : hasEmailWebhook ? "webhook" : "none",
		payoutApiConfigured: hasPayoutApi,
		automatedPayoutsAvailable: hasPayoutApi,
		payoutApiStatus: hasPayoutApi ? "connected" : "not_connected",
		supportedCurrencies: [
			"UAH",
			"EUR",
			"USD"
		],
		supportedLocales: [
			"uk",
			"en",
			"de"
		],
		supabaseConfigured: Boolean(process.env["VITE_SUPABASE_URL"]?.trim() || process.env["SUPABASE_URL"]?.trim()),
		supabaseServerConfigured: isSupabaseServerConfigured(),
		paymentStorage: getPaymentStore().getMeta()
	};
}
function signSandboxPayload(payload) {
	return createHmac("sha256", SANDBOX_SECRET).update(payload).digest("hex");
}
function verifySandboxSignature(payload, signature) {
	if (!signature) return false;
	return safeHexEqual(signSandboxPayload(payload), signature);
}
function signLiqPayData(dataBase64, privateKey) {
	return createHash("sha1").update(privateKey + dataBase64 + privateKey).digest("base64");
}
function verifyLiqPaySignature(dataBase64, signature, privateKey) {
	if (!dataBase64 || !signature || !privateKey) return false;
	const expected = signLiqPayData(dataBase64, privateKey);
	const a = Buffer.from(expected, "utf8");
	const b = Buffer.from(signature, "utf8");
	if (a.length !== b.length) return false;
	return timingSafeEqual(a, b);
}
function signWayForPayFields(fields, secretKey) {
	return createHmac("md5", secretKey).update(fields.map((v) => String(v ?? "")).join(";")).digest("hex");
}
function verifyWayForPaySignature(fields, signature, secretKey) {
	if (!signature || !secretKey) return false;
	return safeHexEqual(signWayForPayFields(fields, secretKey), signature);
}
function buildWayForPayAcceptResponse(orderReference, secretKey, timestampSec = Math.floor(Date.now() / 1e3)) {
	return {
		orderReference,
		status: "accept",
		time: timestampSec,
		signature: signWayForPayFields([
			orderReference,
			"accept",
			timestampSec
		], secretKey)
	};
}
function mapWayForPayTransactionStatus(txStatus) {
	const normalized = txStatus.trim();
	if (normalized === "Approved") return "paid";
	if (normalized === "Refunded" || normalized === "Voided") return "refunded";
	if (normalized === "InProcessing" || normalized === "Pending" || normalized === "WaitingAuthComplete") return "pending";
	return "failed";
}
function detectImageMagicBytes(bytes) {
	if (bytes.length < 12) return null;
	if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "image/jpeg";
	if (bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71 && bytes[4] === 13 && bytes[5] === 10 && bytes[6] === 26 && bytes[7] === 10) return "image/png";
	if (bytes[0] === 82 && bytes[1] === 73 && bytes[2] === 70 && bytes[3] === 70 && bytes[8] === 87 && bytes[9] === 69 && bytes[10] === 66 && bytes[11] === 80) return "image/webp";
	return null;
}
function buildSandboxTokens(order) {
	if (order.provider !== "test_sandbox" || order.mode !== "test" || order.status !== "pending") return {};
	const payPayload = JSON.stringify({
		eventId: `evt-pay-${order.orderId}`,
		orderId: order.orderId,
		bookingId: order.bookingId,
		status: "paid",
		amount: order.amount,
		currency: order.currency,
		transactionRef: `SBX-${order.orderId.slice(-8)}`
	});
	const failPayload = JSON.stringify({
		eventId: `evt-fail-${order.orderId}`,
		orderId: order.orderId,
		bookingId: order.bookingId,
		status: "failed",
		amount: order.amount,
		currency: order.currency,
		transactionRef: `SBX-FAIL-${order.orderId.slice(-6)}`
	});
	return {
		sandboxWebhookPay: {
			payload: payPayload,
			signature: signSandboxPayload(payPayload)
		},
		sandboxWebhookFail: {
			payload: failPayload,
			signature: signSandboxPayload(failPayload)
		}
	};
}
async function handleWayForPayWebhook(rawBody) {
	const secretKey = process.env["WAYFORPAY_SECRET_KEY"]?.trim() ?? "";
	const configuredAccount = process.env["WAYFORPAY_MERCHANT_ACCOUNT"]?.trim() ?? "";
	if (!secretKey || !configuredAccount) return json({ error: "WAYFORPAY_MERCHANT_ACCOUNT або WAYFORPAY_SECRET_KEY не налаштовано на сервері" }, 503);
	let payload;
	try {
		payload = JSON.parse(rawBody);
	} catch {
		const params = new URLSearchParams(rawBody);
		const firstKey = Array.from(params.keys())[0];
		if (firstKey && firstKey.trim().startsWith("{")) try {
			payload = JSON.parse(firstKey);
		} catch {
			return json({ error: "Невалідний формат webhook WayForPay" }, 400);
		}
		else if (params.has("orderReference")) payload = Object.fromEntries(params.entries());
		else return json({ error: "Невалідний JSON у webhook WayForPay" }, 400);
	}
	const merchantAccount = String(payload["merchantAccount"] ?? "");
	const orderReference = String(payload["orderReference"] ?? "");
	const rawAmount = payload["amount"];
	const amountStr = rawAmount === void 0 || rawAmount === null ? "" : String(rawAmount);
	const amountNum = Number(rawAmount);
	const currency = String(payload["currency"] ?? "");
	const authCode = String(payload["authCode"] ?? "");
	const cardPan = String(payload["cardPan"] ?? "");
	const transactionStatus = String(payload["transactionStatus"] ?? "");
	const reasonCode = payload["reasonCode"] === void 0 || payload["reasonCode"] === null ? "" : String(payload["reasonCode"]);
	const merchantSignature = String(payload["merchantSignature"] ?? "");
	if (!merchantAccount || !orderReference || !transactionStatus || !Number.isFinite(amountNum)) return json({ error: "Відсутні обов'язкові поля webhook WayForPay" }, 400);
	const store = getPaymentStore();
	if (merchantAccount !== configuredAccount) {
		await store.appendAuditEvent({
			type: "webhook_rejected",
			orderId: orderReference,
			provider: "wayforpay",
			status: "rejected",
			details: "Невідповідність merchantAccount у webhook WayForPay"
		});
		return json({ error: "Невідповідність merchantAccount WayForPay" }, 401);
	}
	if (!verifyWayForPaySignature([
		merchantAccount,
		orderReference,
		amountStr,
		currency,
		authCode,
		cardPan,
		transactionStatus,
		reasonCode
	], merchantSignature, secretKey)) {
		await store.appendAuditEvent({
			type: "webhook_rejected",
			orderId: orderReference,
			provider: "wayforpay",
			status: "rejected",
			details: "Відхилено webhook WayForPay: недійсний HMAC-MD5 підпис"
		});
		return json({ error: "Недійсний криптографічний HMAC-MD5 підпис WayForPay" }, 401);
	}
	const nextStatus = mapWayForPayTransactionStatus(transactionStatus);
	const eventId = `wayforpay:${orderReference}:${transactionStatus}:${authCode}:${reasonCode}`;
	const applied = await store.applyWebhookEventAtomic({
		eventId,
		orderId: orderReference,
		provider: "wayforpay",
		nextStatus,
		transactionRef: authCode ? `WFP-${authCode}` : `WFP-${orderReference.slice(-8)}`,
		expectedAmount: amountNum,
		expectedCurrency: currency
	});
	if (!applied.ok) {
		await store.appendAuditEvent({
			type: "webhook_rejected",
			orderId: orderReference,
			provider: "wayforpay",
			status: "rejected",
			details: `Відхилено webhook WayForPay: ${applied.error}`
		});
		return json({ error: applied.error }, applied.code);
	}
	if (!applied.duplicate && applied.order?.status === "paid") await syncBookingPaymentConfirmedInSupabase(applied.order);
	return json(buildWayForPayAcceptResponse(orderReference, secretKey), 200, {
		"x-rovela-webhook-verified": "true",
		"x-rovela-webhook-duplicate": applied.duplicate ? "true" : "false",
		"x-rovela-order-status": applied.order?.status ?? nextStatus
	});
}
async function handleCommercialApi(request) {
	const url = new URL(request.url);
	const path = url.pathname;
	const method = request.method.toUpperCase();
	const store = getPaymentStore();
	if (path === "/api/health" && method === "GET") return json({
		ok: true,
		service: "rovela-commercial-api",
		storage: store.getMeta().engine,
		persistent: store.getMeta().persistent,
		ts: (/* @__PURE__ */ new Date()).toISOString()
	});
	if (path === "/api/public-config" && method === "GET") return json(getPublicSupabaseRuntimeConfig(), 200, { "cache-control": "no-store" });
	if (path === "/api/system/integrations" && method === "GET") {
		const cfg = getEnvConfig(url.origin);
		const modeFlags = await getPlatformModeFlags();
		const notice = "Оплата проживання на ROVVELA здійснюється безпосередньо власнику при заселенні або за взаємною домовленістю. Онлайн-оплата проживання вимкнена (livePaymentsEnabled = false). Дохід ROVVELA формується за рахунок комісії власників за фактично завершені проживання.";
		const vapid = getVapidConfig();
		return json({
			...cfg,
			defaultProviderFeePct: 0,
			dbAdminConfigured: isPgAdminConfigured() || isSupabaseServerConfigured(),
			pushConfigured: vapid.configured,
			vapidPublicKeyConfigured: Boolean(vapid.publicKey),
			cronSecretConfigured: Boolean(process.env["CRON_SECRET"]?.trim()),
			showDemoListings: modeFlags.showDemoListings,
			testModeEnabled: modeFlags.testModeEnabled,
			livePaymentsEnabled: false,
			liveChargesActive: false,
			stayPaymentModel: "direct_to_owner",
			hostCommissionOnlinePayEnabled: false,
			notice
		});
	}
	if (path === "/api/push/config" && method === "GET") {
		const vapid = getVapidConfig();
		return json({
			configured: vapid.configured,
			vapidPublicKey: vapid.publicKey
		}, 200, { "cache-control": "no-store" });
	}
	if (path === "/api/push/subscribe" && method === "POST") {
		const caller = await verifyBearerAuth(request);
		if (!caller) return json({ error: "Потрібна авторизація для активації push-сповіщень" }, 401);
		try {
			const body = await request.json();
			if (!body.subscription?.endpoint || !body.subscription?.keys?.p256dh || !body.subscription?.keys?.auth) return json({ error: "Відсутні дані push-підписки" }, 400);
			const res = await savePushSubscription({
				userAuthUid: caller.uid,
				userId: caller.uid,
				subscription: body.subscription,
				userAgent: request.headers.get("user-agent") ?? ""
			});
			if (!res.ok) return json({ error: res.error || "Не вдалося зберегти push-підписку" }, 400);
			return json({
				ok: true,
				persisted: res.persisted
			});
		} catch {
			return json({ error: "Некоректний JSON у запиті push-підписки" }, 400);
		}
	}
	if (path === "/api/push/unsubscribe" && method === "POST") {
		const caller = await verifyBearerAuth(request);
		if (!caller) return json({ error: "Потрібна авторизація" }, 401);
		try {
			const body = await request.json();
			await removePushSubscription({
				userAuthUid: caller.uid,
				endpoint: String(body.endpoint ?? "")
			});
			return json({ ok: true });
		} catch {
			return json({ error: "Некоректний JSON у запиті відписки" }, 400);
		}
	}
	if (path === "/api/push/send" && method === "POST") {
		const caller = await verifyBearerAuth(request);
		if (!caller) return json({ error: "Потрібна авторизація для надсилання push-сповіщень" }, 401);
		try {
			const body = await request.json();
			const title = String(body.title ?? "").trim().slice(0, 140);
			const text = String(body.body ?? "").trim().slice(0, 400);
			if (!title || !text) return json({ error: "Потрібні заголовок та текст push-сповіщення" }, 400);
			let resolvedTargetUserId = String(body.targetUserId ?? caller.uid).trim();
			let resolvedTargetUserUid = body.targetUserUid ? String(body.targetUserUid).trim() : void 0;
			const isSelfTarget = resolvedTargetUserId === caller.uid || resolvedTargetUserUid === caller.uid;
			if (!caller.isAdmin && !isSelfTarget) {
				const bookingId = String(body.bookingId ?? "").trim();
				if (!bookingId) return json({ error: "Надсилання push стороннім користувачам заборонено" }, 403);
				let bRow = null;
				if (isSupabaseServerConfigured()) {
					const sb = getSupabaseAdmin();
					if (sb) {
						const { data } = await sb.from("bookings").select("host_id, host_auth_uid, traveler_id, traveler_auth_uid").eq("id", bookingId).maybeSingle();
						if (data) bRow = {
							host_id: data["host_id"] ?? null,
							host_auth_uid: data["host_auth_uid"] ?? null,
							traveler_id: data["traveler_id"] ?? null,
							traveler_auth_uid: data["traveler_auth_uid"] ?? null
						};
					}
				} else {
					const sql = getPgAdmin();
					if (sql) {
						const [row] = await sql`
              select host_id, host_auth_uid::text as host_auth_uid, traveler_id, traveler_auth_uid::text as traveler_auth_uid
              from public.bookings
              where id = ${bookingId}
              limit 1
            `;
						bRow = row ?? null;
					}
				}
				if (!bRow) return json({ error: "Не вдалося підтвердити участь у цьому бронюванні" }, 403);
				const callerIsHost = bRow.host_auth_uid === caller.uid;
				const callerIsTraveler = bRow.traveler_auth_uid === caller.uid;
				if (!callerIsHost && !callerIsTraveler) return json({ error: "Ви не є учасником цього бронювання" }, 403);
				const counterpartId = callerIsHost ? bRow.traveler_id : bRow.host_id;
				const counterpartUid = callerIsHost ? bRow.traveler_auth_uid : bRow.host_auth_uid;
				if (!(counterpartUid && (resolvedTargetUserUid === counterpartUid || resolvedTargetUserId === counterpartUid) || counterpartId && resolvedTargetUserId === counterpartId) || !counterpartId && !counterpartUid) return json({ error: "Отримувач не є другою стороною цього бронювання" }, 403);
				resolvedTargetUserId = counterpartId ?? counterpartUid ?? resolvedTargetUserId;
				resolvedTargetUserUid = counterpartUid ?? void 0;
			}
			return json(await dispatchWebPushNotification({
				targetUserId: resolvedTargetUserId,
				...resolvedTargetUserUid ? { targetUserUid: resolvedTargetUserUid } : {},
				title,
				body: text,
				url: sanitizeRelativePushUrl(body.url),
				...body.tag ? { tag: String(body.tag).slice(0, 120) } : {},
				...body.bookingId ? { bookingId: String(body.bookingId).slice(0, 64) } : {}
			}), 200, { "cache-control": "no-store" });
		} catch {
			return json({ error: "Некоректний JSON у запиті push-сповіщення" }, 400);
		}
	}
	if (path === "/api/payments/audit" && method === "GET") {
		const caller = await verifyBearerAuth(request);
		if (!caller) return json({ error: "Потрібна авторизація Supabase" }, 401);
		if (!caller.isAdmin) return json({ error: "Доступ до фінансового аудиту дозволено лише адміністратору" }, 403);
		const [orders, auditEvents] = await Promise.all([store.listOrders(), store.listAuditEvents(150)]);
		return json({
			ok: true,
			orders,
			auditEvents
		});
	}
	if (path === "/api/geo/stats" && method === "GET") try {
		const geo = await loadUkraineGeoCatalog(url.origin);
		return json({
			ok: true,
			sources: geo.sources,
			stats: geo.stats
		});
	} catch (err) {
		return json({ error: err instanceof Error ? err.message : "Помилка завантаження геобази" }, 500);
	}
	if (path === "/api/geo/search" && method === "GET") try {
		const geo = await loadUkraineGeoCatalog(url.origin);
		const q = url.searchParams.get("q") ?? "";
		const regionId = url.searchParams.get("region") ?? void 0;
		const limit = Number(url.searchParams.get("limit") ?? 10);
		const includeRegions = url.searchParams.get("regions") !== "0";
		const items = searchUkraineLocations(geo, q, {
			regionId,
			limit: Number.isFinite(limit) ? limit : 10,
			includeRegions
		});
		return json({
			ok: true,
			query: q,
			totalCatalog: geo.stats.totalSettlements,
			items
		});
	} catch (err) {
		return json({ error: err instanceof Error ? err.message : "Помилка геопошуку" }, 500);
	}
	if (path === "/api/geo/nearby" && method === "GET") try {
		const geo = await loadUkraineGeoCatalog(url.origin);
		const lat = Number(url.searchParams.get("lat"));
		const lng = Number(url.searchParams.get("lng"));
		if (!Number.isFinite(lat) || !Number.isFinite(lng)) return json({ error: "Некоректні координати lat/lng" }, 400);
		const radiusKm = Number(url.searchParams.get("radiusKm") ?? 25);
		const limit = Number(url.searchParams.get("limit") ?? 8);
		const excludeCode = url.searchParams.get("excludeCode") ?? void 0;
		return json({
			ok: true,
			items: findNearbySettlements(geo, lat, lng, {
				radiusKm: Number.isFinite(radiusKm) ? radiusKm : 25,
				limit: Number.isFinite(limit) ? limit : 8,
				excludeCode
			})
		});
	} catch (err) {
		return json({ error: err instanceof Error ? err.message : "Помилка пошуку найближчих населених пунктів" }, 500);
	}
	if (path === "/api/geo/ip-locate" && method === "GET") {
		const parseCoord = (raw, min, max) => {
			if (!raw) return null;
			const n = Number(raw.trim());
			return Number.isFinite(n) && n >= min && n <= max ? n : null;
		};
		const decodeHeaderCity = (raw) => {
			if (!raw) return "";
			try {
				return decodeURIComponent(raw.trim());
			} catch {
				return raw.trim();
			}
		};
		const vercelLat = parseCoord(request.headers.get("x-vercel-ip-latitude"), -90, 90);
		const vercelLng = parseCoord(request.headers.get("x-vercel-ip-longitude"), -180, 180);
		if (vercelLat !== null && vercelLng !== null && (vercelLat !== 0 || vercelLng !== 0)) return json({
			ok: true,
			lat: vercelLat,
			lng: vercelLng,
			city: decodeHeaderCity(request.headers.get("x-vercel-ip-city")),
			countryCode: request.headers.get("x-vercel-ip-country")?.trim() || "",
			source: "vercel_ip"
		});
		const cfLat = parseCoord(request.headers.get("cf-iplatitude"), -90, 90);
		const cfLng = parseCoord(request.headers.get("cf-iplongitude"), -180, 180);
		if (cfLat !== null && cfLng !== null && (cfLat !== 0 || cfLng !== 0)) return json({
			ok: true,
			lat: cfLat,
			lng: cfLng,
			city: decodeHeaderCity(request.headers.get("cf-ipcity")),
			countryCode: request.headers.get("cf-ipcountry")?.trim() || "",
			source: "cloudflare_ip"
		});
		const isPrivateIp = (ip) => {
			const lower = ip.toLowerCase();
			return lower === "::1" || lower.startsWith("127.") || lower.startsWith("10.") || lower.startsWith("192.168.") || lower.startsWith("fc") || lower.startsWith("fd") || /^172\.(1[6-9]|2\d|3[01])\./.test(lower);
		};
		const forwardedRaw = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
		const realIpRaw = request.headers.get("x-real-ip")?.trim() ?? "";
		const candidateIp = forwardedRaw || realIpRaw;
		const validPublicIp = candidateIp && candidateIp.length <= 64 && /^[0-9a-fA-F:.]+$/.test(candidateIp) && !isPrivateIp(candidateIp) ? candidateIp : "";
		try {
			const controller = new AbortController();
			const timer = setTimeout(() => controller.abort(), 2500);
			const targetUrl = validPublicIp ? `https://ipwho.is/${encodeURIComponent(validPublicIp)}` : "https://ipwho.is/";
			const lookupRes = await fetch(targetUrl, {
				signal: controller.signal,
				headers: { accept: "application/json" }
			});
			clearTimeout(timer);
			if (lookupRes.ok) {
				const data = await lookupRes.json();
				if (data.success !== false && typeof data.latitude === "number" && typeof data.longitude === "number" && Number.isFinite(data.latitude) && Number.isFinite(data.longitude) && (data.latitude !== 0 || data.longitude !== 0)) return json({
					ok: true,
					lat: data.latitude,
					lng: data.longitude,
					city: typeof data.city === "string" ? data.city : "",
					countryCode: typeof data.country_code === "string" ? data.country_code : "",
					source: "ip_lookup"
				});
			}
		} catch {}
		return json({
			ok: false,
			reason: "ip_unavailable"
		}, 200);
	}
	if (path === "/api/bookings/quote" && method === "POST") try {
		const body = await request.json();
		if (!body.from || !body.to || typeof body.price !== "number" || body.price <= 0) return json({ error: "Некоректні параметри для розрахунку вартості" }, 400);
		const resolvedRate = typeof body.listingCommissionPct === "number" ? body.listingCommissionPct : typeof body.hostCommissionPct === "number" ? body.hostCommissionPct : typeof body.categoryCommissionPct === "number" ? body.categoryCommissionPct : typeof body.globalCommissionPct === "number" ? body.globalCommissionPct : Number(body.commissionPct ?? 10);
		const commissionPct = Math.min(50, Math.max(0, resolvedRate));
		const providerFeePct = Math.min(15, Math.max(0, Number(body.providerFeePct ?? 0)));
		const breakdown = calcPrice({
			price: body.price,
			seasonal: Array.isArray(body.seasonal) ? body.seasonal : [],
			includedGuests: Math.max(1, Number(body.includedGuests ?? 2)),
			extraGuestFee: Math.max(0, Number(body.extraGuestFee ?? 0))
		}, body.from, body.to, Math.max(1, Number(body.guests ?? 1)), commissionPct, providerFeePct);
		if (breakdown.nights <= 0) return json({ error: "Дата виїзду має бути пізніше дати заїзду" }, 400);
		const refundPreview = calcRefundQuote(breakdown.total, body.cancellation ?? "moderate", body.from);
		return json({
			verifiedByServer: true,
			stayPaymentModel: "direct_to_owner",
			currency: body.currency ?? "UAH",
			...breakdown,
			refundPreview
		});
	} catch {
		return json({ error: "Невірний JSON у запиті розрахунку" }, 400);
	}
	if (path === "/api/payments/create" && method === "POST") return json({
		error: "Онлайн-оплата проживання вимкнена. На ROVVELA оплата проживання здійснюється безпосередньо власнику при заселенні.",
		code: "STAY_ONLINE_PAYMENTS_DISABLED",
		stayPaymentModel: "direct_to_owner",
		livePaymentsEnabled: false
	}, 410);
	if (path.startsWith("/api/payments/status/") && method === "GET") {
		let orderId = "";
		try {
			orderId = decodeURIComponent(path.slice(21)).trim();
		} catch {
			return json({ error: "Некоректний ідентифікатор замовлення" }, 400);
		}
		if (!orderId || orderId.length > 128 || /[\r\n\0]/.test(orderId)) return json({ error: "Некоректний ідентифікатор замовлення" }, 400);
		const order = await store.getOrder(orderId);
		if (!order) return json({ error: "Платіжне замовлення не знайдено" }, 404);
		return json({
			order,
			...buildSandboxTokens(order)
		});
	}
	if (path === "/api/payments/check-status" && method === "POST") try {
		const orderId = (await request.json()).orderId?.trim();
		if (!orderId) return json({ error: "Потрібен orderId для перевірки статусу" }, 400);
		const order = await store.getOrder(orderId);
		if (!order) return json({ error: "Платіжне замовлення не знайдено" }, 404);
		if (order.provider === "wayforpay" && process.env["WAYFORPAY_MERCHANT_ACCOUNT"]?.trim() && process.env["WAYFORPAY_SECRET_KEY"]?.trim()) {
			const merchantAccount = process.env["WAYFORPAY_MERCHANT_ACCOUNT"].trim();
			const secretKey = process.env["WAYFORPAY_SECRET_KEY"].trim();
			const merchantSignature = signWayForPayFields([merchantAccount, order.orderId], secretKey);
			const wfpRes = await fetch("https://api.wayforpay.com/api", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({
					transactionType: "CHECK_STATUS",
					merchantAccount,
					orderReference: order.orderId,
					merchantSignature,
					apiVersion: 1
				})
			});
			if (!wfpRes.ok) return json({ error: `WayForPay CHECK_STATUS повернув HTTP ${wfpRes.status}` }, 502);
			const wfpData = await wfpRes.json();
			const txStatus = String(wfpData["transactionStatus"] ?? "");
			const respSig = String(wfpData["merchantSignature"] ?? "");
			if (respSig) {
				if (!verifyWayForPaySignature([
					String(wfpData["merchantAccount"] ?? merchantAccount),
					String(wfpData["orderReference"] ?? order.orderId),
					String(wfpData["amount"] ?? order.amount),
					String(wfpData["currency"] ?? order.currency),
					String(wfpData["authCode"] ?? ""),
					String(wfpData["cardPan"] ?? ""),
					txStatus,
					String(wfpData["reasonCode"] ?? "")
				], respSig, secretKey)) return json({ error: "Недійсний підпис відповіді WayForPay CHECK_STATUS" }, 502);
			}
			const respAmount = Number(wfpData["amount"]);
			if (Number.isFinite(respAmount) && respAmount > 0 && Math.abs(respAmount - order.amount) > .009) return json({ error: "Сума у відповіді WayForPay CHECK_STATUS не збігається із замовленням" }, 502);
			const mappedStatus = txStatus ? mapWayForPayTransactionStatus(txStatus) : order.status;
			const authCode = String(wfpData["authCode"] ?? "");
			const updated = await store.updateOrderStatusAtomic(order.orderId, {
				status: mappedStatus,
				webhookVerified: mappedStatus === "paid" || mappedStatus === "refunded",
				...authCode ? { transactionRef: `WFP-${authCode}` } : {}
			}) ?? order;
			return json({
				ok: true,
				provider: "wayforpay",
				providerStatus: txStatus || updated.status,
				reasonCode: wfpData["reasonCode"] ?? null,
				verified: true,
				order: updated
			});
		}
		return json({
			ok: true,
			provider: order.provider,
			providerStatus: order.status,
			verified: order.webhookVerified,
			order
		});
	} catch {
		return json({ error: "Помилка перевірки статусу платежу" }, 400);
	}
	if ((path === "/api/webhooks/wayforpay" || path === "/api/webhooks/webfp") && method === "POST") return handleWayForPayWebhook(await request.text());
	if (path === "/api/webhooks/payments" && method === "POST") {
		const providerParam = (url.searchParams.get("provider") ?? "test_sandbox").toLowerCase();
		const rawBody = await request.text();
		if (providerParam === "wayforpay" || providerParam === "webfp") return handleWayForPayWebhook(rawBody);
		if (providerParam === "liqpay") {
			const privateKey = process.env["LIQPAY_PRIVATE_KEY"]?.trim() ?? "";
			if (!privateKey) return json({ error: "LIQPAY_PRIVATE_KEY не налаштовано на сервері" }, 503);
			const params = new URLSearchParams(rawBody);
			const data = params.get("data") ?? "";
			if (!verifyLiqPaySignature(data, params.get("signature") ?? "", privateKey)) return json({ error: "Недійсний криптографічний підпис LiqPay" }, 401);
			const parsed = JSON.parse(Buffer.from(data, "base64").toString("utf8"));
			const eventId = `liqpay:${parsed.order_id}:${parsed.status}:${parsed.payment_id ?? ""}`;
			const nextStatus = parsed.status === "success" || parsed.status === "sandbox" ? "paid" : parsed.status === "reversed" ? "refunded" : "failed";
			const applied = await store.applyWebhookEventAtomic({
				eventId,
				orderId: parsed.order_id,
				provider: "liqpay",
				nextStatus,
				transactionRef: String(parsed.payment_id ?? parsed.order_id),
				...typeof parsed.amount === "number" ? { expectedAmount: parsed.amount } : {},
				...parsed.currency ? { expectedCurrency: parsed.currency } : {}
			});
			if (!applied.ok) return json({ error: applied.error }, applied.code);
			if (!applied.duplicate && applied.order?.status === "paid") await syncBookingPaymentConfirmedInSupabase(applied.order);
			return json({
				ok: true,
				verified: true,
				duplicate: applied.duplicate,
				order: applied.order
			});
		}
		if (!verifySandboxSignature(rawBody, request.headers.get("x-rovela-signature") ?? "")) return json({ error: "Недійсний HMAC-SHA256 підпис вебхука" }, 401);
		try {
			const event = JSON.parse(rawBody);
			if (!event.eventId || !event.orderId) return json({ error: "Некоректний формат вебхука" }, 400);
			const applied = await store.applyWebhookEventAtomic({
				eventId: event.eventId,
				orderId: event.orderId,
				provider: "test_sandbox",
				nextStatus: event.status,
				...event.transactionRef ? { transactionRef: event.transactionRef } : {},
				...typeof event.amount === "number" ? { expectedAmount: event.amount } : {},
				...event.currency ? { expectedCurrency: event.currency } : {}
			});
			if (!applied.ok) return json({ error: applied.error }, applied.code);
			if (!applied.duplicate && applied.order?.status === "paid") await syncBookingPaymentConfirmedInSupabase(applied.order);
			return json({
				ok: true,
				verified: true,
				duplicate: applied.duplicate,
				order: applied.order
			});
		} catch {
			return json({ error: "Невалідний JSON у тілі вебхука" }, 400);
		}
	}
	if (path === "/api/payments/refund" && method === "POST") {
		const caller = await verifyBearerAuth(request);
		if (!caller) return json({ error: "Потрібна авторизація Supabase для оформлення повернення" }, 401);
		try {
			const body = await request.json();
			if (!body.bookingId || typeof body.total !== "number" || !body.checkInDate) return json({ error: "Некоректні параметри повернення" }, 400);
			const initiator = body.initiator === "admin" && !caller.isAdmin ? "traveler" : body.initiator ?? "traveler";
			const refundIdempotencyKey = body.refundIdempotencyKey?.trim() || void 0;
			const existingRefund = await store.getRefundByBooking(body.bookingId, refundIdempotencyKey);
			if (existingRefund) return json({
				ok: true,
				duplicate: true,
				bookingId: body.bookingId,
				mode: existingRefund.mode,
				provider: existingRefund.provider,
				refundStatus: existingRefund.status,
				refundRef: existingRefund.refundRef,
				refundAmount: existingRefund.amount,
				refundPercent: existingRefund.refundPercent,
				reason: existingRefund.reason
			});
			const cfg = getEnvConfig(url.origin);
			const existingOrder = body.orderId ? await store.getOrder(body.orderId) : await store.getOrderByBooking(body.bookingId);
			const baseTotal = existingOrder?.amount ?? Math.max(0, Math.round(body.total));
			const alreadyRefunded = existingOrder?.refundedTotal ?? existingOrder?.refundAmount ?? 0;
			const remainingRefundable = Math.max(0, baseTotal - alreadyRefunded);
			if (existingOrder && remainingRefundable <= 0 && alreadyRefunded > 0) return json({ error: "За цим замовленням вже виконано повне повернення" }, 409);
			const policyQuote = calcRefundQuote(baseTotal, body.cancellation ?? "moderate", body.checkInDate, void 0, initiator);
			let refundAmount = policyQuote.refundAmount;
			let refundPercent = policyQuote.refundPercent;
			let reason = body.reason?.trim() || policyQuote.reason;
			if (typeof body.requestedRefundAmount === "number") {
				if (!caller.isAdmin && initiator !== "admin") return json({ error: "Довільна сума часткового повернення доступна лише адміністратору" }, 403);
				const customAmt = Math.round(body.requestedRefundAmount);
				if (!Number.isFinite(customAmt) || customAmt <= 0) return json({ error: "Сума повернення має бути більшою за 0" }, 400);
				if (customAmt > remainingRefundable) return json({ error: `Сума повернення (${customAmt}) перевищує залишок до повернення (${remainingRefundable})` }, 400);
				refundAmount = customAmt;
				refundPercent = baseTotal > 0 ? Math.round(customAmt / baseTotal * 100) : 0;
				if (!body.reason?.trim()) reason = customAmt < baseTotal ? `Часткове повернення адміністратором (${refundPercent}%).` : "Повне повернення адміністратором (100%).";
			} else if (refundAmount > remainingRefundable) {
				refundAmount = remainingRefundable;
				refundPercent = baseTotal > 0 ? Math.round(refundAmount / baseTotal * 100) : 0;
			}
			const isPartial = refundAmount > 0 && alreadyRefunded + refundAmount < baseTotal;
			let providerRefundStatus = refundAmount > 0 ? cfg.paymentMode === "live" ? "processing" : isPartial ? "sandbox_partial_refunded" : "sandbox_refunded" : "no_refund_due";
			let refundRef = refundAmount > 0 ? `REF-${body.bookingId}-${Date.now().toString(36).toUpperCase()}` : "";
			if (existingOrder?.provider === "wayforpay" && refundAmount > 0 && process.env["WAYFORPAY_MERCHANT_ACCOUNT"]?.trim() && process.env["WAYFORPAY_SECRET_KEY"]?.trim()) {
				const merchantAccount = process.env["WAYFORPAY_MERCHANT_ACCOUNT"].trim();
				const secretKey = process.env["WAYFORPAY_SECRET_KEY"].trim();
				const merchantSignature = signWayForPayFields([
					merchantAccount,
					existingOrder.orderId,
					refundAmount,
					existingOrder.currency
				], secretKey);
				const wfpRes = await fetch("https://api.wayforpay.com/api", {
					method: "POST",
					headers: { "content-type": "application/json" },
					body: JSON.stringify({
						transactionType: "REFUND",
						merchantAccount,
						orderReference: existingOrder.orderId,
						amount: refundAmount,
						currency: existingOrder.currency,
						comment: reason,
						merchantSignature,
						apiVersion: 1
					})
				});
				if (!wfpRes.ok) return json({ error: `WayForPay REFUND повернув HTTP ${wfpRes.status}` }, 502);
				const wfpData = await wfpRes.json();
				if (wfpData.merchantSignature) {
					if (!verifyWayForPaySignature([
						wfpData.merchantAccount ?? merchantAccount,
						wfpData.orderReference ?? existingOrder.orderId,
						wfpData.transactionStatus ?? "",
						wfpData.reasonCode ?? ""
					], wfpData.merchantSignature, secretKey)) return json({ error: "Недійсний підпис відповіді WayForPay REFUND" }, 502);
				}
				if (!(wfpData.transactionStatus === "Refunded" || wfpData.transactionStatus === "Voided" || wfpData.reasonCode === 1100)) return json({ error: `WayForPay відхилив повернення (${wfpData.reason || wfpData.transactionStatus || "error"})` }, 502);
				providerRefundStatus = existingOrder.mode === "test" ? isPartial ? "wayforpay_test_partial_refunded" : "wayforpay_test_refunded" : isPartial ? "wayforpay_partial_refunded" : "wayforpay_refunded";
				refundRef = `WFP-REF-${existingOrder.orderId.slice(-8)}-${Date.now().toString(36).slice(-4).toUpperCase()}`;
			}
			const { refund, duplicate, order: updatedOrder } = await store.recordRefundAtomic(body.bookingId, (order) => ({
				refundRef,
				...refundIdempotencyKey ? { idempotencyKey: refundIdempotencyKey } : {},
				bookingId: body.bookingId,
				...order ? { orderId: order.orderId } : {},
				amount: refundAmount,
				refundPercent,
				currency: order?.currency ?? "UAH",
				reason,
				provider: order?.provider ?? cfg.activeProvider,
				mode: order?.mode ?? cfg.paymentMode,
				status: providerRefundStatus,
				createdAt: (/* @__PURE__ */ new Date()).toISOString(),
				initiator
			}), {
				...refundIdempotencyKey ? { refundIdempotencyKey } : {},
				...existingOrder ? { orderId: existingOrder.orderId } : {}
			});
			return json({
				ok: true,
				duplicate,
				bookingId: body.bookingId,
				mode: refund.mode,
				provider: refund.provider,
				refundStatus: refund.status,
				refundRef: refund.refundRef,
				isPartial,
				cumulativeRefunded: updatedOrder?.refundedTotal ?? refund.amount,
				remainingRefundable: Math.max(0, baseTotal - (updatedOrder?.refundedTotal ?? refund.amount)),
				cancellation: policyQuote.cancellation,
				daysUntilCheckIn: policyQuote.daysUntilCheckIn,
				refundPercent: refund.refundPercent,
				refundAmount: refund.amount,
				retainedAmount: Math.max(0, baseTotal - (updatedOrder?.refundedTotal ?? refund.amount)),
				reason: refund.reason
			});
		} catch {
			return json({ error: "Помилка оформлення повернення" }, 400);
		}
	}
	if (path === "/api/payouts/provider-dispatch" && method === "POST") {
		const caller = await verifyBearerAuth(request);
		if (!caller) return json({ error: "Потрібна авторизація адміністратора" }, 401);
		if (!caller.isAdmin) return json({ error: "Недостатньо прав: виплати доступні лише адміністратору ROVVELA CONTROL" }, 403);
		try {
			const body = await request.json();
			if (!body.payoutRequestId || !body.destination || !body.amount || body.amount <= 0) return json({ error: "Некоректні реквізити для виплати" }, 400);
			const cfg = getEnvConfig(url.origin);
			if (cfg.wayforpayPayoutsEnabled) {
				const cleanDest = body.destination.replace(/\s+/g, "").toUpperCase();
				const cleanOkpo = (body.okpo ?? "").replace(/\s+/g, "");
				const validationErr = validatePayoutRequisites({
					method: body.method ?? (cleanDest.startsWith("UA") ? "iban" : "card"),
					destination: cleanDest,
					okpo: cleanOkpo,
					recipientName: body.recipientName
				});
				if (validationErr) return json({ error: validationErr }, 400);
				if (!cleanDest.startsWith("UA") || !cleanOkpo) return json({ error: "Для виплати через WayForPay P2P_ACCOUNT обов'язкові коректний IBAN (UA...) та ЄДРПОУ/ІПН отримувача." }, 400);
				const merchantAccount = process.env["WAYFORPAY_MERCHANT_ACCOUNT"].trim();
				const secretKey = process.env["WAYFORPAY_SECRET_KEY"].trim();
				const merchantSignature = signWayForPayFields([
					merchantAccount,
					body.payoutRequestId,
					body.amount,
					body.currency,
					cleanDest,
					cleanOkpo,
					body.recipientName.trim()
				], secretKey);
				const wfpRes = await fetch("https://api.wayforpay.com/api", {
					method: "POST",
					headers: { "content-type": "application/json" },
					body: JSON.stringify({
						transactionType: "P2P_ACCOUNT",
						merchantAccount,
						orderReference: body.payoutRequestId,
						amount: body.amount,
						currency: body.currency,
						iban: cleanDest,
						okpo: cleanOkpo,
						accountName: body.recipientName.trim(),
						description: `Виплата власнику ROVVELA ${body.payoutRequestId}`,
						merchantSignature,
						apiVersion: 1
					})
				});
				if (!wfpRes.ok) return json({
					dispatched: false,
					automatedPayoutsAvailable: true,
					payoutApiStatus: "provider_error",
					mode: "provider_api",
					status: "provider_error",
					message: `WayForPay P2P_ACCOUNT повернув HTTP ${wfpRes.status}`
				}, 502);
				const wfpData = await wfpRes.json();
				if (!(wfpData.transactionStatus === "Approved" || wfpData.reasonCode === 1100)) return json({
					dispatched: false,
					automatedPayoutsAvailable: true,
					payoutApiStatus: "provider_rejected",
					mode: "provider_api",
					status: "provider_error",
					message: `WayForPay P2P_ACCOUNT відхилив виплату: ${wfpData.reason || wfpData.transactionStatus || "error"}`
				}, 502);
				const transferRef = wfpData.authCode ? `WFP-P2P-${wfpData.authCode}` : `WFP-P2P-${body.payoutRequestId}`;
				await store.appendAuditEvent({
					type: "payout_dispatched",
					bookingId: body.payoutRequestId,
					amount: body.amount,
					currency: body.currency,
					provider: "wayforpay",
					status: "paid",
					details: `Виконано WayForPay P2P_ACCOUNT переказ ${transferRef}`
				});
				return json({
					dispatched: true,
					automatedPayoutsAvailable: true,
					payoutApiStatus: "connected",
					mode: "provider_api",
					status: "paid",
					transferRef
				});
			}
			if (!cfg.payoutApiConfigured) return json({
				dispatched: false,
				automatedPayoutsAvailable: false,
				payoutApiStatus: "not_connected",
				mode: "manual_bank",
				status: "manual_confirmation_required",
				message: "Автоматичний платіжний API виплат не підключено (WAYFORPAY_PAYOUTS_ENABLED=false, PAYOUT_API_URL відсутній). Проведіть реальний переказ через банк та введіть підтверджений номер квитанції (IBAN/транзакції) для зміни статусу на «Виплачено»."
			});
			const payoutUrlRaw = process.env["PAYOUT_API_URL"];
			let payoutUrlObj;
			try {
				payoutUrlObj = new URL(payoutUrlRaw);
			} catch {
				return json({ error: "Некоректний формат PAYOUT_API_URL на сервері" }, 500);
			}
			if (payoutUrlObj.protocol !== "https:" || /^(169\.254\.|127\.|10\.|192\.168\.|localhost$)/i.test(payoutUrlObj.hostname)) return json({ error: "PAYOUT_API_URL має використовувати безпечний HTTPS-адрес" }, 500);
			const resp = await fetch(payoutUrlObj.toString(), {
				method: "POST",
				headers: {
					"content-type": "application/json",
					authorization: `Bearer ${process.env["PAYOUT_API_KEY"]}`
				},
				body: JSON.stringify(body)
			});
			if (!resp.ok) return json({
				dispatched: false,
				automatedPayoutsAvailable: true,
				payoutApiStatus: "provider_error",
				mode: "provider_api",
				status: "provider_error",
				message: `Провайдер виплат повернув статус ${resp.status}`
			}, 502);
			const providerResp = await resp.json();
			if (!providerResp.transferRef || providerResp.transferRef.trim().length < 4) return json({
				dispatched: false,
				automatedPayoutsAvailable: true,
				payoutApiStatus: "provider_missing_ref",
				mode: "provider_api",
				status: "provider_error",
				message: "Провайдер виплат не повернув підтверджений номер транзакції (transferRef)."
			}, 502);
			await store.appendAuditEvent({
				type: "payout_dispatched",
				bookingId: body.payoutRequestId,
				amount: body.amount,
				currency: body.currency,
				provider: "external_payout_api",
				status: "paid",
				details: `Виконано зовнішній переказ ${providerResp.transferRef.trim()}`
			});
			return json({
				dispatched: true,
				automatedPayoutsAvailable: true,
				payoutApiStatus: "connected",
				mode: "provider_api",
				status: "paid",
				transferRef: providerResp.transferRef.trim()
			});
		} catch {
			return json({ error: "Помилка обробки запиту на виплату" }, 400);
		}
	}
	if (path === "/api/notifications/send" && method === "POST") {
		const caller = await verifyBearerAuth(request);
		if (!caller) return json({ error: "Потрібна авторизація для надсилання сповіщень" }, 401);
		try {
			const body = await request.json();
			const cleanSubject = String(body.subject ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, 200);
			const cleanText = String(body.text ?? "").trim().slice(0, 4e3);
			const cleanEvent = String(body.event ?? "notification").replace(/[^a-zA-Z0-9_.:-]/g, "").slice(0, 80);
			if (!cleanSubject || !cleanText) return json({ error: "Потрібні тема та текст повідомлення" }, 400);
			const resendKey = process.env["RESEND_API_KEY"]?.trim();
			const webhookUrl = process.env["EMAIL_WEBHOOK_URL"]?.trim();
			const fromAddress = process.env["EMAIL_FROM"]?.trim() || SITE_EMAILS.defaultFrom;
			const cleanTo = String(body.to ?? "").replace(/[\r\n]+/g, "").trim();
			const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanTo) && cleanTo.length <= 254;
			if (!cleanTo || !isValidEmail) return json({
				delivered: false,
				emailStatus: "not_applicable",
				provider: "none",
				note: "Отримувач не має коректної електронної пошти для надсилання."
			});
			if ((resendKey || webhookUrl) && !caller.isAdmin && !caller.canHost && caller.email.toLowerCase() !== cleanTo.toLowerCase()) return json({ error: "Надсилання листів стороннім отримувачам обмежено політикою безпеки" }, 403);
			if (resendKey) {
				const res = await fetch("https://api.resend.com/emails", {
					method: "POST",
					headers: {
						"content-type": "application/json",
						authorization: `Bearer ${resendKey}`
					},
					body: JSON.stringify({
						from: fromAddress,
						to: [cleanTo],
						subject: cleanSubject,
						text: cleanText
					})
				});
				if (!res.ok) return json({
					delivered: false,
					emailStatus: "failed",
					provider: "resend",
					note: `Помилка Resend API (${res.status})`
				});
				return json({
					delivered: true,
					emailStatus: "sent",
					provider: "resend",
					note: "Лист успішно надіслано через Resend."
				});
			}
			if (webhookUrl) {
				let parsedWebhook;
				try {
					parsedWebhook = new URL(webhookUrl);
				} catch {
					return json({
						delivered: false,
						emailStatus: "failed",
						provider: "webhook",
						note: "Некоректний EMAIL_WEBHOOK_URL у конфігурації сервера."
					});
				}
				if (parsedWebhook.protocol !== "https:" || /^(169\.254\.|127\.|10\.|192\.168\.|localhost$)/i.test(parsedWebhook.hostname)) return json({
					delivered: false,
					emailStatus: "failed",
					provider: "webhook",
					note: "EMAIL_WEBHOOK_URL має вказувати на зовнішній HTTPS-endpoint."
				});
				const res = await fetch(parsedWebhook.toString(), {
					method: "POST",
					headers: { "content-type": "application/json" },
					body: JSON.stringify({
						from: fromAddress,
						to: cleanTo,
						subject: cleanSubject,
						text: cleanText,
						event: cleanEvent
					})
				});
				if (!res.ok) return json({
					delivered: false,
					emailStatus: "failed",
					provider: "webhook",
					note: `Помилка поштового вебхука (${res.status})`
				});
				return json({
					delivered: true,
					emailStatus: "sent",
					provider: "webhook",
					note: "Лист передано у поштовий шлюз."
				});
			}
			return json({
				delivered: false,
				emailStatus: "queued_unconfigured",
				provider: "none",
				note: "Email не підключено (RESEND_API_KEY або EMAIL_WEBHOOK_URL не задані). Сповіщення збережено в кабінеті ROVVELA зі статусом очікування підключення пошти."
			});
		} catch {
			return json({ error: "Помилка сервісу сповіщень" }, 400);
		}
	}
	if (path === "/api/uploads/validate" && method === "POST") try {
		const body = await request.json();
		const MAX_BYTES = 10485760;
		const allowedMimes = /* @__PURE__ */ new Set([
			"image/jpeg",
			"image/png",
			"image/webp"
		]);
		if (!body.fileName || typeof body.sizeBytes !== "number" || body.sizeBytes <= 0) return json({
			valid: false,
			error: "Некоректний файл зображення"
		}, 400);
		if (body.sizeBytes > MAX_BYTES) return json({
			valid: false,
			error: "Максимальний розмір одного фото — 10 МБ"
		}, 400);
		if (!allowedMimes.has(body.mimeType)) return json({
			valid: false,
			error: "Дозволені лише зображення JPG, PNG або WebP (SVG/скрипти заборонені)"
		}, 400);
		const detected = detectImageMagicBytes(new Uint8Array(Buffer.from(body.headerBase64 || "", "base64")));
		if (!detected) return json({
			valid: false,
			error: "Вміст файлу не відповідає дійсному формату JPG/PNG/WebP. Завантаження заблоковано."
		}, 400);
		return json({
			valid: true,
			detectedMime: detected,
			maxSizeMb: 10
		});
	} catch {
		return json({
			valid: false,
			error: "Помилка перевірки файлу"
		}, 400);
	}
	if (path === "/api/admin/testers" && method === "POST") {
		const caller = await verifyBearerAuth(request);
		if (!caller) return json({ error: "Потрібна авторизація адміністратора" }, 401);
		if (!caller.isAdmin) return json({ error: "Керування тестувальниками дозволено лише адміністратору" }, 403);
		try {
			const body = await request.json();
			const userId = body.userId?.trim();
			if (!userId || typeof body.isTester !== "boolean") return json({ error: "Вкажіть userId та boolean isTester" }, 400);
			const sql = getPgAdmin();
			const sb = getSupabaseAdmin();
			if (sql) {
				const target = (await sql`
          update public.profiles
          set is_tester = ${body.isTester}, updated_at = now()
          where id = ${userId} or auth_user_id::text = ${userId}
          returning id, full_name, is_tester
        `)[0];
				if (!target) return json({ error: "Користувача не знайдено" }, 404);
				await sql`
          insert into public.admin_logs (id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result)
          values (
            ${`au-${Date.now().toString(36)}`},
            ${caller.uid},
            ${caller.uid}::uuid,
            ${caller.email || "Адміністратор"},
            ${body.isTester ? "Надано права тестувальника (TEST MODE)" : "Відкликано права тестувальника (TEST MODE)"},
            ${"profile"},
            ${target.id},
            ${"success"}
          )
        `;
				return json({
					ok: true,
					userId: target.id,
					isTester: target.is_tester
				});
			}
			if (sb) {
				const { error } = await sb.from("profiles").update({ is_tester: body.isTester }).eq("id", userId);
				if (error) return json({ error: error.message }, 400);
				return json({
					ok: true,
					userId,
					isTester: body.isTester
				});
			}
			return json({
				ok: true,
				userId,
				isTester: body.isTester,
				localOnly: true
			});
		} catch {
			return json({ error: "Помилка оновлення прав тестувальника" }, 400);
		}
	}
	if (path === "/api/admin/platform-modes" && method === "POST") {
		const caller = await verifyBearerAuth(request);
		if (!caller) return json({ error: "Потрібна авторизація адміністратора" }, 401);
		if (!caller.isAdmin) return json({ error: "Керування режимами платформи дозволено лише адміністратору" }, 403);
		try {
			const body = await request.json();
			if (body.livePaymentsEnabled === true) return json({
				error: "Онлайн-оплата проживання вимкнена бізнес-моделлю ROVVELA (оплата безпосередньо власнику при заселенні).",
				code: "STAY_ONLINE_PAYMENTS_DISABLED"
			}, 400);
			const sql = getPgAdmin();
			if (sql) {
				const [updated] = await sql`
          update public.platform_settings
          set
            show_demo_listings = false,
            test_mode_enabled = coalesce(${body.testModeEnabled ?? null}::boolean, test_mode_enabled),
            live_payments_enabled = false,
            updated_at = now()
          where id = ${"platform"}
          returning show_demo_listings, test_mode_enabled, live_payments_enabled
        `;
				await sql`
          insert into public.admin_logs (id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result)
          values (
            ${`au-${Date.now().toString(36)}`},
            ${caller.uid},
            ${caller.uid}::uuid,
            ${caller.email || "Адміністратор"},
            ${"Оновлено режими платформи"},
            ${"platform_settings"},
            ${"platform"},
            ${"success"}
          )
        `;
				return json({
					ok: true,
					showDemoListings: false,
					testModeEnabled: updated?.test_mode_enabled !== false,
					livePaymentsEnabled: false
				});
			}
			return json({
				ok: true,
				showDemoListings: false,
				testModeEnabled: body.testModeEnabled ?? true,
				livePaymentsEnabled: false,
				localOnly: true
			});
		} catch {
			return json({ error: "Помилка оновлення режимів платформи" }, 400);
		}
	}
	if (path === "/api/admin/test-data/cleanup" && method === "POST") {
		const caller = await verifyBearerAuth(request);
		if (!caller) return json({ error: "Потрібна авторизація адміністратора" }, 401);
		if (!caller.isAdmin) return json({ error: "Очищення тестових даних дозволено лише адміністратору" }, 403);
		try {
			const storePurge = await store.purgeTestOrders();
			let dbDeleted = {
				payment_transactions: 0,
				payments: 0,
				bookings: 0,
				notifications: 0,
				listings: 0
			};
			const sql = getPgAdmin();
			if (sql) {
				const [res] = await sql`
          select public.cleanup_test_data_atomic() as result
        `;
				if (res?.result?.deleted) dbDeleted = res.result.deleted;
				await sql`
          insert into public.admin_logs (id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result)
          values (
            ${`au-${Date.now().toString(36)}`},
            ${caller.uid},
            ${caller.uid}::uuid,
            ${caller.email || "Адміністратор"},
            ${"Очищено тестові дані (TEST MODE)"},
            ${"test_data"},
            ${JSON.stringify(dbDeleted)},
            ${"success"}
          )
        `;
			} else if (isSupabaseServerConfigured()) {
				const sb = getSupabaseAdmin();
				if (sb) {
					const { data } = await sb.rpc("cleanup_test_data_atomic");
					if (data && typeof data === "object" && "deleted" in data) dbDeleted = data.deleted;
				}
			}
			return json({
				ok: true,
				deleted: {
					...dbDeleted,
					sandboxOrders: storePurge.ordersRemoved
				}
			});
		} catch {
			return json({ error: "Помилка очищення тестових даних" }, 500);
		}
	}
	if (path === "/api/admin/access" && method === "GET") {
		const caller = await verifyBearerAuth(request);
		if (!caller) return json({
			authorized: false,
			error: "Потрібна авторизація"
		}, 401);
		if (!caller.emailVerified) return json({
			authorized: false,
			error: "Необхідно підтвердити електронну пошту"
		}, 403);
		if (!caller.isAdmin) return json({
			authorized: false,
			role: caller.role ?? "traveler",
			error: "Доступ лише для адміністраторів"
		}, 403);
		return json({
			authorized: true,
			uid: caller.uid,
			email: caller.email,
			role: "admin"
		});
	}
	if (path === "/api/commissions/calculate" && method === "POST") try {
		const body = await request.json();
		const total = Number(body.total ?? 0);
		if (!Number.isFinite(total) || total <= 0) return json({ error: "Некоректна сума бронювання для розрахунку комісії" }, 400);
		const priorityApplied = typeof body.listingCommissionPct === "number" ? "listing" : typeof body.hostCommissionPct === "number" ? "host" : typeof body.categoryCommissionPct === "number" ? "category" : typeof body.globalCommissionPct === "number" ? "global" : "default";
		const commissionPct = resolveEffectiveCommissionPct({
			commissionPct: typeof body.globalCommissionPct === "number" ? body.globalCommissionPct : 10,
			...typeof body.categoryCommissionPct === "number" ? { categoryCommissions: { house: body.categoryCommissionPct } } : {}
		}, {
			category: "house",
			...typeof body.listingCommissionPct === "number" ? { commissionOverridePct: body.listingCommissionPct } : {}
		}, typeof body.hostCommissionPct === "number" ? { commissionOverridePct: body.hostCommissionPct } : null);
		const commissionAmount = Math.round(total * commissionPct / 100);
		const hostNetEstimate = Math.max(0, Math.round(total) - commissionAmount);
		return json({
			verifiedByServer: true,
			total: Math.round(total),
			commissionPct,
			commissionAmount,
			hostNetEstimate,
			priorityApplied
		});
	} catch {
		return json({ error: "Невірний JSON у запиті розрахунку комісії" }, 400);
	}
	if (path.startsWith("/api/ical/export/") && method === "GET") {
		let rawListingSegment = "";
		try {
			rawListingSegment = decodeURIComponent(path.slice(17)).trim();
		} catch {
			return json({ error: "Некоректний ідентифікатор об'єкта" }, 400);
		}
		const listingId = rawListingSegment.replace(/\.ics$/i, "").trim();
		const token = (url.searchParams.get("token") ?? "").trim();
		if (!listingId || listingId.length > 128 || /[\r\n\0/]/.test(listingId)) return json({ error: "Некоректний ідентифікатор об'єкта" }, 400);
		if (!token || token.length < 16) return json({ error: "Відсутній або недійсний токен експорту iCal" }, 403);
		const mem = icalExportMemoryRegistry.get(listingId);
		if (mem) {
			if (!safeHexEqual(mem.token, token)) return json({ error: "Недійсний або відкликаний токен експорту iCal" }, 403);
			const icsBody = buildListingIcsFeed({
				listing: {
					id: mem.listingId,
					title: mem.title,
					blockedDates: mem.blockedDates
				},
				bookings: mem.bookings
			});
			return new Response(icsBody, {
				status: 200,
				headers: {
					"content-type": "text/calendar; charset=utf-8",
					"content-disposition": `inline; filename="rovvela-${listingId.replace(/[^a-zA-Z0-9_-]/g, "")}.ics"`,
					"cache-control": "no-store, max-age=0"
				}
			});
		}
		try {
			const sql = getPgAdmin();
			const sb = isSupabaseServerConfigured() ? getSupabaseAdmin() : null;
			let storedToken = "";
			let listingTitle = listingId;
			let blockedDates = [];
			let bookings = [];
			if (sql) {
				const [tokRow] = await sql`
          select export_token from public.listing_ical_tokens where listing_id = ${listingId} limit 1
        `;
				storedToken = tokRow?.export_token ?? "";
				if (!storedToken || !safeHexEqual(storedToken, token)) return json({ error: "Недійсний або відкликаний токен експорту iCal" }, 403);
				const [lRow] = await sql`
          select title from public.listings where id = ${listingId} limit 1
        `;
				listingTitle = lRow?.title ?? listingId;
				bookings = (await sql`
          select id, status, check_in::text as check_in, check_out::text as check_out, coalesce(is_test, false) as is_test
          from public.bookings
          where listing_id = ${listingId}
            and coalesce(is_test, false) = false
            and status in ('confirmed', 'checked_in', 'awaiting_stay_confirmation')
        `).map((r) => ({
					id: r.id,
					listingId,
					status: r.status,
					from: r.check_in.slice(0, 10),
					to: r.check_out.slice(0, 10),
					isTest: r.is_test
				}));
				blockedDates = (await sql`
          select day::text as day from public.availability
          where listing_id = ${listingId} and status = 'blocked'
        `).map((r) => r.day.slice(0, 10));
			} else if (sb) {
				const { data: tokData } = await sb.from("listing_ical_tokens").select("export_token").eq("listing_id", listingId).maybeSingle();
				storedToken = String(tokData?.export_token ?? "");
				if (!storedToken || !safeHexEqual(storedToken, token)) return json({ error: "Недійсний або відкликаний токен експорту iCal" }, 403);
				const { data: lData } = await sb.from("listings").select("title").eq("id", listingId).maybeSingle();
				listingTitle = String(lData?.title ?? listingId);
				const { data: bData } = await sb.from("bookings").select("id, status, check_in, check_out, is_test").eq("listing_id", listingId).in("status", [
					"confirmed",
					"checked_in",
					"awaiting_stay_confirmation"
				]);
				bookings = (bData ?? []).filter((r) => !r["is_test"]).map((r) => ({
					id: String(r["id"]),
					listingId,
					status: String(r["status"]),
					from: String(r["check_in"]).slice(0, 10),
					to: String(r["check_out"]).slice(0, 10)
				}));
				const { data: avData } = await sb.from("availability").select("day").eq("listing_id", listingId).eq("status", "blocked");
				blockedDates = (avData ?? []).map((r) => String(r.day).slice(0, 10));
			} else return json({ error: "Серверний експорт iCal потребує підключеної бази даних" }, 503);
			const icsBody = buildListingIcsFeed({
				listing: {
					id: listingId,
					title: listingTitle,
					blockedDates
				},
				bookings
			});
			return new Response(icsBody, {
				status: 200,
				headers: {
					"content-type": "text/calendar; charset=utf-8",
					"content-disposition": `inline; filename="rovvela-${listingId.replace(/[^a-zA-Z0-9_-]/g, "")}.ics"`,
					"cache-control": "no-store, max-age=0"
				}
			});
		} catch (err) {
			return json({ error: err instanceof Error ? err.message : "Помилка генерації iCal-експорту" }, 500);
		}
	}
	if (path === "/api/ical/sync" && method === "POST") {
		const caller = await verifyBearerAuth(request);
		if (!caller) return json({ error: "Потрібна авторизація для синхронізації зовнішнього календаря" }, 401);
		try {
			const body = await request.json();
			const listingId = String(body.listingId ?? "").trim();
			const feedId = String(body.feedId ?? "").trim() || `feed-${Date.now().toString(36)}`;
			const feedUrl = String(body.feedUrl ?? "").trim();
			if (!listingId) return json({ error: "Вкажіть ідентифікатор об'єкта (listingId)" }, 400);
			const urlCheck = validateIcalFeedUrl(feedUrl);
			if (!urlCheck.ok || !urlCheck.normalizedUrl) return json({ error: urlCheck.error ?? "Невалідний URL iCal-календаря" }, 400);
			const sql = getPgAdmin();
			const sb = isSupabaseServerConfigured() ? getSupabaseAdmin() : null;
			if (!caller.isAdmin && (sql || sb)) {
				let isOwner = false;
				if (sql) {
					const [row] = await sql`
            select exists (
              select 1
              from public.listings l
              where l.id = ${listingId}
                and l.deleted_at is null
                and l.status <> 'deleted'
                and (
                  l.host_auth_uid = ${caller.uid}::uuid
                  or exists (
                    select 1
                    from public.profiles p
                    where p.id = l.host_id
                      and p.auth_user_id = ${caller.uid}::uuid
                      and p.status = 'active'
                  )
                )
            ) as is_owner
          `;
					isOwner = Boolean(row?.is_owner);
				} else if (sb) {
					const { data: listingRow } = await sb.from("listings").select("host_id, host_auth_uid, deleted_at, status").eq("id", listingId).maybeSingle();
					const typedListing = listingRow;
					if (typedListing && !typedListing.deleted_at && typedListing.status !== "deleted") {
						if (typedListing.host_auth_uid === caller.uid) isOwner = true;
						else if (typedListing.host_id) {
							const { data: profileRow } = await sb.from("profiles").select("id").eq("id", typedListing.host_id).eq("auth_user_id", caller.uid).eq("status", "active").maybeSingle();
							isOwner = Boolean(profileRow);
						}
					}
				}
				if (!isOwner) return json({ error: "Ви можете синхронізувати календарі лише власних об'єктів" }, 403);
			}
			if (sql || sb) try {
				let existingFeedListingId = null;
				if (sql) {
					const [feedRow] = await sql`
              select listing_id from public.listing_ical_feeds where id = ${feedId} limit 1
            `;
					existingFeedListingId = feedRow?.listing_id ?? null;
				} else if (sb) {
					const { data: feedRow } = await sb.from("listing_ical_feeds").select("listing_id").eq("id", feedId).maybeSingle();
					existingFeedListingId = feedRow?.listing_id ?? null;
				}
				if (existingFeedListingId && existingFeedListingId !== listingId) return json({ error: "iCal-фід належить іншому об'єкту та не може бути прив'язаний сюди" }, 403);
			} catch {}
			const events = parseIcsEvents(await fetchExternalIcsSafe(urlCheck.normalizedUrl));
			const platform = body.sourcePlatform === "airbnb" || body.sourcePlatform === "booking" ? body.sourcePlatform : detectIcalSourcePlatform(urlCheck.normalizedUrl);
			const syncedAt = (/* @__PURE__ */ new Date()).toISOString();
			const blocks = buildBlocksFromIcsEvents(listingId, feedId, platform, events, syncedAt);
			const rpcBlocksPayload = blocks.map((blk) => ({
				id: blk.id,
				external_uid: blk.externalUid,
				summary: blk.summary,
				start_date: blk.startDate,
				end_date: blk.endDate
			}));
			let conflictsCount = 0;
			let conflicts = [];
			try {
				if (sql) {
					const [rpcRow] = await sql`
            select public.sync_listing_ical_feed_blocks_atomic(
              ${feedId},
              ${JSON.stringify(rpcBlocksPayload)}::jsonb
            ) as result
          `;
					conflictsCount = Number(rpcRow?.result?.conflicts_count ?? 0);
					conflicts = Array.isArray(rpcRow?.result?.conflicts) ? rpcRow.result.conflicts : [];
				} else if (sb) {
					const { data: rpcData } = await sb.rpc("sync_listing_ical_feed_blocks_atomic", {
						p_feed_id: feedId,
						p_blocks: rpcBlocksPayload
					});
					const parsed = rpcData ?? {};
					conflictsCount = Number(parsed.conflicts_count ?? 0);
					conflicts = Array.isArray(parsed.conflicts) ? parsed.conflicts : [];
				}
			} catch {}
			return json({
				ok: true,
				listingId,
				feedId,
				sourcePlatform: platform,
				syncedAt,
				eventsCount: blocks.length,
				conflictsCount,
				conflicts,
				blocks
			});
		} catch (err) {
			return json({
				ok: false,
				error: err instanceof Error ? err.message : "Не вдалося завантажити або розпарсити зовнішній iCal-календар"
			}, 400);
		}
	}
	if (path === "/api/automation/run" && (method === "GET" || method === "POST")) {
		const authHeader = request.headers.get("authorization") ?? "";
		const cronHeader = request.headers.get("x-cron-secret")?.trim() ?? "";
		const cronSecret = process.env["CRON_SECRET"]?.trim();
		let authorizedByCron = false;
		const providedCron = cronHeader || (authHeader.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : "");
		if (cronSecret && providedCron) {
			const a = Buffer.from(providedCron, "utf8");
			const b = Buffer.from(cronSecret, "utf8");
			if (a.length === b.length && timingSafeEqual(a, b)) authorizedByCron = true;
		}
		if (!authorizedByCron) {
			const caller = await verifyBearerAuth(request);
			if (!caller) return json({ error: "Потрібна авторизація адміністратора або CRON_SECRET" }, 401, { "cache-control": "no-store" });
			if (!caller.isAdmin) return json({ error: "Запуск автоматичної перевірки дозволено лише адміністратору" }, 403, { "cache-control": "no-store" });
		}
		let referenceDate = null;
		const queryRefDate = url.searchParams.get("referenceDate")?.trim() ?? "";
		if (queryRefDate && /^\d{4}-\d{2}-\d{2}$/.test(queryRefDate)) referenceDate = queryRefDate;
		if (method === "POST") try {
			const text = await request.text();
			if (text.trim()) {
				const parsed = JSON.parse(text);
				if (parsed.referenceDate && /^\d{4}-\d{2}-\d{2}$/.test(parsed.referenceDate)) referenceDate = parsed.referenceDate;
			}
		} catch {
			return json({ error: "Некоректний JSON у тілі запиту" }, 400);
		}
		const startedAtIso = (/* @__PURE__ */ new Date()).toISOString();
		try {
			if (isSupabaseServerConfigured()) {
				const sb = getSupabaseAdmin();
				if (sb) {
					const { data, error } = await sb.rpc("run_stay_and_commission_automation", { p_reference_date: referenceDate });
					if (error) return json({ error: error.message }, 500, { "cache-control": "no-store" });
					const [pushDispatch, icalSync] = await Promise.all([dispatchPendingAutomationPushNotifications(startedAtIso), runScheduledIcalFeedsSync()]);
					return json({
						ok: true,
						mode: "supabase_rpc",
						result: data,
						pushDispatch,
						icalSync
					}, 200, { "cache-control": "no-store" });
				}
			}
			const sql = getPgAdmin();
			if (sql) {
				const [row] = await sql`
          select public.run_stay_and_commission_automation(${referenceDate}::date) as result
        `;
				const [pushDispatch, icalSync] = await Promise.all([dispatchPendingAutomationPushNotifications(startedAtIso), runScheduledIcalFeedsSync()]);
				return json({
					ok: true,
					mode: "postgres_rpc",
					result: row?.result ?? {},
					pushDispatch,
					icalSync
				}, 200, { "cache-control": "no-store" });
			}
			return json({
				ok: true,
				mode: "local_only",
				note: "Серверні змінні SUPABASE_SERVICE_ROLE_KEY / DATABASE_URL не налаштовані; використовується локальна перевірка у браузері адміністратора."
			}, 200, { "cache-control": "no-store" });
		} catch (err) {
			return json({ error: err instanceof Error ? err.message : "Помилка запуску автоматичної перевірки" }, 500, { "cache-control": "no-store" });
		}
	}
	return json({ error: `Маршрут ${path} не знайдено` }, 404);
}
var serverEntryPromise;
async function getServerEntry() {
	if (!serverEntryPromise) serverEntryPromise = import("./server-C4B5sR60.mjs").then((m) => m.default ?? m);
	return serverEntryPromise;
}
function escapeJsonForHtmlScript(value) {
	return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}
function resolveRequestOrigin(request, fallbackUrl) {
	const host = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || request.headers.get("host")?.trim();
	if (!host || /[\s/\\]/.test(host)) return fallbackUrl.origin;
	const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
	return `${forwardedProto === "http" || forwardedProto === "https" ? forwardedProto : fallbackUrl.protocol.replace(/:$/, "")}://${host}`;
}
function withSecurityHeaders(response) {
	const headers = new Headers(response.headers);
	if (!headers.has("x-content-type-options")) headers.set("x-content-type-options", "nosniff");
	if (!headers.has("referrer-policy")) headers.set("referrer-policy", "strict-origin-when-cross-origin");
	if (!headers.has("x-frame-options")) headers.set("x-frame-options", "SAMEORIGIN");
	if (!headers.has("permissions-policy")) headers.set("permissions-policy", "camera=(), microphone=(), geolocation=*");
	return new Response(response.body, {
		status: response.status,
		statusText: response.statusText,
		headers
	});
}
async function injectPublicRuntimeConfig(response) {
	if (response.status >= 400) return response;
	if (!(response.headers.get("content-type") ?? "").includes("text/html")) return response;
	const pub = getPublicSupabaseRuntimeConfig();
	if (!pub.supabaseUrl || !pub.supabasePublishableKey) return response;
	const html = await response.text();
	if (html.includes("__ROVVELA_PUBLIC_CONFIG__")) return new Response(html, {
		status: response.status,
		headers: response.headers
	});
	const scriptTag = `<script>window.__ROVVELA_PUBLIC_CONFIG__=${escapeJsonForHtmlScript(pub)};<\/script>`;
	const patched = html.includes("</head>") ? html.replace("</head>", `${scriptTag}</head>`) : `${scriptTag}${html}`;
	const headers = new Headers(response.headers);
	headers.delete("content-length");
	return new Response(patched, {
		status: response.status,
		headers
	});
}
async function normalizeCatastrophicSsrResponse(response) {
	if (response.status < 500) return response;
	if (!(response.headers.get("content-type") ?? "").includes("application/json")) return response;
	const body = await response.clone().text();
	if (!isH3SwallowedErrorBody(body)) return response;
	console.error(consumeLastCapturedError() ?? /* @__PURE__ */ new Error(`h3 swallowed SSR error: ${body}`));
	return new Response(renderErrorPage(), {
		status: 500,
		headers: { "content-type": "text/html; charset=utf-8" }
	});
}
function isH3SwallowedErrorBody(body) {
	try {
		const payload = JSON.parse(body);
		return payload.unhandled === true && payload.message === "HTTPError";
	} catch {
		return false;
	}
}
var server_default = { async fetch(request, env, ctx) {
	try {
		const url = new URL(request.url);
		const pathname = url.pathname;
		if (pathname.startsWith("/api/")) return withSecurityHeaders(await handleCommercialApi(request));
		if (request.method === "GET" || request.method === "HEAD") {
			const isProdRuntime = true;
			const effectiveOrigin = resolveRequestOrigin(request, url);
			const canonicalRedirect = getCanonicalProductionRedirectUrl({
				origin: effectiveOrigin,
				pathname,
				search: url.search,
				hash: ""
			}, { isProd: isProdRuntime });
			if (canonicalRedirect) return Response.redirect(canonicalRedirect, 302);
			const normalizedPath = normalizeSpaInitialPath(pathname, url.search, "", "/");
			if (normalizedPath) return Response.redirect(new URL(normalizedPath, effectiveOrigin), 302);
		}
		return withSecurityHeaders(await injectPublicRuntimeConfig(await normalizeCatastrophicSsrResponse(await (await getServerEntry()).fetch(request, env, ctx))));
	} catch (error) {
		console.error(error);
		return withSecurityHeaders(new Response(renderErrorPage(), {
			status: 500,
			headers: { "content-type": "text/html; charset=utf-8" }
		}));
	}
} };
//#endregion
export { normalizeSpaInitialPath as $, findBookedConflictsInDates as A, getLoadedUkraineGeo as B, calcHostCommissionSummary as C, defaultZoomForTarget as D, defaultRadiusForSettlement as E, foldCyrillic as F, isListingDeleted as G, guestsLabel as H, generateIcalExportToken as I, isVisibleToTravelers as J, isValidISODate as K, getAppBasePath as L, findNearestSettlement as M, fmtDate as N, detectIcalSourcePlatform as O, fmtDateTime as P, nightsLabel as Q, getAuthRedirectUrl as R, calcFinancialBreakdown as S, calcRefundQuote as T, hasAuthCallbackParams as U, getMonthDates as V, haversineKm as W, money as X, loadUkraineGeoCatalog as Y, nightsBetween as Z, bookingIssue as _, CATEGORY_MAP as a, resolveEffectiveCommissionPct as at, buildFinancialReportCsv as b, DIRECT_PAYMENT_METHODS as c, resolvePublicAssetUrl as ct, MONTHS_FULL as d, ssr_exports as dt, parseIcsEvents as et, SITE_BRAND as f, toISODate as ft, addDays as g, STATUS_LABELS as h, validatePayoutRequisites as ht, CATEGORIES as i, renderErrorPage as it, findNearbySettlements as j, evaluateListingSafety as k, DIRECT_PAYMENT_METHOD_LABELS as l, searchUkraineLocations as lt, SITE_PRODUCTION_AUTH_ORIGIN as m, validateIcalFeedUrl as mt, CANCELLATION as n, plural as nt, DECISIONS as o, resolveLocationTarget as ot, SITE_EMAILS as p, validateForm as pt, isValidStayRange as q, CANONICAL_UKRAINE_REGIONS as r, priceForDate as rt, DEMO_ACCOUNT as s, resolveProviderFeePct as st, AMENITY_LABELS as t, pickBestProfileRow as tt, HOST_PAYMENT_STATUS_LABELS as u, settlementShortType as ut, buildBlocksFromIcsEvents as v, calcPrice as w, calcControlCommissionMetrics as x, buildCanonicalUrl as y, getCanonicalProductionRedirectUrl as z };
