import { i as __toESM } from "../_runtime.mjs";
import { H as money, O as fmtDate, z as isListingDeleted } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { $ as isTravelerOfRecord, Bt as sendTravelerMessage, C as currentUser, _ as cn, a as addReview, f as canUseTestMode, gn as useAuthSession, hn as useApp, nn as submitStayConfirmation, on as toggleFavorite, p as cancelBookingWithPolicyRefund, t as Button, ut as openBookingDispute, y as confirmBookingCheckIn } from "./store-CFgGLtEd.mjs";
import { t as useI18n } from "./i18n-B0Ztag29.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-SzXI9OKl~AdminAnalyticsAndPeople-BnCr9yP-~AdminInven~lawfg8u6+[...].mjs";
import { t as useNavigate } from "../_libs/tanstack__react-router5.mjs";
import { n as CalendarCheck, t as Heart } from "../_libs/lucide-react15.mjs";
import { t as CircleCheck } from "../_libs/lucide-react23.mjs";
import { t as CircleX } from "../_libs/lucide-react24.mjs";
import { t as Clock } from "../_libs/lucide-react27.mjs";
import { t as Compass } from "../_libs/lucide-react28.mjs";
import { t as DoorOpen } from "../_libs/lucide-react30.mjs";
import { t as ExternalLink } from "../_libs/lucide-react32.mjs";
import { t as MapPin } from "../_libs/lucide-react46.mjs";
import { t as MessageSquare } from "../_libs/lucide-react48.mjs";
import { t as Star } from "../_libs/lucide-react60.mjs";
import { t as TriangleAlert } from "../_libs/lucide-react62.mjs";
import { _ as useBookingDeepLinkParam, g as fmtRange, i as BookingStayPaymentSummary, n as BookingLifecycleTimeline, r as BookingStatusLabel, t as BookingCheckInAndStayBadges } from "./primitives-o1EzdnAK.mjs";
import { t as Textarea } from "./textarea-DdybJmgr.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/TravelerBookingsPage-Ce7ESGpc.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function TravelerBookingsPage({ showGreeting = false }) {
	const app = useApp();
	const session = useAuthSession();
	const navigate = useNavigate();
	const { t } = useI18n();
	const deepLinkBookingId = useBookingDeepLinkParam();
	const [tab, setTab] = (0, import_react.useState)("all");
	const [busyId, setBusyId] = (0, import_react.useState)(null);
	const [confirmCancelId, setConfirmCancelId] = (0, import_react.useState)(null);
	const [reviewBookingId, setReviewBookingId] = (0, import_react.useState)(null);
	const [reviewRating, setReviewRating] = (0, import_react.useState)(5);
	const [reviewText, setReviewText] = (0, import_react.useState)("");
	const [disputeBookingId, setDisputeBookingId] = (0, import_react.useState)(null);
	const [disputeReason, setDisputeReason] = (0, import_react.useState)("");
	const cardRefs = (0, import_react.useRef)({});
	const me = currentUser(app);
	const includeTest = canUseTestMode(app, session);
	const firstName = (me?.name ?? session.displayName ?? "").trim().split(/\s+/)[0] || "Мандрівнику";
	const myBookings = (0, import_react.useMemo)(() => {
		if (!me) return [];
		return app.bookings.filter((b) => (includeTest || !b.isTest) && isTravelerOfRecord(b, me)).sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
	}, [
		app.bookings,
		includeTest,
		me
	]);
	const activeList = (0, import_react.useMemo)(() => myBookings.filter((b) => [
		"pending",
		"awaiting_payment",
		"confirmed",
		"checked_in",
		"awaiting_stay_confirmation",
		"needs_review"
	].includes(b.status)), [myBookings]);
	const completedList = (0, import_react.useMemo)(() => myBookings.filter((b) => b.status === "completed"), [myBookings]);
	const cancelledList = (0, import_react.useMemo)(() => myBookings.filter((b) => [
		"cancelled",
		"rejected",
		"no_show"
	].includes(b.status)), [myBookings]);
	const shown = tab === "all" ? myBookings : tab === "active" ? activeList : tab === "completed" ? completedList : cancelledList;
	const listingMap = (0, import_react.useMemo)(() => {
		return new Map(app.listings.map((l) => [l.id, l]));
	}, [app.listings]);
	const myReviewedListingIds = (0, import_react.useMemo)(() => {
		if (!me) return /* @__PURE__ */ new Set();
		return new Set(app.reviews.filter((r) => r.authorId === me.id || me.uid && r.authorUid === me.uid).map((r) => r.listingId));
	}, [app.reviews, me]);
	(0, import_react.useEffect)(() => {
		if (!deepLinkBookingId) return;
		if (myBookings.some((b) => b.id === deepLinkBookingId)) {
			setTab("all");
			const el = cardRefs.current[deepLinkBookingId];
			if (el && typeof el.scrollIntoView === "function") el.scrollIntoView({
				behavior: "smooth",
				block: "center"
			});
		}
	}, [deepLinkBookingId, myBookings]);
	const handleConfirmCheckIn = (booking) => {
		try {
			const res = confirmBookingCheckIn(booking.id, "traveler", "confirmed");
			if (res.idempotent) toast.info("Заселення вже підтверджено з вашого боку");
			else if (res.mutualConfirmed) toast.success("Взаємне заселення зафіксовано обома сторонами");
			else toast.success("Заселення підтверджено · власнику надіслано нагадування");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося підтвердити заселення");
		}
	};
	const handleConfirmStay = (booking) => {
		try {
			if (submitStayConfirmation(booking.id, "traveler", "confirmed").status === "completed") toast.success("Проживання взаємно підтверджено обома сторонами");
			else toast.success("Проживання підтверджено · очікуємо підтвердження власника");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося підтвердити проживання");
		}
	};
	const handleCancel = async (booking) => {
		setBusyId(booking.id);
		try {
			await cancelBookingWithPolicyRefund(booking.id, "traveler", "Скасовано гостем");
			toast.success("Бронювання скасовано");
			setConfirmCancelId(null);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося скасувати бронювання");
		} finally {
			setBusyId(null);
		}
	};
	const handleMessageHost = (booking) => {
		try {
			if (!app.threads.find((t) => t.listingId === booking.listingId && (t.travelerId === me?.id || me?.uid && t.travelerUid === me.uid))) sendTravelerMessage(booking.listingId, `Доброго дня! Питання щодо бронювання ${booking.id} (${fmtRange(booking.from, booking.to)}).`);
			navigate({ to: "/account/messages" });
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося відкрити чат");
		}
	};
	const handleSubmitReview = (booking) => {
		const clean = reviewText.trim();
		if (clean.length < 5) {
			toast.error("Напишіть короткий відгук (щонайменше 5 символів)");
			return;
		}
		try {
			addReview(booking.listingId, reviewRating, clean);
			setReviewBookingId(null);
			setReviewRating(5);
			setReviewText("");
			toast.success("Дякуємо! Відгук опубліковано");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося залишити відгук");
		}
	};
	const handleSubmitDispute = (booking) => {
		const clean = disputeReason.trim();
		if (clean.length < 5) {
			toast.error("Опишіть проблему (щонайменше 5 символів)");
			return;
		}
		try {
			openBookingDispute(booking.id, "stay", clean);
			setDisputeBookingId(null);
			setDisputeReason("");
			toast.success("Спір відкрито — команда ROVVELA розгляне звернення");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося відкрити спір");
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					showGreeting && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-medium text-[#0F4C45]",
						children: t("traveler.bookings.greeting", { name: firstName })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl",
						children: t("traveler.bookings.title")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-neutral-600 tabular-nums",
						children: t("traveler.bookings.summary", {
							total: myBookings.length,
							active: activeList.length
						})
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					asChild: true,
					className: "h-11 rounded-xl bg-[#0F4C45] px-5 font-semibold text-white hover:bg-[#0B3B35]",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/",
						search: {},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Compass, { className: "size-4" }),
							" ",
							t("traveler.bookings.findStay")
						]
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "inline-flex flex-wrap rounded-xl border border-neutral-200/80 bg-white/70 p-1 backdrop-blur-sm",
				children: [
					{
						id: "all",
						label: t("traveler.bookings.tabAll"),
						count: myBookings.length
					},
					{
						id: "active",
						label: t("traveler.bookings.tabActive"),
						count: activeList.length
					},
					{
						id: "completed",
						label: t("traveler.bookings.tabCompleted"),
						count: completedList.length
					},
					{
						id: "cancelled",
						label: t("traveler.bookings.tabCancelled"),
						count: cancelledList.length
					}
				].map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setTab(item.id),
					className: cn("inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 text-sm font-medium transition-all whitespace-nowrap", tab === item.id ? "bg-neutral-950 text-white shadow-xs" : "text-neutral-600 hover:text-neutral-950"),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.label }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "tabular-nums text-xs opacity-75",
						children: item.count
					})]
				}, item.id))
			}),
			shown.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "glass-sheet rounded-3xl p-10 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mx-auto grid size-12 place-items-center rounded-2xl bg-[#0F4C45]/10 text-[#0F4C45]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarCheck, { className: "size-6" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "mt-4 font-display text-lg font-semibold text-neutral-950",
						children: tab === "all" || tab === "active" ? t("traveler.bookings.emptyActive") : tab === "completed" ? t("traveler.bookings.emptyCompleted") : t("traveler.bookings.emptyCancelled")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mx-auto mt-1.5 max-w-md text-sm text-neutral-600",
						children: t("traveler.bookings.emptyHint")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						asChild: true,
						className: "mt-6 h-11 rounded-xl bg-[#0F4C45] px-6 text-white hover:bg-[#0B3B35]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/",
							search: {},
							children: t("traveler.bookings.openMap")
						})
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "divide-y divide-neutral-200/80 overflow-hidden rounded-3xl border border-white/80 bg-white/80 shadow-xs backdrop-blur-md",
				children: shown.map((b) => {
					const listing = listingMap.get(b.listingId);
					const host = app.users.find((u) => u.id === b.hostId || b.hostUid && u.uid === b.hostUid);
					const isHighlighted = deepLinkBookingId === b.id;
					const isLiveStay = [
						"confirmed",
						"checked_in",
						"awaiting_stay_confirmation"
					].includes(b.status);
					const guestCheckIn = b.travelerCheckInStatus ?? "pending";
					const hostCheckIn = b.hostCheckInStatus ?? "pending";
					const canCancel = [
						"pending",
						"awaiting_payment",
						"confirmed"
					].includes(b.status);
					const canConfirmCheckIn = isLiveStay && guestCheckIn !== "confirmed";
					const canConfirmStay = isLiveStay && b.travelerStayConfirmation !== "confirmed";
					const hasOpenDispute = Boolean(b.disputeOpenedAt && !b.disputeResolvedAt);
					const canOpenDispute = isLiveStay && !hasOpenDispute;
					const alreadyReviewed = myReviewedListingIds.has(b.listingId);
					const canLeaveReview = b.status === "completed" && !alreadyReviewed;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
						ref: (el) => {
							cardRefs.current[b.id] = el;
						},
						"data-testid": `traveler-booking-card-${b.id}`,
						className: cn("space-y-4 p-5 transition-colors sm:p-6", isHighlighted && "bg-[#0F4C45]/[0.04] ring-2 ring-inset ring-[#0F4C45]"),
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex min-w-0 gap-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
										to: "/listing/$id",
										params: { id: b.listingId },
										className: "h-20 w-24 shrink-0 overflow-hidden rounded-2xl bg-neutral-200",
										children: listing?.photos?.[0] ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
											src: listing.photos[0],
											alt: listing.title,
											referrerPolicy: "no-referrer",
											className: "size-full object-cover transition-transform duration-300 hover:scale-105"
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "grid size-full place-items-center text-xs text-neutral-500",
											children: "Фото"
										})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0 space-y-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-neutral-500",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingStatusLabel, { status: b.status }),
													b.isTest && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800",
														children: "TEST"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														"aria-hidden": "true",
														children: "·"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono tabular-nums",
														children: b.id
													}),
													listing?.city && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														"aria-hidden": "true",
														children: "·"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: listing.city })] })
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
												to: "/listing/$id",
												params: { id: b.listingId },
												className: "block truncate font-display text-base font-semibold text-neutral-950 hover:text-[#0F4C45]",
												children: listing?.title ?? "Об'єкт розміщення"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-neutral-600 tabular-nums",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: fmtRange(b.from, b.to) }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														"aria-hidden": "true",
														children: "·"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [b.nights, " ноч."] }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														"aria-hidden": "true",
														children: "·"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [b.guests, " гост."] }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														"aria-hidden": "true",
														children: "·"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-semibold text-neutral-950",
														children: money(b.total)
													})
												]
											}),
											b.status === "pending" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "inline-flex items-center gap-1.5 text-xs font-medium text-amber-800",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "size-3.5 shrink-0" }), " Заявку надіслано власнику — очікуйте підтвердження."]
											}),
											b.status === "confirmed" && guestCheckIn !== "confirmed" && hostCheckIn === "confirmed" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "inline-flex items-center gap-1.5 text-xs font-medium text-[#0F4C45]",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DoorOpen, { className: "size-3.5 shrink-0" }), " Власник вже підтвердив ваше заселення — натисніть «Підтвердити заселення»."]
											}),
											isLiveStay && guestCheckIn === "confirmed" && hostCheckIn !== "confirmed" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "inline-flex items-center gap-1.5 text-xs font-medium text-amber-800",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "size-3.5 shrink-0" }), " Ви підтвердили заселення · очікуємо підтвердження від власника."]
											}),
											b.status === "confirmed" && guestCheckIn !== "confirmed" && hostCheckIn !== "confirmed" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs text-neutral-600",
												children: [
													"Бронювання підтверджено · заїзд ",
													fmtDate(b.from),
													host?.phone ? ` · контакти власника: ${host.phone}` : ""
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-neutral-500",
												children: b.status === "completed" ? t("booking.stay.completedBoth") : b.status === "needs_review" || hasOpenDispute ? t("booking.stay.disputeReview") : `${t("booking.stay.directToHost")}${host?.name ? ` (${host.name})` : ""}`
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingCheckInAndStayBadges, {
												booking: b,
												viewerRole: "traveler"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingStayPaymentSummary, {
												booking: b,
												viewerRole: "traveler"
											})
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2 lg:max-w-[400px] lg:shrink-0 lg:justify-end",
									children: [
										canConfirmCheckIn && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											size: "sm",
											"data-testid": `traveler-confirm-checkin-btn-${b.id}`,
											onClick: () => handleConfirmCheckIn(b),
											className: "min-h-[44px] rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DoorOpen, { className: "size-4" }), " Підтвердити заселення"]
										}),
										canConfirmStay && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											size: "sm",
											variant: canConfirmCheckIn ? "outline" : "default",
											"data-testid": `traveler-confirm-stay-btn-${b.id}`,
											onClick: () => handleConfirmStay(b),
											className: cn("min-h-[44px] rounded-xl px-4", canConfirmCheckIn ? "border-[#0F4C45]/30 bg-white text-[#0F4C45] hover:bg-[#0F4C45]/5" : "bg-[#0F4C45] text-white hover:bg-[#0B3B35]"),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-4" }), " Підтвердити проживання"]
										}),
										canLeaveReview && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											size: "sm",
											variant: "outline",
											onClick: () => {
												setReviewBookingId((prev) => prev === b.id ? null : b.id);
												setDisputeBookingId(null);
												setReviewRating(5);
												setReviewText("");
											},
											className: "min-h-[44px] rounded-xl border-amber-300 bg-amber-50/70 text-amber-900 hover:bg-amber-100/70",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "size-4" }), " Залишити відгук"]
										}),
										b.status === "completed" && alreadyReviewed && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1 px-2 text-xs font-medium text-emerald-700",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "size-3.5 fill-current" }), " Відгук залишено"]
										}),
										canOpenDispute && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											size: "sm",
											variant: "ghost",
											onClick: () => {
												setDisputeBookingId((prev) => prev === b.id ? null : b.id);
												setReviewBookingId(null);
												setDisputeReason("");
											},
											className: "min-h-[44px] rounded-xl text-amber-800 hover:bg-amber-50",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "size-4" }), " Проблема"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											size: "sm",
											variant: "outline",
											onClick: () => handleMessageHost(b),
											className: "min-h-[44px] rounded-xl bg-white/80",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, { className: "size-4" }), " Написати"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											asChild: true,
											size: "sm",
											variant: "ghost",
											className: "min-h-[44px] rounded-xl text-neutral-600",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
												to: "/listing/$id",
												params: { id: b.listingId },
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "size-4" })
											})
										}),
										canCancel && (confirmCancelId === b.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												size: "sm",
												variant: "destructive",
												disabled: busyId === b.id,
												onClick: () => void handleCancel(b),
												className: "min-h-[44px] rounded-xl",
												children: "Так, скасувати"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												size: "sm",
												variant: "ghost",
												onClick: () => setConfirmCancelId(null),
												className: "min-h-[44px] rounded-xl",
												children: "Ні"
											})]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											size: "sm",
											variant: "ghost",
											onClick: () => setConfirmCancelId(b.id),
											className: "min-h-[44px] rounded-xl text-red-700 hover:bg-red-50 hover:text-red-800",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "size-4" }), " Скасувати"]
										}))
									]
								})]
							}),
							reviewBookingId === b.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4 space-y-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-sm font-semibold text-neutral-900",
											children: [
												"Оцініть проживання у «",
												listing?.title ?? "об'єкті",
												"»"
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex items-center gap-1",
											role: "radiogroup",
											"aria-label": "Оцінка від 1 до 5",
											children: [
												1,
												2,
												3,
												4,
												5
											].map((star) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												"aria-label": `${star} з 5`,
												onClick: () => setReviewRating(star),
												className: cn("grid size-8 place-items-center rounded-lg transition-colors", star <= reviewRating ? "bg-amber-400/20 text-amber-600" : "text-neutral-300 hover:text-amber-500"),
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: cn("size-4", star <= reviewRating && "fill-current") })
											}, star))
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
										value: reviewText,
										onChange: (e) => setReviewText(e.target.value),
										rows: 2,
										placeholder: "Що сподобалося під час перебування? Чи відповідає житло опису?",
										className: "rounded-xl bg-white"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "button",
											size: "sm",
											onClick: () => handleSubmitReview(b),
											className: "h-9 rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35]",
											children: "Опублікувати відгук"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "button",
											size: "sm",
											variant: "ghost",
											onClick: () => setReviewBookingId(null),
											className: "h-9 rounded-xl",
											children: "Скасувати"
										})]
									})
								]
							}),
							disputeBookingId === b.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4 space-y-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-sm font-semibold text-neutral-900",
										children: ["Повідомити про проблему з бронюванням ", b.id]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
										value: disputeReason,
										onChange: (e) => setDisputeReason(e.target.value),
										rows: 2,
										placeholder: "Опишіть ситуацію (заселення, умови, невідповідність або оплата)…",
										className: "rounded-xl bg-white"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "button",
											size: "sm",
											onClick: () => handleSubmitDispute(b),
											className: "h-9 rounded-xl bg-amber-700 px-4 text-white hover:bg-amber-800",
											children: "Відкрити спір"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "button",
											size: "sm",
											variant: "ghost",
											onClick: () => setDisputeBookingId(null),
											className: "h-9 rounded-xl",
											children: "Скасувати"
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingLifecycleTimeline, {
								booking: b,
								defaultOpen: isHighlighted
							})
						]
					}, b.id);
				})
			})
		]
	});
}
function TravelerTripsPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TravelerBookingsPage, {});
}
function TravelerFavoritesPage() {
	const app = useApp();
	const savedListings = (0, import_react.useMemo)(() => app.listings.filter((l) => app.favorites.includes(l.id) && !isListingDeleted(l) && l.status === "published"), [app.listings, app.favorites]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-8",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl",
				children: "Обране житло"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-1 text-sm text-neutral-600 tabular-nums",
				children: ["Збережених об'єктів: ", savedListings.length]
			})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				asChild: true,
				variant: "outline",
				className: "h-11 rounded-xl bg-white/75",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: "/",
					search: {},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Compass, { className: "size-4" }), " Пошук на карті"]
				})
			})]
		}), savedListings.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "glass-sheet rounded-3xl p-10 text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mx-auto grid size-12 place-items-center rounded-2xl bg-[#0F4C45]/10 text-[#0F4C45]",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heart, { className: "size-6" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mt-4 font-display text-lg font-semibold text-neutral-950",
					children: "Список обраного порожній"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mx-auto mt-1.5 max-w-md text-sm text-neutral-600",
					children: "Натискайте на серце біля вподобаного житла, щоб швидко повернутися до нього пізніше."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					asChild: true,
					className: "mt-6 h-11 rounded-xl bg-[#0F4C45] px-6 text-white hover:bg-[#0B3B35]",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/",
						search: {},
						children: "Перейти до пошуку"
					})
				})
			]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid gap-5 sm:grid-cols-2 lg:grid-cols-3",
			children: savedListings.map((l) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "group overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs backdrop-blur-sm transition-shadow hover:shadow-md",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative aspect-[4/3] bg-neutral-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/listing/$id",
						params: { id: l.id },
						className: "block size-full",
						children: l.photos?.[0] && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: l.photos[0],
							alt: l.title,
							referrerPolicy: "no-referrer",
							className: "size-full object-cover transition-transform duration-300 group-hover:scale-105"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": "Прибрати з обраного",
						onClick: () => {
							toggleFavorite(l.id);
							toast.success("Прибрано з обраного");
						},
						className: "absolute top-3 right-3 grid size-10 place-items-center rounded-full bg-white/90 text-rose-600 shadow-xs transition-transform hover:scale-105",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heart, { className: "size-4 fill-current" })
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: "/listing/$id",
					params: { id: l.id },
					className: "block space-y-1.5 p-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "flex items-center gap-1 text-xs text-neutral-500",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "size-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "truncate",
								children: l.city
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "truncate font-display text-base font-semibold text-neutral-950",
							children: l.title
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm font-semibold text-neutral-950 tabular-nums",
							children: [
								money(l.price),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-normal text-neutral-500",
									children: "/ ніч"
								})
							]
						})
					]
				})]
			}, l.id))
		})]
	});
}
//#endregion
export { TravelerBookingsPage, TravelerFavoritesPage, TravelerTripsPage };
