import { i as __toESM } from "../_runtime.mjs";
import { t as createClient } from "../_libs/supabase__supabase-js.mjs";
import { A as findBookedConflictsInDates, G as isListingDeleted, I as generateIcalExportToken, J as isVisibleToTravelers, K as isValidISODate, O as detectIcalSourcePlatform, R as getAuthRedirectUrl, S as calcFinancialBreakdown, T as calcRefundQuote, U as hasAuthCallbackParams, _ as bookingIssue, at as resolveEffectiveCommissionPct, et as parseIcsEvents, ft as toISODate, g as addDays, ht as validatePayoutRequisites, k as evaluateListingSafety, m as SITE_PRODUCTION_AUTH_ORIGIN, mt as validateIcalFeedUrl, o as DECISIONS, pt as validateForm, r as CANONICAL_UKRAINE_REGIONS, s as DEMO_ACCOUNT, st as resolveProviderFeePct, tt as pickBestProfileRow, v as buildBlocksFromIcsEvents, w as calcPrice, z as getCanonicalProductionRedirectUrl } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { t as Slot } from "../_libs/@radix-ui/react-collection~AboutPage-B6J5b4iM~AdminAnalyticsAndPeople-fl6Mjr7F~AdminF~d7o5su8c+[...].mjs";
import { n as clsx, t as cva } from "../_libs/class-variance-authority+clsx.mjs";
import { t as twMerge } from "../_libs/tailwind-merge.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/store-Dq-N5U6i.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function cn(...inputs) {
	return twMerge(clsx(inputs));
}
var buttonVariants = cva("inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium cursor-pointer transition-colors focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0", {
	variants: {
		variant: {
			default: "bg-primary text-primary-foreground shadow hover:bg-primary/90",
			destructive: "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
			outline: "border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground",
			secondary: "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80",
			ghost: "hover:bg-accent hover:text-accent-foreground",
			link: "text-primary underline-offset-4 hover:underline"
		},
		size: {
			default: "h-9 px-4 py-2",
			sm: "h-8 rounded-md px-3 text-xs",
			lg: "h-10 rounded-md px-8",
			icon: "h-9 w-9"
		}
	},
	defaultVariants: {
		variant: "default",
		size: "default"
	}
});
var Button = import_react.forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(asChild ? Slot : "button", {
		className: cn(buttonVariants({
			variant,
			size,
			className
		})),
		ref,
		...props
	});
});
Button.displayName = "Button";
var PENDING_OAUTH_ROLE_KEY = "rovvela_pending_oauth_role";
function sanitizeRegistrableRole(role) {
	return role === "host" ? "host" : "traveler";
}
function savePendingOAuthRole(role) {
	if (typeof window === "undefined") return;
	try {
		if (role === "host") window.sessionStorage.setItem(PENDING_OAUTH_ROLE_KEY, "host");
		else window.sessionStorage.removeItem(PENDING_OAUTH_ROLE_KEY);
	} catch {}
}
function consumePendingOAuthRole() {
	if (typeof window === "undefined") return null;
	try {
		const raw = window.sessionStorage.getItem(PENDING_OAUTH_ROLE_KEY);
		window.sessionStorage.removeItem(PENDING_OAUTH_ROLE_KEY);
		return raw === "host" ? "host" : null;
	} catch {
		return null;
	}
}
var SUPABASE_FETCH_TIMEOUT_MS = 2e4;
var SUPABASE_PROBE_TIMEOUT_MS = 1e4;
function stripWrappingQuotesAndNoise(raw) {
	return String(raw ?? "").replace(/[\u200B-\u200D\uFEFF]/g, "").trim().replace(/^['"`]+|['"`]+$/g, "").trim();
}
function isLocalHostname(hostname) {
	const lower = hostname.toLowerCase();
	return lower === "localhost" || lower === "127.0.0.1" || lower === "::1" || lower === "[::1]" || lower === "0.0.0.0" || lower.endsWith(".localhost");
}
/**
* Strictly normalizes a Supabase project URL to its base origin (e.g. https://<ref>.supabase.co).
* Automatically strips accidental API suffixes (/rest/v1, /auth/v1, /storage/v1), quotes, and whitespace
* to prevent Kong Gateway "Invalid path specified in request URL" failures.
*/
function normalizePublicSupabaseUrl(raw) {
	const cleaned = stripWrappingQuotesAndNoise(raw);
	if (!cleaned) return {
		url: "",
		valid: false,
		hadPathStripped: false,
		issue: "missing_url"
	};
	if (/\.lovable\.cloud(?:\/|$)/i.test(cleaned)) return {
		url: "",
		valid: false,
		hadPathStripped: false,
		issue: "stale_lovable_url"
	};
	try {
		const parsed = new URL(cleaned);
		if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return {
			url: "",
			valid: false,
			hadPathStripped: false,
			issue: "invalid_protocol"
		};
		if (!parsed.hostname) return {
			url: "",
			valid: false,
			hadPathStripped: false,
			issue: "invalid_url"
		};
		if (parsed.protocol === "http:" && !isLocalHostname(parsed.hostname)) return {
			url: "",
			valid: false,
			hadPathStripped: false,
			issue: "invalid_protocol"
		};
		if (/\.lovable\.cloud$/i.test(parsed.hostname)) return {
			url: "",
			valid: false,
			hadPathStripped: false,
			issue: "stale_lovable_url"
		};
		const hadPathStripped = parsed.pathname !== "" && parsed.pathname !== "/" || Boolean(parsed.search) || Boolean(parsed.hash);
		return {
			url: parsed.origin,
			valid: true,
			hadPathStripped,
			issue: null
		};
	} catch {
		return {
			url: "",
			valid: false,
			hadPathStripped: false,
			issue: "invalid_url"
		};
	}
}
/**
* Strictly normalizes a browser-safe Supabase public key (publishable or legacy anon JWT).
* Rejects secret keys (sb_secret_*) so they can never be used in browser requests.
*/
function normalizePublicSupabaseKey(raw) {
	const cleaned = stripWrappingQuotesAndNoise(raw);
	if (!cleaned) return {
		key: "",
		valid: false,
		format: "missing",
		issue: "missing_key"
	};
	if (/^sb_secret_/i.test(cleaned)) return {
		key: "",
		valid: false,
		format: "rejected_secret",
		issue: "secret_key_in_browser"
	};
	if (/\s/.test(cleaned) || cleaned.length < 16) return {
		key: "",
		valid: false,
		format: "other",
		issue: "invalid_key"
	};
	if (/^sb_publishable_/i.test(cleaned)) return {
		key: cleaned,
		valid: true,
		format: "publishable",
		issue: null
	};
	if (/^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(cleaned)) return {
		key: cleaned,
		valid: true,
		format: "legacy_jwt",
		issue: null
	};
	return {
		key: cleaned,
		valid: true,
		format: "other",
		issue: null
	};
}
var IS_STATIC_SPA = false;
var RAW_BUILD_SUPABASE_URL = "";
var RAW_BUILD_SUPABASE_KEY = "";
var BUILD_URL_INFO = normalizePublicSupabaseUrl(RAW_BUILD_SUPABASE_URL);
var BUILD_KEY_INFO = normalizePublicSupabaseKey(RAW_BUILD_SUPABASE_KEY);
var runtimeSupabaseConfig = null;
var runtimeFetchPromise = null;
var browserClient = null;
var browserClientCacheKey = "";
var cachedProviderAvailability = null;
var cachedProviderAvailabilityAt = 0;
var providerFetchPromise = null;
var lastDiagnosticError = null;
var PROVIDER_AVAILABILITY_TTL_MS = 3e4;
function resolvePublicSupabaseConfig() {
	const winCfg = typeof window !== "undefined" ? window.__ROVVELA_PUBLIC_CONFIG__ : void 0;
	const runtimeRawUrl = runtimeSupabaseConfig?.supabaseUrl ?? winCfg?.supabaseUrl;
	const runtimeRawKey = runtimeSupabaseConfig?.supabasePublishableKey ?? winCfg?.supabasePublishableKey;
	if (runtimeRawUrl || runtimeRawKey) {
		const runtimeUrlInfo = normalizePublicSupabaseUrl(runtimeRawUrl);
		const runtimeKeyInfo = normalizePublicSupabaseKey(runtimeRawKey);
		if (runtimeUrlInfo.valid && runtimeKeyInfo.valid) return {
			url: runtimeUrlInfo.url,
			key: runtimeKeyInfo.key,
			source: "runtime",
			urlInfo: runtimeUrlInfo,
			keyInfo: runtimeKeyInfo
		};
	}
	if (BUILD_URL_INFO.valid && BUILD_KEY_INFO.valid) return {
		url: BUILD_URL_INFO.url,
		key: BUILD_KEY_INFO.key,
		source: "build",
		urlInfo: BUILD_URL_INFO,
		keyInfo: BUILD_KEY_INFO
	};
	return {
		url: "",
		key: "",
		source: "none",
		urlInfo: BUILD_URL_INFO,
		keyInfo: BUILD_KEY_INFO
	};
}
async function ensurePublicSupabaseConfigLoaded() {
	if (isSupabaseConfigured()) return true;
	if (typeof window === "undefined" || IS_STATIC_SPA) return false;
	if (!runtimeFetchPromise) runtimeFetchPromise = fetch("/api/public-config", { cache: "no-store" }).then(async (res) => {
		if (!res.ok) return;
		if (!(res.headers.get("content-type") ?? "").includes("application/json")) return;
		const data = await res.json();
		const normUrl = normalizePublicSupabaseUrl(data?.supabaseUrl);
		const normKey = normalizePublicSupabaseKey(data?.supabasePublishableKey);
		if (normUrl.valid && normKey.valid) {
			runtimeSupabaseConfig = {
				supabaseUrl: normUrl.url,
				supabasePublishableKey: normKey.key
			};
			if (typeof window !== "undefined") window.__ROVVELA_PUBLIC_CONFIG__ = runtimeSupabaseConfig;
		}
	}).catch(() => {}).finally(() => {
		runtimeFetchPromise = null;
	});
	await runtimeFetchPromise;
	return isSupabaseConfigured();
}
function isSupabaseConfigured() {
	const { url, key } = resolvePublicSupabaseConfig();
	return Boolean(url && key);
}
function getSupabaseUrl() {
	return resolvePublicSupabaseConfig().url;
}
function isBrowserOffline() {
	return typeof navigator !== "undefined" && navigator.onLine === false;
}
function extractRawErrorMessage(err) {
	if (typeof err === "string") return err;
	if (err instanceof Error) return err.message || err.name;
	if (typeof err === "object" && err !== null) {
		const rec = err;
		for (const field of [
			"message",
			"error_description",
			"msg",
			"error",
			"details"
		]) if (typeof rec[field] === "string" && rec[field]) return rec[field];
	}
	return "";
}
function extractHttpStatus(err) {
	if (typeof err !== "object" || err === null) return null;
	const rec = err;
	const candidate = rec["status"] ?? rec["statusCode"];
	return typeof candidate === "number" && Number.isFinite(candidate) ? candidate : null;
}
function classifySupabaseError(err, opts) {
	const raw = extractRawErrorMessage(err);
	const lower = raw.toLowerCase();
	const status = extractHttpStatus(err);
	const offline = opts?.isOffline ?? isBrowserOffline();
	if (lower.includes("invalid path specified in request url") || lower.includes("no route matched with those values")) return {
		category: "invalid_url_path",
		raw,
		message: "Некоректний URL підключення Supabase (зайвий шлях на кшталт /rest/v1). Вкажіть базовий URL проєкту https://<project-ref>.supabase.co та перезберіть сайт."
	};
	if (lower.includes("supabase ще не підключено") || lower.includes("supabase не налаштовано") || lower.includes("missing_url") || lower.includes("missing_key")) return {
		category: "not_configured",
		raw,
		message: "Supabase ще не підключено. Перевірте VITE_SUPABASE_URL та VITE_SUPABASE_PUBLISHABLE_KEY у змінних GitHub Actions і перезапустіть публікацію."
	};
	if (lower.includes("invalid api key") || lower.includes("no api key found") || lower.includes("apikey") || lower.includes("invalid jwt") || status === 401 && lower.includes("jwt")) return {
		category: "invalid_api_key",
		raw,
		message: "Невірний публічний ключ Supabase (VITE_SUPABASE_PUBLISHABLE_KEY). Перевірте значення ключа в налаштуваннях GitHub Variables."
	};
	if (err instanceof Error && (err.name === "AbortError" || err.name === "TimeoutError") || lower.includes("aborterror") || lower.includes("timed out") || lower.includes("timeout")) return {
		category: "timeout",
		raw,
		message: "Сервер Supabase не відповів вчасно (таймаут запиту). Спробуйте повторити дію через кілька секунд."
	};
	if (lower.includes("failed to fetch") || lower.includes("load failed") || lower.includes("networkerror") || lower.includes("network request failed") || lower.includes("err_name_not_resolved") || lower.includes("fetch failed")) {
		if (offline) return {
			category: "offline",
			raw,
			message: "Відсутнє інтернет-з'єднання. Підключіться до мережі та спробуйте ще раз."
		};
		return {
			category: "server_unreachable",
			raw,
			message: "Не вдалося з'єднатися із сервером Supabase. Можливі причини: некоректний URL проєкту, обмеження CORS/браузера або призупинений проєкт Supabase."
		};
	}
	if (lower.includes("rate limit") || lower.includes("too many requests") || status === 429) return {
		category: "rate_limit",
		raw,
		message: "Забагато спроб. Зачекайте кілька хвилин і спробуйте знову."
	};
	if (lower.includes("row-level security") || lower.includes("permission denied")) return {
		category: "rls",
		raw,
		message: "Недостатньо прав у Supabase (RLS) для виконання цієї дії."
	};
	return {
		category: "unknown",
		raw,
		message: raw || "Помилка з'єднання із Supabase. Спробуйте ще раз."
	};
}
function recordSupabaseDiagnosticError(context, err) {
	const classified = classifySupabaseError(err);
	lastDiagnosticError = {
		category: classified.category,
		message: classified.raw || classified.message,
		context,
		at: (/* @__PURE__ */ new Date()).toISOString()
	};
}
function clearSupabaseDiagnosticError() {
	lastDiagnosticError = null;
}
function getSupabaseDiagnostics() {
	const resolved = resolvePublicSupabaseConfig();
	return {
		configured: Boolean(resolved.url && resolved.key),
		source: resolved.source,
		urlOrigin: resolved.url || null,
		urlHadPathStripped: resolved.urlInfo.hadPathStripped,
		urlIssue: resolved.urlInfo.issue,
		keyFormat: resolved.keyInfo.format,
		keyIssue: resolved.keyInfo.issue,
		staticSpaMode: IS_STATIC_SPA,
		authRedirectUrl: getAuthRedirectUrl("/auth/callback"),
		lastError: lastDiagnosticError ? { ...lastDiagnosticError } : null
	};
}
async function fetchWithTimeout(input, init, timeoutMs) {
	if (typeof AbortController === "undefined") return fetch(input, init);
	const controller = new AbortController();
	const upstreamSignal = init?.signal;
	let timedOut = false;
	const onUpstreamAbort = () => {
		controller.abort(upstreamSignal?.reason);
	};
	if (upstreamSignal) if (upstreamSignal.aborted) controller.abort(upstreamSignal.reason);
	else upstreamSignal.addEventListener("abort", onUpstreamAbort, { once: true });
	const timer = setTimeout(() => {
		timedOut = true;
		controller.abort(/* @__PURE__ */ new Error("Supabase request timed out"));
	}, timeoutMs);
	try {
		return await fetch(input, {
			...init,
			signal: controller.signal
		});
	} catch (err) {
		if (timedOut) {
			const timeoutErr = /* @__PURE__ */ new Error("Supabase request timed out");
			timeoutErr.name = "TimeoutError";
			throw timeoutErr;
		}
		throw err;
	} finally {
		clearTimeout(timer);
		if (upstreamSignal) upstreamSignal.removeEventListener("abort", onUpstreamAbort);
	}
}
async function readErrorBodyText(res) {
	try {
		const text = await res.text();
		if (!text) return `HTTP ${res.status}`;
		try {
			return extractRawErrorMessage(JSON.parse(text)) || text.slice(0, 200);
		} catch {
			return text.slice(0, 200);
		}
	} catch {
		return `HTTP ${res.status}`;
	}
}
/**
* Honest live diagnostic probe against Supabase Auth & PostgREST endpoints.
* Never fabricates a healthy status and never exposes API keys.
*/
async function checkSupabaseHealth() {
	const checkedAt = (/* @__PURE__ */ new Date()).toISOString();
	await ensurePublicSupabaseConfigLoaded();
	const resolved = resolvePublicSupabaseConfig();
	if (!resolved.url || !resolved.key) return {
		ok: false,
		configured: false,
		urlOrigin: null,
		authEndpoint: {
			ok: false,
			status: null,
			category: "not_configured",
			error: "Supabase URL або ключ не задано."
		},
		restEndpoint: {
			ok: false,
			status: null,
			category: "not_configured",
			error: "Supabase URL або ключ не задано."
		},
		checkedAt,
		diagnostics: getSupabaseDiagnostics()
	};
	const probeEndpoint = async (endpointUrl, label) => {
		try {
			const res = await fetchWithTimeout(endpointUrl, {
				headers: { apikey: resolved.key },
				cache: "no-store"
			}, SUPABASE_PROBE_TIMEOUT_MS);
			if (res.ok) return {
				ok: true,
				status: res.status
			};
			const bodyMsg = await readErrorBodyText(res);
			const classified = classifySupabaseError({
				message: bodyMsg,
				status: res.status
			});
			recordSupabaseDiagnosticError(label, {
				message: bodyMsg,
				status: res.status
			});
			return {
				ok: false,
				status: res.status,
				category: classified.category,
				error: classified.message
			};
		} catch (err) {
			const classified = classifySupabaseError(err);
			recordSupabaseDiagnosticError(label, err);
			return {
				ok: false,
				status: null,
				category: classified.category,
				error: classified.message
			};
		}
	};
	const [authEndpoint, restEndpoint] = await Promise.all([probeEndpoint(`${resolved.url}/auth/v1/settings`, "health:auth"), probeEndpoint(`${resolved.url}/rest/v1/platform_settings?select=id&limit=1`, "health:rest")]);
	if (authEndpoint.ok && restEndpoint.ok) clearSupabaseDiagnosticError();
	return {
		ok: authEndpoint.ok && restEndpoint.ok,
		configured: true,
		urlOrigin: resolved.url,
		authEndpoint,
		restEndpoint,
		checkedAt,
		diagnostics: getSupabaseDiagnostics()
	};
}
if (typeof window !== "undefined") window.__ROVVELA_SUPABASE_DIAG__ = {
	getStatus: getSupabaseDiagnostics,
	checkHealth: checkSupabaseHealth
};
function getSupabaseBrowserClient() {
	const { url, key } = resolvePublicSupabaseConfig();
	if (!url || !key) return null;
	const cacheKey = `${url}::${key.slice(0, 16)}`;
	if (!browserClient || browserClientCacheKey !== cacheKey) {
		browserClient = createClient(url, key, {
			auth: {
				persistSession: typeof window !== "undefined",
				autoRefreshToken: typeof window !== "undefined",
				detectSessionInUrl: typeof window !== "undefined",
				flowType: "pkce"
			},
			global: { fetch: (input, init) => fetchWithTimeout(input, init, SUPABASE_FETCH_TIMEOUT_MS) }
		});
		browserClientCacheKey = cacheKey;
	}
	return browserClient;
}
function toAuthUser(user) {
	if (!user) return null;
	const meta = user.user_metadata ?? {};
	const appMeta = user.app_metadata ?? {};
	const combinedName = [typeof meta["given_name"] === "string" && meta["given_name"].trim() || typeof meta["first_name"] === "string" && meta["first_name"].trim() || "", typeof meta["family_name"] === "string" && meta["family_name"].trim() || typeof meta["last_name"] === "string" && meta["last_name"].trim() || ""].filter(Boolean).join(" ").trim();
	const displayName = typeof meta["full_name"] === "string" && meta["full_name"].trim() || typeof meta["name"] === "string" && meta["name"].trim() || combinedName || (user.email ? user.email.split("@")[0] ?? null : null);
	const photoURL = typeof meta["avatar_url"] === "string" && meta["avatar_url"].trim() || typeof meta["picture"] === "string" && meta["picture"].trim() || null;
	const requestedRole = meta["requested_role"] === "host" ? "host" : "traveler";
	const primaryProvider = typeof appMeta["provider"] === "string" ? appMeta["provider"].toLowerCase() : "";
	const providersList = Array.isArray(appMeta["providers"]) ? appMeta["providers"].map((p) => String(p).toLowerCase()) : [];
	const identityProviders = Array.isArray(user.identities) ? user.identities.map((id) => String(id.provider ?? "").toLowerCase()) : [];
	const oauthProviders = /* @__PURE__ */ new Set([
		"google",
		"apple",
		"facebook"
	]);
	const isOAuthProvider = oauthProviders.has(primaryProvider) || providersList.some((p) => oauthProviders.has(p)) || identityProviders.some((p) => oauthProviders.has(p));
	return {
		uid: user.id,
		email: user.email ?? null,
		emailVerified: Boolean(user.email_confirmed_at || user.confirmed_at || isOAuthProvider),
		displayName,
		photoURL,
		requestedRole
	};
}
async function requireClient() {
	let client = getSupabaseBrowserClient();
	if (!client) {
		await ensurePublicSupabaseConfigLoaded();
		client = getSupabaseBrowserClient();
	}
	if (!client) {
		const diag = getSupabaseDiagnostics();
		const detail = diag.keyIssue === "secret_key_in_browser" ? "Виявлено секретний ключ замість публічного VITE_SUPABASE_PUBLISHABLE_KEY." : diag.urlIssue === "invalid_url" || diag.urlIssue === "invalid_protocol" ? "Некоректний формат VITE_SUPABASE_URL (потрібен https://<project-ref>.supabase.co)." : "Додайте VITE_SUPABASE_URL та VITE_SUPABASE_PUBLISHABLE_KEY у змінні середовища.";
		const err = /* @__PURE__ */ new Error(`Supabase ще не підключено. ${detail}`);
		recordSupabaseDiagnosticError("requireClient", err);
		throw err;
	}
	return client;
}
function formatAuthError(err) {
	const message = extractRawErrorMessage(err);
	const lower = message.toLowerCase();
	if (lower.includes("invalid login credentials")) return "Невірна електронна пошта або пароль.";
	if (lower.includes("email not confirmed")) return "Електронну пошту ще не підтверджено. Перевірте лист у поштовій скриньці.";
	if (lower.includes("user already registered") || lower.includes("already been registered")) return "Обліковий запис із такою електронною поштою вже існує. Спробуйте увійти.";
	if (lower.includes("password should be at least") || lower.includes("weak password")) return "Пароль має містити щонайменше 8 символів.";
	if (lower.includes("rate limit") || lower.includes("too many requests")) return "Забагато спроб. Зачекайте кілька хвилин і спробуйте знову.";
	if (lower.includes("provider is not enabled") || lower.includes("unsupported provider")) return "Обраний спосіб входу ще не активовано у налаштуваннях Supabase Authentication (перевірте Client ID / Secret та збережіть провайдер).";
	if (lower.includes("redirect_uri_mismatch")) return "Невірний Redirect URI в налаштуваннях OAuth-провайдера. Перевірте callback URL Supabase Auth.";
	if (lower.includes("invalid_client") || lower.includes("unauthorized_client")) return "Помилка OAuth Client ID або Client Secret у налаштуваннях Supabase Authentication.";
	if (lower.includes("identity_already_exists") || lower.includes("account_exists_with_different_credential")) return "Обліковий запис із цією поштою вже існує. Увійдіть попереднім способом.";
	if (lower.includes("access_denied") || lower.includes("cancel")) return "Авторизацію скасовано користувачем.";
	if (lower.includes("otp_expired") || lower.includes("invalid or has expired")) return "Посилання для підтвердження недійсне або його термін дії минув. Надішліть лист повторно.";
	if (lower.includes("code verifier") || lower.includes("pkce")) return `Сесію авторизації розпочато на іншому домені або у застарілій вкладці. Повторіть вхід на ${SITE_PRODUCTION_AUTH_ORIGIN}.`;
	const classified = classifySupabaseError(err);
	if (classified.category === "invalid_url_path" || classified.category === "invalid_api_key" || classified.category === "timeout" || classified.category === "offline" || classified.category === "server_unreachable" || classified.category === "not_configured") {
		recordSupabaseDiagnosticError("auth", err);
		return classified.message;
	}
	return message || "Помилка авторизації. Спробуйте ще раз.";
}
/**
* Queries Supabase Auth public /auth/v1/settings endpoint to detect which OAuth providers
* are enabled and configured in the connected Supabase project.
*/
async function fetchAuthProviderAvailability(forceRefresh = false) {
	const cacheFresh = Boolean(cachedProviderAvailability) && Date.now() - cachedProviderAvailabilityAt < PROVIDER_AVAILABILITY_TTL_MS;
	if (!forceRefresh && cacheFresh && cachedProviderAvailability) return cachedProviderAvailability;
	const fallback = {
		email: true,
		google: false,
		apple: false,
		facebook: false,
		loaded: false
	};
	if (typeof window === "undefined") return fallback;
	await ensurePublicSupabaseConfigLoaded();
	const { url, key } = resolvePublicSupabaseConfig();
	if (!url || !key) return fallback;
	if (!providerFetchPromise || forceRefresh) providerFetchPromise = fetchWithTimeout(`${url}/auth/v1/settings`, {
		headers: { apikey: key },
		cache: "no-store"
	}, SUPABASE_PROBE_TIMEOUT_MS).then(async (res) => {
		if (!res.ok) {
			recordSupabaseDiagnosticError("auth:settings", {
				message: await readErrorBodyText(res),
				status: res.status
			});
			return fallback;
		}
		const ext = (await res.json())?.external ?? {};
		const result = {
			email: ext["email"] !== false,
			google: ext["google"] === true,
			apple: ext["apple"] === true,
			facebook: ext["facebook"] === true,
			loaded: true
		};
		cachedProviderAvailability = result;
		cachedProviderAvailabilityAt = Date.now();
		return result;
	}).catch((err) => {
		recordSupabaseDiagnosticError("auth:settings", err);
		return fallback;
	}).finally(() => {
		providerFetchPromise = null;
	});
	return providerFetchPromise;
}
/**
* Reads and clears any OAuth / email callback error returned in URL query or hash.
*/
function consumeUrlAuthFeedback() {
	if (typeof window === "undefined") return {
		errorMessage: null,
		isRecovery: false
	};
	const searchParams = new URLSearchParams(window.location.search);
	const hashRaw = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : window.location.hash;
	const hashParams = new URLSearchParams(hashRaw);
	const errCode = searchParams.get("error") || hashParams.get("error") || "";
	const errDesc = searchParams.get("error_description") || hashParams.get("error_description") || "";
	const isRecovery = searchParams.get("type") === "recovery" || hashParams.get("type") === "recovery";
	if (errCode || errDesc) {
		searchParams.delete("error");
		searchParams.delete("error_code");
		searchParams.delete("error_description");
		const nextSearch = searchParams.toString();
		const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}`;
		window.history.replaceState({}, "", cleanUrl);
		return {
			errorMessage: formatAuthError(new Error(errDesc || errCode)),
			isRecovery
		};
	}
	return {
		errorMessage: null,
		isRecovery
	};
}
var inFlightAuthCallback = null;
var lastAuthCallbackResult = null;
var AUTH_CALLBACK_CACHE_TTL_MS = 5e3;
async function waitForConcurrentSession(client, timeoutMs = 350) {
	const current = await client.auth.getSession();
	if (current.data.session?.user) return toAuthUser(current.data.session.user);
	return new Promise((resolve) => {
		let settled = false;
		const finish = (user) => {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			sub.subscription.unsubscribe();
			resolve(user);
		};
		const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
			if (session?.user) finish(toAuthUser(session.user));
		});
		const timer = setTimeout(() => {
			client.auth.getSession().then(({ data }) => finish(toAuthUser(data.session?.user))).catch(() => finish(null));
		}, timeoutMs);
	});
}
async function runCompleteAuthCallback() {
	if (typeof window === "undefined") return {
		ok: false,
		user: null,
		isRecovery: false,
		errorMessage: null
	};
	const feedback = consumeUrlAuthFeedback();
	if (feedback.errorMessage) return {
		ok: false,
		user: null,
		isRecovery: feedback.isRecovery,
		errorMessage: feedback.errorMessage
	};
	await ensurePublicSupabaseConfigLoaded();
	const client = getSupabaseBrowserClient();
	if (!client) return {
		ok: false,
		user: null,
		isRecovery: feedback.isRecovery,
		errorMessage: "Supabase ще не підключено. Перевірте VITE_SUPABASE_URL та VITE_SUPABASE_PUBLISHABLE_KEY."
	};
	const searchParams = new URLSearchParams(window.location.search);
	const hashRaw = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : window.location.hash;
	const hashParams = new URLSearchParams(hashRaw);
	const isRecovery = feedback.isRecovery || searchParams.get("type") === "recovery" || hashParams.get("type") === "recovery";
	const tokenHash = searchParams.get("token_hash");
	const otpType = searchParams.get("type");
	const code = searchParams.get("code");
	const stripAuthParamsFromUrl = () => {
		const clean = new URLSearchParams(window.location.search);
		clean.delete("code");
		clean.delete("state");
		clean.delete("token_hash");
		clean.delete("type");
		clean.delete("error");
		clean.delete("error_code");
		clean.delete("error_description");
		const nextSearch = clean.toString();
		const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}`;
		window.history.replaceState({}, "", cleanUrl);
	};
	try {
		if (tokenHash && (otpType === "signup" || otpType === "email" || otpType === "recovery" || otpType === "invite" || otpType === "magiclink")) {
			stripAuthParamsFromUrl();
			const { data, error } = await client.auth.verifyOtp({
				token_hash: tokenHash,
				type: otpType
			});
			if (error) return {
				ok: false,
				user: null,
				isRecovery,
				errorMessage: formatAuthError(error)
			};
			return {
				ok: Boolean(data.session || data.user),
				user: toAuthUser(data.session?.user ?? data.user),
				isRecovery,
				errorMessage: null
			};
		}
		const initial = await client.auth.getSession();
		if (initial.data.session?.user) {
			stripAuthParamsFromUrl();
			return {
				ok: true,
				user: toAuthUser(initial.data.session.user),
				isRecovery,
				errorMessage: null
			};
		}
		if (code) {
			const { data, error } = await client.auth.exchangeCodeForSession(code);
			if (data.session?.user) {
				stripAuthParamsFromUrl();
				return {
					ok: true,
					user: toAuthUser(data.session.user),
					isRecovery,
					errorMessage: null
				};
			}
			const concurrentUser = await waitForConcurrentSession(client);
			if (concurrentUser) {
				stripAuthParamsFromUrl();
				return {
					ok: true,
					user: concurrentUser,
					isRecovery,
					errorMessage: null
				};
			}
			const { data: fallbackUserRes } = await client.auth.getUser().catch(() => ({ data: { user: null } }));
			if (fallbackUserRes.user) {
				stripAuthParamsFromUrl();
				return {
					ok: true,
					user: toAuthUser(fallbackUserRes.user),
					isRecovery,
					errorMessage: null
				};
			}
			stripAuthParamsFromUrl();
			return {
				ok: false,
				user: null,
				isRecovery,
				errorMessage: formatAuthError(error ?? /* @__PURE__ */ new Error("Не вдалося завершити вхід. Спробуйте увійти ще раз."))
			};
		}
		if (hashParams.get("access_token") && hashParams.get("refresh_token")) {
			const { data, error } = await client.auth.setSession({
				access_token: hashParams.get("access_token") ?? "",
				refresh_token: hashParams.get("refresh_token") ?? ""
			});
			stripAuthParamsFromUrl();
			if (error || !data.session?.user) return {
				ok: false,
				user: null,
				isRecovery,
				errorMessage: formatAuthError(error ?? /* @__PURE__ */ new Error("Сесію не відновлено."))
			};
			return {
				ok: true,
				user: toAuthUser(data.session.user),
				isRecovery,
				errorMessage: null
			};
		}
		const { data: userRes } = await client.auth.getUser();
		if (userRes.user) return {
			ok: true,
			user: toAuthUser(userRes.user),
			isRecovery,
			errorMessage: null
		};
		return {
			ok: false,
			user: null,
			isRecovery,
			errorMessage: null
		};
	} catch (err) {
		return {
			ok: false,
			user: null,
			isRecovery,
			errorMessage: formatAuthError(err)
		};
	}
}
/**
* Completes an incoming Supabase Auth redirect on /auth/callback (or /login):
* - OAuth PKCE (?code=...)
* - Email confirmation / password recovery token_hash (?token_hash=...&type=...)
* - Implicit hash tokens (#access_token=...)
* - Error reporting (?error=... / #error=...)
*
* Deduplicates concurrent calls (e.g. React StrictMode double-mount) so single-use PKCE
* codes are never exchanged twice.
*/
async function completeAuthCallback() {
	if (typeof window === "undefined") return {
		ok: false,
		user: null,
		isRecovery: false,
		errorMessage: null
	};
	if (inFlightAuthCallback) return inFlightAuthCallback;
	const currentHref = window.location.href;
	const hasParams = hasAuthCallbackParams(window.location.search, window.location.hash);
	if (lastAuthCallbackResult && Date.now() - lastAuthCallbackResult.at < AUTH_CALLBACK_CACHE_TTL_MS && (lastAuthCallbackResult.href === currentHref || lastAuthCallbackResult.result.ok && !hasParams)) return lastAuthCallbackResult.result;
	const promise = runCompleteAuthCallback().then((result) => {
		lastAuthCallbackResult = {
			href: currentHref,
			at: Date.now(),
			result
		};
		return result;
	}).finally(() => {
		if (inFlightAuthCallback === promise) inFlightAuthCallback = null;
	});
	inFlightAuthCallback = promise;
	return promise;
}
function buildProviderNotEnabledMessage(provider) {
	if (provider === "google") return "Вхід через Google ще не активовано в підключеному проєкті Supabase (Authentication → Sign In / Providers → Google: увімкніть провайдер, вкажіть Client ID і Client Secret та натисніть Save).";
	if (provider === "apple") return "Вхід через Apple ще не активовано в підключеному проєкті Supabase (Authentication → Sign In / Providers → Apple: увімкніть провайдер, вкажіть Services ID і Secret Key та натисніть Save).";
	return "Вхід через Facebook ще не активовано в підключеному проєкті Supabase (Authentication → Sign In / Providers → Facebook: увімкніть провайдер, вкажіть App ID і App Secret та натисніть Save).";
}
async function signInWithOAuthProvider(provider, options) {
	if (typeof window !== "undefined") {
		const canonicalHref = getCanonicalProductionRedirectUrl(window.location);
		if (canonicalHref) {
			window.location.replace(canonicalHref);
			return;
		}
	}
	const client = await requireClient();
	const availability = await fetchAuthProviderAvailability(true);
	if (availability.loaded && !availability[provider]) throw new Error(buildProviderNotEnabledMessage(provider));
	savePendingOAuthRole(options?.requestedRole ? sanitizeRegistrableRole(options.requestedRole) : null);
	const redirectTo = getAuthRedirectUrl("/auth/callback");
	const providerOptions = provider === "google" ? { queryParams: {
		access_type: "offline",
		prompt: "select_account"
	} } : provider === "apple" ? { scopes: "name email" } : { scopes: "email,public_profile" };
	const { error } = await client.auth.signInWithOAuth({
		provider,
		options: {
			...redirectTo ? { redirectTo } : {},
			...providerOptions
		}
	});
	if (error) {
		savePendingOAuthRole(null);
		throw new Error(formatAuthError(error));
	}
}
async function signInWithGoogle(options) {
	await signInWithOAuthProvider("google", options);
}
async function registerWithEmail(name, email, password, requestedRole = "traveler") {
	const cleanName = name.trim();
	const cleanEmail = email.trim().toLowerCase();
	const safeRole = sanitizeRegistrableRole(requestedRole);
	if (cleanName.length < 2) throw new Error("Вкажіть ім'я та прізвище (щонайменше 2 символи).");
	if (password.length < 8) throw new Error("Пароль має містити щонайменше 8 символів.");
	const client = await requireClient();
	const emailRedirectTo = getAuthRedirectUrl("/auth/callback");
	const { data, error } = await client.auth.signUp({
		email: cleanEmail,
		password,
		options: {
			data: {
				full_name: cleanName,
				requested_role: safeRole
			},
			...emailRedirectTo ? { emailRedirectTo } : {}
		}
	});
	if (error) throw new Error(formatAuthError(error));
	const mapped = toAuthUser(data.user);
	return {
		user: mapped,
		verificationSent: Boolean(data.user && !mapped?.emailVerified)
	};
}
async function signInWithEmail(email, password) {
	const { data, error } = await (await requireClient()).auth.signInWithPassword({
		email: email.trim().toLowerCase(),
		password
	});
	if (error) throw new Error(formatAuthError(error));
	return toAuthUser(data.user);
}
async function resendVerificationEmail(email) {
	const client = await requireClient();
	const { data: userRes } = await client.auth.getUser();
	const targetEmail = (email ?? userRes.user?.email ?? "").trim();
	if (!targetEmail) throw new Error("Спочатку увійдіть у свій обліковий запис.");
	if (userRes.user?.email_confirmed_at) return false;
	const emailRedirectTo = getAuthRedirectUrl("/auth/callback");
	const { error } = await client.auth.resend({
		type: "signup",
		email: targetEmail,
		options: emailRedirectTo ? { emailRedirectTo } : {}
	});
	if (error) throw new Error(formatAuthError(error));
	return true;
}
async function sendPasswordReset(email) {
	const cleanEmail = email.trim().toLowerCase();
	if (!cleanEmail) throw new Error("Введіть електронну пошту.");
	const client = await requireClient();
	const redirectTo = getAuthRedirectUrl("/auth/callback?type=recovery");
	const { error } = await client.auth.resetPasswordForEmail(cleanEmail, redirectTo ? { redirectTo } : void 0);
	if (error) throw new Error(formatAuthError(error));
}
async function reloadCurrentUser() {
	const client = getSupabaseBrowserClient();
	if (!client) return null;
	await client.auth.refreshSession().catch(() => {});
	const { data, error } = await client.auth.getUser();
	if (error) return null;
	return toAuthUser(data.user);
}
async function getAccessToken() {
	const client = getSupabaseBrowserClient();
	if (!client) return null;
	const { data } = await client.auth.getSession();
	return data.session?.access_token ?? null;
}
async function getCurrentAuthUser() {
	const client = getSupabaseBrowserClient();
	if (!client) return null;
	const { data } = await client.auth.getSession();
	return toAuthUser(data.session?.user);
}
function subscribeAuthState(callback) {
	let disposed = false;
	let unsubscribeInner = null;
	const attach = (client) => {
		if (disposed) return;
		if (typeof window !== "undefined" && window.location.search && !window.location.pathname.endsWith("/auth/callback")) {
			const params = new URLSearchParams(window.location.search);
			const tokenHash = params.get("token_hash");
			const otpType = params.get("type");
			if (tokenHash && (otpType === "signup" || otpType === "email" || otpType === "recovery" || otpType === "invite" || otpType === "magiclink")) {
				params.delete("token_hash");
				params.delete("type");
				const nextSearch = params.toString();
				const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
				window.history.replaceState({}, "", cleanUrl);
				client.auth.verifyOtp({
					token_hash: tokenHash,
					type: otpType
				});
			}
		}
		client.auth.getSession().then(({ data }) => {
			if (!disposed) callback(toAuthUser(data.session?.user), data.session ?? null, "INITIAL_SESSION");
		});
		const { data: sub } = client.auth.onAuthStateChange((event, session) => {
			if (!disposed) callback(toAuthUser(session?.user), session ?? null, event);
		});
		unsubscribeInner = () => sub.subscription.unsubscribe();
	};
	const client = getSupabaseBrowserClient();
	if (client) attach(client);
	else if (typeof window !== "undefined" && true) ensurePublicSupabaseConfigLoaded().then((ready) => {
		if (disposed) return;
		const hydratedClient = ready ? getSupabaseBrowserClient() : null;
		if (hydratedClient) attach(hydratedClient);
		else callback(null, null, "UNCONFIGURED");
	});
	else queueMicrotask(() => {
		if (!disposed) callback(null, null, "UNCONFIGURED");
	});
	return () => {
		disposed = true;
		unsubscribeInner?.();
	};
}
async function logOut() {
	const client = getSupabaseBrowserClient();
	if (!client) return;
	await client.auth.signOut();
}
async function buildAuthHeaders() {
	const headers = { "content-type": "application/json" };
	try {
		const token = await getAccessToken();
		if (token) headers["authorization"] = `Bearer ${token}`;
	} catch {}
	return headers;
}
async function readJsonSafely(res) {
	if (!(res.headers.get("content-type") ?? "").includes("application/json")) return null;
	try {
		return await res.json();
	} catch {
		return null;
	}
}
async function fetchPaymentStatus(orderId) {
	try {
		const res = await fetch(`/api/payments/status/${encodeURIComponent(orderId)}`);
		if (!res.ok) return null;
		return await readJsonSafely(res);
	} catch {
		return null;
	}
}
async function requestServerRefund(payload) {
	const res = await fetch("/api/payments/refund", {
		method: "POST",
		headers: await buildAuthHeaders(),
		body: JSON.stringify(payload)
	});
	const data = await readJsonSafely(res);
	if (!res.ok || !data) throw new Error(data?.error || "Провайдер або сервер відхилив повернення коштів");
	return {
		ok: Boolean(data.ok),
		...data.duplicate !== void 0 ? { duplicate: data.duplicate } : {},
		...data.isPartial !== void 0 ? { isPartial: data.isPartial } : {},
		...data.cumulativeRefunded !== void 0 ? { cumulativeRefunded: data.cumulativeRefunded } : {},
		...data.remainingRefundable !== void 0 ? { remainingRefundable: data.remainingRefundable } : {},
		refundAmount: Number(data.refundAmount ?? 0),
		refundPercent: Number(data.refundPercent ?? 0),
		refundRef: String(data.refundRef ?? ""),
		refundStatus: String(data.refundStatus ?? ""),
		reason: String(data.reason ?? "")
	};
}
async function dispatchEmailNotification(payload) {
	try {
		const res = await fetch("/api/notifications/send", {
			method: "POST",
			headers: await buildAuthHeaders(),
			body: JSON.stringify(payload)
		});
		const data = await readJsonSafely(res);
		if (!res.ok || !data) return {
			delivered: false,
			emailStatus: "failed",
			provider: "none",
			note: "Не вдалося звернутися до сервісу пошти."
		};
		return data;
	} catch {
		return {
			delivered: false,
			emailStatus: "queued_unconfigured",
			provider: "none",
			note: "Серверний поштовий шлюз недоступний у поточному середовищі."
		};
	}
}
async function dispatchPushNotification(payload) {
	try {
		const res = await fetch("/api/push/send", {
			method: "POST",
			headers: await buildAuthHeaders(),
			body: JSON.stringify(payload)
		});
		const data = await readJsonSafely(res);
		if (!res.ok || !data) return {
			delivered: false,
			pushStatus: "failed",
			sentCount: 0,
			note: "Не вдалося надіслати Web Push сповіщення."
		};
		return data;
	} catch {
		return {
			delivered: false,
			pushStatus: "unconfigured",
			sentCount: 0,
			note: "Серверний Web Push недоступний у поточному середовищі."
		};
	}
}
/**
* Verifies admin privileges against the server-side GET /api/admin/access endpoint.
* Prevents client-side role spoofing by validating the Supabase JWT and profiles.role on the server.
*/
async function verifyServerAdminAccess() {
	try {
		const res = await fetch("/api/admin/access", {
			method: "GET",
			headers: await buildAuthHeaders(),
			cache: "no-store"
		});
		const ct = res.headers.get("content-type") ?? "";
		if (res.status === 404 || !ct.includes("application/json")) return {
			authorized: false,
			verifiedByServer: false
		};
		const data = await res.json();
		if (res.ok && data.authorized === true) return {
			authorized: true,
			verifiedByServer: true,
			role: data.role ?? "admin"
		};
		return {
			authorized: false,
			verifiedByServer: true,
			...data.role ? { role: data.role } : {},
			...data.error ? { error: data.error } : {}
		};
	} catch {
		return {
			authorized: false,
			verifiedByServer: false,
			error: "Помилка перевірки доступу"
		};
	}
}
var listeners$1 = /* @__PURE__ */ new Set();
function detectStandalone() {
	if (typeof window === "undefined") return false;
	return window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
}
function detectIOS() {
	if (typeof navigator === "undefined") return false;
	return /iphone|ipad|ipod/i.test(navigator.userAgent);
}
var pwaState = {
	installPrompt: null,
	isInstalled: detectStandalone(),
	isIOS: detectIOS(),
	updateReady: false,
	waitingWorker: null,
	registration: null
};
function emit() {
	for (const fn of listeners$1) fn();
}
function updatePwaState(patch) {
	pwaState = {
		...pwaState,
		...patch
	};
	emit();
}
var initialized = false;
/**
* Registers `/sw.js`, captures `beforeinstallprompt` for Android/Desktop install,
* tracks standalone mode, and watches for waiting Service Worker updates.
*/
function initPwaRuntime() {
	if (typeof window === "undefined" || initialized) return () => {};
	initialized = true;
	const onBeforeInstall = (e) => {
		e.preventDefault();
		updatePwaState({ installPrompt: e });
	};
	const onAppInstalled = () => {
		updatePwaState({
			installPrompt: null,
			isInstalled: true
		});
	};
	window.addEventListener("beforeinstallprompt", onBeforeInstall);
	window.addEventListener("appinstalled", onAppInstalled);
	if ("serviceWorker" in navigator) {
		let refreshing = false;
		navigator.serviceWorker.addEventListener("controllerchange", () => {
			if (refreshing) return;
			refreshing = true;
			window.location.reload();
		});
		navigator.serviceWorker.register("/sw.js", { scope: "/" }).then((reg) => {
			updatePwaState({ registration: reg });
			if (reg.waiting) updatePwaState({
				updateReady: true,
				waitingWorker: reg.waiting
			});
			reg.addEventListener("updatefound", () => {
				const installing = reg.installing;
				if (!installing) return;
				installing.addEventListener("statechange", () => {
					if (installing.state === "installed" && navigator.serviceWorker.controller) updatePwaState({
						updateReady: true,
						waitingWorker: installing
					});
				});
			});
		}).catch(() => {});
	}
	return () => {
		window.removeEventListener("beforeinstallprompt", onBeforeInstall);
		window.removeEventListener("appinstalled", onAppInstalled);
	};
}
function usePwaState() {
	return (0, import_react.useSyncExternalStore)((cb) => {
		listeners$1.add(cb);
		return () => {
			listeners$1.delete(cb);
		};
	}, () => pwaState, () => pwaState);
}
async function triggerPwaInstall() {
	if (pwaState.installPrompt) {
		const promptEv = pwaState.installPrompt;
		await promptEv.prompt();
		const { outcome } = await promptEv.userChoice;
		updatePwaState({
			installPrompt: null,
			...outcome === "accepted" ? { isInstalled: true } : {}
		});
		return outcome;
	}
	if (pwaState.isIOS) return "ios";
	return "manual";
}
function applyPwaUpdate() {
	if (pwaState.waitingWorker) pwaState.waitingWorker.postMessage({ type: "SKIP_WAITING" });
	else if (typeof window !== "undefined") window.location.reload();
}
function isPushSupported() {
	return typeof window !== "undefined" && "Notification" in window;
}
function getNotificationPermission() {
	if (!isPushSupported()) return "unsupported";
	return Notification.permission;
}
function urlBase64ToUint8Array(base64String) {
	const base64 = (base64String + "=".repeat((4 - base64String.length % 4) % 4)).replace(/-/g, "+").replace(/_/g, "/");
	const raw = window.atob(base64);
	const out = new Uint8Array(raw.length);
	for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
	return out;
}
async function enablePushNotifications(accessToken) {
	if (!isPushSupported()) return {
		permission: "unsupported",
		subscribed: false,
		persistedOnServer: false
	};
	const permission = await Notification.requestPermission();
	if (permission !== "granted") return {
		permission,
		subscribed: false,
		persistedOnServer: false
	};
	let vapidKey = {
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
	}["VITE_VAPID_PUBLIC_KEY"]?.trim();
	if (!vapidKey && true) try {
		const cfgRes = await fetch("/api/push/config");
		if (cfgRes.ok) {
			const cfg = await cfgRes.json();
			if (cfg.vapidPublicKey) vapidKey = cfg.vapidPublicKey;
		}
	} catch {}
	let subscribed = false;
	let persistedOnServer = false;
	if (vapidKey && "serviceWorker" in navigator) try {
		const reg = pwaState.registration ?? await navigator.serviceWorker.ready;
		if (reg?.pushManager) {
			let sub = await reg.pushManager.getSubscription();
			if (!sub) {
				const keyBytes = urlBase64ToUint8Array(vapidKey);
				sub = await reg.pushManager.subscribe({
					userVisibleOnly: true,
					applicationServerKey: keyBytes.buffer
				});
			}
			if (sub) {
				subscribed = true;
				const jsonSub = sub.toJSON();
				try {
					window.localStorage.setItem("rovvela_push_sub", JSON.stringify(jsonSub));
				} catch {}
				if (jsonSub.endpoint && jsonSub.keys?.["p256dh"] && jsonSub.keys?.["auth"]) try {
					const headers = { "content-type": "application/json" };
					if (accessToken) headers["authorization"] = `Bearer ${accessToken}`;
					const saveRes = await fetch("/api/push/subscribe", {
						method: "POST",
						headers,
						body: JSON.stringify({ subscription: jsonSub })
					});
					if (saveRes.ok) {
						const payload = await saveRes.json();
						persistedOnServer = Boolean(payload.persisted);
					}
				} catch {}
			}
		}
	} catch {}
	return {
		permission,
		subscribed,
		persistedOnServer
	};
}
async function disablePushNotifications(accessToken) {
	if (typeof window === "undefined") return;
	try {
		if ("serviceWorker" in navigator) {
			const sub = await (pwaState.registration ?? await navigator.serviceWorker.getRegistration())?.pushManager?.getSubscription();
			if (sub) {
				const endpoint = sub.endpoint;
				await sub.unsubscribe();
				if (endpoint) {
					const headers = { "content-type": "application/json" };
					if (accessToken) headers["authorization"] = `Bearer ${accessToken}`;
					await fetch("/api/push/unsubscribe", {
						method: "POST",
						headers,
						body: JSON.stringify({ endpoint })
					}).catch(() => {});
				}
			}
		}
		window.localStorage.removeItem("rovvela_push_sub");
	} catch {}
}
async function showBrowserNotification(title, body, url = "/account/notifications", tag) {
	if (!isPushSupported() || Notification.permission !== "granted") return false;
	const safeUrl = typeof url === "string" && url.startsWith("/") && !url.startsWith("//") ? url : "/account/notifications";
	try {
		if ("serviceWorker" in navigator) {
			const reg = pwaState.registration ?? await navigator.serviceWorker.getRegistration();
			if (reg && "showNotification" in reg) {
				await reg.showNotification(title, {
					body,
					icon: "/pwa-192x192.png",
					badge: "/pwa-192x192.png",
					...tag ? { tag } : {},
					data: { url: safeUrl }
				});
				return true;
			}
		}
		const notif = new Notification(title, {
			body,
			icon: "/pwa-192x192.png",
			...tag ? { tag } : {}
		});
		notif.onclick = () => {
			window.focus();
			window.location.assign(safeUrl);
		};
		return true;
	} catch {
		return false;
	}
}
var MANDATORY_REGISTRATION_SLUGS = [
	"terms",
	"public-offer",
	"privacy",
	"personal-data"
];
var MANDATORY_HOST_SLUGS = ["host-terms", "listing-rules"];
var DEFAULT_UPDATED_AT = "2026-12-22T10:00:00";
var DEFAULT_EFFECTIVE_DATE = "2026-12-22";
var DRAFT_NOTICE = "[ПРОЄКТ ДОКУМЕНТА — підготовлено до перевірки українським юристом перед остаточним затвердженням редакції.]\n\n";
var DEFAULT_LEGAL_DOCS = [
	{
		id: "terms",
		slug: "terms",
		title: "Угода користувача",
		category: "general",
		version: "2.1",
		effectiveDate: DEFAULT_EFFECTIVE_DATE,
		isMandatory: true,
		audience: "all",
		locale: "uk",
		updatedAt: DEFAULT_UPDATED_AT,
		updatedBy: "ROVVELA",
		requiresLawyerReview: true,
		summary: "Проєкт умов реєстрації, статусу облікового запису та ролі цифрової платформи ROVVELA (до перевірки українським юристом).",
		content: `${DRAFT_NOTICE}1. Загальні положення та оператор платформи
Платформа ROVVELA (далі — «Платформа») є цифровою інформаційно-комунікаційною платформою (онлайн-маркетплейсом), що надає користувачам технічну можливість знаходити об'єкти тимчасового розміщення в Україні, надсилати заявки на бронювання та спілкуватися з власниками.
Оператор Платформи: {{OPERATOR_LEGAL_NAME}}
Організаційно-правова форма: {{OPERATOR_STATUS}}
Реєстраційний код / ЄДРПОУ: {{OPERATOR_EDRPOU}}
Юридична адреса: {{OPERATOR_ADDRESS}}
Контактна електронна пошта: {{OPERATOR_EMAIL}}

2. Правова природа відносин
Ця Угода укладається в електронній формі відповідно до Цивільного кодексу України (ст. 633, 634, 638, 641, 642, 901 ЦКУ) та Закону України «Про електронну комерцію» (ст. 3, 7, 11, 12). Акцепт Угоди здійснюється шляхом проставлення електронної позначки під час реєстрації або підтвердження оновленої редакції в особистому кабінеті із фіксацією дати, часу та версії документа.

3. Статус ROVVELA як цифрової платформи
ROVVELA:
- не є власником, орендодавцем, туроператором або постачальником послуг проживання;
- не є стороною договору тимчасового розміщення (найму), що укладається безпосередньо між мандрівником і власником об'єкта;
- не приймає оплату за проживання від мандрівників, не виступає ескроу-агентом, платіжним посередником чи надавачем платіжних послуг у розумінні Закону України «Про платіжні послуги»;
- не виступає арбітром або судом у фінансових та побутових спорах між мандрівником і власником.
Послуги тимчасового розміщення надаються безпосередньо власниками об'єктів. Комісійну винагороду Платформі сплачують виключно власники за фактично підтверджені проживання.

4. Реєстрація та обліковий запис
Користувач зобов'язується надавати достовірні дані під час реєстрації (Email/Пароль або Google через Supabase Auth), зберігати конфіденційність доступу та не створювати фіктивні акаунти. Один обліковий запис може використовуватися як для подорожей, так і (після прийняття Умов співпраці власника) для розміщення власних об'єктів.

5. Права та обов'язки Платформи (без неправомірного виключення відповідальності)
ROVVELA забезпечує належну роботу інформаційної інфраструктури, прозоре відображення задекларованих власником умов, захист персональних даних у межах своїх систем та технічну підтримку звернень. Жодне положення цієї Угоди не виключає відповідальності оператора Платформи в межах, встановлених імперативними нормами законодавства України.

6. Зміна умов та застосовне право
Платформа зберігає історію редакцій і журнал електронних згод. До відносин застосовується законодавство України, зокрема Цивільний кодекс України, Закон України «Про електронну комерцію», Закон України «Про захист прав споживачів» (чинна редакція з урахуванням перехідних положень Закону України № 3153-IX) та Закон України «Про захист персональних даних».`
	},
	{
		id: "public-offer",
		slug: "public-offer",
		title: "Публічна оферта маркетплейсу ROVVELA",
		category: "general",
		version: "2.1",
		effectiveDate: DEFAULT_EFFECTIVE_DATE,
		isMandatory: true,
		audience: "all",
		locale: "uk",
		updatedAt: DEFAULT_UPDATED_AT,
		updatedBy: "ROVVELA",
		requiresLawyerReview: true,
		summary: "Проєкт публічної оферти на надання електронних інформаційних послуг платформи ROVVELA (до перевірки українським юристом).",
		content: `${DRAFT_NOTICE}1. Предмет публічної оферти
Цей документ є публічною пропозицією (офертою) оператора Платформи ROVVELA ({{OPERATOR_LEGAL_NAME}}, {{OPERATOR_STATUS}}, код {{OPERATOR_EDRPOU}}, адреса: {{OPERATOR_ADDRESS}}) у розумінні ст. 633, 641, 642 Цивільного кодексу України та ст. 11 Закону України «Про електронну комерцію» укласти електронний договір про надання інформаційно-технологічних послуг із пошуку об'єктів розміщення та організації заявок на бронювання.

2. Момент акцепту
Повним і безумовним акцептом цієї Оферти вважається:
- завершення реєстрації облікового запису з проставленням позначки про прийняття обов'язкових документів; або
- подання заявки на бронювання об'єкта на Платформі.

3. Порядок надання послуг і прямі відносини між гостем та власником
Платформа забезпечує каталог об'єктів, перевірку зайнятості дат (включно з датами, синхронізованими через iCal), відображення вартості проживання, фіксацію заявки на бронювання та передачу її власнику для підтвердження або відхилення. Після підтвердження заявки власником мандрівник і власник самостійно узгоджують умови оплати та заселення. Договір щодо самого проживання виникає безпосередньо між мандрівником і власником.

4. Прямі розрахунки за проживання та комісія для власників
ROVVELA не приймає онлайн-оплату за проживання, не утримує кошти мандрівників і не переказує оплату за проживання власнику. Мандрівник сплачує вартість проживання безпосередньо власнику обраним між сторонами способом. Комісія ROVVELA є платою власника за інформаційно-посередницькі послуги Платформи та не стягується з мандрівника.

5. Права споживачів
До відносин за участю фізичних осіб-мандрівників застосовуються положення Закону України «Про захист прав споживачів» (у чинній редакції та з урахуванням норм Закону України № 3153-IX після набрання ним чинності) відповідно до розмежування ролей: ROVVELA відповідає за інформаційний сервіс Платформи, а власник — за послуги проживання.

6. Строк дії та архів редакцій
Оферта діє до її відкликання або заміни новою редакцією. Для кожного вже оформленого бронювання застосовується редакція Оферти, що діяла на дату подання заявки.`
	},
	{
		id: "platform-rules",
		slug: "platform-rules",
		title: "Умови використання платформи",
		category: "general",
		version: "2.1",
		effectiveDate: DEFAULT_EFFECTIVE_DATE,
		isMandatory: false,
		audience: "all",
		locale: "uk",
		updatedAt: DEFAULT_UPDATED_AT,
		updatedBy: "ROVVELA",
		requiresLawyerReview: true,
		summary: "Проєкт технічних правил доступу до сервісу, синхронізації календарів iCal, інтелектуальної власності та модерації (до перевірки українським юристом).",
		content: `${DRAFT_NOTICE}1. Архітектура доступу
Платформа ROVVELA містить три робочі простори: кабінет мандрівника, кабінет власника та панель адміністратора. Доступ контролюється авторизацією та правами ролі облікового запису.

2. Заборонені дії
Користувачам забороняється:
- здійснювати автоматизований збір даних (скрейпінг), втручатися в API, передавати шкідливі URL-адреси чи намагатися обійти механізми безпеки (включно з механізмом синхронізації iCal);
- завантажувати контент без прав інтелектуальної власності або вводити користувачів в оману щодо характеристик чи ціни об'єкта;
- умисно маніпулювати статусами підтвердження проживання з метою уникнення нарахування комісії ROVVELA;
- видавати себе за адміністрацію Платформи чи інших осіб.

3. Синхронізація календарів (iCal)
Власники можуть підключати зовнішні iCal-календарі (Airbnb, Booking.com тощо) та експортувати календар зайнятості ROVVELA за секретним посиланням. Експортований файл .ics містить виключно зайняті дати без персональних даних гостей. Оскільки протокол iCal працює шляхом періодичного опитування, а не миттєвого обміну, власник зобов'язаний враховувати можливу часову затримку синхронізації та за потреби оновлювати календар вручну.

4. Інтелектуальна власність і технічне обслуговування
Програмний код, інтерфейс і бази даних ROVVELA належать оператору Платформи. Власники зберігають права на фотографії та тексти своїх оголошень, надаючи Платформі невиключну ліцензію на їх показ у каталозі. Адміністрація має право проводити технічне обслуговування та модерувати контент із фіксацією дій у журналі аудиту.`
	},
	{
		id: "privacy",
		slug: "privacy",
		title: "Політика конфіденційності",
		category: "privacy",
		version: "2.1",
		effectiveDate: DEFAULT_EFFECTIVE_DATE,
		isMandatory: true,
		audience: "all",
		locale: "uk",
		updatedAt: DEFAULT_UPDATED_AT,
		updatedBy: "ROVVELA",
		requiresLawyerReview: true,
		summary: "Проєкт політики збору, захисту та прав суб'єктів персональних даних відповідно до Закону України «Про захист персональних даних» та GDPR (до перевірки юристом).",
		content: `${DRAFT_NOTICE}1. Загальні принципи та володілець даних
ROVVELA обробляє персональні дані відповідно до Закону України «Про захист персональних даних» (ст. 6, 8, 11, 29) та, у застосовній частині щодо осіб у ЄС, Регламенту (ЄС) 2016/679 (GDPR).
Володілець персональних даних: {{OPERATOR_LEGAL_NAME}} ({{OPERATOR_EMAIL}}).

2. Категорії персональних даних
- Дані акаунта: ім'я, електронна пошта, телефон, місто, аватар (за наявності), роль.
- Дані бронювань і комунікації: дати, кількість гостей, статус заявки та проживання, внутрішній чат, відгуки, звернення до підтримки.
- Дані власників: інформація про об'єкти, фотографії, реквізити та історія розрахунків за комісією ROVVELA (включно з референсами переказів).
- Журнал юридичних згод: документ, версія, дата й час прийняття, тип згоди.
- Підписки на Push-сповіщення браузера (за окремим дозволом користувача).

3. Захист платіжних даних та календарного експорту
ROVVELA не збирає і не зберігає реквізити банківських карток гостей (номер картки, CVV/CVC, строк дії). Експорт календарів iCal формується виключно з дат зайнятості без передачі імен, телефонів, електронних адрес чи інших персональних даних гостей.

4. Права суб'єкта персональних даних (ст. 8 Закону України «Про захист персональних даних»)
Користувач має право:
- знати про джерела збору, місцезнаходження та мету обробки своїх персональних даних;
- отримувати доступ до своїх даних та вимагати їх уточнення або виправлення;
- відкликати необов'язкову згоду (маркетинг, Push-сповіщення) у будь-який момент;
- вимагати обмеження обробки або видалення облікового запису з урахуванням обов'язкових строків зберігання податкових і фінансових документів;
- звертатися зі скаргами до Уповноваженого Верховної Ради України з прав людини або до суду.

5. Технічні та організаційні заходи безпеки
Використовується шифрування передачі даних (HTTPS/TLS), ізоляція даних на рівні рядків бази даних (PostgreSQL RLS), серверна перевірка прав доступу, секретні токени з можливістю відкликання для iCal-експорту та розмежування публічних і серверних ключів.`
	},
	{
		id: "personal-data",
		slug: "personal-data",
		title: "Політика обробки та захисту персональних даних",
		category: "privacy",
		version: "2.1",
		effectiveDate: DEFAULT_EFFECTIVE_DATE,
		isMandatory: true,
		audience: "all",
		locale: "uk",
		updatedAt: DEFAULT_UPDATED_AT,
		updatedBy: "ROVVELA",
		requiresLawyerReview: true,
		summary: "Проєкт правил правових підстав обробки, розпорядників (субпроцесорів), транскордонної передачі та строків зберігання даних (до перевірки юристом).",
		content: `${DRAFT_NOTICE}1. Правові підстави обробки (ст. 11 Закону України «Про захист персональних даних»)
Персональні дані обробляються виключно на законних підставах:
- укладення та виконання електронного правочину (реєстрація, оформлення та супроводження бронювань, облік комісій власників);
- поінформована згода суб'єкта персональних даних (обов'язкова при реєстрації; окрема добровільна — для маркетингу та Push-сповіщень);
- виконання обов'язку володільця, передбаченого законодавством України (бухгалтерський і податковий облік розрахунків за комісіями);
- захист законних інтересів оператора щодо кібербезпеки та запобігання шахрайству.

2. Розпорядники та передача даних третім особам
Платформа не продає персональні дані. Доступ до необхідного мінімуму даних надається виключно:
- інфраструктурному провайдеру бази даних, сховища та автентифікації (Supabase);
- провайдеру хмарного хостингу вебзастосунку та серверних функцій (Vercel);
- сервісу надсилання транзакційних електронних листів та Web Push (за наявності підписки);
- власнику або мандрівнику — лише в обсязі, необхідному для виконання конкретного бронювання (ім'я, контактні дані, дати та кількість гостей).

3. Транскордонна передача даних (ст. 29 Закону України «Про захист персональних даних»)
У зв'язку з використанням міжнародної хмарної інфраструктури персональні дані можуть зберігатися на серверах у державах Європейської економічної зони або США, які забезпечують належний рівень захисту даних та стандартні договірні гарантії.

4. Строки зберігання та видалення
- Дані активного профілю — до видалення облікового запису користувачем.
- Записи юридичних згод та історія редакцій — протягом строку дії акаунта та строку позовної давності (ст. 257 ЦКУ) для доведення факту акцепту.
- Документи й записи щодо нарахування та сплати комісій власників — не менше строків, встановлених Податковим кодексом України (від 1095 днів) та законодавством про бухгалтерський облік.`
	},
	{
		id: "cookies",
		slug: "cookies",
		title: "Політика використання файлів Cookie",
		category: "privacy",
		version: "2.1",
		effectiveDate: DEFAULT_EFFECTIVE_DATE,
		isMandatory: false,
		audience: "all",
		locale: "uk",
		updatedAt: DEFAULT_UPDATED_AT,
		updatedBy: "ROVVELA",
		requiresLawyerReview: true,
		summary: "Проєкт політики використання cookie, локального сховища браузера та картографічних сервісів (до перевірки українським юристом).",
		content: `${DRAFT_NOTICE}1. Призначення файлів Cookie та локального сховища
ROVVELA використовує файли cookie, localStorage та Service Worker (PWA) для підтримки авторизованої сесії, безпеки входу, збереження обраного інтерфейсу та стабільної роботи сайту.

2. Категорії технологій зберігання
- Суворо необхідні (технічні): токени автентифікації Supabase Auth, параметри PKCE для безпечного OAuth-входу та захист сесій. Без них вхід і бронювання не працюють.
- Функціональні: обрана мова інтерфейсу, локальний список обраних об'єктів, стан чернетки оголошення.
- Аналітичні та рекламні: сторонні рекламні трекери не активуються без окремої згоди користувача.

3. Картографічні та зовнішні сервіси
Для відображення інтерактивної карти браузер завантажує картографічні тайли (OpenStreetMap / CARTO), яким передаються лише стандартні технічні параметри HTTP-запиту.

4. Керування налаштуваннями
Користувач може обмежити або очистити cookie та дані сайту в налаштуваннях браузера. Вимкнення технічних cookie може унеможливити авторизацію в особистому кабінеті.`
	},
	{
		id: "booking-rules",
		slug: "booking-rules",
		title: "Правила бронювання",
		category: "bookings",
		version: "2.1",
		effectiveDate: DEFAULT_EFFECTIVE_DATE,
		isMandatory: false,
		audience: "all",
		locale: "uk",
		updatedAt: DEFAULT_UPDATED_AT,
		updatedBy: "ROVVELA",
		requiresLawyerReview: true,
		summary: "Проєкт правил 5-етапного життєвого циклу бронювання: заявка гостя, підтвердження власником, прямі розрахунки та фіксація завершення проживання (до перевірки юристом).",
		content: `${DRAFT_NOTICE}1. Етап 1 — Заявка на бронювання
Мандрівник обирає об'єкт, дати заїзду й виїзду, кількість гостей і надсилає заявку на бронювання. Система автоматично перевіряє мінімальний строк проживання, максимальну кількість гостей, ручні блокування власника, підтверджені бронювання ROVVELA та зайняті дати, імпортовані із зовнішніх календарів (iCal).

2. Етап 2 — Підтвердження або відхилення власником
Власник отримує сповіщення про нову заявку та самостійно приймає рішення про підтвердження або відхилення. Після підтвердження власником дати бронювання блокуються в календарі ROVVELA, а сторони отримують можливість узгодити всі деталі заселення та оплати.

3. Етап 3 — Період проживання та прямі розрахунки
Мандрівник і власник самостійно домовляються про спосіб і порядок оплати проживання (готівка на місці, переказ на реквізити власника тощо). ROVVELA не приймає оплату за проживання, не утримує кошти і не втручається у розрахунки між гостем і власником.

4. Етап 4 і 5 — Підтвердження завершення проживання власником
Після завершення дати виїзду власник у своєму кабінеті фіксує результат проживання: «Проживання відбулося» або «Проживання не відбулося».
- Якщо власник підтверджує, що проживання відбулося, бронювання переходить у статус «Завершено», одноразово нараховується комісія власнику, а мандрівник отримує можливість залишити відгук.
- Якщо власник зазначає, що проживання не відбулося (незаїзд/скасування), бронювання закривається без нарахування комісії.

5. Запобігання подвійному бронюванню та iCal
Платформа блокує перетин дат як між бронюваннями ROVVELA, так і з імпортованими iCal-блоками. Водночас, оскільки зовнішні платформи оновлюють iCal періодично, остаточна відповідальність за актуальність календаря та перевірку вільних дат перед підтвердженням заявки лежить на власнику.`
	},
	{
		id: "cancellation-rules",
		slug: "cancellation-rules",
		title: "Правила скасування бронювання",
		category: "bookings",
		version: "2.1",
		effectiveDate: DEFAULT_EFFECTIVE_DATE,
		isMandatory: false,
		audience: "all",
		locale: "uk",
		updatedAt: DEFAULT_UPDATED_AT,
		updatedBy: "ROVVELA",
		requiresLawyerReview: true,
		summary: "Проєкт умов скасування бронювання мандрівником або власником, звільнення дат і незаїзду при прямих розрахунках (до перевірки юристом).",
		content: `${DRAFT_NOTICE}1. Політики скасування в оголошенні
Власник обирає для об'єкта орієнтовну політику скасування (Гнучка — за 1 добу, Помірна — за 5 діб, Сувора — за 14 діб до заїзду), яка відображається мандрівнику до надсилання заявки. Оскільки розрахунки відбуваються напряму між сторонами, фінансові умови можливої передоплати та її повернення узгоджуються безпосередньо між мандрівником і власником.

2. Скасування мандрівником
Мандрівник може скасувати заявку або підтверджене бронювання до початку проживання в розділі «Мої бронювання». Система звільняє дати в календарі та надсилає сповіщення власнику. За скасованим бронюванням комісія ROVVELA власнику не нараховується.

3. Скасування власником та незаїзд
У разі відхилення заявки або скасування бронювання власником дати звільняються автоматично, а мандрівник отримує сповіщення. У разі незаїзду гостя власник після дати виїзду позначає «Проживання не відбулося» — комісія ROVVELA не нараховується. Систематичні безпідставні скасування з боку власника можуть стати підставою для обмеження показу оголошень.

4. Обставини непереборної сили (воєнний стан, безпекові загрози)
У разі форс-мажорних обставин (повітряні тривоги, бойові дії, аварійні відключення чи загрози безпеці) сторони зобов'язуються добросовісно повідомити одна одну та врегулювати перенесення або скасування бронювання без штрафних санкцій.`
	},
	{
		id: "cancellation-refund",
		slug: "cancellation-refund",
		title: "Політика розрахунків та повернень",
		category: "bookings",
		version: "2.1",
		effectiveDate: DEFAULT_EFFECTIVE_DATE,
		isMandatory: false,
		audience: "all",
		locale: "uk",
		updatedAt: DEFAULT_UPDATED_AT,
		updatedBy: "ROVVELA",
		requiresLawyerReview: true,
		summary: "Проєкт політики прямих розрахунків за проживання між гостем і власником та порядку коригування комісії власника (до перевірки юристом).",
		content: `${DRAFT_NOTICE}1. Прямі розрахунки за проживання
ROVVELA не є одержувачем коштів за проживання, не зберігає передоплати мандрівників на власних рахунках і не виконує повернення коштів за проживання. Усі розрахунки за проживання відбуваються безпосередньо між мандрівником і власником об'єкта.

2. Повернення передоплати або коштів за проживання
Будь-які питання щодо повернення передоплати чи оплати при скасуванні, зміні дат або достроковому виїзді вирішуються безпосередньо між мандрівником і власником згідно з їхніми домовленостями та законодавством України (зокрема ЦКУ та Законом України «Про захист прав споживачів»).

3. Коригування або скасування комісії власника
Комісія ROVVELA стосується виключно відносин між Платформою та власником. Якщо проживання не відбулося, комісія не нараховується. Якщо комісію було нараховано помилково або власнику необхідно скоригувати суму через технічну помилку, адміністратор ROVVELA може внести коригування або списання з обов'язковим зазначенням причини та записом у журналі аудиту.

4. Незмінність історичних фінансових записів
Зафіксовані в системі заявки на оплату комісії та підтверджені перекази зберігають знімок реквізитів, чинних на момент переказу, і не перезаписуються при подальшій зміні реквізитів оператора.`
	},
	{
		id: "commission-rules",
		slug: "commission-rules",
		title: "Умови оплати та комісій платформи",
		category: "finance",
		version: "2.1",
		effectiveDate: DEFAULT_EFFECTIVE_DATE,
		isMandatory: false,
		audience: "host",
		locale: "uk",
		updatedAt: DEFAULT_UPDATED_AT,
		updatedBy: "ROVVELA",
		requiresLawyerReview: true,
		summary: "Проєкт правил нарахування комісії ROVVELA для власників, об'єднаної оплати одним платежем, реквізитів оператора та строків розрахунків (до перевірки юристом).",
		content: `${DRAFT_NOTICE}1. Принцип відсутності комісії для мандрівника
Мандрівники користуються пошуком і поданням заявок на бронювання на ROVVELA без сплати сервісного збору Платформі. Оплата за проживання перераховується мандрівником безпосередньо власнику.

2. Гнучка ставка комісії для власників
Комісійна винагорода ROVVELA сплачується власником за залучені та фактично завершені проживання. Ставка визначається на момент створення бронювання за пріоритетом:
- індивідуальна ставка об'єкта;
- індивідуальна ставка власника;
- ставка категорії об'єкта;
- глобальна ставка Платформи.
Зміна ставок діє виключно для майбутніх бронювань і не має зворотної сили.

3. Момент нарахування комісії
Комісія нараховується автоматично один раз після того, як власник після дати виїзду підтверджує, що проживання відбулося. За відхиленими, скасованими бронюваннями та випадками «Проживання не відбулося» комісія не нараховується.

4. Порядок оплати комісії: за окремим бронюванням або одним зведеним платежем
Власник бачить у своєму кабінеті деталізацію нарахувань по кожному бронюванню та загальну суму заборгованості. Власник має право оплатити:
- окреме нарахування; або
- усю накопичену заборгованість (чи її частину) одним зведеним переказом на актуальні реквізити оператора ROVVELA (IBAN, банківська картка або інший активний спосіб, зазначений адміністратором).
Після переказу власник подає в кабінеті заявку на підтвердження оплати (дата, сума, спосіб, референс/номер платіжки). Заявка фіксує незмінний знімок реквізитів оператора на момент оплати. Після перевірки фактичного надходження коштів адміністратор підтверджує платіж, і покриті нарахування автоматично позначаються як сплачені (або частково сплачені з точним залишком).

5. Строки сплати та обмеження при простроченні
Нарахована комісія підлягає сплаті у строк, визначений налаштуваннями Платформи (за замовчуванням 14 календарних днів). У разі тривалого прострочення Платформа має право обмежити прийом нових заявок на бронювання для відповідного власника без скасування вже підтверджених бронювань гостей.`
	},
	{
		id: "host-terms",
		slug: "host-terms",
		title: "Умови співпраці власника з ROVVELA",
		category: "general",
		version: "3.1",
		effectiveDate: DEFAULT_EFFECTIVE_DATE,
		isMandatory: true,
		audience: "host",
		locale: "uk",
		updatedAt: DEFAULT_UPDATED_AT,
		updatedBy: "ROVVELA",
		requiresLawyerReview: true,
		summary: "Проєкт обов'язкового договору співпраці власника з ROVVELA: статус платформи, заявки, iCal, комісія, податки та відповідальність (до перевірки українським юристом).",
		content: `${DRAFT_NOTICE}1. Посередницький інформаційний статус ROVVELA
ROVVELA ({{OPERATOR_LEGAL_NAME}}, {{OPERATOR_STATUS}}, код {{OPERATOR_EDRPOU}}, адреса: {{OPERATOR_ADDRESS}}, email: {{OPERATOR_EMAIL}}) надає власнику доступ до цифрової платформи для розміщення оголошень, отримання заявок на бронювання та синхронізації календарів. ROVVELA не є орендодавцем, стороною договору проживання, отримувачем оплати за проживання чи арбітром у спорах між власником і гостем.

2. Правомірність розміщення об'єктів та достовірність даних
Власник гарантує, що має законні права на здачу об'єкта в тимчасове користування на території України, а всі фотографії, опис, адреса, ціна та правила проживання є достовірними. Оголошення можуть проходити модерацію та технічне редагування адміністратором (зі збереженням прив'язки об'єкта до власника та фіксацією в журналі аудиту).

3. Робота із заявками, календарем та iCal
Власник самостійно приймає або відхиляє заявки гостей, підтримує календар доступності актуальним і відповідає за відсутність подвійних бронювань. При використанні синхронізації iCal (Airbnb, Booking.com тощо) власник розуміє, що обмін iCal є періодичним і не гарантує миттєвого оновлення в режимі реального часу.

4. Підтвердження фактичного проживання та добросовісність
Після дати виїзду власник зобов'язується добросовісно та своєчасно позначити в кабінеті, чи відбулося проживання. Подання завідомо неправдивих відомостей про те, що проживання нібито не відбулося, з метою ухилення від сплати комісії ROVVELA є істотним порушенням цього договору та підставою для обмеження чи блокування облікового запису.

5. Комісійна винагорода та об'єднана оплата
За кожне підтверджене завершене проживання власнику одноразово нараховується комісія ROVVELA за ставкою, зафіксованою на дату бронювання. Власник зобов'язується сплачувати нараховану комісію (окремо або одним зведеним платежем за кілька бронювань) на актуальні реквізити оператора ROVVELA (IBAN / банківська картка) у встановлений строк. Оновлення реквізитів оператором діє лише на майбутні платежі та не змінює вже подані заявки та історію.

6. Податкова самостійність і туристичний збір
Власник самостійно несе повну відповідальність за державну реєстрацію підприємницької діяльності (ФОП / юридична особа, якщо діяльність має ознаки систематичної підприємницької), облік доходів від надання послуг проживання, сплату податків, зборів (включно з туристичним збором відповідно до ст. 268 Податкового кодексу України) та дотримання вимог щодо РРО/ПРРО за наявності підстав, визначених законом.

7. Персональні дані гостей
Власник зобов'язується використовувати персональні дані мандрівників виключно для виконання конкретного бронювання відповідно до Закону України «Про захист персональних даних» та не передавати їх стороннім особам.

8. Обмеження, призупинення та припинення співпраці
У разі прострочення сплати комісії, недостовірного інформування, маніпуляцій зі статусами проживань або порушення законодавства України ROVVELA має право обмежити прийом нових заявок, призупинити публікацію оголошень або заблокувати обліковий запис із фіксацією підстави в журналі аудиту.

9. Електронне прийняття та версіонування
Прийняття цих Умов здійснюється електронною позначкою в інтерфейсі ROVVELA із записом версії, дати й часу в журналі згод. Така позначка підтверджує акцепт умов електронної комерції (ст. 11–12 Закону України «Про електронну комерцію»), але не замінює кваліфікований електронний підпис (КЕП) у випадках, прямо визначених законом.`
	},
	{
		id: "listing-rules",
		slug: "listing-rules",
		title: "Правила публікації оголошень",
		category: "general",
		version: "3.1",
		effectiveDate: DEFAULT_EFFECTIVE_DATE,
		isMandatory: true,
		audience: "host",
		locale: "uk",
		updatedAt: DEFAULT_UPDATED_AT,
		updatedBy: "ROVVELA",
		requiresLawyerReview: true,
		summary: "Проєкт вимог до фотографій, описів, точності координат, цін та порядку модерації оголошень (до перевірки українським юристом).",
		content: `${DRAFT_NOTICE}1. Дозволені категорії об'єктів
На ROVVELA публікуються реальні об'єкти тимчасового розміщення на території України у підтримуваних категоріях: квартири, будинки, котеджі, гостьові садиби, глемпінги, кемпінги, місця для наметів, автодоми, каравани та стоянки для автодомів.

2. Стандарти контенту оголошення
- Реальні та якісні фотографії об'єкта, на які власник має законні права (мінімальна кількість визначається налаштуваннями Платформи).
- Достовірний опис спальних місць, зручностей, правил проживання та додаткових платежів без введення споживачів в оману (Закон України «Про захист прав споживачів»).
- Точна область, населений пункт і координати на карті.
- Актуальна ціна за ніч та погоджені способи прямої оплати власнику.

3. Заборонений контент
- Стокові або чужі фотографії без дозволу правовласника.
- Неіснуючі, аварійні або заборонені законом об'єкти.
- Заклики до обходу системи обліку заявок ROVVELA.
- Дискримінаційні формулювання або контент, що порушує законодавство України.

4. Модерація та редагування
Адміністратор Платформи має право схвалити, повернути на доопрацювання, відхилити, приховати або відредагувати технічні/описові поля оголошення для усунення помилок (без зміни власника об'єкта та без дублювання записів) із фіксацією в журналі аудиту.`
	},
	{
		id: "community-rules",
		slug: "community-rules",
		title: "Правила поведінки користувачів",
		category: "general",
		version: "2.1",
		effectiveDate: DEFAULT_EFFECTIVE_DATE,
		isMandatory: false,
		audience: "all",
		locale: "uk",
		updatedAt: DEFAULT_UPDATED_AT,
		updatedBy: "ROVVELA",
		requiresLawyerReview: true,
		summary: "Проєкт стандартів коректної комунікації, збереження майна, чесних відгуків та протидії шахрайству (до перевірки юристом).",
		content: `${DRAFT_NOTICE}1. Взаємна повага та недискримінація
Користувачі ROVVELA зобов'язані спілкуватися коректно, без образ, погроз, мови ворожнечі чи дискримінації.

2. Дбайливе ставлення до майна та приватність
Мандрівники дотримуються правил проживання конкретного об'єкта (режим тиші, кількість гостей, перебування з тваринами, паління) та бережно ставляться до майна. Власники поважають приватність гостей під час проживання.

3. Чесні відгуки
Відгук може залишити лише користувач, чиє проживання на ROVVELA має статус завершеного. Заборонені фіктивні відгуки, шантаж відгуком, нецензурна лексика або публікація чужих персональних даних.

4. Реагування на порушення
Про порушення правил або підозру на шахрайство користувач може повідомити службу підтримки ROVVELA. За результатами перевірки Платформа може обмежити доступ порушника або приховати недобросовісний контент.`
	},
	{
		id: "disputes",
		slug: "disputes",
		title: "Політика розгляду скарг і звернень",
		category: "finance",
		version: "2.1",
		effectiveDate: DEFAULT_EFFECTIVE_DATE,
		isMandatory: false,
		audience: "all",
		locale: "uk",
		updatedAt: DEFAULT_UPDATED_AT,
		updatedBy: "ROVVELA",
		requiresLawyerReview: true,
		summary: "Проєкт порядку подання скарг до служби підтримки ROVVELA та розмежування ролі платформи при спорах між гостем і власником (до перевірки юристом).",
		content: `${DRAFT_NOTICE}1. Пряме врегулювання між гостем та власником
Оскільки договір проживання та прямі розрахунки здійснюються безпосередньо між мандрівником і власником, будь-які питання щодо якості житла, передоплати, повернення коштів або шкоди майну вирішуються сторонами безпосередньо між собою.

2. Роль ROVVELA — не арбітр у фінансових спорах
ROVVELA не є судом, третейським органом або арбітром у фінансових чи майнових спорах між мандрівником і власником і не має повноважень примусово стягувати або перераховувати кошти за проживання між сторонами.

3. Звернення щодо порушень правил платформи
Користувач може звернутися до служби підтримки ROVVELA ({{OPERATOR_EMAIL}}) щодо шахрайства, неправдивого оголошення, зловживань у відгуках або технічних проблем. Адміністрація перевіряє звернення у межах доступних даних платформи та може застосувати заходи модерації (попередження, приховування оголошення, блокування акаунта порушника, коригування помилково нарахованої комісії).

4. Право на судовий та державний захист
Цей документ жодним чином не обмежує право мандрівників і власників звертатися до судів України, органів захисту прав споживачів (Держпродспоживслужба) або правоохоронних органів відповідно до законодавства України.`
	},
	{
		id: "liability-rules",
		slug: "liability-rules",
		title: "Правила відповідальності платформи, власників і мандрівників",
		category: "finance",
		version: "2.1",
		effectiveDate: DEFAULT_EFFECTIVE_DATE,
		isMandatory: false,
		audience: "all",
		locale: "uk",
		updatedAt: DEFAULT_UPDATED_AT,
		updatedBy: "ROVVELA",
		requiresLawyerReview: true,
		summary: "Проєкт збалансованого розмежування відповідальності між ROVVELA, власниками та мандрівниками з урахуванням імперативних норм права України (до перевірки юристом).",
		content: `${DRAFT_NOTICE}1. Обов'язки та невід'ємна відповідальність ROVVELA
Оператор ROVVELA несе відповідальність за:
- належне функціонування власної цифрової інфраструктури, інтерфейсів бронювання та обліку комісій;
- прозоре відображення даних, внесених власниками, та фіксацію заявок і згод;
- дотримання вимог Закону України «Про захист персональних даних» щодо захисту даних у межах систем ROVVELA;
- добросовісний розгляд скарг щодо порушень правил Платформи.
Жодне положення документів ROVVELA не виключає і не обмежує відповідальності оператора у випадках умислу, грубої необережності або в межах, прямо заборонених імперативними нормами законодавства України (ЦКУ, Закон України «Про захист прав споживачів»).

2. Обмеження відповідальності щодо дій третіх осіб
ROVVELA не несе відповідальності за:
- фактичний технічний і санітарний стан об'єкта, дії або бездіяльність власника чи мандрівника під час проживання;
- виконання прямих грошових розрахунків між мандрівником і власником;
- затримки оновлення зовнішніх календарів iCal на стороні третіх платформ (Airbnb, Booking.com тощо).

3. Відповідальність власника об'єкта
Власник самостійно несе відповідальність за безпеку та відповідність житла опису, актуальність календаря, виконання підтверджених бронювань, своєчасну сплату комісії ROVVELA, дотримання вимог законодавства про підприємницьку діяльність, сплату податків і туристичного збору (ст. 268 ПКУ).

4. Відповідальність мандрівника
Мандрівник несе відповідальність за достовірність своїх даних, своєчасне виконання погоджених із власником умов оплати, дотримання правил об'єкта та відшкодування документально підтвердженої шкоди майну власника, завданої з вини гостя (ст. 1166 ЦКУ).

5. Форс-мажор
Сторони звільняються від відповідальності за невиконання зобов'язань унаслідок обставин непереборної сили (включно з наслідками воєнних дій на території України) за умови своєчасного повідомлення іншої сторони.`
	}
];
Object.fromEntries(DEFAULT_LEGAL_DOCS.map((d) => [d.slug, d]));
function getLegalDocList(docs) {
	if (!docs || !docs.length) return DEFAULT_LEGAL_DOCS;
	const bySlug = new Map(docs.map((d) => [d.slug, d]));
	return DEFAULT_LEGAL_DOCS.map((def) => {
		const stored = bySlug.get(def.slug);
		if (!stored) return def;
		const effectiveDate = stored.effectiveDate || def.effectiveDate;
		const isMandatory = stored.isMandatory ?? def.isMandatory;
		const audience = stored.audience ?? def.audience;
		const locale = stored.locale ?? def.locale;
		return {
			...def,
			...stored,
			requiresLawyerReview: typeof stored.requiresLawyerReview === "boolean" ? stored.requiresLawyerReview : def.requiresLawyerReview,
			...effectiveDate !== void 0 ? { effectiveDate } : {},
			...isMandatory !== void 0 ? { isMandatory } : {},
			...audience !== void 0 ? { audience } : {},
			...locale !== void 0 ? { locale } : {}
		};
	});
}
function interpolateOperatorRequisites(content, settings) {
	const placeholder = "[Заповнюється адміністратором у налаштуваннях платформи]";
	const legalName = settings?.operatorLegalName?.trim() || placeholder;
	const status = settings?.operatorStatus?.trim() || placeholder;
	const edrpou = settings?.operatorEdrpou?.trim() || placeholder;
	const address = settings?.operatorAddress?.trim() || placeholder;
	const email = settings?.operatorContactEmail?.trim() || settings?.supportEmail?.trim() || placeholder;
	return content.replaceAll("{{OPERATOR_LEGAL_NAME}}", legalName).replaceAll("{{OPERATOR_STATUS}}", status).replaceAll("{{OPERATOR_EDRPOU}}", edrpou).replaceAll("{{OPERATOR_ADDRESS}}", address).replaceAll("{{OPERATOR_EMAIL}}", email).replaceAll("{{OPERATOR_CONTACT_EMAIL}}", email);
}
/**
* Legacy demo listing IDs from pre-launch prototypes.
* Used exclusively to purge stale demo IDs from browser storage and ignore
* any unpurged legacy demo rows returned from older database snapshots.
*/
var LEGACY_DEMO_LISTING_IDS = /* @__PURE__ */ new Set([
	"l-1",
	"l-2",
	"l-3",
	"l-4",
	"l-5",
	"l-6",
	"l-7",
	"l-8",
	"l-9",
	"l-10",
	"l-11",
	"l-12",
	"l-13",
	"l-14",
	"l-15",
	"l-16",
	"l-17",
	"l-18",
	"l-19",
	"l-20",
	"l-21",
	"l-22",
	"l-23",
	"l-24"
]);
function isLegacyDemoListingId(id) {
	return LEGACY_DEMO_LISTING_IDS.has(id);
}
function isDemoEmail(email) {
	if (!email) return false;
	return email.trim().toLowerCase().endsWith("@demo.rovela.example");
}
var DEFAULT_REGIONS = [
	{
		id: "if",
		region: "Івано-Франківська",
		cities: [
			{
				name: "Яремче",
				lat: 48.452,
				lng: 24.554
			},
			{
				name: "Поляниця",
				lat: 48.359,
				lng: 24.414
			},
			{
				name: "Верховина",
				lat: 48.152,
				lng: 24.828
			},
			{
				name: "Ворохта",
				lat: 48.288,
				lng: 24.565
			}
		]
	},
	{
		id: "zk",
		region: "Закарпатська",
		cities: [
			{
				name: "Пилипець",
				lat: 48.67,
				lng: 23.337
			},
			{
				name: "Синевир",
				lat: 48.504,
				lng: 23.621
			},
			{
				name: "Мукачево",
				lat: 48.442,
				lng: 22.718
			},
			{
				name: "Ясіня",
				lat: 48.268,
				lng: 24.355
			}
		]
	},
	{
		id: "lv",
		region: "Львівська",
		cities: [
			{
				name: "Львів",
				lat: 49.841,
				lng: 24.031
			},
			{
				name: "Славське",
				lat: 48.847,
				lng: 23.45
			},
			{
				name: "Східниця",
				lat: 49.23,
				lng: 23.347
			}
		]
	},
	{
		id: "kv",
		region: "Київська",
		cities: [
			{
				name: "Київ",
				lat: 50.45,
				lng: 30.523
			},
			{
				name: "Вишгород",
				lat: 50.586,
				lng: 30.486
			},
			{
				name: "Богуслав",
				lat: 49.546,
				lng: 30.873
			}
		]
	},
	{
		id: "od",
		region: "Одеська",
		cities: [
			{
				name: "Одеса",
				lat: 46.482,
				lng: 30.723
			},
			{
				name: "Затока",
				lat: 46.067,
				lng: 30.456
			},
			{
				name: "Вилкове",
				lat: 45.399,
				lng: 29.593
			}
		]
	},
	{
		id: "vl",
		region: "Волинська",
		cities: [{
			name: "Шацьк",
			lat: 51.49,
			lng: 23.93
		}, {
			name: "Світязь",
			lat: 51.479,
			lng: 23.854
		}]
	},
	{
		id: "km",
		region: "Хмельницька",
		cities: [{
			name: "Бакота",
			lat: 48.587,
			lng: 26.999
		}, {
			name: "Кам'янець-Подільський",
			lat: 48.68,
			lng: 26.585
		}]
	},
	{
		id: "cv",
		region: "Чернівецька",
		cities: [{
			name: "Мигове",
			lat: 48.133,
			lng: 25.35
		}, {
			name: "Чернівці",
			lat: 48.291,
			lng: 25.935
		}]
	},
	{
		id: "ck",
		region: "Черкаська",
		cities: [{
			name: "Канів",
			lat: 49.752,
			lng: 31.456
		}, {
			name: "Буки",
			lat: 49.095,
			lng: 30.402
		}]
	},
	{
		id: "pl",
		region: "Полтавська",
		cities: [{
			name: "Миргород",
			lat: 49.965,
			lng: 33.611
		}, {
			name: "Опішня",
			lat: 49.957,
			lng: 34.611
		}]
	},
	{
		id: "dp",
		region: "Дніпропетровська",
		cities: [{
			name: "Дніпро",
			lat: 48.464,
			lng: 35.046
		}]
	},
	{
		id: "kh",
		region: "Харківська",
		cities: [{
			name: "Харків",
			lat: 49.993,
			lng: 36.23
		}, {
			name: "Коропове",
			lat: 49.591,
			lng: 36.338
		}]
	},
	{
		id: "vn",
		region: "Вінницька",
		cities: [{
			name: "Вінниця",
			lat: 49.233,
			lng: 28.468
		}]
	},
	{
		id: "tr",
		region: "Тернопільська",
		cities: [{
			name: "Заліщики",
			lat: 48.64,
			lng: 25.736
		}]
	},
	{
		id: "cn",
		region: "Чернігівська",
		cities: [{
			name: "Чернігів",
			lat: 51.498,
			lng: 31.289
		}]
	}
].map((p) => ({
	id: p.id,
	name: p.region,
	enabled: true,
	cities: p.cities.map((c) => c.name)
}));
var DEFAULT_SETTINGS = {
	platformName: "ROVVELA",
	supportEmail: "support@rovvela.com",
	defaultCurrency: "UAH",
	commissionPct: 10,
	providerFeePct: 0,
	categoryCommissions: {},
	premoderation: false,
	minPhotos: 3,
	maxPhotos: 10,
	minDescription: 60,
	moderationSlaHours: 24,
	autoFlagComplaints: true,
	notifyNewListing: true,
	notifyComplaint: true,
	notifyPayout: false,
	notifyDigest: true,
	showDemoListings: false,
	testModeEnabled: true,
	livePaymentsEnabled: false,
	commissionDueDays: 14,
	overdueRestrictionDays: 14,
	stayConfirmationWindowDays: 5,
	hostCommissionOnlinePayEnabled: false,
	operatorLegalName: "ROVVELA",
	operatorStatus: "Онлайн-платформа бронювання житла та кемпінгів",
	operatorEdrpou: "",
	operatorAddress: "Україна",
	operatorContactEmail: "support@rovvela.com"
};
/**
* Returns a clean-slate production AppState with zero demo/mock entities.
* Only real system configuration (regions, legal documents, default platform settings) is included.
*/
function buildCleanState() {
	return {
		version: 5,
		role: null,
		settings: {
			...DEFAULT_SETTINGS,
			categoryCommissions: {}
		},
		disabledCategories: [],
		regions: DEFAULT_REGIONS.map((r) => ({
			...r,
			cities: [...r.cities]
		})),
		users: [],
		listings: [],
		bookings: [],
		payments: [],
		payoutRequests: [],
		commissionEntries: [],
		commissionPayments: [],
		commissionRateHistory: [],
		notifications: [],
		legalDocs: DEFAULT_LEGAL_DOCS.map((doc) => ({ ...doc })),
		legalDocVersions: [],
		legalConsents: [],
		reviews: [],
		tickets: [],
		threads: [],
		audit: [],
		notices: [],
		favorites: [],
		draft: null
	};
}
/** Alias kept for backwards compatibility across imports; always returns clean empty production state. */
function buildSeed() {
	return buildCleanState();
}
var photo_apartment_1797012146191_default = "/assets/photo_apartment_1797012146191-CeoyBQOs.jpg";
var photo_bedroom_1797012158766_default = "/assets/photo_bedroom_1797012158766-IO6BMbK3.jpg";
var photo_camping_1797012146543_default = "/assets/photo_camping_1797012146543-8vkFSY_I.jpg";
var photo_caravan_1797012158224_default = "/assets/photo_caravan_1797012158224-BLzzxlBA.jpg";
var photo_cottage_1797012145716_default = "/assets/photo_cottage_1797012145716-BkapJmN9.jpg";
var photo_firepit_1797012159798_default = "/assets/photo_firepit_1797012159798-cWZt63dG.jpg";
var photo_glamping_1797012146415_default = "/assets/photo_glamping_1797012146415-mdgzIzrQ.jpg";
var photo_guesthouse_1797012145834_default = "/assets/photo_guesthouse_1797012145834-CbsymhI9.jpg";
var photo_house_1797012145723_default = "/assets/photo_house_1797012145723-D-MYfqb-.jpg";
var photo_kitchen_1797012158296_default = "/assets/photo_kitchen_1797012158296-CWNHGe7H.jpg";
var photo_motorhome_1797012157500_default = "/assets/photo_motorhome_1797012157500-yaEu2uv2.jpg";
var photo_rvpark_1797012159113_default = "/assets/photo_rvpark_1797012159113-CGeiGEZO.jpg";
var photo_tent_1797012147049_default = "/assets/photo_tent_1797012147049-De808QiN.jpg";
var photo_terrace_1797012158998_default = "/assets/photo_terrace_1797012158998-BN1ZzJEN.jpg";
/** Illustrative photos generated for the prototype — one cover per category. */
var COVER = {
	apartment: photo_apartment_1797012146191_default,
	house: photo_house_1797012145723_default,
	cottage: photo_cottage_1797012145716_default,
	guesthouse: photo_guesthouse_1797012145834_default,
	glamping: photo_glamping_1797012146415_default,
	camping: photo_camping_1797012146543_default,
	tent: photo_tent_1797012147049_default,
	motorhome: photo_motorhome_1797012157500_default,
	caravan: photo_caravan_1797012158224_default,
	rvpark: photo_rvpark_1797012159113_default
};
var DEMO_ASSET_MAP = {
	apartment: photo_apartment_1797012146191_default,
	bedroom: photo_bedroom_1797012158766_default,
	camping: photo_camping_1797012146543_default,
	caravan: photo_caravan_1797012158224_default,
	cottage: photo_cottage_1797012145716_default,
	firepit: photo_firepit_1797012159798_default,
	glamping: photo_glamping_1797012146415_default,
	guesthouse: photo_guesthouse_1797012145834_default,
	house: photo_house_1797012145723_default,
	kitchen: photo_kitchen_1797012158296_default,
	motorhome: photo_motorhome_1797012157500_default,
	rvpark: photo_rvpark_1797012159113_default,
	tent: photo_tent_1797012147049_default,
	terrace: photo_terrace_1797012158998_default
};
/**
* Resolves logical `rovela-demo://<key>` URLs stored in Supabase `listing_photos`
* to bundled Vite asset URLs while leaving real Supabase Storage HTTPS URLs intact.
*/
function resolveListingPhotoUrl(url, fallbackCategory) {
	if (url.startsWith("rovela-demo://")) return DEMO_ASSET_MAP[url.slice(14).toLowerCase()] ?? (fallbackCategory ? COVER[fallbackCategory] : "/assets/photo_apartment_1797012146191-CeoyBQOs.jpg");
	return url;
}
function nowIso() {
	const d = /* @__PURE__ */ new Date();
	return `${toISODate(d)}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:00`;
}
function getClient() {
	const client = getSupabaseBrowserClient();
	if (!client) throw new Error("Supabase не налаштовано (відсутні VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY).");
	return client;
}
function mapProfileRow(row) {
	const id = String(row["id"] ?? "");
	const authUid = typeof row["auth_user_id"] === "string" ? row["auth_user_id"] : void 0;
	const role = row["role"] === "admin" || row["role"] === "host" ? row["role"] : "traveler";
	const canHost = Boolean(row["can_host"]) || role === "host" || role === "admin";
	return {
		id,
		...authUid ? { uid: authUid } : {},
		name: String(row["full_name"] ?? ""),
		email: String(row["email"] ?? ""),
		phone: String(row["phone"] ?? ""),
		role,
		canHost,
		status: row["status"] === "blocked" ? "blocked" : "active",
		city: String(row["city"] ?? ""),
		joinedAt: String(row["joined_at"] ?? toISODate(/* @__PURE__ */ new Date())).slice(0, 10),
		lastActive: String(row["last_active_at"] ?? nowIso()),
		about: String(row["about"] ?? ""),
		activity: Array.isArray(row["activity"]) ? row["activity"] : [],
		...row["payout_settings"] && typeof row["payout_settings"] === "object" ? { payoutSettings: row["payout_settings"] } : {},
		...typeof row["legal_accepted_at"] === "string" ? { legalAcceptedAt: row["legal_accepted_at"] } : {},
		...typeof row["legal_version"] === "string" ? { legalVersion: row["legal_version"] } : {},
		...typeof row["host_terms_accepted_at"] === "string" ? { hostTermsAcceptedAt: row["host_terms_accepted_at"] } : {},
		...typeof row["host_terms_version"] === "string" ? { hostTermsVersion: row["host_terms_version"] } : {},
		...typeof row["marketing_consent"] === "boolean" ? { marketingConsent: row["marketing_consent"] } : {},
		...typeof row["marketing_consent_updated_at"] === "string" ? { marketingConsentUpdatedAt: row["marketing_consent_updated_at"] } : {},
		...row["is_tester"] ? { isTester: true } : {},
		...row["commission_override_pct"] !== null && row["commission_override_pct"] !== void 0 ? { commissionOverridePct: Number(row["commission_override_pct"]) } : {},
		...row["new_bookings_restricted"] ? { newBookingsRestricted: true } : {},
		...typeof row["restriction_reason"] === "string" && row["restriction_reason"] ? { restrictionReason: row["restriction_reason"] } : {},
		...typeof row["restricted_at"] === "string" ? { restrictedAt: row["restricted_at"] } : {},
		...typeof row["avatar_url"] === "string" && row["avatar_url"] ? { avatarUrl: row["avatar_url"] } : {}
	};
}
function mapPublicHostRow(row) {
	return {
		id: String(row["id"] ?? ""),
		name: String(row["full_name"] ?? "Власник"),
		email: "",
		phone: "",
		role: "host",
		status: "active",
		city: String(row["city"] ?? ""),
		joinedAt: String(row["joined_at"] ?? toISODate(/* @__PURE__ */ new Date())).slice(0, 10),
		lastActive: "",
		about: "",
		activity: [],
		...row["new_bookings_restricted"] ? { newBookingsRestricted: true } : {},
		...typeof row["avatar_url"] === "string" && row["avatar_url"] ? { avatarUrl: row["avatar_url"] } : {}
	};
}
function mapListingRows(listingRows, photoRows, amenityRows, seasonalRows, availabilityRows) {
	const photosByListing = /* @__PURE__ */ new Map();
	for (const p of photoRows) {
		const lid = String(p["listing_id"] ?? "");
		const list = photosByListing.get(lid) ?? [];
		list.push({
			url: String(p["url"] ?? ""),
			sort: Number(p["sort_order"] ?? 0)
		});
		photosByListing.set(lid, list);
	}
	const amenitiesByListing = /* @__PURE__ */ new Map();
	for (const a of amenityRows) {
		const lid = String(a["listing_id"] ?? "");
		const list = amenitiesByListing.get(lid) ?? [];
		list.push(String(a["amenity_code"] ?? ""));
		amenitiesByListing.set(lid, list);
	}
	const seasonalByListing = /* @__PURE__ */ new Map();
	for (const sp of seasonalRows) {
		const lid = String(sp["listing_id"] ?? "");
		const list = seasonalByListing.get(lid) ?? [];
		const label = typeof sp["label"] === "string" && sp["label"].trim() ? sp["label"].trim() : void 0;
		list.push({
			id: String(sp["id"] ?? ""),
			from: String(sp["start_date"] ?? "").slice(0, 10),
			to: String(sp["end_date"] ?? "").slice(0, 10),
			price: Number(sp["nightly_price"] ?? 0),
			...label ? { label } : {}
		});
		seasonalByListing.set(lid, list);
	}
	const blockedByListing = /* @__PURE__ */ new Map();
	const blockedReasonsByListing = /* @__PURE__ */ new Map();
	for (const av of availabilityRows) {
		if (av["status"] !== "blocked") continue;
		const lid = String(av["listing_id"] ?? "");
		const day = String(av["day"] ?? "").slice(0, 10);
		const list = blockedByListing.get(lid) ?? [];
		if (!list.includes(day)) list.push(day);
		blockedByListing.set(lid, list);
		const reason = typeof av["reason"] === "string" ? av["reason"].trim() : "";
		if (reason) {
			const reasons = blockedReasonsByListing.get(lid) ?? {};
			reasons[day] = reason;
			blockedReasonsByListing.set(lid, reasons);
		}
	}
	return listingRows.filter((row) => String(row["status"] ?? "") !== "deleted" && !row["deleted_at"]).map((row) => {
		const id = String(row["id"] ?? "");
		const category = String(row["category"] ?? "house");
		const rawPhotos = (photosByListing.get(id) ?? []).sort((a, b) => a.sort - b.sort).map((p) => resolveListingPhotoUrl(p.url, category));
		const hostUid = typeof row["host_auth_uid"] === "string" ? row["host_auth_uid"] : void 0;
		const blockedReasons = blockedReasonsByListing.get(id);
		return {
			id,
			category,
			status: String(row["status"] ?? "draft"),
			isDemo: Boolean(row["is_demo"]),
			...row["is_test"] ? { isTest: true } : {},
			hostId: String(row["host_id"] ?? ""),
			...hostUid ? { hostUid } : {},
			pausedBy: row["paused_by"] === "host" || row["paused_by"] === "admin" ? row["paused_by"] : "",
			moderationNote: String(row["moderation_note"] ?? ""),
			title: String(row["title"] ?? ""),
			description: String(row["description"] ?? ""),
			guests: Number(row["guests"] ?? 2),
			sleeps: Number(row["sleeps"] ?? 2),
			bedrooms: Number(row["bedrooms"] ?? 0),
			beds: Number(row["beds"] ?? 0),
			bathrooms: Number(row["bathrooms"] ?? 0),
			features: Array.isArray(row["features"]) ? row["features"] : [],
			country: String(row["country"] ?? "Україна"),
			region: String(row["region"] ?? ""),
			city: String(row["city"] ?? ""),
			address: String(row["address"] ?? ""),
			lat: Number(row["lat"] ?? 0),
			lng: Number(row["lng"] ?? 0),
			photos: rawPhotos,
			amenities: amenitiesByListing.get(id) ?? [],
			price: Number(row["price"] ?? 0),
			currency: row["currency"] === "EUR" || row["currency"] === "USD" ? row["currency"] : "UAH",
			includedGuests: Number(row["included_guests"] ?? 2),
			extraGuestFee: Number(row["extra_guest_fee"] ?? 0),
			minNights: Number(row["min_nights"] ?? 1),
			deposit: Number(row["deposit"] ?? 0),
			cancellation: row["cancellation"] === "flexible" || row["cancellation"] === "strict" ? row["cancellation"] : "moderate",
			checkIn: String(row["check_in_time"] ?? "15:00"),
			checkOut: String(row["check_out_time"] ?? "11:00"),
			acceptedPaymentMethods: Array.isArray(row["accepted_payment_methods"]) && row["accepted_payment_methods"].length > 0 ? row["accepted_payment_methods"] : ["cash", "card_to_owner"],
			...typeof row["payment_instructions"] === "string" ? { paymentInstructions: row["payment_instructions"] } : {},
			blockedDates: blockedByListing.get(id) ?? [],
			...blockedReasons ? { blockedReasons } : {},
			seasonal: seasonalByListing.get(id) ?? [],
			rating: Number(row["rating"] ?? 0),
			reviewsCount: Number(row["reviews_count"] ?? 0),
			views: Number(row["views"] ?? 0),
			createdAt: String(row["created_at"] ?? nowIso()),
			updatedAt: String(row["updated_at"] ?? nowIso()),
			history: Array.isArray(row["history"]) ? row["history"] : [],
			...row["commission_override_pct"] !== null && row["commission_override_pct"] !== void 0 ? { commissionOverridePct: Number(row["commission_override_pct"]) } : {},
			...typeof row["deleted_at"] === "string" && row["deleted_at"] ? { deletedAt: row["deleted_at"] } : {}
		};
	});
}
function mapBookingRow(row) {
	const travelerUid = typeof row["traveler_auth_uid"] === "string" ? row["traveler_auth_uid"] : void 0;
	const hostUid = typeof row["host_auth_uid"] === "string" ? row["host_auth_uid"] : void 0;
	return {
		id: String(row["id"] ?? ""),
		listingId: String(row["listing_id"] ?? ""),
		travelerId: String(row["traveler_id"] ?? ""),
		...travelerUid ? { travelerUid } : {},
		hostId: String(row["host_id"] ?? ""),
		...hostUid ? { hostUid } : {},
		from: String(row["check_in"] ?? "").slice(0, 10),
		to: String(row["check_out"] ?? "").slice(0, 10),
		guests: Number(row["guests"] ?? 1),
		nights: Number(row["nights"] ?? 1),
		total: Number(row["total_amount"] ?? 0),
		commission: Number(row["commission_amount"] ?? 0),
		...row["commission_pct"] != null ? { commissionPct: Number(row["commission_pct"]) } : {},
		...row["provider_fee_pct"] != null ? { providerFeePct: Number(row["provider_fee_pct"]) } : {},
		...row["provider_fee"] != null ? { providerFee: Number(row["provider_fee"]) } : {},
		...row["net_platform_revenue"] != null ? { netPlatformRevenue: Number(row["net_platform_revenue"]) } : {},
		status: String(row["status"] ?? "pending"),
		createdAt: String(row["created_at"] ?? nowIso()),
		...typeof row["expires_at"] === "string" ? { expiresAt: row["expires_at"] } : {},
		paymentStatus: String(row["payment_status"] ?? "unpaid"),
		...typeof row["payment_order_id"] === "string" ? { paymentOrderId: row["payment_order_id"] } : {},
		...typeof row["payment_provider"] === "string" ? { paymentProvider: row["payment_provider"] } : {},
		...row["payment_mode"] === "live" || row["payment_mode"] === "test" ? { paymentMode: row["payment_mode"] } : {},
		currency: row["currency"] === "EUR" || row["currency"] === "USD" ? row["currency"] : "UAH",
		...row["refund_amount"] != null ? { refundAmount: Number(row["refund_amount"]) } : {},
		...typeof row["refund_ref"] === "string" ? { refundRef: row["refund_ref"] } : {},
		...typeof row["refund_reason"] === "string" ? { refundReason: row["refund_reason"] } : {},
		...String(row["status"] ?? "") === "rejected" && typeof row["refund_reason"] === "string" ? { rejectionReason: row["refund_reason"] } : {},
		...row["payment_method"] === "cash" || row["payment_method"] === "card_to_owner" || row["payment_method"] === "other_agreed" ? { paymentMethod: row["payment_method"] } : { paymentMethod: "cash" },
		...typeof row["host_payment_status"] === "string" ? { hostPaymentStatus: row["host_payment_status"] } : { hostPaymentStatus: "awaiting_onsite" },
		...typeof (row["host_payment_marked_at"] ?? row["host_payment_confirmed_at"]) === "string" ? { hostPaymentConfirmedAt: String(row["host_payment_marked_at"] ?? row["host_payment_confirmed_at"]) } : {},
		...typeof row["host_payment_note"] === "string" && row["host_payment_note"] ? { hostPaymentNote: row["host_payment_note"] } : {},
		...typeof row["checked_in_at"] === "string" ? { checkedInAt: row["checked_in_at"] } : {},
		...typeof row["host_stay_confirmation"] === "string" ? { hostStayConfirmation: row["host_stay_confirmation"] } : {},
		...typeof row["host_stay_confirmed_at"] === "string" ? { hostStayConfirmedAt: row["host_stay_confirmed_at"] } : {},
		...typeof row["host_stay_note"] === "string" && row["host_stay_note"] ? { hostStayNote: row["host_stay_note"] } : {},
		...typeof row["traveler_stay_confirmation"] === "string" ? { travelerStayConfirmation: row["traveler_stay_confirmation"] } : {},
		...typeof row["traveler_stay_confirmed_at"] === "string" ? { travelerStayConfirmedAt: row["traveler_stay_confirmed_at"] } : {},
		...typeof row["traveler_stay_note"] === "string" && row["traveler_stay_note"] ? { travelerStayNote: row["traveler_stay_note"] } : {},
		...typeof row["stay_confirmation_requested_at"] === "string" ? { stayConfirmationRequestedAt: row["stay_confirmation_requested_at"] } : {},
		...typeof (row["stay_confirmation_deadline_at"] ?? row["stay_confirmation_deadline"]) === "string" ? { stayConfirmationDeadline: String(row["stay_confirmation_deadline_at"] ?? row["stay_confirmation_deadline"]) } : {},
		...typeof row["dispute_type"] === "string" && row["dispute_type"] ? { disputeType: row["dispute_type"] } : {},
		...typeof row["dispute_reason"] === "string" && row["dispute_reason"] ? { disputeReason: row["dispute_reason"] } : {},
		...typeof row["dispute_opened_by"] === "string" && row["dispute_opened_by"] ? { disputeOpenedBy: row["dispute_opened_by"] } : {},
		...typeof row["dispute_opened_at"] === "string" ? { disputeOpenedAt: row["dispute_opened_at"] } : {},
		...typeof row["dispute_resolution"] === "string" && row["dispute_resolution"] ? { disputeResolution: row["dispute_resolution"] } : {},
		...typeof row["dispute_resolved_by"] === "string" && row["dispute_resolved_by"] ? { disputeResolvedBy: row["dispute_resolved_by"] } : {},
		...typeof row["dispute_resolved_at"] === "string" ? { disputeResolvedAt: row["dispute_resolved_at"] } : {},
		...typeof row["host_checkin_status"] === "string" ? { hostCheckInStatus: row["host_checkin_status"] } : {},
		...typeof row["host_checkin_confirmed_at"] === "string" ? { hostCheckInConfirmedAt: row["host_checkin_confirmed_at"] } : {},
		...typeof row["host_checkin_note"] === "string" && row["host_checkin_note"] ? { hostCheckInNote: row["host_checkin_note"] } : {},
		...typeof row["traveler_checkin_status"] === "string" ? { travelerCheckInStatus: row["traveler_checkin_status"] } : {},
		...typeof row["traveler_checkin_confirmed_at"] === "string" ? { travelerCheckInConfirmedAt: row["traveler_checkin_confirmed_at"] } : {},
		...typeof row["traveler_checkin_note"] === "string" && row["traveler_checkin_note"] ? { travelerCheckInNote: row["traveler_checkin_note"] } : {},
		...typeof row["mutual_checkin_confirmed_at"] === "string" ? { mutualCheckInConfirmedAt: row["mutual_checkin_confirmed_at"] } : {},
		...Array.isArray(row["lifecycle_events"]) ? { lifecycleEvents: row["lifecycle_events"] } : {},
		...row["actual_nights"] != null ? { actualNights: Number(row["actual_nights"]) } : {},
		...(row["actual_total_amount"] ?? row["actual_total"]) != null ? {
			actualTotal: Number(row["actual_total_amount"] ?? row["actual_total"]),
			actualTotalAmount: Number(row["actual_total_amount"] ?? row["actual_total"])
		} : {},
		...row["is_test"] ? { isTest: true } : {}
	};
}
function mapPaymentRow(row) {
	const rawStatus = String(row["status"] ?? "pending");
	const mappedStatus = rawStatus === "paid" || rawStatus === "success" ? "success" : rawStatus === "failed" || rawStatus === "cancelled" ? "failed" : "pending";
	return {
		id: String(row["id"] ?? ""),
		bookingId: String(row["booking_id"] ?? ""),
		type: String(row["payment_type"] ?? "payment"),
		amount: Number(row["amount"] ?? 0),
		status: mappedStatus,
		at: String(row["created_at"] ?? nowIso()),
		party: String(row["party"] ?? ""),
		...typeof row["traveler_auth_uid"] === "string" ? { travelerUid: row["traveler_auth_uid"] } : {},
		...typeof row["host_auth_uid"] === "string" ? { hostUid: row["host_auth_uid"] } : {},
		...typeof row["order_id"] === "string" ? { orderId: row["order_id"] } : {},
		...typeof row["provider"] === "string" ? { provider: row["provider"] } : {},
		...row["mode"] === "live" || row["mode"] === "test" ? { mode: row["mode"] } : {},
		...typeof row["transaction_ref"] === "string" ? { transferRef: row["transaction_ref"] } : {},
		currency: row["currency"] === "EUR" || row["currency"] === "USD" ? row["currency"] : "UAH",
		...row["is_test"] ? { isTest: true } : {}
	};
}
function mapPayoutRow(row) {
	return {
		id: String(row["id"] ?? ""),
		hostId: String(row["host_id"] ?? ""),
		hostUid: String(row["host_auth_uid"] ?? row["host_id"] ?? ""),
		hostName: String(row["host_name"] ?? ""),
		amount: Number(row["amount"] ?? 0),
		currency: row["currency"] === "EUR" || row["currency"] === "USD" ? row["currency"] : "UAH",
		method: row["method"] === "card" ? "card" : "iban",
		destination: String(row["destination"] ?? ""),
		...typeof row["okpo"] === "string" ? { okpo: row["okpo"] } : {},
		recipientName: String(row["recipient_name"] ?? ""),
		status: String(row["status"] ?? "requested"),
		transferRef: String(row["transfer_ref"] ?? ""),
		note: String(row["note"] ?? ""),
		requestedAt: String(row["requested_at"] ?? nowIso()),
		processedAt: String(row["processed_at"] ?? ""),
		processedBy: String(row["processed_by"] ?? ""),
		mode: row["mode"] === "provider_api" ? "provider_api" : "manual_bank"
	};
}
function mapReviewRow(row) {
	return {
		id: String(row["id"] ?? ""),
		listingId: String(row["listing_id"] ?? ""),
		authorId: String(row["author_id"] ?? ""),
		...typeof row["author_auth_uid"] === "string" ? { authorUid: row["author_auth_uid"] } : {},
		...typeof row["host_auth_uid"] === "string" ? { hostUid: row["host_auth_uid"] } : {},
		rating: Number(row["rating"] ?? 5),
		text: String(row["text"] ?? ""),
		at: String(row["created_at"] ?? nowIso()),
		status: String(row["status"] ?? "published"),
		complaint: String(row["complaint"] ?? ""),
		hiddenReason: String(row["hidden_reason"] ?? ""),
		reply: String(row["reply"] ?? "")
	};
}
function mapNotificationRow(row) {
	return {
		id: String(row["id"] ?? ""),
		userId: String(row["user_id"] ?? ""),
		userUid: String(row["user_auth_uid"] ?? row["user_id"] ?? ""),
		role: String(row["role"] ?? "traveler"),
		event: String(row["event"] ?? "notice"),
		title: String(row["title"] ?? ""),
		body: String(row["body"] ?? ""),
		channel: row["channel"] === "email" ? "email" : "in_app",
		emailStatus: String(row["email_status"] ?? "not_applicable"),
		...typeof row["email_to"] === "string" ? { emailTo: row["email_to"] } : {},
		...typeof row["push_status"] === "string" ? { pushStatus: row["push_status"] } : {},
		...typeof row["dedupe_key"] === "string" && row["dedupe_key"] ? { dedupeKey: row["dedupe_key"] } : {},
		read: Boolean(row["is_read"]),
		createdAt: String(row["created_at"] ?? nowIso()),
		...typeof row["link"] === "string" ? { link: row["link"] } : {},
		...row["is_test"] ? { isTest: true } : {}
	};
}
function mapHostNoticesFromNotifications(notifs) {
	return notifs.filter((n) => n.role === "host").map((n) => ({
		id: n.id,
		hostId: n.userId,
		hostUid: n.userUid,
		text: n.body || n.title,
		at: n.createdAt,
		read: n.read
	}));
}
function mapMessagesToThreads(rows) {
	const map = /* @__PURE__ */ new Map();
	for (const row of rows) {
		const threadId = String(row["thread_id"] ?? "");
		if (!threadId) continue;
		const existing = map.get(threadId);
		const msg = {
			from: row["sender_role"] === "host" ? "host" : "guest",
			text: String(row["body"] ?? ""),
			at: String(row["created_at"] ?? nowIso())
		};
		if (existing) {
			existing.messages.push(msg);
			if (!row["is_read"] && msg.from === "guest") existing.unread = true;
		} else map.set(threadId, {
			id: threadId,
			listingId: String(row["listing_id"] ?? ""),
			travelerId: String(row["traveler_id"] ?? ""),
			...typeof row["traveler_auth_uid"] === "string" ? { travelerUid: row["traveler_auth_uid"] } : {},
			hostId: String(row["host_id"] ?? ""),
			...typeof row["host_auth_uid"] === "string" ? { hostUid: row["host_auth_uid"] } : {},
			unread: !row["is_read"] && msg.from === "guest",
			messages: [msg]
		});
	}
	return Array.from(map.values());
}
function mapTicketRow(row) {
	return {
		id: String(row["id"] ?? ""),
		userId: String(row["user_id"] ?? ""),
		...typeof row["user_auth_uid"] === "string" ? { userUid: row["user_auth_uid"] } : {},
		from: row["sender_role"] === "host" ? "host" : "traveler",
		subject: String(row["subject"] ?? ""),
		status: String(row["status"] ?? "open"),
		updatedAt: String(row["updated_at"] ?? nowIso()),
		messages: Array.isArray(row["messages"]) ? row["messages"] : []
	};
}
function mapAuditRow(row) {
	return {
		id: String(row["id"] ?? ""),
		at: String(row["created_at"] ?? nowIso()),
		actor: String(row["actor_name"] ?? "Адміністратор"),
		...typeof row["actor_auth_uid"] === "string" ? { actorUid: row["actor_auth_uid"] } : {},
		action: String(row["action"] ?? ""),
		target: String(row["target_id"] ?? ""),
		result: row["result"] === "denied" ? "denied" : "success"
	};
}
function mapSettingsRow(row) {
	if (!row) return null;
	const fallback = buildSeed();
	return {
		settings: {
			platformName: String(row["platform_name"] ?? fallback.settings.platformName),
			supportEmail: String(row["support_email"] ?? fallback.settings.supportEmail),
			defaultCurrency: row["default_currency"] === "EUR" || row["default_currency"] === "USD" ? row["default_currency"] : "UAH",
			commissionPct: Number(row["commission_pct"] ?? fallback.settings.commissionPct),
			providerFeePct: Number(row["provider_fee_pct"] ?? fallback.settings.providerFeePct ?? 2),
			categoryCommissions: row["category_commissions"] && typeof row["category_commissions"] === "object" ? row["category_commissions"] : {},
			premoderation: Boolean(row["premoderation"] ?? false),
			minPhotos: Number(row["min_photos"] ?? 3),
			maxPhotos: Number(row["max_photos"] ?? 10),
			minDescription: Number(row["min_description"] ?? 60),
			moderationSlaHours: Number(row["moderation_sla_hours"] ?? 24),
			autoFlagComplaints: Boolean(row["auto_flag_complaints"] ?? true),
			notifyNewListing: Boolean(row["notify_new_listing"] ?? true),
			notifyComplaint: Boolean(row["notify_complaint"] ?? true),
			notifyPayout: Boolean(row["notify_payout"] ?? false),
			notifyDigest: Boolean(row["notify_digest"] ?? true),
			showDemoListings: false,
			testModeEnabled: row["test_mode_enabled"] !== false,
			livePaymentsEnabled: false,
			commissionDueDays: Number(row["commission_due_days"] ?? 14),
			overdueRestrictionDays: Number(row["overdue_restriction_days"] ?? 14),
			stayConfirmationWindowDays: Number(row["stay_confirmation_window_days"] ?? 5),
			hostCommissionOnlinePayEnabled: row["host_commission_online_pay_enabled"] === true,
			...(() => {
				const req = row["operator_requisites"] && typeof row["operator_requisites"] === "object" ? row["operator_requisites"] : null;
				if (!req) return {};
				return {
					...typeof req["operatorLegalName"] === "string" ? { operatorLegalName: req["operatorLegalName"] } : {},
					...typeof req["operatorStatus"] === "string" ? { operatorStatus: req["operatorStatus"] } : {},
					...typeof req["operatorEdrpou"] === "string" ? { operatorEdrpou: req["operatorEdrpou"] } : {},
					...typeof req["operatorAddress"] === "string" ? { operatorAddress: req["operatorAddress"] } : {},
					...typeof req["operatorContactEmail"] === "string" ? { operatorContactEmail: req["operatorContactEmail"] } : {},
					...typeof req["operatorIban"] === "string" ? { operatorIban: req["operatorIban"] } : {},
					...typeof req["operatorBankCard"] === "string" ? { operatorBankCard: req["operatorBankCard"] } : {},
					...typeof req["operatorCardHolder"] === "string" ? { operatorCardHolder: req["operatorCardHolder"] } : {},
					...typeof req["operatorBankName"] === "string" ? { operatorBankName: req["operatorBankName"] } : {},
					...typeof req["operatorMfo"] === "string" ? { operatorMfo: req["operatorMfo"] } : {},
					...typeof req["operatorPaymentPurposeTemplate"] === "string" ? { operatorPaymentPurposeTemplate: req["operatorPaymentPurposeTemplate"] } : {},
					...Array.isArray(req["operatorPaymentChannels"]) ? { operatorPaymentChannels: req["operatorPaymentChannels"].filter((c) => c === "bank_transfer" || c === "card_transfer" || c === "hosted_link") } : {},
					...typeof req["operatorActivePaymentMethod"] === "string" && (req["operatorActivePaymentMethod"] === "both" || req["operatorActivePaymentMethod"] === "bank_transfer" || req["operatorActivePaymentMethod"] === "card_transfer") ? { operatorActivePaymentMethod: req["operatorActivePaymentMethod"] } : {},
					...typeof req["operatorPaymentNote"] === "string" ? { operatorPaymentNote: req["operatorPaymentNote"] } : {},
					...typeof req["operatorCommissionPaymentUrl"] === "string" && /^https:\/\/[^\s]+$/i.test(req["operatorCommissionPaymentUrl"].trim()) ? { operatorCommissionPaymentUrl: req["operatorCommissionPaymentUrl"].trim() } : {}
				};
			})()
		},
		disabledCategories: Array.isArray(row["disabled_categories"]) ? row["disabled_categories"] : [],
		regions: Array.isArray(row["regions"]) && row["regions"].length > 0 ? row["regions"] : fallback.regions,
		legalDocs: Array.isArray(row["legal_docs"]) && row["legal_docs"].length > 0 ? row["legal_docs"] : DEFAULT_LEGAL_DOCS
	};
}
function mapLegalVersionRow(row) {
	return {
		id: String(row["id"] ?? ""),
		slug: String(row["slug"] ?? "terms"),
		title: String(row["title"] ?? ""),
		version: String(row["version"] ?? ""),
		effectiveDate: String(row["effective_date"] ?? "").slice(0, 10),
		summary: String(row["summary"] ?? ""),
		content: String(row["content"] ?? ""),
		isMandatory: Boolean(row["is_mandatory"]),
		requiresLawyerReview: typeof row["requires_lawyer_review"] === "boolean" ? Boolean(row["requires_lawyer_review"]) : true,
		audience: row["audience"] === "host" || row["audience"] === "traveler" ? row["audience"] : "all",
		publishedAt: String(row["created_at"] ?? nowIso()),
		publishedBy: String(row["published_by"] ?? "Адміністратор")
	};
}
function mapUserConsentRow(row) {
	const userUid = typeof row["auth_user_id"] === "string" ? row["auth_user_id"] : void 0;
	return {
		id: String(row["id"] ?? ""),
		userId: String(row["user_id"] ?? ""),
		...userUid ? { userUid } : {},
		documentSlug: String(row["document_slug"] ?? "terms"),
		documentTitle: String(row["document_title"] ?? ""),
		documentVersion: String(row["document_version"] ?? ""),
		consentType: String(row["consent_type"] ?? "mandatory_registration"),
		accepted: row["accepted"] !== false,
		...typeof row["effective_date"] === "string" ? { effectiveDate: row["effective_date"].slice(0, 10) } : {},
		acceptedAt: String(row["accepted_at"] ?? nowIso())
	};
}
function mapBookingLocks(rows) {
	return rows.filter((r) => r["status"] === "booked").map((r) => {
		const listingId = String(r["listing_id"] ?? "");
		const date = String(r["day"] ?? "").slice(0, 10);
		return {
			id: `${listingId}_${date}`,
			listingId,
			bookingId: String(r["booking_id"] ?? ""),
			date,
			hostUid: String(r["host_auth_uid"] ?? "")
		};
	});
}
function mapCommissionEntryRow(row) {
	const created = String(row["created_at"] ?? nowIso());
	return {
		id: String(row["id"] ?? ""),
		bookingId: String(row["booking_id"] ?? ""),
		listingId: String(row["listing_id"] ?? ""),
		hostId: String(row["host_id"] ?? ""),
		...typeof row["host_auth_uid"] === "string" ? { hostUid: row["host_auth_uid"] } : {},
		bookingTotal: Number(row["booking_total"] ?? 0),
		commissionPct: Number(row["commission_pct"] ?? 0),
		commissionAmount: Number(row["commission_amount"] ?? 0),
		paidAmount: Number(row["paid_amount"] ?? 0),
		currency: row["currency"] === "EUR" || row["currency"] === "USD" ? row["currency"] : "UAH",
		status: String(row["status"] ?? "unpaid"),
		accruedAt: String(row["accrued_at"] ?? created),
		dueAt: String(row["due_at"] ?? toISODate(/* @__PURE__ */ new Date())).slice(0, 10),
		...typeof row["paid_at"] === "string" ? { paidAt: row["paid_at"] } : {},
		...typeof row["last_reminder_at"] === "string" ? { lastReminderAt: row["last_reminder_at"] } : {},
		...row["reminders_count"] != null ? { remindersCount: Number(row["reminders_count"]) } : {},
		...typeof row["adjustment_reason"] === "string" && row["adjustment_reason"] ? { adjustmentReason: row["adjustment_reason"] } : {},
		...typeof row["adjusted_by"] === "string" && row["adjusted_by"] ? { adjustedBy: row["adjusted_by"] } : {},
		...typeof row["adjusted_at"] === "string" ? { adjustedAt: row["adjusted_at"] } : {},
		...row["is_test"] ? { isTest: true } : {},
		createdAt: created,
		updatedAt: String(row["updated_at"] ?? created)
	};
}
function mapCommissionPaymentRow(row) {
	const recordedByUid = row["recorded_by_uid"] ?? row["confirmed_by_uid"];
	return {
		id: String(row["id"] ?? ""),
		commissionEntryId: String(row["commission_entry_id"] ?? ""),
		bookingId: String(row["booking_id"] ?? ""),
		hostId: String(row["host_id"] ?? ""),
		...typeof row["host_auth_uid"] === "string" ? { hostUid: row["host_auth_uid"] } : {},
		amount: Number(row["amount"] ?? 0),
		currency: row["currency"] === "EUR" || row["currency"] === "USD" ? row["currency"] : "UAH",
		paymentDate: String(row["payment_date"] ?? toISODate(/* @__PURE__ */ new Date())).slice(0, 10),
		reference: String(row["reference"] ?? ""),
		note: String(row["note"] ?? ""),
		confirmedBy: String(row["recorded_by"] ?? row["confirmed_by"] ?? "Адміністратор"),
		...typeof recordedByUid === "string" ? { confirmedByUid: recordedByUid } : {},
		createdAt: String(row["created_at"] ?? nowIso())
	};
}
function mapCommissionRateChangeRow(row) {
	const prevPct = row["previous_pct"] ?? row["old_pct"];
	return {
		id: String(row["id"] ?? ""),
		scope: String(row["scope"] ?? "global"),
		...typeof row["target_id"] === "string" ? { targetId: row["target_id"] } : {},
		targetLabel: String(row["target_label"] ?? ""),
		oldPct: prevPct != null ? Number(prevPct) : null,
		newPct: row["new_pct"] != null ? Number(row["new_pct"]) : null,
		reason: String(row["reason"] ?? ""),
		changedBy: String(row["changed_by"] ?? "Адміністратор"),
		...typeof row["changed_by_uid"] === "string" ? { changedByUid: row["changed_by_uid"] } : {},
		changedAt: String(row["created_at"] ?? row["effective_from"] ?? row["changed_at"] ?? nowIso())
	};
}
function isDemoListingRow(row) {
	const id = String(row["id"] ?? "");
	return Boolean(row["is_demo"]) || row["status"] === "demo" || isLegacyDemoListingId(id);
}
function isDemoProfileRow(row) {
	return Boolean(row["is_demo"]) || isDemoEmail(String(row["email"] ?? ""));
}
async function loadPublicCatalog() {
	if (!isSupabaseConfigured()) return {
		dbSeeded: false,
		bookingLocks: [],
		state: {}
	};
	const client = getClient();
	const [settingsRes, listingsRes, photosRes, amenitiesRes, seasonalRes, availRes, reviewsRes, hostsRes] = await Promise.all([
		client.from("platform_settings").select("*").eq("id", "platform").maybeSingle(),
		client.from("listings").select("*").eq("status", "published"),
		client.from("listing_photos").select("*"),
		client.from("listing_amenities").select("*"),
		client.from("seasonal_prices").select("*"),
		client.from("availability").select("*"),
		client.from("reviews").select("*").eq("status", "published").order("created_at", { ascending: false }),
		client.from("public_host_profiles").select("*")
	]);
	if (listingsRes.error) throw new Error(`Не вдалося завантажити каталог об'єктів із бази даних: ${listingsRes.error.message}`);
	if (settingsRes.error && !listingsRes.data) throw new Error(`Не вдалося завантажити налаштування платформи з бази даних: ${settingsRes.error.message}`);
	const mappedSettings = mapSettingsRow(settingsRes.data ?? null);
	const rawListingRows = listingsRes.data ?? [];
	const demoListingIds = /* @__PURE__ */ new Set();
	const listingRows = [];
	for (const row of rawListingRows) {
		const id = String(row["id"] ?? "");
		if (row["deleted_at"] || row["status"] === "deleted") continue;
		if (isDemoListingRow(row)) {
			if (id) demoListingIds.add(id);
		} else listingRows.push(row);
	}
	const realListingIds = new Set(listingRows.map((r) => String(r["id"] ?? "")));
	const availRows = (availRes.data ?? []).filter((r) => !demoListingIds.has(String(r["listing_id"] ?? "")));
	const listings = mapListingRows(listingRows, photosRes.data ?? [], amenitiesRes.data ?? [], seasonalRes.data ?? [], availRows);
	const reviews = (reviewsRes.data ?? []).map(mapReviewRow).filter((rev) => realListingIds.has(rev.listingId) && !demoListingIds.has(rev.listingId));
	const users = (hostsRes.data ?? []).filter((row) => !isDemoProfileRow(row)).map(mapPublicHostRow);
	return {
		dbSeeded: true,
		bookingLocks: mapBookingLocks(availRows),
		state: {
			...mappedSettings ?? {},
			listings,
			reviews,
			users
		}
	};
}
async function loadAuthenticatedUserData(authUser) {
	const client = getClient();
	const existingRes = await client.from("profiles").select("*").or(`auth_user_id.eq.${authUser.uid},id.eq.${authUser.uid}`).limit(5);
	let profileRow = pickBestProfileRow(existingRes.data ?? [], authUser.uid);
	if (!profileRow) {
		const initialRole = authUser.requestedRole === "host" ? "host" : "traveler";
		const insertPayload = {
			id: authUser.uid,
			auth_user_id: authUser.uid,
			role: initialRole,
			can_host: initialRole === "host",
			status: "active",
			full_name: authUser.displayName ?? authUser.email?.split("@")[0] ?? "Користувач",
			email: authUser.email ?? "",
			avatar_url: authUser.photoURL ?? null,
			joined_at: toISODate(/* @__PURE__ */ new Date()),
			last_active_at: (/* @__PURE__ */ new Date()).toISOString()
		};
		let insertRes = await client.from("profiles").insert(insertPayload).select("*").maybeSingle();
		if (insertRes.error && /column|schema cache/i.test(insertRes.error.message)) {
			delete insertPayload["can_host"];
			insertRes = await client.from("profiles").insert(insertPayload).select("*").maybeSingle();
		}
		if (insertRes.data) profileRow = insertRes.data;
		else {
			const reread = await client.from("profiles").select("*").or(`auth_user_id.eq.${authUser.uid},id.eq.${authUser.uid}`).limit(5);
			profileRow = pickBestProfileRow(reread.data ?? [], authUser.uid);
		}
	}
	const fallbackRole = authUser.requestedRole === "host" ? "host" : "traveler";
	const currentUserRecord = profileRow ? mapProfileRow(profileRow) : {
		id: authUser.uid,
		uid: authUser.uid,
		name: authUser.displayName ?? authUser.email?.split("@")[0] ?? "Користувач",
		email: authUser.email ?? "",
		phone: "",
		role: fallbackRole,
		canHost: fallbackRole === "host",
		status: "active",
		city: "",
		joinedAt: toISODate(/* @__PURE__ */ new Date()),
		lastActive: nowIso(),
		about: "",
		activity: []
	};
	const isAdmin = currentUserRecord.role === "admin" && currentUserRecord.status === "active";
	const rawDraft = profileRow ? profileRow["draft"] : null;
	const draft = rawDraft && typeof rawDraft === "object" && !Array.isArray(rawDraft) && typeof rawDraft["form"] === "object" && rawDraft["form"] !== null ? rawDraft : null;
	const [settingsRes, listingsRes, photosRes, amenitiesRes, seasonalRes, availRes, bookingsRes, paymentsRes, payoutsRes, notifsRes, messagesRes, reviewsRes, ticketsRes, favsRes, usersRes, auditRes, legalVersionsRes, legalConsentsRes, commissionEntriesRes, commissionPaymentsRes, commissionRateHistoryRes, settlementClaimsRes] = await Promise.all([
		client.from("platform_settings").select("*").eq("id", "platform").maybeSingle(),
		client.from("listings").select("*").neq("status", "deleted"),
		client.from("listing_photos").select("*"),
		client.from("listing_amenities").select("*"),
		client.from("seasonal_prices").select("*"),
		client.from("availability").select("*"),
		client.from("bookings").select("*").order("created_at", { ascending: false }),
		client.from("payments").select("*").order("created_at", { ascending: false }),
		client.from("owner_payouts").select("*").order("requested_at", { ascending: false }),
		client.from("notifications").select("*").order("created_at", { ascending: false }).limit(200),
		client.from("messages").select("*").order("created_at", { ascending: true }),
		client.from("reviews").select("*").order("created_at", { ascending: false }),
		client.from("support_requests").select("*").order("updated_at", { ascending: false }),
		client.from("favorites").select("listing_id").eq("user_id", currentUserRecord.id),
		isAdmin ? client.from("profiles").select("*") : client.from("public_host_profiles").select("*"),
		isAdmin ? client.from("admin_logs").select("*").order("created_at", { ascending: false }).limit(200) : Promise.resolve({ data: [] }),
		client.from("legal_document_versions").select("*").order("created_at", { ascending: false }).limit(200).then((r) => r.error ? { data: [] } : r),
		client.from("user_legal_consents").select("*").order("accepted_at", { ascending: false }).limit(300).then((r) => r.error ? { data: [] } : r),
		client.from("commission_entries").select("*").order("created_at", { ascending: false }).limit(500).then((r) => r.error ? { data: [] } : r),
		client.from("commission_payments").select("*").order("created_at", { ascending: false }).limit(500).then((r) => r.error ? { data: [] } : r),
		isAdmin ? client.from("commission_rate_history").select("*").order("created_at", { ascending: false }).limit(200).then((r) => r.error ? { data: [] } : r) : Promise.resolve({ data: [] }),
		client.from("commission_settlement_claims").select("*").order("submitted_at", { ascending: false }).limit(500).then((r) => {
			if (r.error) {
				if (isMissingTableError(r.error)) dedicatedSettlementClaimsTableAvailable = false;
				return { data: [] };
			}
			dedicatedSettlementClaimsTableAvailable = true;
			return r;
		})
	]);
	if (listingsRes.error) throw new Error(`Не вдалося завантажити каталог об'єктів із бази даних: ${listingsRes.error.message}`);
	if (settingsRes.error && !listingsRes.data) throw new Error(`Не вдалося завантажити налаштування платформи з бази даних: ${settingsRes.error.message}`);
	const mappedSettings = mapSettingsRow(settingsRes.data ?? null);
	const rawListingRows = listingsRes.data ?? [];
	const demoListingIds = /* @__PURE__ */ new Set();
	const listingRows = [];
	for (const row of rawListingRows) {
		const id = String(row["id"] ?? "");
		if (row["deleted_at"] || row["status"] === "deleted") continue;
		if (isDemoListingRow(row)) {
			if (id) demoListingIds.add(id);
		} else listingRows.push(row);
	}
	const rawProfileRows = usersRes.data ?? [];
	const demoUserIds = /* @__PURE__ */ new Set();
	const cleanProfileRows = [];
	for (const row of rawProfileRows) {
		const id = String(row["id"] ?? "");
		if (id !== currentUserRecord.id && isDemoProfileRow(row)) {
			if (id) demoUserIds.add(id);
		} else cleanProfileRows.push(row);
	}
	const dbSeeded = true;
	const availRows = (availRes.data ?? []).filter((r) => !demoListingIds.has(String(r["listing_id"] ?? "")));
	const listings = mapListingRows(listingRows, photosRes.data ?? [], amenitiesRes.data ?? [], seasonalRes.data ?? [], availRows);
	const bookings = (bookingsRes.data ?? []).map(mapBookingRow).filter((b) => !demoListingIds.has(b.listingId) && !isLegacyDemoListingId(b.listingId) && !demoUserIds.has(b.hostId) && !demoUserIds.has(b.travelerId));
	const validBookingIds = new Set(bookings.map((b) => b.id));
	const payments = (paymentsRes.data ?? []).map(mapPaymentRow).filter((p) => !p.bookingId || validBookingIds.has(p.bookingId));
	const payoutRequests = (payoutsRes.data ?? []).map(mapPayoutRow).filter((p) => !demoUserIds.has(p.hostId));
	const commissionEntries = (commissionEntriesRes.data ?? []).map(mapCommissionEntryRow).filter((c) => !demoListingIds.has(c.listingId) && !isLegacyDemoListingId(c.listingId) && !demoUserIds.has(c.hostId));
	const validCommissionEntryIds = new Set(commissionEntries.map((c) => c.id));
	const commissionPayments = (commissionPaymentsRes.data ?? []).map(mapCommissionPaymentRow).filter((cp) => !demoUserIds.has(cp.hostId) && (!cp.commissionEntryId || validCommissionEntryIds.has(cp.commissionEntryId)));
	const commissionRateHistory = (commissionRateHistoryRes.data ?? []).map(mapCommissionRateChangeRow);
	const settlementClaims = (settlementClaimsRes.data ?? []).map(mapSettlementClaimRow).filter((cl) => !demoUserIds.has(cl.hostId));
	const canSeeTestRecords = isAdmin || Boolean(currentUserRecord.isTester);
	const notifications = (notifsRes.data ?? []).map(mapNotificationRow).filter((n) => !demoUserIds.has(n.userId) && (canSeeTestRecords || !n.isTest));
	const notices = mapHostNoticesFromNotifications(notifications);
	const threads = mapMessagesToThreads(messagesRes.data ?? []).filter((t) => !demoListingIds.has(t.listingId) && !isLegacyDemoListingId(t.listingId) && !demoUserIds.has(t.hostId) && !demoUserIds.has(t.travelerId));
	const reviews = (reviewsRes.data ?? []).map(mapReviewRow).filter((r) => !demoListingIds.has(r.listingId) && !isLegacyDemoListingId(r.listingId) && !demoUserIds.has(r.authorId));
	const tickets = (ticketsRes.data ?? []).map(mapTicketRow).filter((t) => !demoUserIds.has(t.userId));
	const favorites = (favsRes.data ?? []).map((r) => String(r["listing_id"] ?? "")).filter((id) => Boolean(id) && !demoListingIds.has(id) && !isLegacyDemoListingId(id));
	const audit = (auditRes.data ?? []).map(mapAuditRow).filter((a) => !demoListingIds.has(a.target) && !isLegacyDemoListingId(a.target));
	const legalDocVersions = (legalVersionsRes.data ?? []).map(mapLegalVersionRow);
	const legalConsents = (legalConsentsRes.data ?? []).map(mapUserConsentRow);
	const users = [...cleanProfileRows.map((r) => isAdmin ? mapProfileRow(r) : mapPublicHostRow(r)).filter((u) => u.id !== currentUserRecord.id), currentUserRecord];
	return {
		dbSeeded,
		isAdmin,
		currentUserRecord,
		favorites,
		draft,
		bookingLocks: mapBookingLocks(availRows),
		state: {
			role: currentUserRecord.role,
			...mappedSettings ?? {},
			listings,
			bookings,
			payments,
			payoutRequests,
			commissionEntries,
			commissionPayments,
			commissionRateHistory,
			settlementClaims,
			notifications,
			notices,
			threads,
			reviews,
			tickets,
			users,
			audit,
			legalDocVersions,
			legalConsents
		}
	};
}
function subscribePublicCatalogUpdates(onRefresh) {
	const client = getSupabaseBrowserClient();
	if (!client) return () => {};
	let timer = null;
	const debounced = () => {
		if (timer) clearTimeout(timer);
		timer = setTimeout(() => onRefresh(), 350);
	};
	const channel = client.channel("rovela-public-catalog").on("postgres_changes", {
		event: "*",
		schema: "public",
		table: "listings"
	}, debounced).on("postgres_changes", {
		event: "*",
		schema: "public",
		table: "availability"
	}, debounced).subscribe();
	return () => {
		if (timer) clearTimeout(timer);
		client.removeChannel(channel);
	};
}
function subscribeLiveUpdates(uid, _isAdmin, onRefresh) {
	const client = getSupabaseBrowserClient();
	if (!client) return () => {};
	let timer = null;
	const debounced = () => {
		if (timer) clearTimeout(timer);
		timer = setTimeout(() => onRefresh(), 350);
	};
	const channel = client.channel(`rovela-live-${uid}`).on("postgres_changes", {
		event: "*",
		schema: "public",
		table: "listings"
	}, debounced).on("postgres_changes", {
		event: "*",
		schema: "public",
		table: "bookings"
	}, debounced).on("postgres_changes", {
		event: "*",
		schema: "public",
		table: "availability"
	}, debounced).on("postgres_changes", {
		event: "*",
		schema: "public",
		table: "notifications"
	}, debounced).on("postgres_changes", {
		event: "*",
		schema: "public",
		table: "messages"
	}, debounced).on("postgres_changes", {
		event: "*",
		schema: "public",
		table: "payments"
	}, debounced).on("postgres_changes", {
		event: "*",
		schema: "public",
		table: "owner_payouts"
	}, debounced).on("postgres_changes", {
		event: "*",
		schema: "public",
		table: "commission_entries"
	}, debounced).on("postgres_changes", {
		event: "*",
		schema: "public",
		table: "commission_payments"
	}, debounced).on("postgres_changes", {
		event: "*",
		schema: "public",
		table: "reviews"
	}, debounced).on("postgres_changes", {
		event: "*",
		schema: "public",
		table: "support_requests"
	}, debounced).subscribe();
	return () => {
		if (timer) clearTimeout(timer);
		client.removeChannel(channel);
	};
}
async function persistAuditOnly(entry, actorUid) {
	const { error } = await getClient().from("admin_logs").insert({
		id: entry.id,
		actor_id: actorUid ?? entry.actorUid ?? null,
		actor_auth_uid: actorUid ?? entry.actorUid ?? null,
		actor_name: entry.actor,
		action: entry.action,
		target_type: "platform",
		target_id: entry.target,
		result: entry.result,
		created_at: entry.at
	});
	if (error) throw new Error(error.message);
}
async function persistUserFields(profileId, patch) {
	const client = getClient();
	const payload = {};
	if (patch.name !== void 0) payload["full_name"] = patch.name;
	if (patch.phone !== void 0) payload["phone"] = patch.phone;
	if (patch.city !== void 0) payload["city"] = patch.city;
	if (patch.about !== void 0) payload["about"] = patch.about;
	if (patch.role !== void 0) payload["role"] = patch.role;
	if (patch.canHost !== void 0) payload["can_host"] = patch.canHost;
	if (patch.status !== void 0) payload["status"] = patch.status;
	if (patch.activity !== void 0) payload["activity"] = patch.activity;
	if (patch.payoutSettings !== void 0) payload["payout_settings"] = patch.payoutSettings;
	if (patch.legalAcceptedAt !== void 0) payload["legal_accepted_at"] = patch.legalAcceptedAt;
	if (patch.legalVersion !== void 0) payload["legal_version"] = patch.legalVersion;
	if (patch.hostTermsAcceptedAt !== void 0) payload["host_terms_accepted_at"] = patch.hostTermsAcceptedAt;
	if (patch.hostTermsVersion !== void 0) payload["host_terms_version"] = patch.hostTermsVersion;
	if (patch.marketingConsent !== void 0) payload["marketing_consent"] = patch.marketingConsent;
	if (patch.marketingConsentUpdatedAt !== void 0) payload["marketing_consent_updated_at"] = patch.marketingConsentUpdatedAt;
	if (patch.lastActive !== void 0) payload["last_active_at"] = patch.lastActive;
	if (patch.isTester !== void 0) payload["is_tester"] = patch.isTester;
	if (patch.avatarUrl !== void 0) payload["avatar_url"] = patch.avatarUrl || null;
	if (Object.keys(payload).length === 0) return;
	const { error } = await client.from("profiles").update(payload).eq("id", profileId);
	if (error) {
		if (/column|schema cache/i.test(error.message)) {
			delete payload["can_host"];
			delete payload["host_terms_accepted_at"];
			delete payload["host_terms_version"];
			delete payload["marketing_consent"];
			delete payload["marketing_consent_updated_at"];
			if (Object.keys(payload).length === 0) return;
			const retry = await client.from("profiles").update(payload).eq("id", profileId);
			if (retry.error) throw new Error(retry.error.message);
			return;
		}
		throw new Error(error.message);
	}
}
async function persistUserLegalConsents(consents) {
	if (!consents.length) return;
	const client = getClient();
	const rows = consents.map((c) => ({
		id: c.id,
		user_id: c.userId,
		auth_user_id: c.userUid ?? c.userId,
		document_slug: c.documentSlug,
		document_title: c.documentTitle,
		document_version: c.documentVersion,
		consent_type: c.consentType,
		accepted: c.accepted,
		effective_date: c.effectiveDate || null,
		accepted_at: c.acceptedAt
	}));
	const { error } = await client.from("user_legal_consents").insert(rows);
	if (error && !/does not exist|schema cache|relation/i.test(error.message)) throw new Error(error.message);
}
async function persistLegalDocumentVersion(version) {
	const { error } = await getClient().from("legal_document_versions").insert({
		id: version.id,
		slug: version.slug,
		title: version.title,
		version: version.version,
		effective_date: version.effectiveDate,
		summary: version.summary,
		content: version.content,
		is_mandatory: version.isMandatory,
		requires_lawyer_review: version.requiresLawyerReview,
		audience: version.audience,
		published_by: version.publishedBy,
		created_at: version.publishedAt
	});
	if (error && !/does not exist|schema cache|relation/i.test(error.message)) throw new Error(error.message);
}
async function persistFavorites(userId, listingId, isAdded) {
	const client = getClient();
	if (isAdded) {
		const { error } = await client.from("favorites").upsert({
			user_id: userId,
			listing_id: listingId
		}, { onConflict: "user_id,listing_id" });
		if (error) throw new Error(error.message);
	} else {
		const { error } = await client.from("favorites").delete().eq("user_id", userId).eq("listing_id", listingId);
		if (error) throw new Error(error.message);
	}
}
async function persistDraft(userId, draft) {
	const { error } = await getClient().from("profiles").update({ draft }).or(`id.eq.${userId},auth_user_id.eq.${userId}`);
	if (error) throw new Error(error.message);
}
var LEGACY_LISTING_OPTIONAL_COLUMNS = [
	"accepted_payment_methods",
	"payment_instructions",
	"is_test",
	"commission_override_pct"
];
async function persistListing(listing, isNew, notice, auditEntry, actorUid) {
	const client = getClient();
	const mutableFields = {
		category: listing.category,
		status: listing.status,
		is_demo: Boolean(listing.isDemo),
		is_test: Boolean(listing.isTest),
		title: listing.title,
		description: listing.description,
		guests: listing.guests,
		sleeps: listing.sleeps,
		bedrooms: listing.bedrooms,
		beds: listing.beds,
		bathrooms: listing.bathrooms,
		features: listing.features,
		country: listing.country,
		region: listing.region,
		city: listing.city,
		address: listing.address,
		lat: listing.lat,
		lng: listing.lng,
		price: listing.price,
		currency: listing.currency,
		included_guests: listing.includedGuests,
		extra_guest_fee: listing.extraGuestFee,
		min_nights: listing.minNights,
		deposit: listing.deposit,
		cancellation: listing.cancellation,
		check_in_time: listing.checkIn,
		check_out_time: listing.checkOut,
		accepted_payment_methods: listing.acceptedPaymentMethods && listing.acceptedPaymentMethods.length > 0 ? listing.acceptedPaymentMethods : ["cash", "card_to_owner"],
		payment_instructions: listing.paymentInstructions ?? "",
		paused_by: listing.pausedBy,
		moderation_note: listing.moderationNote,
		commission_override_pct: listing.commissionOverridePct ?? null,
		rating: listing.rating,
		reviews_count: listing.reviewsCount,
		views: listing.views,
		history: listing.history
	};
	const insertRow = {
		id: listing.id,
		host_id: listing.hostId,
		host_auth_uid: listing.hostUid ?? null,
		...mutableFields
	};
	const stripLegacyListingColumns = (payload) => {
		const copy = { ...payload };
		for (const col of LEGACY_LISTING_OPTIONAL_COLUMNS) delete copy[col];
		return copy;
	};
	const isLegacyColumnCacheError = (message) => /accepted_payment_methods|payment_instructions|is_test|commission_override_pct|schema cache|column/i.test(message);
	if (isNew) {
		let { error } = await client.from("listings").insert(insertRow);
		if (error && isLegacyColumnCacheError(error.message)) error = (await client.from("listings").insert(stripLegacyListingColumns(insertRow))).error;
		if (error) throw new Error(error.message);
	} else {
		let res = await client.from("listings").update(mutableFields).eq("id", listing.id).select("id");
		if (res.error && isLegacyColumnCacheError(res.error.message)) res = await client.from("listings").update(stripLegacyListingColumns(mutableFields)).eq("id", listing.id).select("id");
		if (res.error) throw new Error(res.error.message);
		if (!res.data || res.data.length === 0) throw new Error("Не вдалося оновити об'єкт: запис не знайдено або недостатньо прав доступу (RLS) у Supabase.");
	}
	const cleanPhotos = Array.from(new Set(listing.photos.map((url) => url.trim()).filter(Boolean)));
	const { error: delPhotosErr } = await client.from("listing_photos").delete().eq("listing_id", listing.id);
	if (delPhotosErr) throw new Error(`Не вдалося оновити фото об'єкта: ${delPhotosErr.message}`);
	if (cleanPhotos.length > 0) {
		const { error: insPhotosErr } = await client.from("listing_photos").insert(cleanPhotos.map((url, idx) => ({
			listing_id: listing.id,
			storage_bucket: "listing-photos",
			url,
			sort_order: idx,
			is_cover: idx === 0
		})));
		if (insPhotosErr) throw new Error(`Не вдалося зберегти фото об'єкта: ${insPhotosErr.message}`);
	}
	const uniqueAmenities = Array.from(new Set(listing.amenities.map((code) => code.trim()).filter(Boolean)));
	const { error: delAmenErr } = await client.from("listing_amenities").delete().eq("listing_id", listing.id);
	if (delAmenErr) throw new Error(`Не вдалося оновити зручності: ${delAmenErr.message}`);
	if (uniqueAmenities.length > 0) {
		const { error: insAmenErr } = await client.from("listing_amenities").insert(uniqueAmenities.map((code) => ({
			listing_id: listing.id,
			amenity_code: code
		})));
		if (insAmenErr) throw new Error(`Не вдалося зберегти зручності: ${insAmenErr.message}`);
	}
	const { error: delSeasonErr } = await client.from("seasonal_prices").delete().eq("listing_id", listing.id);
	if (delSeasonErr) throw new Error(`Не вдалося оновити сезонні ціни: ${delSeasonErr.message}`);
	if (listing.seasonal.length > 0) {
		const seenSeasonIds = /* @__PURE__ */ new Set();
		const seasonalRows = listing.seasonal.map((sp, idx) => {
			let rowId = sp.id?.trim() || `sp-${listing.id}-${idx + 1}`;
			while (seenSeasonIds.has(rowId)) rowId = `${rowId}-${idx + 1}`;
			seenSeasonIds.add(rowId);
			return {
				id: rowId,
				listing_id: listing.id,
				label: sp.label?.trim() || (sp.from === sp.to ? "Ціна на дату" : "Сезонна ціна"),
				start_date: sp.from,
				end_date: sp.to,
				nightly_price: sp.price
			};
		});
		const { error: insSeasonErr } = await client.from("seasonal_prices").insert(seasonalRows);
		if (insSeasonErr) throw new Error(`Не вдалося зберегти сезонні ціни: ${insSeasonErr.message}`);
	}
	const uniqueBlockedDates = Array.from(new Set(listing.blockedDates.map((day) => day.trim().slice(0, 10)).filter(Boolean)));
	const { error: delAvailErr } = await client.from("availability").delete().eq("listing_id", listing.id).eq("status", "blocked");
	if (delAvailErr) throw new Error(`Не вдалося оновити календар: ${delAvailErr.message}`);
	if (uniqueBlockedDates.length > 0) {
		const withReasonRows = uniqueBlockedDates.map((day) => ({
			listing_id: listing.id,
			day,
			status: "blocked",
			host_auth_uid: listing.hostUid ?? null,
			reason: listing.blockedReasons?.[day] ?? ""
		}));
		const { error: avErr } = await client.from("availability").upsert(withReasonRows, {
			onConflict: "listing_id,day",
			ignoreDuplicates: true
		});
		if (avErr && /reason|schema cache|column/i.test(avErr.message)) {
			const { error: fallbackAvErr } = await client.from("availability").upsert(uniqueBlockedDates.map((day) => ({
				listing_id: listing.id,
				day,
				status: "blocked",
				host_auth_uid: listing.hostUid ?? null
			})), {
				onConflict: "listing_id,day",
				ignoreDuplicates: true
			});
			if (fallbackAvErr) throw new Error(`Не вдалося зберегти заблоковані дати: ${fallbackAvErr.message}`);
		} else if (avErr) throw new Error(`Не вдалося зберегти заблоковані дати: ${avErr.message}`);
	}
	if (notice) await persistAppNotification({
		id: notice.id,
		userId: notice.hostId,
		userUid: notice.hostUid ?? notice.hostId,
		role: "host",
		event: "listing_update",
		title: "Оновлення об'єкта",
		body: notice.text,
		channel: "in_app",
		emailStatus: "not_applicable",
		read: notice.read,
		createdAt: notice.at,
		link: "/host/listings"
	});
	if (auditEntry) await persistAuditOnly(auditEntry, actorUid);
}
async function persistDeleteListing(id, opts) {
	const client = getClient();
	if (opts?.asAdmin) {
		const rpcRes = await client.rpc("admin_delete_listing_safe", { p_listing_id: id });
		if (!rpcRes.error) return;
		if (!/admin_delete_listing_safe|PGRST202|Could not find the function/i.test(rpcRes.error.message)) throw new Error(rpcRes.error.message);
	} else {
		const hostRpc = await client.rpc("host_delete_listing_safe", { p_listing_id: id });
		if (!hostRpc.error) return;
		if (!/host_delete_listing_safe|PGRST202|Could not find the function/i.test(hostRpc.error.message)) throw new Error(hostRpc.error.message);
	}
	const { error } = await client.from("listings").delete().eq("id", id);
	if (error) {
		if (error.code === "23503" || /foreign key constraint|violates foreign key/i.test(error.message)) throw new Error("Неможливо видалити об'єкт напряму: у базі даних є пов'язані бронювання або комісії. Застосуйте SQL-міграцію 0014 у Supabase SQL Editor та повторіть видалення.");
		throw new Error(error.message);
	}
}
/**
* Atomic booking creation backed by PostgreSQL RPC `create_booking_atomic` + GIST exclusion constraint.
*/
async function persistCreateBooking(booking, notice) {
	const client = getClient();
	let { error } = await client.rpc("create_booking_atomic", {
		p_booking_id: booking.id,
		p_listing_id: booking.listingId,
		p_check_in: booking.from,
		p_check_out: booking.to,
		p_guests: booking.guests,
		p_initial_status: booking.status === "pending" ? "pending" : "confirmed",
		p_is_test: Boolean(booking.isTest),
		p_payment_method: booking.paymentMethod ?? "cash"
	});
	if (error && /p_payment_method|function.*create_booking_atomic|PGRST202/i.test(error.message)) error = (await client.rpc("create_booking_atomic", {
		p_booking_id: booking.id,
		p_listing_id: booking.listingId,
		p_check_in: booking.from,
		p_check_out: booking.to,
		p_guests: booking.guests,
		p_initial_status: booking.status === "pending" ? "pending" : "confirmed",
		p_is_test: Boolean(booking.isTest)
	})).error;
	if (error) throw new Error(error.message);
	await persistAppNotification({
		id: notice.id,
		userId: notice.hostId,
		userUid: notice.hostUid ?? notice.hostId,
		role: "host",
		event: "booking_created",
		title: booking.isTest ? `[TEST] Нове бронювання ${booking.id}` : `Нове бронювання ${booking.id}`,
		body: notice.text,
		channel: "in_app",
		emailStatus: "not_applicable",
		read: false,
		createdAt: notice.at,
		link: "/host/bookings",
		...booking.isTest ? { isTest: true } : {}
	});
}
async function persistBookingStatus(booking, status, _travelerName, auditEntry, actorUid) {
	const client = getClient();
	if (status === "cancelled") {
		const { error } = await client.rpc("cancel_booking_atomic", {
			p_booking_id: booking.id,
			p_refund_amount: booking.refundAmount ?? 0,
			p_refund_ref: booking.refundRef ?? null,
			p_refund_reason: booking.refundReason ?? null
		});
		if (error) throw new Error(error.message);
	} else if (status === "rejected") {
		const reasonText = booking.rejectionReason ?? booking.refundReason ?? "Відхилено власником";
		const { error } = await client.rpc("reject_booking_atomic", {
			p_booking_id: booking.id,
			p_reason: reasonText
		});
		if (error) if (/Could not find the function|reject_booking_atomic|PGRST202/i.test(error.message)) {
			const fb = await client.rpc("cancel_booking_atomic", {
				p_booking_id: booking.id,
				p_refund_amount: 0,
				p_refund_ref: null,
				p_refund_reason: reasonText
			});
			if (fb.error) throw new Error(fb.error.message);
		} else throw new Error(error.message);
	} else if (status === "confirmed") {
		const { error: rpcError } = await client.rpc("confirm_booking_atomic", { p_booking_id: booking.id });
		if (rpcError) if (/Could not find the function|confirm_booking_atomic|PGRST202/i.test(rpcError.message)) {
			const { error } = await client.from("bookings").update({ status: "confirmed" }).eq("id", booking.id);
			if (error) throw new Error(error.message);
			if (!booking.isTest) {
				const days = [];
				for (let i = 0; i < booking.nights; i += 1) days.push({
					listing_id: booking.listingId,
					day: addDays(booking.from, i),
					status: "booked",
					booking_id: booking.id,
					host_auth_uid: booking.hostUid ?? null
				});
				if (days.length > 0) await client.from("availability").upsert(days, { onConflict: "listing_id,day" });
			}
		} else throw new Error(rpcError.message);
	} else {
		const { error } = await client.from("bookings").update({ status }).eq("id", booking.id);
		if (error) throw new Error(error.message);
	}
	if (auditEntry) await persistAuditOnly(auditEntry, actorUid);
}
async function persistBookingRefundUpdate(params) {
	const client = getClient();
	if (params.nextBookingStatus === "cancelled") {
		const { error } = await client.rpc("cancel_booking_atomic", {
			p_booking_id: params.booking.id,
			p_refund_amount: params.cumulativeRefunded,
			p_refund_ref: params.refundRef || null,
			p_refund_reason: params.refundReason || null
		});
		if (error) throw new Error(error.message);
	} else {
		const { error } = await client.from("bookings").update({
			status: params.nextBookingStatus,
			payment_status: params.nextPaymentStatus,
			refund_amount: params.cumulativeRefunded,
			refund_ref: params.refundRef || null,
			refund_reason: params.refundReason || null
		}).eq("id", params.booking.id);
		if (error) throw new Error(error.message);
	}
	if (params.auditEntry) await persistAuditOnly(params.auditEntry, params.actorUid);
}
async function persistNewReview(review, hostUid) {
	const { error } = await getClient().from("reviews").insert({
		id: review.id,
		listing_id: review.listingId,
		author_id: review.authorId,
		author_auth_uid: review.authorUid ?? null,
		host_auth_uid: hostUid || null,
		rating: review.rating,
		text: review.text,
		status: review.status,
		complaint: review.complaint,
		hidden_reason: review.hiddenReason,
		reply: review.reply
	});
	if (error) throw new Error(error.message);
}
async function persistThreadMessage(thread, senderRole, body) {
	const { error } = await getClient().from("messages").insert({
		thread_id: thread.id,
		listing_id: thread.listingId,
		traveler_id: thread.travelerId,
		traveler_auth_uid: thread.travelerUid ?? null,
		host_id: thread.hostId,
		host_auth_uid: thread.hostUid ?? null,
		sender_role: senderRole,
		body,
		is_read: senderRole === "host"
	});
	if (error) throw new Error(error.message);
}
async function persistThreadRead(threadId) {
	await getClient().from("messages").update({ is_read: true }).eq("thread_id", threadId);
}
async function persistNewTicket(ticket) {
	const { error } = await getClient().from("support_requests").insert({
		id: ticket.id,
		user_id: ticket.userId,
		user_auth_uid: ticket.userUid ?? null,
		sender_role: ticket.from,
		subject: ticket.subject,
		status: ticket.status,
		messages: ticket.messages
	});
	if (error) throw new Error(error.message);
}
async function persistTicketPatch(id, patch, auditEntry, actorUid) {
	const client = getClient();
	const payload = {};
	if (patch.status !== void 0) payload["status"] = patch.status;
	if (patch.messages !== void 0) payload["messages"] = patch.messages;
	const { error } = await client.from("support_requests").update(payload).eq("id", id);
	if (error) throw new Error(error.message);
	if (auditEntry) await persistAuditOnly(auditEntry, actorUid);
}
async function persistAppNotification(notif) {
	const client = getClient();
	const baseRow = {
		id: notif.id,
		user_id: notif.userId,
		user_auth_uid: notif.userUid || null,
		role: notif.role,
		event: notif.event,
		title: notif.title,
		body: notif.body,
		channel: notif.channel,
		email_status: notif.emailStatus,
		email_to: notif.emailTo ?? null,
		link: notif.link ?? null,
		is_read: notif.read,
		is_test: Boolean(notif.isTest),
		created_at: notif.createdAt,
		...notif.dedupeKey ? { dedupe_key: notif.dedupeKey } : {},
		...notif.pushStatus ? { push_status: notif.pushStatus } : {}
	};
	const { error } = await client.from("notifications").upsert(baseRow, { onConflict: "id" });
	if (error && /dedupe_key|push_status|schema cache|column/i.test(error.message)) {
		delete baseRow["dedupe_key"];
		delete baseRow["push_status"];
		await client.from("notifications").upsert(baseRow, { onConflict: "id" });
	}
}
async function persistNotificationsRead(ids) {
	if (ids.length === 0) return;
	const { error } = await getClient().from("notifications").update({ is_read: true }).in("id", ids);
	if (error) throw new Error(error.message);
}
async function persistPlatformSettings(settings, disabledCategories, regions, legalDocs, auditEntry, actorUid) {
	const client = getClient();
	const baseRow = {
		id: "platform",
		platform_name: settings.platformName,
		support_email: settings.supportEmail,
		default_currency: settings.defaultCurrency,
		commission_pct: settings.commissionPct,
		provider_fee_pct: settings.providerFeePct ?? 2,
		category_commissions: settings.categoryCommissions ?? {},
		premoderation: settings.premoderation,
		min_photos: settings.minPhotos,
		max_photos: settings.maxPhotos,
		min_description: settings.minDescription,
		moderation_sla_hours: settings.moderationSlaHours,
		auto_flag_complaints: settings.autoFlagComplaints,
		notify_new_listing: settings.notifyNewListing,
		notify_complaint: settings.notifyComplaint,
		notify_payout: settings.notifyPayout,
		notify_digest: settings.notifyDigest,
		show_demo_listings: false,
		test_mode_enabled: settings.testModeEnabled !== false,
		live_payments_enabled: false,
		commission_due_days: settings.commissionDueDays ?? 14,
		overdue_restriction_days: settings.overdueRestrictionDays ?? 14,
		stay_confirmation_window_days: settings.stayConfirmationWindowDays ?? 5,
		host_commission_online_pay_enabled: Boolean(settings.hostCommissionOnlinePayEnabled),
		operator_requisites: {
			operatorLegalName: settings.operatorLegalName ?? "",
			operatorStatus: settings.operatorStatus ?? "",
			operatorEdrpou: settings.operatorEdrpou ?? "",
			operatorAddress: settings.operatorAddress ?? "",
			operatorContactEmail: settings.operatorContactEmail ?? "",
			operatorIban: settings.operatorIban ?? "",
			operatorBankCard: settings.operatorBankCard ?? "",
			operatorCardHolder: settings.operatorCardHolder ?? "",
			operatorBankName: settings.operatorBankName ?? "",
			operatorMfo: settings.operatorMfo ?? "",
			operatorPaymentPurposeTemplate: settings.operatorPaymentPurposeTemplate ?? "Оплата комісії ROVVELA за бронювання {bookingId}",
			operatorPaymentChannels: settings.operatorPaymentChannels && settings.operatorPaymentChannels.length > 0 ? settings.operatorPaymentChannels : ["bank_transfer"],
			operatorActivePaymentMethod: settings.operatorActivePaymentMethod ?? "both",
			operatorPaymentNote: settings.operatorPaymentNote ?? "",
			operatorCommissionPaymentUrl: settings.operatorCommissionPaymentUrl && /^https:\/\/[^\s]+$/i.test(settings.operatorCommissionPaymentUrl.trim()) ? settings.operatorCommissionPaymentUrl.trim() : ""
		},
		disabled_categories: disabledCategories,
		regions,
		legal_docs: legalDocs
	};
	const { error } = await client.from("platform_settings").upsert(baseRow, { onConflict: "id" });
	if (error) if (/operator_requisites|commission_due_days|overdue_restriction_days|stay_confirmation_window_days|host_commission_online_pay_enabled|schema cache|column/i.test(error.message)) {
		delete baseRow["operator_requisites"];
		delete baseRow["commission_due_days"];
		delete baseRow["overdue_restriction_days"];
		delete baseRow["stay_confirmation_window_days"];
		delete baseRow["host_commission_online_pay_enabled"];
		const retry = await client.from("platform_settings").upsert(baseRow, { onConflict: "id" });
		if (retry.error) throw new Error(retry.error.message);
	} else throw new Error(error.message);
	if (auditEntry) await persistAuditOnly(auditEntry, actorUid);
}
async function persistUpdateHostPaymentStatus(bookingId, status, note = "") {
	const { error } = await getClient().rpc("update_host_payment_status_atomic", {
		p_booking_id: bookingId,
		p_status: status,
		p_note: note
	});
	if (error) throw new Error(error.message);
}
async function persistSubmitStayConfirmation(params) {
	const { error } = await getClient().rpc("submit_stay_confirmation_atomic", {
		p_booking_id: params.bookingId,
		p_outcome: params.outcome,
		p_note: params.note ?? "",
		p_actual_nights: params.actualNights ?? null
	});
	if (error) throw new Error(error.message);
}
async function persistRecordCommissionPayment(params) {
	const { error } = await getClient().rpc("record_commission_payment_atomic", {
		p_commission_entry_id: params.entryId,
		p_amount: params.amount,
		p_payment_date: params.paymentDate,
		p_reference: params.reference,
		p_note: params.note ?? ""
	});
	if (error) throw new Error(error.message);
}
async function persistAdjustCommissionEntry(entryId, newAmount, reason) {
	const { error } = await getClient().rpc("adjust_commission_entry_atomic", {
		p_commission_entry_id: entryId,
		p_new_amount: newAmount,
		p_reason: reason
	});
	if (error) throw new Error(error.message);
}
async function persistSetHostCommissionOverride(hostId, pct, reason = "") {
	const { error } = await getClient().rpc("set_host_commission_override_atomic", {
		p_host_id: hostId,
		p_pct: pct,
		p_reason: reason
	});
	if (error) throw new Error(error.message);
}
async function persistSetHostBookingRestriction(hostId, restricted, reason = "") {
	const { error } = await getClient().rpc("set_host_booking_restriction_atomic", {
		p_host_id: hostId,
		p_restricted: restricted,
		p_reason: reason
	});
	if (error) throw new Error(error.message);
}
async function persistCommissionRateChange(change) {
	const { error } = await getClient().from("commission_rate_history").insert({
		id: change.id,
		scope: change.scope,
		target_id: change.targetId || "global",
		target_label: change.targetLabel,
		previous_pct: change.oldPct,
		new_pct: change.newPct,
		reason: change.reason,
		changed_by: change.changedBy,
		changed_by_uid: change.changedByUid ?? null,
		effective_from: change.changedAt,
		created_at: change.changedAt
	});
	if (error && !/does not exist|schema cache|relation/i.test(error.message)) throw new Error(error.message);
}
async function persistRunStayAndCommissionAutomation(referenceDate) {
	const { data, error } = await getClient().rpc("run_stay_and_commission_automation", { p_reference_date: referenceDate ?? toISODate(/* @__PURE__ */ new Date()) });
	if (error) {
		if (/Could not find the function|PGRST202/i.test(error.message)) return null;
		throw new Error(error.message);
	}
	return data ?? null;
}
async function persistAdminDeleteBooking(bookingId, auditEntry, actorUid) {
	const client = getClient();
	await client.from("availability").delete().eq("booking_id", bookingId);
	const { data, error } = await client.from("bookings").delete().eq("id", bookingId).select("id");
	if (error) {
		if (error.code === "23503" || /foreign key/i.test(error.message)) throw new Error("Неможливо видалити бронювання: у базі даних є пов'язані фінансові записи або відгуки.");
		throw new Error(`Не вдалося видалити бронювання в Supabase (${error.message}). Перевірте права RLS DELETE для адміністратора.`);
	}
	if (!data || data.length === 0) throw new Error("Supabase RLS заблокував видалення запису з таблиці bookings (потрібна політика DELETE або RPC для адміністратора). Використайте скасування бронювання або додайте адмін-політику DELETE у Supabase.");
	if (auditEntry) await persistAuditOnly(auditEntry, actorUid);
}
async function persistAdminDeleteUser(userId, auditEntry, actorUid) {
	const client = getClient();
	await client.from("favorites").delete().eq("user_id", userId);
	await client.from("notifications").delete().eq("user_id", userId);
	const { data, error } = await client.from("profiles").delete().eq("id", userId).select("id");
	if (error) {
		if (error.code === "23503" || /foreign key/i.test(error.message)) throw new Error("Неможливо видалити профіль: у базі даних існують пов'язані записи. Замість видалення заблокуйте обліковий запис.");
		throw new Error(`Не вдалося видалити профіль у Supabase (${error.message}). Використайте блокування або видаліть акаунт через Supabase Dashboard.`);
	}
	if (!data || data.length === 0) throw new Error("Supabase RLS не дозволяє пряме видалення з таблиці profiles із клієнта (потрібен Service Role або RPC). Для обмеження доступу використайте «Блокувати».");
	if (auditEntry) await persistAuditOnly(auditEntry, actorUid);
}
var dedicatedSettlementClaimsTableAvailable = false;
function isMissingTableError(error) {
	if (!error) return false;
	return error.code === "42P01" || error.code === "PGRST205" || /does not exist|schema cache|could not find the table/i.test(error.message ?? "");
}
function isDedicatedSettlementClaimsTableAvailable() {
	return dedicatedSettlementClaimsTableAvailable;
}
function mapSettlementClaimRow(row) {
	const rawMethod = String(row["method"] ?? "bank_transfer");
	const method = rawMethod === "hosted_link" ? "hosted_link" : rawMethod === "card_transfer" ? "card_transfer" : "bank_transfer";
	const rawStatus = String(row["status"] ?? "pending_review");
	const status = rawStatus === "approved" || rawStatus === "rejected" ? rawStatus : "pending_review";
	const rawCur = String(row["currency"] ?? "UAH");
	const currency = rawCur === "USD" || rawCur === "EUR" ? rawCur : "UAH";
	return {
		id: String(row["id"] ?? ""),
		ticketId: String(row["id"] ?? ""),
		commissionEntryId: String(row["commission_entry_id"] ?? ""),
		bookingId: String(row["booking_id"] ?? ""),
		hostId: String(row["host_id"] ?? ""),
		...row["host_uid"] ? { hostUid: String(row["host_uid"]) } : {},
		hostName: String(row["host_name"] ?? ""),
		amount: Math.round(Number(row["amount"] ?? 0)),
		currency,
		method,
		paymentDate: String(row["payment_date"] ?? "").slice(0, 10),
		reference: String(row["reference"] ?? ""),
		note: String(row["note"] ?? ""),
		status,
		submittedAt: String(row["submitted_at"] ?? row["created_at"] ?? ""),
		...row["reviewed_at"] ? { reviewedAt: String(row["reviewed_at"]) } : {},
		...row["reviewed_by"] ? { reviewedBy: String(row["reviewed_by"]) } : {},
		...row["rejection_reason"] ? { rejectionReason: String(row["rejection_reason"]) } : {},
		...row["payment_id"] ? { paymentId: String(row["payment_id"]) } : {},
		...row["is_batch"] === true ? { isBatch: true } : {},
		...Array.isArray(row["covered_entries"]) && row["covered_entries"].length > 0 ? { allocations: row["covered_entries"] } : {},
		...row["requisites_snapshot"] && typeof row["requisites_snapshot"] === "object" && Object.keys(row["requisites_snapshot"]).length > 0 ? { requisitesSnapshot: row["requisites_snapshot"] } : {}
	};
}
/**
* Attempts to persist a new host commission payment claim to the dedicated
* `commission_settlement_claims` table. Returns `false` if the table has not
* been created in Supabase yet so the caller can fall back seamlessly.
*/
async function persistNewSettlementClaim(claim, auditEntry, actorUid) {
	if (!dedicatedSettlementClaimsTableAvailable) return false;
	const client = getClient();
	const basePayload = {
		id: claim.id,
		commission_entry_id: claim.commissionEntryId,
		booking_id: claim.bookingId,
		host_id: claim.hostId,
		host_uid: claim.hostUid ?? null,
		host_name: claim.hostName,
		amount: claim.amount,
		currency: claim.currency,
		method: claim.method,
		payment_date: claim.paymentDate,
		reference: claim.reference,
		note: claim.note,
		status: "pending_review",
		submitted_at: claim.submittedAt || (/* @__PURE__ */ new Date()).toISOString()
	};
	let { error } = await client.from("commission_settlement_claims").insert({
		...basePayload,
		is_batch: Boolean(claim.isBatch),
		covered_entries: claim.allocations ?? [],
		requisites_snapshot: claim.requisitesSnapshot ?? {}
	});
	if (error && /is_batch|covered_entries|requisites_snapshot|schema cache|column/i.test(error.message)) error = (await client.from("commission_settlement_claims").insert(basePayload)).error;
	if (error) {
		if (isMissingTableError(error)) {
			dedicatedSettlementClaimsTableAvailable = false;
			return false;
		}
		if (error.code === "23505") throw new Error(`Переказ із референсом «${claim.reference}» вже існує у базі даних.`);
		throw new Error(`Не вдалося зберегти заявку на оплату комісії: ${error.message}`);
	}
	if (auditEntry) await persistAuditOnly(auditEntry, actorUid);
	return true;
}
async function persistSettlementClaimDecision(claimId, decision, auditEntry, actorUid) {
	if (!dedicatedSettlementClaimsTableAvailable) return false;
	const { error } = await getClient().from("commission_settlement_claims").update({
		status: decision.status,
		reviewed_by: decision.reviewedBy,
		reviewed_at: decision.reviewedAt,
		payment_id: decision.paymentId ?? null,
		rejection_reason: decision.rejectionReason ?? null
	}).eq("id", claimId);
	if (error) {
		if (isMissingTableError(error)) {
			dedicatedSettlementClaimsTableAvailable = false;
			return false;
		}
		throw new Error(`Не вдалося оновити статус заявки на оплату комісії: ${error.message}`);
	}
	if (auditEntry) await persistAuditOnly(auditEntry, actorUid);
	return true;
}
function buildBookingDeepLink(role, bookingId, section = "bookings") {
	const encoded = encodeURIComponent(bookingId);
	if (role === "host") return section === "commissions" ? `/host/commissions?booking=${encoded}` : `/host/bookings?booking=${encoded}`;
	if (role === "admin") return `/control/bookings?booking=${encoded}`;
	return `/account/bookings?booking=${encoded}`;
}
function appendBookingEvent(existing, event, timestamp) {
	return [...Array.isArray(existing) ? existing : [], {
		id: `ev-${Math.random().toString(36).slice(2, 10)}`,
		at: timestamp ?? (/* @__PURE__ */ new Date()).toISOString(),
		...event
	}];
}
function mergeCanonicalRegions(existing) {
	const byId = new Map(existing.map((r) => [r.id, r]));
	const merged = [...existing];
	for (const reg of CANONICAL_UKRAINE_REGIONS) if (!byId.has(reg.id)) merged.push({
		id: reg.id,
		name: reg.name,
		enabled: true,
		cities: []
	});
	return merged;
}
var KEY = "rovela-next-demo";
var UI_PREFS_KEY = "rovela-ui-prefs";
var seed = null;
var state = null;
var loaded = false;
var liveUnsub = null;
var activeLiveChannelKey = "";
var lastAuthSyncKey = null;
var syncInitialized = false;
var activeAuthUser = null;
var refreshSeq = 0;
var activeRefreshPromise = null;
var listeners = /* @__PURE__ */ new Set();
var authListeners = /* @__PURE__ */ new Set();
var lockListeners = /* @__PURE__ */ new Set();
var catalogSyncListeners = /* @__PURE__ */ new Set();
var deletedListingIds = /* @__PURE__ */ new Set();
var saveError = null;
var INITIAL_CATALOG_SYNC = {
	status: "ready",
	refreshing: false,
	error: null,
	lastLoadedAt: null
};
var catalogSyncState = INITIAL_CATALOG_SYNC;
function getInitialCatalogSync() {
	return INITIAL_CATALOG_SYNC;
}
function emitCatalogSync() {
	catalogSyncListeners.forEach((l) => l());
}
function setCatalogSync(next) {
	catalogSyncState = next;
	emitCatalogSync();
}
function isTestEnvironment() {
	return false;
}
var INITIAL_AUTH = {
	authReady: false,
	uid: null,
	email: null,
	emailVerified: false,
	displayName: null,
	photoURL: null,
	isAdmin: false,
	accountRole: null,
	canHost: false,
	isTester: false,
	passwordRecovery: false,
	dbSeeded: null,
	syncing: false
};
var authSession = INITIAL_AUTH;
var bookingLocks = [];
function emitAuth() {
	authListeners.forEach((l) => l());
}
function emitLocks() {
	lockListeners.forEach((l) => l());
}
function emitState() {
	listeners.forEach((l) => l());
}
function getSeed() {
	if (!seed) seed = buildSeed();
	return seed;
}
function getInitialAuth() {
	return INITIAL_AUTH;
}
var EMPTY_LOCKS = [];
function getEmptyLocks() {
	return EMPTY_LOCKS;
}
function loadGuestFavorites() {
	if (typeof window === "undefined") return [];
	try {
		const raw = window.localStorage.getItem(UI_PREFS_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		if (!Array.isArray(parsed.favorites)) return [];
		const cleaned = parsed.favorites.filter((x) => typeof x === "string" && !isLegacyDemoListingId(x)).slice(0, 100);
		if (cleaned.length !== parsed.favorites.length) window.localStorage.setItem(UI_PREFS_KEY, JSON.stringify({ favorites: cleaned }));
		return cleaned;
	} catch {
		return [];
	}
}
function purgeLegacyDemoStorage() {
	if (typeof window === "undefined") return;
	try {
		window.localStorage.removeItem(KEY);
		for (let i = window.localStorage.length - 1; i >= 0; i -= 1) {
			const k = window.localStorage.key(i);
			if (k && /^rovela-.*demo/i.test(k)) window.localStorage.removeItem(k);
		}
	} catch {}
	try {
		for (let i = window.sessionStorage.length - 1; i >= 0; i -= 1) {
			const k = window.sessionStorage.key(i);
			if (k && /^rovela-.*demo/i.test(k)) window.sessionStorage.removeItem(k);
		}
	} catch {}
}
function saveGuestFavorites(favorites) {
	if (typeof window === "undefined") return;
	try {
		const cleaned = favorites.filter((id) => !isLegacyDemoListingId(id)).slice(0, 100);
		window.localStorage.setItem(UI_PREFS_KEY, JSON.stringify({ favorites: cleaned }));
	} catch {
		saveError?.();
	}
}
function load() {
	if (isTestEnvironment()) {
		try {
			const raw = window.localStorage.getItem(KEY);
			if (raw) {
				const parsed = JSON.parse(raw);
				if (parsed.version === 5) return {
					...parsed,
					listings: parsed.listings.filter((l) => !isListingDeleted(l) && !deletedListingIds.has(l.id))
				};
			}
		} catch {}
		return getSeed();
	}
	purgeLegacyDemoStorage();
	const base = getSeed();
	const guestFavorites = loadGuestFavorites();
	return guestFavorites.length ? {
		...base,
		favorites: guestFavorites
	} : base;
}
function getState() {
	if (typeof window === "undefined") return getSeed();
	if (!loaded) {
		state = load();
		loaded = true;
	}
	return state ?? getSeed();
}
function subscribe(cb) {
	listeners.add(cb);
	return () => listeners.delete(cb);
}
function subscribeAuth(cb) {
	authListeners.add(cb);
	return () => authListeners.delete(cb);
}
function subscribeLocks(cb) {
	lockListeners.add(cb);
	return () => lockListeners.delete(cb);
}
function subscribeCatalogSync(cb) {
	catalogSyncListeners.add(cb);
	return () => catalogSyncListeners.delete(cb);
}
function onSaveError(cb) {
	saveError = cb;
}
function setState(fn) {
	state = fn(getState());
	if (typeof window !== "undefined" && isTestEnvironment()) try {
		window.localStorage.setItem(KEY, JSON.stringify(state));
	} catch {
		saveError?.();
	}
	emitState();
}
/** Whole app state. Server and first client render use deterministic initial seed data. */
function useApp() {
	return (0, import_react.useSyncExternalStore)(subscribe, getState, getSeed);
}
function useAuthSession() {
	return (0, import_react.useSyncExternalStore)(subscribeAuth, () => authSession, getInitialAuth);
}
function useBookingLocks() {
	return (0, import_react.useSyncExternalStore)(subscribeLocks, () => bookingLocks, getEmptyLocks);
}
function useCatalogSync() {
	return (0, import_react.useSyncExternalStore)(subscribeCatalogSync, () => catalogSyncState, getInitialCatalogSync);
}
function getLockedBookingsForAvailability(listingId, bookings, excludeBookingId) {
	const fromLocks = bookingLocks.filter((lk) => lk.listingId === listingId && (!excludeBookingId || lk.bookingId !== excludeBookingId)).map((lk) => ({
		listingId: lk.listingId,
		status: "confirmed",
		from: lk.date,
		to: addDays(lk.date, 1)
	}));
	return [...bookings, ...fromLocks];
}
function canWriteSupabase(requireSeeded = true) {
	if (typeof window === "undefined") return false;
	if (!isSupabaseConfigured()) return false;
	if (!activeAuthUser || !activeAuthUser.emailVerified) return false;
	if (requireSeeded && authSession.dbSeeded !== true) return false;
	return true;
}
function assertVerifiedSession(opts) {
	if (isTestEnvironment()) {
		if (opts?.adminOnly && authSession.uid && !authSession.isAdmin && getState().role !== "admin") throw new Error("Ця дія доступна лише адміністратору ROVVELA CONTROL.");
		return;
	}
	if (!authSession.uid || !activeAuthUser) throw new Error("Увійдіть у свій обліковий запис для виконання цієї дії.");
	if (!activeAuthUser.emailVerified) throw new Error("Підтвердьте електронну пошту, щоб виконувати комерційні дії та керувати об'єктами.");
	if (opts?.adminOnly && !authSession.isAdmin) throw new Error("Ця дія доступна лише адміністратору ROVVELA CONTROL.");
}
function assertCommercialWriteAllowed(opts) {
	assertVerifiedSession(opts);
	if (isTestEnvironment()) return;
	if (authSession.dbSeeded !== true) throw new Error("База даних Supabase ще не ініціалізована. Підключіть Supabase та застосуйте SQL-міграції.");
}
function reportAsyncError(err, fallbackMessage) {
	console.error(err);
	const raw = err instanceof Error ? err.message : fallbackMessage;
	let friendly = fallbackMessage;
	if (raw.includes("забронювали") || raw.includes("заброньовано") || raw.includes("недоступний") || raw.includes("зайняті")) friendly = raw;
	else if (raw.includes("permission") || raw.includes("row-level security")) friendly = "Недостатньо прав у Supabase (RLS) для виконання цієї дії";
	toast.error(friendly);
}
async function refreshFromSupabase() {
	if (typeof window === "undefined") return;
	if (!isSupabaseConfigured()) {
		const guestFavs = loadGuestFavorites();
		setState((prev) => ({
			...prev,
			role: null,
			favorites: guestFavs
		}));
		authSession = {
			...INITIAL_AUTH,
			authReady: true,
			dbSeeded: false,
			syncing: false
		};
		emitAuth();
		setCatalogSync({
			status: "ready",
			refreshing: false,
			error: null,
			lastLoadedAt: Date.now()
		});
		return;
	}
	const seq = ++refreshSeq;
	const userSnapshot = activeAuthUser;
	authSession = {
		...authSession,
		syncing: true
	};
	emitAuth();
	setCatalogSync({
		status: catalogSyncState.lastLoadedAt === null ? "loading" : catalogSyncState.status,
		refreshing: true,
		error: catalogSyncState.lastLoadedAt === null ? null : catalogSyncState.error,
		lastLoadedAt: catalogSyncState.lastLoadedAt
	});
	const run = (async () => {
		const awaitSuperseded = async () => {
			if (seq === refreshSeq) return false;
			if (activeRefreshPromise && activeRefreshPromise !== run) await activeRefreshPromise;
			return true;
		};
		try {
			if (userSnapshot) {
				const loadedData = await loadAuthenticatedUserData(userSnapshot);
				if (await awaitSuperseded()) return;
				bookingLocks = loadedData.bookingLocks;
				emitLocks();
				const fallback = getSeed();
				const prevUid = authSession.uid;
				const isSameSession = Boolean(prevUid && prevUid === userSnapshot.uid);
				const accountRole = loadedData.isAdmin ? "admin" : loadedData.currentUserRecord.role === "host" ? "host" : "traveler";
				const canHost = Boolean(loadedData.isAdmin || loadedData.currentUserRecord.canHost || accountRole === "host");
				setState((prev) => {
					const preservedWorkspace = isSameSession && prev.role && (prev.role !== "admin" || loadedData.isAdmin) ? prev.role : accountRole;
					const cleanListings = (loadedData.state.listings ?? []).filter((l) => !isListingDeleted(l) && !deletedListingIds.has(l.id) && !isDemoListingRecord(l) && !isLegacyDemoListingId(l.id));
					const cleanUsers = (loadedData.state.users ?? [loadedData.currentUserRecord]).filter((u) => u.id === loadedData.currentUserRecord.id || !isDemoEmail(u.email));
					const cleanFavorites = loadedData.favorites.filter((id) => !isLegacyDemoListingId(id));
					return {
						...prev,
						version: 5,
						role: preservedWorkspace,
						settings: {
							...loadedData.state.settings ?? fallback.settings,
							showDemoListings: false
						},
						disabledCategories: loadedData.state.disabledCategories ?? [],
						regions: mergeCanonicalRegions(loadedData.state.regions ?? fallback.regions),
						users: cleanUsers,
						listings: cleanListings,
						bookings: loadedData.state.bookings ?? [],
						payments: loadedData.state.payments ?? [],
						payoutRequests: loadedData.state.payoutRequests ?? [],
						commissionEntries: loadedData.state.commissionEntries ?? [],
						commissionPayments: loadedData.state.commissionPayments ?? [],
						commissionRateHistory: loadedData.state.commissionRateHistory ?? [],
						notifications: loadedData.state.notifications ?? [],
						legalDocs: loadedData.state.legalDocs ?? DEFAULT_LEGAL_DOCS,
						legalDocVersions: loadedData.state.legalDocVersions ?? prev.legalDocVersions ?? [],
						legalConsents: loadedData.state.legalConsents ?? prev.legalConsents ?? [],
						reviews: loadedData.state.reviews ?? [],
						tickets: loadedData.state.tickets ?? [],
						threads: loadedData.state.threads ?? [],
						notices: loadedData.state.notices ?? [],
						audit: loadedData.state.audit ?? [],
						favorites: cleanFavorites,
						draft: shouldPreserveLocalDraft(prev.draft, loadedData.draft) ? prev.draft : loadedData.draft && loadedData.draft.form ? {
							...loadedData.draft,
							form: normalizeListingForm(loadedData.draft.form)
						} : prev.draft
					};
				});
				authSession = {
					authReady: true,
					uid: userSnapshot.uid,
					email: userSnapshot.email,
					emailVerified: userSnapshot.emailVerified,
					displayName: userSnapshot.displayName,
					photoURL: userSnapshot.photoURL,
					isAdmin: loadedData.isAdmin,
					accountRole,
					canHost,
					isTester: Boolean(loadedData.isAdmin || loadedData.currentUserRecord.isTester),
					passwordRecovery: Boolean(authSession.passwordRecovery),
					dbSeeded: loadedData.dbSeeded,
					syncing: false
				};
				emitAuth();
				setCatalogSync({
					status: "ready",
					refreshing: false,
					error: null,
					lastLoadedAt: Date.now()
				});
				const desiredChannelKey = !loadedData.dbSeeded ? "" : userSnapshot.emailVerified ? `live:${userSnapshot.uid}:${loadedData.isAdmin ? "1" : "0"}` : "public";
				if (activeLiveChannelKey !== desiredChannelKey) {
					liveUnsub?.();
					liveUnsub = null;
					activeLiveChannelKey = desiredChannelKey;
					if (loadedData.dbSeeded && userSnapshot.emailVerified) liveUnsub = subscribeLiveUpdates(userSnapshot.uid, loadedData.isAdmin, () => {
						refreshFromSupabase();
					});
					else if (loadedData.dbSeeded) liveUnsub = subscribePublicCatalogUpdates(() => {
						refreshFromSupabase();
					});
				}
			} else {
				const pub = await loadPublicCatalog();
				if (await awaitSuperseded()) return;
				bookingLocks = pub.bookingLocks;
				emitLocks();
				const fallback = getSeed();
				const guestFavs = loadGuestFavorites();
				if (pub.dbSeeded) {
					setState((prev) => ({
						...prev,
						version: 5,
						role: null,
						settings: {
							...pub.state.settings ?? fallback.settings,
							showDemoListings: false
						},
						disabledCategories: pub.state.disabledCategories ?? [],
						regions: mergeCanonicalRegions(pub.state.regions ?? []),
						users: (pub.state.users ?? []).filter((u) => !isDemoEmail(u.email)),
						listings: (pub.state.listings ?? []).filter((l) => !isListingDeleted(l) && !deletedListingIds.has(l.id) && !isDemoListingRecord(l) && !isLegacyDemoListingId(l.id)),
						reviews: pub.state.reviews ?? [],
						legalDocs: pub.state.legalDocs ?? DEFAULT_LEGAL_DOCS,
						legalDocVersions: [],
						legalConsents: [],
						bookings: [],
						payments: [],
						payoutRequests: [],
						commissionEntries: [],
						commissionPayments: [],
						commissionRateHistory: [],
						notifications: [],
						tickets: [],
						threads: [],
						audit: [],
						notices: [],
						favorites: guestFavs,
						draft: null
					}));
					if (activeLiveChannelKey !== "public") {
						liveUnsub?.();
						activeLiveChannelKey = "public";
						liveUnsub = subscribePublicCatalogUpdates(() => {
							refreshFromSupabase();
						});
					}
				} else setState((prev) => ({
					...prev,
					role: null,
					favorites: guestFavs
				}));
				authSession = {
					...INITIAL_AUTH,
					authReady: true,
					dbSeeded: pub.dbSeeded,
					syncing: false
				};
				emitAuth();
				setCatalogSync({
					status: "ready",
					refreshing: false,
					error: null,
					lastLoadedAt: Date.now()
				});
			}
		} catch (err) {
			if (await awaitSuperseded()) return;
			console.error("Failed to sync Supabase:", err);
			const message = err instanceof Error && err.message.trim() ? err.message.trim() : "Не вдалося підключитися до бази даних Supabase. Перевірте з'єднання та спробуйте ще раз.";
			authSession = {
				...authSession,
				authReady: true,
				syncing: false
			};
			emitAuth();
			setCatalogSync({
				status: "error",
				refreshing: false,
				error: message,
				lastLoadedAt: catalogSyncState.lastLoadedAt
			});
		}
	})();
	activeRefreshPromise = run;
	try {
		await run;
	} finally {
		if (activeRefreshPromise === run) activeRefreshPromise = null;
	}
}
function initSupabaseSync() {
	if (typeof window === "undefined") return () => {};
	if (syncInitialized) return () => {};
	syncInitialized = true;
	lastAuthSyncKey = null;
	if (isSupabaseConfigured() && !isTestEnvironment() && catalogSyncState.lastLoadedAt === null) setCatalogSync({
		status: "loading",
		refreshing: true,
		error: null,
		lastLoadedAt: null
	});
	const unsubAuth = subscribeAuthState((user, _session, event) => {
		activeAuthUser = user;
		if (event === "PASSWORD_RECOVERY") {
			authSession = {
				...authSession,
				passwordRecovery: true
			};
			emitAuth();
		}
		if (!user) {
			liveUnsub?.();
			liveUnsub = null;
			activeLiveChannelKey = "";
			if (authSession.passwordRecovery) {
				authSession = {
					...authSession,
					passwordRecovery: false
				};
				emitAuth();
			}
		}
		const authKey = user ? `${user.uid}:${user.emailVerified ? "1" : "0"}:${user.email ?? ""}` : "anon";
		if (lastAuthSyncKey === authKey && (event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED" || event === "SIGNED_IN" && Boolean(user && authSession.uid === user.uid && !authSession.syncing))) return;
		lastAuthSyncKey = authKey;
		refreshFromSupabase();
	});
	return () => {
		unsubAuth();
		liveUnsub?.();
		liveUnsub = null;
		activeLiveChannelKey = "";
		lastAuthSyncKey = null;
		syncInitialized = false;
	};
}
async function syncAuthCallbackSession(user) {
	const resolvedUser = user ?? await getCurrentAuthUser() ?? await reloadCurrentUser();
	activeAuthUser = resolvedUser;
	lastAuthSyncKey = resolvedUser ? `${resolvedUser.uid}:${resolvedUser.emailVerified ? "1" : "0"}:${resolvedUser.email ?? ""}` : "anon";
	await refreshFromSupabase();
	return authSession;
}
async function loginWithGoogle(options) {
	await signInWithGoogle(options);
}
function setPasswordRecoveryMode(active) {
	authSession = {
		...authSession,
		passwordRecovery: active
	};
	emitAuth();
}
async function registerWithEmailAccount(name, email, password, options) {
	const safeRole = sanitizeRegistrableRole(options?.requestedRole);
	const result = await registerWithEmail(name, email, password, safeRole);
	activeAuthUser = result.user;
	await refreshFromSupabase();
	const marketingConsent = Boolean(options?.marketingConsent);
	if (result.user?.uid) {
		const ts = now();
		const docs = getLegalDocList(getState().legalDocs);
		const createdConsents = MANDATORY_REGISTRATION_SLUGS.map((slug) => {
			const doc = docs.find((d) => d.slug === slug);
			return {
				id: uid("cns"),
				userId: result.user.uid,
				userUid: result.user.uid,
				userEmail: result.user.email ?? email.trim().toLowerCase(),
				userName: name.trim() || result.user.displayName || email.trim(),
				documentSlug: slug,
				documentTitle: doc?.title ?? slug,
				documentVersion: doc?.version ?? "2.1",
				consentType: "mandatory_registration",
				accepted: true,
				...doc?.effectiveDate ? { effectiveDate: doc.effectiveDate } : {},
				acceptedAt: ts
			};
		});
		if (safeRole === "host") for (const slug of MANDATORY_HOST_SLUGS) {
			const doc = docs.find((d) => d.slug === slug);
			createdConsents.push({
				id: uid("cns"),
				userId: result.user.uid,
				userUid: result.user.uid,
				userEmail: result.user.email ?? email.trim().toLowerCase(),
				userName: name.trim() || result.user.displayName || email.trim(),
				documentSlug: slug,
				documentTitle: doc?.title ?? slug,
				documentVersion: doc?.version ?? "3.1",
				consentType: "mandatory_host",
				accepted: true,
				...doc?.effectiveDate ? { effectiveDate: doc.effectiveDate } : {},
				acceptedAt: ts
			});
		}
		createdConsents.push({
			id: uid("cns"),
			userId: result.user.uid,
			userUid: result.user.uid,
			userEmail: result.user.email ?? email.trim().toLowerCase(),
			userName: name.trim() || result.user.displayName || email.trim(),
			documentSlug: "marketing",
			documentTitle: "Опціональна згода на маркетингові та сервісні новини",
			documentVersion: "2.1",
			consentType: "optional_marketing",
			accepted: marketingConsent,
			acceptedAt: ts
		});
		setState((s) => ({
			...s,
			role: safeRole,
			users: s.users.map((u) => u.id === result.user.uid || u.uid === result.user.uid ? {
				...u,
				role: u.role === "admin" ? "admin" : safeRole,
				canHost: u.role === "admin" || safeRole === "host" || Boolean(u.canHost),
				legalAcceptedAt: ts,
				legalVersion: "2.1",
				...safeRole === "host" ? {
					hostTermsAcceptedAt: ts,
					hostTermsVersion: "3.1"
				} : {},
				marketingConsent,
				marketingConsentUpdatedAt: ts
			} : u),
			legalConsents: [...createdConsents, ...s.legalConsents ?? []]
		}));
		if (canWriteSupabase(false)) {
			persistUserFields(result.user.uid, {
				...safeRole === "host" && !authSession.isAdmin ? {
					role: "host",
					canHost: true,
					hostTermsAcceptedAt: ts,
					hostTermsVersion: "3.1"
				} : {},
				legalAcceptedAt: ts,
				legalVersion: "2.1",
				marketingConsent,
				marketingConsentUpdatedAt: ts
			}).catch(() => {});
			persistUserLegalConsents(createdConsents).catch(() => {});
		}
		emitCommercialNotification({
			userId: result.user.uid,
			userUid: result.user.uid,
			role: safeRole,
			event: "account_registered",
			title: "Вітаємо у ROVVELA",
			body: result.verificationSent ? "Акаунт створено. Підтвердіть електронну пошту за посиланням із листа, щоб активувати бронювання та кабінет." : safeRole === "host" ? "Акаунт власника створено та активовано. Ви можете додати свій перший об'єкт у кабінеті ROVVELA HOST." : "Акаунт створено та активовано. Ви можете бронювати житло або за бажанням стати власником об'єкта.",
			link: safeRole === "host" ? "/host" : "/profile"
		}).catch(() => {});
	}
	return { verificationSent: result.verificationSent };
}
async function loginWithEmailAccount(email, password) {
	activeAuthUser = await signInWithEmail(email, password);
	await refreshFromSupabase();
}
async function sendResetPasswordEmail(email) {
	await sendPasswordReset(email);
}
async function resendEmailVerification() {
	return resendVerificationEmail(activeAuthUser?.email ?? void 0);
}
async function checkEmailVerification() {
	const updated = await reloadCurrentUser();
	activeAuthUser = updated;
	await refreshFromSupabase();
	return Boolean(updated?.emailVerified);
}
async function logoutAccount() {
	liveUnsub?.();
	liveUnsub = null;
	await logOut();
	activeAuthUser = null;
	setState((s) => ({
		...s,
		role: null,
		draft: null
	}));
	await refreshFromSupabase();
}
var now = () => {
	const d = /* @__PURE__ */ new Date();
	return `${toISODate(d)}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:00`;
};
var uid = (p) => `${p}-${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;
function currentUser(s) {
	if (authSession.uid) return s.users.find((u) => u.id === authSession.uid || u.uid === authSession.uid) ?? null;
	if (!isTestEnvironment() || !s.role) return null;
	return s.users.find((u) => u.id === DEMO_ACCOUNT[s.role]) ?? null;
}
function isDemoListingRecord(l) {
	return Boolean(l.isDemo || l.status === "demo");
}
function canUseTestMode(s, session = authSession) {
	if (s.settings.testModeEnabled === false) return false;
	return Boolean(session.isAdmin || session.isTester);
}
function isOwnerOfListing(l, user) {
	if (!user) return false;
	return Boolean(user.uid && l.hostUid && l.hostUid === user.uid) || Boolean(l.hostUid && l.hostUid === user.id) || l.hostId === user.id;
}
function isAdminActor(s) {
	if (isTestEnvironment()) return s.role === "admin" || authSession.isAdmin;
	return Boolean(authSession.isAdmin);
}
function assertCanManageListing(s, listing) {
	if (isAdminActor(s)) return;
	const me = currentUser(s);
	if (!me || !isOwnerOfListing(listing, me)) throw new Error("У вас немає прав для керування чужим оголошенням");
}
function isHostOfRecord(rec, user) {
	if (!user) return false;
	return Boolean(user.uid && rec.hostUid && rec.hostUid === user.uid) || Boolean(rec.hostUid && rec.hostUid === user.id) || rec.hostId === user.id;
}
function isTravelerOfRecord(rec, user) {
	if (!user) return false;
	return Boolean(user.uid && rec.travelerUid && rec.travelerUid === user.uid) || Boolean(rec.travelerUid && rec.travelerUid === user.id) || rec.travelerId === user.id;
}
function makeAuditEntry(s, action, target, result = "success") {
	const actor = currentUser(s)?.name ?? "Система";
	return {
		id: uid("au"),
		at: now(),
		actor,
		...authSession.uid ? { actorUid: authSession.uid } : {},
		action,
		target,
		result
	};
}
function audit(s, action, target, result = "success", entry) {
	const rec = entry ?? makeAuditEntry(s, action, target, result);
	return {
		...s,
		audit: [rec, ...s.audit]
	};
}
var patchListing = (s, id, fn) => ({
	...s,
	listings: s.listings.map((l) => l.id === id ? fn(l) : l)
});
function createNoticeRecord(hostId, hostUid, text, bookingId = "") {
	return {
		id: uid("n"),
		hostId,
		hostUid,
		bookingId,
		text,
		at: now(),
		read: false
	};
}
var notify = (s, hostId, text, noticeRec) => ({
	...s,
	notices: [noticeRec ?? {
		id: uid("n"),
		hostId,
		text,
		at: now(),
		read: false
	}, ...s.notices]
});
/**
* Switches the active UI workspace (TRAVEL / HOST / CONTROL).
* CRITICAL: Never overwrites or downgrades the persistent account role in Supabase
* (especially admin accounts managing their own listings in /host, or hosts browsing /).
*/
var setRole = (role) => {
	if (!isTestEnvironment() && role === "admin" && !authSession.isAdmin) {
		toast.error("Панель ROVVELA CONTROL доступна лише адміністраторам");
		return;
	}
	setState((s) => ({
		...s,
		role
	}));
	if (canWriteSupabase(false) && authSession.uid && role) {
		const activeUid = authSession.uid;
		persistUserFields(activeUid, { lastActive: now() }).catch(() => {});
	}
};
/**
* Enables host capability on the currently signed-in account without creating a duplicate profile.
* - For a traveler: upgrades persistent profile role to 'host' and sets canHost = true.
* - For an admin: preserves role = 'admin' untouched and sets canHost = true.
*/
function activateHostCapability() {
	assertVerifiedSession();
	const ts = now();
	let targetProfileId = "";
	let shouldUpgradeRoleToHost = false;
	setState((s) => {
		const me = currentUser(s);
		if (!me) return s;
		targetProfileId = me.id;
		const isAdminAccount = authSession.isAdmin || me.role === "admin";
		shouldUpgradeRoleToHost = !isAdminAccount && me.role === "traveler";
		return {
			...s,
			users: s.users.map((u) => u.id === me.id ? {
				...u,
				role: isAdminAccount ? "admin" : "host",
				canHost: true,
				lastActive: ts
			} : u)
		};
	});
	authSession = {
		...authSession,
		canHost: true,
		accountRole: authSession.isAdmin ? "admin" : "host"
	};
	emitAuth();
	if (targetProfileId && canWriteSupabase(false)) persistUserFields(targetProfileId, {
		...shouldUpgradeRoleToHost ? { role: "host" } : {},
		canHost: true,
		lastActive: ts
	}).catch((err) => reportAsyncError(err, "Не вдалося активувати кабінет власника"));
}
var toggleFavorite = (id) => {
	let nextFavs = [];
	let added = false;
	setState((s) => {
		const exists = s.favorites.includes(id);
		added = !exists;
		nextFavs = exists ? s.favorites.filter((f) => f !== id) : [...s.favorites, id];
		return {
			...s,
			favorites: nextFavs
		};
	});
	if (canWriteSupabase(false) && authSession.uid) persistFavorites(authSession.uid, id, added).catch((err) => {
		reportAsyncError(err, "Не вдалося оновити обране");
		refreshFromSupabase();
	});
	else if (!authSession.uid && !isTestEnvironment()) saveGuestFavorites(nextFavs);
};
function createBooking(listingId, from, to, guests, opts) {
	assertCommercialWriteAllowed();
	let createdBooking = null;
	let createdNotice = null;
	const initialStatus = opts?.initialStatus === "pending" ? "pending" : "confirmed";
	let id = `RV-${Math.floor(2e3 + Math.random() * 7e3)}`;
	setState((s) => {
		const l = s.listings.find((x) => x.id === listingId);
		const me = currentUser(s);
		const effectiveRole = s.role ?? (authSession.uid ? authSession.accountRole ?? me?.role ?? "traveler" : null);
		if (!l || !me || !effectiveRole || me.status === "blocked") throw new Error("Бронювання недоступне");
		const hostUser = s.users.find((u) => u.id === l.hostId || l.hostUid && u.uid === l.hostUid);
		if (hostUser?.newBookingsRestricted) throw new Error("Прийом нових бронювань для цього власника тимчасово обмежено через прострочену комісію платформи.");
		const isDemo = isDemoListingRecord(l);
		const allowTest = isTestEnvironment() ? Boolean(opts?.isTest || authSession.isAdmin || authSession.isTester) : canUseTestMode(s, authSession);
		const shouldBeTest = Boolean(opts?.isTest || l.isTest || isDemo && !isTestEnvironment());
		if (!isTestEnvironment() && isDemo && !allowTest) throw new Error("Демонстраційні оголошення доступні лише для перегляду. Бронювання вимкнене.");
		if (!isTestEnvironment() && shouldBeTest && !allowTest) throw new Error("Тестовий режим (TEST MODE) доступний лише адміністратору та дозволеним тестувальникам.");
		if (!isVisibleToTravelers(l, s.disabledCategories, s.regions.filter((r) => !r.enabled).map((r) => r.id), s.settings.showDemoListings === true, allowTest)) throw new Error("Об'єкт недоступний для бронювання");
		const relevantBookings = shouldBeTest ? s.bookings.filter((b) => Boolean(b.isTest)) : getLockedBookingsForAvailability(listingId, s.bookings.filter((b) => !b.isTest));
		const issue = bookingIssue(l, relevantBookings, from, to, guests);
		if (issue) throw new Error(issue);
		if (shouldBeTest) id = `TB-${Math.floor(2e3 + Math.random() * 7e3)}`;
		const acceptedMethods = l.acceptedPaymentMethods && l.acceptedPaymentMethods.length > 0 ? l.acceptedPaymentMethods : ["cash", "card_to_owner"];
		const chosenMethod = opts?.paymentMethod && acceptedMethods.includes(opts.paymentMethod) ? opts.paymentMethod : acceptedMethods[0] ?? "cash";
		const effectiveCommissionPct = resolveEffectiveCommissionPct(s.settings, l, hostUser);
		const p = calcPrice(l, from, to, guests, effectiveCommissionPct, 0);
		const hostUid = l.hostUid ?? l.hostId;
		const travelerUid = me.uid ?? me.id;
		const createdTs = now();
		createdBooking = {
			id,
			listingId,
			travelerId: me.id,
			travelerUid,
			hostId: l.hostId,
			hostUid,
			from,
			to,
			guests,
			nights: p.nights,
			total: p.total,
			commission: p.commission,
			commissionPct: p.commissionPct,
			providerFeePct: 0,
			providerFee: 0,
			netPlatformRevenue: p.commission,
			status: initialStatus,
			paymentStatus: "unpaid",
			paymentMethod: chosenMethod,
			hostPaymentStatus: "awaiting_onsite",
			hostCheckInStatus: "pending",
			travelerCheckInStatus: "pending",
			hostStayConfirmation: "pending",
			travelerStayConfirmation: "pending",
			currency: l.currency ?? s.settings.defaultCurrency,
			createdAt: createdTs,
			lifecycleEvents: appendBookingEvent([], {
				type: initialStatus === "confirmed" ? "booking_auto_confirmed" : "booking_requested",
				actorRole: "traveler",
				actorId: me.id,
				actorName: me.name,
				note: initialStatus === "confirmed" ? `Бронювання створено та підтверджено (${from} — ${to})` : `Гість надіслав заявку на бронювання (${from} — ${to})`
			}, createdTs),
			...shouldBeTest ? { isTest: true } : {}
		};
		createdNotice = createNoticeRecord(l.hostId, hostUid, shouldBeTest ? `[TEST] Тестове бронювання ${id} на «${l.title}» підтверджено автоматично` : initialStatus === "confirmed" ? `Нове бронювання ${id} на «${l.title}» (${from} — ${to}) підтверджено автоматично. Дати заблоковано, оплата проживання — власнику на місці.` : `Нове бронювання ${id} на «${l.title}» очікує підтвердження`, id);
		return notify({
			...s,
			bookings: [createdBooking, ...s.bookings]
		}, l.hostId, createdNotice.text, createdNotice);
	});
	if (createdBooking && createdBooking.status === "confirmed" && !createdBooking.isTest) {
		const bSnap = createdBooking;
		const existingKeys = new Set(bookingLocks.map((lk) => lk.id));
		const added = [];
		for (let i = 0; i < bSnap.nights; i += 1) {
			const date = addDays(bSnap.from, i);
			const lockId = `${bSnap.listingId}_${date}`;
			if (!existingKeys.has(lockId)) added.push({
				id: lockId,
				listingId: bSnap.listingId,
				bookingId: bSnap.id,
				date,
				hostUid: bSnap.hostUid ?? bSnap.hostId
			});
		}
		if (added.length) {
			bookingLocks = [...bookingLocks, ...added];
			emitLocks();
		}
	}
	if (canWriteSupabase() && createdBooking && createdNotice) persistCreateBooking(createdBooking, createdNotice).catch((err) => {
		reportAsyncError(err, "Не вдалося зберегти бронювання в базі даних");
		refreshFromSupabase();
	});
	if (createdBooking) {
		const bSnap = createdBooking;
		const sNow = getState();
		const hostUser = sNow.users.find((u) => u.id === bSnap.hostId || u.uid === bSnap.hostUid);
		const travelerUser = sNow.users.find((u) => u.id === bSnap.travelerId || u.uid === bSnap.travelerUid);
		const listingTitle = sNow.listings.find((l) => l.id === bSnap.listingId)?.title ?? "Об'єкт";
		const isAutoConfirmed = bSnap.status === "confirmed";
		emitCommercialNotification({
			userId: bSnap.hostId,
			userUid: bSnap.hostUid ?? bSnap.hostId,
			role: "host",
			event: isAutoConfirmed ? "booking_confirmed" : "booking_created",
			title: isAutoConfirmed ? `Нове підтверджене бронювання ${bSnap.id}` : `Нова заявка на бронювання ${bSnap.id}`,
			body: isAutoConfirmed ? `${travelerUser?.name ?? "Мандрівник"} забронював «${listingTitle}» (${bSnap.from} — ${bSnap.to}, гостей: ${bSnap.guests}, сума: ${bSnap.total} ${bSnap.currency ?? "UAH"}). Дати заблоковано, оплата проживання — власнику на місці.` : `${travelerUser?.name ?? "Мандрівник"} надіслав заявку на «${listingTitle}» (${bSnap.from} — ${bSnap.to}, гостей: ${bSnap.guests}, сума: ${bSnap.total} ${bSnap.currency ?? "UAH"}). Підтвердіть або відхиліть заявку в 1 клік.`,
			emailTo: hostUser?.email,
			link: buildBookingDeepLink("host", bSnap.id),
			bookingId: bSnap.id,
			dedupeKey: `booking_created:host:${bSnap.id}`
		});
		emitCommercialNotification({
			userId: bSnap.travelerId,
			userUid: bSnap.travelerUid ?? bSnap.travelerId,
			role: "traveler",
			event: isAutoConfirmed ? "booking_confirmed" : "booking_created",
			title: isAutoConfirmed ? `Бронювання ${bSnap.id} підтверджено` : `Заявку ${bSnap.id} надіслано власнику`,
			body: isAutoConfirmed ? `Бронювання «${listingTitle}» (${bSnap.from} — ${bSnap.to}, ${bSnap.total} ${bSnap.currency ?? "UAH"}) підтверджено. Дата заїзду: ${bSnap.from}. Оплата — власнику при заселенні.` : `Заявку на «${listingTitle}» (${bSnap.from} — ${bSnap.to}, ${bSnap.total} ${bSnap.currency ?? "UAH"}) надіслано власнику. Щойно власник підтвердить її, ми надішлемо сповіщення.`,
			emailTo: travelerUser?.email,
			link: buildBookingDeepLink("traveler", bSnap.id),
			bookingId: bSnap.id,
			dedupeKey: `booking_created:traveler:${bSnap.id}`
		});
	}
	return id;
}
function accrueCommissionInState(s, booking, referenceDateIso) {
	if (booking.isTest) return {
		nextState: s,
		createdEntry: null
	};
	const effectiveRefDate = referenceDateIso && isValidISODate(referenceDateIso) ? referenceDateIso : toISODate(/* @__PURE__ */ new Date());
	const ownerConfirmedStay = booking.status === "completed" && booking.hostStayConfirmation === "confirmed" && effectiveRefDate >= booking.to;
	const adminResolved = (booking.status === "completed" || booking.status === "early_checkout") && Boolean(booking.disputeResolvedAt) && Boolean(booking.disputeResolution && booking.disputeResolution.trim().length >= 5);
	if (!ownerConfirmedStay && !adminResolved) return {
		nextState: s,
		createdEntry: null
	};
	if ((s.commissionEntries ?? []).find((c) => c.bookingId === booking.id)) return {
		nextState: s,
		createdEntry: null
	};
	const effectiveTotal = Math.max(0, Math.round(booking.actualTotal ?? booking.total));
	const pct = typeof booking.commissionPct === "number" ? booking.commissionPct : booking.total > 0 ? Math.round(booking.commission / booking.total * 1e4) / 100 : s.settings.commissionPct;
	const amount = Math.round(effectiveTotal * pct / 100);
	const ts = now();
	const baseDate = referenceDateIso ?? ts.slice(0, 10);
	const dueDays = Math.max(1, Number(s.settings.commissionDueDays ?? 14));
	const dueAt = addDays(baseDate, dueDays);
	const entry = {
		id: `CE-${booking.id}`,
		bookingId: booking.id,
		listingId: booking.listingId,
		hostId: booking.hostId,
		...booking.hostUid ? { hostUid: booking.hostUid } : {},
		bookingTotal: effectiveTotal,
		commissionPct: pct,
		commissionAmount: amount,
		paidAmount: 0,
		currency: booking.currency ?? s.settings.defaultCurrency,
		status: amount <= 0 ? "paid" : "unpaid",
		accruedAt: ts,
		dueAt,
		...amount <= 0 ? { paidAt: ts } : {},
		createdAt: ts,
		updatedAt: ts
	};
	return {
		nextState: {
			...s,
			commissionEntries: [entry, ...s.commissionEntries ?? []]
		},
		createdEntry: entry
	};
}
var setBookingStatus = (id, status, opts) => {
	assertCommercialWriteAllowed();
	let targetBooking;
	let updatedBooking;
	let accruedCommission = null;
	let travelerName = "";
	let listingTitle = "Об'єкт";
	let auditEntry;
	const cleanReason = (opts?.reason ?? "").trim();
	setState((s) => {
		const b = s.bookings.find((x) => x.id === id);
		if (!b) return s;
		if ((b.status === "completed" || b.status === "cancelled" || b.status === "rejected" || b.status === "no_show") && s.role !== "admin") throw new Error("Завершене, відхилене, скасоване або незаїзне бронювання неможливо змінити");
		const todayIso = toISODate(/* @__PURE__ */ new Date());
		if (s.role !== "admin") {
			if (status === "completed" && (b.status === "pending" || b.status === "awaiting_payment")) throw new Error("Непідтверджену заявку неможливо перевести у завершене проживання.");
			if ((status === "completed" || status === "no_show") && todayIso < b.to) throw new Error("Підтвердити підсумок проживання можна лише після настання дати виїзду.");
		}
		targetBooking = b;
		travelerName = s.users.find((u) => u.id === b.travelerId || b.travelerUid && u.uid === b.travelerUid)?.name ?? "Гість";
		const listing = s.listings.find((l) => l.id === b.listingId);
		listingTitle = listing?.title ?? "Об'єкт";
		if (status === "confirmed") {
			if (!listing) throw new Error("Об'єкт не знайдено");
			const merged = getLockedBookingsForAvailability(b.listingId, s.bookings.filter((x) => x.id !== id), id);
			const issue = bookingIssue(listing, merged, b.from, b.to, b.guests);
			if (issue) throw new Error(issue);
		}
		const actor = currentUser(s);
		const statusTs = now();
		const eventType = status === "confirmed" ? "booking_confirmed" : status === "rejected" ? "booking_rejected" : status === "cancelled" ? "booking_cancelled" : status === "completed" ? "stay_completed" : status === "no_show" ? "booking_no_show" : `status_${status}`;
		updatedBooking = {
			...b,
			status,
			...status === "checked_in" ? { checkedInAt: statusTs } : {},
			...status === "rejected" ? {
				rejectionReason: cleanReason || "Відхилено власником",
				refundReason: cleanReason || "Відхилено власником"
			} : {},
			...status === "cancelled" && cleanReason ? { refundReason: cleanReason } : {},
			lifecycleEvents: appendBookingEvent(b.lifecycleEvents, {
				type: eventType,
				actorRole: s.role ?? "system",
				...actor?.id ? { actorId: actor.id } : {},
				...actor?.name ? { actorName: actor.name } : {},
				note: cleanReason || (status === "confirmed" ? "Власник підтвердив заявку на бронювання" : status === "rejected" ? "Власник відхилив заявку" : status === "cancelled" ? "Бронювання скасовано" : status === "completed" ? "Проживання завершено" : status === "no_show" ? "Проживання не відбулося" : `Статус змінено на ${status}`)
			}, statusTs)
		};
		let next = {
			...s,
			bookings: s.bookings.map((x) => x.id === id ? updatedBooking : x)
		};
		if (status === "completed") {
			const accrued = accrueCommissionInState(next, updatedBooking);
			next = accrued.nextState;
			accruedCommission = accrued.createdEntry;
			if (accruedCommission) {
				updatedBooking = {
					...updatedBooking,
					lifecycleEvents: appendBookingEvent(updatedBooking.lifecycleEvents, {
						type: "commission_accrued",
						actorRole: "system",
						actorName: "ROVVELA",
						note: `Нараховано комісію ${accruedCommission.commissionAmount} ${accruedCommission.currency} (${accruedCommission.commissionPct}%)`
					}, statusTs)
				};
				next = {
					...next,
					bookings: next.bookings.map((x) => x.id === id ? updatedBooking : x)
				};
			}
		}
		if (s.role === "admin") {
			auditEntry = makeAuditEntry(s, `Змінено статус бронювання: ${status}`, id);
			next = audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
		}
		return next;
	});
	if ((status === "cancelled" || status === "rejected" || status === "no_show") && targetBooking) {
		const freedId = targetBooking.id;
		bookingLocks = bookingLocks.filter((lk) => lk.bookingId !== freedId);
		emitLocks();
	} else if (status === "confirmed" && targetBooking) {
		const bSnap = targetBooking;
		const existingKeys = new Set(bookingLocks.map((lk) => lk.id));
		const added = [];
		for (let i = 0; i < bSnap.nights; i += 1) {
			const date = addDays(bSnap.from, i);
			const lockId = `${bSnap.listingId}_${date}`;
			if (!existingKeys.has(lockId)) added.push({
				id: lockId,
				listingId: bSnap.listingId,
				bookingId: bSnap.id,
				date,
				hostUid: bSnap.hostUid ?? bSnap.hostId
			});
		}
		if (added.length) {
			bookingLocks = [...bookingLocks, ...added];
			emitLocks();
		}
	}
	if (canWriteSupabase() && (updatedBooking || targetBooking)) persistBookingStatus(updatedBooking ?? targetBooking, status, travelerName, auditEntry, authSession.uid ?? void 0).catch((err) => {
		reportAsyncError(err, "Не вдалося оновити статус бронювання");
		refreshFromSupabase();
	});
	if (updatedBooking) {
		const bSnap = updatedBooking;
		const sNow = getState();
		const traveler = sNow.users.find((u) => u.id === bSnap.travelerId || u.uid === bSnap.travelerUid);
		const host = sNow.users.find((u) => u.id === bSnap.hostId || u.uid === bSnap.hostUid);
		if (status === "confirmed") {
			emitCommercialNotification({
				userId: bSnap.travelerId,
				userUid: bSnap.travelerUid ?? bSnap.travelerId,
				role: "traveler",
				event: "booking_confirmed",
				title: `Бронювання ${bSnap.id} підтверджено`,
				body: `Власник підтвердив ваше бронювання «${listingTitle}» (${bSnap.from} — ${bSnap.to}). Домовтеся з власником про оплату та деталі заселення напряму.`,
				emailTo: traveler?.email,
				link: buildBookingDeepLink("traveler", bSnap.id),
				bookingId: bSnap.id,
				dedupeKey: `booking_confirmed:traveler:${bSnap.id}`
			});
			emitCommercialNotification({
				userId: bSnap.hostId,
				userUid: bSnap.hostUid ?? bSnap.hostId,
				role: "host",
				event: "booking_confirmed",
				title: `Підтверджено бронювання ${bSnap.id}`,
				body: `Ви підтвердили бронювання гостя ${travelerName} на «${listingTitle}» (${bSnap.from} — ${bSnap.to}). Дати заблоковано. Після дати виїзду (${bSnap.to}) підтвердьте, чи відбулося проживання.`,
				emailTo: host?.email,
				link: buildBookingDeepLink("host", bSnap.id),
				bookingId: bSnap.id,
				dedupeKey: `booking_confirmed:host:${bSnap.id}`
			});
		} else if (status === "rejected") {
			const reasonSuffix = bSnap.rejectionReason ? ` Причина: ${bSnap.rejectionReason}.` : "";
			emitCommercialNotification({
				userId: bSnap.travelerId,
				userUid: bSnap.travelerUid ?? bSnap.travelerId,
				role: "traveler",
				event: "booking_rejected",
				title: `Бронювання ${bSnap.id} відхилено`,
				body: `Власник відхилив заявку на «${listingTitle}» (${bSnap.from} — ${bSnap.to}).${reasonSuffix}`,
				emailTo: traveler?.email,
				link: buildBookingDeepLink("traveler", bSnap.id),
				bookingId: bSnap.id,
				dedupeKey: `booking_rejected:traveler:${bSnap.id}`
			});
			emitCommercialNotification({
				userId: bSnap.hostId,
				userUid: bSnap.hostUid ?? bSnap.hostId,
				role: "host",
				event: "booking_rejected",
				title: `Заявку ${bSnap.id} відхилено`,
				body: `Заявку від ${travelerName} на «${listingTitle}» (${bSnap.from} — ${bSnap.to}) відхилено. Дати залишилися вільними.`,
				emailTo: host?.email,
				link: buildBookingDeepLink("host", bSnap.id),
				bookingId: bSnap.id,
				dedupeKey: `booking_rejected:host:${bSnap.id}`
			});
		} else if (status === "cancelled") {
			emitCommercialNotification({
				userId: bSnap.travelerId,
				userUid: bSnap.travelerUid ?? bSnap.travelerId,
				role: "traveler",
				event: "booking_cancelled",
				title: `Бронювання ${bSnap.id} скасовано`,
				body: `Бронювання «${listingTitle}» (${bSnap.from} — ${bSnap.to}) скасовано.${cleanReason ? ` Причина: ${cleanReason}.` : ""}`,
				emailTo: traveler?.email,
				link: buildBookingDeepLink("traveler", bSnap.id),
				bookingId: bSnap.id,
				dedupeKey: `booking_cancelled:traveler:${bSnap.id}`
			});
			emitCommercialNotification({
				userId: bSnap.hostId,
				userUid: bSnap.hostUid ?? bSnap.hostId,
				role: "host",
				event: "booking_cancelled",
				title: `Бронювання ${bSnap.id} скасовано`,
				body: `Бронювання гостя ${travelerName} на «${listingTitle}» (${bSnap.from} — ${bSnap.to}) скасовано. Дати знову вільні.`,
				emailTo: host?.email,
				link: buildBookingDeepLink("host", bSnap.id),
				bookingId: bSnap.id,
				dedupeKey: `booking_cancelled:host:${bSnap.id}`
			});
		} else if (status === "completed") {
			emitCommercialNotification({
				userId: bSnap.travelerId,
				userUid: bSnap.travelerUid ?? bSnap.travelerId,
				role: "traveler",
				event: "booking_completed",
				title: `Проживання ${bSnap.id} завершено`,
				body: `Ваше проживання у «${listingTitle}» (${bSnap.from} — ${bSnap.to}) завершено. Ви можете залишити відгук про об'єкт.`,
				emailTo: traveler?.email,
				link: buildBookingDeepLink("traveler", bSnap.id),
				bookingId: bSnap.id,
				dedupeKey: `booking_completed:traveler:${bSnap.id}`
			});
			if (accruedCommission) {
				const entry = accruedCommission;
				emitCommercialNotification({
					userId: bSnap.hostId,
					userUid: bSnap.hostUid ?? bSnap.hostId,
					role: "host",
					event: "commission_accrued",
					title: `Нараховано комісію за ${bSnap.id}`,
					body: `За завершене проживання «${listingTitle}» нараховано комісію ${entry.commissionAmount} ${entry.currency} (${entry.commissionPct}%). Строк сплати: до ${entry.dueAt}.`,
					emailTo: host?.email,
					link: buildBookingDeepLink("host", bSnap.id, "commissions"),
					bookingId: bSnap.id,
					dedupeKey: `commission_accrued:host:${bSnap.id}`
				});
			}
		}
	}
};
var rejectBooking = (id, reason) => {
	setBookingStatus(id, "rejected", reason !== void 0 ? { reason } : void 0);
};
var updateProfile = (id, patch) => {
	assertVerifiedSession();
	setState((s) => ({
		...s,
		users: s.users.map((u) => u.id === id ? {
			...u,
			...patch
		} : u)
	}));
	if (canWriteSupabase(false) && authSession.uid) {
		const targetId = id === authSession.uid || authSession.isAdmin ? id : authSession.uid;
		const { email: _email, notificationPrefs: _prefs, ...safePatch } = patch;
		persistUserFields(targetId, {
			...safePatch,
			lastActive: now()
		}).catch((err) => {
			reportAsyncError(err, "Не вдалося зберегти профіль у Supabase");
			refreshFromSupabase();
		});
	}
};
function addReview(listingId, rating, text) {
	assertCommercialWriteAllowed();
	const cleanText = text.trim();
	if (cleanText.length < 3) throw new Error("Напишіть щонайменше кілька слів у відгуку");
	const safeRating = Math.min(5, Math.max(1, Math.round(rating)));
	let reviewId = "";
	let createdReview = null;
	let listingHostUid = "";
	setState((s) => {
		const me = currentUser(s);
		const l = s.listings.find((x) => x.id === listingId);
		if (!me || !l) throw new Error("Неможливо залишити відгук");
		if (!s.bookings.some((b) => b.listingId === listingId && b.status === "completed" && isTravelerOfRecord(b, me))) throw new Error("Відгук можна залишити лише після завершеної поїздки");
		if (s.reviews.some((r) => r.listingId === listingId && (r.authorId === me.id || me.uid && r.authorUid === me.uid))) throw new Error("Ви вже залишили відгук на цей об'єкт");
		reviewId = uid("rev");
		listingHostUid = l.hostUid ?? l.hostId;
		createdReview = {
			id: reviewId,
			listingId,
			authorId: me.id,
			authorUid: me.uid ?? me.id,
			hostUid: listingHostUid,
			rating: safeRating,
			text: cleanText,
			at: now(),
			status: "published",
			complaint: "",
			hiddenReason: "",
			reply: ""
		};
		const nextReviews = [createdReview, ...s.reviews];
		const visibleForListing = nextReviews.filter((r) => r.listingId === listingId && r.status !== "hidden");
		const totalCount = Math.max(l.reviewsCount + 1, visibleForListing.length);
		const avg = l.reviewsCount > 0 ? Math.round((l.rating * l.reviewsCount + safeRating) / (l.reviewsCount + 1) * 10) / 10 : safeRating;
		return {
			...s,
			reviews: nextReviews,
			listings: s.listings.map((x) => x.id === listingId ? {
				...x,
				rating: avg,
				reviewsCount: totalCount
			} : x)
		};
	});
	if (canWriteSupabase() && createdReview && listingHostUid) persistNewReview(createdReview, listingHostUid).catch((err) => {
		reportAsyncError(err, "Не вдалося зберегти відгук");
		refreshFromSupabase();
	});
	return reviewId;
}
function sendTravelerMessage(listingId, text) {
	assertCommercialWriteAllowed();
	const clean = text.trim();
	if (!clean) throw new Error("Введіть повідомлення");
	let threadId = "";
	let activeThread = null;
	setState((s) => {
		const me = currentUser(s);
		const l = s.listings.find((x) => x.id === listingId);
		if (!me || !l) throw new Error("Неможливо надіслати повідомлення");
		const existing = s.threads.find((t) => t.listingId === listingId && isTravelerOfRecord(t, me));
		const msg = {
			from: "guest",
			text: clean,
			at: now()
		};
		if (existing) {
			threadId = existing.id;
			const nextMessages = [...existing.messages, msg];
			activeThread = {
				...existing,
				unread: true,
				messages: nextMessages
			};
			return {
				...s,
				threads: s.threads.map((t) => t.id === existing.id ? activeThread : t)
			};
		}
		threadId = uid("th");
		activeThread = {
			id: threadId,
			listingId,
			travelerId: me.id,
			travelerUid: me.uid ?? me.id,
			hostId: l.hostId,
			hostUid: l.hostUid ?? l.hostId,
			unread: true,
			messages: [msg]
		};
		return {
			...s,
			threads: [activeThread, ...s.threads]
		};
	});
	if (canWriteSupabase() && activeThread) persistThreadMessage(activeThread, "guest", clean).catch((err) => reportAsyncError(err, "Не вдалося надіслати повідомлення"));
	return threadId;
}
function createTicket(from, subject, text) {
	assertCommercialWriteAllowed();
	const cleanSubject = subject.trim();
	const cleanText = text.trim();
	if (cleanSubject.length < 3 || cleanText.length < 5) throw new Error("Вкажіть тему та опис звернення");
	let created = null;
	setState((s) => {
		const me = currentUser(s);
		if (!me) throw new Error("Увійдіть у профіль для створення звернення");
		const ts = now();
		created = {
			id: `SUP-${Math.floor(400 + Math.random() * 599)}`,
			userId: me.id,
			userUid: me.uid ?? me.id,
			from,
			subject: cleanSubject,
			status: "open",
			updatedAt: ts,
			messages: [{
				from: "user",
				text: cleanText,
				at: ts
			}]
		};
		return {
			...s,
			tickets: [created, ...s.tickets]
		};
	});
	if (canWriteSupabase() && created) persistNewTicket(created).catch((err) => {
		reportAsyncError(err, "Не вдалося створити звернення");
		refreshFromSupabase();
	});
	return created?.id ?? "";
}
function replyUserTicket(id, text) {
	assertCommercialWriteAllowed();
	const clean = text.trim();
	if (!clean) return;
	let nextPatch;
	setState((s) => ({
		...s,
		tickets: s.tickets.map((t) => {
			if (t.id !== id || t.status === "resolved") return t;
			const updatedAt = now();
			const messages = [...t.messages, {
				from: "user",
				text: clean,
				at: updatedAt
			}];
			nextPatch = {
				updatedAt,
				messages
			};
			return {
				...t,
				updatedAt,
				messages
			};
		})
	}));
	if (canWriteSupabase() && nextPatch) persistTicketPatch(id, nextPatch).catch((err) => reportAsyncError(err, "Не вдалося надіслати повідомлення в підтримку"));
}
function emptyForm() {
	return {
		category: null,
		title: "",
		description: "",
		guests: 2,
		sleeps: 2,
		bedrooms: 1,
		beds: 1,
		bathrooms: 1,
		features: [],
		country: "Україна",
		region: "",
		city: "",
		address: "",
		lat: 0,
		lng: 0,
		photos: [],
		amenities: [],
		price: 0,
		currency: "UAH",
		includedGuests: 2,
		extraGuestFee: 0,
		minNights: 1,
		deposit: 0,
		cancellation: "moderate",
		checkIn: "15:00",
		checkOut: "11:00",
		acceptedPaymentMethods: ["cash", "card_to_owner"],
		paymentInstructions: "",
		blockedDates: [],
		seasonal: []
	};
}
function normalizeListingForm(raw) {
	const base = emptyForm();
	if (!raw || typeof raw !== "object") return base;
	const num = (val, fallback) => {
		const n = Number(val);
		return Number.isFinite(n) ? n : fallback;
	};
	const str = (val, fallback) => typeof val === "string" ? val : fallback;
	return {
		...base,
		category: raw.category ?? base.category,
		title: str(raw.title, base.title),
		description: str(raw.description, base.description),
		guests: Math.max(1, num(raw.guests, base.guests)),
		sleeps: Math.max(1, num(raw.sleeps, base.sleeps)),
		bedrooms: Math.max(0, num(raw.bedrooms, base.bedrooms)),
		beds: Math.max(0, num(raw.beds, base.beds)),
		bathrooms: Math.max(0, num(raw.bathrooms, base.bathrooms)),
		features: Array.isArray(raw.features) ? raw.features.filter((x) => typeof x === "string") : [],
		country: str(raw.country, base.country) || base.country,
		region: str(raw.region, base.region),
		city: str(raw.city, base.city),
		address: str(raw.address, base.address),
		lat: num(raw.lat, base.lat),
		lng: num(raw.lng, base.lng),
		photos: Array.isArray(raw.photos) ? raw.photos.filter((x) => typeof x === "string") : [],
		amenities: Array.isArray(raw.amenities) ? raw.amenities.filter((x) => typeof x === "string") : [],
		price: Math.max(0, num(raw.price, base.price)),
		currency: raw.currency === "EUR" || raw.currency === "USD" || raw.currency === "UAH" ? raw.currency : base.currency,
		includedGuests: Math.max(1, num(raw.includedGuests, base.includedGuests)),
		extraGuestFee: Math.max(0, num(raw.extraGuestFee, base.extraGuestFee)),
		minNights: Math.max(1, num(raw.minNights, base.minNights)),
		deposit: Math.max(0, num(raw.deposit, base.deposit)),
		cancellation: raw.cancellation === "flexible" || raw.cancellation === "moderate" || raw.cancellation === "strict" ? raw.cancellation : base.cancellation,
		checkIn: str(raw.checkIn, base.checkIn) || base.checkIn,
		checkOut: str(raw.checkOut, base.checkOut) || base.checkOut,
		acceptedPaymentMethods: Array.isArray(raw.acceptedPaymentMethods) && raw.acceptedPaymentMethods.length > 0 ? raw.acceptedPaymentMethods : base.acceptedPaymentMethods ?? ["cash", "card_to_owner"],
		paymentInstructions: str(raw.paymentInstructions, base.paymentInstructions ?? ""),
		blockedDates: Array.isArray(raw.blockedDates) ? raw.blockedDates.filter((x) => typeof x === "string") : [],
		...raw.blockedReasons && typeof raw.blockedReasons === "object" ? { blockedReasons: raw.blockedReasons } : {},
		seasonal: Array.isArray(raw.seasonal) ? raw.seasonal : []
	};
}
var draftSaveTimer = null;
var draftSubmittingInFlight = false;
function shouldPreserveLocalDraft(localDraft, remoteDraft) {
	if (draftSubmittingInFlight || draftSaveTimer !== null) return true;
	if (!localDraft) return false;
	if (!remoteDraft?.form) return false;
	if (localDraft.listingId !== remoteDraft.listingId) {
		if (!remoteDraft.savedAt || !localDraft.savedAt) return true;
		return localDraft.savedAt >= remoteDraft.savedAt;
	}
	if (localDraft.savedAt && (!remoteDraft.savedAt || localDraft.savedAt > remoteDraft.savedAt)) return true;
	return false;
}
var saveDraft = (draft) => {
	const stamped = {
		...draft,
		savedAt: now()
	};
	setState((s) => ({
		...s,
		draft: stamped
	}));
	if (canWriteSupabase(false) && authSession.uid) {
		const uidToSave = authSession.uid;
		if (draftSaveTimer) clearTimeout(draftSaveTimer);
		draftSaveTimer = setTimeout(() => {
			persistDraft(uidToSave, stamped).catch((err) => reportAsyncError(err, "Не вдалося зберегти чернетку у хмарі"));
		}, 800);
	}
};
/** Persists the draft immediately and resolves ONLY after cloud confirmation when Supabase is active. */
async function saveDraftNow(draft) {
	const savedAt = now();
	const stamped = {
		...draft,
		savedAt
	};
	if (draftSaveTimer) {
		clearTimeout(draftSaveTimer);
		draftSaveTimer = null;
	}
	setState((s) => ({
		...s,
		draft: stamped
	}));
	if (canWriteSupabase(false) && authSession.uid) {
		await persistDraft(authSession.uid, stamped);
		return {
			synced: "cloud",
			savedAt
		};
	}
	return {
		synced: "local",
		savedAt
	};
}
var clearDraft = () => {
	if (draftSaveTimer) {
		clearTimeout(draftSaveTimer);
		draftSaveTimer = null;
	}
	setState((s) => ({
		...s,
		draft: null
	}));
	if (canWriteSupabase(false) && authSession.uid) persistDraft(authSession.uid, null).catch(() => {});
};
function startNewDraft() {
	saveDraft({
		listingId: "",
		step: 1,
		agreed: false,
		savedAt: now(),
		form: emptyForm()
	});
}
function editListingAsDraft(id, initialStep = 1) {
	if (draftSaveTimer) {
		clearTimeout(draftSaveTimer);
		draftSaveTimer = null;
	}
	let nextDraft = null;
	setState((s) => {
		const l = s.listings.find((x) => x.id === id);
		if (!l || isListingDeleted(l)) return s;
		assertCanManageListing(s, l);
		if (l.status === "blocked" && !isAdminActor(s)) throw new Error("Заблоковане оголошення може змінити або відновити лише адміністратор");
		const { id: _i, status: _s, isDemo: _d, isTest: _t, hostId: _h, hostUid: _hu, pausedBy: _p, moderationNote: _m, rating: _r, reviewsCount: _c, views: _v, createdAt: _ca, updatedAt: _u, history: _hi, commissionOverridePct: _co, deletedAt: _del, icalExportToken: _iet, icalExportTokenRotatedAt: _ietr, icalFeeds: _ifd, icalBlocks: _iblk, ...form } = l;
		nextDraft = {
			listingId: id,
			step: Math.max(1, Math.min(9, Math.round(initialStep))),
			agreed: false,
			savedAt: now(),
			form: normalizeListingForm(form)
		};
		return {
			...s,
			draft: nextDraft
		};
	});
	if (nextDraft && canWriteSupabase(false) && authSession.uid) persistDraft(authSession.uid, nextDraft).catch(() => {});
}
/**
* Validates and submits the draft.
* Valid listings without safety flags auto-publish immediately ("published").
* Suspicious listings (or listings under admin hold / strict pre-moderation)
* are automatically routed to manual review ("moderation") with clear reasons.
*/
function getCurrentHostAgreementVersion(s = getState()) {
	return getLegalDocList(s.legalDocs).find((d) => d.slug === "host-terms")?.version ?? "3.1";
}
function hasAcceptedCurrentHostAgreement(user, legalDocs = getState().legalDocs) {
	if (!user) return false;
	const activeVersion = getCurrentHostAgreementVersion({ legalDocs });
	return Boolean(user.hostTermsVersion && user.hostTermsVersion === activeVersion);
}
function executeSubmitDraft(options) {
	assertCommercialWriteAllowed();
	if (draftSaveTimer) {
		clearTimeout(draftSaveTimer);
		draftSaveTimer = null;
	}
	let listingId = "";
	let savedListing = null;
	let isNew = false;
	let createdNotice = null;
	let previousState = null;
	setState((s) => {
		const d = options?.draftOverride ?? s.draft;
		if (!d) throw new Error("Заповніть обов’язкові поля та погодьтеся з правилами");
		const form = normalizeListingForm(d.form);
		if (!form.category || !d.agreed || validateForm(form, s.settings).length) throw new Error("Заповніть обов’язкові поля та погодьтеся з правилами");
		const me = currentUser(s);
		const adminActor = isAdminActor(s);
		if (!adminActor && me && !hasAcceptedCurrentHostAgreement(me, s.legalDocs)) throw new Error(`Перед публікацією оголошення необхідно прийняти актуальні «Умови співпраці власника з ROVVELA» (версія v${getCurrentHostAgreementVersion(s)}).`);
		const hostId = me?.id ?? (isTestEnvironment() ? DEMO_ACCOUNT.host : "");
		if (!hostId) throw new Error("Увійдіть у профіль, щоб опублікувати об'єкт");
		const hostUid = me?.uid ?? authSession.uid ?? hostId;
		const existing = d.listingId ? s.listings.find((x) => x.id === d.listingId) : void 0;
		if (d.listingId) {
			if (!existing) throw new Error("Об'єкт не знайдено");
			assertCanManageListing(s, existing);
			if (existing.status === "blocked" && !adminActor) throw new Error("Заблоковане оголошення може відновити лише адміністратор");
		}
		const safety = evaluateListingSafety(form, s.settings, {
			existingListings: s.listings,
			...d.listingId ? { editingListingId: d.listingId } : {}
		});
		const requiresAdminRecheck = Boolean(existing) && !adminActor && (existing.status === "rejected" || existing.status === "needs_fixes" || existing.status === "paused" && existing.pausedBy === "admin");
		const status = adminActor && existing ? existing.status === "published" || existing.status === "paused" || existing.status === "archived" ? existing.status : "published" : requiresAdminRecheck ? "moderation" : safety.status;
		const noteParts = [];
		if (!safety.passed && safety.reasons.length > 0) noteParts.push(`Автоматична перевірка безпеки: ${safety.reasons.join("; ")}`);
		if (requiresAdminRecheck) noteParts.push("Повторна перевірка після рішення адміністратора");
		if (status === "moderation" && noteParts.length === 0 && s.settings.premoderation) noteParts.push("Увімкнено обов’язкову ручну премодерацію платформи");
		const moderationNote = status === "moderation" ? noteParts.join(". ") : "";
		const isAdminEditingOtherListing = Boolean(adminActor && existing);
		const entry = {
			at: now(),
			actor: adminActor ? me?.name ?? "Адміністратор" : me?.name ?? "Власник",
			action: isAdminEditingOtherListing ? "Адміністратор відредагував параметри об'єкта" : status === "published" ? d.listingId ? "Оновлено та автоматично опубліковано" : "Об'єкт створено та автоматично опубліковано" : d.listingId ? "Оновлено та направлено на перевірку безпеки" : "Об'єкт створено та направлено на перевірку безпеки",
			note: moderationNote
		};
		previousState = {
			...existing ? { listing: existing } : {},
			draft: d
		};
		let listings;
		if (d.listingId && existing) {
			listingId = d.listingId;
			isNew = false;
			listings = s.listings.map((l) => {
				if (l.id !== d.listingId) return l;
				savedListing = {
					...l,
					...form,
					id: l.id,
					hostId: l.hostId,
					...l.hostUid ? { hostUid: l.hostUid } : {},
					category: form.category,
					status,
					pausedBy: status === "paused" ? l.pausedBy : "",
					moderationNote,
					updatedAt: now(),
					history: [...Array.isArray(l.history) ? l.history : [], entry]
				};
				return savedListing;
			});
		} else {
			listingId = uid("l");
			isNew = true;
			savedListing = {
				...form,
				category: form.category,
				id: listingId,
				status,
				hostId,
				hostUid,
				pausedBy: "",
				moderationNote,
				rating: 0,
				reviewsCount: 0,
				views: 0,
				createdAt: now(),
				updatedAt: now(),
				history: [entry]
			};
			listings = [savedListing, ...s.listings];
		}
		const targetHostId = existing ? existing.hostId : hostId;
		createdNotice = createNoticeRecord(targetHostId, existing ? existing.hostUid ?? existing.hostId : hostUid, isAdminEditingOtherListing ? `Адміністратор оновив дані об'єкта «${form.title}»` : status === "published" ? `«${form.title}» автоматично опубліковано та доступне в каталозі` : `«${form.title}» направлено на перевірку безпеки${safety.reasons[0] ? `: ${safety.reasons[0]}` : ""}`);
		const baseNext = notify({
			...s,
			listings,
			...options?.deferClearDraft ? {} : { draft: null }
		}, targetHostId, createdNotice.text, createdNotice);
		if (isAdminEditingOtherListing) return audit(baseNext, `Адміністратор відредагував об'єкт «${form.title}»`, listingId, "success");
		return baseNext;
	});
	return {
		listingId,
		savedListing,
		isNew,
		createdNotice,
		previousState
	};
}
/**
* Validates, applies, and awaits Supabase persistence when active so the wizard
* confirms changes only after PostgreSQL commit (preserving edits if save fails).
*/
async function submitDraftAsync(draftOverride, options) {
	draftSubmittingInFlight = true;
	try {
		const { listingId, savedListing, isNew, createdNotice, previousState } = executeSubmitDraft({
			deferClearDraft: true,
			...draftOverride ? { draftOverride } : {}
		});
		if (canWriteSupabase() && savedListing && createdNotice) try {
			await persistListing(savedListing, isNew, createdNotice);
			if (authSession.uid) await persistDraft(authSession.uid, null).catch(() => {});
		} catch (err) {
			if (previousState) setState((s) => ({
				...s,
				draft: previousState.draft,
				listings: isNew ? s.listings.filter((l) => l.id !== listingId) : previousState.listing ? s.listings.map((l) => l.id === listingId ? previousState.listing : l) : s.listings
			}));
			const message = err instanceof Error && err.message.trim() ? err.message : "Не вдалося зберегти об'єкт у Supabase";
			throw new Error(message);
		}
		if (draftSaveTimer) {
			clearTimeout(draftSaveTimer);
			draftSaveTimer = null;
		}
		options?.onBeforeClearDraft?.();
		setState((s) => ({
			...s,
			draft: null
		}));
		return listingId;
	} finally {
		draftSubmittingInFlight = false;
	}
}
function reportListing(listingId, reason) {
	assertCommercialWriteAllowed();
	const cleanReason = reason.trim();
	if (cleanReason.length < 5) throw new Error("Опишіть причину скарги (щонайменше 5 символів)");
	const s = getState();
	const listing = s.listings.find((l) => l.id === listingId);
	if (!listing) throw new Error("Об'єкт не знайдено");
	return createTicket(s.role === "host" ? "host" : "traveler", `Скарга на оголошення [${listing.id}]: ${listing.title}`, cleanReason);
}
var hostPause = (id, pause) => {
	assertCommercialWriteAllowed();
	let updated;
	setState((s) => {
		const target = s.listings.find((x) => x.id === id);
		if (!target) return s;
		assertCanManageListing(s, target);
		return patchListing(s, id, (l) => {
			if (pause && l.status !== "published") return l;
			if (!pause && !(l.status === "paused" && l.pausedBy === "host")) return l;
			updated = {
				...l,
				status: pause ? "paused" : "published",
				pausedBy: pause ? "host" : "",
				updatedAt: now(),
				history: [...l.history, {
					at: now(),
					actor: "Власник",
					action: pause ? "Власник призупинив публікацію" : "Власник відновив публікацію",
					note: ""
				}]
			};
			return updated;
		});
	});
	if (canWriteSupabase() && updated) persistListing(updated, false).catch((err) => reportAsyncError(err, "Не вдалося оновити статус об'єкта"));
};
var deleteListing = (id) => {
	assertCommercialWriteAllowed();
	let asAdmin = Boolean(authSession.isAdmin);
	let removed = false;
	let prevListing;
	let clearedDraft = false;
	let auditEntry;
	setState((s) => {
		const target = s.listings.find((x) => x.id === id);
		if (!target) return s;
		assertCanManageListing(s, target);
		asAdmin = isAdminActor(s);
		if (!target.isDemo) {
			const activeBookings = s.bookings.filter((b) => b.listingId === id && !b.isTest && [
				"pending",
				"confirmed",
				"checked_in",
				"awaiting_stay_confirmation"
			].includes(b.status));
			if (activeBookings.length > 0) throw new Error(`Неможливо видалити об'єкт із активними бронюваннями (${activeBookings.length} шт.). Спочатку завершіть або скасуйте їх.`);
		}
		prevListing = target;
		removed = true;
		deletedListingIds.add(id);
		clearedDraft = s.draft?.listingId === id;
		const next = {
			...s,
			listings: s.listings.filter((l) => l.id !== id),
			favorites: s.favorites.filter((fid) => fid !== id),
			draft: clearedDraft ? null : s.draft
		};
		if (asAdmin) {
			auditEntry = makeAuditEntry(next, "Видалено об'єкт", target.title);
			return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
		}
		return next;
	});
	if (removed && canWriteSupabase()) return persistDeleteListing(id, { asAdmin }).then(() => {
		if (clearedDraft && authSession.uid) persistDraft(authSession.uid, null).catch(() => {});
		if (auditEntry && authSession.uid) persistAuditOnly(auditEntry, authSession.uid).catch(() => {});
	}).catch(async (err) => {
		deletedListingIds.delete(id);
		if (prevListing) setState((s) => ({
			...s,
			listings: s.listings.some((l) => l.id === id) ? s.listings : [prevListing, ...s.listings]
		}));
		reportAsyncError(err, "Не вдалося видалити об'єкт");
		await refreshFromSupabase();
		throw err;
	});
	return Promise.resolve();
};
var toggleBlockedDate = (id, date, reason) => {
	assertCommercialWriteAllowed();
	if (!isValidISODate(date)) throw new Error("Некоректний формат дати");
	let updated;
	setState((s) => {
		const target = s.listings.find((x) => x.id === id);
		if (!target) return s;
		assertCanManageListing(s, target);
		if (findBookedConflictsInDates(id, s.bookings, [date], { includeTest: Boolean(target.isTest) }).length > 0) throw new Error("Цю дату вже зайнято підтвердженим бронюванням — її не можна відкрити або перекрити вручну.");
		const cleanReason = (reason ?? "").trim();
		return patchListing(s, id, (l) => {
			const isCurrentlyBlocked = l.blockedDates.includes(date);
			const nextReasons = { ...l.blockedReasons ?? {} };
			if (isCurrentlyBlocked) delete nextReasons[date];
			else if (cleanReason) nextReasons[date] = cleanReason;
			updated = {
				...l,
				updatedAt: now(),
				blockedDates: isCurrentlyBlocked ? l.blockedDates.filter((d) => d !== date) : [...l.blockedDates, date].sort(),
				blockedReasons: nextReasons
			};
			return updated;
		});
	});
	if (canWriteSupabase() && updated) persistListing(updated, false).catch((err) => {
		reportAsyncError(err, "Не вдалося оновити календар");
		refreshFromSupabase();
	});
};
/**
* Bulk-blocks or bulk-unblocks an arbitrary set of dates (period, full month, multiple months,
* or partial reopening inside a closed month).
* Confirmed bookings are ALWAYS preserved and returned in `skippedBooked` so the owner sees a clear warning.
*/
function setBlockedDatesBatch(id, dates, action, reason) {
	assertCommercialWriteAllowed();
	const uniqueValidDates = Array.from(new Set(dates.filter((d) => isValidISODate(d)))).sort();
	if (uniqueValidDates.length === 0) return {
		changed: [],
		skippedBooked: []
	};
	let updated;
	let changed = [];
	let skippedBooked = [];
	setState((s) => {
		const target = s.listings.find((x) => x.id === id);
		if (!target) throw new Error("Об'єкт не знайдено");
		assertCanManageListing(s, target);
		const bookedConflicts = new Set(findBookedConflictsInDates(id, s.bookings, uniqueValidDates, { includeTest: Boolean(target.isTest) }));
		skippedBooked = uniqueValidDates.filter((d) => bookedConflicts.has(d));
		const eligible = uniqueValidDates.filter((d) => !bookedConflicts.has(d));
		if (eligible.length === 0) return s;
		const cleanReason = (reason ?? "").trim();
		return patchListing(s, id, (l) => {
			const blockedSet = new Set(l.blockedDates);
			const nextReasons = { ...l.blockedReasons ?? {} };
			const touched = [];
			if (action === "block") for (const d of eligible) {
				const prevReason = nextReasons[d] ?? "";
				if (!blockedSet.has(d) || cleanReason && prevReason !== cleanReason) touched.push(d);
				blockedSet.add(d);
				if (cleanReason) nextReasons[d] = cleanReason;
			}
			else for (const d of eligible) if (blockedSet.has(d)) {
				blockedSet.delete(d);
				delete nextReasons[d];
				touched.push(d);
			}
			changed = touched;
			if (touched.length === 0) return l;
			updated = {
				...l,
				updatedAt: now(),
				blockedDates: Array.from(blockedSet).sort(),
				blockedReasons: nextReasons
			};
			return updated;
		});
	});
	if (canWriteSupabase() && updated) persistListing(updated, false).catch((err) => {
		reportAsyncError(err, "Не вдалося оновити доступність календаря");
		refreshFromSupabase();
	});
	return {
		changed,
		skippedBooked
	};
}
/** Updates the listing's standard nightly price for future bookings without touching existing bookings. */
var setBasePrice = (id, price) => {
	assertCommercialWriteAllowed();
	const cleanPrice = Math.round(Number(price));
	if (!Number.isFinite(cleanPrice) || cleanPrice < 1) throw new Error("Ціна за ніч має бути додатною сумою");
	let updated;
	setState((s) => {
		const target = s.listings.find((x) => x.id === id);
		if (!target) return s;
		assertCanManageListing(s, target);
		return patchListing(s, id, (l) => {
			updated = {
				...l,
				updatedAt: now(),
				price: cleanPrice
			};
			return updated;
		});
	});
	if (canWriteSupabase() && updated) persistListing(updated, false).catch((err) => {
		reportAsyncError(err, "Не вдалося оновити стандартну ціну");
		refreshFromSupabase();
	});
};
var setSeasonal = (id, seasonal) => {
	assertCommercialWriteAllowed();
	let updated;
	setState((s) => {
		const target = s.listings.find((x) => x.id === id);
		if (!target) return s;
		assertCanManageListing(s, target);
		return patchListing(s, id, (l) => {
			updated = {
				...l,
				updatedAt: now(),
				seasonal
			};
			return updated;
		});
	});
	if (canWriteSupabase() && updated) persistListing(updated, false).catch((err) => {
		reportAsyncError(err, "Не вдалося зберегти сезонні ціни");
		refreshFromSupabase();
	});
};
/** Adds or updates a single-date (`from === to`) or period (`from <= to`) custom price rule. */
function upsertSeasonalPrice(id, entry) {
	assertCommercialWriteAllowed();
	if (!isValidISODate(entry.from) || !isValidISODate(entry.to) || entry.from > entry.to) throw new Error("Вкажіть коректну дату або період (початок не може бути пізніше кінця)");
	const cleanPrice = Math.round(Number(entry.price));
	if (!Number.isFinite(cleanPrice) || cleanPrice < 1) throw new Error("Ціна за ніч має бути додатною сумою");
	const cleanLabel = entry.label?.trim();
	const nextRule = {
		id: entry.id || uid("sp"),
		from: entry.from,
		to: entry.to,
		price: cleanPrice,
		...cleanLabel ? { label: cleanLabel } : {}
	};
	let updated;
	setState((s) => {
		const target = s.listings.find((x) => x.id === id);
		if (!target) throw new Error("Об'єкт не знайдено");
		assertCanManageListing(s, target);
		return patchListing(s, id, (l) => {
			const filtered = l.seasonal.filter((sp) => sp.id !== nextRule.id && !(sp.from === nextRule.from && sp.to === nextRule.to));
			updated = {
				...l,
				updatedAt: now(),
				seasonal: [...filtered, nextRule].sort((a, b) => a.from.localeCompare(b.from))
			};
			return updated;
		});
	});
	if (canWriteSupabase() && updated) persistListing(updated, false).catch((err) => {
		reportAsyncError(err, "Не вдалося зберегти ціну на обрані дати");
		refreshFromSupabase();
	});
	return nextRule;
}
var setMinNights = (id, minNights) => {
	assertCommercialWriteAllowed();
	const safeMin = Math.max(1, Math.min(90, Math.round(Number(minNights) || 1)));
	let updated;
	setState((s) => {
		const target = s.listings.find((x) => x.id === id);
		if (!target) return s;
		assertCanManageListing(s, target);
		return patchListing(s, id, (l) => {
			updated = {
				...l,
				updatedAt: now(),
				minNights: safeMin
			};
			return updated;
		});
	});
	if (canWriteSupabase() && updated) persistListing(updated, false).catch((err) => {
		reportAsyncError(err, "Не вдалося зберегти мінімальний термін");
		refreshFromSupabase();
	});
};
var sendThreadMessage = (threadId, text, sender) => {
	assertCommercialWriteAllowed();
	const clean = text.trim();
	if (!clean) return;
	let targetThread;
	let resolvedSender = sender ?? "host";
	setState((s) => {
		const me = currentUser(s);
		return {
			...s,
			threads: s.threads.map((t) => {
				if (t.id !== threadId) return t;
				const isGuestParty = Boolean(me && (t.travelerId === me.id || me.uid && t.travelerUid === me.uid));
				const isHostParty = Boolean(me && (t.hostId === me.id || me.uid && t.hostUid === me.uid));
				resolvedSender = sender ?? (isHostParty && !isGuestParty ? "host" : isGuestParty ? "guest" : "host");
				const nextMessages = [...t.messages, {
					from: resolvedSender,
					text: clean,
					at: now()
				}];
				targetThread = {
					...t,
					unread: resolvedSender === "guest",
					messages: nextMessages
				};
				return targetThread;
			})
		};
	});
	if (canWriteSupabase() && targetThread) persistThreadMessage(targetThread, resolvedSender, clean).catch((err) => {
		reportAsyncError(err, "Не вдалося надіслати повідомлення");
		refreshFromSupabase();
	});
};
var markThreadRead = (threadId) => {
	setState((s) => ({
		...s,
		threads: s.threads.map((t) => t.id === threadId ? {
			...t,
			unread: false
		} : t)
	}));
	if (canWriteSupabase()) persistThreadRead(threadId).catch(() => {});
};
function moderate(id, decision, note) {
	assertCommercialWriteAllowed({ adminOnly: true });
	let updated;
	let notice;
	let auditEntry;
	setState((s) => {
		const l = s.listings.find((x) => x.id === id);
		if (!l) return s;
		const d = DECISIONS[decision];
		if (d.needsReason && note.trim().length < 5) return s;
		const actor = currentUser(s)?.name ?? "Модератор";
		let next = patchListing(s, id, (x) => {
			updated = {
				...x,
				status: d.status,
				pausedBy: decision === "pause" ? "admin" : "",
				moderationNote: d.needsReason ? note : "",
				updatedAt: now(),
				history: [...x.history, {
					at: now(),
					actor,
					action: d.action,
					note
				}]
			};
			return updated;
		});
		notice = createNoticeRecord(l.hostId, l.hostUid ?? l.hostId, `${d.action}: «${l.title}»${note ? ` — ${note}` : ""}`);
		next = notify(next, l.hostId, notice.text, notice);
		auditEntry = makeAuditEntry(next, d.action, l.title);
		return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
	});
	if (canWriteSupabase() && updated) persistListing(updated, false, notice, auditEntry, authSession.uid ?? void 0).catch((err) => reportAsyncError(err, "Не вдалося зберегти рішення модерації"));
}
/**
* Safely deletes an erroneous or test booking as admin.
* Strictly protects completed stays, active stays (must cancel first), and real financial history.
*/
var adminDeleteBooking = (bookingId, reason = "") => {
	assertCommercialWriteAllowed({ adminOnly: true });
	let prevBooking;
	let removed = false;
	let auditEntry;
	const cleanReason = reason.trim();
	setState((s) => {
		const target = s.bookings.find((b) => b.id === bookingId);
		if (!target) throw new Error("Бронювання не знайдено");
		if (!target.isTest) {
			if (target.status === "completed" || target.status === "early_checkout") throw new Error("Завершені реальні проживання не можна видаляти, щоб не порушити фінансову історію та комісійний облік.");
			if (target.status === "confirmed" || target.status === "checked_in" || target.status === "awaiting_stay_confirmation") throw new Error("Активне бронювання спочатку потрібно скасувати (щоб звільнити дати та повідомити сторони), і лише потім за потреби видалити як помилкове.");
			if (s.payments.some((p) => p.bookingId === bookingId && !p.isTest && p.status === "success")) throw new Error("Неможливо видалити бронювання з підтвердженою онлайн-оплатою. Зберігайте фінансову історію.");
			if ((s.commissionEntries ?? []).some((c) => c.bookingId === bookingId && !c.isTest && (c.paidAmount > 0 || c.commissionAmount > 0))) throw new Error("Неможливо видалити бронювання із нарахованою або оплаченою комісією платформи.");
		}
		prevBooking = target;
		removed = true;
		const next = {
			...s,
			bookings: s.bookings.filter((b) => b.id !== bookingId),
			commissionEntries: (s.commissionEntries ?? []).filter((c) => c.bookingId !== bookingId || !target.isTest && c.paidAmount > 0)
		};
		auditEntry = makeAuditEntry(next, target.isTest ? "Видалено тестове бронювання" : "Видалено помилкове бронювання", `${bookingId}${cleanReason ? ` — ${cleanReason}` : ""}`);
		return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
	});
	if (removed) {
		bookingLocks = bookingLocks.filter((lk) => lk.bookingId !== bookingId);
		emitLocks();
	}
	if (removed && canWriteSupabase()) return persistAdminDeleteBooking(bookingId, auditEntry, authSession.uid ?? void 0).catch(async (err) => {
		if (prevBooking) setState((s) => ({
			...s,
			bookings: s.bookings.some((b) => b.id === bookingId) ? s.bookings : [prevBooking, ...s.bookings]
		}));
		reportAsyncError(err, "Не вдалося видалити бронювання");
		await refreshFromSupabase();
		throw err;
	});
	return Promise.resolve();
};
/**
* Safely deletes a test or erroneous user account as admin.
* Strictly blocks deleting admins, current user, or users with real listings/bookings/financial history.
*/
var adminDeleteUser = (userId, reason = "") => {
	assertCommercialWriteAllowed({ adminOnly: true });
	let prevUser;
	let removed = false;
	let auditEntry;
	const cleanReason = reason.trim();
	setState((s) => {
		const target = s.users.find((u) => u.id === userId || u.uid === userId);
		if (!target) throw new Error("Користувача не знайдено");
		const me = currentUser(s);
		if (target.role === "admin" || target.id === me?.id || authSession.uid && (target.id === authSession.uid || target.uid === authSession.uid)) throw new Error("Неможливо видалити обліковий запис адміністратора або поточний активний акаунт.");
		const uidMatch = target.uid ?? target.id;
		const realListingsCount = s.listings.filter((l) => !l.isDemo && !l.isTest && !isListingDeleted(l) && (l.hostId === target.id || l.hostUid === uidMatch)).length;
		if (realListingsCount > 0) throw new Error(`Неможливо видалити акаунт: у користувача є реальні об'єкти (${realListingsCount} шт.). Спочатку видаліть об'єкти або заблокуйте користувача.`);
		const realBookingsCount = s.bookings.filter((b) => !b.isTest && (b.travelerId === target.id || b.travelerUid === uidMatch || b.hostId === target.id || b.hostUid === uidMatch)).length;
		if (realBookingsCount > 0) throw new Error(`Неможливо видалити акаунт: у користувача є пов'язані реальні бронювання (${realBookingsCount} шт.). Для обмеження доступу використайте «Блокувати».`);
		const realCommissionsCount = (s.commissionEntries ?? []).filter((c) => !c.isTest && (c.hostId === target.id || c.hostUid === uidMatch)).length;
		if (realCommissionsCount > 0) throw new Error(`Неможливо видалити акаунт: є пов'язані комісійні нарахування (${realCommissionsCount} шт.). Використайте «Блокувати».`);
		prevUser = target;
		removed = true;
		const next = {
			...s,
			users: s.users.filter((u) => u.id !== target.id),
			notifications: s.notifications.filter((n) => n.userId !== target.id && n.userUid !== uidMatch)
		};
		auditEntry = makeAuditEntry(next, "Видалено обліковий запис користувача", `${target.name} (${target.email})${cleanReason ? ` — ${cleanReason}` : ""}`);
		return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
	});
	if (removed && prevUser && canWriteSupabase()) {
		const deletedSnapshot = prevUser;
		return persistAdminDeleteUser(deletedSnapshot.id, auditEntry, authSession.uid ?? void 0).catch(async (err) => {
			setState((s) => ({
				...s,
				users: s.users.some((u) => u.id === deletedSnapshot.id) ? s.users : [deletedSnapshot, ...s.users]
			}));
			reportAsyncError(err, "Не вдалося видалити користувача");
			await refreshFromSupabase();
			throw err;
		});
	}
	return Promise.resolve();
};
var setUserStatus = (id, status, reason) => {
	assertCommercialWriteAllowed({ adminOnly: true });
	let activity;
	let auditEntry;
	setState((s) => {
		const u = s.users.find((x) => x.id === id);
		if (!u) return s;
		const text = status === "blocked" ? `Доступ заблоковано: ${reason}` : "Доступ відновлено";
		activity = [{
			at: now(),
			text
		}, ...u.activity];
		const next = {
			...s,
			users: s.users.map((x) => x.id === id ? {
				...x,
				status,
				activity: activity ?? x.activity
			} : x)
		};
		auditEntry = makeAuditEntry(next, status === "blocked" ? "Заблоковано користувача" : "Відновлено доступ користувача", u.name);
		return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
	});
	if (canWriteSupabase() && activity) {
		persistUserFields(id, {
			status,
			activity
		}).catch((err) => reportAsyncError(err, "Не вдалося змінити статус користувача"));
		if (auditEntry && authSession.uid) persistAuditOnly(auditEntry, authSession.uid).catch(() => {});
	}
};
var replyTicket = (id, text) => {
	assertCommercialWriteAllowed({ adminOnly: true });
	let nextPatch;
	let auditEntry;
	setState((s) => {
		const next = {
			...s,
			tickets: s.tickets.map((t) => {
				if (t.id !== id) return t;
				const status = t.status === "open" ? "in_progress" : t.status;
				const updatedAt = now();
				const messages = [...t.messages, {
					from: "support",
					text,
					at: updatedAt
				}];
				nextPatch = {
					status,
					updatedAt,
					messages
				};
				return {
					...t,
					status,
					updatedAt,
					messages
				};
			})
		};
		auditEntry = makeAuditEntry(next, "Відповідь на звернення", id);
		return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
	});
	if (canWriteSupabase() && nextPatch) persistTicketPatch(id, nextPatch, auditEntry, authSession.uid ?? void 0).catch((err) => {
		reportAsyncError(err, "Не вдалося відповісти на звернення");
		refreshFromSupabase();
	});
};
var setTicketStatus = (id, status) => {
	assertCommercialWriteAllowed({ adminOnly: true });
	let updatedAt = now();
	let auditEntry;
	setState((s) => {
		updatedAt = now();
		const next = {
			...s,
			tickets: s.tickets.map((t) => t.id === id ? {
				...t,
				status,
				updatedAt
			} : t)
		};
		auditEntry = makeAuditEntry(next, `Статус звернення: ${status === "resolved" ? "вирішено" : status === "open" ? "відкрито" : "в роботі"}`, id);
		return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
	});
	if (canWriteSupabase()) persistTicketPatch(id, {
		status,
		updatedAt
	}, auditEntry, authSession.uid ?? void 0).catch((err) => {
		reportAsyncError(err, "Не вдалося змінити статус звернення");
		refreshFromSupabase();
	});
};
var toggleCategory = (id, label) => {
	assertCommercialWriteAllowed({ adminOnly: true });
	let snapshot;
	let auditEntry;
	setState((s) => {
		const off = s.disabledCategories.includes(id);
		const nextDisabled = off ? s.disabledCategories.filter((c) => c !== id) : [...s.disabledCategories, id];
		const next = {
			...s,
			disabledCategories: nextDisabled
		};
		snapshot = next;
		auditEntry = makeAuditEntry(next, off ? "Увімкнено категорію" : "Вимкнено категорію", label);
		return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
	});
	if (canWriteSupabase() && snapshot) persistPlatformSettings(snapshot.settings, snapshot.disabledCategories, snapshot.regions, snapshot.legalDocs, auditEntry, authSession.uid ?? void 0).catch((err) => {
		reportAsyncError(err, "Не вдалося оновити категорії");
		refreshFromSupabase();
	});
};
var toggleRegion = (id) => {
	assertCommercialWriteAllowed({ adminOnly: true });
	let snapshot;
	let auditEntry;
	setState((s) => {
		const r = s.regions.find((x) => x.id === id);
		if (!r) return s;
		const updatedRegion = {
			...r,
			enabled: !r.enabled
		};
		const next = {
			...s,
			regions: s.regions.map((x) => x.id === id ? updatedRegion : x)
		};
		snapshot = next;
		auditEntry = makeAuditEntry(next, r.enabled ? "Вимкнено область" : "Увімкнено область", r.name);
		return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
	});
	if (canWriteSupabase() && snapshot) persistPlatformSettings(snapshot.settings, snapshot.disabledCategories, snapshot.regions, snapshot.legalDocs, auditEntry, authSession.uid ?? void 0).catch((err) => {
		reportAsyncError(err, "Не вдалося оновити область");
		refreshFromSupabase();
	});
};
var updateSettings = (patch, reason = "") => {
	assertCommercialWriteAllowed({ adminOnly: true });
	if (patch.commissionPct !== void 0) {
		const pct = Number(patch.commissionPct);
		if (!Number.isFinite(pct) || pct < 0 || pct > 50) throw new Error("Глобальна ставка комісії повинна бути в межах від 0% до 50%");
		patch = {
			...patch,
			commissionPct: Math.round(pct * 100) / 100
		};
	}
	if (patch.commissionDueDays !== void 0) {
		const due = Math.round(Number(patch.commissionDueDays));
		if (!Number.isFinite(due) || due < 1 || due > 60) throw new Error("Термін сплати комісії повинен бути від 1 до 60 днів");
		patch = {
			...patch,
			commissionDueDays: due
		};
	}
	if (patch.overdueRestrictionDays !== void 0) {
		const over = Math.round(Number(patch.overdueRestrictionDays));
		if (!Number.isFinite(over) || over < 1 || over > 90) throw new Error("Термін обмеження нових бронювань повинен бути від 1 до 90 днів");
		patch = {
			...patch,
			overdueRestrictionDays: over
		};
	}
	if (patch.operatorBankCard !== void 0) {
		const cleanDigits = patch.operatorBankCard.replace(/[\s-]+/g, "");
		if (cleanDigits && !/^\d{16}$/.test(cleanDigits)) throw new Error("Номер картки отримувача повинен містити рівно 16 цифр.");
		patch = {
			...patch,
			operatorBankCard: cleanDigits ? cleanDigits.replace(/(\d{4})(?=\d)/g, "$1 ") : ""
		};
	}
	if (patch.operatorCardHolder !== void 0) patch = {
		...patch,
		operatorCardHolder: patch.operatorCardHolder.trim()
	};
	if (patch.operatorPaymentChannels !== void 0) {
		const validChannels = patch.operatorPaymentChannels.filter((ch) => ch === "bank_transfer" || ch === "card_transfer" || ch === "hosted_link");
		patch = {
			...patch,
			operatorPaymentChannels: validChannels.length > 0 ? validChannels : ["bank_transfer"]
		};
	}
	if (patch.operatorActivePaymentMethod !== void 0) {
		const allowed = patch.operatorActivePaymentMethod === "bank_transfer" || patch.operatorActivePaymentMethod === "card_transfer" || patch.operatorActivePaymentMethod === "both" ? patch.operatorActivePaymentMethod : "both";
		patch = {
			...patch,
			operatorActivePaymentMethod: allowed
		};
	}
	if (patch.operatorPaymentNote !== void 0) patch = {
		...patch,
		operatorPaymentNote: patch.operatorPaymentNote.trim().slice(0, 600)
	};
	let snapshot;
	let auditEntry;
	const rateChanges = [];
	setState((s) => {
		const actor = currentUser(s)?.name ?? "Адміністратор";
		const ts = now();
		const sanitizedPatch = {
			...patch,
			livePaymentsEnabled: false
		};
		const nextSettings = {
			...s.settings,
			...sanitizedPatch
		};
		if (typeof sanitizedPatch.commissionPct === "number" && sanitizedPatch.commissionPct !== s.settings.commissionPct) rateChanges.push({
			id: uid("crh"),
			scope: "global",
			targetLabel: "Глобальна ставка платформи",
			oldPct: s.settings.commissionPct,
			newPct: sanitizedPatch.commissionPct,
			reason: reason.trim() || "Оновлено глобальну ставку комісії (для майбутніх бронювань)",
			changedBy: actor,
			...authSession.uid ? { changedByUid: authSession.uid } : {},
			changedAt: ts
		});
		if (sanitizedPatch.categoryCommissions) {
			const prevMap = s.settings.categoryCommissions ?? {};
			const nextMap = sanitizedPatch.categoryCommissions;
			const allCats = /* @__PURE__ */ new Set([...Object.keys(prevMap), ...Object.keys(nextMap)]);
			for (const cat of allCats) {
				const oldVal = typeof prevMap[cat] === "number" ? prevMap[cat] : null;
				const newVal = typeof nextMap[cat] === "number" ? nextMap[cat] : null;
				if (oldVal !== newVal) rateChanges.push({
					id: uid("crh"),
					scope: "category",
					targetId: cat,
					targetLabel: `Категорія: ${cat}`,
					oldPct: oldVal,
					newPct: newVal,
					reason: reason.trim() || "Оновлено ставку комісії категорії (для майбутніх бронювань)",
					changedBy: actor,
					...authSession.uid ? { changedByUid: authSession.uid } : {},
					changedAt: ts
				});
			}
		}
		const next = {
			...s,
			settings: nextSettings,
			commissionRateHistory: [...rateChanges, ...s.commissionRateHistory ?? []]
		};
		snapshot = next;
		auditEntry = makeAuditEntry(next, "Змінено налаштування платформи", Object.keys(sanitizedPatch).join(", "));
		return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
	});
	if (canWriteSupabase() && snapshot) {
		persistPlatformSettings(snapshot.settings, snapshot.disabledCategories, snapshot.regions, snapshot.legalDocs, auditEntry, authSession.uid ?? void 0).catch((err) => {
			reportAsyncError(err, "Не вдалося зберегти налаштування");
			refreshFromSupabase();
		});
		for (const rc of rateChanges) persistCommissionRateChange(rc).catch(() => {});
	}
};
var updateListingCommissionOverride = (listingId, commissionOverridePct, reason = "") => {
	assertCommercialWriteAllowed({ adminOnly: true });
	if (commissionOverridePct !== null && (!Number.isFinite(commissionOverridePct) || commissionOverridePct < 0 || commissionOverridePct > 50)) throw new Error("Індивідуальна комісія об'єкта повинна бути від 0% до 50%");
	const normalized = commissionOverridePct === null ? null : Math.round(commissionOverridePct * 100) / 100;
	let updated;
	let auditEntry;
	let rateChange;
	setState((s) => {
		const l = s.listings.find((x) => x.id === listingId);
		if (!l) return s;
		const actor = currentUser(s)?.name ?? "Адміністратор";
		const ts = now();
		const oldVal = typeof l.commissionOverridePct === "number" ? l.commissionOverridePct : null;
		if (oldVal !== normalized) rateChange = {
			id: uid("crh"),
			scope: "listing",
			targetId: listingId,
			targetLabel: `Об'єкт: ${l.title}`,
			oldPct: oldVal,
			newPct: normalized,
			reason: reason.trim() || (normalized === null ? "Скинуто індивідуальну комісію об'єкта" : `Встановлено індивідуальну комісію ${normalized}% (лише майбутні бронювання)`),
			changedBy: actor,
			...authSession.uid ? { changedByUid: authSession.uid } : {},
			changedAt: ts
		};
		let next = patchListing(s, listingId, (x) => {
			updated = {
				...x,
				commissionOverridePct: normalized,
				updatedAt: ts,
				history: [...x.history, {
					at: ts,
					actor,
					action: normalized === null ? "Скинуто індивідуальну комісію об'єкта" : `Встановлено індивідуальну комісію ${normalized}%`,
					note: reason.trim()
				}]
			};
			return updated;
		});
		if (rateChange) next = {
			...next,
			commissionRateHistory: [rateChange, ...next.commissionRateHistory ?? []]
		};
		auditEntry = makeAuditEntry(next, normalized === null ? "Скинуто індивідуальну комісію" : `Індивідуальна комісія ${normalized}%`, l.title);
		return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
	});
	if (canWriteSupabase() && updated) {
		persistListing(updated, false, void 0, auditEntry, authSession.uid ?? void 0).catch((err) => {
			reportAsyncError(err, "Не вдалося зберегти комісію об'єкта");
			refreshFromSupabase();
		});
		if (rateChange) persistCommissionRateChange(rateChange).catch(() => {});
	}
};
var saveHostPayoutSettings = (settings) => {
	assertVerifiedSession();
	const validationError = validatePayoutRequisites({
		method: settings.method,
		destination: settings.destination,
		recipientName: settings.recipientName,
		...settings.okpo ? { okpo: settings.okpo } : {}
	});
	if (validationError) throw new Error(validationError);
	const normalized = {
		method: settings.method,
		destination: settings.destination.replace(/\s+/g, "").toUpperCase(),
		...settings.okpo?.trim() ? { okpo: settings.okpo.trim() } : {},
		recipientName: settings.recipientName.trim(),
		payoutSchedule: settings.payoutSchedule ?? "manual",
		updatedAt: now()
	};
	let targetUid = "";
	setState((s) => {
		const me = currentUser(s);
		if (!me) throw new Error("Увійдіть у кабінет власника");
		targetUid = me.uid ?? me.id;
		return {
			...s,
			users: s.users.map((u) => u.id === me.id ? {
				...u,
				payoutSettings: normalized,
				lastActive: now()
			} : u)
		};
	});
	if (targetUid && canWriteSupabase(false)) persistUserFields(targetUid, {
		payoutSettings: normalized,
		lastActive: now()
	}).catch((err) => {
		reportAsyncError(err, "Не вдалося зберегти реквізити для виплат");
		refreshFromSupabase();
	});
};
async function cancelBookingWithPolicyRefund(bookingId, initiator, reason = "", opts) {
	assertCommercialWriteAllowed();
	const s = getState();
	const b = s.bookings.find((x) => x.id === bookingId);
	if (!b) throw new Error("Бронювання не знайдено");
	const cancellation = s.listings.find((l) => l.id === b.listingId)?.cancellation ?? "moderate";
	const wasPaid = b.paymentStatus === "paid" || b.paymentStatus === "partial_refund" || s.payments.some((p) => p.bookingId === bookingId && p.type === "payment" && p.status === "success");
	const alreadyRefunded = Math.max(0, b.refundAmount ?? 0);
	const remainingRefundable = Math.max(0, b.total - alreadyRefunded);
	const localQuote = calcRefundQuote(b.total, cancellation, b.from, void 0, initiator);
	let refundDelta = wasPaid ? opts?.requestedRefundAmount !== void 0 ? Math.round(opts.requestedRefundAmount) : Math.min(remainingRefundable, localQuote.refundAmount) : 0;
	if (wasPaid && opts?.requestedRefundAmount !== void 0) {
		if (!Number.isFinite(refundDelta) || refundDelta <= 0 || refundDelta > remainingRefundable) throw new Error(`Сума повернення повинна бути від 1 до ${remainingRefundable} ${b.currency ?? "UAH"}`);
	}
	let refundPercent = wasPaid && b.total > 0 ? Math.round(refundDelta / b.total * 100) : 0;
	let refundReason = wasPaid ? reason.trim() || localQuote.reason : "Бронювання скасовано до оплати.";
	let refundRef = wasPaid && refundDelta > 0 ? `RF-${bookingId}-${Date.now().toString(36)}` : "";
	let refundLedgerStatus = "success";
	if (wasPaid && refundDelta > 0 && !isTestEnvironment()) {
		const serverRefund = await requestServerRefund({
			bookingId,
			...b.paymentOrderId ? { orderId: b.paymentOrderId } : {},
			total: b.total,
			cancellation,
			checkInDate: b.from,
			initiator,
			reason,
			...opts?.requestedRefundAmount !== void 0 ? { requestedRefundAmount: refundDelta } : {},
			...opts?.refundIdempotencyKey ? { refundIdempotencyKey: opts.refundIdempotencyKey } : {}
		});
		if (serverRefund) {
			refundDelta = serverRefund.refundAmount;
			refundPercent = serverRefund.refundPercent;
			refundReason = serverRefund.reason;
			refundRef = serverRefund.refundRef;
			refundLedgerStatus = serverRefund.refundStatus === "refunded" ? "success" : "pending";
		}
	}
	const nextRefundTotal = Math.min(b.total, alreadyRefunded + refundDelta);
	const isFullRefund = wasPaid && nextRefundTotal >= b.total;
	const isPartialRefund = wasPaid && nextRefundTotal > 0 && nextRefundTotal < b.total;
	bookingLocks = bookingLocks.filter((lk) => lk.bookingId !== bookingId);
	emitLocks();
	const travelerName = s.users.find((u) => u.id === b.travelerId || b.travelerUid && u.uid === b.travelerUid)?.name ?? "Гість";
	const refundPaymentId = alreadyRefunded === 0 ? `R-${bookingId}` : `R-${bookingId}-${Date.now().toString(36)}`;
	let createdRefundPayment;
	let updatedBookingSnap;
	setState((prev) => {
		const current = prev.bookings.find((x) => x.id === bookingId);
		if (!current) return prev;
		const retainedGross = Math.max(0, current.total - nextRefundTotal);
		const commPct = typeof current.commissionPct === "number" ? current.commissionPct : current.total > 0 ? Math.round(current.commission / current.total * 100) : prev.settings.commissionPct;
		const retained = calcFinancialBreakdown(retainedGross, commPct, resolveProviderFeePct(prev.settings));
		const nextPaymentStatus = isFullRefund ? "refunded" : isPartialRefund ? "partial_refund" : current.paymentStatus;
		updatedBookingSnap = {
			...current,
			status: "cancelled",
			...nextPaymentStatus ? { paymentStatus: nextPaymentStatus } : {},
			refundAmount: nextRefundTotal,
			...refundRef ? { refundRef } : {},
			...refundReason ? { refundReason } : {}
		};
		let nextPayments = prev.payments;
		if (wasPaid && refundDelta > 0) {
			createdRefundPayment = {
				id: refundPaymentId,
				bookingId,
				type: "refund",
				amount: refundDelta,
				status: refundLedgerStatus,
				at: now(),
				party: travelerName,
				travelerUid: current.travelerUid ?? current.travelerId,
				hostUid: current.hostUid ?? current.hostId,
				...current.paymentOrderId ? { orderId: current.paymentOrderId } : {},
				...current.paymentProvider ? { provider: current.paymentProvider } : {},
				...current.paymentMode ? { mode: current.paymentMode } : {},
				...refundRef ? { transferRef: refundRef } : {},
				currency: current.currency ?? "UAH"
			};
			if (isFullRefund) nextPayments = [createdRefundPayment, ...prev.payments.filter((p) => !(p.bookingId === bookingId && (p.type === "payout" || p.type === "commission")))];
			else nextPayments = [createdRefundPayment, ...prev.payments.map((p) => {
				if (p.bookingId !== bookingId) return p;
				if (p.type === "commission") return {
					...p,
					amount: retained.commission
				};
				if (p.type === "payout") return {
					...p,
					amount: retained.payout
				};
				return p;
			})];
		}
		return {
			...prev,
			bookings: prev.bookings.map((x) => x.id === bookingId ? updatedBookingSnap : x),
			payments: nextPayments
		};
	});
	if (canWriteSupabase()) if (wasPaid && createdRefundPayment && updatedBookingSnap) persistBookingRefundUpdate({
		booking: updatedBookingSnap,
		nextBookingStatus: "cancelled",
		nextPaymentStatus: isFullRefund ? "refunded" : "partial_refund",
		cumulativeRefunded: nextRefundTotal,
		refundRef,
		refundReason
	}).catch((err) => {
		reportAsyncError(err, "Не вдалося зберегти повернення у Supabase");
		refreshFromSupabase();
	});
	else persistBookingStatus(b, "cancelled", travelerName, void 0, authSession.uid ?? void 0).catch((err) => {
		reportAsyncError(err, "Не вдалося скасувати бронювання");
		refreshFromSupabase();
	});
	const traveler = s.users.find((u) => u.id === b.travelerId || u.uid === b.travelerUid);
	const host = s.users.find((u) => u.id === b.hostId || u.uid === b.hostUid);
	emitCommercialNotification({
		userId: b.travelerId,
		userUid: b.travelerUid ?? b.travelerId,
		role: "traveler",
		event: "booking_cancelled",
		title: `Бронювання ${bookingId} скасовано`,
		body: wasPaid ? `${refundReason} Сума повернення: ${refundDelta} ${b.currency ?? "UAH"} (${refundPercent}%).` : "Бронювання скасовано.",
		emailTo: traveler?.email,
		link: "/account/bookings"
	});
	emitCommercialNotification({
		userId: b.hostId,
		userUid: b.hostUid ?? b.hostId,
		role: "host",
		event: "booking_cancelled",
		title: `Скасовано бронювання ${bookingId}`,
		body: reason ? `Причина: ${reason}` : refundReason,
		emailTo: host?.email,
		link: "/host/bookings"
	});
	return {
		refundAmount: refundDelta,
		refundPercent,
		reason: refundReason,
		refundRef
	};
}
function normalizeBookingDeepLink(link, role, bookingId) {
	if (!bookingId) return link;
	if (!link) return buildBookingDeepLink(role, bookingId);
	if (link.includes("booking=")) return link;
	return `${link}${link.includes("?") ? "&" : "?"}booking=${encodeURIComponent(bookingId)}`;
}
async function emitCommercialNotification(input) {
	if (input.dedupeKey) {
		const existing = (getState().notifications ?? []).find((n) => n.dedupeKey === input.dedupeKey && n.role === input.role && (n.userId === input.userId || input.userUid && n.userUid === input.userUid));
		if (existing) return existing;
	}
	const deepLink = normalizeBookingDeepLink(input.link, input.role, input.bookingId);
	let emailStatus = "not_applicable";
	if (input.emailTo && input.emailTo.includes("@") && !isTestEnvironment()) emailStatus = (await dispatchEmailNotification({
		to: input.emailTo,
		subject: `[ROVVELA] ${input.title}`,
		text: input.body,
		event: input.event
	})).emailStatus;
	else if (input.emailTo && input.emailTo.includes("@")) emailStatus = "queued_unconfigured";
	let pushStatus = "not_applicable";
	if (!isTestEnvironment()) {
		pushStatus = (await dispatchPushNotification({
			targetUserId: input.userId,
			targetUserUid: input.userUid,
			title: input.title,
			body: input.body,
			url: deepLink ?? buildBookingDeepLink(input.role, input.bookingId ?? ""),
			...input.dedupeKey ? { tag: input.dedupeKey } : {},
			...input.bookingId ? { bookingId: input.bookingId } : {}
		})).pushStatus;
		const activeUser = currentUser(getState());
		if (activeUser && (activeUser.id === input.userId || activeUser.uid && activeUser.uid === input.userUid) && pushStatus !== "sent") {
			if (await showBrowserNotification(input.title, input.body, deepLink ?? "/account/notifications", input.dedupeKey)) pushStatus = "browser_shown";
		}
	}
	const notif = {
		id: uid("ntf"),
		userId: input.userId,
		userUid: input.userUid,
		role: input.role,
		event: input.event,
		title: input.title,
		body: input.body,
		channel: emailStatus === "sent" ? "email" : "in_app",
		emailStatus,
		pushStatus,
		...input.dedupeKey ? { dedupeKey: input.dedupeKey } : {},
		...input.emailTo ? { emailTo: input.emailTo } : {},
		read: false,
		createdAt: now(),
		...deepLink ? { link: deepLink } : {},
		...input.bookingId ? { bookingId: input.bookingId } : {}
	};
	let added = false;
	setState((s) => {
		if (input.dedupeKey && (s.notifications ?? []).some((n) => n.dedupeKey === input.dedupeKey && n.role === input.role && (n.userId === input.userId || input.userUid && n.userUid === input.userUid))) return s;
		added = true;
		return {
			...s,
			notifications: [notif, ...s.notifications ?? []].slice(0, 200)
		};
	});
	if (added && canWriteSupabase()) persistAppNotification(notif);
	return notif;
}
function markSingleNotificationRead(notificationId) {
	let changed = false;
	setState((s) => {
		const nextNotifications = (s.notifications ?? []).map((n) => {
			if (n.id === notificationId && !n.read) {
				changed = true;
				return {
					...n,
					read: true
				};
			}
			return n;
		});
		const nextNotices = (s.notices ?? []).map((n) => {
			if (n.id === notificationId && !n.read) {
				changed = true;
				return {
					...n,
					read: true
				};
			}
			return n;
		});
		return changed ? {
			...s,
			notifications: nextNotifications,
			notices: nextNotices
		} : s;
	});
	if (canWriteSupabase() && changed) persistNotificationsRead([notificationId]).catch(() => {});
}
function markAppNotificationsRead(userId) {
	const ids = [];
	setState((s) => {
		const me = currentUser(s);
		const next = (s.notifications ?? []).map((n) => {
			const match = n.userId === userId || n.userUid === userId || me && (n.userUid === me.uid || n.userUid === me.id || n.userId === me.id);
			if (match && !n.read) ids.push(n.id);
			return match ? {
				...n,
				read: true
			} : n;
		});
		return {
			...s,
			notifications: next
		};
	});
	if (canWriteSupabase() && ids.length) persistNotificationsRead(ids).catch(() => {});
}
function acceptLegalDocuments(version = "2.1", options) {
	assertVerifiedSession();
	const ts = now();
	let targetId = "";
	const createdConsents = [];
	const consentType = options?.consentType ?? "mandatory_registration";
	setState((s) => {
		const me = currentUser(s);
		if (!me) return s;
		targetId = me.uid ?? me.id;
		const docs = getLegalDocList(s.legalDocs);
		for (const slug of MANDATORY_REGISTRATION_SLUGS) {
			const doc = docs.find((d) => d.slug === slug);
			createdConsents.push({
				id: uid("cns"),
				userId: me.id,
				userUid: targetId,
				userEmail: me.email,
				userName: me.name,
				documentSlug: slug,
				documentTitle: doc?.title ?? slug,
				documentVersion: doc?.version ?? version,
				consentType,
				accepted: true,
				...doc?.effectiveDate ? { effectiveDate: doc.effectiveDate } : {},
				acceptedAt: ts
			});
		}
		if (typeof options?.marketingConsent === "boolean") createdConsents.push({
			id: uid("cns"),
			userId: me.id,
			userUid: targetId,
			userEmail: me.email,
			userName: me.name,
			documentSlug: "marketing",
			documentTitle: "Опціональна згода на маркетингові та сервісні новини",
			documentVersion: version,
			consentType: "optional_marketing",
			accepted: options.marketingConsent,
			acceptedAt: ts
		});
		return {
			...s,
			users: s.users.map((u) => u.id === me.id ? {
				...u,
				legalAcceptedAt: ts,
				legalVersion: version,
				...typeof options?.marketingConsent === "boolean" ? {
					marketingConsent: options.marketingConsent,
					marketingConsentUpdatedAt: ts
				} : {}
			} : u),
			legalConsents: [...createdConsents, ...s.legalConsents ?? []]
		};
	});
	if (targetId && canWriteSupabase(false)) {
		persistUserFields(targetId, {
			legalAcceptedAt: ts,
			legalVersion: version,
			...typeof options?.marketingConsent === "boolean" ? {
				marketingConsent: options.marketingConsent,
				marketingConsentUpdatedAt: ts
			} : {}
		}).catch(() => {});
		if (createdConsents.length) persistUserLegalConsents(createdConsents).catch(() => {});
	}
}
function acceptHostLegalAgreement(version = "3.1") {
	assertVerifiedSession();
	const ts = now();
	let targetId = "";
	let shouldUpgradeRoleToHost = false;
	const createdConsents = [];
	setState((s) => {
		const me = currentUser(s);
		if (!me) return s;
		targetId = me.id;
		const isAdminAccount = authSession.isAdmin || me.role === "admin";
		shouldUpgradeRoleToHost = !isAdminAccount && me.role === "traveler";
		const docs = getLegalDocList(s.legalDocs);
		for (const slug of MANDATORY_HOST_SLUGS) {
			const doc = docs.find((d) => d.slug === slug);
			createdConsents.push({
				id: uid("cns"),
				userId: me.id,
				userUid: me.uid ?? me.id,
				userEmail: me.email,
				userName: me.name,
				documentSlug: slug,
				documentTitle: doc?.title ?? slug,
				documentVersion: doc?.version ?? version,
				consentType: "mandatory_host",
				accepted: true,
				...doc?.effectiveDate ? { effectiveDate: doc.effectiveDate } : {},
				acceptedAt: ts
			});
		}
		return {
			...s,
			users: s.users.map((u) => u.id === me.id ? {
				...u,
				role: isAdminAccount ? "admin" : "host",
				canHost: true,
				hostTermsAcceptedAt: ts,
				hostTermsVersion: version
			} : u),
			legalConsents: [...createdConsents, ...s.legalConsents ?? []]
		};
	});
	if (targetId) {
		authSession = {
			...authSession,
			canHost: true,
			accountRole: authSession.isAdmin ? "admin" : "host"
		};
		emitAuth();
	}
	if (targetId && canWriteSupabase(false)) {
		persistUserFields(targetId, {
			...shouldUpgradeRoleToHost ? { role: "host" } : {},
			canHost: true,
			hostTermsAcceptedAt: ts,
			hostTermsVersion: version
		}).catch(() => {});
		if (createdConsents.length) persistUserLegalConsents(createdConsents).catch(() => {});
	}
}
function updateLegalDocument(slug, patch) {
	assertCommercialWriteAllowed({ adminOnly: true });
	let savedDoc;
	let versionEntry;
	let snapshot;
	let auditEntry;
	let notifyTargets = [];
	setState((s) => {
		const actor = currentUser(s)?.name ?? "Адміністратор";
		const baseDocs = getLegalDocList(s.legalDocs);
		const ts = now();
		const nextDocs = baseDocs.map((d) => {
			if (d.slug !== slug) return d;
			savedDoc = {
				...d,
				title: patch.title.trim() || d.title,
				summary: patch.summary.trim(),
				content: patch.content.trim(),
				version: patch.version.trim() || d.version,
				effectiveDate: (patch.effectiveDate ?? d.effectiveDate ?? ts.slice(0, 10)).trim(),
				isMandatory: patch.isMandatory ?? d.isMandatory ?? true,
				requiresLawyerReview: typeof patch.requiresLawyerReview === "boolean" ? patch.requiresLawyerReview : d.requiresLawyerReview,
				updatedAt: ts,
				updatedBy: actor
			};
			return savedDoc;
		});
		if (!savedDoc) return s;
		versionEntry = {
			id: uid("ldv"),
			slug: savedDoc.slug,
			title: savedDoc.title,
			version: savedDoc.version,
			effectiveDate: savedDoc.effectiveDate ?? ts.slice(0, 10),
			summary: savedDoc.summary,
			content: savedDoc.content,
			isMandatory: savedDoc.isMandatory !== false,
			requiresLawyerReview: savedDoc.requiresLawyerReview,
			audience: savedDoc.audience ?? "all",
			publishedAt: ts,
			publishedBy: actor
		};
		if (patch.notifyUsersOnUpdate && savedDoc.isMandatory !== false) notifyTargets = s.users.filter((u) => u.status === "active" && !u.email.endsWith(".example"));
		const nextState = {
			...s,
			legalDocs: nextDocs,
			legalDocVersions: [versionEntry, ...s.legalDocVersions ?? []]
		};
		snapshot = nextState;
		auditEntry = makeAuditEntry(s, `Оновлено юридичний документ (${savedDoc.version})`, savedDoc.title);
		return audit(nextState, auditEntry.action, auditEntry.target, "success", auditEntry);
	});
	if (canWriteSupabase() && savedDoc && snapshot) {
		persistPlatformSettings(snapshot.settings, snapshot.disabledCategories, snapshot.regions, snapshot.legalDocs, auditEntry, authSession.uid ?? void 0).catch((err) => {
			reportAsyncError(err, "Не вдалося зберегти юридичний документ");
			refreshFromSupabase();
		});
		if (versionEntry) persistLegalDocumentVersion(versionEntry).catch(() => {});
	}
	if (savedDoc && notifyTargets.length > 0) {
		const docForNotice = savedDoc;
		for (const user of notifyTargets.slice(0, 50)) emitCommercialNotification({
			userId: user.id,
			userUid: user.uid ?? user.id,
			role: user.role,
			event: "legal_document_updated",
			title: `Оновлено документ: ${docForNotice.title}`,
			body: `Опубліковано нову редакцію v${docForNotice.version} (чинна з ${docForNotice.effectiveDate ?? docForNotice.updatedAt.slice(0, 10)}). Ознайомтеся з оновленими умовами ROVVELA.`,
			emailTo: user.email,
			link: `/legal/${docForNotice.slug}`
		}).catch(() => {});
	}
}
/**
* Host updates direct-to-owner payment status (awaiting_onsite / owner_confirmed / unconfirmed / disputed).
* Note: owner_confirmed is explicitly an owner's declaration, not a bank confirmation of transfer.
*/
function updateHostPaymentStatus(bookingId, status, note = "") {
	assertCommercialWriteAllowed();
	const cleanNote = note.trim();
	let updated;
	let listingTitle = "Об'єкт";
	setState((s) => {
		const b = s.bookings.find((x) => x.id === bookingId);
		if (!b) throw new Error("Бронювання не знайдено");
		const me = currentUser(s);
		const admin = isAdminActor(s);
		if (!admin && (!me || !isHostOfRecord(b, me))) throw new Error("Статус прямої оплати може оновлювати лише власник об'єкта або адміністратор.");
		if (b.status === "cancelled" || b.status === "rejected" || b.status === "no_show") throw new Error("Оплата не застосовується до скасованого або незаїзного бронювання.");
		if (b.status === "completed" && status !== "disputed" && status !== "owner_confirmed") throw new Error("Оплата за завершеним бронюванням уже зафіксована; при розбіжності відкрийте спір.");
		listingTitle = s.listings.find((l) => l.id === b.listingId)?.title ?? "Об'єкт";
		const ts = now();
		updated = {
			...b,
			hostPaymentStatus: status,
			...status === "owner_confirmed" ? { hostPaymentConfirmedAt: ts } : {},
			...cleanNote ? { hostPaymentNote: cleanNote } : {},
			...status === "disputed" ? {
				status: "needs_review",
				disputeType: "payment",
				disputeReason: cleanNote || "Спір щодо оплати на місці",
				disputeOpenedBy: admin ? "admin" : "host",
				disputeOpenedAt: ts
			} : {}
		};
		return {
			...s,
			bookings: s.bookings.map((x) => x.id === bookingId ? updated : x)
		};
	});
	if (canWriteSupabase() && updated) persistUpdateHostPaymentStatus(bookingId, status, cleanNote).catch((err) => {
		reportAsyncError(err, "Не вдалося оновити статус оплати власнику");
		refreshFromSupabase();
	});
	if (updated && status === "disputed") {
		const bSnap = updated;
		const traveler = getState().users.find((u) => u.id === bSnap.travelerId || u.uid === bSnap.travelerUid);
		emitCommercialNotification({
			userId: bSnap.travelerId,
			userUid: bSnap.travelerUid ?? bSnap.travelerId,
			role: "traveler",
			event: "booking_dispute_opened",
			title: `Відкрито перевірку оплати (${bSnap.id})`,
			body: `Власник повідомив про спір щодо оплати за «${listingTitle}». Бронювання передано на перевірку адміністратору ROVVELA.`,
			emailTo: traveler?.email,
			link: "/account/bookings",
			bookingId: bSnap.id
		});
	}
}
/**
* Simplified owner-only post-checkout stay confirmation.
* - Available strictly to the property owner and strictly on/after check-out date (`refDate >= booking.to`).
* - "confirmed" ("Проживання відбулося"): sets booking to "completed" and accrues ROVVELA commission strictly once.
*   Never auto-sets direct payment flags (`paymentStatus` / `hostPaymentStatus`).
* - "no_show" ("Проживання не відбулося"): closes booking as "no_show" with zero commission, records reason, frees dates.
* - Completely idempotent on repeated clicks.
*/
function submitStayConfirmation(bookingId, actorRole, outcome, opts) {
	assertCommercialWriteAllowed();
	const cleanNote = (opts?.note ?? "").trim();
	const refDate = opts?.referenceDate && isValidISODate(opts.referenceDate) ? opts.referenceDate : toISODate(/* @__PURE__ */ new Date());
	let updated;
	let idempotent = false;
	let accruedCommission = null;
	let listingTitle = "Об'єкт";
	setState((s) => {
		const b = s.bookings.find((x) => x.id === bookingId);
		if (!b) throw new Error("Бронювання не знайдено");
		const me = currentUser(s);
		if (actorRole !== "host") throw new Error("Підтвердження факту проживання після дати виїзду виконує лише власник житла.");
		if (s.role === "traveler" || s.role === "admin" || !me || !isHostOfRecord(b, me)) throw new Error("Підтвердити підсумок проживання може лише власник цього об'єкта.");
		if (outcome !== "confirmed" && outcome !== "no_show") throw new Error("Доступні лише два підсумки: «Проживання відбулося» або «Проживання не відбулося».");
		if (b.status === "completed" && outcome === "confirmed") {
			idempotent = true;
			updated = b;
			return s;
		}
		if (b.status === "no_show" && outcome === "no_show") {
			idempotent = true;
			updated = b;
			return s;
		}
		if (b.status === "cancelled" || b.status === "rejected" || b.status === "completed" || b.status === "no_show") throw new Error("Це бронювання вже закрито.");
		if (b.status === "pending" || b.status === "awaiting_payment") throw new Error("Підтвердити проживання можна лише після підтвердження бронювання.");
		if (refDate < b.to) throw new Error("Підтвердити підсумок проживання можна лише після настання дати виїзду.");
		listingTitle = s.listings.find((l) => l.id === b.listingId)?.title ?? "Об'єкт";
		const ts = now();
		if (outcome === "confirmed") {
			let events = appendBookingEvent(b.lifecycleEvents, {
				type: "host_stay_confirmed",
				actorRole: "host",
				...me?.id ? { actorId: me.id } : {},
				...me?.name ? { actorName: me.name } : {},
				note: cleanNote || "Власник підтвердив, що проживання відбулося"
			}, ts);
			events = appendBookingEvent(events, {
				type: "stay_completed",
				actorRole: "system",
				actorName: "ROVVELA",
				note: "Бронювання завершено після підтвердження власником"
			}, ts);
			updated = {
				...b,
				status: "completed",
				hostStayConfirmation: "confirmed",
				hostStayConfirmedAt: ts,
				...cleanNote ? { hostStayNote: cleanNote } : {},
				lifecycleEvents: events
			};
			let nextState = {
				...s,
				bookings: s.bookings.map((x) => x.id === bookingId ? updated : x)
			};
			const accrued = accrueCommissionInState(nextState, updated, refDate);
			nextState = accrued.nextState;
			accruedCommission = accrued.createdEntry;
			if (accruedCommission) {
				updated = {
					...updated,
					lifecycleEvents: appendBookingEvent(updated.lifecycleEvents, {
						type: "commission_accrued",
						actorRole: "system",
						actorName: "ROVVELA",
						note: `Нараховано комісію ${accruedCommission.commissionAmount} ${accruedCommission.currency} (${accruedCommission.commissionPct}%)`
					}, ts)
				};
				nextState = {
					...nextState,
					bookings: nextState.bookings.map((x) => x.id === bookingId ? updated : x)
				};
			}
			return nextState;
		}
		const noShowNote = cleanNote || "Власник зазначив, що проживання не відбулося. Комісія не нараховується.";
		const events = appendBookingEvent(b.lifecycleEvents, {
			type: "booking_no_show",
			actorRole: "host",
			...me?.id ? { actorId: me.id } : {},
			...me?.name ? { actorName: me.name } : {},
			note: noShowNote
		}, ts);
		updated = {
			...b,
			status: "no_show",
			hostStayConfirmation: "no_show",
			hostStayConfirmedAt: ts,
			...cleanNote ? { hostStayNote: cleanNote } : {},
			lifecycleEvents: events
		};
		return {
			...s,
			bookings: s.bookings.map((x) => x.id === bookingId ? updated : x)
		};
	});
	if (!idempotent && updated && updated.status === "no_show") {
		bookingLocks = bookingLocks.filter((lk) => lk.bookingId !== bookingId);
		emitLocks();
	}
	if (!idempotent && canWriteSupabase() && updated) persistSubmitStayConfirmation({
		bookingId,
		actorRole: "host",
		outcome,
		...cleanNote ? { note: cleanNote } : {}
	}).catch((err) => {
		reportAsyncError(err, "Не вдалося зберегти підтвердження проживання");
		refreshFromSupabase();
	});
	if (!idempotent && updated) {
		const bSnap = updated;
		const sNow = getState();
		const traveler = sNow.users.find((u) => u.id === bSnap.travelerId || u.uid === bSnap.travelerUid);
		const host = sNow.users.find((u) => u.id === bSnap.hostId || u.uid === bSnap.hostUid);
		if (bSnap.status === "completed") {
			emitCommercialNotification({
				userId: bSnap.travelerId,
				userUid: bSnap.travelerUid ?? bSnap.travelerId,
				role: "traveler",
				event: "booking_completed",
				title: `Проживання ${bSnap.id} завершено`,
				body: `Власник підтвердив завершення проживання в «${listingTitle}». Дякуємо за подорож з ROVVELA — ви можете залишити відгук.`,
				emailTo: traveler?.email,
				link: buildBookingDeepLink("traveler", bSnap.id),
				bookingId: bSnap.id,
				dedupeKey: `booking_completed:traveler:${bSnap.id}`
			});
			if (accruedCommission) {
				const entry = accruedCommission;
				emitCommercialNotification({
					userId: bSnap.hostId,
					userUid: bSnap.hostUid ?? bSnap.hostId,
					role: "host",
					event: "commission_accrued",
					title: `Нараховано комісію за ${bSnap.id}`,
					body: `Проживання в «${listingTitle}» завершено. Нараховано комісію ${entry.commissionAmount} ${entry.currency} (${entry.commissionPct}%). Перейдіть у розділ «Взаєморозрахунки» (сплатити до ${entry.dueAt}).`,
					emailTo: host?.email,
					link: buildBookingDeepLink("host", bSnap.id, "commissions"),
					bookingId: bSnap.id,
					dedupeKey: `commission_accrued:host:${bSnap.id}`
				});
			}
		} else if (bSnap.status === "no_show") {
			emitCommercialNotification({
				userId: bSnap.hostId,
				userUid: bSnap.hostUid ?? bSnap.hostId,
				role: "host",
				event: "booking_no_show",
				title: `Проживання не відбулося (${bSnap.id})`,
				body: `Бронювання «${listingTitle}» закрито як таке, що не відбулося. Комісія ROVVELA не нараховується.`,
				emailTo: host?.email,
				link: buildBookingDeepLink("host", bSnap.id),
				bookingId: bSnap.id,
				dedupeKey: `booking_no_show:host:${bSnap.id}`
			});
			emitCommercialNotification({
				userId: bSnap.travelerId,
				userUid: bSnap.travelerUid ?? bSnap.travelerId,
				role: "traveler",
				event: "booking_no_show",
				title: `Бронювання ${bSnap.id} закрито`,
				body: `Власник зазначив, що проживання в «${listingTitle}» (${bSnap.from} — ${bSnap.to}) не відбулося.`,
				emailTo: traveler?.email,
				link: buildBookingDeepLink("traveler", bSnap.id),
				bookingId: bSnap.id,
				dedupeKey: `booking_no_show:traveler:${bSnap.id}`
			});
		}
	}
	return {
		status: updated?.status ?? "awaiting_stay_confirmation",
		commissionAccrued: Boolean(accruedCommission),
		...idempotent ? { idempotent: true } : {}
	};
}
/** Explicit convenience helper for the two post-checkout owner actions. */
function confirmOwnerStayOutcome(bookingId, outcome, opts) {
	return submitStayConfirmation(bookingId, "host", outcome === "completed" ? "confirmed" : "no_show", opts);
}
/**
* Admin confirms receipt of host's commission transfer (partial or full).
* Commissions are NEVER auto-marked as paid without explicit confirmation & transfer reference.
*/
function recordCommissionPayment(entryId, input) {
	assertCommercialWriteAllowed({ adminOnly: true });
	const amount = Math.round(Number(input.amount));
	if (!Number.isFinite(amount) || amount <= 0) throw new Error("Сума підтвердженого переказу повинна бути більшою за 0.");
	const cleanRef = input.reference.trim();
	if (cleanRef.length < 3) throw new Error("Вкажіть номер платіжного доручення, референс або примітку переказу (мін. 3 символи).");
	const paymentDate = isValidISODate(input.paymentDate) ? input.paymentDate : toISODate(/* @__PURE__ */ new Date());
	const cleanNote = (input.note ?? "").trim();
	let createdPayment;
	let updatedEntry;
	setState((s) => {
		const entry = (s.commissionEntries ?? []).find((c) => c.id === entryId);
		if (!entry) throw new Error("Запис комісії не знайдено.");
		if (entry.status === "cancelled" || entry.status === "waived") throw new Error("Неможливо зафіксувати оплату для скасованої комісії.");
		const remaining = Math.max(0, entry.commissionAmount - entry.paidAmount);
		if (remaining <= 0) throw new Error("Цю комісію вже повністю оплачено.");
		if (amount > remaining) throw new Error(`Сума переказу (${amount}) перевищує залишок боргу (${remaining} ${entry.currency}).`);
		if ((s.commissionPayments ?? []).some((p) => p.commissionEntryId === entry.id && p.reference.trim().toLowerCase() === cleanRef.toLowerCase())) throw new Error(`Платіж із референсом «${cleanRef}» вже підтверджено для цього нарахування (захист від повторної оплати).`);
		const actor = currentUser(s)?.name ?? "Адміністратор";
		const ts = now();
		const newPaid = entry.paidAmount + amount;
		const isFull = newPaid >= entry.commissionAmount;
		const todayIso = ts.slice(0, 10);
		const nextStatus = isFull ? "paid" : entry.dueAt < todayIso ? "overdue" : "partial";
		updatedEntry = {
			...entry,
			paidAmount: newPaid,
			status: nextStatus,
			...isFull ? { paidAt: ts } : {},
			updatedAt: ts
		};
		createdPayment = {
			id: uid("cp"),
			commissionEntryId: entry.id,
			bookingId: entry.bookingId,
			hostId: entry.hostId,
			...entry.hostUid ? { hostUid: entry.hostUid } : {},
			amount,
			currency: entry.currency,
			paymentDate,
			reference: cleanRef,
			note: cleanNote,
			confirmedBy: actor,
			...authSession.uid ? { confirmedByUid: authSession.uid } : {},
			createdAt: ts
		};
		const nextState = {
			...s,
			commissionEntries: (s.commissionEntries ?? []).map((c) => c.id === entryId ? updatedEntry : c),
			commissionPayments: [createdPayment, ...s.commissionPayments ?? []]
		};
		const auditRec = makeAuditEntry(nextState, `Підтверджено отримання комісії: ${amount} ${entry.currency}`, `${entry.bookingId} (ref: ${cleanRef})`);
		return audit(nextState, auditRec.action, auditRec.target, "success", auditRec);
	});
	if (canWriteSupabase() && createdPayment) persistRecordCommissionPayment({
		entryId,
		amount,
		paymentDate,
		reference: cleanRef,
		note: cleanNote
	}).catch((err) => {
		reportAsyncError(err, "Не вдалося зафіксувати отримання комісії");
		refreshFromSupabase();
	});
	if (updatedEntry && createdPayment) {
		const entrySnap = updatedEntry;
		const host = getState().users.find((u) => u.id === entrySnap.hostId || u.uid === entrySnap.hostUid);
		const remainingAfter = Math.max(0, entrySnap.commissionAmount - entrySnap.paidAmount);
		emitCommercialNotification({
			userId: entrySnap.hostId,
			userUid: entrySnap.hostUid ?? entrySnap.hostId,
			role: "host",
			event: "commission_payment_confirmed",
			title: `Підтверджено оплату комісії (${entrySnap.bookingId})`,
			body: `Отримано ${amount} ${entrySnap.currency} (референс: ${cleanRef}). ${remainingAfter === 0 ? "Комісію повністю сплачено." : `Залишок до сплати: ${remainingAfter} ${entrySnap.currency}.`}`,
			emailTo: host?.email,
			link: "/host/commissions",
			bookingId: entrySnap.bookingId
		});
	}
	return createdPayment?.id ?? "";
}
var SETTLEMENT_CLAIM_PREFIX = "[SETTLEMENT_CLAIM]";
var SETTLEMENT_PAYLOAD_PREFIX = "__ROVVELA_SETTLEMENT_CLAIM__:";
var SETTLEMENT_REVIEW_PREFIX = "__ROVVELA_SETTLEMENT_REVIEW__:";
/** Identifies internal settlement payment claim records stored in support_requests with strict RLS. */
function isSettlementClaimTicket(t) {
	return typeof t.subject === "string" && t.subject.startsWith(SETTLEMENT_CLAIM_PREFIX);
}
/** Parses a support_requests record into a typed CommissionSettlementClaim. */
function parseSettlementClaim(ticket, users = []) {
	if (!isSettlementClaimTicket(ticket)) return null;
	const firstMsg = ticket.messages[0]?.text ?? "";
	if (!firstMsg.startsWith(SETTLEMENT_PAYLOAD_PREFIX)) return null;
	try {
		const raw = JSON.parse(firstMsg.slice(29));
		const commissionEntryId = String(raw["commissionEntryId"] ?? "").trim();
		const bookingId = String(raw["bookingId"] ?? "").trim();
		const amount = Number(raw["amount"] ?? 0);
		if (!commissionEntryId || !bookingId || !Number.isFinite(amount) || amount <= 0) return null;
		let status = "pending_review";
		let reviewedAt;
		let reviewedBy;
		let rejectionReason;
		for (let i = ticket.messages.length - 1; i >= 1; i -= 1) {
			const m = ticket.messages[i];
			if (!m || !m.text.startsWith(SETTLEMENT_REVIEW_PREFIX)) continue;
			try {
				const rev = JSON.parse(m.text.slice(30));
				if (rev["status"] === "approved" || rev["status"] === "rejected") {
					status = rev["status"];
					reviewedAt = typeof rev["reviewedAt"] === "string" ? rev["reviewedAt"] : m.at;
					reviewedBy = typeof rev["reviewedBy"] === "string" ? rev["reviewedBy"] : void 0;
					rejectionReason = typeof rev["rejectionReason"] === "string" ? rev["rejectionReason"] : void 0;
					break;
				}
			} catch {}
		}
		const host = users.find((u) => u.id === ticket.userId || ticket.userUid && u.uid === ticket.userUid);
		const method = raw["method"] === "hosted_link" ? "hosted_link" : raw["method"] === "card_transfer" ? "card_transfer" : "bank_transfer";
		const currency = raw["currency"] === "EUR" || raw["currency"] === "USD" ? raw["currency"] : "UAH";
		const rawAllocations = Array.isArray(raw["allocations"]) ? raw["allocations"].map((item) => ({
			commissionEntryId: String(item["commissionEntryId"] ?? "").trim(),
			bookingId: String(item["bookingId"] ?? "").trim(),
			allocatedAmount: Math.round(Number(item["allocatedAmount"] ?? 0))
		})).filter((a) => a.commissionEntryId && a.bookingId && a.allocatedAmount > 0) : void 0;
		const rawRequisites = raw["requisitesSnapshot"] && typeof raw["requisitesSnapshot"] === "object" ? raw["requisitesSnapshot"] : void 0;
		return {
			id: ticket.id,
			ticketId: ticket.id,
			commissionEntryId,
			bookingId,
			hostId: String(raw["hostId"] ?? ticket.userId),
			...ticket.userUid ? { hostUid: ticket.userUid } : {},
			hostName: String(raw["hostName"] ?? host?.name ?? ticket.userId),
			amount,
			currency,
			method,
			paymentDate: String(raw["paymentDate"] ?? ticket.updatedAt.slice(0, 10)),
			reference: String(raw["reference"] ?? ""),
			note: String(raw["note"] ?? ""),
			status,
			submittedAt: ticket.messages[0]?.at ?? ticket.updatedAt,
			...reviewedAt ? { reviewedAt } : {},
			...reviewedBy ? { reviewedBy } : {},
			...rejectionReason ? { rejectionReason } : {},
			...raw["isBatch"] === true ? { isBatch: true } : {},
			...rawAllocations && rawAllocations.length > 0 ? { allocations: rawAllocations } : {},
			...rawRequisites ? { requisitesSnapshot: rawRequisites } : {}
		};
	} catch {
		return null;
	}
}
function buildOperatorRequisitesSnapshot(settings, method, capturedAt) {
	return {
		capturedAt,
		method,
		...settings.operatorIban ? { iban: settings.operatorIban } : {},
		...settings.operatorBankCard ? { bankCard: settings.operatorBankCard } : {},
		...settings.operatorCardHolder ? { cardHolder: settings.operatorCardHolder } : {},
		...settings.operatorBankName ? { bankName: settings.operatorBankName } : {},
		...settings.operatorMfo ? { mfo: settings.operatorMfo } : {},
		...settings.operatorLegalName ? { legalName: settings.operatorLegalName } : {},
		...settings.operatorEdrpou ? { edrpou: settings.operatorEdrpou } : {},
		...settings.operatorPaymentPurposeTemplate ? { purposeTemplate: settings.operatorPaymentPurposeTemplate } : {},
		...settings.operatorPaymentNote ? { paymentNote: settings.operatorPaymentNote } : {},
		...settings.operatorCommissionPaymentUrl ? { commissionPaymentUrl: settings.operatorCommissionPaymentUrl } : {}
	};
}
/** Computes total amount already locked by pending_review claims (both single & batch) for a given commission entry. */
function getPendingClaimAmountForEntry(s, entryId) {
	const claims = getCommissionSettlementClaims(s);
	let sum = 0;
	for (const cl of claims) {
		if (cl.status !== "pending_review") continue;
		if (cl.allocations && cl.allocations.length > 0) {
			for (const al of cl.allocations) if (al.commissionEntryId === entryId) sum += al.allocatedAmount;
		} else if (cl.commissionEntryId === entryId) sum += cl.amount;
	}
	return sum;
}
/** Returns all host commission payment claims (dedicated table + legacy channel), sorted newest-first. */
function getCommissionSettlementClaims(s) {
	const byId = /* @__PURE__ */ new Map();
	for (const cl of s.settlementClaims ?? []) byId.set(cl.id, cl);
	for (const t of s.tickets) {
		const parsed = parseSettlementClaim(t, s.users);
		if (parsed && !byId.has(parsed.id)) byId.set(parsed.id, parsed);
	}
	return Array.from(byId.values()).sort((a, b) => (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""));
}
/**
* Host submits a commission payment confirmation (bank transfer by IBAN or hosted payment link).
* Strictly validates ownership, remaining balance, and protects against duplicate claims.
* Persists to Supabase `commission_settlement_claims` when provisioned, or seamlessly falls back
* to RLS-protected `support_requests`, and notifies Admin for verification.
*/
function submitHostCommissionPaymentClaim(entryId, input) {
	assertCommercialWriteAllowed();
	const amount = Math.round(Number(input.amount));
	if (!Number.isFinite(amount) || amount <= 0) throw new Error("Сума оплати повинна бути більшою за 0.");
	const cleanRef = input.reference.trim();
	if (cleanRef.length < 3) throw new Error("Вкажіть номер платіжного доручення або референс (мін. 3 символи).");
	const paymentDate = isValidISODate(input.paymentDate) ? input.paymentDate : toISODate(/* @__PURE__ */ new Date());
	const cleanNote = (input.note ?? "").trim();
	let createdClaim = null;
	let createdTicket = null;
	let createdAudit;
	let targetEntry;
	let hostName = "";
	const useDedicated = canWriteSupabase() && isDedicatedSettlementClaimsTableAvailable();
	setState((s) => {
		const me = currentUser(s);
		if (!me) throw new Error("Увійдіть у профіль власника для підтвердження оплати.");
		const entry = (s.commissionEntries ?? []).find((c) => c.id === entryId);
		if (!entry) throw new Error("Нарахування комісії не знайдено.");
		if (!(entry.hostId === me.id || Boolean(me.uid) && (entry.hostUid === me.uid || entry.hostId === me.uid)) && !authSession.isAdmin && s.role !== "admin") throw new Error("Ви можете підтверджувати оплату лише за власними нарахуваннями.");
		if (entry.status === "paid" || entry.status === "waived" || entry.status === "cancelled") throw new Error("Це нарахування вже закрито або повністю оплачено.");
		const remaining = Math.max(0, entry.commissionAmount - entry.paidAmount);
		if (remaining <= 0) throw new Error("Заборгованість за цим бронюванням відсутня.");
		if (amount > remaining) throw new Error(`Сума (${amount} ${entry.currency}) перевищує залишок заборгованості (${remaining} ${entry.currency}).`);
		if ((s.commissionPayments ?? []).some((p) => p.commissionEntryId === entry.id && p.reference.trim().toLowerCase() === cleanRef.toLowerCase())) throw new Error(`Переказ із референсом «${cleanRef}» вже підтверджено раніше.`);
		if (getCommissionSettlementClaims(s).filter((cl) => cl.status === "pending_review").some((cl) => (cl.commissionEntryId === entry.id || cl.allocations?.some((a) => a.commissionEntryId === entry.id)) && cl.reference.trim().toLowerCase() === cleanRef.toLowerCase())) throw new Error(`Заявка з референсом «${cleanRef}» вже надіслана та очікує підтвердження адміністратора.`);
		const pendingSum = getPendingClaimAmountForEntry(s, entry.id);
		if (pendingSum + amount > remaining) throw new Error(`За цим нарахуванням уже є заявка на ${pendingSum} ${entry.currency} на перевірці. Неможливо подати повторну оплату понад залишок (${remaining} ${entry.currency}).`);
		targetEntry = entry;
		hostName = me.name;
		const ts = now();
		const claimId = `SET-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`;
		const requisitesSnapshot = buildOperatorRequisitesSnapshot(s.settings, input.method, ts);
		const allocations = [{
			commissionEntryId: entry.id,
			bookingId: entry.bookingId,
			allocatedAmount: amount
		}];
		const resolvedHostUid = me.uid ?? entry.hostUid;
		const newClaim = {
			id: claimId,
			ticketId: claimId,
			commissionEntryId: entry.id,
			bookingId: entry.bookingId,
			hostId: entry.hostId,
			...resolvedHostUid ? { hostUid: resolvedHostUid } : {},
			hostName: me.name,
			amount,
			currency: entry.currency,
			method: input.method,
			paymentDate,
			reference: cleanRef,
			note: cleanNote,
			status: "pending_review",
			submittedAt: ts,
			isBatch: false,
			allocations,
			requisitesSnapshot
		};
		createdClaim = newClaim;
		const payload = {
			commissionEntryId: entry.id,
			bookingId: entry.bookingId,
			hostId: entry.hostId,
			hostName: me.name,
			amount,
			currency: entry.currency,
			method: input.method,
			paymentDate,
			reference: cleanRef,
			note: cleanNote,
			isBatch: false,
			allocations,
			requisitesSnapshot
		};
		if (!useDedicated) createdTicket = {
			id: claimId,
			userId: me.id,
			userUid: me.uid ?? me.id,
			from: "host",
			subject: `${SETTLEMENT_CLAIM_PREFIX} ${entry.bookingId} · ${amount} ${entry.currency}`,
			status: "open",
			updatedAt: ts,
			messages: [{
				from: "user",
				text: `${SETTLEMENT_PAYLOAD_PREFIX}${JSON.stringify(payload)}`,
				at: ts
			}]
		};
		const nextState = {
			...s,
			settlementClaims: [newClaim, ...s.settlementClaims ?? []],
			tickets: createdTicket ? [createdTicket, ...s.tickets] : s.tickets
		};
		const auditRec = makeAuditEntry(nextState, `Власник надіслав підтвердження оплати комісії: ${amount} ${entry.currency}`, `${entry.bookingId} (ref: ${cleanRef})`);
		createdAudit = auditRec;
		return audit(nextState, auditRec.action, auditRec.target, "success", auditRec);
	});
	if (canWriteSupabase() && createdClaim !== null) {
		const claimSnap = createdClaim;
		if (useDedicated) persistNewSettlementClaim(claimSnap, createdAudit, authSession.uid ?? void 0).then((savedDedicated) => {
			if (!savedDedicated && createdTicket) return persistNewTicket(createdTicket);
		}).catch((err) => {
			reportAsyncError(err, "Не вдалося зберегти заявку на підтвердження оплати комісії");
			refreshFromSupabase();
		});
		else if (createdTicket) persistNewTicket(createdTicket).catch((err) => {
			reportAsyncError(err, "Не вдалося зберегти заявку на підтвердження оплати комісії");
			refreshFromSupabase();
		});
	}
	if (targetEntry) {
		const entrySnap = targetEntry;
		const admins = getState().users.filter((u) => u.role === "admin");
		for (const adm of admins) emitCommercialNotification({
			userId: adm.id,
			userUid: adm.uid ?? adm.id,
			role: "admin",
			event: "commission_claim_submitted",
			title: `Очікує підтвердження оплати комісії (${entrySnap.bookingId})`,
			body: `Власник ${hostName} повідомив про оплату ${amount} ${entrySnap.currency} (референс: ${cleanRef}). Перевірте надходження в розділі «Взаєморозрахунки».`,
			emailTo: adm.email,
			link: "/control/commissions",
			bookingId: entrySnap.bookingId
		});
	}
	return createdClaim?.id ?? "";
}
/**
* Host submits ONE combined (batch) commission payment covering all (or selected)
* unpaid/partial/overdue commission accruals in a single transfer.
* - Allocates oldest-due accruals first (supports full total debt OR partial payment with accurate remainder)
* - Blocks double-paying accruals already covered by pending claims or already paid
* - Snapshots current platform requisites so future requisite changes never mutate historical records
*/
function submitCombinedCommissionPaymentClaim(input) {
	assertCommercialWriteAllowed();
	const cleanRef = input.reference.trim();
	if (cleanRef.length < 3) throw new Error("Вкажіть номер платіжного доручення або референс (мін. 3 символи).");
	const paymentDate = isValidISODate(input.paymentDate) ? input.paymentDate : toISODate(/* @__PURE__ */ new Date());
	const cleanNote = (input.note ?? "").trim();
	let createdClaim = null;
	let createdTicket = null;
	let createdAudit;
	let hostName = "";
	let coveredCount = 0;
	let finalAmount = 0;
	const useDedicated = canWriteSupabase() && isDedicatedSettlementClaimsTableAvailable();
	setState((s) => {
		const me = currentUser(s);
		if (!me) throw new Error("Увійдіть у профіль власника для оплати комісії.");
		const hostEntries = (s.commissionEntries ?? []).filter((c) => {
			if (c.isTest) return false;
			if (!(c.hostId === me.id || Boolean(me.uid) && (c.hostUid === me.uid || c.hostId === me.uid)) && !authSession.isAdmin && s.role !== "admin") return false;
			if (input.entryIds && input.entryIds.length > 0 && !input.entryIds.includes(c.id)) return false;
			return ![
				"paid",
				"waived",
				"cancelled"
			].includes(c.status);
		}).sort((a, b) => (a.dueAt || a.createdAt).localeCompare(b.dueAt || b.createdAt) || (a.createdAt || "").localeCompare(b.createdAt || "") || a.id.localeCompare(b.id));
		if (hostEntries.length === 0) throw new Error("Відсутні відкриті нарахування комісії для зведеної оплати.");
		const hostId = hostEntries[0].hostId;
		if (hostEntries.some((c) => c.hostId !== hostId)) throw new Error("Зведений платіж може об'єднувати лише нарахування одного власника.");
		if (getCommissionSettlementClaims(s).some((cl) => cl.hostId === hostId && cl.status !== "rejected" && cl.reference.trim().toLowerCase() === cleanRef.toLowerCase()) || (s.commissionPayments ?? []).some((p) => p.hostId === hostId && p.reference.trim().toLowerCase() === cleanRef.toLowerCase())) throw new Error(`Переказ із референсом «${cleanRef}» вже зареєстровано раніше.`);
		const availablePerEntry = hostEntries.map((entry) => {
			const remaining = Math.max(0, entry.commissionAmount - entry.paidAmount);
			const pendingLocked = getPendingClaimAmountForEntry(s, entry.id);
			return {
				entry,
				available: Math.max(0, remaining - pendingLocked)
			};
		}).filter((item) => item.available > 0);
		const totalAvailable = availablePerEntry.reduce((acc, item) => acc + item.available, 0);
		if (totalAvailable <= 0) throw new Error("Усі відкриті нарахування вже очікують підтвердження адміністратора. Повторна подача заблокована.");
		const requestedAmount = input.amount !== void 0 ? Math.round(Number(input.amount)) : totalAvailable;
		if (!Number.isFinite(requestedAmount) || requestedAmount <= 0) throw new Error("Сума оплати повинна бути більшою за 0.");
		if (requestedAmount > totalAvailable) throw new Error(`Сума (${requestedAmount} UAH) перевищує доступний до сплати залишок заборгованості (${totalAvailable} UAH).`);
		let toAllocate = requestedAmount;
		const allocations = [];
		for (const { entry, available } of availablePerEntry) {
			if (toAllocate <= 0) break;
			const alloc = Math.min(available, toAllocate);
			if (alloc > 0) {
				allocations.push({
					commissionEntryId: entry.id,
					bookingId: entry.bookingId,
					allocatedAmount: alloc
				});
				toAllocate -= alloc;
			}
		}
		if (allocations.length === 0 || toAllocate > 0) throw new Error("Не вдалося розподілити суму між відкритими нарахуваннями.");
		const ts = now();
		const claimId = `BATCH-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`;
		const primary = allocations[0];
		const currency = hostEntries[0].currency;
		const requisitesSnapshot = buildOperatorRequisitesSnapshot(s.settings, input.method, ts);
		const resolvedHostUid = me.uid ?? hostEntries[0].hostUid;
		hostName = me.name;
		coveredCount = allocations.length;
		finalAmount = requestedAmount;
		const newClaim = {
			id: claimId,
			ticketId: claimId,
			commissionEntryId: primary.commissionEntryId,
			bookingId: allocations.length > 1 ? `Зведений (${allocations.length} бронювань)` : primary.bookingId,
			hostId,
			...resolvedHostUid ? { hostUid: resolvedHostUid } : {},
			hostName: me.name,
			amount: requestedAmount,
			currency,
			method: input.method,
			paymentDate,
			reference: cleanRef,
			note: cleanNote,
			status: "pending_review",
			submittedAt: ts,
			isBatch: allocations.length > 1,
			allocations,
			requisitesSnapshot
		};
		createdClaim = newClaim;
		const payload = {
			commissionEntryId: newClaim.commissionEntryId,
			bookingId: newClaim.bookingId,
			hostId,
			hostName: me.name,
			amount: requestedAmount,
			currency,
			method: input.method,
			paymentDate,
			reference: cleanRef,
			note: cleanNote,
			isBatch: newClaim.isBatch,
			allocations,
			requisitesSnapshot
		};
		if (!useDedicated) createdTicket = {
			id: claimId,
			userId: me.id,
			userUid: me.uid ?? me.id,
			from: "host",
			subject: `${SETTLEMENT_CLAIM_PREFIX} Зведений платіж (${allocations.length}) · ${requestedAmount} ${currency}`,
			status: "open",
			updatedAt: ts,
			messages: [{
				from: "user",
				text: `${SETTLEMENT_PAYLOAD_PREFIX}${JSON.stringify(payload)}`,
				at: ts
			}]
		};
		const nextState = {
			...s,
			settlementClaims: [newClaim, ...s.settlementClaims ?? []],
			tickets: createdTicket ? [createdTicket, ...s.tickets] : s.tickets
		};
		const auditRec = makeAuditEntry(nextState, `Власник подав зведений платіж комісії (${allocations.length} бронювань): ${requestedAmount} ${currency}`, `${allocations.map((a) => a.bookingId).join(", ")} (ref: ${cleanRef})`);
		createdAudit = auditRec;
		return audit(nextState, auditRec.action, auditRec.target, "success", auditRec);
	});
	if (canWriteSupabase() && createdClaim !== null) {
		const claimSnap = createdClaim;
		if (useDedicated) persistNewSettlementClaim(claimSnap, createdAudit, authSession.uid ?? void 0).then((savedDedicated) => {
			if (!savedDedicated && createdTicket) return persistNewTicket(createdTicket);
		}).catch((err) => {
			reportAsyncError(err, "Не вдалося зберегти зведений платіж комісії");
			refreshFromSupabase();
		});
		else if (createdTicket) persistNewTicket(createdTicket).catch((err) => {
			reportAsyncError(err, "Не вдалося зберегти зведений платіж комісії");
			refreshFromSupabase();
		});
	}
	if (createdClaim) {
		const admins = getState().users.filter((u) => u.role === "admin");
		for (const adm of admins) emitCommercialNotification({
			userId: adm.id,
			userUid: adm.uid ?? adm.id,
			role: "admin",
			event: "commission_claim_submitted",
			title: `Зведений платіж комісії очікує перевірки (${coveredCount} бронювань)`,
			body: `Власник ${hostName} повідомив про зведений переказ ${finalAmount} UAH (референс: ${cleanRef}). Перевірте надходження в розділі «Взаєморозрахунки».`,
			emailTo: adm.email,
			link: "/control/commissions"
		});
	}
	return createdClaim?.id ?? "";
}
/**
* Admin approves a host's pending commission payment claim (single OR combined batch):
* atomically validates all covered accruals, records verified payments in commission_payments
* & updates commission_entries without double-closing, marks claim approved, and notifies host.
*/
function approveCommissionSettlementClaim(claimId, adminNote = "") {
	assertCommercialWriteAllowed({ adminOnly: true });
	const snap = getState();
	const claim = getCommissionSettlementClaims(snap).find((c) => c.id === claimId);
	if (!claim) throw new Error("Заявку на підтвердження оплати не знайдено.");
	if (claim.status !== "pending_review") throw new Error("Цю заявку вже оброблено.");
	const allocations = claim.allocations && claim.allocations.length > 0 ? claim.allocations : [{
		commissionEntryId: claim.commissionEntryId,
		bookingId: claim.bookingId,
		allocatedAmount: claim.amount
	}];
	for (const item of allocations) {
		const entry = (snap.commissionEntries ?? []).find((c) => c.id === item.commissionEntryId);
		if (!entry) throw new Error(`Нарахування ${item.commissionEntryId} не знайдено.`);
		if (entry.status === "paid" || entry.status === "waived" || entry.status === "cancelled") throw new Error(`Нарахування за бронюванням ${entry.bookingId} вже закрито. Повторне списання заблоковано.`);
		const remaining = Math.max(0, entry.commissionAmount - entry.paidAmount);
		if (item.allocatedAmount > remaining) throw new Error(`Розподілена сума (${item.allocatedAmount} ${entry.currency}) перевищує залишок (${remaining} ${entry.currency}) за бронюванням ${entry.bookingId}.`);
	}
	const combinedNote = [claim.note, adminNote.trim()].filter(Boolean).join(" · ");
	const defaultMethodNote = claim.method === "hosted_link" ? claim.isBatch ? "Зведена онлайн-оплата комісії" : "Онлайн-оплата комісії" : claim.method === "card_transfer" ? claim.isBatch ? "Зведений переказ комісії на банківську картку" : "Переказ на банківську картку" : claim.isBatch ? "Зведений банківський переказ комісії (IBAN)" : "Банківський переказ IBAN";
	const paymentIds = [];
	const updatedAllocations = [];
	for (const item of allocations) {
		const pid = recordCommissionPayment(item.commissionEntryId, {
			amount: item.allocatedAmount,
			paymentDate: claim.paymentDate,
			reference: claim.reference,
			note: combinedNote || defaultMethodNote
		});
		paymentIds.push(pid);
		updatedAllocations.push({
			...item,
			paymentId: pid
		});
	}
	const paymentId = paymentIds[0] ?? "";
	const hasLegacyTicket = snap.tickets.some((t) => t.id === claimId);
	let nextPatch;
	let auditEntry;
	let reviewedAt = "";
	let reviewedBy = "Адміністратор";
	setState((s) => {
		const ts = now();
		reviewedAt = ts;
		const actor = currentUser(s)?.name ?? "Адміністратор";
		reviewedBy = actor;
		const reviewMsg = {
			from: "support",
			text: `${SETTLEMENT_REVIEW_PREFIX}${JSON.stringify({
				status: "approved",
				paymentId,
				paymentIds,
				reviewedBy: actor,
				reviewedAt: ts
			})}`,
			at: ts
		};
		const nextClaims = (s.settlementClaims ?? []).map((cl) => cl.id === claimId ? {
			...cl,
			status: "approved",
			paymentId,
			paymentIds,
			allocations: updatedAllocations,
			reviewedBy: actor,
			reviewedAt: ts
		} : cl);
		const nextTickets = s.tickets.map((t) => {
			if (t.id !== claimId) return t;
			const messages = [...t.messages, reviewMsg];
			nextPatch = {
				status: "resolved",
				messages,
				updatedAt: ts
			};
			return {
				...t,
				status: "resolved",
				messages,
				updatedAt: ts
			};
		});
		const nextState = {
			...s,
			settlementClaims: nextClaims,
			tickets: nextTickets
		};
		auditEntry = makeAuditEntry(nextState, claim.isBatch ? `Підтверджено зведений платіж комісії ${claim.amount} ${claim.currency} (${allocations.length} бронювань)` : `Підтверджено заявку на оплату комісії ${claim.amount} ${claim.currency}`, `${allocations.map((a) => a.bookingId).join(", ")} (ref: ${claim.reference})`);
		return audit(nextState, auditEntry.action, auditEntry.target, "success", auditEntry);
	});
	if (canWriteSupabase()) {
		const hasDedicatedRow = (snap.settlementClaims ?? []).some((c) => c.id === claimId);
		if (hasDedicatedRow && isDedicatedSettlementClaimsTableAvailable()) persistSettlementClaimDecision(claimId, {
			status: "approved",
			reviewedBy,
			reviewedAt,
			paymentId
		}, auditEntry, authSession.uid ?? void 0).catch((err) => {
			reportAsyncError(err, "Не вдалося оновити статус заявки");
			refreshFromSupabase();
		});
		if (hasLegacyTicket && nextPatch) persistTicketPatch(claimId, nextPatch, hasDedicatedRow ? void 0 : auditEntry, authSession.uid ?? void 0).catch((err) => {
			reportAsyncError(err, "Не вдалося оновити статус заявки");
			refreshFromSupabase();
		});
	}
	return paymentId;
}
function getOrCreateListingIcalToken(listingId) {
	assertCommercialWriteAllowed();
	let token = "";
	setState((s) => {
		const target = s.listings.find((l) => l.id === listingId && !isListingDeleted(l));
		if (!target) throw new Error("Об'єкт не знайдено");
		assertCanManageListing(s, target);
		if (target.icalExportToken) {
			token = target.icalExportToken;
			return s;
		}
		token = generateIcalExportToken();
		const ts = now();
		return patchListing(s, listingId, (l) => ({
			...l,
			icalExportToken: token,
			icalExportTokenRotatedAt: ts,
			updatedAt: ts
		}));
	});
	return token;
}
function rotateListingIcalToken(listingId) {
	assertCommercialWriteAllowed();
	let nextToken = "";
	setState((s) => {
		const target = s.listings.find((l) => l.id === listingId && !isListingDeleted(l));
		if (!target) throw new Error("Об'єкт не знайдено");
		assertCanManageListing(s, target);
		nextToken = generateIcalExportToken();
		const ts = now();
		return audit(patchListing(s, listingId, (l) => ({
			...l,
			icalExportToken: nextToken,
			icalExportTokenRotatedAt: ts,
			updatedAt: ts
		})), "Оновлено (відкликано) секретний iCal-токен експорту", listingId, "success");
	});
	return nextToken;
}
function addListingIcalFeed(listingId, input) {
	assertCommercialWriteAllowed();
	const checked = validateIcalFeedUrl(input.feedUrl);
	if (!checked.ok || !checked.normalizedUrl) throw new Error(checked.error ?? "Невалідний URL iCal-календаря");
	const normalizedUrl = checked.normalizedUrl;
	let createdFeed = null;
	setState((s) => {
		const target = s.listings.find((l) => l.id === listingId && !isListingDeleted(l));
		if (!target) throw new Error("Об'єкт не знайдено");
		assertCanManageListing(s, target);
		if ((target.icalFeeds ?? []).some((f) => f.feedUrl.toLowerCase() === normalizedUrl.toLowerCase())) throw new Error("Цей iCal URL вже додано до об'єкта.");
		const ts = now();
		const platform = input.sourcePlatform ?? detectIcalSourcePlatform(normalizedUrl);
		const defaultLabel = platform === "airbnb" ? "Airbnb" : platform === "booking" ? "Booking.com" : "Зовнішній календар";
		const feed = {
			id: uid("ical"),
			listingId,
			sourcePlatform: platform,
			label: input.label?.trim() || defaultLabel,
			feedUrl: normalizedUrl,
			enabled: true,
			lastSyncStatus: "idle",
			eventsCount: 0,
			createdAt: ts,
			updatedAt: ts
		};
		createdFeed = feed;
		return patchListing(s, listingId, (l) => ({
			...l,
			icalFeeds: [...l.icalFeeds ?? [], feed],
			updatedAt: ts
		}));
	});
	return createdFeed;
}
function updateListingIcalFeed(listingId, feedId, patch) {
	assertCommercialWriteAllowed();
	let normalizedUrl;
	if (patch.feedUrl !== void 0) {
		const checked = validateIcalFeedUrl(patch.feedUrl);
		if (!checked.ok || !checked.normalizedUrl) throw new Error(checked.error ?? "Невалідний URL iCal-календаря");
		normalizedUrl = checked.normalizedUrl;
	}
	setState((s) => {
		const target = s.listings.find((l) => l.id === listingId && !isListingDeleted(l));
		if (!target) throw new Error("Об'єкт не знайдено");
		assertCanManageListing(s, target);
		const ts = now();
		return patchListing(s, listingId, (l) => ({
			...l,
			icalFeeds: (l.icalFeeds ?? []).map((f) => f.id === feedId ? {
				...f,
				...normalizedUrl !== void 0 ? { feedUrl: normalizedUrl } : {},
				...patch.label !== void 0 ? { label: patch.label.trim() || f.label } : {},
				...patch.sourcePlatform !== void 0 ? { sourcePlatform: patch.sourcePlatform } : {},
				...patch.enabled !== void 0 ? { enabled: patch.enabled } : {},
				updatedAt: ts
			} : f),
			updatedAt: ts
		}));
	});
}
function deleteListingIcalFeed(listingId, feedId) {
	assertCommercialWriteAllowed();
	setState((s) => {
		const target = s.listings.find((l) => l.id === listingId && !isListingDeleted(l));
		if (!target) throw new Error("Об'єкт не знайдено");
		assertCanManageListing(s, target);
		const ts = now();
		return patchListing(s, listingId, (l) => ({
			...l,
			icalFeeds: (l.icalFeeds ?? []).filter((f) => f.id !== feedId),
			icalBlocks: (l.icalBlocks ?? []).filter((b) => b.feedId !== feedId),
			updatedAt: ts
		}));
	});
}
function applyListingIcalSyncResult(listingId, feedId, result) {
	const ts = result.syncedAt ?? now();
	setState((s) => {
		if (!s.listings.find((l) => l.id === listingId && !isListingDeleted(l))) return s;
		return patchListing(s, listingId, (l) => {
			const otherBlocks = (l.icalBlocks ?? []).filter((b) => b.feedId !== feedId);
			const nextBlocks = result.ok ? [...otherBlocks, ...result.blocks] : l.icalBlocks ?? [];
			return {
				...l,
				icalBlocks: nextBlocks,
				icalFeeds: (l.icalFeeds ?? []).map((f) => f.id === feedId ? {
					...f,
					lastSyncedAt: ts,
					lastSyncStatus: result.ok ? "ok" : "error",
					lastSyncError: result.ok ? "" : result.error,
					eventsCount: result.ok ? result.blocks.length : f.eventsCount,
					updatedAt: ts
				} : f),
				updatedAt: ts
			};
		});
	});
}
/**
* Syncs an external iCal feed via `/api/ical/sync` (or directly parses `rawIcsText` when provided).
* Replaces blocks for that feed cleanly without duplicates and records last sync timestamp / errors.
*/
async function syncListingIcalFeed(listingId, feedId, opts) {
	assertCommercialWriteAllowed();
	const s = getState();
	const listing = s.listings.find((l) => l.id === listingId && !isListingDeleted(l));
	if (!listing) throw new Error("Об'єкт не знайдено");
	assertCanManageListing(s, listing);
	const feed = (listing.icalFeeds ?? []).find((f) => f.id === feedId);
	if (!feed) throw new Error("Зовнішній календар не знайдено");
	const syncedAt = now();
	if (typeof opts?.rawIcsText === "string") try {
		if (!/BEGIN:VCALENDAR/i.test(opts.rawIcsText)) throw new Error("Некоректний формат iCal (відсутній BEGIN:VCALENDAR).");
		const events = parseIcsEvents(opts.rawIcsText);
		const blocks = buildBlocksFromIcsEvents(listingId, feedId, feed.sourcePlatform, events, syncedAt);
		applyListingIcalSyncResult(listingId, feedId, {
			ok: true,
			blocks,
			syncedAt
		});
		return {
			ok: true,
			eventsCount: blocks.length
		};
	} catch (err) {
		const msg = err instanceof Error ? err.message : "Помилка імпорту iCal";
		applyListingIcalSyncResult(listingId, feedId, {
			ok: false,
			error: msg,
			syncedAt
		});
		return {
			ok: false,
			eventsCount: 0,
			error: msg
		};
	}
	try {
		const headers = { "content-type": "application/json" };
		if (opts?.accessToken) headers["authorization"] = `Bearer ${opts.accessToken}`;
		const res = await fetch("/api/ical/sync", {
			method: "POST",
			headers,
			body: JSON.stringify({
				listingId,
				feedId,
				feedUrl: feed.feedUrl,
				sourcePlatform: feed.sourcePlatform
			})
		});
		const data = await res.json();
		if (!res.ok || !data.ok) {
			const msg = data.error || `Помилка синхронізації (HTTP ${res.status})`;
			applyListingIcalSyncResult(listingId, feedId, {
				ok: false,
				error: msg,
				syncedAt
			});
			return {
				ok: false,
				eventsCount: 0,
				error: msg
			};
		}
		const blocks = Array.isArray(data.blocks) ? data.blocks : [];
		applyListingIcalSyncResult(listingId, feedId, {
			ok: true,
			blocks,
			syncedAt: data.syncedAt ?? syncedAt
		});
		return {
			ok: true,
			eventsCount: blocks.length
		};
	} catch (err) {
		const msg = err instanceof Error ? err.message : "Не вдалося виконати запит синхронізації";
		applyListingIcalSyncResult(listingId, feedId, {
			ok: false,
			error: msg,
			syncedAt
		});
		return {
			ok: false,
			eventsCount: 0,
			error: msg
		};
	}
}
/**
* Admin rejects a host's pending commission payment claim (e.g. funds not received or wrong reference)
* and notifies the host with the reason so they can submit a corrected transfer.
*/
function rejectCommissionSettlementClaim(claimId, reason) {
	assertCommercialWriteAllowed({ adminOnly: true });
	const cleanReason = reason.trim();
	if (cleanReason.length < 3) throw new Error("Вкажіть причину відхилення (мін. 3 символи).");
	const snap = getState();
	const claim = getCommissionSettlementClaims(snap).find((c) => c.id === claimId);
	if (!claim) throw new Error("Заявку на підтвердження оплати не знайдено.");
	if (claim.status !== "pending_review") throw new Error("Цю заявку вже оброблено.");
	const hasLegacyTicket = snap.tickets.some((t) => t.id === claimId);
	let nextPatch;
	let auditEntry;
	let reviewedAt = "";
	let reviewedBy = "Адміністратор";
	setState((s) => {
		const ts = now();
		reviewedAt = ts;
		const actor = currentUser(s)?.name ?? "Адміністратор";
		reviewedBy = actor;
		const reviewMsg = {
			from: "support",
			text: `${SETTLEMENT_REVIEW_PREFIX}${JSON.stringify({
				status: "rejected",
				rejectionReason: cleanReason,
				reviewedBy: actor,
				reviewedAt: ts
			})}`,
			at: ts
		};
		const nextClaims = (s.settlementClaims ?? []).map((cl) => cl.id === claimId ? {
			...cl,
			status: "rejected",
			rejectionReason: cleanReason,
			reviewedBy: actor,
			reviewedAt: ts
		} : cl);
		const nextTickets = s.tickets.map((t) => {
			if (t.id !== claimId) return t;
			const messages = [...t.messages, reviewMsg];
			nextPatch = {
				status: "resolved",
				messages,
				updatedAt: ts
			};
			return {
				...t,
				status: "resolved",
				messages,
				updatedAt: ts
			};
		});
		const nextState = {
			...s,
			settlementClaims: nextClaims,
			tickets: nextTickets
		};
		auditEntry = makeAuditEntry(nextState, `Відхилено заявку на оплату комісії (${claim.bookingId})`, `${claim.reference} · ${cleanReason}`);
		return audit(nextState, auditEntry.action, auditEntry.target, "success", auditEntry);
	});
	if (canWriteSupabase()) {
		const hasDedicatedRow = (snap.settlementClaims ?? []).some((c) => c.id === claimId);
		if (hasDedicatedRow && isDedicatedSettlementClaimsTableAvailable()) persistSettlementClaimDecision(claimId, {
			status: "rejected",
			reviewedBy,
			reviewedAt,
			rejectionReason: cleanReason
		}, auditEntry, authSession.uid ?? void 0).catch((err) => {
			reportAsyncError(err, "Не вдалося відхилити заявку");
			refreshFromSupabase();
		});
		if (hasLegacyTicket && nextPatch) persistTicketPatch(claimId, nextPatch, hasDedicatedRow ? void 0 : auditEntry, authSession.uid ?? void 0).catch((err) => {
			reportAsyncError(err, "Не вдалося відхилити заявку");
			refreshFromSupabase();
		});
	}
	const host = getState().users.find((u) => u.id === claim.hostId || claim.hostUid && u.uid === claim.hostUid);
	emitCommercialNotification({
		userId: claim.hostId,
		userUid: claim.hostUid ?? claim.hostId,
		role: "host",
		event: "commission_claim_rejected",
		title: `Оплату комісії не підтверджено (${claim.bookingId})`,
		body: `Адміністратор відхилив заявку за референсом ${claim.reference}: ${cleanReason}. Перевірте дані переказу та надішліть підтвердження повторно.`,
		emailTo: host?.email,
		link: "/host/commissions",
		bookingId: claim.bookingId
	});
}
/** Admin manually adjusts an erroneous commission accrual with mandatory reason & author audit log. */
function adjustCommissionEntry(entryId, newAmount, reason) {
	assertCommercialWriteAllowed({ adminOnly: true });
	const cleanAmount = Math.round(Number(newAmount));
	if (!Number.isFinite(cleanAmount) || cleanAmount < 0) throw new Error("Нова сума комісії не може бути від'ємною.");
	const cleanReason = reason.trim();
	if (cleanReason.length < 5) throw new Error("Для коригування комісії обов'язково вкажіть причину (щонайменше 5 символів).");
	let updatedEntry;
	let oldAmount = 0;
	setState((s) => {
		const entry = (s.commissionEntries ?? []).find((c) => c.id === entryId);
		if (!entry) throw new Error("Запис комісії не знайдено.");
		oldAmount = entry.commissionAmount;
		const actor = currentUser(s)?.name ?? "Адміністратор";
		const ts = now();
		const todayIso = ts.slice(0, 10);
		const nextStatus = cleanAmount === 0 ? "waived" : entry.paidAmount >= cleanAmount ? "paid" : entry.dueAt < todayIso ? "overdue" : entry.paidAmount > 0 ? "partial" : "unpaid";
		updatedEntry = {
			...entry,
			commissionAmount: cleanAmount,
			status: nextStatus,
			adjustmentReason: cleanReason,
			adjustedBy: actor,
			adjustedAt: ts,
			updatedAt: ts
		};
		const nextState = {
			...s,
			commissionEntries: (s.commissionEntries ?? []).map((c) => c.id === entryId ? updatedEntry : c)
		};
		const auditRec = makeAuditEntry(nextState, `Скориговано комісію: ${oldAmount} -> ${cleanAmount} ${entry.currency}`, `${entry.bookingId} (${cleanReason})`);
		return audit(nextState, auditRec.action, auditRec.target, "success", auditRec);
	});
	if (canWriteSupabase() && updatedEntry) persistAdjustCommissionEntry(entryId, cleanAmount, cleanReason).catch((err) => {
		reportAsyncError(err, "Не вдалося зберегти коригування комісії");
		refreshFromSupabase();
	});
	if (updatedEntry) {
		const entrySnap = updatedEntry;
		const host = getState().users.find((u) => u.id === entrySnap.hostId || u.uid === entrySnap.hostUid);
		emitCommercialNotification({
			userId: entrySnap.hostId,
			userUid: entrySnap.hostUid ?? entrySnap.hostId,
			role: "host",
			event: "commission_adjusted",
			title: `Комісію скориговано (${entrySnap.bookingId})`,
			body: `Адміністратор змінив суму комісії з ${oldAmount} на ${cleanAmount} ${entrySnap.currency}. Причина: ${cleanReason}.`,
			emailTo: host?.email,
			link: "/host/commissions",
			bookingId: entrySnap.bookingId
		});
	}
}
/**
* Admin sets or resets an individual commission percentage for a specific host.
* Applies ONLY to future bookings — existing bookings keep their locked rate.
*/
function setHostCommissionOverride(hostId, pct, reason = "") {
	assertCommercialWriteAllowed({ adminOnly: true });
	if (pct !== null && (!Number.isFinite(pct) || pct < 0 || pct > 50)) throw new Error("Індивідуальна комісія власника повинна бути від 0% до 50%.");
	const normalized = pct === null ? null : Math.round(pct * 100) / 100;
	let rateChange;
	let resolvedHostId = hostId;
	setState((s) => {
		const host = s.users.find((u) => u.id === hostId || u.uid === hostId);
		if (!host) throw new Error("Власника не знайдено.");
		resolvedHostId = host.id;
		const actor = currentUser(s)?.name ?? "Адміністратор";
		const ts = now();
		const oldVal = typeof host.commissionOverridePct === "number" ? host.commissionOverridePct : null;
		rateChange = {
			id: uid("crh"),
			scope: "host",
			targetId: host.id,
			targetLabel: `Власник: ${host.name}`,
			oldPct: oldVal,
			newPct: normalized,
			reason: reason.trim() || (normalized === null ? "Скинуто індивідуальну комісію власника (лише майбутні бронювання)" : `Встановлено індивідуальну комісію ${normalized}% (лише майбутні бронювання)`),
			changedBy: actor,
			...authSession.uid ? { changedByUid: authSession.uid } : {},
			changedAt: ts
		};
		const nextState = {
			...s,
			users: s.users.map((u) => u.id === host.id ? {
				...u,
				commissionOverridePct: normalized
			} : u),
			commissionRateHistory: [rateChange, ...s.commissionRateHistory ?? []]
		};
		const auditRec = makeAuditEntry(nextState, normalized === null ? "Скинуто індивідуальну комісію власника" : `Індивідуальна комісія власника: ${normalized}%`, host.name);
		return audit(nextState, auditRec.action, auditRec.target, "success", auditRec);
	});
	if (canWriteSupabase()) persistSetHostCommissionOverride(resolvedHostId, normalized, reason.trim()).catch((err) => {
		reportAsyncError(err, "Не вдалося оновити індивідуальну комісію власника");
		refreshFromSupabase();
	});
}
/**
* Admin restricts or restores NEW bookings for a host (e.g. overdue commission debt).
* CRITICAL: Never cancels or modifies already confirmed bookings!
*/
function setHostBookingRestriction(hostId, restricted, reason = "") {
	assertCommercialWriteAllowed({ adminOnly: true });
	const cleanReason = reason.trim() || (restricted ? "Обмеження нових бронювань через прострочену заборгованість по комісії ROVVELA" : "");
	let targetHost;
	setState((s) => {
		const host = s.users.find((u) => u.id === hostId || u.uid === hostId);
		if (!host) throw new Error("Власника не знайдено.");
		targetHost = host;
		const ts = now();
		const nextUsers = s.users.map((u) => {
			if (u.id !== host.id) return u;
			const copy = {
				...u,
				newBookingsRestricted: restricted
			};
			if (restricted) {
				copy.restrictionReason = cleanReason;
				copy.restrictedAt = ts;
			} else {
				delete copy.restrictionReason;
				delete copy.restrictedAt;
			}
			return copy;
		});
		const nextState = {
			...s,
			users: nextUsers
		};
		const auditRec = makeAuditEntry(nextState, restricted ? "Обмежено прийом нових бронювань власника" : "Знято обмеження нових бронювань власника", `${host.name}${cleanReason ? ` — ${cleanReason}` : ""}`);
		return audit(nextState, auditRec.action, auditRec.target, "success", auditRec);
	});
	if (canWriteSupabase() && targetHost) persistSetHostBookingRestriction(targetHost.id, restricted, cleanReason).catch((err) => {
		reportAsyncError(err, "Не вдалося оновити обмеження власника");
		refreshFromSupabase();
	});
	if (targetHost) {
		const hostSnap = targetHost;
		emitCommercialNotification({
			userId: hostSnap.id,
			userUid: hostSnap.uid ?? hostSnap.id,
			role: "host",
			event: restricted ? "host_bookings_restricted" : "host_bookings_restored",
			title: restricted ? "Прийом нових бронювань тимчасово обмежено" : "Прийом нових бронювань відновлено",
			body: restricted ? `${cleanReason}. Уже підтверджені бронювання гостей залишаються чинними.` : "Обмеження на прийом нових бронювань знято. Дякуємо за врегулювання розрахунків.",
			emailTo: hostSnap.email,
			link: "/host/commissions"
		});
	}
}
/**
* Scheduled / manual automation cycle for:
* 1) Upcoming check-in reminders (traveler & host).
* 2) Post-checkout stay confirmation requests (confirmed/checked_in -> awaiting_stay_confirmation + deadline).
* 3) Reminders for unanswered stay confirmations.
* 4) Escalating unanswered stays past deadline to "needs_review" (NEVER auto-completing from silence!).
* 5) Commission due-date reminders, overdue transition, overdue reminders, and restricting NEW bookings
*    for hosts with overdue debt beyond `overdueRestrictionDays` (never cancelling confirmed bookings).
*/
function runStayAndCommissionAutomation(referenceDateIso) {
	const refDate = referenceDateIso && isValidISODate(referenceDateIso) ? referenceDateIso : toISODate(/* @__PURE__ */ new Date());
	const ts = now();
	const summary = {
		checkInReminders: 0,
		stayConfirmationRequested: 0,
		stayConfirmationReminders: 0,
		escalatedToReview: 0,
		markedOverdue: 0,
		commissionReminders: 0,
		overdueNotices: 0,
		hostsRestricted: 0
	};
	const pendingNotifications = [];
	setState((s) => {
		const windowDays = Math.max(1, Number(s.settings.stayConfirmationWindowDays ?? 5));
		const restrictDays = Math.max(1, Number(s.settings.overdueRestrictionDays ?? 14));
		const existingNotifs = s.notifications ?? [];
		const hasEventForBooking = (role, event, bookingId, dedupeKey) => existingNotifs.some((n) => dedupeKey && n.dedupeKey === dedupeKey && n.role === role || n.role === role && n.event === event && n.bookingId === bookingId);
		const listingTitleOf = (id) => s.listings.find((l) => l.id === id)?.title ?? "Об'єкт";
		const userOf = (id, uId) => s.users.find((u) => u.id === id || uId && u.uid === uId);
		const tomorrowIso = addDays(refDate, 1);
		const nextBookings = s.bookings.map((b) => {
			if (b.isTest) return b;
			const title = listingTitleOf(b.listingId);
			const traveler = userOf(b.travelerId, b.travelerUid);
			const host = userOf(b.hostId, b.hostUid);
			if (b.status === "confirmed" && b.from === tomorrowIso) {
				if (!hasEventForBooking("traveler", "checkin_reminder", b.id, `checkin_reminder:traveler:${b.id}`)) {
					summary.checkInReminders += 1;
					pendingNotifications.push({
						userId: b.travelerId,
						userUid: b.travelerUid ?? b.travelerId,
						role: "traveler",
						event: "checkin_reminder",
						title: `Нагадування про заїзд (${b.id})`,
						body: `Ваш заїзд у «${title}» заплановано на ${b.from}. Оплата проживання (${b.total} ${b.currency ?? "UAH"}) здійснюється безпосередньо власнику за вашою домовленістю.`,
						...traveler?.email ? { emailTo: traveler.email } : {},
						link: buildBookingDeepLink("traveler", b.id),
						bookingId: b.id,
						dedupeKey: `checkin_reminder:traveler:${b.id}`
					});
				}
				if (!hasEventForBooking("host", "checkin_reminder", b.id, `checkin_reminder:host:${b.id}`)) pendingNotifications.push({
					userId: b.hostId,
					userUid: b.hostUid ?? b.hostId,
					role: "host",
					event: "checkin_reminder",
					title: `Найближчий заїзд гостя (${b.id})`,
					body: `Гість заїжджає в «${title}» ${b.from}. Після дати виїзду (${b.to}) підтвердьте в кабінеті власника, чи відбулося проживання.`,
					...host?.email ? { emailTo: host.email } : {},
					link: buildBookingDeepLink("host", b.id),
					bookingId: b.id,
					dedupeKey: `checkin_reminder:host:${b.id}`
				});
			}
			if ((b.status === "confirmed" || b.status === "checked_in") && b.to <= refDate) {
				const deadline = addDays(b.to, windowDays);
				summary.stayConfirmationRequested += 1;
				pendingNotifications.push({
					userId: b.hostId,
					userUid: b.hostUid ?? b.hostId,
					role: "host",
					event: "stay_confirmation_request",
					title: `Підтвердіть проживання (${b.id})`,
					body: `Дата виїзду за бронюванням «${title}» (${b.to}) настала. Позначте в кабінеті власника, чи відбулося проживання.`,
					...host?.email ? { emailTo: host.email } : {},
					link: buildBookingDeepLink("host", b.id),
					bookingId: b.id,
					dedupeKey: `stay_confirmation_request:host:${b.id}`
				});
				return {
					...b,
					status: "awaiting_stay_confirmation",
					stayConfirmationRequestedAt: ts,
					stayConfirmationDeadline: deadline,
					lifecycleEvents: appendBookingEvent(b.lifecycleEvents, {
						type: "stay_confirmation_requested",
						actorRole: "system",
						actorName: "ROVVELA",
						note: "Очікується підтвердження власника після дати виїзду"
					}, ts)
				};
			}
			if (b.status === "awaiting_stay_confirmation") {
				if ((b.hostStayConfirmation ?? "pending") === "pending" && !hasEventForBooking("host", "stay_confirmation_reminder", b.id, `stay_confirmation_reminder:host:${b.id}`)) {
					summary.stayConfirmationReminders += 1;
					pendingNotifications.push({
						userId: b.hostId,
						userUid: b.hostUid ?? b.hostId,
						role: "host",
						event: "stay_confirmation_reminder",
						title: `Нагадування: підтвердіть проживання (${b.id})`,
						body: `Будь ласка, позначте в кабінеті власника, чи відбулося проживання в «${title}» (${b.from} — ${b.to}).`,
						...host?.email ? { emailTo: host.email } : {},
						link: buildBookingDeepLink("host", b.id),
						bookingId: b.id,
						dedupeKey: `stay_confirmation_reminder:host:${b.id}`
					});
				}
			}
			return b;
		});
		const hostsToRestrict = /* @__PURE__ */ new Set();
		const reminderCutoff = addDays(refDate, 3);
		const restrictionCutoff = addDays(refDate, -restrictDays);
		const nextEntries = (s.commissionEntries ?? []).map((entry) => {
			const remaining = Math.max(0, entry.commissionAmount - entry.paidAmount);
			if (remaining <= 0 || entry.status === "paid" || entry.status === "waived" || entry.status === "cancelled") return entry;
			const host = userOf(entry.hostId, entry.hostUid);
			let nextStatus = entry.status;
			if (entry.dueAt < refDate) {
				if (entry.status !== "overdue") {
					nextStatus = "overdue";
					summary.markedOverdue += 1;
				}
				if (!hasEventForBooking("host", "commission_overdue", entry.bookingId, `commission_overdue:host:${entry.bookingId}`)) {
					summary.overdueNotices += 1;
					pendingNotifications.push({
						userId: entry.hostId,
						userUid: entry.hostUid ?? entry.hostId,
						role: "host",
						event: "commission_overdue",
						title: `Прострочено сплату комісії (${entry.bookingId})`,
						body: `Комісія ${remaining} ${entry.currency} за бронювання ${entry.bookingId} прострочена (строк: ${entry.dueAt}). Перерахуйте комісію, щоб уникнути обмеження нових бронювань.`,
						...host?.email ? { emailTo: host.email } : {},
						link: buildBookingDeepLink("host", entry.bookingId, "commissions"),
						bookingId: entry.bookingId,
						dedupeKey: `commission_overdue:host:${entry.bookingId}`
					});
				}
				if (entry.dueAt <= restrictionCutoff) hostsToRestrict.add(entry.hostId);
			} else if (entry.dueAt <= reminderCutoff) {
				if (!hasEventForBooking("host", "commission_due_reminder", entry.bookingId, `commission_due_reminder:host:${entry.bookingId}`)) {
					summary.commissionReminders += 1;
					pendingNotifications.push({
						userId: entry.hostId,
						userUid: entry.hostUid ?? entry.hostId,
						role: "host",
						event: "commission_due_reminder",
						title: entry.dueAt === refDate ? `Сьогодні строк сплати комісії (${entry.bookingId})` : `Нагадування про сплату комісії (${entry.bookingId})`,
						body: `До сплати залишилось ${remaining} ${entry.currency} за бронювання ${entry.bookingId}. Кінцевий строк: ${entry.dueAt}.`,
						...host?.email ? { emailTo: host.email } : {},
						link: buildBookingDeepLink("host", entry.bookingId, "commissions"),
						bookingId: entry.bookingId,
						dedupeKey: `commission_due_reminder:host:${entry.bookingId}`
					});
				}
			}
			return nextStatus !== entry.status ? {
				...entry,
				status: nextStatus,
				updatedAt: ts
			} : entry;
		});
		const nextUsers = s.users.map((u) => {
			if (hostsToRestrict.has(u.id) && !u.newBookingsRestricted) {
				summary.hostsRestricted += 1;
				pendingNotifications.push({
					userId: u.id,
					userUid: u.uid ?? u.id,
					role: "host",
					event: "host_bookings_restricted",
					title: "Прийом нових бронювань обмежено через прострочення комісії",
					body: `Через прострочення сплати комісії ROVVELA понад ${restrictDays} дн. прийом нових бронювань тимчасово обмежено. Уже підтверджені бронювання залишаються чинними.`,
					...u.email ? { emailTo: u.email } : {},
					link: "/host/commissions",
					dedupeKey: `host_bookings_restricted:host:${u.id}`
				});
				return {
					...u,
					newBookingsRestricted: true,
					restrictionReason: `Автоматичне обмеження через прострочення комісії понад ${restrictDays} дн.`,
					restrictedAt: ts
				};
			}
			return u;
		});
		return {
			...s,
			bookings: nextBookings,
			commissionEntries: nextEntries,
			users: nextUsers
		};
	});
	for (const n of pendingNotifications) emitCommercialNotification(n);
	if (canWriteSupabase() && authSession.isAdmin) persistRunStayAndCommissionAutomation(refDate).catch(() => {});
	return summary;
}
//#endregion
export { isSettlementClaimTicket as $, startNewDraft as $t, fetchAuthProviderAvailability as A, replyUserTicket as At, getPendingClaimAmountForEntry as B, sendTravelerMessage as Bt, currentUser as C, recordCommissionPayment as Ct, editListingAsDraft as D, rejectBooking as Dt, disablePushNotifications as E, registerWithEmailAccount as Et, getCurrentHostAgreementVersion as F, saveDraft as Ft, hostPause as G, setHostCommissionOverride as Gt, getSupabaseBrowserClient as H, setBlockedDatesBatch as Ht, getLegalDocList as I, saveDraftNow as It, interpolateOperatorRequisites as J, setRole as Jt, initPwaRuntime as K, setMinNights as Kt, getLockedBookingsForAvailability as L, saveHostPayoutSettings as Lt, getAccessToken as M, resendEmailVerification as Mt, getCommissionSettlementClaims as N, rotateListingIcalToken as Nt, emptyForm as O, rejectCommissionSettlementClaim as Ot, getCurrentAuthUser as P, runStayAndCommissionAutomation as Pt, isPushSupported as Q, showBrowserNotification as Qt, getNotificationPermission as R, sendResetPasswordEmail as Rt, createTicket as S, verifyServerAdminAccess as Sn, photo_terrace_1797012158998_default as St, deleteListingIcalFeed as T, refreshFromSupabase as Tt, getSupabaseUrl as U, setBookingStatus as Ut, getState as V, setBasePrice as Vt, hasAcceptedCurrentHostAgreement as W, setHostBookingRestriction as Wt, isHostOfRecord as X, setTicketStatus as Xt, isDemoListingRecord as Y, setSeasonal as Yt, isOwnerOfListing as Z, setUserStatus as Zt, cn as _, useApp as _n, photo_guesthouse_1797012145834_default as _t, addListingIcalFeed as a, toggleBlockedDate as an, markAppNotificationsRead as at, consumePendingOAuthRole as b, useCatalogSync as bn, photo_rvpark_1797012159113_default as bt, adminDeleteBooking as c, toggleRegion as cn, moderate as ct, approveCommissionSettlementClaim as d, updateLegalDocument as dn, photo_apartment_1797012146191_default as dt, submitCombinedCommissionPaymentClaim as en, isSupabaseConfigured as et, canUseTestMode as f, updateListingCommissionOverride as fn, photo_camping_1797012146543_default as ft, clearDraft as g, upsertSeasonalPrice as gn, photo_glamping_1797012146415_default as gt, classifySupabaseError as h, updateSettings as hn, photo_firepit_1797012159798_default as ht, activateHostCapability as i, syncListingIcalFeed as in, logoutAccount as it, fetchPaymentStatus as j, reportListing as jt, enablePushNotifications as k, replyTicket as kt, adminDeleteUser as l, triggerPwaInstall as ln, normalizeListingForm as lt, checkEmailVerification as m, updateProfile as mn, photo_cottage_1797012145716_default as mt, acceptHostLegalAgreement as n, submitHostCommissionPaymentClaim as nn, loginWithEmailAccount as nt, addReview as o, toggleCategory as on, markSingleNotificationRead as ot, cancelBookingWithPolicyRefund as p, updateListingIcalFeed as pn, photo_caravan_1797012158224_default as pt, initSupabaseSync as q, setPasswordRecoveryMode as qt, acceptLegalDocuments as r, syncAuthCallbackSession as rn, loginWithGoogle as rt, adjustCommissionEntry as s, toggleFavorite as sn, markThreadRead as st, Button as t, submitDraftAsync as tn, isTravelerOfRecord as tt, applyPwaUpdate as u, updateHostPaymentStatus as un, onSaveError as ut, completeAuthCallback as v, useAuthSession as vn, photo_house_1797012145723_default as vt, deleteListing as w, recordSupabaseDiagnosticError as wt, createBooking as x, usePwaState as xn, photo_tent_1797012147049_default as xt, confirmOwnerStayOutcome as y, useBookingLocks as yn, photo_motorhome_1797012157500_default as yt, getOrCreateListingIcalToken as z, sendThreadMessage as zt };
