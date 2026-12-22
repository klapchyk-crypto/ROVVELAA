import { i as __toESM } from "../_runtime.mjs";
import { B as isListingDeleted, U as money } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { $ as isTravelerOfRecord, C as currentUser, Rt as sendTravelerMessage, _ as cn, a as addReview, f as canUseTestMode, fn as useApp, p as cancelBookingWithPolicyRefund, pn as useAuthSession, rn as toggleFavorite, t as Button } from "./store-DWIpiy5G.mjs";
import { t as useI18n } from "./i18n-D2bgXz2x.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-q5sxxu9I~AdminAnalyticsAndPeople-Co0v0SVi~AdminInven~ljmg9kd0+[...].mjs";
import { t as useNavigate } from "../_libs/tanstack__react-router5.mjs";
import { t as Star } from "../_libs/lucide-react7.mjs";
import { n as CalendarCheck, t as Heart } from "../_libs/lucide-react14.mjs";
import { t as Compass } from "../_libs/lucide-react29.mjs";
import { t as MapPin } from "../_libs/lucide-react49.mjs";
import { h as useBookingDeepLinkParam, m as fmtRange } from "./primitives-BBIk4Aik.mjs";
import { t as Textarea } from "./textarea-Crsy6iWO.mjs";
import { n as BookingListCard, t as BookingDetailView } from "./BookingDetailView-B_3CIaqv.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/TravelerBookingsPage-0U-T6pGa.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function TravelerBookingsPage({ showGreeting = false }) {
	const app = useApp();
	const session = useAuthSession();
	const navigate = useNavigate();
	const { t } = useI18n();
	const deepLinkBookingId = useBookingDeepLinkParam();
	const [tab, setTab] = (0, import_react.useState)("all");
	const [selectedId, setSelectedId] = (0, import_react.useState)(deepLinkBookingId);
	const [busyId, setBusyId] = (0, import_react.useState)(null);
	const [confirmCancelBooking, setConfirmCancelBooking] = (0, import_react.useState)(null);
	const [reviewBooking, setReviewBooking] = (0, import_react.useState)(null);
	const [reviewRating, setReviewRating] = (0, import_react.useState)(5);
	const [reviewText, setReviewText] = (0, import_react.useState)("");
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
		"awaiting_stay_confirmation"
	].includes(b.status)), [myBookings]);
	const completedList = (0, import_react.useMemo)(() => myBookings.filter((b) => b.status === "completed" || b.status === "early_checkout"), [myBookings]);
	const cancelledList = (0, import_react.useMemo)(() => myBookings.filter((b) => [
		"cancelled",
		"rejected",
		"no_show"
	].includes(b.status)), [myBookings]);
	const shown = tab === "all" ? myBookings : tab === "active" ? activeList : tab === "completed" ? completedList : cancelledList;
	const listingMap = (0, import_react.useMemo)(() => new Map(app.listings.map((l) => [l.id, l])), [app.listings]);
	const commissionByBooking = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const c of app.commissionEntries ?? []) map.set(c.bookingId, c);
		return map;
	}, [app.commissionEntries]);
	const myReviewedListingIds = (0, import_react.useMemo)(() => {
		if (!me) return /* @__PURE__ */ new Set();
		return new Set(app.reviews.filter((r) => r.authorId === me.id || me.uid && r.authorUid === me.uid).map((r) => r.listingId));
	}, [app.reviews, me]);
	(0, import_react.useEffect)(() => {
		if (!deepLinkBookingId) return;
		if (myBookings.some((b) => b.id === deepLinkBookingId)) {
			setTab("all");
			setSelectedId(deepLinkBookingId);
		}
	}, [deepLinkBookingId, myBookings]);
	const activeDetailBooking = (0, import_react.useMemo)(() => {
		if (selectedId) {
			const found = myBookings.find((b) => b.id === selectedId);
			if (found) return found;
		}
		if (shown.length === 1) return shown[0];
		return null;
	}, [
		selectedId,
		myBookings,
		shown
	]);
	const handleCancel = async (booking) => {
		setBusyId(booking.id);
		try {
			await cancelBookingWithPolicyRefund(booking.id, "traveler", "Скасовано гостем");
			toast.success("Бронювання скасовано");
			setConfirmCancelBooking(null);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося скасувати бронювання");
		} finally {
			setBusyId(null);
		}
	};
	const handleMessageHost = (booking) => {
		try {
			if (!app.threads.find((tr) => tr.listingId === booking.listingId && (tr.travelerId === me?.id || me?.uid && tr.travelerUid === me.uid))) sendTravelerMessage(booking.listingId, `Доброго дня! Питання щодо бронювання ${booking.id} (${fmtRange(booking.from, booking.to)}).`);
			navigate({ to: "/account/messages" });
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося відкрити чат");
		}
	};
	const handleSubmitReview = () => {
		if (!reviewBooking) return;
		const clean = reviewText.trim();
		if (clean.length < 5) {
			toast.error("Напишіть короткий відгук (щонайменше 5 символів)");
			return;
		}
		try {
			addReview(reviewBooking.listingId, reviewRating, clean);
			setReviewBooking(null);
			setReviewRating(5);
			setReviewText("");
			toast.success("Дякуємо! Відгук опубліковано");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося залишити відгук");
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					showGreeting && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-medium text-[#1A6EF5]",
						children: t("traveler.bookings.greeting", { name: firstName })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl",
						children: t("traveler.bookings.title")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-slate-600 tabular-nums",
						children: t("traveler.bookings.summary", {
							total: myBookings.length,
							active: activeList.length
						})
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					asChild: true,
					className: "h-11 rounded-xl bg-[#1A6EF5] px-5 font-semibold text-white hover:bg-[#155AD0]",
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
			!activeDetailBooking && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "inline-flex flex-wrap rounded-xl border border-slate-200/80 bg-white p-1",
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
					onClick: () => {
						setTab(item.id);
						setSelectedId(null);
					},
					className: cn("inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 text-sm font-medium transition-all whitespace-nowrap", tab === item.id ? "bg-slate-950 text-white shadow-xs" : "text-slate-600 hover:text-slate-950"),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.label }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "tabular-nums text-xs opacity-75",
						children: item.count
					})]
				}, item.id))
			}),
			confirmCancelBooking && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center sm:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm font-medium text-rose-900",
					children: [
						"Підтвердіть скасування бронювання ",
						confirmCancelBooking.id,
						" (",
						fmtRange(confirmCancelBooking.from, confirmCancelBooking.to),
						"). Комісія не нараховується."
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex shrink-0 gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						size: "sm",
						variant: "destructive",
						disabled: busyId === confirmCancelBooking.id,
						onClick: () => void handleCancel(confirmCancelBooking),
						className: "rounded-xl",
						children: t("bookingUi.cancelBooking")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						size: "sm",
						variant: "outline",
						onClick: () => setConfirmCancelBooking(null),
						className: "rounded-xl bg-white",
						children: t("common.cancel")
					})]
				})]
			}),
			reviewBooking && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-3 rounded-2xl border border-amber-200 bg-white p-5 shadow-xs",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-display text-base font-semibold text-slate-950",
							children: [
								t("bookingUi.leaveReview"),
								" ·",
								" ",
								listingMap.get(reviewBooking.listingId)?.title ?? reviewBooking.listingId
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
								className: cn("grid size-8 place-items-center rounded-lg transition-colors", star <= reviewRating ? "bg-amber-400/20 text-amber-600" : "text-slate-300 hover:text-amber-500"),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: cn("size-4", star <= reviewRating && "fill-current") })
							}, star))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
						value: reviewText,
						onChange: (e) => setReviewText(e.target.value),
						rows: 3,
						placeholder: "Що сподобалося під час перебування? Чи відповідає житло опису?",
						className: "rounded-xl bg-slate-50"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							size: "sm",
							onClick: handleSubmitReview,
							className: "h-10 rounded-xl bg-[#1A6EF5] px-4 text-white hover:bg-[#155AD0]",
							children: t("common.send")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							size: "sm",
							variant: "ghost",
							onClick: () => setReviewBooking(null),
							className: "h-10 rounded-xl",
							children: t("common.cancel")
						})]
					})
				]
			}),
			shown.length === 0 && !activeDetailBooking ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-3xl border border-slate-200/80 bg-white p-10 text-center shadow-2xs",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mx-auto grid size-12 place-items-center rounded-2xl bg-[#EFF6FF] text-[#1A6EF5]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarCheck, { className: "size-6" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "mt-4 font-display text-lg font-semibold text-slate-950",
						children: tab === "all" || tab === "active" ? t("traveler.bookings.emptyActive") : tab === "completed" ? t("traveler.bookings.emptyCompleted") : t("traveler.bookings.emptyCancelled")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mx-auto mt-1.5 max-w-md text-sm text-slate-600",
						children: t("traveler.bookings.emptyHint")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						asChild: true,
						className: "mt-6 h-11 rounded-xl bg-[#1A6EF5] px-6 text-white hover:bg-[#155AD0]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/",
							search: {},
							children: t("traveler.bookings.openMap")
						})
					})
				]
			}) : activeDetailBooking ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingDetailView, {
				booking: activeDetailBooking,
				listing: listingMap.get(activeDetailBooking.listingId),
				host: app.users.find((u) => u.id === activeDetailBooking.hostId || activeDetailBooking.hostUid && u.uid === activeDetailBooking.hostUid),
				commissionEntry: commissionByBooking.get(activeDetailBooking.id),
				viewerRole: "traveler",
				...myBookings.length > 1 ? { onBack: () => setSelectedId(null) } : {},
				onMessage: handleMessageHost,
				onCancelBooking: (b) => setConfirmCancelBooking(b),
				onLeaveReview: (b) => {
					setReviewBooking(b);
					setReviewRating(5);
					setReviewText("");
				},
				hasReview: myReviewedListingIds.has(activeDetailBooking.listingId)
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-3",
				children: shown.map((b) => {
					const listing = listingMap.get(b.listingId);
					const host = app.users.find((u) => u.id === b.hostId || b.hostUid && u.uid === b.hostUid);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingListCard, {
						booking: b,
						listing,
						counterpartName: host?.name,
						counterpartRoleLabel: t("bookingUi.hostLabel"),
						commissionEntry: commissionByBooking.get(b.id),
						onSelect: () => setSelectedId(b.id)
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
				className: "font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl",
				children: "Обране житло"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-1 text-sm text-slate-600 tabular-nums",
				children: ["Збережених об'єктів: ", savedListings.length]
			})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				asChild: true,
				variant: "outline",
				className: "h-11 rounded-xl bg-white",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: "/",
					search: {},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Compass, { className: "size-4" }), " Пошук на карті"]
				})
			})]
		}), savedListings.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "rounded-3xl border border-slate-200/80 bg-white p-10 text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mx-auto grid size-12 place-items-center rounded-2xl bg-[#EFF6FF] text-[#1A6EF5]",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heart, { className: "size-6" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mt-4 font-display text-lg font-semibold text-slate-950",
					children: "Список обраного порожній"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mx-auto mt-1.5 max-w-md text-sm text-slate-600",
					children: "Натискайте на серце біля вподобаного житла, щоб швидко повернутися до нього пізніше."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					asChild: true,
					className: "mt-6 h-11 rounded-xl bg-[#1A6EF5] px-6 text-white hover:bg-[#155AD0]",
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
				className: "group overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xs transition-shadow hover:shadow-md",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative aspect-[4/3] bg-slate-200",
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
							className: "flex items-center gap-1 text-xs text-slate-500",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "size-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "truncate",
								children: l.city
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "truncate font-display text-base font-semibold text-slate-950",
							children: l.title
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm font-semibold text-slate-950 tabular-nums",
							children: [
								money(l.price),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-normal text-slate-500",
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
