import { i as __toESM } from "../_runtime.mjs";
import { N as fmtDate, h as STATUS_LABELS } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { _ as cn } from "./store-Dq-N5U6i.mjs";
import { t as useRouterState } from "../_libs/tanstack__react-router7.mjs";
import { n as ChevronDown, t as ChevronUp } from "../_libs/lucide-react19.mjs";
import { t as History } from "../_libs/lucide-react38.mjs";
import { t as House } from "../_libs/lucide-react39.mjs";
import { t as useI18n } from "./i18n-D2bgXz2x.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/primitives-BSMzPKTD.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function fmtRange(from, to) {
	return `${fmtDate(from)} — ${fmtDate(to)}`;
}
function fmtDateTimeShort(iso) {
	if (!iso) return "—";
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return iso.slice(0, 16).replace("T", " ");
	return `${fmtDate(iso)}, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
/** Reads ?booking=<id> from TanStack Router location (SSR, browser, and memory history safe). */
function useBookingDeepLinkParam() {
	const searchStr = useRouterState({ select: (state) => state.location.searchStr ?? "" });
	return (0, import_react.useMemo)(() => {
		if (!searchStr) return null;
		try {
			return new URLSearchParams(searchStr).get("booking")?.trim() || null;
		} catch {
			return null;
		}
	}, [searchStr]);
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
	const { t } = useI18n();
	const tone = status === "completed" || status === "confirmed" || status === "checked_in" ? "positive" : status === "pending" || status === "awaiting_payment" || status === "awaiting_stay_confirmation" ? "warning" : status === "needs_review" || status === "rejected" || status === "no_show" ? "danger" : "neutral";
	const key = `status.${status}`;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusLabel, {
		tone,
		label: t(key)
	});
}
var ACTOR_LABELS_BY_LOCALE = {
	uk: {
		traveler: "Гість",
		host: "Власник",
		admin: "Адміністратор",
		system: "Система"
	},
	ru: {
		traveler: "Гость",
		host: "Владелец",
		admin: "Администратор",
		system: "Система"
	},
	en: {
		traveler: "Guest",
		host: "Owner",
		admin: "Administrator",
		system: "System"
	}
};
var EVENT_LABELS_BY_LOCALE = {
	uk: {
		booking_created: "Створено заявку на бронювання",
		booking_requested: "Створено заявку на бронювання",
		booking_auto_confirmed: "Бронювання підтверджено",
		booking_confirmed: "Бронювання підтверджено власником",
		status_confirmed: "Бронювання підтверджено власником",
		booking_rejected: "Заявку відхилено власником",
		status_rejected: "Заявку відхилено власником",
		booking_cancelled: "Бронювання скасовано",
		status_cancelled: "Бронювання скасовано",
		stay_confirmation_requested: "Очікується підтвердження власника після виїзду",
		host_stay_confirmed: "Власник підтвердив, що проживання відбулося",
		stay_completed: "Проживання завершено",
		booking_no_show: "Проживання не відбулося",
		commission_accrued: "Нараховано комісію ROVVELA",
		host_checkin_confirmed: "Власник підтвердив заселення",
		traveler_checkin_confirmed: "Гість підтвердив заселення",
		mutual_checkin_confirmed: "Заселення підтверджено",
		traveler_stay_confirmed: "Гість підтвердив проживання",
		stay_early_checkout: "Зафіксовано достроковий виїзд",
		stay_needs_review: "Передано на перевірку адміністратору",
		dispute_opened: "Зафіксовано звернення щодо бронювання",
		dispute_resolved: "Рішення адміністратора"
	},
	ru: {
		booking_created: "Создана заявка на бронирование",
		booking_requested: "Создана заявка на бронирование",
		booking_auto_confirmed: "Бронирование подтверждено",
		booking_confirmed: "Бронирование подтверждено владельцем",
		status_confirmed: "Бронирование подтверждено владельцем",
		booking_rejected: "Заявка отклонена владельцем",
		status_rejected: "Заявка отклонена владельцем",
		booking_cancelled: "Бронирование отменено",
		status_cancelled: "Бронирование отменено",
		stay_confirmation_requested: "Ожидает подтверждения владельца после выезда",
		host_stay_confirmed: "Владелец подтвердил, что проживание состоялось",
		stay_completed: "Проживание завершено",
		booking_no_show: "Проживание не состоялось",
		commission_accrued: "Начислена комиссия ROVVELA",
		host_checkin_confirmed: "Владелец подтвердил заселение",
		traveler_checkin_confirmed: "Гость подтвердил заселение",
		mutual_checkin_confirmed: "Заселение подтверждено",
		traveler_stay_confirmed: "Гость подтвердил проживание",
		stay_early_checkout: "Зафиксирован ранний выезд",
		stay_needs_review: "Передано на проверку администратору",
		dispute_opened: "Зафиксировано обращение по бронированию",
		dispute_resolved: "Решение администратора"
	},
	en: {
		booking_created: "Booking request created",
		booking_requested: "Booking request created",
		booking_auto_confirmed: "Booking confirmed",
		booking_confirmed: "Booking confirmed by owner",
		status_confirmed: "Booking confirmed by owner",
		booking_rejected: "Request declined by owner",
		status_rejected: "Request declined by owner",
		booking_cancelled: "Booking cancelled",
		status_cancelled: "Booking cancelled",
		stay_confirmation_requested: "Awaiting owner confirmation after checkout",
		host_stay_confirmed: "Owner confirmed the stay took place",
		stay_completed: "Stay completed",
		booking_no_show: "Stay did not take place",
		commission_accrued: "ROVVELA commission accrued",
		host_checkin_confirmed: "Owner confirmed check-in",
		traveler_checkin_confirmed: "Guest confirmed check-in",
		mutual_checkin_confirmed: "Check-in confirmed",
		traveler_stay_confirmed: "Guest confirmed stay",
		stay_early_checkout: "Early checkout recorded",
		stay_needs_review: "Sent for admin review",
		dispute_opened: "Booking report recorded",
		dispute_resolved: "Administrator decision"
	}
};
function synthesizeLegacyEvents(booking) {
	const list = [];
	if (booking.createdAt) list.push({
		id: `${booking.id}-created`,
		type: "booking_requested",
		actorRole: "traveler",
		at: booking.createdAt
	});
	if (booking.hostStayConfirmedAt) list.push({
		id: `${booking.id}-host-stay`,
		type: booking.status === "no_show" ? "booking_no_show" : "host_stay_confirmed",
		actorRole: "host",
		at: booking.hostStayConfirmedAt,
		...booking.hostStayNote ? { note: booking.hostStayNote } : {}
	});
	if (booking.disputeResolvedAt) list.push({
		id: `${booking.id}-dispute-resolved`,
		type: "dispute_resolved",
		actorRole: "admin",
		at: booking.disputeResolvedAt,
		...booking.disputeResolution ? { note: booking.disputeResolution } : {}
	});
	return list.sort((a, b) => a.at.localeCompare(b.at));
}
/** Collapsible chronological lifecycle event timeline for a booking. */
function BookingLifecycleTimeline({ booking, defaultOpen = false }) {
	const { locale, t } = useI18n();
	const [open, setOpen] = (0, import_react.useState)(defaultOpen);
	const events = (0, import_react.useMemo)(() => {
		return [...booking.lifecycleEvents && booking.lifecycleEvents.length > 0 ? booking.lifecycleEvents : synthesizeLegacyEvents(booking)].sort((a, b) => a.at.localeCompare(b.at));
	}, [booking]);
	if (events.length === 0) return null;
	const actorLabels = ACTOR_LABELS_BY_LOCALE[locale] ?? ACTOR_LABELS_BY_LOCALE.uk;
	const eventLabels = EVENT_LABELS_BY_LOCALE[locale] ?? EVENT_LABELS_BY_LOCALE.uk;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"data-testid": `booking-timeline-${booking.id}`,
		className: "rounded-xl border border-neutral-200/80 bg-neutral-50/70",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			onClick: () => setOpen((prev) => !prev),
			className: "flex min-h-[42px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-medium text-neutral-700 hover:text-neutral-950",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "inline-flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: "size-3.5 text-[#1A6EF5]" }), t("bookingUi.historyTitle", { count: events.length })]
			}), open ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "size-4" })]
		}), open && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
			className: "space-y-2.5 border-t border-neutral-200/75 px-3.5 py-3 text-xs",
			children: events.map((ev) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
				className: "flex items-start gap-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "mt-1.5 size-1.5 shrink-0 rounded-full bg-[#1A6EF5]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 flex-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-x-2 gap-y-0.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-semibold text-neutral-900",
								children: eventLabels[ev.type] ?? ev.type
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] text-neutral-500",
								children: actorLabels[ev.actorRole] ?? ev.actorRole
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] text-neutral-400 tabular-nums",
								children: fmtDateTimeShort(ev.at)
							})
						]
					}), ev.note && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 text-[11px] leading-relaxed text-neutral-600",
						children: ev.note
					})]
				})]
			}, ev.id))
		})]
	});
}
function ListingStatusLabel({ status }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusLabel, {
		tone: status === "published" ? "positive" : status === "pending" || status === "moderation" || status === "needs_fixes" ? "warning" : status === "rejected" || status === "blocked" || status === "deleted" ? "danger" : "neutral",
		label: STATUS_LABELS[status] ?? status
	});
}
function CommissionStatusLabel({ status }) {
	const { t } = useI18n();
	const tone = status === "paid" || status === "waived" ? "positive" : status === "overdue" || status === "disputed" ? "danger" : "warning";
	const key = `commission.${status}`;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusLabel, {
		tone,
		label: t(key)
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
export { EmptyState as a, ListingStatusLabel as c, UserAvatar as d, fieldInputClass as f, useBookingDeepLinkParam as h, CommissionStatusLabel as i, Panel as l, fmtRange as m, BookingStatusLabel as n, Field as o, fmtDateTimeShort as p, CabinetHeader as r, FilterTabs as s, BookingLifecycleTimeline as t, PhotoBox as u };
