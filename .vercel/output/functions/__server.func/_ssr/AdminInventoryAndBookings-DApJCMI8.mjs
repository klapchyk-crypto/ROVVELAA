import { i as __toESM } from "../_runtime.mjs";
import { H as money, X as resolveEffectiveCommissionPct, z as isListingDeleted } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Nt as resolveBookingDispute, Pt as runStayAndCommissionAutomation, Ut as setBookingStatus, _ as cn, dn as updateListingCommissionOverride, hn as useApp, s as adminDeleteBooking, st as moderate, t as Button, w as deleteListing } from "./store-CFgGLtEd.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-SzXI9OKl~AdminAnalyticsAndPeople-BnCr9yP-~AdminInven~lawfg8u6+[...].mjs";
import { t as BellRing } from "../_libs/lucide-react10.mjs";
import { t as Building2 } from "../_libs/lucide-react12.mjs";
import { n as Check, t as ChevronRight } from "../_libs/lucide-react19.mjs";
import { t as ExternalLink } from "../_libs/lucide-react32.mjs";
import { t as EyeOff } from "../_libs/lucide-react33.mjs";
import { n as Percent, t as RotateCcw } from "../_libs/lucide-react52.mjs";
import { t as Scale } from "../_libs/lucide-react54.mjs";
import { t as ShieldCheck } from "../_libs/lucide-react59.mjs";
import { t as Trash2 } from "../_libs/lucide-react61.mjs";
import { t as TriangleAlert } from "../_libs/lucide-react62.mjs";
import { t as Wrench } from "../_libs/lucide-react66.mjs";
import { t as X } from "../_libs/lucide-react67.mjs";
import { _ as useBookingDeepLinkParam, g as fmtRange, h as fmtDateTimeShort, i as BookingStayPaymentSummary, n as BookingLifecycleTimeline, o as CommissionStatusLabel, r as BookingStatusLabel, t as BookingCheckInAndStayBadges, u as ListingStatusLabel } from "./primitives-o1EzdnAK.mjs";
import { t as Input } from "./input-X91MQidS.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/AdminInventoryAndBookings-DApJCMI8.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function AdminListingsConsole({ heading, initialTab }) {
	const app = useApp();
	const [tab, setTab] = (0, import_react.useState)(initialTab);
	const [query, setQuery] = (0, import_react.useState)("");
	const [actionTarget, setActionTarget] = (0, import_react.useState)(null);
	const [actionNote, setActionNote] = (0, import_react.useState)("");
	const [confirmDeleteId, setConfirmDeleteId] = (0, import_react.useState)(null);
	const [editingRateId, setEditingRateId] = (0, import_react.useState)(null);
	const [rateInput, setRateInput] = (0, import_react.useState)("");
	const [rateReason, setRateReason] = (0, import_react.useState)("");
	const allListings = (0, import_react.useMemo)(() => app.listings.filter((l) => !isListingDeleted(l)), [app.listings]);
	const filtered = (0, import_react.useMemo)(() => {
		const q = query.trim().toLowerCase();
		return allListings.filter((l) => {
			if (tab === "pending" && l.status !== "pending" && l.status !== "moderation") return false;
			if (tab === "published" && l.status !== "published") return false;
			if (tab === "hidden" && l.status !== "paused" && l.status !== "archived") return false;
			if (tab === "rejected" && l.status !== "rejected" && l.status !== "needs_fixes") return false;
			if (q && !`${l.title} ${l.city} ${l.id}`.toLowerCase().includes(q)) return false;
			return true;
		});
	}, [
		allListings,
		tab,
		query
	]);
	const handleModerate = (id, decision, note) => {
		try {
			moderate(id, decision, note);
			setActionTarget(null);
			setActionNote("");
			toast.success(decision === "approve" ? "Об'єкт схвалено та опубліковано" : decision === "restore" ? "Об'єкт відновлено в каталозі" : decision === "pause" ? "Об'єкт приховано" : decision === "fixes" ? "Надіслано на доопрацювання власнику" : "Об'єкт відхилено");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося виконати дію");
		}
	};
	const handleSaveListingRate = (id, title) => {
		const trimmed = rateInput.trim();
		const pct = trimmed === "" ? null : Number(trimmed);
		if (pct !== null && (!Number.isFinite(pct) || pct < 0 || pct > 50)) {
			toast.error("Вкажіть ставку від 0% до 50% або залиште порожнім");
			return;
		}
		try {
			updateListingCommissionOverride(id, pct, rateReason.trim());
			setEditingRateId(null);
			setRateInput("");
			setRateReason("");
			toast.success(pct === null ? `Для «${title}» скинуто індивідуальну ставку` : `Для «${title}» встановлено комісію ${pct}% (для майбутніх бронювань)`);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося зберегти комісію об'єкта");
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
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl",
				children: heading
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-1 text-sm text-slate-600 tabular-nums",
				children: [
					"Усього в каталозі: ",
					allListings.length,
					" · На модерації:",
					" ",
					allListings.filter((l) => l.status === "pending" || l.status === "moderation").length
				]
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "inline-flex flex-wrap rounded-xl border border-slate-200/80 bg-white/80 p-1",
					children: [
						{
							id: "all",
							label: "Усі"
						},
						{
							id: "pending",
							label: "На модерації"
						},
						{
							id: "published",
							label: "Опубліковані"
						},
						{
							id: "hidden",
							label: "Приховані"
						},
						{
							id: "rejected",
							label: "Відхилені / правки"
						}
					].map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setTab(t.id),
						className: cn("min-h-[36px] rounded-lg px-3.5 text-sm font-medium transition-colors", tab === t.id ? "bg-slate-950 text-white" : "text-slate-600 hover:text-slate-950"),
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
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "mx-auto size-10 text-slate-400" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "mt-4 font-display text-lg font-semibold text-slate-950",
						children: "Поки що немає об'єктів"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-slate-600",
						children: "У цьому фільтрі зараз порожньо."
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "divide-y divide-slate-200/70 overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs",
				children: filtered.map((l) => {
					const host = app.users.find((u) => u.id === l.hostId || l.hostUid && u.uid === l.hostUid);
					const effPct = resolveEffectiveCommissionPct(app.settings, l, host);
					const hasListingOverride = typeof l.commissionOverridePct === "number";
					const rateSource = hasListingOverride ? "об'єкт" : typeof host?.commissionOverridePct === "number" ? "власник" : typeof app.settings.categoryCommissions?.[l.category] === "number" ? "категорія" : "глоб.";
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3 p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex min-w-0 gap-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "h-18 w-22 shrink-0 overflow-hidden rounded-2xl bg-slate-200",
										children: l.photos?.[0] && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
											src: l.photos[0],
											alt: l.title,
											referrerPolicy: "no-referrer",
											className: "size-full object-cover"
										})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0 space-y-0.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs text-slate-500",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ListingStatusLabel, { status: l.status }),
													" · ",
													l.city,
													" ·",
													" ",
													host?.name ?? "Власник"
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "truncate font-display text-base font-semibold text-slate-950",
												children: l.title
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-sm font-semibold text-slate-950 tabular-nums",
												children: [
													money(l.price),
													" / ніч · до ",
													l.guests,
													" гост. ·",
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: cn("text-xs font-semibold", hasListingOverride ? "text-[#0F4C45]" : "text-slate-600"),
														children: [
															"Комісія ",
															effPct,
															"% (",
															rateSource,
															")"
														]
													})
												]
											}),
											l.moderationNote && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs text-amber-800",
												children: ["Примітка: ", l.moderationNote]
											})
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2 sm:shrink-0",
									children: [
										l.status !== "published" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											size: "sm",
											onClick: () => handleModerate(l.id, l.status === "paused" || l.status === "archived" ? "restore" : "approve", "Схвалено адміністратором"),
											className: "h-9 rounded-xl bg-[#0F4C45] px-3.5 text-white hover:bg-[#0B3B35]",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-4" }),
												" ",
												l.status === "paused" || l.status === "archived" ? "Відновити" : "Схвалити"
											]
										}),
										l.status === "published" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											size: "sm",
											variant: "outline",
											onClick: () => handleModerate(l.id, "pause", "Приховано адміністратором"),
											className: "h-9 rounded-xl bg-white",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "size-4" }), " Приховати"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											size: "sm",
											variant: "outline",
											onClick: () => {
												setActionTarget(null);
												if (editingRateId === l.id) setEditingRateId(null);
												else {
													setEditingRateId(l.id);
													setRateInput(hasListingOverride ? String(l.commissionOverridePct) : String(effPct));
													setRateReason("");
												}
											},
											className: "h-9 rounded-xl bg-white",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Percent, { className: "size-3.5" }),
												" ",
												effPct,
												"%"
											]
										}),
										(l.status === "pending" || l.status === "moderation") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											size: "sm",
											variant: "outline",
											onClick: () => {
												setEditingRateId(null);
												setActionTarget({
													id: l.id,
													mode: "fixes"
												});
												setActionNote("");
											},
											className: "h-9 rounded-xl bg-white",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wrench, { className: "size-3.5" }), " Правки"]
										}),
										l.status !== "rejected" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											size: "sm",
											variant: "outline",
											onClick: () => {
												setEditingRateId(null);
												setActionTarget({
													id: l.id,
													mode: "reject"
												});
												setActionNote("");
											},
											className: "h-9 rounded-xl border-red-200 text-red-700 hover:bg-red-50",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" }), " Відхилити"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											asChild: true,
											size: "sm",
											variant: "ghost",
											className: "h-9 rounded-xl",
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
												className: "h-9 rounded-xl",
												children: "Видалити"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												size: "sm",
												variant: "ghost",
												onClick: () => setConfirmDeleteId(null),
												className: "h-9 rounded-xl",
												children: "Ні"
											})]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "button",
											size: "sm",
											variant: "ghost",
											onClick: () => setConfirmDeleteId(l.id),
											className: "h-9 rounded-xl text-red-700 hover:bg-red-50",
											"aria-label": "Видалити об'єкт",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-4" })
										})
									]
								})]
							}),
							editingRateId === l.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50/90 p-3.5 sm:flex-row sm:items-center",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-medium text-slate-600 whitespace-nowrap",
										children: "Комісія об'єкта (%):"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "number",
										min: 0,
										max: 50,
										step: .5,
										value: rateInput,
										onChange: (e) => setRateInput(e.target.value),
										className: "h-9 w-24 rounded-lg bg-white tabular-nums"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: rateReason,
										onChange: (e) => setRateReason(e.target.value),
										placeholder: "Причина (напр.: Партнерський об'єкт)",
										className: "h-9 flex-1 rounded-lg bg-white"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap gap-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												size: "sm",
												onClick: () => handleSaveListingRate(l.id, l.title),
												className: "h-9 rounded-lg bg-[#0F4C45] text-white",
												children: "Зберегти"
											}),
											hasListingOverride && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
												type: "button",
												size: "sm",
												variant: "outline",
												onClick: () => {
													updateListingCommissionOverride(l.id, null, "Скинуто до спадкової ставки");
													setEditingRateId(null);
													toast.success("Індивідуальну ставку об'єкта скинуто");
												},
												className: "h-9 rounded-lg bg-white",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "size-3.5" }), " Скинути"]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												size: "sm",
												variant: "ghost",
												onClick: () => setEditingRateId(null),
												className: "h-9 rounded-lg",
												children: "Ні"
											})
										]
									})
								]
							}),
							actionTarget?.id === l.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-2 rounded-2xl bg-red-50/70 p-3 sm:flex-row",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									value: actionNote,
									onChange: (e) => setActionNote(e.target.value),
									placeholder: actionTarget.mode === "fixes" ? "Що саме власнику потрібно виправити…" : "Причина відхилення…",
									className: "h-10 rounded-xl bg-white"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										type: "button",
										size: "sm",
										variant: actionTarget.mode === "reject" ? "destructive" : "default",
										onClick: () => handleModerate(l.id, actionTarget.mode, actionNote.trim() || (actionTarget.mode === "fixes" ? "Додайте детальніший опис і фото" : "Не відповідає правилам платформи")),
										className: "h-10 rounded-xl",
										children: actionTarget.mode === "fixes" ? "Надіслати правки" : "Відхилити"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										type: "button",
										size: "sm",
										variant: "ghost",
										onClick: () => setActionTarget(null),
										className: "h-10 rounded-xl",
										children: "Скасувати"
									})]
								})]
							})
						]
					}, l.id);
				})
			})
		]
	});
}
function AdminListingsPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminListingsConsole, {
		heading: "Об'єкти розміщення",
		initialTab: "all"
	});
}
function AdminModerationPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminListingsConsole, {
		heading: "Модерація об'єктів",
		initialTab: "pending"
	});
}
function shortSideMark(val) {
	if (val === "confirmed") return {
		label: "✓ Так",
		cls: "text-emerald-700 font-semibold"
	};
	if (val === "no_show") return {
		label: "Незаїзд",
		cls: "text-red-700 font-semibold"
	};
	if (val === "issue") return {
		label: "Проблема",
		cls: "text-red-700 font-semibold"
	};
	if (val === "early_checkout") return {
		label: "Дострок.",
		cls: "text-amber-800 font-semibold"
	};
	return {
		label: "⏳ Очікує",
		cls: "text-slate-500"
	};
}
function AdminBookingsPage() {
	const app = useApp();
	const deepLinkBookingId = useBookingDeepLinkParam();
	const [filter, setFilter] = (0, import_react.useState)("all");
	const [checkInFilter, setCheckInFilter] = (0, import_react.useState)("all");
	const [commissionFilter, setCommissionFilter] = (0, import_react.useState)("all");
	const [query, setQuery] = (0, import_react.useState)("");
	const [selectedId, setSelectedId] = (0, import_react.useState)(null);
	const [confirmDeleteId, setConfirmDeleteId] = (0, import_react.useState)(null);
	const [resolvingId, setResolvingId] = (0, import_react.useState)(null);
	const [resOutcome, setResOutcome] = (0, import_react.useState)("completed");
	const [resTotal, setResTotal] = (0, import_react.useState)("");
	const [resAccrue, setResAccrue] = (0, import_react.useState)(true);
	const [resNote, setResNote] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		if (!deepLinkBookingId) return;
		if (app.bookings.some((b) => b.id === deepLinkBookingId)) {
			setFilter("all");
			setCheckInFilter("all");
			setCommissionFilter("all");
			setSelectedId(deepLinkBookingId);
		}
	}, [deepLinkBookingId, app.bookings]);
	const commissionByBooking = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const c of app.commissionEntries ?? []) map.set(c.bookingId, c);
		return map;
	}, [app.commissionEntries]);
	const statusCounts = (0, import_react.useMemo)(() => ({
		all: app.bookings.length,
		pending: app.bookings.filter((b) => b.status === "pending").length,
		active: app.bookings.filter((b) => [
			"confirmed",
			"checked_in",
			"awaiting_stay_confirmation"
		].includes(b.status)).length,
		completed: app.bookings.filter((b) => b.status === "completed" || b.status === "early_checkout").length,
		dispute: app.bookings.filter((b) => b.status === "needs_review" || b.hostPaymentStatus === "disputed").length,
		cancelled: app.bookings.filter((b) => [
			"cancelled",
			"rejected",
			"no_show"
		].includes(b.status)).length
	}), [app.bookings]);
	const filtered = (0, import_react.useMemo)(() => {
		const q = query.trim().toLowerCase();
		return [...app.bookings].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")).filter((b) => {
			if (filter === "pending" && b.status !== "pending") return false;
			if (filter === "active" && ![
				"confirmed",
				"checked_in",
				"awaiting_stay_confirmation"
			].includes(b.status)) return false;
			if (filter === "completed" && b.status !== "completed" && b.status !== "early_checkout") return false;
			if (filter === "dispute" && b.status !== "needs_review" && b.hostPaymentStatus !== "disputed") return false;
			if (filter === "cancelled" && ![
				"cancelled",
				"rejected",
				"no_show"
			].includes(b.status)) return false;
			const hostCi = b.hostCheckInStatus ?? "pending";
			const guestCi = b.travelerCheckInStatus ?? "pending";
			const isMutualCi = Boolean(b.mutualCheckInConfirmedAt || hostCi === "confirmed" && guestCi === "confirmed");
			const isPartialCi = !isMutualCi && (hostCi === "confirmed" || guestCi === "confirmed");
			if (checkInFilter === "mutual" && !isMutualCi) return false;
			if (checkInFilter === "partial" && !isPartialCi) return false;
			if (checkInFilter === "none" && (isMutualCi || isPartialCi)) return false;
			const comm = commissionByBooking.get(b.id);
			if (commissionFilter === "none" && comm) return false;
			if (commissionFilter === "paid" && comm?.status !== "paid" && comm?.status !== "waived") return false;
			if (commissionFilter === "unpaid" && (!comm || [
				"paid",
				"waived",
				"cancelled"
			].includes(comm.status))) return false;
			if (q) {
				const listing = app.listings.find((l) => l.id === b.listingId);
				const guest = app.users.find((u) => u.id === b.travelerId || b.travelerUid && u.uid === b.travelerUid);
				const host = app.users.find((u) => u.id === b.hostId || b.hostUid && u.uid === b.hostUid);
				if (!`${b.id} ${listing?.title ?? ""} ${listing?.city ?? ""} ${guest?.name ?? ""} ${host?.name ?? ""}`.toLowerCase().includes(q)) return false;
			}
			return true;
		});
	}, [
		app.bookings,
		app.listings,
		app.users,
		commissionByBooking,
		filter,
		checkInFilter,
		commissionFilter,
		query
	]);
	const selectedBooking = (0, import_react.useMemo)(() => app.bookings.find((b) => b.id === selectedId) ?? null, [app.bookings, selectedId]);
	const selectedAuditLogs = (0, import_react.useMemo)(() => {
		if (!selectedBooking) return [];
		return app.audit.filter((a) => a.target.includes(selectedBooking.id) || a.action.includes(selectedBooking.id)).sort((a, b) => b.at.localeCompare(a.at));
	}, [app.audit, selectedBooking]);
	const handleRunAutomation = () => {
		try {
			const stats = runStayAndCommissionAutomation();
			toast.success(`Перевірку виконано: заїзди (${stats.checkInReminders}), проживання (${stats.stayConfirmationRequested + stats.stayConfirmationReminders}), ескалації (${stats.escalatedToReview}), прострочені комісії (${stats.markedOverdue})`);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося виконати перевірку");
		}
	};
	const handleCancel = (id) => {
		try {
			setBookingStatus(id, "cancelled", { reason: "Скасовано адміністратором" });
			toast.success("Бронювання скасовано");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося скасувати");
		}
	};
	const handleSubmitDisputeResolution = (id) => {
		if (resNote.trim().length < 5) {
			toast.error("Вкажіть обґрунтування рішення (мін. 5 символів)");
			return;
		}
		const parsedTotal = resTotal.trim() === "" ? void 0 : Number(resTotal);
		if (parsedTotal !== void 0 && (!Number.isFinite(parsedTotal) || parsedTotal < 0)) {
			toast.error("Вкажіть коректну суму");
			return;
		}
		try {
			resolveBookingDispute(id, resOutcome, resNote.trim(), {
				accrueCommission: resOutcome === "completed" || resOutcome === "early_checkout" ? resAccrue : false,
				...parsedTotal !== void 0 ? { adjustedTotal: parsedTotal } : {}
			});
			setResolvingId(null);
			setResNote("");
			toast.success("Спір врегульовано адміністратором · зафіксовано в журналі дій");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося врегулювати спір");
		}
	};
	const handleDelete = async (id) => {
		try {
			await adminDeleteBooking(id, "Видалення помилкового запису адміністратором");
			setConfirmDeleteId(null);
			if (selectedId === id) setSelectedId(null);
			toast.success("Запис бронювання видалено");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося видалити запис");
		}
	};
	const openResolvePanel = (b) => {
		setSelectedId(b.id);
		if (resolvingId === b.id) setResolvingId(null);
		else {
			setResolvingId(b.id);
			setResOutcome("completed");
			setResTotal(String(b.actualTotal ?? b.actualTotalAmount ?? b.total));
			setResAccrue(true);
			setResNote("");
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl",
					children: "Усі бронювання та контроль заселення"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-1 text-sm text-slate-600 tabular-nums",
					children: [
						"Усього: ",
						app.bookings.length,
						" · Потребують перевірки: ",
						statusCounts.dispute,
						" · Нарахованих комісій: ",
						(app.commissionEntries ?? []).length
					]
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					type: "button",
					size: "sm",
					variant: "outline",
					"data-testid": "admin-run-automation-btn",
					onClick: handleRunAutomation,
					className: "h-10 rounded-xl bg-white",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BellRing, { className: "size-4 text-[#0F4C45]" }), " Запустити нагадування"]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "inline-flex flex-wrap rounded-xl border border-slate-200/80 bg-white/80 p-1",
						children: [
							{
								id: "all",
								label: "Усі",
								count: statusCounts.all
							},
							{
								id: "pending",
								label: "Очікують",
								count: statusCounts.pending
							},
							{
								id: "active",
								label: "Активні",
								count: statusCounts.active
							},
							{
								id: "completed",
								label: "Завершені",
								count: statusCounts.completed
							},
							{
								id: "dispute",
								label: "Спори",
								count: statusCounts.dispute
							},
							{
								id: "cancelled",
								label: "Скасовані",
								count: statusCounts.cancelled
							}
						].map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setFilter(t.id),
							className: cn("inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors", filter === t.id ? "bg-slate-950 text-white" : "text-slate-600 hover:text-slate-950"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.label }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "tabular-nums text-xs opacity-75",
								children: t.count
							})]
						}, t.id))
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						value: query,
						onChange: (e) => setQuery(e.target.value),
						placeholder: "Пошук за ID, об'єктом, містом, гостем або власником…",
						className: "h-10 rounded-xl bg-white lg:w-80"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2.5 text-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white/85 px-3 py-1.5 text-slate-600",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Заселення:" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: checkInFilter,
							onChange: (e) => setCheckInFilter(e.target.value),
							"aria-label": "Фільтр заселення",
							className: "bg-transparent font-semibold text-slate-950 focus:outline-hidden",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "all",
									children: "Усі"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "mutual",
									children: "Взаємно підтверджено"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "partial",
									children: "Лише одна сторона"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "none",
									children: "Не підтверджено"
								})
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white/85 px-3 py-1.5 text-slate-600",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Комісія:" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: commissionFilter,
							onChange: (e) => setCommissionFilter(e.target.value),
							"aria-label": "Фільтр комісії",
							className: "bg-transparent font-semibold text-slate-950 focus:outline-hidden",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "all",
									children: "Усі"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "unpaid",
									children: "Нараховано · не сплачено"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "paid",
									children: "Сплачено / списано"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "none",
									children: "Ще не нараховано"
								})
							]
						})]
					})]
				})]
			}),
			selectedBooking && (() => {
				const listing = app.listings.find((l) => l.id === selectedBooking.listingId);
				const guest = app.users.find((u) => u.id === selectedBooking.travelerId || selectedBooking.travelerUid && u.uid === selectedBooking.travelerUid);
				const host = app.users.find((u) => u.id === selectedBooking.hostId || selectedBooking.hostUid && u.uid === selectedBooking.hostUid);
				const comm = commissionByBooking.get(selectedBooking.id);
				const relatedPayments = (app.commissionPayments ?? []).filter((p) => p.bookingId === selectedBooking.id || comm && p.commissionEntryId === comm.id);
				const canCancel = [
					"pending",
					"awaiting_payment",
					"confirmed",
					"checked_in"
				].includes(selectedBooking.status);
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					"data-testid": `admin-booking-detail-${selectedBooking.id}`,
					className: "space-y-5 rounded-3xl border-2 border-[#0F4C45]/30 bg-white p-5 shadow-sm sm:p-6",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-3 border-b border-slate-200/80 pb-4 sm:flex-row sm:items-start sm:justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 space-y-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2 text-xs text-slate-500",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingStatusLabel, { status: selectedBooking.status }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "·" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono font-semibold text-slate-900",
												children: selectedBooking.id
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "·" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Створено ", fmtDateTimeShort(selectedBooking.createdAt)] })
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
										className: "font-display text-lg font-bold text-slate-950",
										children: [listing?.title ?? "Об'єкт", listing?.city ? ` · ${listing.city}` : ""]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-sm text-slate-600 tabular-nums",
										children: [
											fmtRange(selectedBooking.from, selectedBooking.to),
											" · ",
											selectedBooking.nights,
											" ",
											"ноч. · ",
											selectedBooking.guests,
											" гост. · Сума:",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
												className: "text-slate-950",
												children: money(selectedBooking.actualTotal ?? selectedBooking.actualTotalAmount ?? selectedBooking.total)
											})
										]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2 sm:shrink-0",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										size: "sm",
										"data-testid": `admin-open-resolve-${selectedBooking.id}`,
										onClick: () => openResolvePanel(selectedBooking),
										className: "h-9 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scale, { className: "size-3.5" }), " Врегулювати вручну"]
									}),
									canCancel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										type: "button",
										size: "sm",
										variant: "outline",
										onClick: () => handleCancel(selectedBooking.id),
										className: "h-9 rounded-xl bg-white",
										children: "Скасувати"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										size: "sm",
										variant: "ghost",
										onClick: () => {
											setSelectedId(null);
											setResolvingId(null);
										},
										className: "h-9 rounded-xl",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" }), " Закрити"]
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-4 md:grid-cols-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs space-y-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-semibold uppercase tracking-wide text-slate-500",
											children: "Учасники"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-slate-900",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Власник:" }),
												" ",
												host?.name ?? selectedBooking.hostId,
												host?.phone ? ` · ${host.phone}` : ""
											]
										}),
										host?.email && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-slate-600",
											children: host.email
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "pt-1 text-slate-900",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Гість:" }),
												" ",
												guest?.name ?? selectedBooking.travelerId,
												guest?.phone ? ` · ${guest.phone}` : ""
											]
										}),
										guest?.email && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-slate-600",
											children: guest.email
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs space-y-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-semibold uppercase tracking-wide text-slate-500",
											children: "Заселення та проживання"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingCheckInAndStayBadges, {
											booking: selectedBooking,
											viewerRole: "admin"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingStayPaymentSummary, {
											booking: selectedBooking,
											viewerRole: "admin"
										}),
										selectedBooking.mutualCheckInConfirmedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-emerald-800",
											children: ["Взаємне заселення: ", fmtDateTimeShort(selectedBooking.mutualCheckInConfirmedAt)]
										}),
										selectedBooking.disputeReason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "flex items-start gap-1.5 font-medium text-red-700",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "mt-0.5 size-3.5 shrink-0" }),
												" Спір:",
												" ",
												selectedBooking.disputeReason
											]
										}),
										selectedBooking.disputeResolution && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-emerald-800",
											children: ["Рішення: ", selectedBooking.disputeResolution]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs space-y-1.5 tabular-nums",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold uppercase tracking-wide text-slate-500",
										children: "Комісія ROVVELA"
									}), comm ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-sm font-bold text-slate-950",
											children: [
												money(comm.commissionAmount),
												" (",
												comm.commissionPct,
												"%)"
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-slate-700",
											children: ["Статус: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CommissionStatusLabel, { status: comm.status })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-slate-600",
											children: [
												"Сплачено: ",
												money(comm.paidAmount),
												" · Залишок:",
												" ",
												money(Math.max(0, comm.commissionAmount - comm.paidAmount))
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-slate-500",
											children: ["Термін: ", comm.dueAt.slice(0, 10)]
										}),
										relatedPayments.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-emerald-700",
											children: ["Підтверджених оплат: ", relatedPayments.length]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
											to: "/control/commissions",
											className: "inline-block pt-1 font-semibold text-[#0F4C45] hover:underline",
											children: "Відкрити взаєморозрахунки →"
										})
									] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-medium text-slate-700",
										children: "Комісію ще не нараховано"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-slate-500",
										children: [
											"Розрахункова ставка: ",
											selectedBooking.commissionPct ?? app.settings.commissionPct,
											"% (",
											money(selectedBooking.commission),
											") · нараховується одноразово після взаємного підтвердження фактичного проживання."
										]
									})] })]
								})
							]
						}),
						resolvingId === selectedBooking.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							"data-testid": `admin-resolve-panel-${selectedBooking.id}`,
							className: "grid gap-3 rounded-2xl border border-[#0F4C45]/25 bg-emerald-50/40 p-4 sm:grid-cols-2 lg:grid-cols-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "space-y-1 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium text-slate-700",
										children: "Фінальний статус"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: resOutcome,
										onChange: (e) => setResOutcome(e.target.value),
										className: "h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "completed",
												children: "Проживання завершено"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "early_checkout",
												children: "Достроковий виїзд (за фактичні ночі)"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "cancelled",
												children: "Скасовано"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "no_show",
												children: "Незаїзд гостя"
											})
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "space-y-1 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium text-slate-700",
										children: "Фактична сума (UAH)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "number",
										min: 0,
										value: resTotal,
										onChange: (e) => setResTotal(e.target.value),
										className: "h-9 rounded-lg bg-white tabular-nums"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "space-y-1 text-xs sm:col-span-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium text-slate-700",
										children: "Обґрунтування рішення (обов'язково, мін. 5 символів)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: resNote,
										onChange: (e) => setResNote(e.target.value),
										placeholder: "Опишіть підставу рішення за спором…",
										className: "h-9 rounded-lg bg-white"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2 sm:col-span-2 lg:col-span-4",
									children: [(resOutcome === "completed" || resOutcome === "early_checkout") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex items-center gap-2 text-xs text-slate-700",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												checked: resAccrue,
												onChange: (e) => setResAccrue(e.target.checked),
												className: "size-4 accent-[#0F4C45]"
											}),
											"Нарахувати комісію платформи (",
											selectedBooking.commissionPct ?? app.settings.commissionPct,
											"%)"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "ml-auto flex gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "button",
											size: "sm",
											onClick: () => handleSubmitDisputeResolution(selectedBooking.id),
											className: "h-9 rounded-lg bg-[#0F4C45] px-4 text-white",
											children: "Зберегти рішення"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "button",
											size: "sm",
											variant: "ghost",
											onClick: () => setResolvingId(null),
											className: "h-9 rounded-lg",
											children: "Скасувати"
										})]
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-4 lg:grid-cols-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingLifecycleTimeline, {
								booking: selectedBooking,
								defaultOpen: true
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "flex items-center gap-1.5 font-semibold text-slate-800",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "size-3.5 text-[#0F4C45]" }),
										" Журнал дій адміністратора (",
										selectedAuditLogs.length,
										")"
									]
								}), selectedAuditLogs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-2 text-slate-500",
									children: "За цим бронюванням ручних дій адміністратора ще не було."
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "mt-2 space-y-2",
									children: selectedAuditLogs.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: "rounded-lg border border-slate-200/70 bg-white px-2.5 py-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold text-slate-900",
												children: a.actor
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[11px] text-slate-400 tabular-nums",
												children: fmtDateTimeShort(a.at)
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-0.5 text-slate-700",
											children: a.action
										})]
									}, a.id))
								})]
							})]
						})
					]
				});
			})(),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs",
				children: filtered.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-10 text-center text-sm text-slate-500",
					children: "Бронювань не знайдено."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hidden overflow-x-auto lg:block",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "w-full text-left text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
							className: "border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wide text-slate-500",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-3",
									children: "Бронювання / Дати"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-3",
									children: "Об'єкт"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-3",
									children: "Власник / Гість"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-3",
									children: "Статус"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-3",
									children: "Заселення"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-3",
									children: "Проживання"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-3",
									children: "Комісія (UAH)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-3 text-right",
									children: "Дії"
								})
							] })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
							className: "divide-y divide-slate-200/70 tabular-nums",
							children: filtered.map((b) => {
								const listing = app.listings.find((l) => l.id === b.listingId);
								const guest = app.users.find((u) => u.id === b.travelerId || b.travelerUid && u.uid === b.travelerUid);
								const host = app.users.find((u) => u.id === b.hostId || b.hostUid && u.uid === b.hostUid);
								const comm = commissionByBooking.get(b.id);
								const hostCiMark = shortSideMark(b.hostCheckInStatus);
								const guestCiMark = shortSideMark(b.travelerCheckInStatus);
								const hostStayMark = shortSideMark(b.hostStayConfirmation);
								const guestStayMark = shortSideMark(b.travelerStayConfirmation);
								const isSelected = selectedId === b.id;
								const needsReview = b.status === "needs_review" || b.hostPaymentStatus === "disputed";
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									"data-testid": `admin-booking-row-${b.id}`,
									className: cn("cursor-pointer transition-colors hover:bg-slate-50/80", isSelected && "bg-[#0F4C45]/[0.05]"),
									onClick: () => setSelectedId(isSelected ? null : b.id),
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-4 py-3 align-top",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-mono font-semibold text-slate-950",
													children: b.id
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5 text-slate-600",
													children: fmtRange(b.from, b.to)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-[11px] font-semibold text-slate-900",
													children: [
														money(b.actualTotal ?? b.actualTotalAmount ?? b.total),
														" · ",
														b.nights,
														" ноч."
													]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "max-w-[200px] px-4 py-3 align-top",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "truncate font-semibold text-slate-950",
												children: listing?.title ?? "Об'єкт"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "truncate text-slate-500",
												children: listing?.city ?? "—"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "max-w-[190px] px-4 py-3 align-top",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "truncate text-slate-900",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-slate-500",
														children: "Вл:"
													}),
													" ",
													host?.name ?? "Власник"
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "truncate text-slate-900",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-slate-500",
														children: "Гість:"
													}),
													" ",
													guest?.name ?? "Гість"
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-4 py-3 align-top",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingStatusLabel, { status: b.status }), b.disputeReason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "mt-1 flex items-center gap-1 text-[11px] font-medium text-red-700",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "size-3 shrink-0" }), " Спір"]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-4 py-3 align-top space-y-0.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: ["Вл: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: hostCiMark.cls,
												children: hostCiMark.label
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: ["Гість: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: guestCiMark.cls,
												children: guestCiMark.label
											})] })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-4 py-3 align-top space-y-0.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: ["Вл: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: hostStayMark.cls,
												children: hostStayMark.label
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: ["Гість: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: guestStayMark.cls,
												children: guestStayMark.label
											})] })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-4 py-3 align-top space-y-0.5",
											children: comm ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "font-semibold text-slate-950",
												children: [
													money(comm.commissionAmount),
													" (",
													comm.commissionPct,
													"%)"
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CommissionStatusLabel, { status: comm.status })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-slate-500",
												children: [
													"Не нараховано (",
													b.commissionPct ?? app.settings.commissionPct,
													"%)"
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-[11px] text-slate-400",
												children: ["Орієнт. ", money(b.commission)]
											})] })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-4 py-3 text-right align-top",
											onClick: (e) => e.stopPropagation(),
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-end gap-1",
												children: [
													needsReview && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
														type: "button",
														size: "sm",
														onClick: () => openResolvePanel(b),
														className: "h-8 rounded-lg bg-[#0F4C45] px-2.5 text-xs text-white",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scale, { className: "size-3.5" }), " Спір"]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
														type: "button",
														size: "sm",
														variant: "outline",
														onClick: () => setSelectedId(isSelected ? null : b.id),
														className: "h-8 rounded-lg bg-white px-2.5 text-xs",
														children: ["Деталі ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "size-3.5" })]
													}),
													confirmDeleteId === b.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
														type: "button",
														size: "sm",
														variant: "destructive",
														onClick: () => void handleDelete(b.id),
														className: "h-8 rounded-lg px-2 text-xs",
														children: "Так"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
														type: "button",
														size: "sm",
														variant: "ghost",
														onClick: () => setConfirmDeleteId(null),
														className: "h-8 rounded-lg px-2 text-xs",
														children: "Ні"
													})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
														type: "button",
														size: "sm",
														variant: "ghost",
														onClick: () => setConfirmDeleteId(b.id),
														className: "h-8 rounded-lg px-2 text-red-700 hover:bg-red-50",
														"aria-label": "Видалити бронювання",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-3.5" })
													})
												]
											})
										})
									]
								}, b.id);
							})
						})]
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "divide-y divide-slate-200/70 lg:hidden",
					children: filtered.map((b) => {
						const listing = app.listings.find((l) => l.id === b.listingId);
						const guest = app.users.find((u) => u.id === b.travelerId || b.travelerUid && u.uid === b.travelerUid);
						const host = app.users.find((u) => u.id === b.hostId || b.hostUid && u.uid === b.hostUid);
						const comm = commissionByBooking.get(b.id);
						const needsReview = b.status === "needs_review" || b.hostPaymentStatus === "disputed";
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: cn("space-y-2.5 p-4", selectedId === b.id && "bg-[#0F4C45]/[0.05]"),
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-1.5 text-xs text-slate-500",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingStatusLabel, { status: b.status }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "·" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono",
													children: b.id
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-0.5 truncate font-display text-sm font-semibold text-slate-950",
											children: listing?.title ?? "Об'єкт"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "shrink-0 font-display text-sm font-bold text-slate-950 tabular-nums",
										children: money(b.actualTotal ?? b.actualTotalAmount ?? b.total)
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-slate-600 tabular-nums",
									children: [
										"Вл: ",
										host?.name ?? "Власник",
										" · Гість: ",
										guest?.name ?? "Гість",
										" ·",
										" ",
										fmtRange(b.from, b.to)
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingCheckInAndStayBadges, {
									booking: b,
									viewerRole: "admin"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingStayPaymentSummary, {
									booking: b,
									viewerRole: "admin"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2 pt-1 text-xs",
									children: [comm ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-medium text-slate-800 tabular-nums",
										children: [
											"Комісія: ",
											money(comm.commissionAmount),
											" (",
											comm.commissionPct,
											"%) ·",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CommissionStatusLabel, { status: comm.status })
										]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-500",
										children: "Комісія: не нараховано"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5",
										children: [needsReview && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											size: "sm",
											onClick: () => openResolvePanel(b),
											className: "h-9 rounded-xl bg-[#0F4C45] text-white",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scale, { className: "size-3.5" }), " Врегулювати"]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "button",
											size: "sm",
											variant: "outline",
											onClick: () => setSelectedId(selectedId === b.id ? null : b.id),
											className: "h-9 rounded-xl bg-white",
											children: "Деталі"
										})]
									})]
								})
							]
						}, b.id);
					})
				})] })
			})
		]
	});
}
//#endregion
export { AdminBookingsPage, AdminListingsPage, AdminModerationPage };
