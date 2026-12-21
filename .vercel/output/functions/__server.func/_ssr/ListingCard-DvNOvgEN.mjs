import { C as defaultRadiusForSettlement, D as findNearestSettlement, H as money, V as loadUkraineGeoCatalog, a as CATEGORY_MAP, tt as settlementShortType } from "./ssr.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { $t as toggleFavorite, g as cn, sn as useApp } from "./store-nEass7mt.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-DRrgG5qj~AdminAnalyticsAndPeople-BvjrPTKo~AdminInven~eck2eb0e+[...].mjs";
import { t as Heart } from "../_libs/lucide-react14.mjs";
import { t as MapPin } from "../_libs/lucide-react45.mjs";
import { t as Star } from "../_libs/lucide-react58.mjs";
import { t as Users } from "../_libs/lucide-react62.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/ListingCard-DvNOvgEN.js
var import_jsx_runtime = require_jsx_runtime();
var USER_LOCATION_KEY = "rovvela_user_location_v1";
var SEARCH_CONTEXT_KEY = "rovvela_active_search_v1";
var LOCATION_TTL_MS = 18e5;
function readStoredUserLocation() {
	if (typeof window === "undefined") return null;
	try {
		const raw = window.sessionStorage.getItem(USER_LOCATION_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw);
		if (typeof parsed?.lat !== "number" || typeof parsed?.lng !== "number" || !Number.isFinite(parsed.lat) || !Number.isFinite(parsed.lng)) return null;
		if (typeof parsed.detectedAt === "number" && Date.now() - parsed.detectedAt > LOCATION_TTL_MS) {
			window.sessionStorage.removeItem(USER_LOCATION_KEY);
			return null;
		}
		return parsed;
	} catch {
		return null;
	}
}
function saveStoredUserLocation(loc) {
	if (typeof window === "undefined") return;
	try {
		if (!loc) window.sessionStorage.removeItem(USER_LOCATION_KEY);
		else window.sessionStorage.setItem(USER_LOCATION_KEY, JSON.stringify(loc));
	} catch {}
}
function readActiveSearchContext() {
	if (typeof window === "undefined") return {};
	try {
		const raw = window.sessionStorage.getItem(SEARCH_CONTEXT_KEY);
		if (!raw) return {};
		const parsed = JSON.parse(raw);
		return parsed && typeof parsed === "object" ? parsed : {};
	} catch {
		return {};
	}
}
function saveActiveSearchContext(ctx) {
	if (typeof window === "undefined") return;
	try {
		if (!Object.values(ctx).some((v) => v !== void 0 && v !== "" && v !== 0 && v !== null)) window.sessionStorage.removeItem(SEARCH_CONTEXT_KEY);
		else window.sessionStorage.setItem(SEARCH_CONTEXT_KEY, JSON.stringify(ctx));
	} catch {}
}
function getCurrentPositionOnce(options) {
	return new Promise((resolve, reject) => {
		navigator.geolocation.getCurrentPosition(resolve, reject, options);
	});
}
function isLocalhostHost() {
	if (typeof window === "undefined") return true;
	const host = window.location.hostname.toLowerCase();
	return host === "localhost" || host === "127.0.0.1" || host === "::1";
}
function isEmbeddedIframeContext() {
	if (typeof window === "undefined") return false;
	try {
		return window.self !== window.top;
	} catch {
		return true;
	}
}
function isPolicyBlockedGeolocationError(err) {
	const msg = String(err?.message ?? "").toLowerCase();
	if (msg.includes("permissions policy") || msg.includes("feature policy") || msg.includes("disabled in this document") || msg.includes("has been blocked")) return true;
	return isEmbeddedIframeContext();
}
async function reverseGeocodeFallback(lat, lng) {
	if (typeof fetch !== "function") return "";
	try {
		const controller = new AbortController();
		const timer = window.setTimeout(() => controller.abort(), 5e3);
		const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lng))}&accept-language=uk`, { signal: controller.signal });
		window.clearTimeout(timer);
		if (!res.ok) return "";
		const data = await res.json();
		return data.address?.city ?? data.address?.town ?? data.address?.village ?? data.address?.hamlet ?? data.address?.municipality ?? data.address?.state ?? "";
	} catch {
		return "";
	}
}
/**
* Unified cross-device user geolocation service (Desktop, iPhone Safari, Android Chrome).
* 1. Validates browser support & secure HTTPS context.
* 2. Requests GPS position with progressive fallback to network accuracy if indoor GPS times out.
* 3. Resolves coordinates to the nearest Ukrainian settlement (with Nominatim fallback outside Ukraine).
* 4. Persists the resolved location in sessionStorage so Map, List, Search, and Listing pages stay in sync.
*/
async function detectUserLocationAndSettlement(opts = {}) {
	if (typeof navigator === "undefined" || !("geolocation" in navigator)) return {
		ok: false,
		reason: "unsupported",
		message: "Ваш браузер не підтримує визначення місцезнаходження."
	};
	if (typeof window !== "undefined" && window.isSecureContext === false && !isLocalhostHost()) return {
		ok: false,
		reason: "insecure_context",
		message: "Геолокація працює лише через захищене з'єднання HTTPS."
	};
	let position;
	try {
		position = await getCurrentPositionOnce({
			enableHighAccuracy: true,
			timeout: 9e3,
			maximumAge: 6e4
		});
	} catch (firstErr) {
		if (firstErr?.code === 1) return {
			ok: false,
			reason: "permission_denied",
			blockedByPolicy: isPolicyBlockedGeolocationError(firstErr),
			message: "Доступ до геолокації заборонено. Дозвольте визначення місцезнаходження в налаштуваннях браузера."
		};
		try {
			position = await getCurrentPositionOnce({
				enableHighAccuracy: false,
				timeout: 1e4,
				maximumAge: 3e5
			});
		} catch (secondErr) {
			const retryCode = secondErr?.code;
			if (retryCode === 1) return {
				ok: false,
				reason: "permission_denied",
				blockedByPolicy: isPolicyBlockedGeolocationError(secondErr),
				message: "Доступ до геолокації заборонено. Дозвольте визначення місцезнаходження в налаштуваннях браузера."
			};
			if (retryCode === 3) return {
				ok: false,
				reason: "timeout",
				message: "Час очікування геолокації вичерпано. Перевірте GPS і спробуйте ще раз."
			};
			if (retryCode === 2) return {
				ok: false,
				reason: "position_unavailable",
				message: "Не вдалося визначити координати. Перевірте геолокацію пристрою або інтернет."
			};
			return {
				ok: false,
				reason: "unknown",
				message: "Не вдалося визначити ваше місцезнаходження. Спробуйте ще раз."
			};
		}
	}
	const lat = position.coords.latitude;
	const lng = position.coords.longitude;
	return resolveSettlementFromCoordinates(lat, lng, Number.isFinite(position.coords.accuracy) ? position.coords.accuracy : void 0, opts);
}
async function resolveSettlementFromCoordinates(lat, lng, accuracyMeters, opts, extra) {
	const approximate = Boolean(extra?.approximate);
	const label = approximate ? "Ви тут (приблизно)" : "Ви тут";
	const activeIndex = opts.geoIndex ?? await loadUkraineGeoCatalog().catch(() => null);
	const nearest = activeIndex ? findNearestSettlement(activeIndex, lat, lng, {
		maxRadiusKm: 120,
		disabledRegions: opts.disabledRegions
	}) : null;
	if (nearest) {
		const s = nearest.settlement;
		const radiusKm = Math.max(25, defaultRadiusForSettlement(s.type));
		const prefix = s.type ? `${settlementShortType(s.type)} ` : "";
		const distText = !approximate && nearest.distanceKm >= .5 ? ` (${nearest.distanceKm} км від вас)` : "";
		const location = {
			lat,
			lng,
			...accuracyMeters !== void 0 ? { accuracyMeters } : {},
			label,
			settlementName: s.name,
			settlementCode: s.code,
			settlementType: s.type,
			radiusKm,
			distanceKm: nearest.distanceKm,
			detectedAt: Date.now()
		};
		saveStoredUserLocation(location);
		return {
			ok: true,
			location,
			inUkraine: true,
			approximate,
			message: approximate ? `Визначено приблизне місцезнаходження: ${prefix}${s.name}` : `Визначено місцезнаходження: ${prefix}${s.name}${distText}`
		};
	}
	const fallbackName = extra?.cityHint?.trim() || await reverseGeocodeFallback(lat, lng);
	const location = {
		lat,
		lng,
		...accuracyMeters !== void 0 ? { accuracyMeters } : {},
		label,
		...fallbackName ? { settlementName: fallbackName } : {},
		detectedAt: Date.now()
	};
	saveStoredUserLocation(location);
	return {
		ok: true,
		location,
		inUkraine: false,
		approximate,
		message: fallbackName ? `Визначено${approximate ? " приблизно" : ""}: ${fallbackName}. Каталог ROVVELA охоплює житло по всій Україні.` : "Координати визначено. Оберіть населений пункт в Україні для пошуку житла."
	};
}
/**
* Fallback approximate IP-based geolocation via `/api/geo/ip-locate` when browser GPS
* is blocked (e.g., in an embedded preview iframe, denied permission, or indoor timeout).
*/
async function detectApproximateLocationByIp(opts = {}) {
	if (typeof fetch !== "function") return {
		ok: false,
		reason: "position_unavailable",
		message: "Не вдалося визначити місцезнаходження."
	};
	try {
		const controller = new AbortController();
		const timer = typeof window !== "undefined" ? window.setTimeout(() => controller.abort(), 3500) : null;
		const res = await fetch("/api/geo/ip-locate", {
			signal: controller.signal,
			headers: { accept: "application/json" }
		});
		if (timer !== null && typeof window !== "undefined") window.clearTimeout(timer);
		if (!res.ok) return {
			ok: false,
			reason: "position_unavailable",
			message: "Не вдалося визначити приблизне місцезнаходження."
		};
		const payload = await res.json();
		if (!payload?.ok || typeof payload.lat !== "number" || typeof payload.lng !== "number" || !Number.isFinite(payload.lat) || !Number.isFinite(payload.lng) || payload.lat === 0 && payload.lng === 0) return {
			ok: false,
			reason: "position_unavailable",
			message: "Не вдалося визначити приблизне місцезнаходження."
		};
		return resolveSettlementFromCoordinates(payload.lat, payload.lng, 5e3, opts, {
			approximate: true,
			cityHint: typeof payload.city === "string" ? payload.city : void 0
		});
	} catch {
		return {
			ok: false,
			reason: "position_unavailable",
			message: "Не вдалося визначити приблизне місцезнаходження."
		};
	}
}
function FavButton({ id, className }) {
	const on = useApp().favorites.includes(id);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		"aria-label": on ? "Прибрати з обраного" : "Додати до обраного",
		"aria-pressed": on,
		onClick: (e) => {
			e.preventDefault();
			e.stopPropagation();
			toggleFavorite(id);
		},
		className: cn("glass grid size-9 place-items-center rounded-full transition-transform active:scale-90", className),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heart, { className: cn("size-4 transition-colors", on && "fill-ember text-ember") })
	});
}
function ListingCard({ listing, eager = false }) {
	const app = useApp();
	const def = CATEGORY_MAP[listing.category];
	const region = app.regions.find((r) => r.id === listing.region)?.name ?? "";
	const reviews = app.reviews.filter((r) => r.listingId === listing.id && r.status !== "hidden");
	const displayRating = listing.rating > 0 && listing.reviewsCount >= reviews.length ? listing.rating : reviews.length > 0 ? Math.round(reviews.reduce((s, r) => s + r.rating, 0) / reviews.length * 10) / 10 : 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
		to: "/listing/$id",
		params: { id: listing.id },
		className: "glass-card group relative flex animate-rise flex-col overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-0.5 hover:shadow-(--shadow-float)",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative aspect-[4/3] overflow-hidden bg-secondary",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: listing.photos[0],
					alt: listing.title,
					width: 1400,
					height: 933,
					referrerPolicy: "no-referrer",
					loading: eager ? "eager" : "lazy",
					className: "size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "glass-soft absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-xs font-medium text-neutral-900",
					children: def.label
				}),
				listing.isTest && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "absolute bottom-2.5 left-2.5 rounded-full bg-amber-500/90 px-2.5 py-0.5 text-[11px] font-medium text-amber-950 shadow-sm backdrop-blur-sm",
					children: "TEST"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FavButton, {
					id: listing.id,
					className: "absolute right-2.5 top-2.5"
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-1 flex-col gap-1.5 p-3.5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "truncate font-sans text-base font-semibold tracking-normal",
						children: listing.title
					}), displayRating > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "tabular flex items-center gap-1 text-sm font-medium",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "size-3.5 fill-ember text-ember" }), displayRating.toFixed(1)]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "flex items-center gap-1 truncate text-sm text-muted-foreground",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "size-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "truncate",
						children: [
							listing.city,
							", ",
							region,
							" обл."
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-auto flex items-end justify-between pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "flex items-center gap-1 text-xs text-muted-foreground",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "size-3.5" }),
							"до ",
							listing.guests
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "tabular font-display text-lg font-semibold",
								children: money(listing.price, listing.currency)
							}),
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-muted-foreground",
								children: def.unit
							})
						]
					})]
				})
			]
		})]
	});
}
//#endregion
export { readActiveSearchContext as a, saveStoredUserLocation as c, detectUserLocationAndSettlement as i, ListingCard as n, readStoredUserLocation as o, detectApproximateLocationByIp as r, saveActiveSearchContext as s, FavButton as t };
