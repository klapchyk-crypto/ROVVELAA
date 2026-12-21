import { i as __toESM } from "../_runtime.mjs";
import { A as fmtDate, g as STATUS_LABELS, n as BOOKING_LABELS, s as COMMISSION_STATUS_LABELS } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { g as cn } from "./store-CcOlJALG.mjs";
import { t as useI18n } from "./i18n-KL4zLdLF.mjs";
import { t as House } from "../_libs/lucide-react36.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/primitives-CwNvEkNc.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function fmtRange(from, to) {
	return `${fmtDate(from)} — ${fmtDate(to)}`;
}
var fieldInputClass = "h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-sm text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60";
/** Clean page header with optional right-aligned actions. */
function CabinetHeader({ title, subtitle, actions }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-3 border-b border-neutral-900/[0.08] pb-5 sm:flex-row sm:items-end sm:justify-between",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "min-w-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-2xl font-semibold tracking-tight text-neutral-950 text-balance sm:text-[28px]",
				children: title
			}), subtitle && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1.5 max-w-2xl text-sm leading-relaxed text-neutral-600",
				children: subtitle
			})]
		}), actions && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex shrink-0 flex-wrap items-center gap-2",
			children: actions
		})]
	});
}
/** Translucent Glassmorphism section surface with subtle luminous border (no nested cards). */
function Panel({ title, description, action, noPadding, className, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: cn("glass-card overflow-hidden rounded-2xl transition-shadow duration-200", className),
		children: [(title || description || action) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap items-center justify-between gap-3 border-b border-neutral-900/[0.07] px-5 py-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0",
				children: [title && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-base font-semibold tracking-tight text-neutral-950",
					children: title
				}), description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 text-xs text-neutral-600",
					children: description
				})]
			}), action && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "shrink-0",
				children: action
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: noPadding ? "" : "p-5",
			children
		})]
	});
}
/** Zero-pill semantic status text label (explicit text + restrained color). */
function StatusLabel({ tone = "neutral", label }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: cn("text-xs font-semibold whitespace-nowrap", tone === "positive" ? "text-emerald-700" : tone === "warning" ? "text-amber-700" : tone === "danger" ? "text-red-700" : tone === "info" ? "text-sky-700" : "text-neutral-600"),
		children: label
	});
}
function BookingStatusLabel({ status }) {
	const { locale, t } = useI18n();
	const tone = status === "completed" || status === "confirmed" || status === "checked_in" ? "positive" : status === "pending" || status === "awaiting_payment" || status === "awaiting_stay_confirmation" ? "warning" : status === "needs_review" || status === "rejected" || status === "no_show" ? "danger" : "neutral";
	const key = `status.${status}`;
	const label = locale === "uk" ? BOOKING_LABELS[status] ?? status : t(key);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusLabel, {
		tone,
		label
	});
}
function ListingStatusLabel({ status }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusLabel, {
		tone: status === "published" ? "positive" : status === "pending" || status === "moderation" || status === "needs_fixes" ? "warning" : status === "rejected" || status === "blocked" || status === "deleted" ? "danger" : "neutral",
		label: STATUS_LABELS[status] ?? status
	});
}
function CommissionStatusLabel({ status }) {
	const { locale, t } = useI18n();
	const tone = status === "paid" || status === "waived" ? "positive" : status === "overdue" || status === "disputed" ? "danger" : "warning";
	const key = `commission.${status}`;
	const label = locale === "uk" ? COMMISSION_STATUS_LABELS[status] ?? status : t(key);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusLabel, {
		tone,
		label
	});
}
/** Interactive frosted-glass segmented filter buttons (single-line, touch-friendly). */
function FilterTabs({ value, onChange, options }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "no-scrollbar glass-soft inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl p-1",
		children: options.map((opt) => {
			const active = opt.value === value;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: () => onChange(opt.value),
				className: cn("inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-all", active ? "bg-white/90 text-neutral-950 shadow-xs" : "text-neutral-700 hover:bg-white/45 hover:text-neutral-950"),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: opt.label }), opt.count !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "tabular-nums text-[11px] text-neutral-500",
					children: opt.count
				})]
			}, opt.value);
		})
	});
}
/** Clean empty state placeholder with action slot. */
function EmptyState({ icon: Icon, title, description, action }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col items-center justify-center px-6 py-12 text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "glass-soft grid size-12 place-items-center rounded-2xl text-[#0F4C45]",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-5" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
				className: "mt-4 font-display text-base font-semibold text-neutral-950",
				children: title
			}),
			description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1.5 max-w-md text-sm leading-relaxed text-neutral-600",
				children: description
			}),
			action && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-5",
				children: action
			})
		]
	});
}
/** Form field wrapper with label and optional hint. */
function Field({ label, hint, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-1.5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
				className: "block text-xs font-medium text-neutral-700",
				children: label
			}),
			children,
			hint && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-neutral-500",
				children: hint
			})
		]
	});
}
/** Resilient property photo box with styled fallback (Zero-Broken-Image Policy). */
function PhotoBox({ src, alt, className }) {
	const [failed, setFailed] = (0, import_react.useState)(false);
	if (!src || failed) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: cn("grid place-items-center bg-neutral-100 text-neutral-400", className),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(House, { className: "size-5" })
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
		src,
		alt,
		loading: "lazy",
		referrerPolicy: "no-referrer",
		onError: () => setFailed(true),
		className: cn("object-cover", className)
	});
}
/** Initials/photo avatar without decorative dots. */
function UserAvatar({ name, avatarUrl, size = "md" }) {
	const [failed, setFailed] = (0, import_react.useState)(false);
	const dim = size === "sm" ? "size-8 text-xs" : size === "lg" ? "size-14 text-lg" : "size-10 text-sm";
	const initials = name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("") || "R";
	if (avatarUrl && !failed) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
		src: avatarUrl,
		alt: name,
		referrerPolicy: "no-referrer",
		onError: () => setFailed(true),
		className: cn("shrink-0 rounded-full border border-neutral-200 object-cover", dim)
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: cn("grid shrink-0 place-items-center rounded-full bg-[#0F4C45] font-display font-semibold text-white", dim),
		children: initials
	});
}
//#endregion
export { Field as a, Panel as c, fieldInputClass as d, fmtRange as f, EmptyState as i, PhotoBox as l, CabinetHeader as n, FilterTabs as o, CommissionStatusLabel as r, ListingStatusLabel as s, BookingStatusLabel as t, UserAvatar as u };
