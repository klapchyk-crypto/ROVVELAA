import { i as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/lazy-route-D3f_qVF7.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var CHUNK_RELOAD_KEY = "rovvela:chunk-reload-attempted";
function isDynamicImportError(err) {
	if (!(err instanceof Error)) return false;
	return /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk|ChunkLoadError/i.test(err.message);
}
function RouteChunkFallback() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-[40vh] w-full items-center justify-center p-6",
		role: "status",
		"aria-live": "polite",
		"aria-label": "Завантаження сторінки",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-7 w-7 animate-spin rounded-full border-2 border-[#085C5E]/20 border-t-[#085C5E]" })
	});
}
var LazyRouteErrorBoundary = class extends import_react.Component {
	state = { hasError: false };
	static getDerivedStateFromError() {
		return { hasError: true };
	}
	componentDidCatch(error, info) {
		console.error(`[ROVVELA] Lazy route "${this.props.routeLabel}" failed:`, error, info);
	}
	render() {
		if (this.state.hasError) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			role: "alert",
			className: "flex min-h-[40vh] w-full items-center justify-center p-6",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "glass-sheet w-full max-w-md rounded-3xl p-6 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-lg font-semibold text-neutral-950",
						children: "Не вдалося завантажити розділ"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-neutral-600",
						children: "Спробуйте повторити завантаження або оновити сторінку."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-5 flex flex-wrap justify-center gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => this.setState({ hasError: false }),
							className: "inline-flex h-10 items-center justify-center rounded-xl bg-[#0F4C45] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0B3B35]",
							children: "Спробувати ще раз"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								if (typeof window !== "undefined") window.location.reload();
							},
							className: "inline-flex h-10 items-center justify-center rounded-xl border border-neutral-300 bg-white/80 px-4 text-sm font-medium text-neutral-800 transition-colors hover:bg-white",
							children: "Оновити сторінку"
						})]
					})
				]
			})
		});
		return this.props.children;
	}
};
/**
* Wraps a dynamically imported named React component in React.lazy + Suspense + ErrorBoundary
* with automatic recovery when a stale deployment chunk hash is requested after a Vercel redeploy.
*/
function lazyRoute(loader, exportName, props) {
	const LazyComponent = (0, import_react.lazy)(async () => {
		try {
			const target = (await loader())[exportName];
			if (typeof target !== "function") throw new Error(`Route export "${String(exportName)}" was not found in loaded module`);
			if (typeof window !== "undefined") try {
				window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
			} catch {}
			return { default: target };
		} catch (err) {
			if (typeof window !== "undefined" && isDynamicImportError(err)) {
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
	function LazyRouteWrapper(wrapperProps) {
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LazyRouteErrorBoundary, {
			routeLabel: String(exportName),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.Suspense, {
				fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RouteChunkFallback, {}),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LazyComponent, {
					...props ?? {},
					children: wrapperProps?.children
				})
			})
		});
	}
	LazyRouteWrapper.displayName = `LazyRoute(${String(exportName)})`;
	return LazyRouteWrapper;
}
//#endregion
export { lazyRoute as n, LazyRouteErrorBoundary as t };
