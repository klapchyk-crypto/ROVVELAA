import { i as __toESM } from "../_runtime.mjs";
import { Q as resolveEffectiveCommissionPct, V as isListingDeleted, W as money, f as HOST_PAYMENT_STATUS_LABELS } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Et as resolveBookingDispute, It as setBookingStatus, S as deleteListing, g as cn, nn as updateListingCommissionOverride, on as useApp, s as adminDeleteBooking, t as Button, tt as moderate } from "./store-Cla9U4rO.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-Cbwxi5mn~AdminAnalyticsAndPeople-BQEpM_Po~AdminInven~h6frbg68+[...].mjs";
import { t as Building2 } from "../_libs/lucide-react11.mjs";
import { t as Check } from "../_libs/lucide-react18.mjs";
import { t as ExternalLink } from "../_libs/lucide-react31.mjs";
import { t as EyeOff } from "../_libs/lucide-react32.mjs";
import { n as Percent, t as RotateCcw } from "../_libs/lucide-react51.mjs";
import { t as Scale } from "../_libs/lucide-react53.mjs";
import { t as Trash2 } from "../_libs/lucide-react59.mjs";
import { t as TriangleAlert } from "../_libs/lucide-react60.mjs";
import { t as Wrench } from "../_libs/lucide-react64.mjs";
import { t as X } from "../_libs/lucide-react65.mjs";
import { f as fmtRange, s as ListingStatusLabel, t as BookingStatusLabel } from "./primitives-Wi5UnNOl.mjs";
import { t as Input } from "./input-BYaGD_Ai.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/AdminInventoryAndBookings-D7uOzDRV.js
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
function AdminBookingsPage() {
	const app = useApp();
	const [filter, setFilter] = (0, import_react.useState)("all");
	const [query, setQuery] = (0, import_react.useState)("");
	const [confirmDeleteId, setConfirmDeleteId] = (0, import_react.useState)(null);
	const [resolvingId, setResolvingId] = (0, import_react.useState)(null);
	const [resOutcome, setResOutcome] = (0, import_react.useState)("completed");
	const [resTotal, setResTotal] = (0, import_react.useState)("");
	const [resAccrue, setResAccrue] = (0, import_react.useState)(true);
	const [resNote, setResNote] = (0, import_react.useState)("");
	const filtered = (0, import_react.useMemo)(() => {
		const q = query.trim().toLowerCase();
		return [...app.bookings].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")).filter((b) => {
			if (filter === "active" && ![
				"pending",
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
			if (q) {
				const listing = app.listings.find((l) => l.id === b.listingId);
				const guest = app.users.find((u) => u.id === b.travelerId || b.travelerUid && u.uid === b.travelerUid);
				const host = app.users.find((u) => u.id === b.hostId || b.hostUid && u.uid === b.hostUid);
				if (!`${b.id} ${listing?.title ?? ""} ${guest?.name ?? ""} ${host?.name ?? ""}`.toLowerCase().includes(q)) return false;
			}
			return true;
		});
	}, [
		app.bookings,
		app.listings,
		app.users,
		filter,
		query
	]);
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
				accrueCommission: resOutcome === "completed" ? resAccrue : false,
				...parsedTotal !== void 0 ? { adjustedTotal: parsedTotal } : {}
			});
			setResolvingId(null);
			setResNote("");
			toast.success("Спір врегульовано адміністратором");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося врегулювати спір");
		}
	};
	const handleDelete = async (id) => {
		try {
			await adminDeleteBooking(id, "Видалення помилкового запису адміністратором");
			setConfirmDeleteId(null);
			toast.success("Запис бронювання видалено");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося видалити запис");
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl",
				children: "Усі бронювання"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-1 text-sm text-slate-600 tabular-nums",
				children: [
					"Усього записів: ",
					app.bookings.length,
					" · Потребують перевірки:",
					" ",
					app.bookings.filter((b) => b.status === "needs_review").length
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
							id: "active",
							label: "Активні"
						},
						{
							id: "completed",
							label: "Завершені"
						},
						{
							id: "dispute",
							label: "Спори"
						},
						{
							id: "cancelled",
							label: "Скасовані"
						}
					].map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setFilter(t.id),
						className: cn("min-h-[36px] rounded-lg px-3.5 text-sm font-medium transition-colors", filter === t.id ? "bg-slate-950 text-white" : "text-slate-600 hover:text-slate-950"),
						children: t.label
					}, t.id))
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
					value: query,
					onChange: (e) => setQuery(e.target.value),
					placeholder: "Пошук за ID, об'єктом, гостем або власником…",
					className: "h-10 rounded-xl bg-white sm:w-72"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "divide-y divide-slate-200/70 overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs",
				children: filtered.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-10 text-center text-sm text-slate-500",
					children: "Бронювань не знайдено."
				}) : filtered.map((b) => {
					const listing = app.listings.find((l) => l.id === b.listingId);
					const guest = app.users.find((u) => u.id === b.travelerId || b.travelerUid && u.uid === b.travelerUid);
					const host = app.users.find((u) => u.id === b.hostId || b.hostUid && u.uid === b.hostUid);
					const canCancel = [
						"pending",
						"awaiting_payment",
						"confirmed",
						"checked_in"
					].includes(b.status);
					const needsReview = b.status === "needs_review" || b.hostPaymentStatus === "disputed";
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3 p-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 space-y-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2 text-xs text-slate-500",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingStatusLabel, { status: b.status }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "·" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono tabular-nums",
												children: b.id
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "·" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "tabular-nums",
												children: [
													"Комісія: ",
													money(b.commission),
													" (",
													b.commissionPct ?? app.settings.commissionPct,
													"%)"
												]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "truncate font-display text-base font-semibold text-slate-950",
										children: listing?.title ?? "Об'єкт"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-sm text-slate-600 tabular-nums",
										children: [
											"Гість: ",
											guest?.name ?? "Гість",
											" · Власник: ",
											host?.name ?? "Власник",
											" ·",
											" ",
											fmtRange(b.from, b.to),
											" · ",
											b.guests,
											" гост. ·",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold text-slate-950",
												children: money(b.actualTotalAmount ?? b.total)
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-slate-500",
										children: [
											"Підтвердження проживання — Гість:",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: b.travelerStayConfirmation ?? "pending" }),
											" · Власник:",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: b.hostStayConfirmation ?? "pending" }),
											b.hostPaymentStatus && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
												" ",
												"· Оплата на місці:",
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: HOST_PAYMENT_STATUS_LABELS[b.hostPaymentStatus] })
											] })
										]
									}),
									b.disputeReason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "flex items-center gap-1.5 text-xs font-medium text-red-700",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "size-3.5 shrink-0" }),
											" Спір: ",
											b.disputeReason
										]
									}),
									b.disputeResolution && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-emerald-700",
										children: ["Рішення адміністратора: ", b.disputeResolution]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2 sm:shrink-0",
								children: [
									needsReview && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										size: "sm",
										onClick: () => {
											if (resolvingId === b.id) setResolvingId(null);
											else {
												setResolvingId(b.id);
												setResOutcome("completed");
												setResTotal(String(b.actualTotalAmount ?? b.total));
												setResAccrue(true);
												setResNote("");
											}
										},
										className: "h-9 rounded-xl bg-[#0F4C45] text-white",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scale, { className: "size-3.5" }), " Врегулювати спір"]
									}),
									canCancel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										type: "button",
										size: "sm",
										variant: "outline",
										onClick: () => handleCancel(b.id),
										className: "h-9 rounded-xl bg-white",
										children: "Скасувати"
									}),
									confirmDeleteId === b.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "button",
											size: "sm",
											variant: "destructive",
											onClick: () => void handleDelete(b.id),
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
										onClick: () => setConfirmDeleteId(b.id),
										className: "h-9 rounded-xl text-red-700 hover:bg-red-50",
										"aria-label": "Видалити бронювання",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-4" })
									})
								]
							})]
						}), resolvingId === b.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/90 p-4 sm:grid-cols-2 lg:grid-cols-4",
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
										children: "Обґрунтування рішення (мін. 5 символів)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: resNote,
										onChange: (e) => setResNote(e.target.value),
										placeholder: "Опишіть підставу рішення за спором…",
										className: "h-9 rounded-lg bg-white"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2 sm:col-span-2 lg:col-span-4",
									children: [resOutcome === "completed" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex items-center gap-2 text-xs text-slate-700",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												checked: resAccrue,
												onChange: (e) => setResAccrue(e.target.checked),
												className: "size-4 accent-[#0F4C45]"
											}),
											"Нарахувати комісію платформи (",
											b.commissionPct ?? app.settings.commissionPct,
											"%)"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "ml-auto flex gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "button",
											size: "sm",
											onClick: () => handleSubmitDisputeResolution(b.id),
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
						})]
					}, b.id);
				})
			})
		]
	});
}
//#endregion
export { AdminBookingsPage, AdminListingsPage, AdminModerationPage };
