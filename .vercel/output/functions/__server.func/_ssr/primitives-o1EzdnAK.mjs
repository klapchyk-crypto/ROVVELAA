import { i as __toESM } from "../_runtime.mjs";
import { O as fmtDate, m as STATUS_LABELS } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { _ as cn } from "./store-CFgGLtEd.mjs";
import { t as useI18n } from "./i18n-B0Ztag29.mjs";
import { t as useRouterState } from "../_libs/tanstack__react-router7.mjs";
import { n as ChevronDown, t as ChevronUp } from "../_libs/lucide-react20.mjs";
import { t as CircleCheck } from "../_libs/lucide-react23.mjs";
import { t as Clock } from "../_libs/lucide-react27.mjs";
import { t as History } from "../_libs/lucide-react36.mjs";
import { t as House } from "../_libs/lucide-react37.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/primitives-o1EzdnAK.js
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
function BookingStayPaymentSummary({ booking, viewerRole = "traveler" }) {
	const { t } = useI18n();
	const paymentKey = booking.status === "cancelled" || booking.status === "rejected" || booking.status === "no_show" ? booking.hostPaymentStatus === "disputed" ? "booking.payment.disputed" : booking.hostPaymentStatus === "owner_confirmed" ? "booking.payment.owner_confirmed" : "booking.payment.notRequired" : booking.status === "completed" || booking.hostPaymentStatus === "owner_confirmed" ? "booking.payment.owner_confirmed" : booking.hostPaymentStatus === "disputed" ? "booking.payment.disputed" : booking.hostPaymentStatus === "unconfirmed" ? "booking.payment.unconfirmed" : "booking.payment.awaiting_onsite";
	const paymentTone = paymentKey === "booking.payment.owner_confirmed" ? "border-emerald-200/80 bg-emerald-50 text-emerald-800" : paymentKey === "booking.payment.disputed" ? "border-red-200/80 bg-red-50 text-red-800" : paymentKey === "booking.payment.notRequired" ? "border-neutral-200/70 bg-neutral-100 text-neutral-600" : "border-amber-200/80 bg-amber-50/90 text-amber-800";
	const guestConf = booking.travelerStayConfirmation ?? "pending";
	const hostConf = booking.hostStayConfirmation ?? "pending";
	const guestConfKey = `booking.stay.${guestConf}`;
	const hostConfKey = `booking.stay.${hostConf}`;
	const guestLabel = viewerRole === "traveler" ? `${t("booking.stay.guestLabel")} (${t("booking.stay.youLabel")})` : t("booking.stay.guestLabel");
	const hostLabel = viewerRole === "host" ? `${t("booking.stay.hostLabel")} (${t("booking.stay.youLabel")})` : t("booking.stay.hostLabel");
	const confTextTone = (val) => val === "confirmed" ? "text-emerald-800" : val === "issue" || val === "no_show" || val === "early_checkout" ? "text-red-700" : "text-neutral-800";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"data-testid": `booking-stay-payment-summary-${booking.id}`,
		className: "flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] text-neutral-600",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: cn("rounded-md border px-2 py-0.5", paymentTone),
				children: [
					t("booking.payment.label"),
					":",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
						className: "font-semibold",
						children: t(paymentKey)
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "rounded-md border border-neutral-200/70 bg-neutral-50/90 px-2 py-0.5",
				children: [
					guestLabel,
					":",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
						className: cn("font-semibold", confTextTone(guestConf)),
						children: t(guestConfKey)
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "rounded-md border border-neutral-200/70 bg-neutral-50/90 px-2 py-0.5",
				children: [
					hostLabel,
					":",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
						className: cn("font-semibold", confTextTone(hostConf)),
						children: t(hostConfKey)
					})
				]
			})
		]
	});
}
function checkInLabel(status) {
	if (status === "confirmed") return "Підтверджено";
	if (status === "no_show") return "Незаїзд";
	if (status === "issue") return "Проблема";
	return "Очікує";
}
function checkInTone(status) {
	if (status === "confirmed") return "text-emerald-800";
	if (status === "no_show" || status === "issue") return "text-red-700";
	return "text-neutral-700";
}
/** Dual-side check-in confirmation status row (host + guest + mutual check-in milestone). */
function BookingCheckInAndStayBadges({ booking, viewerRole = "traveler" }) {
	const hostCi = booking.hostCheckInStatus ?? "pending";
	const guestCi = booking.travelerCheckInStatus ?? "pending";
	const isMutual = Boolean(booking.mutualCheckInConfirmedAt || hostCi === "confirmed" && guestCi === "confirmed");
	const isPartial = !isMutual && (hostCi === "confirmed" && guestCi === "pending" || guestCi === "confirmed" && hostCi === "pending");
	if (booking.status === "pending" || booking.status === "rejected" || booking.status === "cancelled") return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"data-testid": `booking-checkin-badges-${booking.id}`,
		className: "flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] text-neutral-600",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: cn("inline-flex items-center gap-1 rounded-md border px-2 py-0.5", hostCi === "confirmed" ? "border-emerald-200/80 bg-emerald-50/80" : hostCi === "no_show" || hostCi === "issue" ? "border-red-200/80 bg-red-50/80" : "border-neutral-200/70 bg-neutral-50/90"),
				children: [
					"Заселення · ",
					viewerRole === "host" ? "Власник (ви)" : "Власник",
					":",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
						className: cn("font-semibold", checkInTone(hostCi)),
						children: checkInLabel(hostCi)
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: cn("inline-flex items-center gap-1 rounded-md border px-2 py-0.5", guestCi === "confirmed" ? "border-emerald-200/80 bg-emerald-50/80" : guestCi === "issue" ? "border-red-200/80 bg-red-50/80" : "border-neutral-200/70 bg-neutral-50/90"),
				children: [
					"Заселення · ",
					viewerRole === "traveler" ? "Гість (ви)" : "Гість",
					":",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
						className: cn("font-semibold", checkInTone(guestCi)),
						children: checkInLabel(guestCi)
					})
				]
			}),
			isMutual && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "inline-flex items-center gap-1 rounded-md border border-emerald-300/80 bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-3" }), " Взаємне заселення зафіксовано"]
			}),
			isPartial && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "inline-flex items-center gap-1 rounded-md border border-amber-200/90 bg-amber-50/90 px-2 py-0.5 font-medium text-amber-800",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "size-3" }), " Очікує підтвердження другої сторони"]
			})
		]
	});
}
var ACTOR_LABELS = {
	traveler: "Гість",
	host: "Власник",
	admin: "Адміністратор",
	system: "Система"
};
var EVENT_LABELS = {
	booking_created: "Створено заявку на бронювання",
	booking_confirmed: "Бронювання підтверджено власником",
	booking_rejected: "Заявку відхилено власником",
	booking_cancelled: "Бронювання скасовано",
	host_checkin_confirmed: "Власник підтвердив заселення",
	traveler_checkin_confirmed: "Гість підтвердив заселення",
	mutual_checkin_confirmed: "Заселення взаємно підтверджено обома сторонами",
	checkin_issue_reported: "Повідомлено про проблему або незаїзд при заселенні",
	host_stay_confirmed: "Власник зафіксував підсумок проживання",
	traveler_stay_confirmed: "Гість зафіксував підсумок проживання",
	stay_completed: "Проживання взаємно підтверджено та завершено",
	stay_early_checkout: "Зафіксовано достроковий виїзд",
	booking_no_show: "Зафіксовано незаїзд",
	stay_needs_review: "Передано на перевірку адміністратору",
	dispute_opened: "Відкрито спір щодо бронювання",
	dispute_resolved: "Спір врегульовано адміністратором",
	commission_accrued: "Нараховано комісію платформи"
};
function synthesizeLegacyEvents(booking) {
	const list = [];
	if (booking.createdAt) list.push({
		id: `${booking.id}-created`,
		type: "booking_created",
		actorRole: "traveler",
		at: booking.createdAt
	});
	if (booking.hostCheckInConfirmedAt) list.push({
		id: `${booking.id}-host-ci`,
		type: "host_checkin_confirmed",
		actorRole: "host",
		at: booking.hostCheckInConfirmedAt,
		...booking.hostCheckInNote ? { note: booking.hostCheckInNote } : {}
	});
	if (booking.travelerCheckInConfirmedAt) list.push({
		id: `${booking.id}-guest-ci`,
		type: "traveler_checkin_confirmed",
		actorRole: "traveler",
		at: booking.travelerCheckInConfirmedAt,
		...booking.travelerCheckInNote ? { note: booking.travelerCheckInNote } : {}
	});
	if (booking.mutualCheckInConfirmedAt) list.push({
		id: `${booking.id}-mutual-ci`,
		type: "mutual_checkin_confirmed",
		actorRole: "system",
		at: booking.mutualCheckInConfirmedAt
	});
	if (booking.hostStayConfirmedAt) list.push({
		id: `${booking.id}-host-stay`,
		type: "host_stay_confirmed",
		actorRole: "host",
		at: booking.hostStayConfirmedAt,
		...booking.hostStayNote ? { note: booking.hostStayNote } : {}
	});
	if (booking.travelerStayConfirmedAt) list.push({
		id: `${booking.id}-guest-stay`,
		type: "traveler_stay_confirmed",
		actorRole: "traveler",
		at: booking.travelerStayConfirmedAt,
		...booking.travelerStayNote ? { note: booking.travelerStayNote } : {}
	});
	if (booking.disputeOpenedAt) list.push({
		id: `${booking.id}-dispute-open`,
		type: "dispute_opened",
		actorRole: "system",
		at: booking.disputeOpenedAt,
		...booking.disputeReason ? { note: booking.disputeReason } : {}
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
	const [open, setOpen] = (0, import_react.useState)(defaultOpen);
	const events = (0, import_react.useMemo)(() => {
		return [...booking.lifecycleEvents && booking.lifecycleEvents.length > 0 ? booking.lifecycleEvents : synthesizeLegacyEvents(booking)].sort((a, b) => a.at.localeCompare(b.at));
	}, [booking]);
	if (events.length === 0) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"data-testid": `booking-timeline-${booking.id}`,
		className: "rounded-xl border border-neutral-200/70 bg-neutral-50/60",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			onClick: () => setOpen((prev) => !prev),
			className: "flex min-h-[38px] w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-medium text-neutral-700 hover:text-neutral-950",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "inline-flex items-center gap-1.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: "size-3.5 text-[#0F4C45]" }),
					"Історія подій (",
					events.length,
					")"
				]
			}), open ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "size-4" })]
		}), open && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
			className: "space-y-2 border-t border-neutral-200/70 px-3.5 py-3 text-xs",
			children: events.map((ev) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
				className: "flex items-start gap-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "mt-1.5 size-1.5 shrink-0 rounded-full bg-[#0F4C45]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 flex-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-x-2 gap-y-0.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-semibold text-neutral-900",
								children: EVENT_LABELS[ev.type] ?? ev.type
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] text-neutral-500",
								children: ACTOR_LABELS[ev.actorRole] ?? ev.actorRole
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
export { useBookingDeepLinkParam as _, CabinetHeader as a, Field as c, Panel as d, PhotoBox as f, fmtRange as g, fmtDateTimeShort as h, BookingStayPaymentSummary as i, FilterTabs as l, fieldInputClass as m, BookingLifecycleTimeline as n, CommissionStatusLabel as o, UserAvatar as p, BookingStatusLabel as r, EmptyState as s, BookingCheckInAndStayBadges as t, ListingStatusLabel as u };
