import { h as STATUS_LABELS } from "./ssr.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { _ as cn } from "./store-Dq-N5U6i.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-B6J5b4iM~AdminAnalyticsAndPeople-fl6Mjr7F~AdminInven~mgd7gh88+[...].mjs";
import { t as Minus } from "../_libs/lucide-react53.mjs";
import { t as Plus } from "../_libs/lucide-react59.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/primitives-Cs6QUE0z.js
var import_jsx_runtime = require_jsx_runtime();
function Logo({ sub, light = false, to = "/" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
		to,
		...to === "/" ? { search: {} } : {},
		className: "flex items-center gap-2.5",
		"aria-label": "ROVVELA",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "grid size-8 shrink-0 place-items-center rounded-md bg-forest-deep",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
				viewBox: "0 0 64 64",
				className: "size-5.5",
				"aria-hidden": true,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M12 46 26 22l9 14 5-7 12 17z",
					fill: "none",
					stroke: "var(--ink-foreground)",
					strokeWidth: "4.5",
					strokeLinejoin: "round"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "46",
					cy: "18",
					r: "4.5",
					fill: "var(--ember)"
				})]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "flex flex-col leading-none",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: cn("font-display text-[15px] font-semibold tracking-[0.22em]", light ? "text-ink-foreground" : "text-foreground"),
				children: "ROVVELA"
			}), sub && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: cn("mt-1 text-[10px] font-medium tracking-[0.24em]", light ? "text-ember" : "text-muted-foreground"),
				children: sub
			})]
		})]
	});
}
var TONE = {
	success: "bg-success/10 text-success border-success/25",
	warning: "bg-warning/12 text-ember-foreground border-warning/35",
	info: "bg-info/10 text-info border-info/25",
	danger: "bg-destructive/10 text-destructive border-destructive/25",
	neutral: "bg-muted/80 text-muted-foreground border-border",
	ember: "bg-ember/15 text-ember-foreground border-ember/35"
};
function Pill({ tone = "neutral", children, className }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium leading-4", TONE[tone], className),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "size-1.5 shrink-0 rounded-full bg-current opacity-75" }), children]
	});
}
var LISTING_TONE = {
	demo: "ember",
	draft: "neutral",
	pending: "warning",
	moderation: "warning",
	approved: "info",
	published: "success",
	needs_fixes: "ember",
	rejected: "danger",
	paused: "info",
	blocked: "danger",
	archived: "neutral",
	deleted: "danger"
};
var ListingStatusPill = ({ status }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
	tone: LISTING_TONE[status],
	children: STATUS_LABELS[status]
});
function Panel({ title, description, action, children, className, bodyClass }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: cn("rounded-lg border bg-card", className),
		children: [(title || action) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "flex min-h-12 items-center justify-between gap-3 border-b px-4 py-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "truncate font-sans text-sm font-semibold tracking-normal text-foreground",
					children: title
				}), description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 truncate text-xs text-muted-foreground",
					children: description
				})]
			}), action && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "shrink-0",
				children: action
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: cn("p-4", bodyClass),
			children
		})]
	});
}
function PageHeader({ title, description, actions }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mb-5 flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-end sm:justify-between",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "min-w-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-xl font-semibold tracking-tight text-foreground sm:text-2xl",
				children: title
			}), description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground",
				children: description
			})]
		}), actions && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex shrink-0 flex-wrap items-center gap-2",
			children: actions
		})]
	});
}
function Field({ label, hint, error, children, className }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: cn("block", className),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "mb-1.5 block text-xs font-medium text-foreground",
				children: label
			}),
			children,
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "mt-1 block text-xs text-destructive",
				children: error
			}) : hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "mt-1 block text-xs text-muted-foreground",
				children: hint
			}) : null
		]
	});
}
var inputClass = "h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-hidden transition-colors placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20";
function Stepper({ label, value, onChange, min = 0, max = 50 }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-center justify-between gap-3 rounded-md border bg-card px-3 py-2.5",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "min-w-0 text-sm font-medium",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex shrink-0 items-center gap-2",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-label": `Зменшити: ${label}`,
					disabled: value <= min,
					onClick: () => onChange(Math.max(min, value - 1)),
					className: "grid size-8 place-items-center rounded-md border transition-colors hover:bg-accent disabled:opacity-40",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "size-3.5" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "tabular w-7 text-center text-sm font-semibold",
					children: value
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-label": `Збільшити: ${label}`,
					disabled: value >= max,
					onClick: () => onChange(Math.min(max, value + 1)),
					className: "grid size-8 place-items-center rounded-md border transition-colors hover:bg-accent disabled:opacity-40",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-3.5" })
				})
			]
		})]
	});
}
function Empty({ title, text, action }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col items-center justify-center rounded-lg border border-dashed bg-card/50 px-6 py-12 text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm font-semibold text-foreground",
				children: title
			}),
			text && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 max-w-sm text-sm text-muted-foreground",
				children: text
			}),
			action && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4",
				children: action
			})
		]
	});
}
function Avatar({ name, className }) {
	const initials = name.trim().split(/\s+/).map((p) => p[0] ?? "").join("").slice(0, 2).toUpperCase();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: cn("grid size-8 shrink-0 place-items-center rounded-md bg-sand text-xs font-semibold text-forest-deep", className),
		children: initials || "R"
	});
}
//#endregion
export { Logo as a, Stepper as c, ListingStatusPill as i, inputClass as l, Empty as n, PageHeader as o, Field as r, Panel as s, Avatar as t };
