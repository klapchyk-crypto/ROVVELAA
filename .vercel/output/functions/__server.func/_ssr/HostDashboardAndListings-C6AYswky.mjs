import { i as __toESM } from "../_runtime.mjs";
import { C as calcHostCommissionSummary, G as isListingDeleted, X as money, at as resolveEffectiveCommissionPct } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { $t as startNewDraft, C as currentUser, D as editListingAsDraft, Dt as rejectBooking, G as hostPause, Ut as setBookingStatus, X as isHostOfRecord, Z as isOwnerOfListing, _ as cn, _n as useApp, bn as useCatalogSync, t as Button, vn as useAuthSession, w as deleteListing } from "./store-Dq-N5U6i.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-B6J5b4iM~AdminAnalyticsAndPeople-fl6Mjr7F~AdminInven~mgd7gh88+[...].mjs";
import { t as useNavigate } from "../_libs/tanstack__react-router5.mjs";
import { t as Building2 } from "../_libs/lucide-react11.mjs";
import { t as Calendar } from "../_libs/lucide-react15.mjs";
import { t as Check } from "../_libs/lucide-react18.mjs";
import { t as ExternalLink } from "../_libs/lucide-react33.mjs";
import { n as Pause, t as Play } from "../_libs/lucide-react55.mjs";
import { t as Pencil } from "../_libs/lucide-react57.mjs";
import { t as Plus } from "../_libs/lucide-react59.mjs";
import { t as Trash2 } from "../_libs/lucide-react69.mjs";
import { t as TriangleAlert } from "../_libs/lucide-react70.mjs";
import { t as X } from "../_libs/lucide-react75.mjs";
import { t as useI18n } from "./i18n-D2bgXz2x.mjs";
import { c as ListingStatusLabel, m as fmtRange } from "./primitives-BSMzPKTD.mjs";
import { t as Input } from "./input-DIpaNJdh.mjs";
import { t as ListingWizard } from "./ListingWizard-Ct7gBOZ_.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/HostDashboardAndListings-C6AYswky.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function HostHomePage() {
	const app = useApp();
	const session = useAuthSession();
	const navigate = useNavigate();
	const { t } = useI18n();
	const me = currentUser(app);
	const myListings = (0, import_react.useMemo)(() => app.listings.filter((l) => !isListingDeleted(l) && isOwnerOfListing(l, me)), [app.listings, me]);
	const myBookings = (0, import_react.useMemo)(() => app.bookings.filter((b) => !b.isTest && isHostOfRecord(b, me)), [app.bookings, me]);
	const myCommissions = (0, import_react.useMemo)(() => (app.commissionEntries ?? []).filter((c) => !c.isTest && me && (c.hostId === me.id || me.uid && c.hostUid === me.uid)), [app.commissionEntries, me]);
	const summary = (0, import_react.useMemo)(() => calcHostCommissionSummary(myBookings, myCommissions), [myBookings, myCommissions]);
	const pendingRequests = (0, import_react.useMemo)(() => myBookings.filter((b) => b.status === "pending"), [myBookings]);
	const upcomingCheckIns = (0, import_react.useMemo)(() => myBookings.filter((b) => b.status === "confirmed" || b.status === "checked_in").sort((a, b) => a.from.localeCompare(b.from)).slice(0, 4), [myBookings]);
	const [rejectingId, setRejectingId] = (0, import_react.useState)(null);
	const [rejectReason, setRejectReason] = (0, import_react.useState)("");
	const handleAdd = () => {
		startNewDraft();
		navigate({ to: "/host/add" });
	};
	const handleConfirm = (bookingId) => {
		try {
			setBookingStatus(bookingId, "confirmed");
			toast.success("Бронювання підтверджено");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося підтвердити");
		}
	};
	const handleReject = (bookingId) => {
		try {
			rejectBooking(bookingId, rejectReason.trim() || "Обрані дати недоступні");
			setRejectingId(null);
			setRejectReason("");
			toast.success("Запит відхилено");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося відхилити");
		}
	};
	const firstName = (me?.name ?? session.displayName ?? "").trim().split(/\s+/)[0] || "Власнику";
	const hostBaseRate = typeof me?.commissionOverridePct === "number" ? me.commissionOverridePct : app.settings.commissionPct;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-medium text-[#0F4C45]",
						children: t("nav.hostCabinet")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl",
						children: t("host.home.welcome", { name: firstName })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-neutral-600 tabular-nums",
						children: t("host.home.summary", {
							rate: hostBaseRate,
							kind: typeof me?.commissionOverridePct === "number" ? t("host.home.rateCustom") : t("host.home.rateBase"),
							count: myListings.filter((l) => l.status === "published").length
						})
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					type: "button",
					onClick: handleAdd,
					className: "h-11 rounded-xl bg-[#0F4C45] px-5 font-semibold text-white hover:bg-[#0B3B35]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }),
						" ",
						t("host.home.addListing")
					]
				})]
			}),
			(me?.newBookingsRestricted || summary.overdueDebt > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50/90 p-4 sm:flex-row sm:items-center sm:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-2.5 text-sm text-red-950",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "mt-0.5 size-5 shrink-0 text-red-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-semibold",
						children: me?.newBookingsRestricted ? "Прийом нових бронювань тимчасово обмежено" : `Є прострочена комісія: ${money(summary.overdueDebt)}`
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 text-xs text-red-800",
						children: me?.restrictionReason || "Врегулюйте заборгованість по комісії платформи. Уже підтверджені бронювання гостей залишаються чинними."
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					asChild: true,
					size: "sm",
					className: "h-9 shrink-0 rounded-xl bg-red-700 text-white hover:bg-red-800",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/host/commissions",
						children: t("host.home.goToSettlements")
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-2 gap-4 lg:grid-cols-4",
				children: [
					{
						label: t("host.home.kpiTurnover"),
						value: money(summary.completedStayTurnover),
						sub: `Завершених поїздок: ${summary.completedCount}`,
						tone: "text-neutral-950"
					},
					{
						label: t("host.home.kpiUpcoming"),
						value: String(summary.upcomingCount + summary.activeStaysCount),
						sub: summary.awaitingConfirmationCount > 0 ? `Очікують підтвердження: ${summary.awaitingConfirmationCount}` : `Запитів на розгляд: ${pendingRequests.length}`,
						tone: "text-neutral-950"
					},
					{
						label: t("host.home.kpiPending"),
						value: String(pendingRequests.length),
						sub: `Усього бронювань: ${myBookings.length}`,
						tone: pendingRequests.length > 0 ? "text-amber-700" : "text-neutral-950"
					},
					{
						label: t("host.home.kpiCommissionDue"),
						value: money(summary.currentDebt),
						sub: summary.overdueDebt > 0 ? `Прострочено: ${money(summary.overdueDebt)}` : summary.nextDueAt ? `Сплатити до ${summary.nextDueAt.slice(0, 10)}` : "Заборгованості немає",
						tone: summary.overdueDebt > 0 ? "text-red-700" : summary.currentDebt > 0 ? "text-amber-700" : "text-emerald-700"
					}
				].map((k) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs backdrop-blur-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-medium text-neutral-500",
							children: k.label
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: cn("mt-2 font-display text-2xl font-bold tabular-nums", k.tone),
							children: k.value
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-xs text-neutral-500 tabular-nums",
							children: k.sub
						})
					]
				}, k.label))
			}),
			pendingRequests.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "font-display text-lg font-semibold text-neutral-950",
						children: [
							"Нові запити на бронювання (",
							pendingRequests.length,
							")"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/host/bookings",
						className: "text-sm font-medium text-[#0F4C45] hover:underline",
						children: "Усі бронювання"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "divide-y divide-neutral-200/80 overflow-hidden rounded-3xl border border-amber-200/70 bg-white/90 shadow-xs",
					children: pendingRequests.slice(0, 5).map((b) => {
						const listing = myListings.find((l) => l.id === b.listingId);
						const guest = app.users.find((u) => u.id === b.travelerId || b.travelerUid && u.uid === b.travelerUid);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3 p-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-display text-base font-semibold text-neutral-950",
										children: listing?.title ?? "Об'єкт"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-0.5 text-sm text-neutral-600 tabular-nums",
										children: [
											guest?.name ?? "Гість",
											" · ",
											fmtRange(b.from, b.to),
											" · ",
											b.guests,
											" гост. ·",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold text-neutral-950",
												children: money(b.total)
											})
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										size: "sm",
										onClick: () => handleConfirm(b.id),
										className: "h-10 rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-4" }), " Підтвердити"]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										size: "sm",
										variant: "outline",
										onClick: () => setRejectingId(b.id),
										className: "h-10 rounded-xl border-red-200 text-red-700 hover:bg-red-50",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" }), " Відхилити"]
									})]
								})]
							}), rejectingId === b.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-2 rounded-2xl bg-red-50/70 p-3 sm:flex-row",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									value: rejectReason,
									onChange: (e) => setRejectReason(e.target.value),
									placeholder: "Причина відхилення (напр. дати вже зайняті)",
									className: "h-10 rounded-xl bg-white"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										type: "button",
										size: "sm",
										variant: "destructive",
										onClick: () => handleReject(b.id),
										className: "h-10 rounded-xl",
										children: "Підтвердити"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										type: "button",
										size: "sm",
										variant: "ghost",
										onClick: () => setRejectingId(null),
										className: "h-10 rounded-xl",
										children: "Скасувати"
									})]
								})]
							})]
						}, b.id);
					})
				})]
			}),
			upcomingCheckIns.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-lg font-semibold text-neutral-950",
						children: "Найближчі заїзди"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/host/bookings",
						className: "text-sm font-medium text-[#0F4C45] hover:underline",
						children: "Керувати бронюваннями"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid gap-3 sm:grid-cols-2",
					children: upcomingCheckIns.map((b) => {
						const listing = myListings.find((l) => l.id === b.listingId);
						const guest = app.users.find((u) => u.id === b.travelerId || b.travelerUid && u.uid === b.travelerUid);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-3 rounded-2xl border border-white/80 bg-white/85 p-4 shadow-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "truncate font-semibold text-neutral-950",
									children: listing?.title ?? "Об'єкт"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-neutral-600 tabular-nums",
									children: [
										guest?.name ?? "Гість",
										" · ",
										fmtRange(b.from, b.to),
										" · ",
										b.guests,
										" гост."
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "shrink-0 font-display text-sm font-bold text-neutral-950 tabular-nums",
								children: money(b.total)
							})]
						}, b.id);
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-lg font-semibold text-neutral-950",
						children: "Мої об'єкти"
					}), myListings.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/host/listings",
						className: "text-sm font-medium text-[#0F4C45] hover:underline",
						children: [
							"Усі об'єкти (",
							myListings.length,
							")"
						]
					})]
				}), myListings.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "glass-sheet rounded-3xl p-10 text-center",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mx-auto grid size-12 place-items-center rounded-2xl bg-[#0F4C45]/10 text-[#0F4C45]",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "size-6" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "mt-4 font-display text-lg font-semibold text-neutral-950",
							children: "Додайте перший об'єкт житла"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mx-auto mt-1.5 max-w-md text-sm text-neutral-600",
							children: "Опублікуйте квартиру, котедж, глемпінг або кемпінг на карті України та отримуйте прямі бронювання."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							type: "button",
							onClick: handleAdd,
							className: "mt-6 h-11 rounded-xl bg-[#0F4C45] px-6 text-white hover:bg-[#0B3B35]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), " Додати об'єкт"]
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
					children: myListings.slice(0, 6).map((l) => {
						const effPct = resolveEffectiveCommissionPct(app.settings, l, me);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs backdrop-blur-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "aspect-[16/10] bg-neutral-200",
								children: l.photos?.[0] && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: l.photos[0],
									alt: l.title,
									referrerPolicy: "no-referrer",
									className: "size-full object-cover"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3 p-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-neutral-500",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ListingStatusLabel, { status: l.status }),
											" · ",
											l.city,
											" · Комісія ",
											effPct,
											"%"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "mt-0.5 truncate font-display text-base font-semibold text-neutral-950",
										children: l.title
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-sm font-semibold text-neutral-950 tabular-nums",
										children: [
											money(l.price),
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-normal text-neutral-500",
												children: "/ ніч"
											})
										]
									})
								] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										size: "sm",
										variant: "outline",
										onClick: () => {
											try {
												editListingAsDraft(l.id);
												navigate({
													to: "/host/listings/$id/edit",
													params: { id: l.id }
												});
											} catch (err) {
												toast.error(err instanceof Error ? err.message : "Не вдалося відкрити редагування");
											}
										},
										className: "h-9 flex-1 rounded-xl bg-white",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "size-3.5" }), " Редагувати"]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										type: "button",
										size: "sm",
										variant: "outline",
										onClick: () => void navigate({ to: "/host/calendar" }),
										className: "h-9 rounded-xl bg-white",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "size-3.5" })
									})]
								})]
							})]
						}, l.id);
					})
				})]
			})
		]
	});
}
function HostListingsPage() {
	const app = useApp();
	const navigate = useNavigate();
	const me = currentUser(app);
	const [query, setQuery] = (0, import_react.useState)("");
	const [filter, setFilter] = (0, import_react.useState)("all");
	const [confirmDeleteId, setConfirmDeleteId] = (0, import_react.useState)(null);
	const myListings = (0, import_react.useMemo)(() => app.listings.filter((l) => !isListingDeleted(l) && isOwnerOfListing(l, me)), [app.listings, me]);
	const filtered = (0, import_react.useMemo)(() => {
		const q = query.trim().toLowerCase();
		return myListings.filter((l) => {
			if (filter === "published" && l.status !== "published") return false;
			if (filter === "pending" && l.status !== "pending" && l.status !== "moderation") return false;
			if (filter === "paused" && l.status !== "paused") return false;
			if (q && !`${l.title} ${l.city}`.toLowerCase().includes(q)) return false;
			return true;
		});
	}, [
		myListings,
		filter,
		query
	]);
	const handleAdd = () => {
		startNewDraft();
		navigate({ to: "/host/add" });
	};
	const handleTogglePause = (id, currentlyPaused) => {
		try {
			hostPause(id, !currentlyPaused);
			toast.success(currentlyPaused ? "Об'єкт знову активний" : "Об'єкт поставлено на паузу");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося змінити статус");
		}
	};
	const handleDelete = async (id) => {
		try {
			await deleteListing(id);
			setConfirmDeleteId(null);
			toast.success("Об'єкт видалено");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося видалити об'єкт");
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl",
					children: "Мої об'єкти"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-1 text-sm text-neutral-600 tabular-nums",
					children: ["Усього: ", myListings.length]
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					type: "button",
					onClick: handleAdd,
					className: "h-11 rounded-xl bg-[#0F4C45] px-5 font-semibold text-white hover:bg-[#0B3B35]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), " Додати об'єкт"]
				})]
			}),
			myListings.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "inline-flex flex-wrap rounded-xl border border-neutral-200/80 bg-white/75 p-1",
					children: [
						{
							id: "all",
							label: "Усі"
						},
						{
							id: "published",
							label: "Опубліковані"
						},
						{
							id: "pending",
							label: "На модерації"
						},
						{
							id: "paused",
							label: "На паузі"
						}
					].map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setFilter(t.id),
						className: cn("min-h-[36px] rounded-lg px-3.5 text-sm font-medium transition-colors", filter === t.id ? "bg-neutral-950 text-white" : "text-neutral-600 hover:text-neutral-950"),
						children: t.label
					}, t.id))
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
					value: query,
					onChange: (e) => setQuery(e.target.value),
					placeholder: "Пошук за назвою або містом…",
					className: "h-10 rounded-xl bg-white sm:w-64"
				})]
			}),
			filtered.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "glass-sheet rounded-3xl p-10 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mx-auto grid size-12 place-items-center rounded-2xl bg-[#0F4C45]/10 text-[#0F4C45]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "size-6" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "mt-4 font-display text-lg font-semibold text-neutral-950",
						children: "Поки що немає об'єктів"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mx-auto mt-1.5 max-w-md text-sm text-neutral-600",
						children: "Створіть оголошення з фото, ціною та координатами на карті України."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						type: "button",
						onClick: handleAdd,
						className: "mt-6 h-11 rounded-xl bg-[#0F4C45] px-6 text-white hover:bg-[#0B3B35]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), " Додати об'єкт"]
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "divide-y divide-neutral-200/80 overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs backdrop-blur-md",
				children: filtered.map((l) => {
					const isPaused = l.status === "paused";
					const effPct = resolveEffectiveCommissionPct(app.settings, l, me);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex min-w-0 gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "h-20 w-24 shrink-0 overflow-hidden rounded-2xl bg-neutral-200",
								children: l.photos?.[0] && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: l.photos[0],
									alt: l.title,
									referrerPolicy: "no-referrer",
									className: "size-full object-cover"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 space-y-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-neutral-500",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ListingStatusLabel, { status: l.status }),
											" · ",
											l.city,
											" · до ",
											l.guests,
											" гост. · Комісія ",
											effPct,
											"%"
										]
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
											}),
											" · мін. ",
											l.minNights,
											" ноч."
										]
									}),
									l.moderationNote && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-amber-800",
										children: ["Модерація: ", l.moderationNote]
									})
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2 sm:shrink-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									type: "button",
									size: "sm",
									variant: "outline",
									onClick: () => {
										try {
											editListingAsDraft(l.id);
											navigate({
												to: "/host/listings/$id/edit",
												params: { id: l.id }
											});
										} catch (err) {
											toast.error(err instanceof Error ? err.message : "Не вдалося відкрити редагування");
										}
									},
									className: "h-10 rounded-xl bg-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "size-4" }), " Редагувати"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									type: "button",
									size: "sm",
									variant: "outline",
									onClick: () => void navigate({ to: "/host/calendar" }),
									className: "h-10 rounded-xl bg-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "size-4" }), " Календар"]
								}),
								(l.status === "published" || isPaused) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									type: "button",
									size: "sm",
									variant: "outline",
									onClick: () => handleTogglePause(l.id, isPaused),
									className: "h-10 rounded-xl bg-white",
									children: [isPaused ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "size-4" }), isPaused ? "Активувати" : "Пауза"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									asChild: true,
									size: "sm",
									variant: "ghost",
									className: "h-10 rounded-xl",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
										to: "/listing/$id",
										params: { id: l.id },
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "size-4" })
									})
								}),
								confirmDeleteId === l.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										type: "button",
										size: "sm",
										variant: "destructive",
										onClick: () => void handleDelete(l.id),
										className: "h-10 rounded-xl",
										children: "Видалити"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										type: "button",
										size: "sm",
										variant: "ghost",
										onClick: () => setConfirmDeleteId(null),
										className: "h-10 rounded-xl",
										children: "Ні"
									})]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									size: "sm",
									variant: "ghost",
									onClick: () => setConfirmDeleteId(l.id),
									className: "h-10 rounded-xl text-red-700 hover:bg-red-50",
									"aria-label": "Видалити об'єкт",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-4" })
								})
							]
						})]
					}, l.id);
				})
			})
		]
	});
}
function HostEditListingPage({ listingId }) {
	const app = useApp();
	const session = useAuthSession();
	const catalogSync = useCatalogSync();
	const me = currentUser(app);
	const [loadError, setLoadError] = (0, import_react.useState)(null);
	const savedListingIdRef = (0, import_react.useRef)(null);
	const isLeavingAfterSave = savedListingIdRef.current === listingId;
	const listing = (0, import_react.useMemo)(() => app.listings.find((l) => l.id === listingId && !isListingDeleted(l)), [app.listings, listingId]);
	const isAdminActor = Boolean(session.isAdmin || false);
	const canManage = Boolean(listing && (isAdminActor || isOwnerOfListing(listing, me)));
	const isBlockedForHost = Boolean(listing && listing.status === "blocked" && !isAdminActor);
	const isSyncPending = Boolean(session.syncing || catalogSync.status === "loading" || catalogSync.refreshing);
	(0, import_react.useEffect)(() => {
		setLoadError(null);
	}, [listingId]);
	(0, import_react.useEffect)(() => {
		if (savedListingIdRef.current === listingId) return;
		if (!listing || !canManage || isBlockedForHost) return;
		if (app.draft?.listingId === listingId) return;
		try {
			editListingAsDraft(listingId);
		} catch (err) {
			setLoadError(err instanceof Error ? err.message : "Не вдалося підготувати дані об'єкта до редагування");
		}
	}, [
		listing,
		canManage,
		isBlockedForHost,
		listingId,
		app.draft?.listingId
	]);
	if (!listing && isSyncPending) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-h-[40vh] w-full flex-col items-center justify-center gap-3 p-6",
		role: "status",
		"aria-live": "polite",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-7 w-7 animate-spin rounded-full border-2 border-[#085C5E]/20 border-t-[#085C5E]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-sm text-neutral-600",
			children: "Завантаження даних об'єкта…"
		})]
	});
	if (!listing) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "glass-sheet rounded-3xl p-8 text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-display text-lg font-semibold text-neutral-950",
				children: "Об'єкт не знайдено"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-neutral-600",
				children: "Можливо, оголошення було видалено або посилання застаріло."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				asChild: true,
				className: "mt-4 h-10 rounded-xl bg-[#0F4C45] text-white",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/host/listings",
					children: "Повернутися до моїх об'єктів"
				})
			})
		]
	});
	if (!canManage) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "glass-sheet rounded-3xl p-8 text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-display text-lg font-semibold text-neutral-950",
				children: "Доступ до редагування обмежено"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-neutral-600",
				children: "Ви можете редагувати лише власні об'єкти розміщення."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				asChild: true,
				className: "mt-4 h-10 rounded-xl bg-[#0F4C45] text-white",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/host/listings",
					children: "Повернутися до моїх об'єктів"
				})
			})
		]
	});
	if (isBlockedForHost) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "glass-sheet rounded-3xl p-8 text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-display text-lg font-semibold text-neutral-950",
				children: "Об'єкт заблоковано адміністратором"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-neutral-600",
				children: listing.moderationNote || "Заблоковане оголошення може змінити або відновити лише адміністратор ROVVELA CONTROL."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				asChild: true,
				className: "mt-4 h-10 rounded-xl bg-[#0F4C45] text-white",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/host/listings",
					children: "Повернутися до моїх об'єктів"
				})
			})
		]
	});
	if (loadError) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "glass-sheet rounded-3xl p-8 text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-display text-lg font-semibold text-neutral-950",
				children: "Не вдалося відкрити редагування"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-neutral-600",
				children: loadError
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 flex flex-wrap justify-center gap-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					type: "button",
					className: "h-10 rounded-xl bg-[#0F4C45] text-white",
					onClick: () => {
						savedListingIdRef.current = null;
						setLoadError(null);
						try {
							editListingAsDraft(listingId);
						} catch (err) {
							setLoadError(err instanceof Error ? err.message : "Помилка завантаження");
						}
					},
					children: "Спробувати ще раз"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					asChild: true,
					variant: "outline",
					className: "h-10 rounded-xl bg-white",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/host/listings",
						children: "До моїх об'єктів"
					})
				})]
			})
		]
	});
	if (!isLeavingAfterSave && app.draft?.listingId !== listingId) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-h-[40vh] w-full flex-col items-center justify-center gap-3 p-6",
		role: "status",
		"aria-live": "polite",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-7 w-7 animate-spin rounded-full border-2 border-[#085C5E]/20 border-t-[#085C5E]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-sm text-neutral-600",
			children: "Підготовка форми редагування…"
		})]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ListingWizard, {
		expectedListingId: listingId,
		onSaved: () => {
			savedListingIdRef.current = listingId;
		},
		onExit: () => {
			savedListingIdRef.current = listingId;
		}
	}, `edit-${listingId}`);
}
//#endregion
export { HostEditListingPage, HostHomePage, HostListingsPage };
