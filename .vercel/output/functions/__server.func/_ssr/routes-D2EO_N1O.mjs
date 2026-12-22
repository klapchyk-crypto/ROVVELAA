import { i as __toESM } from "../_runtime.mjs";
import { D as defaultZoomForTarget, E as defaultRadiusForSettlement, F as foldCyrillic, H as guestsLabel, J as isVisibleToTravelers, N as fmtDate, Q as nightsLabel, W as haversineKm, X as money, Z as nightsBetween, _ as bookingIssue, a as CATEGORY_MAP, d as MONTHS_FULL, ft as toISODate, i as CATEGORIES, j as findNearbySettlements, lt as searchUkraineLocations, nt as plural, ot as resolveLocationTarget, t as AMENITY_LABELS, ut as settlementShortType } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { L as getLockedBookingsForAvailability, Tt as refreshFromSupabase, _ as cn, _n as useApp, bn as useCatalogSync, et as isSupabaseConfigured, f as canUseTestMode, t as Button, vn as useAuthSession, yn as useBookingLocks } from "./store-Dq-N5U6i.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-B6J5b4iM~AdminAnalyticsAndPeople-fl6Mjr7F~AdminInven~mgd7gh88+[...].mjs";
import { r as getRouteApi } from "../_libs/@tanstack/react-router~host.listings_._id.edit-Cv4S13-c~listing._id-zdsfXwgl~router-f~i9v3ps42+[...].mjs";
import { n as useHydrated } from "../_libs/tanstack__react-router2.mjs";
import { n as BedDouble, t as Star } from "../_libs/lucide-react7.mjs";
import { t as Building2 } from "../_libs/lucide-react11.mjs";
import { a as SlidersHorizontal, c as FlameKindling, d as Bus, i as SquareParking, l as Caravan, n as Tent, o as List, r as TentTree, s as LayoutGrid, t as TreePine, u as CalendarDays } from "../_libs/lucide-react13.mjs";
import { t as ChevronLeft } from "../_libs/lucide-react20.mjs";
import { t as ChevronRight } from "../_libs/lucide-react21.mjs";
import { t as House } from "../_libs/lucide-react39.mjs";
import { t as LoaderCircle } from "../_libs/lucide-react45.mjs";
import { t as MapPin } from "../_libs/lucide-react50.mjs";
import { t as Map } from "../_libs/lucide-react51.mjs";
import { t as Minus } from "../_libs/lucide-react53.mjs";
import { t as Plus } from "../_libs/lucide-react59.mjs";
import { t as RefreshCw } from "../_libs/lucide-react60.mjs";
import { t as Search } from "../_libs/lucide-react62.mjs";
import { t as TriangleAlert } from "../_libs/lucide-react70.mjs";
import { t as Users } from "../_libs/lucide-react72.mjs";
import { t as X } from "../_libs/lucide-react75.mjs";
import { a as Logo, n as Empty } from "./primitives-Cs6QUE0z.mjs";
import { t as useI18n } from "./i18n-D2bgXz2x.mjs";
import { t as RoleMenu } from "./role-menu-jHlTXy3k.mjs";
import { n as useUkraineGeo } from "./settlement-picker-C6656kSl.mjs";
import { t as ExploreMap } from "./maps-BSGZCe4D.mjs";
import { t as PWAInstallButton } from "./pwa-controls-BGsqO5G9.mjs";
import { i as TravelNavLinks, n as PopoverContent, r as PopoverTrigger, t as Popover } from "./TravelShell-ptAYarUg.mjs";
import { c as saveStoredUserLocation, i as detectUserLocationAndSettlement, n as ListingCard, o as readStoredUserLocation, r as detectApproximateLocationByIp, s as saveActiveSearchContext, t as FavButton } from "./ListingCard-YMT00u5r.mjs";
import { t as mergeSearch } from "./search-Dgf-dAbR.mjs";
import { i as SliderTrack, n as SliderRange, r as SliderThumb, t as Slider$1 } from "../_libs/@radix-ui/react-slider~routes-D2EO_N1O+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-D2EO_N1O.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var Slider = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Slider$1, {
	ref,
	className: cn("relative flex w-full touch-none select-none items-center", className),
	...props,
	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SliderTrack, {
		className: "relative h-1.5 w-full grow overflow-hidden rounded-full bg-primary/20",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SliderRange, { className: "absolute h-full bg-primary" })
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SliderThumb, { className: "block h-4 w-4 rounded-full border border-primary/50 bg-background shadow transition-colors focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50" })]
}));
Slider.displayName = Slider$1.displayName;
var CATEGORY_ICON = {
	apartment: Building2,
	house: House,
	cottage: TreePine,
	guesthouse: BedDouble,
	glamping: TentTree,
	camping: FlameKindling,
	tent: Tent,
	motorhome: Bus,
	caravan: Caravan,
	rvpark: SquareParking
};
function CategoryIcon({ id, className }) {
	const Icon = CATEGORY_ICON[id];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className });
}
/**
* Computes unobstructed map safe insets from real measured header/bottom-bar dimensions
* with sensible responsive defaults before measurement completes.
*/
function computeDefaultSafeInsets(viewportWidth, viewportHeight, measuredHeaderBottom, measuredBottomClearance) {
	const isMobile = viewportWidth < 640;
	const defaultTop = isMobile ? 196 : viewportWidth < 768 ? 192 : 152;
	const defaultBottom = isMobile ? 84 : 84;
	const topRaw = typeof measuredHeaderBottom === "number" && measuredHeaderBottom > 0 ? Math.round(measuredHeaderBottom + 12) : defaultTop;
	const bottomRaw = typeof measuredBottomClearance === "number" && measuredBottomClearance > 0 ? Math.round(measuredBottomClearance + 12) : defaultBottom;
	const maxVerticalBudget = Math.max(80, Math.round(viewportHeight * .55));
	const totalVertical = topRaw + bottomRaw;
	const scale = totalVertical > maxVerticalBudget ? maxVerticalBudget / totalVertical : 1;
	return {
		top: Math.max(48, Math.round(topRaw * scale)),
		bottom: Math.max(48, Math.round(bottomRaw * scale)),
		left: isMobile ? 12 : 20,
		right: isMobile ? 56 : 72
	};
}
function clamp(value, min, max) {
	if (max < min) return min;
	return Math.min(Math.max(value, min), max);
}
/**
* Computes an always-visible, never-clipped position for the clicked price marker popup card.
* - On phones (<540px): docks cleanly centered above the bottom view switcher.
* - On tablets & desktop (>=540px): tries Right -> Left -> Above -> Below the price marker,
*   automatically flipping when space is insufficient and strictly clamping inside the visible safe area.
*/
function computePopupPlacement({ pinX, pinY, viewportWidth, viewportHeight, insets, cardWidth, cardHeight }) {
	const edgeMargin = 12;
	const maxWidth = Math.max(240, viewportWidth - 24);
	const w = Math.min(cardWidth > 0 ? cardWidth : 336, maxWidth);
	const h = Math.min(cardHeight > 0 ? cardHeight : 172, Math.max(120, viewportHeight - 32));
	const safeTop = clamp(insets.top, edgeMargin, Math.max(edgeMargin, viewportHeight - h - edgeMargin));
	const safeBottom = clamp(viewportHeight - insets.bottom, safeTop + h, viewportHeight - edgeMargin);
	const safeLeft = edgeMargin;
	const safeRight = Math.max(safeLeft + w, viewportWidth - insets.right);
	if (viewportWidth < 540) {
		const mobileWidth = Math.min(viewportWidth - 24, 420);
		return {
			left: Math.round((viewportWidth - mobileWidth) / 2),
			top: Math.round(clamp(safeBottom - h, safeTop, viewportHeight - h - edgeMargin)),
			width: mobileWidth,
			side: "docked",
			arrowOffset: null
		};
	}
	const pinHalfW = 46;
	const pinHeight = 32;
	const pinCenterY = pinY - pinHeight / 2;
	const gap = 14;
	if (pinX >= -40 && pinX <= viewportWidth + 40 && pinY >= safeTop - 40 && pinY <= viewportHeight + 40) {
		const rightLeft = pinX + pinHalfW + gap;
		if (rightLeft + w <= safeRight) {
			const top = Math.round(clamp(pinCenterY - h / 2, safeTop, safeBottom - h));
			const arrowOffset = Math.round(clamp(pinCenterY - top, 24, h - 24));
			return {
				left: Math.round(rightLeft),
				top,
				width: w,
				side: "right",
				arrowOffset
			};
		}
		const leftX = pinX - pinHalfW - gap - w;
		if (leftX >= safeLeft) {
			const top = Math.round(clamp(pinCenterY - h / 2, safeTop, safeBottom - h));
			const arrowOffset = Math.round(clamp(pinCenterY - top, 24, h - 24));
			return {
				left: Math.round(leftX),
				top,
				width: w,
				side: "left",
				arrowOffset
			};
		}
		const aboveTop = pinY - pinHeight - gap - h;
		if (aboveTop >= safeTop) {
			const left = Math.round(clamp(pinX - w / 2, safeLeft, safeRight - w));
			const arrowOffset = Math.round(clamp(pinX - left, 24, w - 24));
			return {
				left,
				top: Math.round(aboveTop),
				width: w,
				side: "top",
				arrowOffset
			};
		}
		const belowTop = pinY + gap;
		if (belowTop + h <= safeBottom) {
			const left = Math.round(clamp(pinX - w / 2, safeLeft, safeRight - w));
			const arrowOffset = Math.round(clamp(pinX - left, 24, w - 24));
			return {
				left,
				top: Math.round(belowTop),
				width: w,
				side: "bottom",
				arrowOffset
			};
		}
	}
	return {
		left: Math.round(clamp(pinX - w / 2, safeLeft, safeRight - w)),
		top: Math.round(clamp(pinCenterY - h / 2, safeTop, safeBottom - h)),
		width: w,
		side: "docked",
		arrowOffset: null
	};
}
var WEEKDAYS = [
	"Пн",
	"Вт",
	"Ср",
	"Чт",
	"Пт",
	"Сб",
	"Нд"
];
var MAX_GUESTS = 16;
var MAX_INFANTS = 5;
function normalizeSearchValue(v) {
	const adults = Math.max(1, Math.min(MAX_GUESTS, Math.floor(v.adults ?? v.guests ?? 1)));
	const children = Math.max(0, Math.min(MAX_GUESTS - adults, Math.floor(v.children ?? 0)));
	const infants = Math.max(0, Math.min(MAX_INFANTS, Math.floor(v.infants ?? 0)));
	return {
		q: v.q ?? "",
		geo: v.geo ?? "",
		from: v.from ?? "",
		to: v.to ?? "",
		adults,
		children,
		infants,
		guests: adults + children
	};
}
function serializeValue(v) {
	return `${v.q}|${v.geo ?? ""}|${v.from}|${v.to}|${v.adults}|${v.children}|${v.infants}`;
}
function formatGuestsTrigger(v) {
	const base = guestsLabel(v.adults + v.children);
	if (v.infants > 0) return `${base}, ${plural(v.infants, "нем.", "нем.", "нем.")}`;
	return base;
}
function formatGuestsFull(v) {
	const parts = [guestsLabel(v.adults + v.children)];
	if (v.infants > 0) parts.push(plural(v.infants, "немовля", "немовляти", "немовлят"));
	return parts.join(", ");
}
function RangeCalendarPanel({ from, to, today, onSelectRange, onReset, onClose }) {
	const minDate = today || toISODate(/* @__PURE__ */ new Date());
	const initialDate = (0, import_react.useMemo)(() => {
		const [y, m] = (from || minDate).split("-").map(Number);
		return {
			year: y && Number.isFinite(y) ? y : (/* @__PURE__ */ new Date()).getFullYear(),
			month: m && Number.isFinite(m) ? m - 1 : (/* @__PURE__ */ new Date()).getMonth()
		};
	}, [from, minDate]);
	const [viewYear, setViewYear] = (0, import_react.useState)(initialDate.year);
	const [viewMonth, setViewMonth] = (0, import_react.useState)(initialDate.month);
	const shiftMonth = (delta) => {
		const next = new Date(viewYear, viewMonth + delta, 1);
		setViewYear(next.getFullYear());
		setViewMonth(next.getMonth());
	};
	const firstWeekday = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;
	const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
	const nights = from && to ? nightsBetween(from, to) : 0;
	const handleDayClick = (iso) => {
		if (iso < minDate) return;
		if (!from || from && to || iso <= from) {
			onSelectRange(iso, "", false);
			return;
		}
		onSelectRange(from, iso, true);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		role: "dialog",
		"aria-label": "Вибір дат подорожі",
		"data-testid": "search-popover-dates",
		className: "w-full",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-3 flex items-center justify-between gap-2 border-b pb-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-semibold text-foreground",
					children: "Оберіть дати подорожі"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted-foreground",
					children: from && to ? `${fmtDate(from, false)} – ${fmtDate(to, false)} · ${nightsLabel(nights)}` : from ? `Заїзд ${fmtDate(from, false)} — оберіть дату виїзду` : "Оберіть дату заїзду, а потім дату виїзду"
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-label": "Закрити календар",
					onClick: onClose,
					className: "grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" })
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-3 grid grid-cols-2 gap-2 rounded-lg bg-muted/60 p-2 text-xs",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: cn("rounded-md px-2.5 py-1.5", !from || from && to ? "bg-card shadow-xs" : "bg-transparent"),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "block text-[10px] font-medium uppercase tracking-wider text-muted-foreground",
						children: "Заїзд"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-medium text-foreground",
						children: from ? fmtDate(from, true) : "Не обрано"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: cn("rounded-md px-2.5 py-1.5", from && !to ? "bg-card ring-1 ring-primary/40 shadow-xs" : "bg-transparent"),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "block text-[10px] font-medium uppercase tracking-wider text-muted-foreground",
						children: "Виїзд"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-medium text-foreground",
						children: to ? fmtDate(to, true) : "Не обрано"
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-2.5 flex items-center justify-between",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						variant: "ghost",
						size: "icon",
						"aria-label": "Попередній місяць",
						onClick: () => shiftMonth(-1),
						className: "size-8 rounded-full",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "size-4" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-sm font-semibold",
						"data-testid": "calendar-month-label",
						children: [
							MONTHS_FULL[viewMonth],
							" ",
							viewYear
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						variant: "ghost",
						size: "icon",
						"aria-label": "Наступний місяць",
						onClick: () => shiftMonth(1),
						className: "size-8 rounded-full",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "size-4" })
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-7 gap-1 text-center",
				children: [
					WEEKDAYS.map((day) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "py-1 text-[11px] font-medium text-muted-foreground",
						children: day
					}, day)),
					Array.from({ length: firstWeekday }, (_, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {}, `empty-${idx}`)),
					Array.from({ length: daysInMonth }, (_, idx) => {
						const dayNum = idx + 1;
						const iso = toISODate(new Date(viewYear, viewMonth, dayNum));
						const isPast = iso < minDate;
						const isStart = from === iso;
						const isEnd = to === iso;
						const isInRange = Boolean(from && to && iso > from && iso < to);
						const isToday = iso === minDate;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: isPast,
							"data-testid": `calendar-day-${iso}`,
							"aria-label": `${dayNum} ${MONTHS_FULL[viewMonth]} ${viewYear}`,
							"aria-pressed": isStart || isEnd || isInRange,
							onClick: () => handleDayClick(iso),
							className: cn("tabular flex h-9 w-full items-center justify-center rounded-md text-xs font-medium transition-colors", isPast && "cursor-not-allowed text-muted-foreground/35", !isPast && !isStart && !isEnd && !isInRange && "hover:bg-accent", isInRange && "bg-primary/15 text-foreground hover:bg-primary/25", (isStart || isEnd) && "bg-forest-deep text-ink-foreground font-semibold", isToday && !isStart && !isEnd && "ring-1 ring-primary/40"),
							children: dayNum
						}, iso);
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3.5 flex items-center justify-between gap-2 border-t pt-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					type: "button",
					variant: "ghost",
					size: "sm",
					"data-testid": "calendar-reset-dates",
					onClick: onReset,
					className: "text-xs",
					children: "Будь-які дати"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					type: "button",
					size: "sm",
					onClick: onClose,
					className: "text-xs",
					children: "Готово"
				})]
			})
		]
	});
}
function GuestCounterRow({ label, hint, value, min, max, testIdPrefix, onChange }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-center justify-between gap-3 py-2.5",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "min-w-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm font-medium text-foreground",
				children: label
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted-foreground",
				children: hint
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex shrink-0 items-center gap-2.5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"data-testid": `${testIdPrefix}-dec`,
					"aria-label": `Зменшити кількість: ${label}`,
					disabled: value <= min,
					onClick: () => onChange(Math.max(min, value - 1)),
					className: "grid size-8 place-items-center rounded-full border border-input bg-background text-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "size-3.5" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					"data-testid": `${testIdPrefix}-count`,
					className: "tabular w-6 text-center text-sm font-semibold",
					children: value
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"data-testid": `${testIdPrefix}-inc`,
					"aria-label": `Збільшити кількість: ${label}`,
					disabled: value >= max,
					onClick: () => onChange(Math.min(max, value + 1)),
					className: "grid size-8 place-items-center rounded-full border border-input bg-background text-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-3.5" })
				})
			]
		})]
	});
}
function SearchBar({ value, onSubmit, today, resetKey }) {
	const app = useApp();
	const { index, loading } = useUkraineGeo();
	const normalizedProp = (0, import_react.useMemo)(() => normalizeSearchValue(value), [value]);
	const propKey = serializeValue(normalizedProp);
	const [activePanel, setActivePanel] = (0, import_react.useState)(null);
	const [draft, setDraft] = (0, import_react.useState)(normalizedProp);
	const [activeIdx, setActiveIdx] = (0, import_react.useState)(0);
	const containerRef = (0, import_react.useRef)(null);
	const destinationInputRef = (0, import_react.useRef)(null);
	const lastPropKeyRef = (0, import_react.useRef)(propKey);
	const lastResetKeyRef = (0, import_react.useRef)(resetKey ?? 0);
	(0, import_react.useEffect)(() => {
		if (lastPropKeyRef.current !== propKey) {
			lastPropKeyRef.current = propKey;
			setDraft(normalizedProp);
		}
	}, [propKey, normalizedProp]);
	(0, import_react.useEffect)(() => {
		const nextReset = resetKey ?? 0;
		if (lastResetKeyRef.current === nextReset) return;
		lastResetKeyRef.current = nextReset;
		const empty = normalizeSearchValue({
			q: "",
			geo: "",
			from: "",
			to: "",
			adults: 1,
			children: 0,
			infants: 0,
			guests: 1
		});
		lastPropKeyRef.current = serializeValue(empty);
		setDraft(empty);
		setActivePanel(null);
	}, [resetKey]);
	(0, import_react.useEffect)(() => {
		if (activePanel === "destination") destinationInputRef.current?.focus();
	}, [activePanel]);
	(0, import_react.useEffect)(() => {
		if (!activePanel) return;
		const onPointerDown = (e) => {
			if (containerRef.current && !containerRef.current.contains(e.target)) setActivePanel(null);
		};
		const onKeyDown = (e) => {
			if (e.key === "Escape") setActivePanel(null);
		};
		document.addEventListener("mousedown", onPointerDown);
		document.addEventListener("keydown", onKeyDown);
		return () => {
			document.removeEventListener("mousedown", onPointerDown);
			document.removeEventListener("keydown", onKeyDown);
		};
	}, [activePanel]);
	const disabledRegions = (0, import_react.useMemo)(() => app.regions.filter((r) => !r.enabled).map((r) => r.id), [app.regions]);
	const suggestions = (0, import_react.useMemo)(() => {
		if (!index) return [];
		return searchUkraineLocations(index, draft.q, {
			limit: draft.q.trim() ? 8 : 6,
			includeRegions: true,
			disabledRegions
		});
	}, [
		index,
		draft.q,
		disabledRegions
	]);
	(0, import_react.useEffect)(() => {
		setActiveIdx(0);
	}, [draft.q]);
	const togglePanel = (panel) => {
		setActivePanel((current) => current === panel ? null : panel);
	};
	const handleSelectDestination = (item) => {
		setDraft((prev) => ({
			...prev,
			q: item.name,
			geo: item.code
		}));
		setActivePanel(null);
	};
	const handleClearDestination = () => {
		setDraft((prev) => ({
			...prev,
			q: "",
			geo: ""
		}));
	};
	const handleSubmitSearch = () => {
		let finalDraft = draft;
		if (draft.q.trim() && !draft.geo && suggestions[0]) {
			finalDraft = {
				...draft,
				q: suggestions[0].name,
				geo: suggestions[0].code
			};
			setDraft(finalDraft);
		}
		const clean = normalizeSearchValue(finalDraft);
		lastPropKeyRef.current = serializeValue(clean);
		onSubmit(clean);
		setActivePanel(null);
	};
	const handleClearAll = () => {
		const empty = normalizeSearchValue({
			q: "",
			geo: "",
			from: "",
			to: "",
			adults: 1,
			children: 0,
			infants: 0,
			guests: 1
		});
		setDraft(empty);
		lastPropKeyRef.current = serializeValue(empty);
		onSubmit(empty);
		setActivePanel(null);
	};
	const datesDisplay = draft.from && draft.to ? `${fmtDate(draft.from, false)} – ${fmtDate(draft.to, false)}` : draft.from ? `${fmtDate(draft.from, false)} – …` : "Будь-які дати";
	const hasAnySelection = Boolean(draft.q || draft.geo || draft.from || draft.to || draft.adults > 1 || draft.children > 0 || draft.infants > 0);
	const hasQuery = draft.q.trim().length > 0;
	const seg = "flex min-w-0 items-center gap-1.5 px-2 py-2 text-left text-xs transition-colors hover:bg-accent/60 sm:gap-2 sm:px-3 sm:text-sm";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		ref: containerRef,
		className: "relative w-full min-w-0",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "glass flex h-11 w-full min-w-0 items-stretch overflow-hidden rounded-full lg:h-12",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex min-w-0 flex-1 items-stretch divide-x divide-foreground/10",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"data-testid": "search-trigger-destination",
								"aria-label": "Куди їдемо?",
								"aria-expanded": activePanel === "destination",
								"aria-haspopup": "dialog",
								onClick: () => togglePanel("destination"),
								className: cn(seg, "flex-[1.2] pl-3 sm:flex-1 sm:pl-4", activePanel === "destination" && "bg-accent/80"),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "size-3.5 shrink-0 text-primary sm:size-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: cn("truncate", draft.q ? "font-medium" : "text-muted-foreground"),
									children: draft.q || "Куди їдемо?"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"data-testid": "search-trigger-dates",
								"aria-label": "Будь-які дати",
								"aria-expanded": activePanel === "dates",
								"aria-haspopup": "dialog",
								onClick: () => togglePanel("dates"),
								className: cn(seg, "flex-1 sm:flex-none", activePanel === "dates" && "bg-accent/80"),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarDays, { className: "size-3.5 shrink-0 text-primary sm:size-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: cn("truncate", draft.from ? "font-medium text-foreground" : "text-muted-foreground sm:text-foreground"),
									children: datesDisplay
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"data-testid": "search-trigger-guests",
								"aria-label": "Кількість гостей",
								"aria-expanded": activePanel === "guests",
								"aria-haspopup": "dialog",
								onClick: () => togglePanel("guests"),
								className: cn(seg, "shrink-0", activePanel === "guests" && "bg-accent/80"),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "size-3.5 shrink-0 text-primary sm:size-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate",
									children: formatGuestsTrigger(draft)
								})]
							})
						]
					}),
					hasAnySelection && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"data-testid": "search-clear-all",
						"aria-label": "Очистити пошук",
						onClick: handleClearAll,
						className: "grid w-8 shrink-0 place-items-center text-muted-foreground hover:text-foreground sm:w-9",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"data-testid": "search-submit-button",
						"aria-label": "Шукати",
						onClick: handleSubmitSearch,
						className: "m-1 grid aspect-square shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary/90",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "size-4" })
					})
				]
			}),
			activePanel === "destination" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "dialog",
				"aria-label": "Вибір населеного пункту",
				"data-testid": "search-popover-destination",
				className: "glass-sheet absolute left-0 top-full z-50 mt-2.5 w-[min(92vw,26rem)] animate-rise rounded-2xl p-4 text-neutral-950",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-2 flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-sm font-semibold text-foreground",
							children: "Куди їдемо?"
						}), loading && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex items-center gap-1 text-[11px] text-muted-foreground",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-3 animate-spin" }), " Завантаження бази…"]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							ref: destinationInputRef,
							type: "text",
							"data-testid": "destination-input",
							"aria-label": "Пошук населеного пункту",
							value: draft.q,
							onChange: (e) => setDraft((prev) => ({
								...prev,
								q: e.target.value,
								geo: ""
							})),
							onKeyDown: (e) => {
								if (e.key === "ArrowDown" && suggestions.length > 0) {
									e.preventDefault();
									setActiveIdx((i) => (i + 1) % suggestions.length);
								} else if (e.key === "ArrowUp" && suggestions.length > 0) {
									e.preventDefault();
									setActiveIdx((i) => (i - 1 + suggestions.length) % suggestions.length);
								} else if (e.key === "Enter") {
									e.preventDefault();
									if (hasQuery && suggestions[activeIdx]) handleSelectDestination(suggestions[activeIdx]);
									else setActivePanel(null);
								}
							},
							placeholder: "Місто, селище, село або область (напр. Космач)",
							className: cn("h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-hidden transition-colors placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20", "pr-9")
						}), draft.q && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"data-testid": "destination-clear-button",
							"aria-label": "Очистити місце",
							onClick: () => {
								handleClearDestination();
								destinationInputRef.current?.focus();
							},
							className: "absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:text-foreground",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-3.5" })
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-3",
						children: !hasQuery ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground",
							children: "Популярні напрямки"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-1.5",
							children: suggestions.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => handleSelectDestination(item),
								className: "rounded-full border px-3 py-1 text-xs font-medium transition-colors hover:bg-accent",
								children: item.name
							}, item.code))
						})] }) : suggestions.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							role: "listbox",
							"aria-label": "Знайдені населені пункти",
							className: "max-h-60 divide-y overflow-y-auto rounded-lg border bg-background/80",
							children: suggestions.map((item, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "option",
								"aria-selected": idx === activeIdx,
								onClick: () => handleSelectDestination(item),
								className: cn("flex w-full items-start gap-2.5 px-3 py-2 text-left transition-colors", idx === activeIdx ? "bg-accent" : "hover:bg-accent/60"),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "mt-0.5 size-3.5 shrink-0 text-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "min-w-0 flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "block truncate text-sm font-medium",
										children: [item.kind === "settlement" && item.type ? `${settlementShortType(item.type)} ` : "", item.name]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block truncate text-[11px] text-muted-foreground",
										children: item.subtitle
									})]
								})]
							}, item.code))
						}) : !loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "rounded-lg border border-dashed px-3 py-2.5 text-xs text-muted-foreground",
							children: [
								"Населених пунктів за запитом «",
								draft.q.trim(),
								"» не знайдено. Перевірте написання або натисніть кнопку пошуку для пошуку за назвою об'єкта."
							]
						}) : null
					})
				]
			}),
			activePanel === "dates" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "glass-sheet absolute left-1/2 top-full z-50 mt-2.5 w-[min(92vw,22rem)] -translate-x-1/2 animate-rise rounded-2xl p-4 text-neutral-950",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RangeCalendarPanel, {
					from: draft.from,
					to: draft.to,
					today,
					onSelectRange: (nextFrom, nextTo, shouldClose) => {
						setDraft((prev) => ({
							...prev,
							from: nextFrom,
							to: nextTo
						}));
						if (shouldClose) setActivePanel(null);
					},
					onReset: () => {
						setDraft((prev) => ({
							...prev,
							from: "",
							to: ""
						}));
						setActivePanel(null);
					},
					onClose: () => setActivePanel(null)
				})
			}),
			activePanel === "guests" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "dialog",
				"aria-label": "Вибір кількості гостей",
				"data-testid": "search-popover-guests",
				className: "glass-sheet absolute right-0 top-full z-50 mt-2.5 w-[min(92vw,21rem)] animate-rise rounded-2xl p-4 text-neutral-950",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-1 flex items-center justify-between border-b pb-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-semibold text-foreground",
							children: "Кількість гостей"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-muted-foreground",
							children: ["Разом: ", formatGuestsFull(draft)]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-label": "Закрити вибір гостей",
							onClick: () => setActivePanel(null),
							className: "grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" })
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "divide-y",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GuestCounterRow, {
								label: "Дорослі",
								hint: "Від 13 років",
								value: draft.adults,
								min: 1,
								max: MAX_GUESTS - draft.children,
								testIdPrefix: "guests-adults",
								onChange: (adults) => setDraft((prev) => ({
									...prev,
									adults,
									guests: adults + prev.children
								}))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GuestCounterRow, {
								label: "Діти",
								hint: "Віком 2–12 років",
								value: draft.children,
								min: 0,
								max: MAX_GUESTS - draft.adults,
								testIdPrefix: "guests-children",
								onChange: (children) => setDraft((prev) => ({
									...prev,
									children,
									guests: prev.adults + children
								}))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GuestCounterRow, {
								label: "Немовлята",
								hint: "До 2 років",
								value: draft.infants,
								min: 0,
								max: MAX_INFANTS,
								testIdPrefix: "guests-infants",
								onChange: (infants) => setDraft((prev) => ({
									...prev,
									infants
								}))
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3 flex items-center justify-between gap-2 border-t pt-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							variant: "ghost",
							size: "sm",
							"data-testid": "guests-reset-button",
							onClick: () => setDraft((prev) => ({
								...prev,
								adults: 1,
								children: 0,
								infants: 0,
								guests: 1
							})),
							className: "text-xs",
							children: "Скинути"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							size: "sm",
							"data-testid": "guests-done-button",
							onClick: () => setActivePanel(null),
							className: "text-xs",
							children: "Готово"
						})]
					})
				]
			})
		]
	});
}
var route = getRouteApi("/");
var PRICE_CAP = 7e3;
var EMPTY_STRINGS = [];
var FILTER_AMENITIES = [
	"wifi",
	"parking",
	"kitchen",
	"pets",
	"sauna",
	"hottub",
	"ac",
	"electricity",
	"water",
	"lake",
	"fireplace"
];
var FILTER_FEATURES = [
	"Вид на гори",
	"Біля води",
	"Історичний центр",
	"Самостійне заселення",
	"Закрита територія",
	"Дика природа"
];
function SelectedCard({ listing, region, pinPosition, safeInsets, onClose }) {
	const def = CATEGORY_MAP[listing.category];
	const cardRef = (0, import_react.useRef)(null);
	const [imgFailed, setImgFailed] = (0, import_react.useState)(false);
	const [cardSize, setCardSize] = (0, import_react.useState)({
		width: 336,
		height: 172
	});
	(0, import_react.useEffect)(() => {
		setImgFailed(false);
	}, [listing.id, listing.photos]);
	(0, import_react.useEffect)(() => {
		const node = cardRef.current;
		if (!node || typeof ResizeObserver === "undefined") return;
		const sync = () => {
			const rect = node.getBoundingClientRect();
			if (rect.width > 0 && rect.height > 0) setCardSize((prev) => Math.abs(prev.width - rect.width) > 2 || Math.abs(prev.height - rect.height) > 2 ? {
				width: Math.round(rect.width),
				height: Math.round(rect.height)
			} : prev);
		};
		sync();
		const ro = new ResizeObserver(sync);
		ro.observe(node);
		return () => ro.disconnect();
	}, [listing.id]);
	(0, import_react.useEffect)(() => {
		const onKeyDown = (e) => {
			if (e.key === "Escape") onClose();
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [onClose]);
	const viewportWidth = pinPosition?.viewportWidth || (typeof window !== "undefined" ? window.innerWidth : 1024);
	const viewportHeight = pinPosition?.viewportHeight || (typeof window !== "undefined" ? window.innerHeight : 768);
	const placement = (0, import_react.useMemo)(() => {
		return computePopupPlacement({
			pinX: pinPosition && pinPosition.id === listing.id ? pinPosition.x : viewportWidth / 2,
			pinY: pinPosition && pinPosition.id === listing.id ? pinPosition.y : viewportHeight - safeInsets.bottom,
			viewportWidth,
			viewportHeight,
			insets: safeInsets,
			cardWidth: 336,
			cardHeight: cardSize.height
		});
	}, [
		pinPosition,
		listing.id,
		viewportWidth,
		viewportHeight,
		safeInsets,
		cardSize.height
	]);
	const coverPhoto = !imgFailed && listing.photos[0] ? listing.photos[0] : "";
	const primaryFeature = listing.features[0] ?? "";
	const locationText = region ? `${listing.city}, ${region} обл.` : listing.city;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		ref: cardRef,
		role: "dialog",
		"aria-label": `Картка об'єкта: ${listing.title}`,
		"data-testid": "map-card",
		"data-popup-side": placement.side,
		style: {
			left: `${placement.left}px`,
			top: `${placement.top}px`,
			width: `${placement.width}px`
		},
		onClick: (e) => e.stopPropagation(),
		className: "glass-sheet fixed z-[35] animate-rise rounded-2xl text-card-foreground",
		children: [
			placement.side === "right" && placement.arrowOffset !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				"aria-hidden": "true",
				style: { top: `${placement.arrowOffset}px` },
				className: "pointer-events-none absolute -left-1.5 size-3 -translate-y-1/2 rotate-45 border-b border-l border-white/70 bg-white/80"
			}),
			placement.side === "left" && placement.arrowOffset !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				"aria-hidden": "true",
				style: { top: `${placement.arrowOffset}px` },
				className: "pointer-events-none absolute -right-1.5 size-3 -translate-y-1/2 rotate-45 border-r border-t border-white/70 bg-white/80"
			}),
			placement.side === "top" && placement.arrowOffset !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				"aria-hidden": "true",
				style: { left: `${placement.arrowOffset}px` },
				className: "pointer-events-none absolute -bottom-1.5 size-3 -translate-x-1/2 rotate-45 border-b border-r border-white/70 bg-white/80"
			}),
			placement.side === "bottom" && placement.arrowOffset !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				"aria-hidden": "true",
				style: { left: `${placement.arrowOffset}px` },
				className: "pointer-events-none absolute -top-1.5 size-3 -translate-x-1/2 rotate-45 border-l border-t border-white/70 bg-white/80"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative overflow-hidden rounded-2xl",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: "/listing/$id",
					params: { id: listing.id },
					className: "grid grid-cols-[7.25rem_minmax(0,1fr)] sm:grid-cols-[8.25rem_minmax(0,1fr)]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "relative min-h-[8.5rem] w-full bg-secondary",
						children: coverPhoto ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: coverPhoto,
							alt: listing.title,
							width: 1400,
							height: 933,
							referrerPolicy: "no-referrer",
							onError: () => setImgFailed(true),
							className: "size-full object-cover"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid size-full place-items-center bg-secondary text-muted-foreground",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CategoryIcon, {
								id: listing.category,
								className: "size-7 opacity-60"
							})
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex min-w-0 flex-col gap-1 p-3 pr-10",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex w-fit max-w-full items-center gap-1 truncate rounded-full bg-secondary px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-secondary-foreground",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CategoryIcon, {
									id: listing.category,
									className: "size-3 shrink-0"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate",
									children: def.label
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "line-clamp-2 font-sans text-[14.5px] font-semibold leading-snug tracking-normal text-foreground",
								children: listing.title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "flex items-center gap-1 text-xs text-muted-foreground",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "size-3 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate",
									children: locationText
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11.5px] text-muted-foreground",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "size-3 shrink-0" }),
										"до ",
										listing.guests
									]
								}), primaryFeature && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "truncate",
									children: ["· ", primaryFeature]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-auto flex items-end justify-between gap-2 pt-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "min-w-0 text-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "tabular font-display text-base font-semibold text-foreground sm:text-lg",
											children: money(listing.price, listing.currency)
										}),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11.5px] text-muted-foreground",
											children: def.unit
										})
									]
								}), listing.rating > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "tabular flex shrink-0 items-center gap-1 text-xs font-medium text-foreground",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "size-3.5 fill-ember text-ember" }), listing.rating.toFixed(1)]
								})]
							})
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "absolute right-2 top-2 flex flex-col gap-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": "Закрити картку",
						onClick: (e) => {
							e.preventDefault();
							e.stopPropagation();
							onClose();
						},
						className: "grid size-7 place-items-center rounded-full border border-foreground/10 bg-card/90 text-foreground shadow-xs transition-colors hover:bg-accent",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-3.5" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FavButton, {
						id: listing.id,
						className: "size-7 border border-foreground/10 bg-card/90 shadow-xs"
					})]
				})]
			})
		]
	}, listing.id);
}
function HomePage() {
	const app = useApp();
	const locks = useBookingLocks();
	const catalogSync = useCatalogSync();
	const hydrated = useHydrated();
	const { index: geoIndex } = useUkraineGeo();
	const search = route.useSearch();
	const navigate = route.useNavigate();
	const headerRef = (0, import_react.useRef)(null);
	const switcherRef = (0, import_react.useRef)(null);
	const [selectedId, setSelectedId] = (0, import_react.useState)(null);
	const [selectedPinPos, setSelectedPinPos] = (0, import_react.useState)(null);
	const [filtersOpen, setFiltersOpen] = (0, import_react.useState)(false);
	const [searchResetKey, setSearchResetKey] = (0, import_react.useState)(0);
	const [mapResetKey, setMapResetKey] = (0, import_react.useState)(0);
	const [safeInsets, setSafeInsets] = (0, import_react.useState)(() => computeDefaultSafeInsets(typeof window !== "undefined" ? window.innerWidth : 1024, typeof window !== "undefined" ? window.innerHeight : 768));
	const [focus, setFocus] = (0, import_react.useState)(null);
	const [userLocation, setUserLocation] = (0, import_react.useState)(() => {
		const saved = readStoredUserLocation();
		return saved ? {
			lat: saved.lat,
			lng: saved.lng,
			label: saved.label,
			...saved.accuracyMeters !== void 0 ? { accuracyMeters: saved.accuracyMeters } : {}
		} : null;
	});
	const [locatingUser, setLocatingUser] = (0, import_react.useState)(false);
	const lastFocusedKey = (0, import_react.useRef)("");
	const isList = search.view === "list";
	const maxPrice = search.max ?? PRICE_CAP;
	const selectedAmenities = search.amenities ?? EMPTY_STRINGS;
	const selectedFeatures = search.features ?? EMPTY_STRINGS;
	const activeFilterCount = (search.max ? 1 : 0) + selectedAmenities.length + selectedFeatures.length;
	const hasActiveSearchOrFilters = Boolean(search.cat || search.q?.trim() || search.geo || search.max || search.guests && search.guests > 1 || search.adults && search.adults > 1 || search.children && search.children > 0 || search.infants && search.infants > 0 || search.from || search.to || selectedAmenities.length > 0 || selectedFeatures.length > 0);
	const handleSelectedPinPosition = (0, import_react.useCallback)((next) => {
		setSelectedPinPos((prev) => {
			if (prev === null && next === null) return prev;
			if (prev && next && prev.id === next.id && prev.x === next.x && prev.y === next.y && prev.viewportWidth === next.viewportWidth && prev.viewportHeight === next.viewportHeight) return prev;
			return next;
		});
	}, []);
	const measureSafeInsets = (0, import_react.useCallback)(() => {
		if (typeof window === "undefined") return;
		const vw = window.innerWidth || 1024;
		const vh = window.innerHeight || 768;
		const headerRect = headerRef.current?.getBoundingClientRect();
		const switcherRect = switcherRef.current?.getBoundingClientRect();
		const next = computeDefaultSafeInsets(vw, vh, headerRect && headerRect.height > 0 ? headerRect.bottom : void 0, switcherRect && switcherRect.height > 0 ? Math.max(0, vh - switcherRect.top) : void 0);
		setSafeInsets((prev) => prev.top === next.top && prev.bottom === next.bottom && prev.left === next.left && prev.right === next.right ? prev : next);
	}, []);
	(0, import_react.useEffect)(() => {
		measureSafeInsets();
		const raf = window.requestAnimationFrame(measureSafeInsets);
		const observers = [];
		if (typeof ResizeObserver !== "undefined") {
			const ro = new ResizeObserver(measureSafeInsets);
			if (headerRef.current) ro.observe(headerRef.current);
			if (switcherRef.current) ro.observe(switcherRef.current);
			observers.push(ro);
		}
		let orientationTimer = null;
		const onOrientation = () => {
			if (orientationTimer !== null) window.clearTimeout(orientationTimer);
			orientationTimer = window.setTimeout(() => {
				orientationTimer = null;
				measureSafeInsets();
			}, 200);
		};
		window.addEventListener("resize", measureSafeInsets, { passive: true });
		window.addEventListener("orientationchange", onOrientation);
		return () => {
			window.cancelAnimationFrame(raf);
			if (orientationTimer !== null) window.clearTimeout(orientationTimer);
			observers.forEach((ro) => ro.disconnect());
			window.removeEventListener("resize", measureSafeInsets);
			window.removeEventListener("orientationchange", onOrientation);
		};
	}, [measureSafeInsets, isList]);
	(0, import_react.useEffect)(() => {
		if (!selectedId || isList) setSelectedPinPos(null);
	}, [selectedId, isList]);
	const regionName = (id) => app.regions.find((r) => r.id === id)?.name ?? "";
	const setSearch = (0, import_react.useCallback)((patch) => {
		navigate({
			to: "/",
			search: (prev) => mergeSearch(prev, patch),
			replace: true
		});
	}, [navigate]);
	const retryCatalogLoad = (0, import_react.useCallback)(() => {
		refreshFromSupabase();
	}, []);
	const resetAllFilters = (0, import_react.useCallback)(() => {
		setSelectedId(null);
		setSelectedPinPos(null);
		setFocus(null);
		setUserLocation(null);
		saveStoredUserLocation(null);
		saveActiveSearchContext({});
		lastFocusedKey.current = "";
		setFiltersOpen(false);
		setSearchResetKey((k) => k + 1);
		setMapResetKey((k) => k + 1);
		navigate({
			to: "/",
			search: isList ? { view: "list" } : {},
			replace: true
		});
		if (isSupabaseConfigured()) refreshFromSupabase();
	}, [isList, navigate]);
	(0, import_react.useEffect)(() => {
		saveActiveSearchContext({
			...search.q ? { q: search.q } : {},
			...search.geo ? { geo: search.geo } : {},
			...search.radius ? { radius: search.radius } : {},
			...search.from ? { from: search.from } : {},
			...search.to ? { to: search.to } : {},
			...search.guests ? { guests: search.guests } : {},
			...search.adults ? { adults: search.adults } : {},
			...search.children ? { children: search.children } : {},
			...search.infants ? { infants: search.infants } : {},
			...search.view ? { view: search.view } : {},
			...search.cat ? { cat: search.cat } : {}
		});
	}, [
		search.q,
		search.geo,
		search.radius,
		search.from,
		search.to,
		search.guests,
		search.adults,
		search.children,
		search.infants,
		search.view,
		search.cat
	]);
	const toggleFilterItem = (key, item) => {
		const current = key === "amenities" ? selectedAmenities : selectedFeatures;
		const next = current.includes(item) ? current.filter((x) => x !== item) : [...current, item];
		setSearch({ [key]: next });
	};
	const disabledRegions = (0, import_react.useMemo)(() => app.regions.filter((r) => !r.enabled).map((r) => r.id), [app.regions]);
	const activeLocation = (0, import_react.useMemo)(() => {
		if (!geoIndex || !search.geo && !search.q?.trim()) return null;
		return resolveLocationTarget(geoIndex, {
			geoCode: search.geo,
			query: search.q,
			disabledRegions
		});
	}, [
		geoIndex,
		search.geo,
		search.q,
		disabledRegions
	]);
	const activeRadiusKm = (0, import_react.useMemo)(() => {
		if (!activeLocation || activeLocation.kind !== "settlement") return 0;
		return search.radius ?? defaultRadiusForSettlement(activeLocation.type);
	}, [activeLocation, search.radius]);
	(0, import_react.useEffect)(() => {
		if (!activeLocation) {
			lastFocusedKey.current = "";
			setFocus(null);
			return;
		}
		const focusKey = `${activeLocation.code}:${activeRadiusKm}`;
		if (lastFocusedKey.current === focusKey) return;
		lastFocusedKey.current = focusKey;
		const baseZoom = defaultZoomForTarget(activeLocation);
		const adjustedZoom = activeLocation.kind === "settlement" && activeRadiusKm >= 40 ? Math.min(baseZoom, 10) : activeLocation.kind === "settlement" && activeRadiusKm >= 25 ? Math.min(baseZoom, 10.75) : baseZoom;
		setFocus({
			lat: activeLocation.lat,
			lng: activeLocation.lng,
			zoom: adjustedZoom,
			key: Date.now()
		});
	}, [activeLocation, activeRadiusKm]);
	const nearbySettlements = (0, import_react.useMemo)(() => {
		if (!geoIndex || !activeLocation || activeLocation.kind !== "settlement") return [];
		return findNearbySettlements(geoIndex, activeLocation.lat, activeLocation.lng, {
			radiusKm: 30,
			limit: 6,
			excludeCode: activeLocation.code,
			disabledRegions
		});
	}, [
		geoIndex,
		activeLocation,
		disabledRegions
	]);
	const selectedMapPlace = (0, import_react.useMemo)(() => {
		if (!activeLocation || activeLocation.kind !== "settlement") return null;
		return {
			name: `${activeLocation.type ? `${settlementShortType(activeLocation.type)} ` : ""}${activeLocation.name}`,
			subtitle: activeLocation.subtitle,
			lat: activeLocation.lat,
			lng: activeLocation.lng,
			radiusKm: activeRadiusKm
		};
	}, [activeLocation, activeRadiusKm]);
	const session = useAuthSession();
	const showDemo = false;
	const allowTest = canUseTestMode(app, session);
	const visibleCatalogListings = (0, import_react.useMemo)(() => app.listings.filter((l) => isVisibleToTravelers(l, app.disabledCategories, disabledRegions, showDemo, allowTest)), [
		app.listings,
		app.disabledCategories,
		disabledRegions,
		showDemo,
		allowTest
	]);
	const results = (0, import_react.useMemo)(() => {
		const rawNeedle = (search.q ?? "").replace(/область/gi, "").trim();
		const foldedNeedle = rawNeedle ? foldCyrillic(rawNeedle) : "";
		const activeNameFold = activeLocation ? foldCyrillic(activeLocation.name) : "";
		return visibleCatalogListings.filter((l) => {
			if (search.cat && l.category !== search.cat) return false;
			if (search.max && l.price > search.max) return false;
			if (search.guests && l.guests < search.guests) return false;
			if (selectedAmenities.length && !selectedAmenities.every((a) => l.amenities.includes(a))) return false;
			if (selectedFeatures.length && !selectedFeatures.every((f) => l.features.includes(f))) return false;
			if (search.from && search.to && bookingIssue(l, getLockedBookingsForAvailability(l.id, app.bookings), search.from, search.to, search.guests ?? 1)) return false;
			if (activeLocation) {
				if (activeLocation.kind === "region") return l.region === activeLocation.regionId;
				if (foldCyrillic(l.city) === activeNameFold && l.region === activeLocation.regionId) return true;
				return haversineKm(activeLocation.lat, activeLocation.lng, l.lat, l.lng) <= activeRadiusKm;
			}
			if (foldedNeedle) {
				const region = foldCyrillic(app.regions.find((r) => r.id === l.region)?.name ?? "");
				const featuresText = foldCyrillic(l.features.join(" "));
				if (!foldCyrillic(l.city).includes(foldedNeedle) && !region.includes(foldedNeedle) && !foldCyrillic(l.title).includes(foldedNeedle) && !foldCyrillic(l.address).includes(foldedNeedle) && !featuresText.includes(foldedNeedle)) return false;
			}
			return true;
		});
	}, [
		visibleCatalogListings,
		app.bookings,
		app.regions,
		search,
		selectedAmenities,
		selectedFeatures,
		activeLocation,
		activeRadiusKm,
		locks
	]);
	const isWaitingForInitialSupabaseLoad = isSupabaseConfigured() && catalogSync.lastLoadedAt === null && catalogSync.status !== "error";
	const isInitialLoading = catalogSync.status === "loading" && catalogSync.lastLoadedAt === null || isWaitingForInitialSupabaseLoad;
	const isBlockingError = catalogSync.status === "error" && (catalogSync.lastLoadedAt === null || visibleCatalogListings.length === 0);
	const displayedListings = isInitialLoading || isBlockingError ? [] : results;
	const selected = displayedListings.find((l) => l.id === selectedId) ?? null;
	const derivedAdults = search.adults ?? search.guests ?? 1;
	const derivedChildren = search.children ?? 0;
	const derivedInfants = search.infants ?? 0;
	const value = {
		q: search.q ?? "",
		geo: search.geo ?? "",
		from: search.from ?? "",
		to: search.to ?? "",
		adults: derivedAdults,
		children: derivedChildren,
		infants: derivedInfants,
		guests: derivedAdults + derivedChildren
	};
	const onSearch = (v) => {
		setSearch({
			q: v.q,
			geo: v.geo ?? "",
			radius: 0,
			from: v.from,
			to: v.to,
			adults: v.adults,
			children: v.children,
			infants: v.infants,
			guests: v.adults + v.children
		});
		setSelectedId(null);
	};
	const selectNearby = (s) => {
		setSelectedId(null);
		setSearch({
			q: s.name,
			geo: s.code,
			radius: 0
		});
	};
	const locateUser = (0, import_react.useCallback)(() => {
		setLocatingUser(true);
		(async () => {
			const gpsRes = await detectUserLocationAndSettlement({
				geoIndex,
				disabledRegions
			});
			let res = gpsRes;
			if (!res.ok) {
				const ipRes = await detectApproximateLocationByIp({
					geoIndex,
					disabledRegions
				});
				if (ipRes.ok) res = ipRes;
				else {
					toast.error(gpsRes.blockedByPolicy ? "Геолокація обмежена у вікні перегляду. Відкрийте сайт у новій вкладці браузера або введіть місто в пошук." : gpsRes.message);
					return;
				}
			}
			const { location, inUkraine, approximate, message } = res;
			setUserLocation({
				lat: location.lat,
				lng: location.lng,
				label: location.label,
				...location.accuracyMeters !== void 0 ? { accuracyMeters: location.accuracyMeters } : {}
			});
			setSelectedId(null);
			if (inUkraine && location.settlementName && location.settlementCode) {
				const radius = location.radiusKm ?? 25;
				lastFocusedKey.current = `${location.settlementCode}:${radius}`;
				setSearch({
					q: location.settlementName,
					geo: location.settlementCode,
					radius
				});
				setFocus({
					lat: location.lat,
					lng: location.lng,
					zoom: approximate ? 10.5 : 11.5,
					key: Date.now()
				});
				if (approximate) toast.info(!gpsRes.ok && gpsRes.reason === "permission_denied" && !gpsRes.blockedByPolicy ? `${message} (приблизно за IP — дозвольте GPS у налаштуваннях браузера для точної локації).` : `${message} (приблизно за IP).`);
				else toast.success(message);
			} else {
				if (location.settlementName) setSearch({
					q: location.settlementName,
					geo: "",
					radius: 0
				});
				setFocus({
					lat: location.lat,
					lng: location.lng,
					zoom: approximate ? 10 : 11,
					key: Date.now()
				});
				toast.info(message);
			}
		})().finally(() => {
			setLocatingUser(false);
		});
	}, [
		geoIndex,
		disabledRegions,
		setSearch
	]);
	const { t } = useI18n();
	const enabledCategories = CATEGORIES.filter((c) => !app.disabledCategories.includes(c.id));
	const chip = "flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors sm:text-sm lg:h-9 lg:px-3.5";
	const territoryLabel = activeLocation ? activeLocation.kind === "settlement" ? `${activeLocation.type ? `${settlementShortType(activeLocation.type)} ` : ""}${activeLocation.name} · ${activeRadiusKm} км` : activeLocation.name : "Україна";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("relative bg-background", isList ? "min-h-dvh" : "h-dvh overflow-hidden"),
		children: [
			!isList && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExploreMap, {
				listings: displayedListings,
				selectedId,
				favorites: app.favorites,
				focus,
				selectedPlace: selectedMapPlace,
				userLocation,
				locatingUser,
				safeInsets,
				resetViewKey: mapResetKey,
				onSelect: setSelectedId,
				onLocateUser: locateUser,
				onSelectedPinPosition: handleSelectedPinPosition
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				ref: headerRef,
				className: cn("pointer-events-none inset-x-0 top-0 z-40 px-3 pt-[calc(env(safe-area-inset-top,0px)+0.75rem)] sm:px-5", isList ? "sticky border-b bg-background/85 pb-3 backdrop-blur-xl" : "absolute"),
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative z-30 grid grid-cols-[auto_1fr_auto] items-center gap-2 sm:gap-3 md:grid-cols-[auto_minmax(0,1fr)_auto_auto] [&>*]:pointer-events-auto",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "glass flex h-11 items-center rounded-full pl-1.5 pr-4 lg:h-12",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Logo, { sub: "TRAVEL" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "order-last col-span-3 min-w-0 md:order-none md:col-span-1 md:mx-auto md:w-full md:max-w-xl lg:max-w-2xl",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBar, {
									value,
									onSubmit: onSearch,
									today: hydrated ? toISODate(/* @__PURE__ */ new Date()) : "",
									resetKey: searchResetKey
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/about",
								"data-testid": "nav-about-link",
								className: "glass col-start-2 row-start-1 flex h-11 shrink-0 items-center justify-self-center whitespace-nowrap rounded-full px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-card sm:px-4 sm:text-sm md:col-start-3 md:row-start-1 lg:h-12 lg:px-5",
								children: "Про нас"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "glass col-start-3 row-start-1 flex h-11 items-center gap-1 justify-self-end rounded-full px-1 md:col-start-4 lg:h-12 lg:px-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "hidden items-center gap-0.5 lg:flex",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TravelNavLinks, {})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PWAInstallButton, {
										compact: true,
										className: "hidden h-9 rounded-full border-0 bg-transparent px-2.5 hover:bg-white/60 xl:inline-flex"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RoleMenu, {
										compact: true,
										className: "h-9 border-0 bg-transparent shadow-none"
									})
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-2 flex items-center gap-2 [&>*]:pointer-events-auto",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "glass-soft no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto rounded-full p-1",
							role: "tablist",
							"aria-label": "Категорії",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "tab",
								"aria-selected": !search.cat,
								onClick: () => setSearch({ cat: "" }),
								className: cn(chip, !search.cat ? "bg-forest-deep text-ink-foreground shadow-xs" : "hover:bg-white/60"),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutGrid, { className: "size-3.5" }), t("common.all")]
							}), enabledCategories.map((c) => {
								const on = search.cat === c.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									role: "tab",
									"aria-selected": on,
									onClick: () => setSearch({ cat: on ? "" : c.id }),
									className: cn(chip, on ? "bg-forest-deep text-ink-foreground shadow-xs" : "hover:bg-white/60"),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CategoryIcon, {
										id: c.id,
										className: "size-3.5"
									}), c.plural]
								}, c.id);
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Popover, {
							open: filtersOpen,
							onOpenChange: setFiltersOpen,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PopoverTrigger, {
								asChild: true,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"data-testid": "filters-popover-trigger",
									className: cn("glass flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-all hover:bg-white/75 sm:text-sm lg:h-11 lg:px-4", activeFilterCount > 0 && "border-ember ring-1 ring-ember/40"),
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "size-3.5" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "hidden sm:inline",
											children: activeFilterCount > 0 ? selectedAmenities.length === 0 && selectedFeatures.length === 0 && search.max ? `до ${money(search.max)}` : `${t("home.filters")} (${activeFilterCount})` : t("home.filters")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "sr-only sm:hidden",
											children: t("home.filters")
										})
									]
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(PopoverContent, {
								align: "end",
								sideOffset: 10,
								className: "glass-sheet max-h-[75dvh] w-80 overflow-y-auto rounded-2xl border-white/75",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-medium",
										children: "Ціна за ніч"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "tabular mt-1 text-2xl font-display font-semibold",
										children: maxPrice >= PRICE_CAP ? "Будь-яка" : `до ${money(maxPrice)}`
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Slider, {
										className: "mt-4",
										min: 200,
										max: PRICE_CAP,
										step: 100,
										value: [maxPrice],
										"aria-label": "Максимальна ціна",
										onValueChange: (v) => setSearch({ max: (v[0] ?? PRICE_CAP) >= PRICE_CAP ? 0 : v[0] ?? 0 })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-2 flex justify-between text-xs text-muted-foreground",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "200 ₴" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "7 000 ₴+" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-4 border-t pt-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground",
											children: "Зручності"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex flex-wrap gap-1.5",
											children: FILTER_AMENITIES.map((a) => {
												const on = selectedAmenities.includes(a);
												return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													"aria-pressed": on,
													onClick: () => toggleFilterItem("amenities", a),
													className: cn("rounded-full border px-2.5 py-1 text-xs transition-colors", on ? "border-forest-deep bg-forest-deep text-ink-foreground" : "bg-background hover:bg-accent"),
													children: AMENITY_LABELS[a] ?? a
												}, a);
											})
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-4 border-t pt-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground",
											children: "Особливості"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex flex-wrap gap-1.5",
											children: FILTER_FEATURES.map((f) => {
												const on = selectedFeatures.includes(f);
												return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													"aria-pressed": on,
													onClick: () => toggleFilterItem("features", f),
													className: cn("rounded-full border px-2.5 py-1 text-xs transition-colors", on ? "border-forest-deep bg-forest-deep text-ink-foreground" : "bg-background hover:bg-accent"),
													children: f
												}, f);
											})
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										variant: "outline",
										size: "sm",
										"data-testid": "popover-reset-filters",
										className: "mt-4 w-full",
										onClick: resetAllFilters,
										children: "Скинути фільтри"
									})
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-2 flex flex-wrap items-center gap-2 [&>*]:pointer-events-auto",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "glass-soft inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-neutral-900",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "size-3 shrink-0 text-[#0F4C45]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									territoryLabel,
									" ·",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"data-testid": "result-count",
										children: isInitialLoading ? "завантаження…" : isBlockingError ? "помилка завантаження" : plural(displayedListings.length, "об'єкт", "об'єкти", "об'єктів")
									})
								] })]
							}),
							catalogSync.status === "error" && !isBlockingError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: retryCatalogLoad,
								className: "glass inline-flex items-center gap-1.5 rounded-full border border-destructive/30 px-3 py-1 text-xs font-medium text-destructive transition-colors hover:bg-card",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "size-3" }), "Оновити каталог"]
							}),
							activeLocation && activeLocation.kind === "settlement" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "glass no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-full px-2 py-1 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "hidden shrink-0 text-muted-foreground sm:inline",
										children: [activeLocation.subtitle, " ·"]
									}),
									[
										15,
										30,
										50
									].map((km) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setSearch({ radius: km }),
										className: cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors", activeRadiusKm === km ? "bg-forest-deep text-ink-foreground" : "hover:bg-accent"),
										children: [km, " км"]
									}, km)),
									nearbySettlements.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mx-0.5 shrink-0 text-muted-foreground",
										children: "Поруч:"
									}), nearbySettlements.slice(0, 4).map(({ settlement, distanceKm }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => selectNearby(settlement),
										className: "shrink-0 rounded-full border border-foreground/15 bg-card/70 px-2 py-0.5 text-[11px] transition-colors hover:bg-accent",
										children: [
											settlement.name,
											" (",
											distanceKm,
											" км)"
										]
									}, settlement.code))] })
								]
							})
						]
					})
				]
			}),
			isList && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				className: "mx-auto max-w-7xl px-3 pb-28 pt-5 sm:px-5",
				children: isInitialLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					"data-testid": "catalog-loading-state",
					role: "status",
					"aria-live": "polite",
					className: "flex min-h-[42vh] flex-col items-center justify-center gap-3 rounded-2xl border bg-card/60 p-8 text-center",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-7 animate-spin text-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-medium text-foreground",
						children: "Завантаження об'єктів…"
					})]
				}) : isBlockingError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
					title: "Не вдалося завантажити об'єкти",
					text: catalogSync.error ?? "Помилка з'єднання з базою даних. Перевірте інтернет-з'єднання та спробуйте ще раз.",
					action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap justify-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							"data-testid": "catalog-retry-button",
							variant: "default",
							disabled: catalogSync.refreshing,
							onClick: retryCatalogLoad,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: cn("mr-1.5 size-4", catalogSync.refreshing && "animate-spin") }), "Спробувати ще раз"]
						}), hasActiveSearchOrFilters && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							"data-testid": "list-reset-filters",
							onClick: resetAllFilters,
							children: "Скинути фільтри"
						})]
					})
				}) : displayedListings.length === 0 && !hasActiveSearchOrFilters ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
					title: "Поки що немає об'єктів",
					text: "Перші реальні об'єкти з'являться тут автоматично, щойно власники опублікують їх на платформі ROVVELA.",
					action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap justify-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							asChild: true,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/host/add",
								children: "Додати перший об'єкт"
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							"data-testid": "catalog-refresh-button",
							disabled: catalogSync.refreshing,
							onClick: retryCatalogLoad,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: cn("mr-1.5 size-4", catalogSync.refreshing && "animate-spin") }), "Оновити список"]
						})]
					})
				}) : displayedListings.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
					title: "Нічого не знайдено",
					text: activeLocation && activeLocation.kind === "settlement" ? `У межах ${activeRadiusKm} км від «${activeLocation.name}» (${activeLocation.subtitle}) поки немає опублікованих об'єктів. Розширте радіус або оберіть сусідній населений пункт.` : "Спробуйте іншу категорію, вищу ціну або інше місце.",
					action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap justify-center gap-2",
						children: [
							activeLocation && activeLocation.kind === "settlement" && activeRadiusKm < 50 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "default",
								onClick: () => setSearch({ radius: 50 }),
								children: "Розширити до 50 км"
							}),
							nearbySettlements.slice(0, 3).map(({ settlement, distanceKm }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "outline",
								size: "sm",
								onClick: () => selectNearby(settlement),
								children: [
									settlement.name,
									" (",
									distanceKm,
									" км)"
								]
							}, settlement.code)),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "outline",
								"data-testid": "list-reset-filters",
								onClick: resetAllFilters,
								children: "Скинути фільтри"
							})
						]
					})
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
					children: displayedListings.map((l, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ListingCard, {
						listing: l,
						eager: i < 4
					}, l.id))
				})
			}),
			!isList && selected && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectedCard, {
				listing: selected,
				region: regionName(selected.region),
				pinPosition: selectedPinPos,
				safeInsets,
				onClose: () => setSelectedId(null)
			}),
			!isList && isInitialLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				"data-testid": "map-loading-overlay",
				role: "status",
				"aria-live": "polite",
				className: "glass absolute left-1/2 top-1/2 z-10 flex w-[min(90vw,18rem)] -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-2.5 rounded-xl px-5 py-4 text-center",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin text-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-medium",
					children: "Завантаження об'єктів…"
				})]
			}),
			!isList && isBlockingError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				"data-testid": "map-error-overlay",
				role: "alert",
				className: "glass absolute left-1/2 top-1/2 z-10 w-[min(92vw,24rem)] -translate-x-1/2 -translate-y-1/2 rounded-xl p-5 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mx-auto mb-2 grid size-9 place-items-center rounded-full bg-destructive/10 text-destructive",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "size-4" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-medium",
						children: "Не вдалося завантажити об'єкти"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-xs text-muted-foreground",
						children: catalogSync.error ?? "Помилка з'єднання з базою даних. Перевірте інтернет та спробуйте ще раз."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3 flex flex-wrap justify-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							"data-testid": "map-retry-button",
							disabled: catalogSync.refreshing,
							onClick: retryCatalogLoad,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: cn("mr-1.5 size-3.5", catalogSync.refreshing && "animate-spin") }), "Спробувати ще раз"]
						}), hasActiveSearchOrFilters && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							size: "sm",
							"data-testid": "map-reset-filters",
							onClick: resetAllFilters,
							children: "Скинути фільтри"
						})]
					})
				]
			}),
			!isList && !isInitialLoading && !isBlockingError && !(catalogSync.refreshing && visibleCatalogListings.length === 0) && displayedListings.length === 0 && hasActiveSearchOrFilters && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				"data-testid": "map-empty-overlay",
				className: "glass absolute left-1/2 top-1/2 z-10 w-[min(92vw,24rem)] -translate-x-1/2 -translate-y-1/2 rounded-xl p-5 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-medium",
						children: activeLocation ? `У районі «${activeLocation.name}» об'єктів поки немає` : "За цими умовами об'єктів немає"
					}),
					activeLocation && activeLocation.kind === "settlement" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-xs text-muted-foreground",
						children: activeLocation.subtitle
					}),
					nearbySettlements.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mb-1.5 text-[11px] font-medium text-muted-foreground",
							children: "Близлежащі населені пункти:"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap justify-center gap-1.5",
							children: nearbySettlements.slice(0, 5).map(({ settlement, distanceKm }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => selectNearby(settlement),
								className: "rounded-full border bg-card/80 px-2.5 py-1 text-xs transition-colors hover:bg-accent",
								children: [
									settlement.name,
									" · ",
									distanceKm,
									" км"
								]
							}, settlement.code))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3 flex flex-wrap justify-center gap-2",
						children: [activeLocation && activeLocation.kind === "settlement" && activeRadiusKm < 50 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							onClick: () => setSearch({ radius: 50 }),
							children: "Показати в межах 50 км"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							size: "sm",
							"data-testid": "map-reset-filters",
							onClick: resetAllFilters,
							children: "Скинути фільтри"
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				ref: switcherRef,
				className: "glass-ink fixed bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full p-1",
				role: "group",
				"aria-label": "Вигляд",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					"aria-pressed": !isList,
					onClick: () => setSearch({ view: void 0 }),
					className: cn("flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors", !isList ? "bg-ember text-ember-foreground" : "text-ink-foreground/80 hover:text-ink-foreground"),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Map, { className: "size-4" }), " Карта"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					"aria-pressed": isList,
					onClick: () => setSearch({ view: "list" }),
					className: cn("flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors", isList ? "bg-ember text-ember-foreground" : "text-ink-foreground/80 hover:text-ink-foreground"),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(List, { className: "size-4" }), " Список"]
				})]
			})
		]
	});
}
var SplitComponent = HomePage;
//#endregion
export { SplitComponent as component };
