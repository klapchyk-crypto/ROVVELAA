import { i as __toESM } from "../_runtime.mjs";
import { G as isListingDeleted, X as money, Z as nightsBetween, ft as toISODate, g as addDays, mt as validateIcalFeedUrl, rt as priceForDate } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { C as currentUser, Dt as rejectBooking, Ht as setBlockedDatesBatch, Kt as setMinNights, Nt as rotateListingIcalToken, T as deleteListingIcalFeed, Ut as setBookingStatus, Vt as setBasePrice, X as isHostOfRecord, Yt as setSeasonal, Z as isOwnerOfListing, _ as cn, _n as useApp, a as addListingIcalFeed, an as toggleBlockedDate, gn as upsertSeasonalPrice, in as syncListingIcalFeed, pn as updateListingIcalFeed, st as markThreadRead, t as Button, un as updateHostPaymentStatus, y as confirmOwnerStayOutcome, z as getOrCreateListingIcalToken, zt as sendThreadMessage } from "./store-Dq-N5U6i.mjs";
import { t as Bell } from "../_libs/lucide-react10.mjs";
import { t as Calendar } from "../_libs/lucide-react15.mjs";
import { t as Check } from "../_libs/lucide-react18.mjs";
import { t as ChevronLeft } from "../_libs/lucide-react20.mjs";
import { t as ChevronRight } from "../_libs/lucide-react21.mjs";
import { t as Copy } from "../_libs/lucide-react30.mjs";
import { n as Link2, t as LockOpen } from "../_libs/lucide-react44.mjs";
import { t as Lock } from "../_libs/lucide-react46.mjs";
import { t as MessageSquare } from "../_libs/lucide-react52.mjs";
import { t as PenLine } from "../_libs/lucide-react56.mjs";
import { t as Plus } from "../_libs/lucide-react59.mjs";
import { t as RefreshCw } from "../_libs/lucide-react60.mjs";
import { t as Send } from "../_libs/lucide-react63.mjs";
import { t as Trash2 } from "../_libs/lucide-react69.mjs";
import { t as TriangleAlert } from "../_libs/lucide-react70.mjs";
import { t as useI18n } from "./i18n-D2bgXz2x.mjs";
import { h as useBookingDeepLinkParam, m as fmtRange, p as fmtDateTimeShort } from "./primitives-BSMzPKTD.mjs";
import { t as Input } from "./input-DIpaNJdh.mjs";
import { t as NotificationsView } from "./NotificationsView-CgGgbCin.mjs";
import { n as BookingListCard, r as computeBookingStage, t as BookingDetailView } from "./BookingDetailView-CxDLjL6S.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/HostBookingsAndCalendar-cI5KMgGr.js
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
	const [icalPlatform, setIcalPlatform] = (0, import_react.useState)("airbnb");
	const [icalLabel, setIcalLabel] = (0, import_react.useState)("");
	const [icalUrl, setIcalUrl] = (0, import_react.useState)("");
	const [syncingFeedId, setSyncingFeedId] = (0, import_react.useState)(null);
	const [editingFeedId, setEditingFeedId] = (0, import_react.useState)(null);
	const [editFeedUrl, setEditFeedUrl] = (0, import_react.useState)("");
	const [editFeedLabel, setEditFeedLabel] = (0, import_react.useState)("");
	const [copiedExport, setCopiedExport] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (!activeListing) return;
		setSelectedListingId(activeListing.id);
		setPriceInput(String(activeListing.price));
		setMinNightsInput(String(activeListing.minNights ?? 1));
	}, [activeListing]);
	(0, import_react.useEffect)(() => {
		if (!activeListing || activeListing.icalExportToken) return;
		try {
			getOrCreateListingIcalToken(activeListing.id);
		} catch {}
	}, [activeListing?.id, activeListing?.icalExportToken]);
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
	const externalBlockByDate = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const blk of activeListing?.icalBlocks ?? []) {
			const n = nightsBetween(blk.startDate, blk.endDate);
			if (n <= 0 || n > 366) continue;
			for (let i = 0; i < n; i += 1) {
				const iso = addDays(blk.startDate, i);
				if (!map.has(iso)) map.set(iso, {
					platform: blk.sourcePlatform,
					summary: blk.summary || blk.sourcePlatform
				});
			}
		}
		return map;
	}, [activeListing?.icalBlocks]);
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
		const ext = externalBlockByDate.get(iso);
		if (ext) {
			toast.info(`Дата зайнята у зовнішньому календарі (${ext.platform.toUpperCase()})`);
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
	const exportUrl = (0, import_react.useMemo)(() => {
		if (!activeListing?.icalExportToken) return "";
		return `${typeof window !== "undefined" && window.location?.origin ? window.location.origin : "https://rovvela.com"}/api/ical/export/${encodeURIComponent(activeListing.id)}?token=${encodeURIComponent(activeListing.icalExportToken)}`;
	}, [activeListing?.id, activeListing?.icalExportToken]);
	const handleCopyExportUrl = () => {
		if (!exportUrl) return;
		if (typeof navigator !== "undefined" && navigator.clipboard) navigator.clipboard.writeText(exportUrl).catch(() => {});
		setCopiedExport(true);
		toast.success("Посилання iCal скопійовано");
		setTimeout(() => setCopiedExport(false), 2e3);
	};
	const handleRotateExportToken = () => {
		if (!activeListing) return;
		try {
			rotateListingIcalToken(activeListing.id);
			toast.success("Секретне посилання iCal оновлено. Старе посилання більше не діє.");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося оновити посилання");
		}
	};
	const handleAddIcalFeed = async (e) => {
		e.preventDefault();
		if (!activeListing) return;
		const check = validateIcalFeedUrl(icalUrl);
		if (!check.ok || !check.normalizedUrl) {
			toast.error(check.error ?? "Невалідний URL iCal-календаря");
			return;
		}
		try {
			const feed = addListingIcalFeed(activeListing.id, {
				sourcePlatform: icalPlatform,
				label: icalLabel.trim(),
				feedUrl: check.normalizedUrl
			});
			setIcalUrl("");
			setIcalLabel("");
			toast.success("Зовнішній календар додано");
			setSyncingFeedId(feed.id);
			const res = await syncListingIcalFeed(activeListing.id, feed.id);
			if (res.ok) toast.success(`Синхронізовано: знайдено ${res.eventsCount} зайнятих періодів`);
			else toast.info(`Календар збережено, але синхронізація потребує перевірки: ${res.error}`);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося додати календар");
		} finally {
			setSyncingFeedId(null);
		}
	};
	const handleManualSyncFeed = async (feedId) => {
		if (!activeListing) return;
		setSyncingFeedId(feedId);
		try {
			const res = await syncListingIcalFeed(activeListing.id, feedId);
			if (res.ok) toast.success(`Синхронізовано: ${res.eventsCount} подій`);
			else toast.error(res.error);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Помилка синхронізації");
		} finally {
			setSyncingFeedId(null);
		}
	};
	const handleSaveEditFeed = (feedId) => {
		if (!activeListing) return;
		try {
			updateListingIcalFeed(activeListing.id, feedId, {
				feedUrl: editFeedUrl.trim(),
				label: editFeedLabel.trim()
			});
			setEditingFeedId(null);
			toast.success("Налаштування iCal оновлено");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося оновити посилання");
		}
	};
	const handleDeleteFeed = (feedId) => {
		if (!activeListing) return;
		try {
			deleteListingIcalFeed(activeListing.id, feedId);
			toast.success("Зовнішній календар видалено, його блокування очищено");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося видалити календар");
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
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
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
									const extBlock = externalBlockByDate.get(iso);
									const isExternal = Boolean(extBlock);
									const isBlocked = blockedSet.has(iso);
									const dayPrice = priceForDate(activeListing, iso);
									const isCustomPrice = dayPrice !== activeListing.price;
									const blockNote = activeListing.blockedReasons?.[iso];
									const extShortLabel = extBlock?.platform === "airbnb" ? "Airbnb" : extBlock?.platform === "booking" ? "Booking" : "iCal";
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => handleToggleDay(iso),
										title: isBooked ? "Заброньовано гостем на ROVVELA" : isExternal ? `Зайнято у зовнішньому календарі (${extShortLabel})` : isBlocked ? blockNote || "Закрито власником" : `Вільно · ${money(dayPrice)}`,
										className: cn("flex min-h-[48px] w-full min-w-0 flex-col items-center justify-center overflow-hidden rounded-xl border px-0.5 py-1 text-xs transition-all tabular-nums sm:min-h-[56px] sm:px-1", isBooked ? "border-emerald-300 bg-emerald-100/90 text-emerald-950" : isExternal ? "border-indigo-300 bg-indigo-100/85 text-indigo-950" : isBlocked ? "border-neutral-300 bg-neutral-200/85 text-neutral-500" : isCustomPrice ? "border-amber-300 bg-amber-50/75 text-neutral-950 hover:border-[#0F4C45]" : "border-neutral-200/80 bg-white text-neutral-900 hover:border-[#0F4C45] hover:bg-[#0F4C45]/5"),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: cn("font-semibold leading-none", (isBlocked || isExternal) && "line-through"),
											children: dayNum
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "mt-1 max-w-full truncate text-[9px] leading-none opacity-80 sm:text-[10px]",
											children: isBooked ? "Бронь" : isExternal ? extShortLabel : isBlocked ? "Закр." : `${dayPrice}₴`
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
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "size-3 rounded-sm bg-indigo-200" }), " Зовнішній календар (iCal)"]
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
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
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
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						"data-testid": "host-ical-sync-panel",
						className: "w-full min-w-0 space-y-5 rounded-3xl border border-white/80 bg-white/85 p-4 shadow-xs sm:p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
									className: "flex items-center gap-2 font-display text-base font-semibold text-neutral-950",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link2, { className: "size-4 text-[#0F4C45]" }), " Синхронізація календарів (iCal)"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs leading-relaxed text-neutral-600",
									children: "Підключіть Airbnb, Booking.com або інший сервіс через iCal, щоб автоматично закривати зайняті дати й уникати подвійних бронювань."
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2.5 rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-semibold text-neutral-950",
											children: "Експорт календаря ROVVELA (вставте в Airbnb / Booking.com)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											size: "sm",
											variant: "outline",
											"data-testid": "host-ical-rotate-btn",
											onClick: handleRotateExportToken,
											className: "h-8 rounded-lg bg-white text-xs",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "size-3" }), " Оновити / відкликати посилання"]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-col gap-2 sm:flex-row",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											readOnly: true,
											value: exportUrl || "Генерується секретне посилання…",
											"data-testid": "host-ical-export-url",
											"aria-label": "Посилання експорту iCal",
											className: "h-9 flex-1 rounded-xl bg-white font-mono text-xs"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											size: "sm",
											onClick: handleCopyExportUrl,
											disabled: !exportUrl,
											className: "h-9 shrink-0 rounded-xl bg-[#0F4C45] px-3.5 text-white hover:bg-[#0B3B35]",
											children: [copiedExport ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "size-3.5" }), copiedExport ? "Скопійовано" : "Копіювати"]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] leading-relaxed text-neutral-600",
										children: "У файл .ics передаються лише недоступні дати (підтверджені бронювання та ручні блокування) — без імен, телефонів, e-mail чи інших персональних даних гостей."
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
								onSubmit: (e) => void handleAddIcalFeed(e),
								className: "space-y-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs font-semibold text-neutral-900",
										children: [
											"Імпорт зовнішніх календарів (",
											(activeListing.icalFeeds ?? []).length,
											")"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 gap-2 sm:grid-cols-12",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												value: icalPlatform,
												onChange: (e) => setIcalPlatform(e.target.value),
												"aria-label": "Платформа iCal",
												"data-testid": "host-ical-platform-select",
												className: "h-10 rounded-xl border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-900 sm:col-span-3",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "airbnb",
														children: "Airbnb"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "booking",
														children: "Booking.com"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "other",
														children: "Інша платформа"
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
												value: icalLabel,
												onChange: (e) => setIcalLabel(e.target.value),
												placeholder: "Назва (необов'язково)",
												"data-testid": "host-ical-label-input",
												className: "h-10 rounded-xl bg-white text-xs sm:col-span-3"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
												type: "url",
												value: icalUrl,
												onChange: (e) => setIcalUrl(e.target.value),
												placeholder: "https://www.airbnb.com/calendar/ical/...",
												"data-testid": "host-ical-url-input",
												className: "h-10 rounded-xl bg-white font-mono text-xs sm:col-span-6",
												required: true
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "submit",
										size: "sm",
										"data-testid": "host-ical-add-btn",
										disabled: Boolean(syncingFeedId),
										className: "h-9 rounded-xl bg-neutral-950 px-4 text-white hover:bg-neutral-800",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-3.5" }), " Додати календар iCal"]
									})
								]
							}),
							(activeListing.icalFeeds ?? []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "divide-y divide-neutral-200/70 rounded-2xl border border-neutral-200/80 bg-neutral-50/50",
								children: (activeListing.icalFeeds ?? []).map((feed) => {
									const isEditing = editingFeedId === feed.id;
									const isSyncing = syncingFeedId === feed.id;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										"data-testid": `host-ical-feed-${feed.id}`,
										className: "space-y-2 p-3.5 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0 space-y-0.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center gap-2",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-semibold text-neutral-950",
																children: feed.label || feed.sourcePlatform.toUpperCase()
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "rounded-md bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-indigo-800",
																children: feed.sourcePlatform
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: cn("text-[11px] font-medium", feed.lastSyncStatus === "ok" ? "text-emerald-700" : feed.lastSyncStatus === "error" ? "text-red-700" : "text-neutral-500"),
																children: feed.lastSyncStatus === "ok" ? `Синхронізовано (${feed.eventsCount ?? 0} подій)` : feed.lastSyncStatus === "error" ? "Помилка синхронізації" : "Очікує синхронізації"
															})
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "truncate font-mono text-[11px] text-neutral-500",
														children: feed.feedUrl
													}),
													feed.lastSyncedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-[11px] text-neutral-500 tabular-nums",
														children: ["Остання синхронізація: ", fmtDateTimeShort(feed.lastSyncedAt)]
													}),
													feed.lastSyncError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "flex items-center gap-1 text-[11px] font-medium text-red-700",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "size-3 shrink-0" }),
															" ",
															feed.lastSyncError
														]
													})
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex shrink-0 flex-wrap items-center gap-1.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
														type: "button",
														size: "sm",
														variant: "outline",
														"data-testid": `host-ical-sync-${feed.id}`,
														disabled: isSyncing,
														onClick: () => void handleManualSyncFeed(feed.id),
														className: "h-8 rounded-lg bg-white text-xs",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: cn("size-3", isSyncing && "animate-spin") }), isSyncing ? "Оновлення…" : "Синхронізувати"]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
														type: "button",
														size: "sm",
														variant: "ghost",
														onClick: () => {
															if (isEditing) setEditingFeedId(null);
															else {
																setEditingFeedId(feed.id);
																setEditFeedUrl(feed.feedUrl);
																setEditFeedLabel(feed.label);
															}
														},
														"aria-label": "Редагувати календар",
														className: "h-8 rounded-lg px-2",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "size-3.5" })
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
														type: "button",
														size: "sm",
														variant: "ghost",
														"data-testid": `host-ical-delete-${feed.id}`,
														onClick: () => handleDeleteFeed(feed.id),
														"aria-label": "Видалити календар",
														className: "h-8 rounded-lg px-2 text-red-700 hover:bg-red-50",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-3.5" })
													})
												]
											})]
										}), isEditing && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col gap-2 pt-2 sm:flex-row",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
													value: editFeedLabel,
													onChange: (e) => setEditFeedLabel(e.target.value),
													placeholder: "Назва",
													className: "h-8 rounded-lg bg-white text-xs sm:w-40"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
													type: "url",
													value: editFeedUrl,
													onChange: (e) => setEditFeedUrl(e.target.value),
													className: "h-8 flex-1 rounded-lg bg-white font-mono text-xs"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
													type: "button",
													size: "sm",
													onClick: () => handleSaveEditFeed(feed.id),
													className: "h-8 rounded-lg bg-[#0F4C45] text-white",
													children: "Зберегти"
												})
											]
										})]
									}, feed.id);
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-[11px] leading-relaxed text-amber-900",
								children: "Зверніть увагу: iCal-синхронізація між платформами відбувається періодично (а не миттєво). За потреби оновлюйте календар вручну кнопкою «Синхронізувати»."
							})
						]
					})
				]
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
	const { t } = useI18n();
	const me = currentUser(app);
	const deepLinkBookingId = useBookingDeepLinkParam();
	const todayIso = toISODate(/* @__PURE__ */ new Date());
	const [section, setSection] = (0, import_react.useState)(defaultSection);
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("all");
	const [selectedBookingId, setSelectedBookingId] = (0, import_react.useState)(deepLinkBookingId);
	(0, import_react.useEffect)(() => {
		setSection(defaultSection);
	}, [defaultSection]);
	const myBookings = (0, import_react.useMemo)(() => app.bookings.filter((b) => !b.isTest && isHostOfRecord(b, me)).sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")), [app.bookings, me]);
	(0, import_react.useEffect)(() => {
		if (!deepLinkBookingId) return;
		if (myBookings.some((b) => b.id === deepLinkBookingId)) {
			setSection("bookings");
			setStatusFilter("all");
			setSelectedBookingId(deepLinkBookingId);
		}
	}, [deepLinkBookingId, myBookings]);
	const commissionByBooking = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const c of app.commissionEntries ?? []) if (!c.isTest) map.set(c.bookingId, c);
		return map;
	}, [app.commissionEntries]);
	const isAwaitingConfirm = (b) => {
		const st = computeBookingStage(b, todayIso);
		return !st.isClosedWithoutStay && st.stageIndex === 4;
	};
	const counts = (0, import_react.useMemo)(() => ({
		all: myBookings.length,
		pending: myBookings.filter((b) => b.status === "pending").length,
		active: myBookings.filter((b) => (b.status === "confirmed" || b.status === "checked_in") && !isAwaitingConfirm(b)).length,
		awaiting_confirm: myBookings.filter(isAwaitingConfirm).length,
		completed: myBookings.filter((b) => b.status === "completed" || b.status === "early_checkout").length,
		cancelled: myBookings.filter((b) => [
			"cancelled",
			"rejected",
			"no_show"
		].includes(b.status)).length
	}), [myBookings, todayIso]);
	const shownBookings = (0, import_react.useMemo)(() => myBookings.filter((b) => {
		if (statusFilter === "pending") return b.status === "pending";
		if (statusFilter === "active") return (b.status === "confirmed" || b.status === "checked_in") && !isAwaitingConfirm(b);
		if (statusFilter === "awaiting_confirm") return isAwaitingConfirm(b);
		if (statusFilter === "completed") return b.status === "completed" || b.status === "early_checkout";
		if (statusFilter === "cancelled") return [
			"cancelled",
			"rejected",
			"no_show"
		].includes(b.status);
		return true;
	}), [
		myBookings,
		statusFilter,
		todayIso
	]);
	const activeDetailBooking = (0, import_react.useMemo)(() => {
		if (selectedBookingId) {
			const found = myBookings.find((b) => b.id === selectedBookingId);
			if (found) return found;
		}
		if (shownBookings.length === 1) return shownBookings[0];
		return null;
	}, [
		selectedBookingId,
		myBookings,
		shownBookings
	]);
	const myThreads = (0, import_react.useMemo)(() => {
		if (!me) return [];
		return app.threads.filter((tr) => tr.hostId === me.id || me.uid && tr.hostUid === me.uid).sort((a, b) => (b.messages.at(-1)?.at ?? "").localeCompare(a.messages.at(-1)?.at ?? ""));
	}, [app.threads, me]);
	const [selectedThreadId, setSelectedThreadId] = (0, import_react.useState)(null);
	const [replyDraft, setReplyDraft] = (0, import_react.useState)("");
	const activeThread = myThreads.find((tr) => tr.id === selectedThreadId) ?? myThreads[0] ?? null;
	const handleConfirm = (booking) => {
		try {
			setBookingStatus(booking.id, "confirmed");
			toast.success("Заявку на бронювання підтверджено");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося підтвердити");
		}
	};
	const handleReject = (booking, reason) => {
		try {
			rejectBooking(booking.id, reason || "Обрані дати недоступні");
			toast.success("Заявку відхилено");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося відхилити");
		}
	};
	const handleStayHappened = (booking) => {
		try {
			if (confirmOwnerStayOutcome(booking.id, "completed").idempotent) toast.info("Проживання вже підтверджено раніше");
			else toast.success(t("bookingUi.hostConfirmedStay"));
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося підтвердити проживання");
		}
	};
	const handleStayDidNotHappen = (booking, reason) => {
		try {
			if (confirmOwnerStayOutcome(booking.id, "no_show", { note: reason }).idempotent) toast.info("Бронювання вже закрито як таке, що не відбулося");
			else toast.success(t("bookingUi.hostMarkedNoShow"));
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося оновити статус бронювання");
		}
	};
	const handleToggleOnsitePaid = (booking, paid) => {
		try {
			updateHostPaymentStatus(booking.id, paid ? "owner_confirmed" : "awaiting_onsite", paid ? "Власник позначив пряму оплату отриманою" : "Власник зняв позначку про отримання оплати");
			toast.success(paid ? "Позначено як оплачено на місці" : "Позначку оплати оновлено");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося оновити статус оплати");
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
				className: "font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl",
				children: section === "bookings" ? t("host.nav.bookings") : section === "messages" ? t("roleMenu.messages") : t("roleMenu.notifications")
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-1 text-sm text-slate-600 tabular-nums",
				children: [
					"Усього бронювань: ",
					myBookings.length,
					" · Очікують підтвердження:",
					" ",
					counts.awaiting_confirm,
					" · Чати: ",
					myThreads.length
				]
			})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "inline-flex rounded-xl border border-slate-200/80 bg-white p-1",
				children: [
					{
						id: "bookings",
						label: t("host.nav.bookings"),
						icon: Calendar
					},
					{
						id: "messages",
						label: t("traveler.nav.chatsShort"),
						icon: MessageSquare
					},
					{
						id: "notifications",
						label: t("roleMenu.notifications"),
						icon: Bell
					}
				].map((item) => {
					const Icon = item.icon;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setSection(item.id),
						className: cn("inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium transition-all", section === item.id ? "bg-slate-950 text-white" : "text-slate-600 hover:text-slate-950"),
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-4" }),
							" ",
							item.label
						]
					}, item.id);
				})
			})]
		}), section === "notifications" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotificationsView, { role: "host" }) : section === "messages" ? myThreads.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "rounded-3xl border border-slate-200/80 bg-white p-10 text-center",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, { className: "mx-auto size-10 text-[#1A6EF5]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "mt-4 font-display text-lg font-semibold text-slate-950",
				children: "Повідомлень поки немає"
			})]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-4 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xs md:grid-cols-[260px_1fr]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
				className: "divide-y divide-slate-200/70 border-b border-slate-200/70 md:border-r md:border-b-0",
				children: myThreads.map((tr) => {
					const guest = app.users.find((u) => u.id === tr.travelerId || tr.travelerUid && u.uid === tr.travelerUid);
					const listing = app.listings.find((l) => l.id === tr.listingId);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => {
							setSelectedThreadId(tr.id);
							markThreadRead(tr.id);
						},
						className: cn("w-full p-4 text-left transition-colors", activeThread?.id === tr.id ? "bg-[#EFF6FF]" : "hover:bg-slate-50"),
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-sm font-semibold text-slate-950",
								children: guest?.name ?? "Гість"
							}),
							listing && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-[11px] text-[#1A6EF5]",
								children: listing.title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 truncate text-xs text-slate-500",
								children: tr.messages.at(-1)?.text ?? "Немає повідомлень"
							})
						]
					}, tr.id);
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
								className: cn("max-w-[80%] rounded-2xl px-4 py-2.5 text-sm", mine ? "bg-[#1A6EF5] text-white" : "bg-slate-100 text-slate-900"),
								children: m.text
							})
						}, `${m.at}-${idx}`);
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex gap-2 border-t border-slate-200/70 p-4",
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
						className: "h-11 rounded-xl bg-[#1A6EF5] px-4 text-white hover:bg-[#155AD0]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "size-4" })
					})]
				})]
			})]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [!activeDetailBooking && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "inline-flex flex-wrap rounded-xl border border-slate-200/80 bg-white p-1",
				children: [
					{
						id: "all",
						label: t("common.all"),
						count: counts.all
					},
					{
						id: "pending",
						label: "Заявки",
						count: counts.pending
					},
					{
						id: "active",
						label: "Активні",
						count: counts.active
					},
					{
						id: "awaiting_confirm",
						label: "Очікують підтвердження",
						count: counts.awaiting_confirm
					},
					{
						id: "completed",
						label: "Завершені",
						count: counts.completed
					},
					{
						id: "cancelled",
						label: "Скасовані / Не відбулися",
						count: counts.cancelled
					}
				].map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => {
						setStatusFilter(f.id);
						setSelectedBookingId(null);
					},
					className: cn("inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium transition-colors", statusFilter === f.id ? "bg-slate-950 text-white" : "text-slate-600 hover:text-slate-950"),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: f.label }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "tabular-nums text-xs opacity-75",
						children: f.count
					})]
				}, f.id))
			}), shownBookings.length === 0 && !activeDetailBooking ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-3xl border border-slate-200/80 bg-white p-10 text-center",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-lg font-semibold text-slate-950",
					children: "Бронювань у цьому фільтрі немає"
				})
			}) : activeDetailBooking ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingDetailView, {
				booking: activeDetailBooking,
				listing: app.listings.find((l) => l.id === activeDetailBooking.listingId),
				traveler: app.users.find((u) => u.id === activeDetailBooking.travelerId || activeDetailBooking.travelerUid && u.uid === activeDetailBooking.travelerUid),
				commissionEntry: commissionByBooking.get(activeDetailBooking.id),
				viewerRole: "host",
				...myBookings.length > 1 ? { onBack: () => setSelectedBookingId(null) } : {},
				onAcceptRequest: handleConfirm,
				onRejectRequest: handleReject,
				onConfirmStayHappened: handleStayHappened,
				onConfirmStayDidNotHappen: handleStayDidNotHappen,
				onToggleOnsitePaid: handleToggleOnsitePaid,
				onMessage: () => setSection("messages")
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-3",
				children: shownBookings.map((b) => {
					const listing = app.listings.find((l) => l.id === b.listingId);
					const guest = app.users.find((u) => u.id === b.travelerId || b.travelerUid && u.uid === b.travelerUid);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingListCard, {
						booking: b,
						listing,
						counterpartName: guest?.name,
						counterpartRoleLabel: t("bookingUi.guestLabel"),
						commissionEntry: commissionByBooking.get(b.id),
						onSelect: () => setSelectedBookingId(b.id)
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
