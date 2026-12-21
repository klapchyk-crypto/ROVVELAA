import { i as __toESM } from "../_runtime.mjs";
import { F as getCanonicalProductionRedirectUrl, N as getAppBasePath, R as hasAuthCallbackParams, m as SITE_BRAND, q as normalizeSpaInitialPath, tt as resolvePublicAssetUrl, v as buildCanonicalUrl } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast, t as Toaster } from "../_libs/sonner.mjs";
import { nt as onSaveError, z as initSupabaseSync } from "./store-Cla9U4rO.mjs";
import { n as useI18n } from "./i18n-DdBwk13G.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-Cbwxi5mn~AdminAnalyticsAndPeople-BQEpM_Po~AdminInven~h6frbg68+[...].mjs";
import { n as HeadContent, r as createRouter, t as Scripts } from "../_libs/@tanstack/react-router~router-BFssa-QP+[...].mjs";
import { t as createRootRouteWithContext } from "../_libs/@tanstack/react-router~host.listings_._id.edit-qTNkDX9K~listing._id-DWQuxHLz~router-B~iul6s90w+[...].mjs";
import { n as Outlet } from "../_libs/@tanstack/react-router~AdminLayout-CY7d-MgT~HostLayout-B8dDpgPC~TravelerLayout-C-XUHp~uwr02f2p+[...].mjs";
import { t as useRouter } from "../_libs/tanstack__react-router3.mjs";
import { n as createFileRoute, t as lazyRouteComponent } from "../_libs/tanstack__react-router7.mjs";
import { a as initPwaRuntime, r as PWAUpdateBanner, t as OfflineIndicator } from "./pwa-controls-RiRw9QEI.mjs";
import { t as Route$65 } from "./host.listings_._id.edit-BsC4VDjg.mjs";
import { n as parseHomeSearch } from "./search-Dgf-dAbR.mjs";
import { t as QueryClientProvider } from "../_libs/tanstack__react-query.mjs";
import { t as QueryClient } from "../_libs/tanstack__query-core.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/router-BFssa-QP.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var styles_default = "/assets/styles-CVfw137t.css";
function reportLovableError(error, context = {}) {
	if (typeof window === "undefined") return;
	window.__lovableEvents?.captureException?.(error, {
		source: "react_error_boundary",
		route: window.location.pathname,
		...context
	}, {
		mechanism: "react_error_boundary",
		handled: false,
		severity: "error"
	});
	const stack = error instanceof Error ? error.stack : void 0;
	window.__lovableReportRuntimeError?.({
		message: describeThrown(error),
		...stack !== void 0 && { stack },
		filename: window.location.pathname
	});
}
var MAX_SERIALIZED_LENGTH = 2e3;
function describeThrown(error) {
	if (error instanceof Response) return `Response ${error.status}${error.url ? ` at ${error.url}` : ""}`;
	if (error instanceof Error) return error.message;
	if (typeof error === "string") return error;
	const { message } = error ?? {};
	if (typeof message === "string" && message.length > 0) return message;
	try {
		return JSON.stringify(error)?.slice(0, MAX_SERIALIZED_LENGTH) ?? String(error);
	} catch {
		return String(error);
	}
}
var Toaster$1 = ({ ...props }) => {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toaster, {
		className: "toaster group",
		toastOptions: { classNames: {
			toast: "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
			description: "group-[.toast]:text-muted-foreground",
			actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
			cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground"
		} },
		...props
	});
};
var LEGACY_PATH_REDIRECTS = {
	"/register": "/login",
	"/signup": "/login",
	"/sign-up": "/login",
	"/signin": "/login",
	"/sign-in": "/login",
	"/auth": "/login",
	"/owner": "/host",
	"/owners": "/host",
	"/traveler": "/account",
	"/cabinet": "/account",
	"/dashboard": "/account",
	"/bookings": "/account/bookings",
	"/messages": "/account/messages",
	"/notifications": "/account/notifications",
	"/settings": "/account/profile",
	"/account/settings": "/account/profile",
	"/support": "/account/support",
	"/host/finance": "/host/income",
	"/host/finances": "/host/income",
	"/host/new": "/host/add",
	"/host/properties": "/host/listings",
	"/control/dashboard": "/control",
	"/control/finance": "/control/commissions",
	"/control/finances": "/control/commissions",
	"/control/disputes": "/control/complaints",
	"/control/profile": "/account/profile",
	"/admin/dashboard": "/control",
	"/admin/profile": "/account/profile",
	"/admin/finance": "/control/commissions",
	"/admin/disputes": "/control/complaints"
};
function joinBasePath(basePrefix, internalPath) {
	const cleanInternal = internalPath.startsWith("/") ? internalPath : `/${internalPath}`;
	if (!basePrefix) return cleanInternal;
	if (cleanInternal === "/") return `${basePrefix}/`;
	return `${basePrefix}${cleanInternal}`;
}
function getRescuedNotFoundHref(routerPathname, routerSearch, routerHash, rawBase) {
	const rawPath = routerPathname || (typeof window !== "undefined" ? window.location.pathname : "");
	const rawSearch = routerSearch ?? (typeof window !== "undefined" ? window.location.search : "");
	const rawHash = routerHash ?? (typeof window !== "undefined" ? window.location.hash : "");
	if (!rawPath) return null;
	const basePrefix = getAppBasePath(rawBase);
	const currentUrl = `${rawPath}${rawSearch}${rawHash}`;
	const normalized = normalizeSpaInitialPath(rawPath, rawSearch, rawHash, rawBase);
	if (normalized && normalized !== currentUrl) return normalized;
	const lowerRaw = rawPath.toLowerCase();
	const lowerBase = basePrefix.toLowerCase();
	const trimmedPath = (Boolean(basePrefix) && (lowerRaw === lowerBase || lowerRaw.startsWith(`${lowerBase}/`)) ? rawPath.slice(basePrefix.length) || "/" : rawPath).replace(/\/+$/, "").toLowerCase() || "/";
	const buildPublicTarget = (internalPath, includeHash = false) => {
		const publicPath = joinBasePath(basePrefix, internalPath);
		const candidate = `${publicPath}${rawSearch}${includeHash ? rawHash : ""}`;
		const currentComparable = `${rawPath.replace(/\/+$/, "") || "/"}${rawSearch}${includeHash ? rawHash : ""}`;
		const candidateComparable = `${publicPath.replace(/\/+$/, "") || "/"}${rawSearch}${includeHash ? rawHash : ""}`;
		if (candidate === currentUrl || candidateComparable === currentComparable) return null;
		return candidate;
	};
	if (trimmedPath.endsWith("/auth/callback") || hasAuthCallbackParams(rawSearch, rawHash)) return buildPublicTarget("/auth/callback", true);
	if (trimmedPath in LEGACY_PATH_REDIRECTS) return buildPublicTarget(LEGACY_PATH_REDIRECTS[trimmedPath]);
	if (trimmedPath.startsWith("/admin/")) {
		const mapped = `/control${trimmedPath.slice(6)}`;
		return buildPublicTarget(LEGACY_PATH_REDIRECTS[mapped] ?? mapped);
	}
	if (trimmedPath.startsWith("/owner/")) return buildPublicTarget(`/host${trimmedPath.slice(6)}`);
	if (trimmedPath.startsWith("/traveler/")) return buildPublicTarget(`/account${trimmedPath.slice(9)}`);
	if (trimmedPath.startsWith("/cabinet/")) return buildPublicTarget(`/account${trimmedPath.slice(8)}`);
	if (trimmedPath.startsWith("/account/") && trimmedPath !== "/account/bookings") return buildPublicTarget("/account/bookings");
	if (trimmedPath.startsWith("/host/")) return buildPublicTarget("/host");
	if (trimmedPath.startsWith("/control/")) return buildPublicTarget("/control");
	return null;
}
function NotFoundComponent() {
	const router = useRouter();
	const { t } = useI18n();
	const loc = router.state.location;
	const routerBase = router.basepath && router.basepath !== "/" ? router.basepath : void 0;
	const rescuedHref = getRescuedNotFoundHref(loc.pathname, loc.searchStr, loc.hash, routerBase);
	const [redirectFailed, setRedirectFailed] = (0, import_react.useState)(false);
	const attemptedKeyRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		setRedirectFailed(false);
		if (!rescuedHref) {
			attemptedKeyRef.current = null;
			return;
		}
		const attemptKey = `${loc.pathname}=>${rescuedHref}`;
		if (attemptedKeyRef.current === attemptKey) {
			setRedirectFailed(true);
			return;
		}
		attemptedKeyRef.current = attemptKey;
		let cancelled = false;
		const timeoutId = window.setTimeout(() => {
			if (!cancelled) setRedirectFailed(true);
		}, 1200);
		Promise.resolve(router.navigate({
			href: rescuedHref,
			replace: true
		})).catch(() => {
			if (!cancelled) setRedirectFailed(true);
		});
		return () => {
			cancelled = true;
			window.clearTimeout(timeoutId);
		};
	}, [
		router,
		loc.pathname,
		rescuedHref
	]);
	if (rescuedHref && !redirectFailed) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "rovvela-canvas flex min-h-screen items-center justify-center px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "glass-sheet w-full max-w-md rounded-3xl p-8 text-center",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mx-auto size-9 animate-spin rounded-full border-2 border-neutral-300 border-t-[#0F4C45]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "mt-5 text-xl font-semibold text-neutral-950",
				children: t("common.loading")
			})]
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "rovvela-canvas flex min-h-screen items-center justify-center px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "glass-sheet w-full max-w-md rounded-3xl p-8 text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs font-semibold uppercase tracking-[0.2em] text-[#0F4C45]",
					children: "ROVVELAA"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "mt-2 font-display text-6xl font-bold text-neutral-950",
					children: "404"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mt-3 text-xl font-semibold text-neutral-950",
					children: t("error.notFoundTitle")
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-neutral-600",
					children: t("error.notFoundDesc")
				}),
				typeof window !== "undefined" && window.location.pathname && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 break-all font-mono text-xs text-neutral-400",
					children: window.location.pathname
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 flex flex-wrap justify-center gap-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/",
						search: {},
						className: "inline-flex h-11 items-center justify-center rounded-xl bg-[#0F4C45] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0B3B35]",
						children: t("common.backHome")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/account/bookings",
						className: "inline-flex h-11 items-center justify-center rounded-xl border border-neutral-300 bg-white/70 px-5 text-sm font-medium text-neutral-800 transition-colors hover:bg-white",
						children: t("roleMenu.myBookings")
					})]
				})
			]
		})
	});
}
function ErrorComponent({ error, reset }) {
	console.error(error);
	const router = useRouter();
	(0, import_react.useEffect)(() => {
		reportLovableError(error, { boundary: "tanstack_root_error_component" });
	}, [error]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "rovvela-canvas flex min-h-screen items-center justify-center px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "glass-sheet w-full max-w-md rounded-3xl p-8 text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl font-semibold tracking-tight text-neutral-950",
					children: "Сторінка не завантажилася"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-neutral-600",
					children: "Щось пішло не так. Спробуйте оновити сторінку або поверніться на головну карту."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 flex flex-wrap justify-center gap-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => {
							router.invalidate();
							reset();
						},
						className: "inline-flex h-11 items-center justify-center rounded-xl bg-[#0F4C45] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0B3B35]",
						children: "Спробувати ще раз"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						href: getAppBasePath() ? `${getAppBasePath()}/` : "/",
						className: "inline-flex h-11 items-center justify-center rounded-xl border border-neutral-300 bg-white/70 px-5 text-sm font-medium text-neutral-800 transition-colors hover:bg-white",
						children: "На головну"
					})]
				})
			]
		})
	});
}
var Route$64 = createRootRouteWithContext()({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1, viewport-fit=cover"
			},
			{
				name: "theme-color",
				content: "#0F4C45"
			},
			{
				name: "mobile-web-app-capable",
				content: "yes"
			},
			{
				name: "apple-mobile-web-app-capable",
				content: "yes"
			},
			{
				name: "apple-mobile-web-app-status-bar-style",
				content: "black-translucent"
			},
			{
				name: "apple-mobile-web-app-title",
				content: "ROVVELAA"
			},
			{ title: "ROVVELAA — житло, глемпінги та кемпінги на карті України" },
			{
				name: "description",
				content: "ROVVELAA — туристична платформа: квартири, котеджі, глемпінги, кемпінги та стоянки для автодомів на інтерактивній карті України."
			},
			{
				name: "author",
				content: SITE_BRAND
			},
			{
				property: "og:site_name",
				content: SITE_BRAND
			},
			{
				property: "og:locale",
				content: "uk_UA"
			},
			{
				property: "og:title",
				content: "ROVVELAA — житло, глемпінги та кемпінги на карті України"
			},
			{
				property: "og:description",
				content: "Туристична платформа ROVVELAA: житло та місця на природі на інтерактивній карті України."
			},
			{
				property: "og:type",
				content: "website"
			},
			{
				name: "twitter:card",
				content: "summary_large_image"
			}
		],
		links: [
			{
				rel: "stylesheet",
				href: styles_default
			},
			{
				rel: "manifest",
				href: resolvePublicAssetUrl("manifest.webmanifest")
			},
			{
				rel: "icon",
				href: resolvePublicAssetUrl("favicon.svg"),
				type: "image/svg+xml"
			},
			{
				rel: "apple-touch-icon",
				sizes: "180x180",
				href: resolvePublicAssetUrl("apple-touch-icon.png")
			},
			{
				rel: "preconnect",
				href: "https://fonts.googleapis.com"
			},
			{
				rel: "preconnect",
				href: "https://fonts.gstatic.com",
				crossOrigin: "anonymous"
			},
			{
				rel: "stylesheet",
				href: "https://fonts.googleapis.com/css2?family=Geologica:wght@400;500;600;700&family=Onest:wght@400;500;600;700&display=swap"
			}
		]
	}),
	shellComponent: RootShell,
	component: RootComponent,
	notFoundComponent: NotFoundComponent,
	errorComponent: ErrorComponent
});
function RootShell({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("html", {
		lang: "uk",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("head", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeadContent, {}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("body", { children: [children, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scripts, {})] })]
	});
}
function RootComponent() {
	const { queryClient } = Route$64.useRouteContext();
	const router = useRouter();
	(0, import_react.useEffect)(() => {
		onSaveError(() => toast.error("Не вдалося зберегти зміни в браузері", { description: "Сховище переповнене — спробуйте видалити частину фото." }));
		const stopSync = initSupabaseSync();
		const stopPwa = initPwaRuntime();
		return () => {
			stopSync();
			stopPwa();
		};
	}, []);
	(0, import_react.useEffect)(() => {
		if (typeof window === "undefined") return;
		const canonicalHref = getCanonicalProductionRedirectUrl(window.location);
		if (canonicalHref) {
			window.location.replace(canonicalHref);
			return;
		}
		if (!hasAuthCallbackParams(window.location.search, window.location.hash)) return;
		const routerBase = router.basepath && router.basepath !== "/" ? router.basepath : void 0;
		const normalized = normalizeSpaInitialPath(window.location.pathname, window.location.search, window.location.hash, routerBase);
		if (!normalized) return;
		router.navigate({
			href: normalized,
			replace: true
		});
	}, [router]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(QueryClientProvider, {
		client: queryClient,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineIndicator, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PWAUpdateBanner, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toaster$1, {
				position: "top-center",
				richColors: true
			})
		]
	});
}
var $$splitComponentImporter$63 = () => import("./routes-FaqE2Uhx.mjs");
var Route$63 = createFileRoute("/")({
	validateSearch: parseHomeSearch,
	head: () => {
		const canonical = buildCanonicalUrl("/");
		return {
			meta: [
				{ title: "ROVVELA — житло, глемпінги та кемпінги на карті України" },
				{
					name: "description",
					content: "Шукайте квартири, будинки, котеджі, глемпінги, кемпінги та стоянки для автодомів на інтерактивній карті України."
				},
				{
					property: "og:title",
					content: "ROVVELA — житло та відпочинок на карті України"
				},
				{
					property: "og:description",
					content: "Квартири, котеджі, глемпінги, кемпінги й стоянки для автодомів в одному пошуку на карті."
				},
				{
					property: "og:type",
					content: "website"
				},
				{
					property: "og:url",
					content: canonical
				},
				{
					name: "twitter:card",
					content: "summary_large_image"
				}
			],
			links: [{
				rel: "canonical",
				href: canonical
			}]
		};
	},
	component: lazyRouteComponent($$splitComponentImporter$63, "component")
});
var $$splitComponentImporter$62 = () => import("./about-DGAxHb56.mjs");
var Route$62 = createFileRoute("/about")({
	head: () => {
		const canonical = buildCanonicalUrl("/about");
		const description = "ROVVELA — сучасна платформа подорожей Україною: котеджі, апартаменти, садиби, глемпінги, кемпінги та маршрути для автодомів.";
		return {
			meta: [
				{ title: "Про нас — ROVVELA" },
				{
					name: "description",
					content: description
				},
				{
					property: "og:title",
					content: "Про нас — ROVVELA"
				},
				{
					property: "og:description",
					content: description
				},
				{
					property: "og:type",
					content: "website"
				},
				{
					property: "og:url",
					content: canonical
				},
				{
					name: "twitter:card",
					content: "summary_large_image"
				}
			],
			links: [{
				rel: "canonical",
				href: canonical
			}]
		};
	},
	component: lazyRouteComponent($$splitComponentImporter$62, "component")
});
var $$splitComponentImporter$61 = () => import("./account-GfA0DmW9.mjs");
var Route$61 = createFileRoute("/account")({
	head: () => ({ meta: [{ title: "Мій акаунт — ROVVELA" }, {
		name: "robots",
		content: "noindex"
	}] }),
	component: lazyRouteComponent($$splitComponentImporter$61, "component")
});
var $$splitComponentImporter$60 = () => import("./admin-C0LSUymK.mjs");
var Route$60 = createFileRoute("/admin")({
	head: () => ({ meta: [
		{ title: "ROVVELA — Адміністративна панель" },
		{
			name: "description",
			content: "Захищена адміністративна панель платформи ROVVELA."
		},
		{
			name: "robots",
			content: "noindex"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter$60, "component")
});
var $$splitComponentImporter$59 = () => import("./control-CWVr02yE.mjs");
var Route$59 = createFileRoute("/control")({
	head: () => ({ meta: [
		{ title: "ROVVELA CONTROL — адміністративна панель" },
		{
			name: "description",
			content: "Адміністративна панель управління платформою ROVVELA."
		},
		{
			property: "og:title",
			content: "ROVVELA CONTROL — адміністративна панель"
		},
		{
			property: "og:description",
			content: "Управління туристичною платформою ROVVELA."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary"
		},
		{
			name: "robots",
			content: "noindex"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter$59, "component")
});
var $$splitComponentImporter$58 = () => import("./favorites-G556gnBl.mjs");
var Route$58 = createFileRoute("/favorites")({
	head: () => ({ meta: [{ title: "Обране — ROVVELA" }, {
		name: "robots",
		content: "noindex"
	}] }),
	component: lazyRouteComponent($$splitComponentImporter$58, "component")
});
var $$splitComponentImporter$57 = () => import("./host-xYXQ3zW4.mjs");
var Route$57 = createFileRoute("/host")({
	head: () => ({ meta: [{ title: "Кабінет власника — ROVVELA HOST" }, {
		name: "robots",
		content: "noindex"
	}] }),
	component: lazyRouteComponent($$splitComponentImporter$57, "component")
});
var $$splitComponentImporter$56 = () => import("./login-BZCfL3P_.mjs");
var Route$56 = createFileRoute("/login")({
	head: () => {
		const canonical = buildCanonicalUrl("/login");
		return {
			meta: [
				{ title: "Вхід — ROVVELA" },
				{
					name: "description",
					content: "Авторизація через Google та перемикання ролей на платформі ROVVELA."
				},
				{
					property: "og:title",
					content: "Вхід — ROVVELA"
				},
				{
					property: "og:description",
					content: "Авторизація через Google та перемикання ролей на платформі ROVVELA."
				},
				{
					property: "og:type",
					content: "website"
				},
				{
					property: "og:url",
					content: canonical
				},
				{
					name: "twitter:card",
					content: "summary"
				},
				{
					name: "robots",
					content: "noindex"
				}
			],
			links: [{
				rel: "canonical",
				href: canonical
			}]
		};
	},
	component: lazyRouteComponent($$splitComponentImporter$56, "component")
});
var $$splitComponentImporter$55 = () => import("./profile-g-zDUBzH.mjs");
var Route$55 = createFileRoute("/profile")({
	head: () => ({ meta: [{ title: "Мій профіль — ROVVELA" }, {
		name: "robots",
		content: "noindex"
	}] }),
	component: lazyRouteComponent($$splitComponentImporter$55, "component")
});
var $$splitComponentImporter$54 = () => import("./trips-Rp7ubOUt.mjs");
var Route$54 = createFileRoute("/trips")({
	head: () => ({ meta: [{ title: "Мої поїздки — ROVVELA" }, {
		name: "robots",
		content: "noindex"
	}] }),
	component: lazyRouteComponent($$splitComponentImporter$54, "component")
});
var $$splitComponentImporter$53 = () => import("./account.index-siipYJ-W.mjs");
var Route$53 = createFileRoute("/account/")({ component: lazyRouteComponent($$splitComponentImporter$53, "component") });
var $$splitComponentImporter$52 = () => import("./account.bookings-4IFfQ9u1.mjs");
var Route$52 = createFileRoute("/account/bookings")({ component: lazyRouteComponent($$splitComponentImporter$52, "component") });
var $$splitComponentImporter$51 = () => import("./account.favorites-DOIdBvKk.mjs");
var Route$51 = createFileRoute("/account/favorites")({ component: lazyRouteComponent($$splitComponentImporter$51, "component") });
var $$splitComponentImporter$50 = () => import("./account.history-5g5UuVuZ.mjs");
var Route$50 = createFileRoute("/account/history")({ component: lazyRouteComponent($$splitComponentImporter$50, "component") });
var $$splitComponentImporter$49 = () => import("./account.messages-D-goOVqj.mjs");
var Route$49 = createFileRoute("/account/messages")({ component: lazyRouteComponent($$splitComponentImporter$49, "component") });
var $$splitComponentImporter$48 = () => import("./account.notifications-B5AoqeCK.mjs");
var Route$48 = createFileRoute("/account/notifications")({ component: lazyRouteComponent($$splitComponentImporter$48, "component") });
var $$splitComponentImporter$47 = () => import("./account.payments-BU5To4Ml.mjs");
var Route$47 = createFileRoute("/account/payments")({ component: lazyRouteComponent($$splitComponentImporter$47, "component") });
var $$splitComponentImporter$46 = () => import("./account.profile-DMK1RpQB.mjs");
var Route$46 = createFileRoute("/account/profile")({ component: lazyRouteComponent($$splitComponentImporter$46, "component") });
var $$splitComponentImporter$45 = () => import("./account.security-1tocl-4L.mjs");
var Route$45 = createFileRoute("/account/security")({ component: lazyRouteComponent($$splitComponentImporter$45, "component") });
var $$splitComponentImporter$44 = () => import("./account.support-C1x-M4Vo.mjs");
var Route$44 = createFileRoute("/account/support")({ component: lazyRouteComponent($$splitComponentImporter$44, "component") });
var $$splitComponentImporter$43 = () => import("./account.trips-B8ZssdIX.mjs");
var Route$43 = createFileRoute("/account/trips")({ component: lazyRouteComponent($$splitComponentImporter$43, "component") });
var $$splitComponentImporter$42 = () => import("./auth.callback-BhzsuaAP.mjs");
var Route$42 = createFileRoute("/auth/callback")({
	head: () => {
		return {
			meta: [
				{ title: "Підтвердження входу — ROVVELA" },
				{
					name: "description",
					content: "Завершення авторизації та підтвердження облікового запису ROVVELA."
				},
				{
					name: "robots",
					content: "noindex"
				}
			],
			links: [{
				rel: "canonical",
				href: buildCanonicalUrl("/auth/callback")
			}]
		};
	},
	component: lazyRouteComponent($$splitComponentImporter$42, "component")
});
var $$splitComponentImporter$41 = () => import("./control.index-C1-jBBWt.mjs");
var Route$41 = createFileRoute("/control/")({ component: lazyRouteComponent($$splitComponentImporter$41, "component") });
var $$splitComponentImporter$40 = () => import("./control.analytics-oAqFy_-5.mjs");
var Route$40 = createFileRoute("/control/analytics")({ component: lazyRouteComponent($$splitComponentImporter$40, "component") });
var $$splitComponentImporter$39 = () => import("./control.audit-D4CzSlIi.mjs");
var Route$39 = createFileRoute("/control/audit")({ component: lazyRouteComponent($$splitComponentImporter$39, "component") });
var $$splitComponentImporter$38 = () => import("./control.bookings-CfE6vHzF.mjs");
var Route$38 = createFileRoute("/control/bookings")({ component: lazyRouteComponent($$splitComponentImporter$38, "component") });
var $$splitComponentImporter$37 = () => import("./control.categories-CXwrZf6e.mjs");
var Route$37 = createFileRoute("/control/categories")({ component: lazyRouteComponent($$splitComponentImporter$37, "component") });
var $$splitComponentImporter$36 = () => import("./control.commissions-D_enOtxc.mjs");
var Route$36 = createFileRoute("/control/commissions")({ component: lazyRouteComponent($$splitComponentImporter$36, "component") });
var $$splitComponentImporter$35 = () => import("./control.complaints-BDGc71Lr.mjs");
var Route$35 = createFileRoute("/control/complaints")({ component: lazyRouteComponent($$splitComponentImporter$35, "component") });
var $$splitComponentImporter$34 = () => import("./control.hosts-vBgP4BuO.mjs");
var Route$34 = createFileRoute("/control/hosts")({ component: lazyRouteComponent($$splitComponentImporter$34, "component") });
var $$splitComponentImporter$33 = () => import("./control.legal-D_VXGIG2.mjs");
var Route$33 = createFileRoute("/control/legal")({ component: lazyRouteComponent($$splitComponentImporter$33, "component") });
var $$splitComponentImporter$32 = () => import("./control.listings-uwdNqvHs.mjs");
var Route$32 = createFileRoute("/control/listings")({ component: lazyRouteComponent($$splitComponentImporter$32, "component") });
var $$splitComponentImporter$31 = () => import("./control.moderation-7GZiCkTC.mjs");
var Route$31 = createFileRoute("/control/moderation")({ component: lazyRouteComponent($$splitComponentImporter$31, "component") });
var $$splitComponentImporter$30 = () => import("./control.notifications-DWJY7VNh.mjs");
var Route$30 = createFileRoute("/control/notifications")({ component: lazyRouteComponent($$splitComponentImporter$30, "component") });
var $$splitComponentImporter$29 = () => import("./control.payments-CIqT4smQ.mjs");
var Route$29 = createFileRoute("/control/payments")({ component: lazyRouteComponent($$splitComponentImporter$29, "component") });
var $$splitComponentImporter$28 = () => import("./control.payouts-BIGdEZCM.mjs");
var Route$28 = createFileRoute("/control/payouts")({ component: lazyRouteComponent($$splitComponentImporter$28, "component") });
var $$splitComponentImporter$27 = () => import("./control.regions-_PDCc6xh.mjs");
var Route$27 = createFileRoute("/control/regions")({ component: lazyRouteComponent($$splitComponentImporter$27, "component") });
var $$splitComponentImporter$26 = () => import("./control.reviews-QuG4JSPk.mjs");
var Route$26 = createFileRoute("/control/reviews")({ component: lazyRouteComponent($$splitComponentImporter$26, "component") });
var $$splitComponentImporter$25 = () => import("./control.settings-BLHSiiRq.mjs");
var Route$25 = createFileRoute("/control/settings")({ component: lazyRouteComponent($$splitComponentImporter$25, "component") });
var $$splitComponentImporter$24 = () => import("./control.support-DtVB830B.mjs");
var Route$24 = createFileRoute("/control/support")({ component: lazyRouteComponent($$splitComponentImporter$24, "component") });
var $$splitComponentImporter$23 = () => import("./control.travelers-_so2-3VW.mjs");
var Route$23 = createFileRoute("/control/travelers")({ component: lazyRouteComponent($$splitComponentImporter$23, "component") });
var $$splitComponentImporter$22 = () => import("./control.users-CzT-psAb.mjs");
var Route$22 = createFileRoute("/control/users")({ component: lazyRouteComponent($$splitComponentImporter$22, "component") });
var $$splitComponentImporter$21 = () => import("./host.index-C99ggiK5.mjs");
var Route$21 = createFileRoute("/host/")({ component: lazyRouteComponent($$splitComponentImporter$21, "component") });
var $$splitComponentImporter$20 = () => import("./host.add-DsjULMLZ.mjs");
var Route$20 = createFileRoute("/host/add")({ component: lazyRouteComponent($$splitComponentImporter$20, "component") });
var $$splitComponentImporter$19 = () => import("./host.analytics-DXKisLbu.mjs");
var Route$19 = createFileRoute("/host/analytics")({ component: lazyRouteComponent($$splitComponentImporter$19, "component") });
var $$splitComponentImporter$18 = () => import("./host.bookings-CyGu1ShP.mjs");
var Route$18 = createFileRoute("/host/bookings")({ component: lazyRouteComponent($$splitComponentImporter$18, "component") });
var $$splitComponentImporter$17 = () => import("./host.calendar-x6N1_R20.mjs");
var Route$17 = createFileRoute("/host/calendar")({ component: lazyRouteComponent($$splitComponentImporter$17, "component") });
var $$splitComponentImporter$16 = () => import("./host.commission-payments-rRH1Q4Ir.mjs");
var Route$16 = createFileRoute("/host/commission-payments")({ component: lazyRouteComponent($$splitComponentImporter$16, "component") });
var $$splitComponentImporter$15 = () => import("./host.commissions-b-6oQUQp.mjs");
var Route$15 = createFileRoute("/host/commissions")({ component: lazyRouteComponent($$splitComponentImporter$15, "component") });
var $$splitComponentImporter$14 = () => import("./host.documents-V0EgHF1C.mjs");
var Route$14 = createFileRoute("/host/documents")({ component: lazyRouteComponent($$splitComponentImporter$14, "component") });
var $$splitComponentImporter$13 = () => import("./host.guests-BYdi8lGz.mjs");
var Route$13 = createFileRoute("/host/guests")({ component: lazyRouteComponent($$splitComponentImporter$13, "component") });
var $$splitComponentImporter$12 = () => import("./host.income-BqgdTTSD.mjs");
var Route$12 = createFileRoute("/host/income")({ component: lazyRouteComponent($$splitComponentImporter$12, "component") });
var $$splitComponentImporter$11 = () => import("./host.listings-D20GE6yd.mjs");
var Route$11 = createFileRoute("/host/listings")({ component: lazyRouteComponent($$splitComponentImporter$11, "component") });
var $$splitComponentImporter$10 = () => import("./host.messages-Bs0r4V2U.mjs");
var Route$10 = createFileRoute("/host/messages")({ component: lazyRouteComponent($$splitComponentImporter$10, "component") });
var $$splitComponentImporter$9 = () => import("./host.notifications-CJnJGuRy.mjs");
var Route$9 = createFileRoute("/host/notifications")({ component: lazyRouteComponent($$splitComponentImporter$9, "component") });
var $$splitComponentImporter$8 = () => import("./host.pricing-Bp7Jh7eg.mjs");
var Route$8 = createFileRoute("/host/pricing")({ component: lazyRouteComponent($$splitComponentImporter$8, "component") });
var $$splitComponentImporter$7 = () => import("./host.requests-DkROwpAV.mjs");
var Route$7 = createFileRoute("/host/requests")({ component: lazyRouteComponent($$splitComponentImporter$7, "component") });
var $$splitComponentImporter$6 = () => import("./host.reviews-DhWls4uq.mjs");
var Route$6 = createFileRoute("/host/reviews")({ component: lazyRouteComponent($$splitComponentImporter$6, "component") });
var $$splitComponentImporter$5 = () => import("./host.settings-Cg0B1xKH.mjs");
var Route$5 = createFileRoute("/host/settings")({ component: lazyRouteComponent($$splitComponentImporter$5, "component") });
var $$splitComponentImporter$4 = () => import("./host.support-Bb6J9nda.mjs");
var Route$4 = createFileRoute("/host/support")({ component: lazyRouteComponent($$splitComponentImporter$4, "component") });
var $$splitComponentImporter$3 = () => import("./legal.index-CEiysutZ.mjs");
var Route$3 = createFileRoute("/legal/")({
	head: () => {
		const canonical = buildCanonicalUrl("/legal");
		const description = "Угода користувача, політика конфіденційності, правила бронювання, скасування та комісії ROVVELA.";
		return {
			meta: [
				{ title: "Юридичні документи — ROVVELA" },
				{
					name: "description",
					content: description
				},
				{
					property: "og:title",
					content: "Юридичні документи — ROVVELA"
				},
				{
					property: "og:description",
					content: description
				},
				{
					property: "og:type",
					content: "website"
				},
				{
					property: "og:url",
					content: canonical
				}
			],
			links: [{
				rel: "canonical",
				href: canonical
			}]
		};
	},
	component: lazyRouteComponent($$splitComponentImporter$3, "component")
});
var $$splitComponentImporter$2 = () => import("./legal._slug-By2d7B5f.mjs");
var Route$2 = createFileRoute("/legal/$slug")({
	head: ({ params }) => {
		const canonical = buildCanonicalUrl(`/legal/${encodeURIComponent(params.slug)}`);
		const description = "Правила та політики платформи ROVVELA (Україна та відповідність GDPR).";
		return {
			meta: [
				{ title: "Юридичний документ — ROVVELA" },
				{
					name: "description",
					content: description
				},
				{
					property: "og:title",
					content: "Юридичний документ — ROVVELA"
				},
				{
					property: "og:description",
					content: description
				},
				{
					property: "og:type",
					content: "website"
				},
				{
					property: "og:url",
					content: canonical
				}
			],
			links: [{
				rel: "canonical",
				href: canonical
			}]
		};
	},
	component: lazyRouteComponent($$splitComponentImporter$2, "component")
});
var $$splitComponentImporter$1 = () => import("./listing._id-DWQuxHLz.mjs");
var Route$1 = createFileRoute("/listing/$id")({
	head: ({ params }) => {
		const canonical = buildCanonicalUrl(`/listing/${encodeURIComponent(params.id)}`);
		return {
			meta: [
				{ title: "Об'єкт розміщення — ROVVELA" },
				{
					name: "description",
					content: "Фото, опис, зручності, умови проживання та бронювання об'єкта на ROVVELA."
				},
				{
					property: "og:title",
					content: "Об'єкт розміщення — ROVVELA"
				},
				{
					property: "og:description",
					content: "Фото, опис, зручності, умови проживання та бронювання об'єкта на ROVVELA."
				},
				{
					property: "og:type",
					content: "website"
				},
				{
					property: "og:url",
					content: canonical
				},
				{
					name: "twitter:card",
					content: "summary"
				},
				{
					name: "robots",
					content: "noindex"
				}
			],
			links: [{
				rel: "canonical",
				href: canonical
			}]
		};
	},
	component: lazyRouteComponent($$splitComponentImporter$1, "component")
});
var $$splitComponentImporter = () => import("./pay._orderId-Bup8AiHx.mjs");
var Route = createFileRoute("/pay/$orderId")({
	head: () => ({ meta: [
		{ title: "Оплата бронювання — ROVVELA" },
		{
			name: "description",
			content: "Захищена оплата бронювання на платформі ROVVELA з серверною перевіркою статусу."
		},
		{
			name: "robots",
			content: "noindex"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter, "component")
});
var IndexRoute = Route$63.update({
	id: "/",
	path: "/",
	getParentRoute: () => Route$64
});
var AboutRoute = Route$62.update({
	id: "/about",
	path: "/about",
	getParentRoute: () => Route$64
});
var AccountRoute = Route$61.update({
	id: "/account",
	path: "/account",
	getParentRoute: () => Route$64
});
var AdminRoute = Route$60.update({
	id: "/admin",
	path: "/admin",
	getParentRoute: () => Route$64
});
var ControlRoute = Route$59.update({
	id: "/control",
	path: "/control",
	getParentRoute: () => Route$64
});
var FavoritesRoute = Route$58.update({
	id: "/favorites",
	path: "/favorites",
	getParentRoute: () => Route$64
});
var HostRoute = Route$57.update({
	id: "/host",
	path: "/host",
	getParentRoute: () => Route$64
});
var LoginRoute = Route$56.update({
	id: "/login",
	path: "/login",
	getParentRoute: () => Route$64
});
var ProfileRoute = Route$55.update({
	id: "/profile",
	path: "/profile",
	getParentRoute: () => Route$64
});
var TripsRoute = Route$54.update({
	id: "/trips",
	path: "/trips",
	getParentRoute: () => Route$64
});
var AccountIndexRoute = Route$53.update({
	id: "/",
	path: "/",
	getParentRoute: () => AccountRoute
});
var AccountBookingsRoute = Route$52.update({
	id: "/bookings",
	path: "/bookings",
	getParentRoute: () => AccountRoute
});
var AccountFavoritesRoute = Route$51.update({
	id: "/favorites",
	path: "/favorites",
	getParentRoute: () => AccountRoute
});
var AccountHistoryRoute = Route$50.update({
	id: "/history",
	path: "/history",
	getParentRoute: () => AccountRoute
});
var AccountMessagesRoute = Route$49.update({
	id: "/messages",
	path: "/messages",
	getParentRoute: () => AccountRoute
});
var AccountNotificationsRoute = Route$48.update({
	id: "/notifications",
	path: "/notifications",
	getParentRoute: () => AccountRoute
});
var AccountPaymentsRoute = Route$47.update({
	id: "/payments",
	path: "/payments",
	getParentRoute: () => AccountRoute
});
var AccountProfileRoute = Route$46.update({
	id: "/profile",
	path: "/profile",
	getParentRoute: () => AccountRoute
});
var AccountSecurityRoute = Route$45.update({
	id: "/security",
	path: "/security",
	getParentRoute: () => AccountRoute
});
var AccountSupportRoute = Route$44.update({
	id: "/support",
	path: "/support",
	getParentRoute: () => AccountRoute
});
var AccountTripsRoute = Route$43.update({
	id: "/trips",
	path: "/trips",
	getParentRoute: () => AccountRoute
});
var AuthCallbackRoute = Route$42.update({
	id: "/auth/callback",
	path: "/auth/callback",
	getParentRoute: () => Route$64
});
var ControlIndexRoute = Route$41.update({
	id: "/",
	path: "/",
	getParentRoute: () => ControlRoute
});
var ControlAnalyticsRoute = Route$40.update({
	id: "/analytics",
	path: "/analytics",
	getParentRoute: () => ControlRoute
});
var ControlAuditRoute = Route$39.update({
	id: "/audit",
	path: "/audit",
	getParentRoute: () => ControlRoute
});
var ControlBookingsRoute = Route$38.update({
	id: "/bookings",
	path: "/bookings",
	getParentRoute: () => ControlRoute
});
var ControlCategoriesRoute = Route$37.update({
	id: "/categories",
	path: "/categories",
	getParentRoute: () => ControlRoute
});
var ControlCommissionsRoute = Route$36.update({
	id: "/commissions",
	path: "/commissions",
	getParentRoute: () => ControlRoute
});
var ControlComplaintsRoute = Route$35.update({
	id: "/complaints",
	path: "/complaints",
	getParentRoute: () => ControlRoute
});
var ControlHostsRoute = Route$34.update({
	id: "/hosts",
	path: "/hosts",
	getParentRoute: () => ControlRoute
});
var ControlLegalRoute = Route$33.update({
	id: "/legal",
	path: "/legal",
	getParentRoute: () => ControlRoute
});
var ControlListingsRoute = Route$32.update({
	id: "/listings",
	path: "/listings",
	getParentRoute: () => ControlRoute
});
var ControlModerationRoute = Route$31.update({
	id: "/moderation",
	path: "/moderation",
	getParentRoute: () => ControlRoute
});
var ControlNotificationsRoute = Route$30.update({
	id: "/notifications",
	path: "/notifications",
	getParentRoute: () => ControlRoute
});
var ControlPaymentsRoute = Route$29.update({
	id: "/payments",
	path: "/payments",
	getParentRoute: () => ControlRoute
});
var ControlPayoutsRoute = Route$28.update({
	id: "/payouts",
	path: "/payouts",
	getParentRoute: () => ControlRoute
});
var ControlRegionsRoute = Route$27.update({
	id: "/regions",
	path: "/regions",
	getParentRoute: () => ControlRoute
});
var ControlReviewsRoute = Route$26.update({
	id: "/reviews",
	path: "/reviews",
	getParentRoute: () => ControlRoute
});
var ControlSettingsRoute = Route$25.update({
	id: "/settings",
	path: "/settings",
	getParentRoute: () => ControlRoute
});
var ControlSupportRoute = Route$24.update({
	id: "/support",
	path: "/support",
	getParentRoute: () => ControlRoute
});
var ControlTravelersRoute = Route$23.update({
	id: "/travelers",
	path: "/travelers",
	getParentRoute: () => ControlRoute
});
var ControlUsersRoute = Route$22.update({
	id: "/users",
	path: "/users",
	getParentRoute: () => ControlRoute
});
var HostIndexRoute = Route$21.update({
	id: "/",
	path: "/",
	getParentRoute: () => HostRoute
});
var HostAddRoute = Route$20.update({
	id: "/add",
	path: "/add",
	getParentRoute: () => HostRoute
});
var HostAnalyticsRoute = Route$19.update({
	id: "/analytics",
	path: "/analytics",
	getParentRoute: () => HostRoute
});
var HostBookingsRoute = Route$18.update({
	id: "/bookings",
	path: "/bookings",
	getParentRoute: () => HostRoute
});
var HostCalendarRoute = Route$17.update({
	id: "/calendar",
	path: "/calendar",
	getParentRoute: () => HostRoute
});
var HostCommissionPaymentsRoute = Route$16.update({
	id: "/commission-payments",
	path: "/commission-payments",
	getParentRoute: () => HostRoute
});
var HostCommissionsRoute = Route$15.update({
	id: "/commissions",
	path: "/commissions",
	getParentRoute: () => HostRoute
});
var HostDocumentsRoute = Route$14.update({
	id: "/documents",
	path: "/documents",
	getParentRoute: () => HostRoute
});
var HostGuestsRoute = Route$13.update({
	id: "/guests",
	path: "/guests",
	getParentRoute: () => HostRoute
});
var HostIncomeRoute = Route$12.update({
	id: "/income",
	path: "/income",
	getParentRoute: () => HostRoute
});
var HostListingsRoute = Route$11.update({
	id: "/listings",
	path: "/listings",
	getParentRoute: () => HostRoute
});
var HostMessagesRoute = Route$10.update({
	id: "/messages",
	path: "/messages",
	getParentRoute: () => HostRoute
});
var HostNotificationsRoute = Route$9.update({
	id: "/notifications",
	path: "/notifications",
	getParentRoute: () => HostRoute
});
var HostPricingRoute = Route$8.update({
	id: "/pricing",
	path: "/pricing",
	getParentRoute: () => HostRoute
});
var HostRequestsRoute = Route$7.update({
	id: "/requests",
	path: "/requests",
	getParentRoute: () => HostRoute
});
var HostReviewsRoute = Route$6.update({
	id: "/reviews",
	path: "/reviews",
	getParentRoute: () => HostRoute
});
var HostSettingsRoute = Route$5.update({
	id: "/settings",
	path: "/settings",
	getParentRoute: () => HostRoute
});
var HostSupportRoute = Route$4.update({
	id: "/support",
	path: "/support",
	getParentRoute: () => HostRoute
});
var LegalIndexRoute = Route$3.update({
	id: "/legal/",
	path: "/legal/",
	getParentRoute: () => Route$64
});
var LegalSlugRoute = Route$2.update({
	id: "/legal/$slug",
	path: "/legal/$slug",
	getParentRoute: () => Route$64
});
var ListingIdRoute = Route$1.update({
	id: "/listing/$id",
	path: "/listing/$id",
	getParentRoute: () => Route$64
});
var PayOrderIdRoute = Route.update({
	id: "/pay/$orderId",
	path: "/pay/$orderId",
	getParentRoute: () => Route$64
});
var HostListingsIdEditRoute = Route$65.update({
	id: "/listings_/$id/edit",
	path: "/listings/$id/edit",
	getParentRoute: () => HostRoute
});
var AccountRouteChildren = {
	AccountBookingsRoute,
	AccountFavoritesRoute,
	AccountHistoryRoute,
	AccountMessagesRoute,
	AccountNotificationsRoute,
	AccountPaymentsRoute,
	AccountProfileRoute,
	AccountSecurityRoute,
	AccountSupportRoute,
	AccountTripsRoute,
	AccountIndexRoute
};
var AccountRouteWithChildren = AccountRoute._addFileChildren(AccountRouteChildren);
var ControlRouteChildren = {
	ControlAnalyticsRoute,
	ControlAuditRoute,
	ControlBookingsRoute,
	ControlCategoriesRoute,
	ControlCommissionsRoute,
	ControlComplaintsRoute,
	ControlHostsRoute,
	ControlLegalRoute,
	ControlListingsRoute,
	ControlModerationRoute,
	ControlNotificationsRoute,
	ControlPaymentsRoute,
	ControlPayoutsRoute,
	ControlRegionsRoute,
	ControlReviewsRoute,
	ControlSettingsRoute,
	ControlSupportRoute,
	ControlTravelersRoute,
	ControlUsersRoute,
	ControlIndexRoute
};
var ControlRouteWithChildren = ControlRoute._addFileChildren(ControlRouteChildren);
var HostRouteChildren = {
	HostAddRoute,
	HostAnalyticsRoute,
	HostBookingsRoute,
	HostCalendarRoute,
	HostCommissionPaymentsRoute,
	HostCommissionsRoute,
	HostDocumentsRoute,
	HostGuestsRoute,
	HostIncomeRoute,
	HostListingsRoute,
	HostMessagesRoute,
	HostNotificationsRoute,
	HostPricingRoute,
	HostRequestsRoute,
	HostReviewsRoute,
	HostSettingsRoute,
	HostSupportRoute,
	HostIndexRoute,
	HostListingsIdEditRoute
};
var rootRouteChildren = {
	IndexRoute,
	AboutRoute,
	AccountRoute: AccountRouteWithChildren,
	AdminRoute,
	ControlRoute: ControlRouteWithChildren,
	FavoritesRoute,
	HostRoute: HostRoute._addFileChildren(HostRouteChildren),
	LoginRoute,
	ProfileRoute,
	TripsRoute,
	AuthCallbackRoute,
	LegalSlugRoute,
	ListingIdRoute,
	PayOrderIdRoute,
	LegalIndexRoute
};
var routeTree = Route$64._addFileChildren(rootRouteChildren)._addFileTypes();
var getRouter = () => {
	const queryClient = new QueryClient();
	const basepath = getAppBasePath() || "/";
	return createRouter({
		routeTree,
		basepath,
		trailingSlash: "never",
		context: { queryClient },
		scrollRestoration: true,
		defaultPreloadStaleTime: 0
	});
};
//#endregion
export { getRouter };
