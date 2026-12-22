import { i as __toESM } from "../_runtime.mjs";
import { N as fmtDate, X as money, a as CATEGORY_MAP, ft as toISODate, l as DIRECT_PAYMENT_METHOD_LABELS, nt as plural, u as HOST_PAYMENT_STATUS_LABELS } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { _ as cn, t as Button } from "./store-Dq-N5U6i.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-B6J5b4iM~AdminAnalyticsAndPeople-fl6Mjr7F~AdminInven~mgd7gh88+[...].mjs";
import { t as ArrowLeft } from "../_libs/lucide-react2.mjs";
import { t as ArrowRight } from "../_libs/lucide-react3.mjs";
import { n as BedDouble, t as Star } from "../_libs/lucide-react7.mjs";
import { t as Calendar } from "../_libs/lucide-react15.mjs";
import { t as Check } from "../_libs/lucide-react18.mjs";
import { t as CircleCheck } from "../_libs/lucide-react23.mjs";
import { t as CircleX } from "../_libs/lucide-react24.mjs";
import { n as Moon, r as Coins, t as UserCheck } from "../_libs/lucide-react28.mjs";
import { t as CreditCard } from "../_libs/lucide-react31.mjs";
import { t as Flag } from "../_libs/lucide-react37.mjs";
import { t as House } from "../_libs/lucide-react39.mjs";
import { t as Info } from "../_libs/lucide-react40.mjs";
import { t as MapPin } from "../_libs/lucide-react50.mjs";
import { t as MessageSquare } from "../_libs/lucide-react52.mjs";
import { t as Sparkles } from "../_libs/lucide-react68.mjs";
import { t as Users } from "../_libs/lucide-react72.mjs";
import { t as X } from "../_libs/lucide-react75.mjs";
import { t as useI18n } from "./i18n-D2bgXz2x.mjs";
import { i as CommissionStatusLabel, m as fmtRange, p as fmtDateTimeShort, t as BookingLifecycleTimeline, u as PhotoBox } from "./primitives-BSMzPKTD.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/BookingDetailView-CxDLjL6S.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
/**
* Computes the simplified 5-stage progress model from booking status and reference date:
* 1: Booking request (pending)
* 2: Booking confirmed (confirmed before check-in)
* 3: Stay period (confirmed/checked_in while check_in <= today < check_out)
* 4: Awaiting owner confirmation (awaiting_stay_confirmation or confirmed/checked_in with today >= check_out)
* 5: Completed (completed / early_checkout)
*/
function computeBookingStage(booking, todayIso = toISODate(/* @__PURE__ */ new Date())) {
	if (booking.status === "cancelled" || booking.status === "rejected" || booking.status === "no_show") return {
		stageIndex: booking.status === "no_show" ? 4 : booking.status === "rejected" ? 1 : 2,
		isClosedWithoutStay: true,
		canOwnerConfirmStay: false,
		displayStatusKey: `status.${booking.status}`
	};
	if (booking.status === "completed" || booking.status === "early_checkout") return {
		stageIndex: 5,
		isClosedWithoutStay: false,
		canOwnerConfirmStay: false,
		displayStatusKey: "status.completed"
	};
	if (booking.status === "pending" || booking.status === "awaiting_payment") return {
		stageIndex: 1,
		isClosedWithoutStay: false,
		canOwnerConfirmStay: false,
		displayStatusKey: "status.pending"
	};
	if (booking.status === "awaiting_stay_confirmation" || todayIso >= booking.to) return {
		stageIndex: 4,
		isClosedWithoutStay: false,
		canOwnerConfirmStay: todayIso >= booking.to,
		displayStatusKey: "status.awaiting_stay_confirmation"
	};
	if (todayIso >= booking.from && todayIso < booking.to) return {
		stageIndex: 3,
		isClosedWithoutStay: false,
		canOwnerConfirmStay: false,
		displayStatusKey: "status.checked_in"
	};
	return {
		stageIndex: 2,
		isClosedWithoutStay: false,
		canOwnerConfirmStay: false,
		displayStatusKey: "status.confirmed"
	};
}
function getStatusPillStyle(booking, stage) {
	if (booking.status === "cancelled") return {
		cls: "border-slate-200 bg-slate-100 text-slate-700",
		Icon: CircleX
	};
	if (booking.status === "rejected" || booking.status === "no_show") return {
		cls: "border-rose-200 bg-rose-50 text-rose-700",
		Icon: CircleX
	};
	if (stage.stageIndex === 1 || stage.stageIndex === 4) return {
		cls: "border-amber-200 bg-amber-50 text-amber-800",
		Icon: Info
	};
	return {
		cls: "border-emerald-200 bg-emerald-50 text-emerald-700",
		Icon: CircleCheck
	};
}
function findEventTime(booking, types) {
	return (booking.lifecycleEvents?.find((e) => types.includes(e.type)))?.at;
}
function BookingDetailView({ booking, listing, traveler, host, commissionEntry, viewerRole, referenceDateIso, onBack, onAcceptRequest, onRejectRequest, onConfirmStayHappened, onConfirmStayDidNotHappen, onToggleOnsitePaid, onCancelBooking, onLeaveReview, hasReview = false, onMessage }) {
	const { locale, t } = useI18n();
	const todayIso = referenceDateIso ?? toISODate(/* @__PURE__ */ new Date());
	const stage = (0, import_react.useMemo)(() => computeBookingStage(booking, todayIso), [booking, todayIso]);
	const pill = getStatusPillStyle(booking, stage);
	const PillIcon = pill.Icon;
	const [showRejectForm, setShowRejectForm] = (0, import_react.useState)(false);
	const [rejectReason, setRejectReason] = (0, import_react.useState)("");
	const [showNoShowForm, setShowNoShowForm] = (0, import_react.useState)(false);
	const [noShowReason, setNoShowReason] = (0, import_react.useState)("");
	const nightsLabel = locale === "en" ? `${booking.nights} ${booking.nights === 1 ? "night" : "nights"}` : locale === "ru" ? plural(booking.nights, "ночь", "ночи", "ночей") : plural(booking.nights, "ніч", "ночі", "ночей");
	const guestsLabel = locale === "en" ? `${booking.guests} ${booking.guests === 1 ? "guest" : "guests"}` : locale === "ru" ? plural(booking.guests, "гость", "гостя", "гостей") : plural(booking.guests, "гість", "гості", "гостей");
	const createdTime = booking.createdAt ? fmtDateTimeShort(booking.createdAt) : void 0;
	const confirmedTime = findEventTime(booking, [
		"booking_confirmed",
		"booking_auto_confirmed",
		"status_confirmed"
	]);
	const completedTime = booking.hostStayConfirmedAt ?? findEventTime(booking, ["stay_completed", "host_stay_confirmed"]);
	const steps = [
		{
			index: 1,
			label: t("bookingUi.stage1"),
			sub: createdTime ?? "",
			Icon: Check
		},
		{
			index: 2,
			label: t("bookingUi.stage2"),
			sub: confirmedTime ? fmtDateTimeShort(confirmedTime) : "",
			Icon: Check
		},
		{
			index: 3,
			label: t("bookingUi.stage3"),
			sub: `${fmtDate(booking.from)} — ${fmtDate(booking.to)}`,
			Icon: BedDouble
		},
		{
			index: 4,
			label: t("bookingUi.stage4"),
			sub: stage.stageIndex >= 4 ? fmtDate(booking.to) : "",
			Icon: UserCheck
		},
		{
			index: 5,
			label: t("bookingUi.stage5"),
			sub: completedTime && booking.status === "completed" ? fmtDateTimeShort(completedTime) : "",
			Icon: Flag
		}
	];
	const effectiveCommissionPct = commissionEntry?.commissionPct ?? booking.commissionPct ?? (booking.total > 0 ? Math.round(booking.commission / booking.total * 100) : 10);
	const displayCommissionAmount = stage.isClosedWithoutStay ? 0 : commissionEntry?.commissionAmount ?? booking.commission;
	const canTravelerCancel = viewerRole === "traveler" && (booking.status === "pending" || booking.status === "confirmed") && booking.from > todayIso && Boolean(onCancelBooking);
	const canTravelerReview = viewerRole === "traveler" && booking.status === "completed" && !hasReview && Boolean(onLeaveReview);
	const paymentMethodLabel = booking.paymentMethod ? DIRECT_PAYMENT_METHOD_LABELS[booking.paymentMethod] : DIRECT_PAYMENT_METHOD_LABELS.cash;
	const isHostPendingRequest = viewerRole === "host" && booking.status === "pending";
	const isHostActiveStay = viewerRole === "host" && (booking.status === "confirmed" || booking.status === "checked_in" || booking.status === "awaiting_stay_confirmation");
	const settlementsLink = viewerRole === "admin" ? "/control/commissions" : "/host/commissions";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
		"data-testid": `booking-detail-${booking.id}`,
		className: "overflow-hidden rounded-[24px] border border-slate-200/90 bg-white shadow-[0_14px_38px_-18px_rgba(15,23,42,0.14)]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "border-b border-slate-100 px-5 pt-5 pb-6 sm:px-7 sm:pt-6",
			children: [
				onBack && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: onBack,
					className: "mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-950",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("bookingUi.back") })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-[28px]",
							children: t("bookingUi.bookingNumber", { id: booking.id })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1.5 font-medium text-slate-800",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(House, { className: "size-4 shrink-0 text-[#1A6EF5]" }), listing ? `${CATEGORY_MAP[listing.category]?.label ?? "Житло"}${listing.city ? ` · ${listing.city}` : ""}` : booking.listingId]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1.5 tabular-nums",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "size-4 shrink-0 text-slate-400" }),
									fmtRange(booking.from, booking.to),
									" · ",
									nightsLabel,
									" · ",
									guestsLabel
								]
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						"data-testid": `booking-status-badge-${booking.id}`,
						className: cn("inline-flex shrink-0 items-center gap-2 self-start rounded-full border px-3.5 py-1.5 text-xs font-semibold sm:text-sm", pill.cls),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PillIcon, { className: "size-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t(stage.displayStatusKey) })]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					"data-testid": `booking-stepper-${booking.id}`,
					className: "no-scrollbar mt-6 overflow-x-auto pb-1",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid min-w-[600px] grid-cols-5 gap-2",
						children: steps.map((step, idx) => {
							const isCompleted = !stage.isClosedWithoutStay && step.index < stage.stageIndex;
							const isCurrent = !stage.isClosedWithoutStay && step.index === stage.stageIndex;
							const isDoneFinal = !stage.isClosedWithoutStay && step.index === 5 && stage.stageIndex === 5;
							const StepIcon = isCompleted || isDoneFinal ? Check : step.Icon;
							const leftFilled = !stage.isClosedWithoutStay && step.index <= stage.stageIndex;
							const rightFilled = !stage.isClosedWithoutStay && step.index < stage.stageIndex;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative flex flex-col items-center text-center",
								children: [
									idx > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										"aria-hidden": "true",
										className: cn("absolute top-[19px] right-1/2 left-0 h-[2px]", leftFilled ? "bg-[#1A6EF5]" : "bg-slate-200")
									}),
									idx < steps.length - 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										"aria-hidden": "true",
										className: cn("absolute top-[19px] right-0 left-1/2 h-[2px]", rightFilled ? "bg-[#1A6EF5]" : "bg-slate-200")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: cn("relative z-10 grid size-10 place-items-center rounded-full border-2 transition-colors", isCompleted || isCurrent || isDoneFinal ? "border-[#1A6EF5] bg-[#1A6EF5] text-white shadow-xs" : "border-slate-200 bg-slate-100 text-slate-500"),
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StepIcon, { className: "size-4" })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: cn("mt-2.5 px-1 text-xs leading-snug", isCurrent || isDoneFinal ? "font-semibold text-slate-950" : isCompleted ? "font-medium text-slate-800" : "font-medium text-slate-500"),
										children: step.label
									}),
									step.sub && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-0.5 text-[11px] text-slate-400 tabular-nums",
										children: step.sub
									})
								]
							}, step.index);
						})
					})
				}),
				stage.isClosedWithoutStay && (booking.hostStayNote || booking.rejectionReason || booking.refundReason) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700",
					children: booking.hostStayNote || booking.rejectionReason || booking.refundReason
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid grid-cols-1 gap-5 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_336px]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0 space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 sm:flex-row",
						children: [listing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/listing/$id",
							params: { id: listing.id },
							className: "block shrink-0 overflow-hidden rounded-xl sm:w-52",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhotoBox, {
								src: listing.photos[0],
								alt: listing.title,
								className: "aspect-[4/3] w-full transition-transform duration-300 hover:scale-[1.02]"
							})
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "shrink-0 overflow-hidden rounded-xl sm:w-52",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhotoBox, {
								src: void 0,
								alt: booking.listingId,
								className: "aspect-[4/3] w-full"
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex min-w-0 flex-1 flex-col justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [
									listing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
										to: "/listing/$id",
										params: { id: listing.id },
										className: "font-display text-lg font-bold tracking-tight text-slate-950 hover:text-[#1A6EF5]",
										children: listing.title
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-display text-lg font-bold tracking-tight text-slate-950",
										children: booking.listingId
									}),
									listing && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "flex items-center gap-1.5 text-sm text-slate-600",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "size-4 shrink-0 text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "truncate",
											children: [listing.city, listing.region ? `, ${listing.region}` : ""]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-sm text-slate-700",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "size-4 text-slate-400" }), guestsLabel]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, { className: "size-4 text-slate-400" }), nightsLabel]
										})]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-end justify-between gap-3 border-t border-slate-100 pt-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-slate-500",
										children: t("bookingUi.totalPrice")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-display text-xl font-bold text-slate-950 tabular-nums",
										children: money(booking.total)
									})] }),
									viewerRole === "host" && traveler && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-right text-xs text-slate-600",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-semibold text-slate-900",
											children: [
												t("bookingUi.guestLabel"),
												": ",
												traveler.name
											]
										}), (traveler.phone || traveler.email) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-0.5 text-slate-500",
											children: traveler.phone || traveler.email
										})]
									}),
									viewerRole === "traveler" && host && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-right text-xs text-slate-600",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-semibold text-slate-900",
											children: [
												t("bookingUi.hostLabel"),
												": ",
												host.name
											]
										}), booking.status !== "pending" && host.phone && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-0.5 text-slate-500",
											children: host.phone
										})]
									})
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "grid size-6 shrink-0 place-items-center rounded-full bg-[#1A6EF5] text-white",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, { className: "size-3.5" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-display text-base font-bold text-slate-950",
								children: t("bookingUi.importantInfoTitle")
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
							className: "mt-3 space-y-2 pl-5 text-sm leading-relaxed text-slate-700 list-disc",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: t("bookingUi.importantBullet1") }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: t("bookingUi.importantBullet2") }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: viewerRole === "traveler" ? "Після завершення проживання власник підтверджує факт проживання, після чого ви зможете залишити відгук." : t("bookingUi.importantBullet3") })
							]
						})]
					}),
					(onMessage || canTravelerCancel || canTravelerReview || viewerRole === "traveler" && hasReview) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2.5",
						children: [
							onMessage && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "button",
								variant: "outline",
								onClick: () => onMessage(booking),
								className: "rounded-xl border-slate-200",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, { className: "size-4" }), t("bookingUi.messageBtn")]
							}),
							canTravelerReview && onLeaveReview && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "button",
								onClick: () => onLeaveReview(booking),
								className: "rounded-xl bg-[#1A6EF5] text-white hover:bg-[#155AD0]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "size-4" }), t("bookingUi.leaveReview")]
							}),
							viewerRole === "traveler" && booking.status === "completed" && hasReview && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-3.5" }), t("bookingUi.reviewSubmitted")]
							}),
							canTravelerCancel && onCancelBooking && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "button",
								variant: "outline",
								onClick: () => onCancelBooking(booking),
								className: "rounded-xl border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" }), t("bookingUi.cancelBooking")]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingLifecycleTimeline, {
						booking,
						defaultOpen: false
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [
					(viewerRole === "host" || viewerRole === "admin") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						"data-testid": `booking-commission-card-${booking.id}`,
						className: "rounded-2xl border border-[#DBEAFE] bg-[#EFF6FF] p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 text-slate-950",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Coins, { className: "size-5 shrink-0 text-[#1A6EF5]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-display text-sm font-bold",
										children: t("bookingUi.commissionTitle")
									})]
								}), commissionEntry && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CommissionStatusLabel, { status: commissionEntry.status })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-2.5 font-display text-2xl font-bold tracking-tight text-slate-950 tabular-nums",
								children: [
									money(displayCommissionAmount),
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-lg font-semibold text-slate-700",
										children: [
											"(",
											effectiveCommissionPct,
											"%)"
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1.5 text-xs leading-relaxed text-slate-600",
								children: stage.isClosedWithoutStay ? t("bookingUi.commissionZero") : commissionEntry ? commissionEntry.status === "paid" ? t("bookingUi.commissionPaid") : t("bookingUi.commissionAccrued", { date: fmtDate(commissionEntry.dueAt) }) : t("bookingUi.commissionPending")
							}),
							commissionEntry && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: settlementsLink,
								"data-testid": `booking-settlements-link-${booking.id}`,
								className: "mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-white px-3.5 py-2.5 text-xs font-semibold text-[#1A6EF5] shadow-2xs ring-1 ring-[#BFDBFE] transition-colors hover:bg-[#DBEAFE]/40",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("bookingUi.openSettlements") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-3.5" })]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-slate-200/90 bg-white p-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 text-slate-950",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CreditCard, { className: "size-4 shrink-0 text-[#1A6EF5]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-display text-sm font-bold",
									children: t("bookingUi.directPaymentTitle")
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2 text-xs font-medium text-slate-800",
								children: paymentMethodLabel
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-xs leading-relaxed text-slate-500",
								children: t("bookingUi.directPaymentHint")
							}),
							booking.hostPaymentStatus === "owner_confirmed" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: HOST_PAYMENT_STATUS_LABELS.owner_confirmed })]
							}),
							viewerRole === "host" && onToggleOnsitePaid && !stage.isClosedWithoutStay && booking.status !== "pending" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-3 border-t border-slate-100 pt-2.5",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => onToggleOnsitePaid(booking, booking.hostPaymentStatus !== "owner_confirmed"),
									className: "text-xs font-medium text-[#1A6EF5] hover:underline",
									children: booking.hostPaymentStatus === "owner_confirmed" ? "Зняти позначку про оплату на місці" : "Позначити оплату отриманою"
								})
							})
						]
					}),
					(isHostPendingRequest || isHostActiveStay) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						"data-testid": `booking-owner-actions-${booking.id}`,
						className: "rounded-2xl border border-slate-200/90 bg-white p-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 text-slate-950",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "size-4 shrink-0 text-[#1A6EF5]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-display text-sm font-bold",
									children: t("bookingUi.actionsTitle")
								})]
							}),
							isHostPendingRequest && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-3 space-y-2.5",
								children: [
									onAcceptRequest && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										"data-testid": `host-accept-request-${booking.id}`,
										onClick: () => onAcceptRequest(booking),
										className: "h-11 w-full rounded-full bg-[#1A6EF5] font-semibold text-white hover:bg-[#155AD0]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-4" }), t("bookingUi.acceptRequest")]
									}),
									onRejectRequest && !showRejectForm && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										variant: "outline",
										"data-testid": `host-reject-request-${booking.id}`,
										onClick: () => setShowRejectForm(true),
										className: "h-11 w-full rounded-full border-slate-300 font-semibold text-slate-700 hover:bg-slate-50",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" }), t("bookingUi.rejectRequest")]
									}),
									onRejectRequest && showRejectForm && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
											rows: 2,
											value: rejectReason,
											onChange: (e) => setRejectReason(e.target.value),
											placeholder: t("bookingUi.rejectReasonPlaceholder"),
											className: "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1A6EF5] focus:outline-hidden"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												size: "sm",
												variant: "destructive",
												"data-testid": `host-confirm-reject-${booking.id}`,
												onClick: () => {
													onRejectRequest(booking, rejectReason.trim());
													setRejectReason("");
													setShowRejectForm(false);
												},
												className: "flex-1 rounded-full",
												children: t("bookingUi.rejectRequest")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												size: "sm",
												variant: "outline",
												onClick: () => {
													setShowRejectForm(false);
													setRejectReason("");
												},
												className: "rounded-full",
												children: t("common.cancel")
											})]
										})]
									})
								]
							}),
							isHostActiveStay && stage.canOwnerConfirmStay && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-3 space-y-2.5",
								children: [
									onConfirmStayHappened && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										"data-testid": `host-stay-happened-btn-${booking.id}`,
										onClick: () => onConfirmStayHappened(booking),
										className: "h-11 w-full rounded-full bg-[#1A6EF5] font-semibold text-white hover:bg-[#155AD0]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-4" }), t("bookingUi.stayHappened")]
									}),
									onConfirmStayDidNotHappen && !showNoShowForm && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										variant: "outline",
										"data-testid": `host-stay-not-happened-btn-${booking.id}`,
										onClick: () => setShowNoShowForm(true),
										className: "h-11 w-full rounded-full border-[#1A6EF5]/45 font-semibold text-[#1A6EF5] hover:bg-[#EFF6FF] hover:text-[#155AD0]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" }), t("bookingUi.stayDidNotHappen")]
									}),
									onConfirmStayDidNotHappen && showNoShowForm && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-medium text-slate-700",
												children: t("bookingUi.noShowReasonLabel")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
												rows: 2,
												"data-testid": `host-no-show-reason-${booking.id}`,
												value: noShowReason,
												onChange: (e) => setNoShowReason(e.target.value),
												placeholder: t("bookingUi.noShowReasonPlaceholder"),
												className: "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1A6EF5] focus:outline-hidden"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
													type: "button",
													size: "sm",
													"data-testid": `host-confirm-no-show-btn-${booking.id}`,
													onClick: () => {
														onConfirmStayDidNotHappen(booking, noShowReason.trim());
														setNoShowReason("");
														setShowNoShowForm(false);
													},
													className: "flex-1 rounded-full bg-slate-900 text-white hover:bg-slate-800",
													children: t("bookingUi.confirmNoShow")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
													type: "button",
													size: "sm",
													variant: "outline",
													onClick: () => {
														setShowNoShowForm(false);
														setNoShowReason("");
													},
													className: "rounded-full",
													children: t("common.cancel")
												})]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start gap-2 rounded-xl bg-[#EFF6FF] px-3 py-2.5 text-xs leading-relaxed text-[#1E40AF]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, { className: "mt-0.5 size-3.5 shrink-0 text-[#1A6EF5]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("bookingUi.onceNote") })]
									})
								]
							}),
							isHostActiveStay && !stage.canOwnerConfirmStay && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								"data-testid": `host-before-checkout-note-${booking.id}`,
								className: "mt-3 flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-600",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "mt-0.5 size-3.5 shrink-0 text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("bookingUi.beforeCheckoutNote", { date: fmtDate(booking.to) }) })]
							})
						]
					}),
					viewerRole === "traveler" && stage.stageIndex === 4 && !stage.isClosedWithoutStay && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-900",
						children: t("bookingUi.guestWaitingOwner")
					})
				]
			})]
		})]
	});
}
/** Compact modern booking list card used in multi-booking lists; opens full BookingDetailView on click. */
function BookingListCard({ booking, listing, counterpartName, counterpartRoleLabel, commissionEntry, viewerRole = "host", selected = false, referenceDateIso, onSelect }) {
	const { t } = useI18n();
	const stage = computeBookingStage(booking, referenceDateIso ?? toISODate(/* @__PURE__ */ new Date()));
	const pill = getStatusPillStyle(booking, stage);
	const PillIcon = pill.Icon;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		"data-testid": `booking-list-card-${booking.id}`,
		onClick: onSelect,
		className: cn("flex w-full flex-col gap-3 rounded-2xl border bg-white p-4 text-left transition-all sm:flex-row sm:items-center", selected ? "border-[#1A6EF5] ring-2 ring-[#1A6EF5]/15 shadow-sm" : "border-slate-200/90 hover:border-slate-300 hover:shadow-xs"),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhotoBox, {
			src: listing?.photos[0],
			alt: listing?.title ?? booking.listingId,
			className: "h-24 w-full shrink-0 rounded-xl sm:h-20 sm:w-28"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "min-w-0 flex-1 space-y-1",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex min-w-0 items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "truncate font-display text-base font-bold text-slate-950",
							children: listing?.title ?? booking.listingId
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "shrink-0 font-mono text-xs text-slate-400",
							children: booking.id
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: cn("inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", pill.cls),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PillIcon, { className: "size-3.5 shrink-0" }), t(stage.displayStatusKey)]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-slate-600 tabular-nums",
					children: [
						fmtRange(booking.from, booking.to),
						" · ",
						booking.nights,
						" н. · ",
						booking.guests,
						" г.",
						listing?.city ? ` · ${listing.city}` : ""
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-slate-500",
						children: [counterpartName ? `${counterpartRoleLabel ?? ""}: ${counterpartName}` : "", viewerRole !== "traveler" && commissionEntry && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "ml-2 font-medium text-[#1A6EF5]",
							children: [
								"· ",
								t("bookingUi.commissionTitle"),
								": ",
								money(commissionEntry.commissionAmount)
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1 font-display text-sm font-bold text-slate-950 tabular-nums",
						children: [money(booking.total), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-3.5 text-slate-400" })]
					})]
				})
			]
		})]
	});
}
//#endregion
export { BookingListCard as n, computeBookingStage as r, BookingDetailView as t };
