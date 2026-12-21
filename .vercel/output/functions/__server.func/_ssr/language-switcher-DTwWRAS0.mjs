import { i as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { g as cn } from "./store-Cla9U4rO.mjs";
import { n as useI18n, t as SUPPORTED_LOCALES } from "./i18n-DdBwk13G.mjs";
import { t as Check } from "../_libs/lucide-react18.mjs";
import { t as Globe } from "../_libs/lucide-react35.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/language-switcher-DTwWRAS0.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function LanguageSwitcher({ compact = false, className }) {
	const { locale, setLocale, t } = useI18n();
	const [open, setOpen] = (0, import_react.useState)(false);
	const rootRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		const onPointerDown = (e) => {
			if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
		};
		const onKeyDown = (e) => {
			if (e.key === "Escape") setOpen(false);
		};
		document.addEventListener("mousedown", onPointerDown);
		document.addEventListener("keydown", onKeyDown);
		return () => {
			document.removeEventListener("mousedown", onPointerDown);
			document.removeEventListener("keydown", onKeyDown);
		};
	}, [open]);
	const current = SUPPORTED_LOCALES.find((l) => l.code === locale) ?? SUPPORTED_LOCALES[0];
	const handleSelect = (code) => {
		setLocale(code);
		setOpen(false);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		ref: rootRef,
		className: cn("relative", className),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			"data-testid": "language-switcher",
			"aria-haspopup": "menu",
			"aria-expanded": open,
			"aria-label": t("common.language"),
			onClick: () => setOpen((v) => !v),
			className: cn("inline-flex items-center justify-center gap-1.5 rounded-xl border border-neutral-200/80 bg-white/85 font-semibold text-neutral-800 shadow-2xs transition-colors hover:bg-white", compact ? "h-10 px-2.5 text-xs" : "h-10 px-3 text-xs"),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, { className: "size-3.5 text-[#0F4C45]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "tracking-wide uppercase",
				children: current.short
			})]
		}), open && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			role: "menu",
			"data-testid": "language-switcher-menu",
			"aria-label": t("common.language"),
			className: "absolute right-0 z-50 mt-2 w-44 rounded-2xl border border-neutral-200/90 bg-white p-1.5 shadow-xl",
			children: SUPPORTED_LOCALES.map((item) => {
				const active = item.code === locale;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					role: "menuitemradio",
					"aria-checked": active,
					"data-testid": `lang-option-${item.code}`,
					onClick: () => handleSelect(item.code),
					className: cn("flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors", active ? "bg-emerald-50 font-semibold text-[#0F4C45]" : "text-neutral-700 hover:bg-neutral-100"),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono text-xs font-bold opacity-75",
							children: item.short
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.label })]
					}), active && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-4 text-[#0F4C45]" })]
				}, item.code);
			})
		})]
	});
}
//#endregion
export { LanguageSwitcher as t };
