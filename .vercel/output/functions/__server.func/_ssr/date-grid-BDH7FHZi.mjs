import { i as __toESM } from "../_runtime.mjs";
import { rt as toISODate, u as MONTHS_FULL } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { _ as cn, et as isValidStayRange, t as Button } from "./store-CFgGLtEd.mjs";
import { t as ChevronRight } from "../_libs/lucide-react19.mjs";
import { t as ChevronLeft } from "../_libs/lucide-react21.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/date-grid-BDH7FHZi.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var CURRENCY_SYM = {
	UAH: "₴",
	EUR: "€",
	USD: "$"
};
function formatCompactPrice(amount, currency) {
	if (amount >= 1e4) return `${Math.round(amount / 100) / 10}k${CURRENCY_SYM[currency]}`;
	return `${amount.toLocaleString("uk-UA")}${CURRENCY_SYM[currency]}`;
}
function DateGrid({ mode = "owner", blocked, occupied = [], pending = [], checkInDates = [], checkOutDates = [], prices = {}, currency = "UAH", blockedReasons = {}, bookedInfo = {}, onToggle, onSelectDay, onSelectBooked, selectedFrom = "", selectedTo = "", onRangeChange, initialYear, initialMonth, onMonthChange, focusedDate = "", todayIso }) {
	const nowDate = (0, import_react.useMemo)(() => /* @__PURE__ */ new Date(), []);
	const today = todayIso ?? toISODate(nowDate);
	const [month, setMonth] = (0, import_react.useState)(initialMonth ?? nowDate.getMonth());
	const [year, setYear] = (0, import_react.useState)(initialYear ?? nowDate.getFullYear());
	const blockedSet = (0, import_react.useMemo)(() => new Set(blocked), [blocked]);
	const occupiedSet = (0, import_react.useMemo)(() => new Set(occupied), [occupied]);
	const pendingSet = (0, import_react.useMemo)(() => new Set(pending), [pending]);
	const checkInSet = (0, import_react.useMemo)(() => new Set(checkInDates), [checkInDates]);
	const checkOutSet = (0, import_react.useMemo)(() => new Set(checkOutDates), [checkOutDates]);
	const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
	const daysInMonth = new Date(year, month + 1, 0).getDate();
	const moveMonth = (delta) => {
		const next = new Date(year, month + delta, 1);
		const nextY = next.getFullYear();
		const nextM = next.getMonth();
		setYear(nextY);
		setMonth(nextM);
		onMonthChange?.(nextY, nextM);
	};
	const jumpToday = () => {
		const curY = nowDate.getFullYear();
		const curM = nowDate.getMonth();
		setYear(curY);
		setMonth(curM);
		onMonthChange?.(curY, curM);
	};
	const isCurrentMonth = year === nowDate.getFullYear() && month === nowDate.getMonth();
	const pickingCheckOut = mode === "traveler" && Boolean(selectedFrom) && !selectedTo;
	const handleDayClick = (date) => {
		const isBooked = occupiedSet.has(date);
		const isBlocked = blockedSet.has(date);
		if (mode === "owner") {
			if (isBooked) {
				onSelectBooked?.(date, bookedInfo[date]);
				onSelectDay?.(date);
				return;
			}
			if (onSelectDay) {
				onSelectDay(date);
				return;
			}
			onToggle?.(date);
			return;
		}
		if (date < today) return;
		if (!onRangeChange) {
			if (!isBooked && !isBlocked) onToggle?.(date);
			return;
		}
		if (selectedFrom && !selectedTo) {
			if (date <= selectedFrom) {
				if (!isBooked && !isBlocked) onRangeChange(date, "");
				return;
			}
			if (isValidStayRange(selectedFrom, date, occupiedSet, blockedSet)) {
				onRangeChange(selectedFrom, date);
				return;
			}
			if (!isBooked && !isBlocked) onRangeChange(date, "");
			return;
		}
		if (isBooked || isBlocked) return;
		onRangeChange(date, "");
	};
	const showPendingLegend = mode === "owner" && pending.length > 0;
	const showTurnoverLegend = mode === "owner" && (checkInDates.length > 0 || checkOutDates.length > 0);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-w-0",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-3 flex items-center justify-between gap-1.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						variant: "ghost",
						size: "icon",
						className: "size-10 shrink-0",
						"aria-label": "Попередній місяць",
						onClick: () => moveMonth(-1),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "size-5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex min-w-0 items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
							className: "truncate text-sm font-semibold sm:text-base",
							children: [
								MONTHS_FULL[month],
								" ",
								year
							]
						}), !isCurrentMonth && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							variant: "ghost",
							size: "sm",
							className: "h-7 shrink-0 px-2 text-xs text-muted-foreground",
							onClick: jumpToday,
							children: "Сьогодні"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						variant: "ghost",
						size: "icon",
						className: "size-10 shrink-0",
						"aria-label": "Наступний місяць",
						onClick: () => moveMonth(1),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "size-5" })
					})
				]
			}),
			mode === "traveler" && pickingCheckOut && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mb-2 rounded-md border border-primary/30 bg-primary/5 px-3 py-1.5 text-xs text-foreground",
				children: "Оберіть дату виїзду (день виїзду може збігатися з днем заїзду наступного гостя)."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-7 gap-0.5 sm:gap-1",
				children: [
					[
						"Пн",
						"Вт",
						"Ср",
						"Чт",
						"Пт",
						"Сб",
						"Нд"
					].map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "py-1 text-center text-[11px] font-medium text-muted-foreground sm:text-xs",
						children: d
					}, d)),
					Array.from({ length: firstWeekday }, (_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {}, `empty-${i}`)),
					Array.from({ length: daysInMonth }, (_, i) => {
						const dayNum = i + 1;
						const date = toISODate(new Date(year, month, dayNum));
						const isBooked = occupiedSet.has(date);
						const isPending = mode === "owner" && !isBooked && pendingSet.has(date);
						const isBlocked = !isBooked && blockedSet.has(date);
						const isCheckIn = mode === "owner" && checkInSet.has(date);
						const isCheckOut = mode === "owner" && checkOutSet.has(date);
						const isPast = date < today;
						const isToday = date === today;
						const isStart = mode === "traveler" && selectedFrom === date;
						const isEnd = mode === "traveler" && selectedTo === date;
						const isInRange = mode === "traveler" && Boolean(selectedFrom && selectedTo) && date > selectedFrom && date < selectedTo;
						const canBeCheckoutOnly = mode === "traveler" && pickingCheckOut && (isBooked || isBlocked) && date > selectedFrom && isValidStayRange(selectedFrom, date, occupiedSet, blockedSet);
						const disabled = mode === "traveler" ? isPast || (isBooked || isBlocked) && !canBeCheckoutOnly : false;
						const reasonText = blockedReasons[date];
						const bookingMeta = bookedInfo[date];
						const statusTitle = isBooked ? bookingMeta ? `Заброньовано (${bookingMeta.from} — ${bookingMeta.to}${bookingMeta.guestName ? `, ${bookingMeta.guestName}` : ""})` : "Заброньовано" : isPending ? bookingMeta ? `Запит на бронювання (${bookingMeta.from} — ${bookingMeta.to}${bookingMeta.guestName ? `, ${bookingMeta.guestName}` : ""})` : "Запит на бронювання" : isBlocked ? reasonText ? `Закрито власником: ${reasonText}` : "Закрито власником" : canBeCheckoutOnly ? "Доступно лише як дата виїзду" : "Вільно";
						const priceVal = prices[date];
						const isFocused = mode === "owner" && focusedDate === date;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled,
							title: `${date} — ${statusTitle}${priceVal ? ` · ${formatCompactPrice(priceVal, currency)}` : ""}`,
							"aria-label": `${date} — ${statusTitle}`,
							"aria-pressed": mode === "owner" ? isBlocked || isFocused : isStart || isEnd || isInRange,
							"data-date": date,
							"data-state": isStart || isEnd ? "selected" : isInRange ? "in-range" : isBooked ? "booked" : isPending ? "pending" : isBlocked ? "blocked" : "available",
							onClick: () => handleDayClick(date),
							className: cn("relative flex min-h-11 min-w-0 flex-col items-center justify-center rounded-lg border px-0.5 py-1 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-12 sm:px-1", !isBooked && !isPending && !isBlocked && !isStart && !isEnd && !isInRange && "border-border/70 bg-background text-foreground hover:border-primary/50 hover:bg-primary/5", isBooked && !isEnd && "border-amber-500/45 bg-amber-500/15 text-amber-950 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-100", isPending && "border-info/45 bg-info/12 text-foreground", isBlocked && !isEnd && "border-destructive/30 bg-destructive/10 text-destructive/85 dark:border-destructive/40 dark:bg-destructive/15", canBeCheckoutOnly && "cursor-pointer border-dashed border-primary/70 ring-1 ring-primary/40 hover:bg-primary/15", (isStart || isEnd) && "border-primary bg-primary text-primary-foreground shadow-xs", isInRange && "border-primary/30 bg-primary/15 text-foreground", isToday && !isStart && !isEnd && "ring-1 ring-primary/60", isFocused && "ring-2 ring-primary ring-offset-1", isPast && mode === "traveler" && "cursor-not-allowed opacity-40", isPast && mode === "owner" && !isBooked && !isBlocked && !isPending && "opacity-60", disabled && "cursor-not-allowed"),
							children: [
								(isCheckIn || isCheckOut) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "pointer-events-none absolute right-1 top-1 flex gap-0.5",
									"aria-hidden": true,
									children: [isCheckIn && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "size-1.5 rounded-full bg-success" }), isCheckOut && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "size-1.5 rounded-full bg-ember" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: cn("tabular text-xs font-semibold leading-tight", (isBooked || isBlocked) && !isEnd && "line-through decoration-2"),
									children: dayNum
								}),
								isBooked && !isEnd ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "mt-0.5 max-w-full truncate text-[8px] font-medium leading-none opacity-90 sm:text-[9px]",
									children: canBeCheckoutOnly ? "Виїзд" : "Бронь"
								}) : isPending ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "mt-0.5 max-w-full truncate text-[8px] font-medium leading-none text-info sm:text-[9px]",
									children: "Запит"
								}) : isBlocked && !isEnd ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "mt-0.5 max-w-full truncate text-[8px] font-medium leading-none opacity-85 sm:text-[9px]",
									children: canBeCheckoutOnly ? "Виїзд" : "Закрито"
								}) : priceVal ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: cn("tabular mt-0.5 max-w-full truncate text-[8px] leading-none sm:text-[9px]", isStart || isEnd ? "text-primary-foreground/90" : "text-muted-foreground"),
									children: formatCompactPrice(priceVal, currency)
								}) : null
							]
						}, date);
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 border-t pt-3 text-[11px] text-muted-foreground",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "inline-block size-3 rounded border border-border bg-background" }), "Вільно"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "inline-flex size-3 items-center justify-center rounded border border-amber-500/60 bg-amber-500/20 text-[8px] font-bold text-amber-900 line-through dark:text-amber-200",
							children: "5"
						}), "Заброньовано"]
					}),
					showPendingLegend && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "inline-block size-3 rounded border border-info/50 bg-info/15" }), "Запит"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "inline-flex size-3 items-center justify-center rounded border border-destructive/40 bg-destructive/15 text-[8px] font-bold text-destructive line-through",
							children: "5"
						}), "Закрито власником"]
					}),
					showTurnoverLegend && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "inline-block size-2 rounded-full bg-success" }), "Заїзд"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "inline-block size-2 rounded-full bg-ember" }), "Виїзд"]
					})] }),
					mode === "traveler" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "inline-block size-3 rounded border border-primary bg-primary" }), "Обраний період"]
					})
				]
			})
		]
	});
}
//#endregion
export { DateGrid as t };
