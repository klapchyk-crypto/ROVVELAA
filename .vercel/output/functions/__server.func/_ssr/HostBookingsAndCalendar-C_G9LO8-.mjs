import { i as __toESM } from "../_runtime.mjs";
import { H as money, J as priceForDate, U as nightsBetween, h as addDays, rt as toISODate, z as isListingDeleted } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { C as currentUser, Dt as rejectBooking, Ht as setBlockedDatesBatch, J as isHostOfRecord, Kt as setMinNights, Ut as setBookingStatus, Vt as setBasePrice, Y as isOwnerOfListing, Yt as setSeasonal, _ as cn, hn as useApp, in as toggleBlockedDate, ln as updateHostPaymentStatus, mn as upsertSeasonalPrice, nn as submitStayConfirmation, ot as markThreadRead, t as Button, ut as openBookingDispute, y as confirmBookingCheckIn, zt as sendThreadMessage } from "./store-CFgGLtEd.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-SzXI9OKl~AdminAnalyticsAndPeople-BnCr9yP-~AdminInven~lawfg8u6+[...].mjs";
import { n as Banknote, t as LockOpen } from "../_libs/lucide-react6.mjs";
import { t as Bell } from "../_libs/lucide-react11.mjs";
import { t as Calendar } from "../_libs/lucide-react16.mjs";
import { n as Check, t as ChevronRight } from "../_libs/lucide-react19.mjs";
import { t as ChevronLeft } from "../_libs/lucide-react21.mjs";
import { t as CircleCheck } from "../_libs/lucide-react23.mjs";
import { t as Clock } from "../_libs/lucide-react27.mjs";
import { t as DoorOpen } from "../_libs/lucide-react30.mjs";
import { t as Lock } from "../_libs/lucide-react42.mjs";
import { t as LogOut } from "../_libs/lucide-react43.mjs";
import { t as MessageSquare } from "../_libs/lucide-react48.mjs";
import { t as Send } from "../_libs/lucide-react56.mjs";
import { t as Trash2 } from "../_libs/lucide-react61.mjs";
import { t as TriangleAlert } from "../_libs/lucide-react62.mjs";
import { t as Wallet } from "../_libs/lucide-react65.mjs";
import { t as X } from "../_libs/lucide-react67.mjs";
import { _ as useBookingDeepLinkParam, g as fmtRange, i as BookingStayPaymentSummary, n as BookingLifecycleTimeline, o as CommissionStatusLabel, r as BookingStatusLabel, t as BookingCheckInAndStayBadges } from "./primitives-o1EzdnAK.mjs";
import { t as Input } from "./input-X91MQidS.mjs";
import { t as NotificationsView } from "./NotificationsView-CRRsZu56.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/HostBookingsAndCalendar-C_G9LO8-.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var WEEKDAYS = [
	"Пн",
	"Вт",
	"Ср",
	"Чт",
	"Пт",
	"Сб",
	"Нд"
];
function getMonthGrid(year, month) {
	const startOffset = (new Date(year, month, 1).getDay() + 6) % 7;
	const daysInMonth = new Date(year, month + 1, 0).getDate();
	const cells = [];
	for (let i = 0; i < startOffset; i += 1) cells.push(null);
	for (let d = 1; d <= daysInMonth; d += 1) cells.push(toISODate(new Date(year, month, d)));
	return cells;
}
function enumerateRangeDates(from, to) {
	if (!from || !to || from > to) return [];
	const count = nightsBetween(from, to);
	if (count > 366) return [];
	const dates = [];
	for (let i = 0; i <= count; i += 1) dates.push(addDays(from, i));
	return dates;
}
function HostCalendarPage() {
	const app = useApp();
	const me = currentUser(app);
	const myListings = (0, import_react.useMemo)(() => app.listings.filter((l) => !isListingDeleted(l) && isOwnerOfListing(l, me)), [app.listings, me]);
	const [selectedListingId, setSelectedListingId] = (0, import_react.useState)(myListings[0]?.id ?? "");
	const activeListing = myListings.find((l) => l.id === selectedListingId) ?? myListings[0] ?? null;
	const nowDate = /* @__PURE__ */ new Date();
	const [year, setYear] = (0, import_react.useState)(nowDate.getFullYear());
	const [month, setMonth] = (0, import_react.useState)(nowDate.getMonth());
	const [priceInput, setPriceInput] = (0, import_react.useState)(String(activeListing?.price ?? ""));
	const [minNightsInput, setMinNightsInput] = (0, import_react.useState)(String(activeListing?.minNights ?? 1));
	const [blockFrom, setBlockFrom] = (0, import_react.useState)("");
	const [blockTo, setBlockTo] = (0, import_react.useState)("");
	const [blockReason, setBlockReason] = (0, import_react.useState)("");
	const [seasonFrom, setSeasonFrom] = (0, import_react.useState)("");
	const [seasonTo, setSeasonTo] = (0, import_react.useState)("");
	const [seasonPrice, setSeasonPrice] = (0, import_react.useState)("");
	const [seasonLabel, setSeasonLabel] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		if (!activeListing) return;
		setSelectedListingId(activeListing.id);
		setPriceInput(String(activeListing.price));
		setMinNightsInput(String(activeListing.minNights ?? 1));
	}, [activeListing]);
	const bookedDates = (0, import_react.useMemo)(() => {
		const set = /* @__PURE__ */ new Set();
		if (!activeListing) return set;
		for (const b of app.bookings) {
			if (b.isTest || b.listingId !== activeListing.id) continue;
			if (![
				"confirmed",
				"checked_in",
				"awaiting_stay_confirmation"
			].includes(b.status)) continue;
			for (let i = 0; i < b.nights; i += 1) set.add(addDays(b.from, i));
		}
		return set;
	}, [app.bookings, activeListing]);
	const blockedSet = (0, import_react.useMemo)(() => new Set(activeListing?.blockedDates ?? []), [activeListing?.blockedDates]);
	const grid = (0, import_react.useMemo)(() => getMonthGrid(year, month), [year, month]);
	const monthLabel = new Intl.DateTimeFormat("uk-UA", {
		month: "long",
		year: "numeric"
	}).format(new Date(year, month, 1));
	const prevMonth = () => {
		if (month === 0) {
			setMonth(11);
			setYear((y) => y - 1);
		} else setMonth((m) => m - 1);
	};
	const nextMonth = () => {
		if (month === 11) {
			setMonth(0);
			setYear((y) => y + 1);
		} else setMonth((m) => m + 1);
	};
	const handleToggleDay = (iso) => {
		if (!activeListing) return;
		if (bookedDates.has(iso)) {
			toast.info("На цю дату вже є підтверджене бронювання");
			return;
		}
		try {
			toggleBlockedDate(activeListing.id, iso);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося змінити доступність");
		}
	};
	const handleBatchAvailability = (action) => {
		if (!activeListing) return;
		const dates = enumerateRangeDates(blockFrom, blockTo);
		if (dates.length === 0) {
			toast.error("Вкажіть коректний період дат (початок ≤ кінець)");
			return;
		}
		try {
			const res = setBlockedDatesBatch(activeListing.id, dates, action, blockReason.trim());
			if (res.skippedBooked.length > 0) toast.info(`${action === "block" ? "Закрито" : "Відкрито"} дат: ${res.changed.length}. Пропущено зайнятих бронюваннями: ${res.skippedBooked.length}`);
			else toast.success(`${action === "block" ? "Закрито" : "Відкрито"} ${res.changed.length} дн. у календарі`);
			setBlockReason("");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося оновити період");
		}
	};
	const handleSavePricing = (e) => {
		e.preventDefault();
		if (!activeListing) return;
		const price = Math.round(Number(priceInput));
		const minN = Math.max(1, Math.round(Number(minNightsInput) || 1));
		if (!Number.isFinite(price) || price <= 0) {
			toast.error("Вкажіть коректну ціну за ніч");
			return;
		}
		try {
			setBasePrice(activeListing.id, price);
			setMinNights(activeListing.id, minN);
			toast.success("Базову ціну та мін. термін оновлено");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося зберегти ціну");
		}
	};
	const handleAddSeason = (e) => {
		e.preventDefault();
		if (!activeListing) return;
		const price = Math.round(Number(seasonPrice));
		if (!seasonFrom || !seasonTo || seasonFrom > seasonTo || !Number.isFinite(price) || price <= 0) {
			toast.error("Вкажіть коректний період дат та сезонну ціну");
			return;
		}
		try {
			upsertSeasonalPrice(activeListing.id, {
				from: seasonFrom,
				to: seasonTo,
				price,
				...seasonLabel.trim() ? { label: seasonLabel.trim() } : {}
			});
			setSeasonFrom("");
			setSeasonTo("");
			setSeasonPrice("");
			setSeasonLabel("");
			toast.success("Сезонну ціну збережено");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося додати сезонну ціну");
		}
	};
	const handleDeleteSeason = (ruleId) => {
		if (!activeListing) return;
		try {
			setSeasonal(activeListing.id, activeListing.seasonal.filter((sp) => sp.id !== ruleId));
			toast.success("Сезонне правило видалено");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося видалити правило");
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full min-w-0 max-w-full space-y-6",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl",
					children: "Календар і ціни"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-sm text-neutral-600",
					children: "Натискайте на дні для швидкого блокування або закривайте періоди з сезонними цінами."
				})]
			}), myListings.length > 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
				value: activeListing?.id ?? "",
				onChange: (e) => setSelectedListingId(e.target.value),
				"aria-label": "Обрати об'єкт",
				className: "h-11 w-full max-w-full rounded-xl border border-neutral-300 bg-white px-3.5 text-sm font-medium text-neutral-900 sm:w-auto",
				children: myListings.map((l) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
					value: l.id,
					children: [
						l.title,
						" (",
						l.city,
						")"
					]
				}, l.id))
			}) : activeListing ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "max-w-full truncate rounded-xl border border-neutral-200/80 bg-white/85 px-4 py-2 text-sm font-semibold text-neutral-900",
				children: [
					activeListing.title,
					" · ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-normal text-neutral-500",
						children: activeListing.city
					})
				]
			}) : null]
		}), !activeListing ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "glass-sheet rounded-3xl p-10 text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "mx-auto size-10 text-[#0F4C45]" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mt-4 font-display text-lg font-semibold text-neutral-950",
					children: "Спершу додайте об'єкт житла"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-sm text-neutral-600",
					children: "Після створення об'єкта тут з'явиться інтерактивний календар доступності та цін."
				})
			]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid w-full min-w-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "w-full min-w-0 space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					"data-testid": "host-calendar-card",
					className: "mx-auto w-full min-w-0 rounded-3xl border border-white/80 bg-white/85 p-3.5 shadow-xs backdrop-blur-md sm:p-6",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mb-4 flex items-center justify-between gap-2 sm:mb-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "min-w-0 truncate font-display text-lg font-semibold capitalize text-neutral-950",
								children: monthLabel
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex shrink-0 items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									size: "icon",
									variant: "outline",
									onClick: prevMonth,
									className: "size-9 rounded-xl bg-white",
									"aria-label": "Попередній місяць",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "size-4" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									size: "icon",
									variant: "outline",
									onClick: nextMonth,
									className: "size-9 rounded-xl bg-white",
									"aria-label": "Наступний місяць",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "size-4" })
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mx-auto grid w-full grid-cols-7 gap-1 text-center text-xs font-medium text-neutral-500 sm:gap-1.5",
							children: WEEKDAYS.map((w) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "min-w-0 py-1",
								children: w
							}, w))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							"data-testid": "host-calendar-grid",
							className: "mx-auto mt-1 grid w-full grid-cols-7 gap-1 sm:gap-1.5",
							children: grid.map((iso, idx) => {
								if (!iso) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "min-w-0" }, `empty-${idx}`);
								const dayNum = Number(iso.slice(-2));
								const isBooked = bookedDates.has(iso);
								const isBlocked = blockedSet.has(iso);
								const dayPrice = priceForDate(activeListing, iso);
								const isCustomPrice = dayPrice !== activeListing.price;
								const blockNote = activeListing.blockedReasons?.[iso];
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => handleToggleDay(iso),
									title: isBooked ? "Заброньовано гостем" : isBlocked ? blockNote || "Закрито власником" : `Вільно · ${money(dayPrice)}`,
									className: cn("flex min-h-[48px] w-full min-w-0 flex-col items-center justify-center overflow-hidden rounded-xl border px-0.5 py-1 text-xs transition-all tabular-nums sm:min-h-[56px] sm:px-1", isBooked ? "border-emerald-300 bg-emerald-100/90 text-emerald-950" : isBlocked ? "border-neutral-300 bg-neutral-200/85 text-neutral-500" : isCustomPrice ? "border-amber-300 bg-amber-50/75 text-neutral-950 hover:border-[#0F4C45]" : "border-neutral-200/80 bg-white text-neutral-900 hover:border-[#0F4C45] hover:bg-[#0F4C45]/5"),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: cn("font-semibold leading-none", isBlocked && "line-through"),
										children: dayNum
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mt-1 max-w-full truncate text-[9px] leading-none opacity-80 sm:text-[10px]",
										children: isBooked ? "Бронь" : isBlocked ? "Закр." : `${dayPrice}₴`
									})]
								}, iso);
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-5 flex flex-wrap items-center gap-4 border-t border-neutral-200/70 pt-4 text-xs text-neutral-600",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "size-3 rounded-sm border border-neutral-300 bg-white" }), " Вільно"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "size-3 rounded-sm bg-emerald-200" }), " Заброньовано"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "size-3 rounded-sm bg-neutral-300" }), " Закрито"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "size-3 rounded-sm border border-amber-300 bg-amber-100" }),
										" ",
										"Сезонна ціна"
									]
								})
							]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full min-w-0 space-y-3 rounded-3xl border border-white/80 bg-white/85 p-4 shadow-xs sm:p-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "font-display text-base font-semibold text-neutral-950",
							children: "Масове закриття або відкриття періоду"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-2.5 sm:grid-cols-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "date",
									value: blockFrom,
									onChange: (e) => setBlockFrom(e.target.value),
									"aria-label": "Початок періоду",
									className: "h-10 w-full min-w-0 rounded-xl bg-white"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "date",
									value: blockTo,
									onChange: (e) => setBlockTo(e.target.value),
									"aria-label": "Кінець періоду",
									className: "h-10 w-full min-w-0 rounded-xl bg-white"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									value: blockReason,
									onChange: (e) => setBlockReason(e.target.value),
									placeholder: "Причина (напр. ремонт)",
									className: "h-10 w-full min-w-0 rounded-xl bg-white"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "button",
								size: "sm",
								onClick: () => handleBatchAvailability("block"),
								className: "h-9 rounded-xl bg-neutral-950 text-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "size-3.5" }), " Закрити період"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "button",
								size: "sm",
								variant: "outline",
								onClick: () => handleBatchAvailability("unblock"),
								className: "h-9 rounded-xl bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LockOpen, { className: "size-3.5" }), " Відкрити період"]
							})]
						})
					]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "w-full min-w-0 space-y-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSavePricing,
					className: "space-y-4 rounded-3xl border border-white/80 bg-white/85 p-4 shadow-xs sm:p-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "font-display text-base font-semibold text-neutral-950",
							children: "Базовий тариф"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block space-y-1 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-medium text-neutral-700",
								children: "Ціна за ніч (UAH)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								type: "number",
								min: 1,
								value: priceInput,
								onChange: (e) => setPriceInput(e.target.value),
								className: "h-11 rounded-xl bg-white tabular-nums"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block space-y-1 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-medium text-neutral-700",
								children: "Мінімум ночей"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								type: "number",
								min: 1,
								max: 90,
								value: minNightsInput,
								onChange: (e) => setMinNightsInput(e.target.value),
								className: "h-11 rounded-xl bg-white tabular-nums"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							className: "h-10 w-full rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]",
							children: "Зберегти тариф"
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleAddSeason,
					className: "space-y-3 rounded-3xl border border-white/80 bg-white/85 p-4 shadow-xs sm:p-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "font-display text-base font-semibold text-neutral-950",
							children: "Сезонна або святкова ціна"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-2 sm:grid-cols-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								type: "date",
								value: seasonFrom,
								onChange: (e) => setSeasonFrom(e.target.value),
								className: "h-10 w-full min-w-0 rounded-xl bg-white"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								type: "date",
								value: seasonTo,
								onChange: (e) => setSeasonTo(e.target.value),
								className: "h-10 w-full min-w-0 rounded-xl bg-white"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "number",
							min: 1,
							value: seasonPrice,
							onChange: (e) => setSeasonPrice(e.target.value),
							placeholder: "Ціна за ніч (UAH)",
							className: "h-10 rounded-xl bg-white tabular-nums"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							value: seasonLabel,
							onChange: (e) => setSeasonLabel(e.target.value),
							placeholder: "Назва (напр. Святковий сезон)",
							className: "h-10 rounded-xl bg-white"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							variant: "outline",
							className: "h-10 w-full rounded-xl bg-white",
							children: "Додати сезонну ціну"
						}),
						activeListing.seasonal.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-1.5 border-t border-neutral-200/70 pt-3",
							children: activeListing.seasonal.map((sp) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2 rounded-xl bg-neutral-50 px-3 py-2 text-xs tabular-nums",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "min-w-0",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "truncate font-medium text-neutral-900",
										children: [sp.label ? `${sp.label} · ` : "", fmtRange(sp.from, sp.to)]
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex shrink-0 items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-neutral-950",
										children: money(sp.price)
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => handleDeleteSeason(sp.id),
										"aria-label": "Видалити сезонну ціну",
										className: "text-neutral-400 transition-colors hover:text-red-600",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-3.5" })
									})]
								})]
							}, sp.id))
						})
					]
				})]
			})]
		})]
	});
}
function HostPricingPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HostCalendarPage, {});
}
function HostBookingsPage({ defaultSection = "bookings" }) {
	const app = useApp();
	const me = currentUser(app);
	const deepLinkBookingId = useBookingDeepLinkParam();
	const [section, setSection] = (0, import_react.useState)(defaultSection);
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("all");
	const [rejectingId, setRejectingId] = (0, import_react.useState)(null);
	const [rejectReason, setRejectReason] = (0, import_react.useState)("");
	const [disputeBookingId, setDisputeBookingId] = (0, import_react.useState)(null);
	const [disputeText, setDisputeText] = (0, import_react.useState)("");
	const [earlyCheckoutId, setEarlyCheckoutId] = (0, import_react.useState)(null);
	const [earlyNights, setEarlyNights] = (0, import_react.useState)("1");
	const [earlyNote, setEarlyNote] = (0, import_react.useState)("");
	const cardRefs = (0, import_react.useRef)({});
	(0, import_react.useEffect)(() => {
		setSection(defaultSection);
	}, [defaultSection]);
	const myBookings = (0, import_react.useMemo)(() => app.bookings.filter((b) => !b.isTest && isHostOfRecord(b, me)).sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")), [app.bookings, me]);
	(0, import_react.useEffect)(() => {
		if (!deepLinkBookingId) return;
		if (myBookings.some((b) => b.id === deepLinkBookingId)) {
			setSection("bookings");
			setStatusFilter("all");
			const el = cardRefs.current[deepLinkBookingId];
			if (el && typeof el.scrollIntoView === "function") el.scrollIntoView({
				behavior: "smooth",
				block: "center"
			});
		}
	}, [deepLinkBookingId, myBookings]);
	const commissionByBooking = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const c of app.commissionEntries ?? []) if (!c.isTest) map.set(c.bookingId, c);
		return map;
	}, [app.commissionEntries]);
	const counts = (0, import_react.useMemo)(() => ({
		all: myBookings.length,
		pending: myBookings.filter((b) => b.status === "pending").length,
		active: myBookings.filter((b) => [
			"confirmed",
			"checked_in",
			"awaiting_stay_confirmation"
		].includes(b.status)).length,
		completed: myBookings.filter((b) => b.status === "completed" || b.status === "early_checkout").length,
		dispute: myBookings.filter((b) => b.status === "needs_review" || b.hostPaymentStatus === "disputed").length,
		cancelled: myBookings.filter((b) => [
			"cancelled",
			"rejected",
			"no_show"
		].includes(b.status)).length
	}), [myBookings]);
	const shownBookings = (0, import_react.useMemo)(() => myBookings.filter((b) => {
		if (statusFilter === "pending") return b.status === "pending";
		if (statusFilter === "active") return [
			"confirmed",
			"checked_in",
			"awaiting_stay_confirmation"
		].includes(b.status);
		if (statusFilter === "completed") return b.status === "completed" || b.status === "early_checkout";
		if (statusFilter === "dispute") return b.status === "needs_review" || b.hostPaymentStatus === "disputed";
		if (statusFilter === "cancelled") return [
			"cancelled",
			"rejected",
			"no_show"
		].includes(b.status);
		return true;
	}), [myBookings, statusFilter]);
	const myThreads = (0, import_react.useMemo)(() => {
		if (!me) return [];
		return app.threads.filter((t) => t.hostId === me.id || me.uid && t.hostUid === me.uid).sort((a, b) => (b.messages.at(-1)?.at ?? "").localeCompare(a.messages.at(-1)?.at ?? ""));
	}, [app.threads, me]);
	const [selectedThreadId, setSelectedThreadId] = (0, import_react.useState)(null);
	const [replyDraft, setReplyDraft] = (0, import_react.useState)("");
	const activeThread = myThreads.find((t) => t.id === selectedThreadId) ?? myThreads[0] ?? null;
	const handleConfirm = (id) => {
		try {
			setBookingStatus(id, "confirmed");
			toast.success("Заявку на бронювання підтверджено");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося підтвердити");
		}
	};
	const handleReject = (id) => {
		try {
			rejectBooking(id, rejectReason.trim() || "Обрані дати недоступні");
			setRejectingId(null);
			setRejectReason("");
			toast.success("Запит відхилено");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося відхилити");
		}
	};
	const handleConfirmCheckIn = (id) => {
		try {
			const res = confirmBookingCheckIn(id, "host", "confirmed");
			if (res.idempotent) toast.info("Заселення вже підтверджено з вашого боку");
			else if (res.mutualConfirmed) toast.success("Взаємне заселення зафіксовано обома сторонами");
			else toast.success("Заселення підтверджено · гостю надіслано нагадування");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося підтвердити заселення");
		}
	};
	const handleConfirmOnSitePayment = (id) => {
		try {
			updateHostPaymentStatus(id, "owner_confirmed", "Власник підтвердив отримання оплати на місці");
			toast.success("Отримання прямої оплати зафіксовано");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося оновити статус оплати");
		}
	};
	const handleStayOutcome = (id, outcome) => {
		try {
			const res = submitStayConfirmation(id, "host", outcome);
			if (outcome === "no_show") toast.success("Зафіксовано незаїзд гостя — комісію не нараховано");
			else if (res.status === "completed") toast.success("Проживання взаємно підтверджено · комісію нараховано");
			else toast.success("Ви підтвердили проживання · очікуємо підтвердження гостя");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося оновити статус проживання");
		}
	};
	const handleEarlyCheckout = (id, maxNights) => {
		const n = Math.max(1, Math.min(maxNights, Math.round(Number(earlyNights) || 1)));
		try {
			submitStayConfirmation(id, "host", "early_checkout", {
				actualNights: n,
				note: earlyNote.trim() || `Достроковий виїзд після ${n} ноч.`
			});
			setEarlyCheckoutId(null);
			setEarlyNote("");
			toast.success("Зафіксовано достроковий виїзд — передано на перевірку адміністратору");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося зафіксувати достроковий виїзд");
		}
	};
	const handleOpenDispute = (id) => {
		if (disputeText.trim().length < 5) {
			toast.error("Опишіть проблему (щонайменше 5 символів)");
			return;
		}
		try {
			openBookingDispute(id, "stay", disputeText.trim());
			setDisputeBookingId(null);
			setDisputeText("");
			toast.success("Спір передано адміністратору ROVVELA на перевірку");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося відкрити спір");
		}
	};
	const handleSendMessage = () => {
		if (!activeThread || !replyDraft.trim()) return;
		try {
			sendThreadMessage(activeThread.id, replyDraft.trim(), "host");
			setReplyDraft("");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося надіслати");
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl",
				children: section === "bookings" ? "Бронювання та заселення" : section === "messages" ? "Повідомлення гостей" : "Сповіщення"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-1 text-sm text-neutral-600 tabular-nums",
				children: [
					"Усього бронювань: ",
					myBookings.length,
					" · Активних: ",
					counts.active,
					" · Чати:",
					" ",
					myThreads.length
				]
			})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "inline-flex rounded-xl border border-neutral-200/80 bg-white/75 p-1",
				children: [
					{
						id: "bookings",
						label: "Бронювання",
						icon: Calendar
					},
					{
						id: "messages",
						label: "Чати",
						icon: MessageSquare
					},
					{
						id: "notifications",
						label: "Сповіщення",
						icon: Bell
					}
				].map((item) => {
					const Icon = item.icon;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setSection(item.id),
						className: cn("inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium transition-all", section === item.id ? "bg-neutral-950 text-white" : "text-neutral-600 hover:text-neutral-950"),
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-4" }),
							" ",
							item.label
						]
					}, item.id);
				})
			})]
		}), section === "notifications" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotificationsView, { role: "host" }) : section === "messages" ? myThreads.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "glass-sheet rounded-3xl p-10 text-center",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, { className: "mx-auto size-10 text-[#0F4C45]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "mt-4 font-display text-lg font-semibold text-neutral-950",
				children: "Повідомлень поки немає"
			})]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-4 overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs md:grid-cols-[260px_1fr]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
				className: "divide-y divide-neutral-200/70 border-b border-neutral-200/70 md:border-r md:border-b-0",
				children: myThreads.map((t) => {
					const guest = app.users.find((u) => u.id === t.travelerId || t.travelerUid && u.uid === t.travelerUid);
					const listing = app.listings.find((l) => l.id === t.listingId);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => {
							setSelectedThreadId(t.id);
							markThreadRead(t.id);
						},
						className: cn("w-full p-4 text-left transition-colors", activeThread?.id === t.id ? "bg-[#0F4C45]/8" : "hover:bg-neutral-50"),
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-sm font-semibold text-neutral-950",
								children: guest?.name ?? "Гість"
							}),
							listing && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-[11px] text-[#0F4C45]",
								children: listing.title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 truncate text-xs text-neutral-500",
								children: t.messages.at(-1)?.text ?? "Немає повідомлень"
							})
						]
					}, t.id);
				})
			}), activeThread && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex min-h-[360px] flex-col",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex-1 space-y-3 overflow-y-auto p-5",
					children: activeThread.messages.map((m, idx) => {
						const mine = m.from === "host";
						return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: cn("flex", mine ? "justify-end" : "justify-start"),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: cn("max-w-[80%] rounded-2xl px-4 py-2.5 text-sm", mine ? "bg-[#0F4C45] text-white" : "bg-neutral-100 text-neutral-900"),
								children: m.text
							})
						}, `${m.at}-${idx}`);
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex gap-2 border-t border-neutral-200/70 p-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						value: replyDraft,
						onChange: (e) => setReplyDraft(e.target.value),
						onKeyDown: (e) => {
							if (e.key === "Enter" && !e.shiftKey) {
								e.preventDefault();
								handleSendMessage();
							}
						},
						placeholder: "Відповісти гостю…",
						className: "h-11 rounded-xl bg-white"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						onClick: handleSendMessage,
						disabled: !replyDraft.trim(),
						className: "h-11 rounded-xl bg-[#0F4C45] px-4 text-white",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "size-4" })
					})]
				})]
			})]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "inline-flex flex-wrap rounded-xl border border-neutral-200/80 bg-white/75 p-1",
				children: [
					{
						id: "all",
						label: "Усі",
						count: counts.all
					},
					{
						id: "pending",
						label: "Очікують",
						count: counts.pending
					},
					{
						id: "active",
						label: "Заселення / активні",
						count: counts.active
					},
					{
						id: "completed",
						label: "Завершені",
						count: counts.completed
					},
					{
						id: "dispute",
						label: "Спори",
						count: counts.dispute
					},
					{
						id: "cancelled",
						label: "Скасовані",
						count: counts.cancelled
					}
				].map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setStatusFilter(f.id),
					className: cn("inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium transition-colors", statusFilter === f.id ? "bg-neutral-950 text-white" : "text-neutral-600 hover:text-neutral-950"),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: f.label }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "tabular-nums text-xs opacity-75",
						children: f.count
					})]
				}, f.id))
			}), shownBookings.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "glass-sheet rounded-3xl p-10 text-center",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-lg font-semibold text-neutral-950",
					children: "Бронювань у цьому фільтрі немає"
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "divide-y divide-neutral-200/80 overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs backdrop-blur-md",
				children: shownBookings.map((b) => {
					const listing = app.listings.find((l) => l.id === b.listingId);
					const guest = app.users.find((u) => u.id === b.travelerId || b.travelerUid && u.uid === b.travelerUid);
					const commissionEntry = commissionByBooking.get(b.id);
					const isHighlighted = deepLinkBookingId === b.id;
					const isLiveStay = [
						"confirmed",
						"checked_in",
						"awaiting_stay_confirmation"
					].includes(b.status);
					const hostCheckIn = b.hostCheckInStatus ?? "pending";
					const guestCheckIn = b.travelerCheckInStatus ?? "pending";
					const canConfirmCheckIn = isLiveStay && hostCheckIn !== "confirmed";
					const canMarkPaid = isLiveStay && b.hostPaymentStatus !== "owner_confirmed";
					const canConfirmStay = isLiveStay && b.hostStayConfirmation !== "confirmed";
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						ref: (el) => {
							cardRefs.current[b.id] = el;
						},
						"data-testid": `host-booking-card-${b.id}`,
						className: cn("space-y-3.5 p-5 transition-colors", isHighlighted && "bg-[#0F4C45]/[0.04] ring-2 ring-inset ring-[#0F4C45]"),
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 space-y-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-neutral-500",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingStatusLabel, { status: b.status }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													"aria-hidden": "true",
													children: "·"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono tabular-nums",
													children: b.id
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													"aria-hidden": "true",
													children: "·"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "tabular-nums",
													children: [
														"Орієнт. комісія ",
														money(b.commission),
														" (",
														b.commissionPct ?? app.settings.commissionPct,
														"%)"
													]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "truncate font-display text-base font-semibold text-neutral-950",
											children: listing?.title ?? "Об'єкт"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-sm text-neutral-600 tabular-nums",
											children: [
												guest?.name ?? "Гість",
												guest?.phone ? ` (${guest.phone})` : "",
												" · ",
												fmtRange(b.from, b.to),
												" ·",
												" ",
												b.nights,
												" ноч. · ",
												b.guests,
												" гост. ·",
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-semibold text-neutral-950",
													children: money(b.total)
												})
											]
										}),
										b.status === "pending" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "inline-flex items-center gap-1.5 text-xs font-medium text-amber-800",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "size-3.5 shrink-0" }), " Нова заявка очікує вашого підтвердження або відхилення."]
										}),
										isLiveStay && hostCheckIn === "confirmed" && guestCheckIn !== "confirmed" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "inline-flex items-center gap-1.5 text-xs font-medium text-amber-800",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "size-3.5 shrink-0" }), " Ви підтвердили заселення · очікуємо підтвердження гостя (комісія ще не нараховується)."]
										}),
										isLiveStay && hostCheckIn !== "confirmed" && guestCheckIn === "confirmed" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "inline-flex items-center gap-1.5 text-xs font-medium text-[#0F4C45]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DoorOpen, { className: "size-3.5 shrink-0" }), " Гість вже підтвердив заселення — натисніть «Підтвердити заселення», щоб зафіксувати заїзд."]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingCheckInAndStayBadges, {
											booking: b,
											viewerRole: "host"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingStayPaymentSummary, {
											booking: b,
											viewerRole: "host"
										}),
										commissionEntry && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-2 pt-1 text-xs",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1.5 rounded-lg border border-emerald-200/80 bg-emerald-50/75 px-2.5 py-1 text-emerald-950 tabular-nums",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, { className: "size-3.5 text-[#0F4C45]" }),
													"Нарахована комісія:",
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: money(commissionEntry.commissionAmount) }),
													" (",
													commissionEntry.commissionPct,
													"%) ·",
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CommissionStatusLabel, { status: commissionEntry.status })
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
												to: "/host/commissions",
												search: { booking: b.id },
												className: "inline-flex items-center gap-1 font-semibold text-[#0F4C45] hover:underline",
												children: "Перейти у взаєморозрахунки →"
											})]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2 lg:max-w-[420px] lg:shrink-0 lg:justify-end",
									children: [
										b.status === "pending" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											size: "sm",
											"data-testid": `host-approve-btn-${b.id}`,
											onClick: () => handleConfirm(b.id),
											className: "min-h-[44px] rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-4" }), " Підтвердити заявку"]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											size: "sm",
											variant: "outline",
											onClick: () => setRejectingId(b.id),
											className: "min-h-[44px] rounded-xl border-red-200 px-4 text-red-700 hover:bg-red-50",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" }), " Відхилити"]
										})] }),
										canConfirmCheckIn && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											size: "sm",
											"data-testid": `host-confirm-checkin-btn-${b.id}`,
											onClick: () => handleConfirmCheckIn(b.id),
											className: "min-h-[44px] rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DoorOpen, { className: "size-4" }), " Підтвердити заселення"]
										}),
										canMarkPaid && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											size: "sm",
											variant: "outline",
											onClick: () => handleConfirmOnSitePayment(b.id),
											className: "min-h-[44px] rounded-xl bg-white px-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Banknote, { className: "size-4" }), " Оплату отримано"]
										}),
										canConfirmStay && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											size: "sm",
											variant: canConfirmCheckIn ? "outline" : "default",
											"data-testid": `host-confirm-stay-btn-${b.id}`,
											onClick: () => handleStayOutcome(b.id, "confirmed"),
											className: cn("min-h-[44px] rounded-xl px-4", canConfirmCheckIn ? "border-[#0F4C45]/30 bg-white text-[#0F4C45] hover:bg-[#0F4C45]/5" : "bg-[#0F4C45] text-white hover:bg-[#0B3B35]"),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-4" }), " Підтвердити проживання"]
										}),
										isLiveStay && b.nights > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											size: "sm",
											variant: "ghost",
											onClick: () => {
												setDisputeBookingId(null);
												setEarlyCheckoutId(earlyCheckoutId === b.id ? null : b.id);
												setEarlyNights(String(Math.max(1, b.nights - 1)));
												setEarlyNote("");
											},
											className: "min-h-[44px] rounded-xl text-neutral-700 hover:bg-neutral-100",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "size-4" }), " Достроковий виїзд"]
										}),
										isLiveStay && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											size: "sm",
											variant: "ghost",
											onClick: () => {
												setEarlyCheckoutId(null);
												setDisputeBookingId(disputeBookingId === b.id ? null : b.id);
											},
											className: "min-h-[44px] rounded-xl text-amber-800 hover:bg-amber-50",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "size-4" }), " Проблема / Спір"]
										})
									]
								})]
							}),
							rejectingId === b.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-2 rounded-2xl bg-red-50/70 p-3 sm:flex-row",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									value: rejectReason,
									onChange: (e) => setRejectReason(e.target.value),
									placeholder: "Причина відхилення",
									className: "h-11 rounded-xl bg-white"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										type: "button",
										size: "sm",
										variant: "destructive",
										onClick: () => handleReject(b.id),
										className: "min-h-[44px] rounded-xl",
										children: "Відхилити"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										type: "button",
										size: "sm",
										variant: "ghost",
										onClick: () => setRejectingId(null),
										className: "min-h-[44px] rounded-xl",
										children: "Скасувати"
									})]
								})]
							}),
							earlyCheckoutId === b.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid gap-2.5 rounded-2xl border border-neutral-200 bg-neutral-50/90 p-3.5 sm:grid-cols-[140px_1fr_auto]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "number",
										min: 1,
										max: b.nights,
										value: earlyNights,
										onChange: (e) => setEarlyNights(e.target.value),
										"aria-label": "Фактична кількість ночей",
										className: "h-11 rounded-xl bg-white tabular-nums"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: earlyNote,
										onChange: (e) => setEarlyNote(e.target.value),
										placeholder: "Коментар щодо дострокового виїзду…",
										className: "h-11 rounded-xl bg-white"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "button",
											size: "sm",
											onClick: () => handleEarlyCheckout(b.id, b.nights),
											className: "min-h-[44px] rounded-xl bg-neutral-950 text-white",
											children: "Зафіксувати"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "button",
											size: "sm",
											variant: "ghost",
											onClick: () => setEarlyCheckoutId(null),
											className: "min-h-[44px] rounded-xl",
											children: "Скасувати"
										})]
									})
								]
							}),
							disputeBookingId === b.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-2 rounded-2xl bg-amber-50/80 p-3 sm:flex-row",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									value: disputeText,
									onChange: (e) => setDisputeText(e.target.value),
									placeholder: "Опишіть ситуацію (незаїзд, несплата або спір)…",
									className: "h-11 rounded-xl bg-white"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										type: "button",
										size: "sm",
										onClick: () => handleOpenDispute(b.id),
										className: "min-h-[44px] rounded-xl bg-amber-700 text-white",
										children: "Надіслати адміністратору"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										type: "button",
										size: "sm",
										variant: "outline",
										onClick: () => {
											handleStayOutcome(b.id, "no_show");
											setDisputeBookingId(null);
										},
										className: "min-h-[44px] rounded-xl bg-white",
										children: "Позначити «Незаїзд»"
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingLifecycleTimeline, {
								booking: b,
								defaultOpen: isHighlighted
							})
						]
					}, b.id);
				})
			})]
		})]
	});
}
function HostRequestsPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HostBookingsPage, { defaultSection: "bookings" });
}
function HostGuestsPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HostBookingsPage, { defaultSection: "bookings" });
}
function HostMessagesPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HostBookingsPage, { defaultSection: "messages" });
}
//#endregion
export { HostBookingsPage, HostCalendarPage, HostGuestsPage, HostMessagesPage, HostPricingPage, HostRequestsPage };
