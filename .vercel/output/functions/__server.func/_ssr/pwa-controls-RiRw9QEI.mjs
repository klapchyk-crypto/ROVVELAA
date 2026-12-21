import { i as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { g as cn, t as Button } from "./store-Cla9U4rO.mjs";
import { n as useI18n } from "./i18n-DdBwk13G.mjs";
import { i as BellOff, n as Smartphone, r as Share, t as WifiOff } from "../_libs/lucide-react9.mjs";
import { t as Bell } from "../_libs/lucide-react10.mjs";
import { t as CircleCheck } from "../_libs/lucide-react22.mjs";
import { t as Download } from "../_libs/lucide-react30.mjs";
import { t as RefreshCw } from "../_libs/lucide-react52.mjs";
import { t as X } from "../_libs/lucide-react65.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/pwa-controls-RiRw9QEI.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var listeners = /* @__PURE__ */ new Set();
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
	for (const fn of listeners) fn();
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
		listeners.add(cb);
		return () => {
			listeners.delete(cb);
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
function useOnlineStatus() {
	const [online, setOnline] = (0, import_react.useState)(() => typeof navigator !== "undefined" ? navigator.onLine : true);
	(0, import_react.useEffect)(() => {
		if (typeof window === "undefined") return;
		const onOnline = () => setOnline(true);
		const onOffline = () => setOnline(false);
		window.addEventListener("online", onOnline);
		window.addEventListener("offline", onOffline);
		return () => {
			window.removeEventListener("online", onOnline);
			window.removeEventListener("offline", onOffline);
		};
	}, []);
	return online;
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
async function enablePushNotifications() {
	if (!isPushSupported()) return {
		permission: "unsupported",
		subscribed: false
	};
	const permission = await Notification.requestPermission();
	if (permission !== "granted") return {
		permission,
		subscribed: false
	};
	const vapidKey = {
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
	}["VITE_VAPID_PUBLIC_KEY"];
	let subscribed = false;
	if (vapidKey && "serviceWorker" in navigator) try {
		const reg = pwaState.registration ?? await navigator.serviceWorker.ready;
		if (reg?.pushManager) if (await reg.pushManager.getSubscription()) subscribed = true;
		else {
			const keyBytes = urlBase64ToUint8Array(vapidKey);
			const sub = await reg.pushManager.subscribe({
				userVisibleOnly: true,
				applicationServerKey: keyBytes.buffer
			});
			subscribed = Boolean(sub);
			try {
				window.localStorage.setItem("rovvela_push_sub", JSON.stringify(sub.toJSON()));
			} catch {}
		}
	} catch {}
	return {
		permission,
		subscribed
	};
}
async function showBrowserNotification(title, body, url = "/account/notifications") {
	if (!isPushSupported() || Notification.permission !== "granted") return false;
	try {
		if ("serviceWorker" in navigator) {
			const reg = pwaState.registration ?? await navigator.serviceWorker.getRegistration();
			if (reg && "showNotification" in reg) {
				await reg.showNotification(title, {
					body,
					icon: "/pwa-192x192.png",
					badge: "/pwa-192x192.png",
					data: { url }
				});
				return true;
			}
		}
		new Notification(title, {
			body,
			icon: "/pwa-192x192.png"
		});
		return true;
	} catch {
		return false;
	}
}
function PWAInstallButton({ compact = false, className }) {
	const { t } = useI18n();
	const pwa = usePwaState();
	const [guideMode, setGuideMode] = (0, import_react.useState)(null);
	if (pwa.isInstalled) return null;
	const handleClick = async () => {
		const res = await triggerPwaInstall();
		if (res === "accepted") toast.success(t("pwa.installed"));
		else if (res === "ios") setGuideMode("ios");
		else if (res === "manual") setGuideMode("manual");
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		"data-testid": "pwa-install-btn",
		onClick: () => void handleClick(),
		"aria-label": t("pwa.install"),
		className: cn("inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-700/20 bg-emerald-50/90 font-semibold text-[#0F4C45] transition-colors hover:bg-emerald-100/90", compact ? "h-10 px-2.5 text-xs" : "h-10 px-3.5 text-xs", className),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "size-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: compact ? "hidden sm:inline" : "",
			children: compact ? t("pwa.installShort") : t("pwa.install")
		})]
	}), guideMode && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		role: "dialog",
		"aria-modal": "true",
		"data-testid": "pwa-install-guide-modal",
		className: "fixed inset-0 z-[100] flex items-center justify-center bg-neutral-950/50 p-4 backdrop-blur-xs",
		onClick: () => setGuideMode(null),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-md rounded-3xl border border-white/80 bg-white p-6 shadow-2xl",
			onClick: (e) => e.stopPropagation(),
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid size-10 place-items-center rounded-2xl bg-[#0F4C45] text-white",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Smartphone, { className: "size-5" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-base font-bold text-neutral-950",
							children: guideMode === "ios" ? t("pwa.iosTitle") : t("pwa.install")
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setGuideMode(null),
						"aria-label": t("common.close"),
						className: "grid size-8 place-items-center rounded-lg text-neutral-500 hover:bg-neutral-100",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" })
					})]
				}),
				guideMode === "ios" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
					className: "mt-4 space-y-3 text-sm text-neutral-700",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex items-start gap-2.5 rounded-xl bg-neutral-50 p-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share, { className: "mt-0.5 size-4 shrink-0 text-[#0F4C45]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("pwa.iosStep1") })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex items-start gap-2.5 rounded-xl bg-neutral-50 p-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "mt-0.5 size-4 shrink-0 text-[#0F4C45]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("pwa.iosStep2") })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex items-start gap-2.5 rounded-xl bg-neutral-50 p-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "mt-0.5 size-4 shrink-0 text-[#0F4C45]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("pwa.iosStep3") })]
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 rounded-xl bg-neutral-50 p-4 text-sm leading-relaxed text-neutral-700",
					children: t("pwa.manualHint")
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-5 flex justify-end",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						onClick: () => setGuideMode(null),
						className: "h-10 rounded-xl bg-[#0F4C45] px-5 text-white hover:bg-[#0B3B35]",
						children: t("common.close")
					})
				})
			]
		})
	})] });
}
function PWAUpdateBanner() {
	const { t } = useI18n();
	const pwa = usePwaState();
	const [dismissed, setDismissed] = (0, import_react.useState)(false);
	if (!pwa.updateReady || dismissed) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		role: "status",
		"data-testid": "pwa-update-banner",
		className: "fixed right-4 bottom-20 left-4 z-[90] mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-emerald-700/30 bg-[#0C2320] px-4 py-3 text-white shadow-2xl md:bottom-6",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex min-w-0 items-center gap-2.5 text-sm",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "size-4 shrink-0 text-emerald-300" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "truncate font-medium",
				children: t("pwa.updateAvailable")
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex shrink-0 items-center gap-1.5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: applyPwaUpdate,
				className: "rounded-xl bg-emerald-400 px-3 py-1.5 text-xs font-semibold text-neutral-950 hover:bg-emerald-300",
				children: t("pwa.updateNow")
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => setDismissed(true),
				"aria-label": t("common.close"),
				className: "grid size-7 place-items-center rounded-lg text-white/70 hover:bg-white/10",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-3.5" })
			})]
		})]
	});
}
function OfflineIndicator() {
	const { t } = useI18n();
	if (useOnlineStatus()) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		role: "status",
		"data-testid": "pwa-offline-banner",
		className: "fixed top-2 left-1/2 z-[95] flex -translate-x-1/2 items-center gap-2 rounded-full bg-neutral-950 px-4 py-2 text-xs font-medium text-white shadow-lg",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WifiOff, { className: "size-3.5 text-amber-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("pwa.offlineBanner") })]
	});
}
function PushNotificationsCard() {
	const { t } = useI18n();
	const [permission, setPermission] = (0, import_react.useState)(() => getNotificationPermission());
	const [busy, setBusy] = (0, import_react.useState)(false);
	const supported = isPushSupported();
	const handleEnable = async () => {
		setBusy(true);
		try {
			const res = await enablePushNotifications();
			setPermission(res.permission);
			if (res.permission === "granted") {
				toast.success(t("pwa.pushEnabled"));
				await showBrowserNotification("ROVVELAA", t("pwa.pushEnabled"));
			} else if (res.permission === "denied") toast.error(t("pwa.pushDenied"));
		} finally {
			setBusy(false);
		}
	};
	const handleTest = async () => {
		if (await showBrowserNotification("ROVVELAA", "Сповіщення працюють коректно / Notifications active")) toast.success(t("pwa.pushTest"));
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
		"data-testid": "pwa-push-card",
		className: "space-y-3 rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid size-10 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-[#0F4C45]",
					children: permission === "denied" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BellOff, { className: "size-5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "size-5" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-base font-semibold text-neutral-950",
					children: t("pwa.pushTitle")
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 text-xs text-neutral-600",
					children: t("pwa.pushDesc")
				})] })]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap items-center gap-2 sm:shrink-0",
				children: !supported ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs text-neutral-500",
					children: t("pwa.pushUnsupported")
				}) : permission === "granted" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "inline-flex items-center gap-1 text-xs font-semibold text-emerald-700",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-3.5" }),
						" ",
						t("pwa.pushEnabled")
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					type: "button",
					size: "sm",
					variant: "outline",
					onClick: () => void handleTest(),
					className: "h-9 rounded-xl bg-white",
					children: t("pwa.pushTest")
				})] }) : permission === "denied" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs font-medium text-amber-700",
					children: t("pwa.pushDenied")
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					type: "button",
					size: "sm",
					disabled: busy,
					"data-testid": "enable-push-btn",
					onClick: () => void handleEnable(),
					className: "h-9 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "size-3.5" }),
						" ",
						t("pwa.pushEnable")
					]
				})
			})]
		})
	});
}
//#endregion
export { initPwaRuntime as a, PushNotificationsCard as i, PWAInstallButton as n, PWAUpdateBanner as r, OfflineIndicator as t };
