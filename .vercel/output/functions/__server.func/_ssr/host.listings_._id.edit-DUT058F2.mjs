import { i as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as LazyRouteErrorBoundary } from "./lazy-route-D3f_qVF7.mjs";
import { t as Route } from "./host.listings_._id.edit-DFJKKZLp.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/host.listings_._id.edit-DUT058F2.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var CHUNK_RELOAD_KEY = "rovvela:chunk-reload-attempted";
var LazyHostEditListingPage = (0, import_react.lazy)(async () => {
	try {
		const mod = await import("./HostDashboardAndListings-B4UDbxDb.mjs");
		if (typeof window !== "undefined") try {
			window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
		} catch {}
		return { default: mod.HostEditListingPage };
	} catch (err) {
		const isChunkErr = err instanceof Error && /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk|ChunkLoadError/i.test(err.message);
		if (typeof window !== "undefined" && isChunkErr) {
			let alreadyReloaded = false;
			try {
				alreadyReloaded = window.sessionStorage.getItem(CHUNK_RELOAD_KEY) === window.location.pathname;
			} catch {
				alreadyReloaded = false;
			}
			if (!alreadyReloaded) {
				try {
					window.sessionStorage.setItem(CHUNK_RELOAD_KEY, window.location.pathname);
				} catch {}
				window.location.reload();
				return new Promise(() => {});
			}
		}
		throw err;
	}
});
function HostEditListingRoute() {
	const { id } = Route.useParams();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LazyRouteErrorBoundary, {
		routeLabel: "HostEditListingPage",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.Suspense, {
			fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex min-h-[40vh] w-full items-center justify-center p-6",
				role: "status",
				"aria-live": "polite",
				"aria-label": "Завантаження редактора об'єкта",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-7 w-7 animate-spin rounded-full border-2 border-[#085C5E]/20 border-t-[#085C5E]" })
			}),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LazyHostEditListingPage, { listingId: id })
		})
	});
}
//#endregion
export { HostEditListingRoute as component };
