import { i as __toESM } from "../_runtime.mjs";
import { I as getLoadedUkraineGeo, U as loadUkraineGeoCatalog, nt as searchUkraineLocations, rt as settlementShortType } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { g as cn } from "./store-CcOlJALG.mjs";
import { t as LoaderCircle } from "../_libs/lucide-react40.mjs";
import { t as MapPin } from "../_libs/lucide-react44.mjs";
import { t as X } from "../_libs/lucide-react64.mjs";
import { l as inputClass } from "./primitives-juQDszSm.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/settlement-picker-C30lwUTJ.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
/**
* Lazily loads the full ~29,711-settlement Ukraine catalog once and caches it in memory.
*/
function useUkraineGeo() {
	const [index, setIndex] = (0, import_react.useState)(() => getLoadedUkraineGeo());
	const [loading, setLoading] = (0, import_react.useState)(() => !getLoadedUkraineGeo());
	const [error, setError] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (index) return;
		let active = true;
		setLoading(true);
		loadUkraineGeoCatalog().then((loaded) => {
			if (!active) return;
			setIndex(loaded);
			setLoading(false);
		}).catch((err) => {
			if (!active) return;
			setError(err instanceof Error ? err.message : "Помилка завантаження бази");
			setLoading(false);
		});
		return () => {
			active = false;
		};
	}, [index]);
	return {
		index,
		loading,
		error
	};
}
/**
* Autocomplete input connected to the full Ukraine settlements catalog (KATOTTG + OSM + GeoNames).
* Used in HOST ListingWizard so any city, town, village, or resort can be selected with exact coordinates.
*/
function SettlementPicker({ value, regionId, placeholder = "Почніть вводити місто, селище або село (напр. Космач)", onChangeText, onSelect, ariaLabel = "Населений пункт" }) {
	const { index, loading } = useUkraineGeo();
	const [open, setOpen] = (0, import_react.useState)(false);
	const [activeIdx, setActiveIdx] = (0, import_react.useState)(0);
	const containerRef = (0, import_react.useRef)(null);
	const items = (0, import_react.useMemo)(() => {
		if (!index) return [];
		const primary = searchUkraineLocations(index, value, {
			regionId: regionId || void 0,
			includeRegions: false,
			limit: 10
		});
		if (primary.length === 0 && regionId && value.trim().length >= 2) return searchUkraineLocations(index, value, {
			includeRegions: false,
			limit: 10
		});
		return primary;
	}, [
		index,
		value,
		regionId
	]);
	(0, import_react.useEffect)(() => {
		setActiveIdx(0);
	}, [value, regionId]);
	(0, import_react.useEffect)(() => {
		const onDocClick = (e) => {
			if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
		};
		document.addEventListener("mousedown", onDocClick);
		return () => document.removeEventListener("mousedown", onDocClick);
	}, []);
	const pick = (item) => {
		if (item.settlement) onSelect(item.settlement);
		else onChangeText(item.name);
		setOpen(false);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		ref: containerRef,
		className: "relative",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				type: "text",
				role: "combobox",
				"aria-expanded": open,
				"aria-autocomplete": "list",
				"aria-label": ariaLabel,
				value,
				placeholder,
				className: cn(inputClass, "pr-8"),
				onFocus: () => setOpen(true),
				onChange: (e) => {
					onChangeText(e.target.value);
					setOpen(true);
				},
				onKeyDown: (e) => {
					if (!open || items.length === 0) return;
					if (e.key === "ArrowDown") {
						e.preventDefault();
						setActiveIdx((i) => (i + 1) % items.length);
					} else if (e.key === "ArrowUp") {
						e.preventDefault();
						setActiveIdx((i) => (i - 1 + items.length) % items.length);
					} else if (e.key === "Enter") {
						const target = items[activeIdx];
						if (target) {
							e.preventDefault();
							pick(target);
						}
					} else if (e.key === "Escape") setOpen(false);
				}
			}), loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" }) : value ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				"aria-label": "Очистити населений пункт",
				onClick: () => {
					onChangeText("");
					setOpen(true);
				},
				className: "absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:text-foreground",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-3.5" })
			}) : null]
		}), open && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			role: "listbox",
			className: "absolute left-0 right-0 top-full z-40 mt-1 max-h-64 overflow-y-auto rounded-lg border bg-popover p-1 shadow-lg",
			children: loading && !index ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "px-3 py-2 text-xs text-muted-foreground",
				children: "Завантажуємо довідник населених пунктів України…"
			}) : items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "px-3 py-2 text-xs text-muted-foreground",
				children: "Населений пункт не знайдено. Перевірте написання або спробуйте ввести назву українською, російською чи латиницею."
			}) : items.map((item, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				role: "option",
				"aria-selected": idx === activeIdx,
				onMouseDown: (e) => e.preventDefault(),
				onClick: () => pick(item),
				className: cn("flex w-full items-start gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors", idx === activeIdx ? "bg-accent text-accent-foreground" : "hover:bg-accent/60"),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "mt-0.5 size-3.5 shrink-0 text-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "min-w-0 flex-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "block truncate font-medium",
						children: [item.type ? `${settlementShortType(item.type)} ` : "", item.name]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "block truncate text-[11px] text-muted-foreground",
						children: item.subtitle
					})]
				})]
			}, item.code))
		})]
	});
}
//#endregion
export { useUkraineGeo as n, SettlementPicker as t };
