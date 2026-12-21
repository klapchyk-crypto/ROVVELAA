import { i as __toESM } from "../_runtime.mjs";
import { S as calcHostCommissionSummary, V as isListingDeleted, W as money, at as toISODate, b as calcControlCommissionMetrics, y as buildFinancialReportCsv } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Dt as runStayAndCommissionAutomation, Lt as setHostBookingRestriction, Rt as setHostCommissionOverride, Wt as setUserStatus, c as adminDeleteUser, g as cn, on as useApp, t as Button, x as currentUser } from "./store-Cla9U4rO.mjs";
import { n as useI18n } from "./i18n-DdBwk13G.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-Cbwxi5mn~AdminAnalyticsAndPeople-BQEpM_Po~AdminInven~h6frbg68+[...].mjs";
import { t as ArrowRight } from "../_libs/lucide-react3.mjs";
import { t as Ban } from "../_libs/lucide-react5.mjs";
import { t as CircleCheck } from "../_libs/lucide-react22.mjs";
import { t as Download } from "../_libs/lucide-react30.mjs";
import { n as Percent, t as RotateCcw } from "../_libs/lucide-react51.mjs";
import { t as RefreshCw } from "../_libs/lucide-react52.mjs";
import { t as ShieldAlert } from "../_libs/lucide-react56.mjs";
import { t as ShieldCheck } from "../_libs/lucide-react57.mjs";
import { t as Trash2 } from "../_libs/lucide-react59.mjs";
import { t as TriangleAlert } from "../_libs/lucide-react60.mjs";
import { f as fmtRange, t as BookingStatusLabel } from "./primitives-Wi5UnNOl.mjs";
import { t as Input } from "./input-BYaGD_Ai.mjs";
import { a as Bar, i as CartesianGrid, n as YAxis, o as ResponsiveContainer, r as XAxis, s as Tooltip, t as BarChart } from "../_libs/recharts~AdminAnalyticsAndPeople-BQEpM_Po+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/AdminAnalyticsAndPeople-BQEpM_Po.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function downloadCsvFile(filename, csvContent) {
	const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = filename;
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	URL.revokeObjectURL(url);
}
function AdminAnalyticsPage() {
	const app = useApp();
	const { t } = useI18n();
	const [runningAuto, setRunningAuto] = (0, import_react.useState)(false);
	const liveListings = (0, import_react.useMemo)(() => app.listings.filter((l) => !isListingDeleted(l) && !l.isTest), [app.listings]);
	const publishedListings = (0, import_react.useMemo)(() => liveListings.filter((l) => l.status === "published"), [liveListings]);
	const pendingModeration = (0, import_react.useMemo)(() => liveListings.filter((l) => l.status === "pending" || l.status === "moderation"), [liveListings]);
	const liveBookings = (0, import_react.useMemo)(() => app.bookings.filter((b) => !b.isTest), [app.bookings]);
	const commissionEntries = (0, import_react.useMemo)(() => (app.commissionEntries ?? []).filter((c) => !c.isTest), [app.commissionEntries]);
	const commissionPayments = (0, import_react.useMemo)(() => app.commissionPayments ?? [], [app.commissionPayments]);
	const metrics = (0, import_react.useMemo)(() => calcControlCommissionMetrics(liveBookings, commissionEntries, commissionPayments), [
		liveBookings,
		commissionEntries,
		commissionPayments
	]);
	const monthlySeries = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		const ensure = (ym) => {
			let bucket = map.get(ym);
			if (!bucket) {
				bucket = {
					month: ym,
					turnover: 0,
					accrued: 0,
					received: 0
				};
				map.set(ym, bucket);
			}
			return bucket;
		};
		for (const b of liveBookings) if (b.status === "completed" || b.status === "early_checkout") {
			const ym = (b.to || b.createdAt || "").slice(0, 7);
			if (ym.length === 7) ensure(ym).turnover += Math.round(b.actualTotalAmount ?? b.total);
		}
		for (const e of commissionEntries) {
			if (e.status === "waived") continue;
			const ym = (e.accruedAt || e.createdAt || "").slice(0, 7);
			if (ym.length === 7) {
				ensure(ym).accrued += Math.round(e.commissionAmount);
				ensure(ym).received += Math.round(e.paidAmount);
			}
		}
		return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month)).slice(-6);
	}, [liveBookings, commissionEntries]);
	const hostFinancialSummary = (0, import_react.useMemo)(() => {
		return app.users.filter((u) => u.role === "host" || u.canHost).map((h) => {
			const hBookings = liveBookings.filter((b) => b.hostId === h.id || h.uid && b.hostUid === h.uid);
			const hEntries = commissionEntries.filter((e) => e.hostId === h.id || h.uid && e.hostUid === h.uid);
			return {
				host: h,
				summary: calcHostCommissionSummary(hBookings, hEntries),
				listingsCount: liveListings.filter((l) => l.hostId === h.id || h.uid && l.hostUid === h.uid).length
			};
		}).sort((a, b) => b.summary.overdueDebt - a.summary.overdueDebt || b.summary.currentDebt - a.summary.currentDebt || b.summary.completedStayTurnover - a.summary.completedStayTurnover).slice(0, 8);
	}, [
		app.users,
		liveBookings,
		commissionEntries,
		liveListings
	]);
	const recentBookings = (0, import_react.useMemo)(() => [...liveBookings].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")).slice(0, 8), [liveBookings]);
	const handleRunAutomation = () => {
		setRunningAuto(true);
		try {
			const res = runStayAndCommissionAutomation(toISODate(/* @__PURE__ */ new Date()));
			toast.success(`Перевірку виконано: запитів проживання ${res.stayConfirmationRequested}, ескалацій ${res.escalatedToReview}, прострочень ${res.markedOverdue}, обмежень ${res.hostsRestricted}`);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося виконати перевірку");
		} finally {
			setRunningAuto(false);
		}
	};
	const handleExportCsv = () => {
		const headers = [
			"ID бронювання",
			"Об'єкт",
			"Власник",
			"Гість",
			"Заїзд",
			"Виїзд",
			"Статус",
			"Сума проживання (UAH)",
			"Ставка комісії (%)",
			"Комісія (UAH)"
		];
		const rows = liveBookings.map((b) => {
			const listing = app.listings.find((l) => l.id === b.listingId);
			const host = app.users.find((u) => u.id === b.hostId || b.hostUid && u.uid === b.hostUid);
			const guest = app.users.find((u) => u.id === b.travelerId || b.travelerUid && u.uid === b.travelerUid);
			return [
				b.id,
				listing?.title ?? b.listingId,
				host?.name ?? b.hostId,
				guest?.name ?? b.travelerId,
				b.from,
				b.to,
				b.status,
				b.actualTotalAmount ?? b.total,
				b.commissionPct ?? app.settings.commissionPct,
				b.commission
			];
		});
		const csv = buildFinancialReportCsv(headers, rows);
		downloadCsvFile(`rovvela-analytics-${toISODate(/* @__PURE__ */ new Date())}.csv`, csv);
		toast.success("Фінансовий звіт CSV завантажено");
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-semibold uppercase tracking-[0.16em] text-slate-500",
						children: t("admin.home.eyebrow")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl",
						children: t("admin.home.title")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-slate-600 tabular-nums",
						children: t("admin.home.summary", {
							rate: app.settings.commissionPct,
							days: app.settings.commissionDueDays ?? 14,
							users: app.users.length
						})
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							type: "button",
							variant: "outline",
							disabled: runningAuto,
							onClick: handleRunAutomation,
							className: "h-10 rounded-xl bg-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: cn("size-4", runningAuto && "animate-spin") }), t("admin.home.checkOverdue")]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							type: "button",
							variant: "outline",
							onClick: handleExportCsv,
							className: "h-10 rounded-xl bg-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "size-4" }),
								" ",
								t("common.exportCsv")
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							asChild: true,
							className: "h-10 rounded-xl bg-slate-950 px-4 text-white hover:bg-slate-800",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/control/commissions",
								children: [
									t("admin.home.commissionsAndDebts"),
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4" })
								]
							})
						})
					]
				})]
			}),
			(pendingModeration.length > 0 || metrics.disputedBookingsCount > 0 || metrics.totalOverdue > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-3 md:grid-cols-3",
				children: [
					pendingModeration.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/control/moderation",
						className: "flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-sm text-amber-950 transition-colors hover:bg-amber-100/80",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-medium",
							children: ["На модерації: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "tabular-nums",
								children: pendingModeration.length
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4 shrink-0" })]
					}),
					metrics.disputedBookingsCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/control/bookings",
						className: "flex items-center justify-between rounded-2xl border border-red-200 bg-red-50/90 px-4 py-3 text-sm text-red-950 transition-colors hover:bg-red-100/80",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-medium",
							children: [
								"Спори / перевірка:",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "tabular-nums",
									children: metrics.disputedBookingsCount
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4 shrink-0" })]
					}),
					metrics.totalOverdue > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/control/commissions",
						className: "flex items-center justify-between rounded-2xl border border-red-200 bg-red-50/90 px-4 py-3 text-sm text-red-950 transition-colors hover:bg-red-100/80",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-medium",
							children: [
								"Прострочений борг:",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "tabular-nums",
									children: money(metrics.totalOverdue)
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4 shrink-0" })]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6",
				children: [
					{
						label: "Оборот проживань",
						value: money(metrics.completedStaysTurnover),
						sub: `Бронювань: ${liveBookings.length}`,
						tone: "text-slate-950"
					},
					{
						label: "Нараховано комісії",
						value: money(metrics.totalAccrued),
						sub: `Базова ставка ${app.settings.commissionPct}%`,
						tone: "text-slate-950"
					},
					{
						label: "Отримано комісії",
						value: money(metrics.totalReceived),
						sub: `Платежів: ${metrics.receiptsCount}`,
						tone: "text-emerald-700"
					},
					{
						label: "Борг по комісіях",
						value: money(metrics.totalDebt),
						sub: metrics.totalOverdue > 0 ? `Прострочено: ${money(metrics.totalOverdue)}` : `Боржників: ${metrics.hostsWithDebtCount}`,
						tone: metrics.totalOverdue > 0 ? "text-red-700" : "text-amber-700"
					},
					{
						label: "Об'єкти в каталозі",
						value: String(publishedListings.length),
						sub: `На модерації: ${pendingModeration.length}`,
						tone: "text-slate-950"
					},
					{
						label: "Спори / перевірка",
						value: String(metrics.disputedBookingsCount),
						sub: `Акаунтів: ${app.users.length}`,
						tone: metrics.disputedBookingsCount > 0 ? "text-red-700" : "text-slate-950"
					}
				].map((k) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs backdrop-blur-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-medium text-slate-500",
							children: k.label
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: cn("mt-2 font-display text-2xl font-bold tabular-nums", k.tone),
							children: k.value
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-xs text-slate-500 tabular-nums",
							children: k.sub
						})
					]
				}, k.label))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-6 lg:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mb-4 flex items-center justify-between",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-base font-semibold text-slate-950",
							children: "Фінансова динаміка по місяцях"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500",
							children: "Реальний оборот, нарахована та отримана комісія (UAH)"
						})] })
					}), monthlySeries.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex h-56 items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 text-center text-sm text-slate-500",
						children: "Графік з'явиться після перших завершених проживань і нарахувань комісії."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-60 w-full",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
							width: "100%",
							height: "100%",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BarChart, {
								data: monthlySeries,
								margin: {
									top: 8,
									right: 8,
									left: 0,
									bottom: 0
								},
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
										strokeDasharray: "3 3",
										stroke: "#E2E8F0",
										vertical: false
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
										dataKey: "month",
										tick: {
											fontSize: 12,
											fill: "#64748B"
										}
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
										tick: {
											fontSize: 12,
											fill: "#64748B"
										},
										width: 56
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {
										formatter: (val) => money(Number(val) || 0),
										contentStyle: {
											borderRadius: 12,
											borderColor: "#E2E8F0",
											fontSize: 12
										}
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
										dataKey: "turnover",
										name: "Оборот",
										fill: "#0F172A",
										radius: [
											6,
											6,
											0,
											0
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
										dataKey: "accrued",
										name: "Нараховано комісії",
										fill: "#0F4C45",
										radius: [
											6,
											6,
											0,
											0
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
										dataKey: "received",
										name: "Отримано",
										fill: "#10B981",
										radius: [
											6,
											6,
											0,
											0
										]
									})
								]
							})
						})
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-4 flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-base font-semibold text-slate-950",
							children: "Власники: комісії та заборгованість"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500",
							children: "Індивідуальні ставки та поточний баланс розрахунків"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/control/commissions",
							className: "text-xs font-semibold text-[#0F4C45] hover:underline",
							children: "Налаштувати ставки"
						})]
					}), hostFinancialSummary.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex h-56 items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 text-sm text-slate-500",
						children: "Зареєстрованих власників поки немає."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y divide-slate-200/70",
						children: hostFinancialSummary.map(({ host, summary, listingsCount }) => {
							const effPct = typeof host.commissionOverridePct === "number" ? host.commissionOverridePct : app.settings.commissionPct;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2 py-3 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "truncate font-semibold text-slate-950",
											children: host.name
										}), host.newBookingsRestricted && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] font-semibold text-red-700",
											children: "Обмежено"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-slate-500 tabular-nums",
										children: [
											"Об'єктів: ",
											listingsCount,
											" · Ставка:",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
												className: "text-slate-700",
												children: [
													effPct,
													"%",
													typeof host.commissionOverridePct === "number" ? " (інд.)" : ""
												]
											}),
											" ",
											"· Оборот: ",
											money(summary.completedStayTurnover)
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-right tabular-nums",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: cn("text-sm font-semibold", summary.overdueDebt > 0 ? "text-red-700" : summary.currentDebt > 0 ? "text-amber-700" : "text-emerald-700"),
										children: summary.currentDebt > 0 ? `Борг ${money(summary.currentDebt)}` : "Без боргу"
									}), summary.overdueDebt > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[11px] font-medium text-red-600",
										children: ["Прострочено: ", money(summary.overdueDebt)]
									})]
								})]
							}, host.id);
						})
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-lg font-semibold text-slate-950",
						children: "Останні бронювання"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/control/bookings",
						className: "text-sm font-medium text-[#0F4C45] hover:underline",
						children: "Усі бронювання"
					})]
				}), recentBookings.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "glass-sheet rounded-3xl p-8 text-center text-sm text-slate-600",
					children: "Бронювань поки немає."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "overflow-x-auto rounded-3xl border border-white/80 bg-white/85 shadow-xs",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "w-full text-left text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
							className: "border-b border-slate-200/80 text-xs text-slate-500",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-5 py-3 font-medium",
									children: "ID"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-5 py-3 font-medium",
									children: "Об'єкт і гість"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-5 py-3 font-medium",
									children: "Дати"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-5 py-3 font-medium",
									children: "Сума"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-5 py-3 font-medium",
									children: "Комісія"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-5 py-3 font-medium",
									children: "Статус"
								})
							] })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
							className: "divide-y divide-slate-200/70 tabular-nums",
							children: recentBookings.map((b) => {
								const listing = app.listings.find((l) => l.id === b.listingId);
								const guest = app.users.find((u) => u.id === b.travelerId || b.travelerUid && u.uid === b.travelerUid);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "hover:bg-slate-50/70",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-5 py-3 font-mono text-xs text-slate-600",
											children: b.id
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-5 py-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-medium text-slate-950",
												children: listing?.title ?? "Об'єкт"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-slate-500",
												children: guest?.name ?? "Гість"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-5 py-3 text-slate-600",
											children: fmtRange(b.from, b.to)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-5 py-3 font-semibold text-slate-950",
											children: money(b.total)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-5 py-3 text-slate-700",
											children: [
												money(b.commission),
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-xs text-slate-500",
													children: [
														"(",
														b.commissionPct ?? app.settings.commissionPct,
														"%)"
													]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-5 py-3",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingStatusLabel, { status: b.status })
										})
									]
								}, b.id);
							})
						})]
					})
				})]
			})
		]
	});
}
function AdminPeopleConsole({ initialFilter }) {
	const app = useApp();
	const me = currentUser(app);
	const [filter, setFilter] = (0, import_react.useState)(initialFilter);
	const [query, setQuery] = (0, import_react.useState)("");
	const [confirmDeleteId, setConfirmDeleteId] = (0, import_react.useState)(null);
	const [editingRateUserId, setEditingRateUserId] = (0, import_react.useState)(null);
	const [rateDraft, setRateDraft] = (0, import_react.useState)("");
	const [rateReason, setRateReason] = (0, import_react.useState)("");
	const [restrictingUserId, setRestrictingUserId] = (0, import_react.useState)(null);
	const [restrictReason, setRestrictReason] = (0, import_react.useState)("");
	const hostDebtByUserId = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		const liveEntries = (app.commissionEntries ?? []).filter((e) => !e.isTest);
		const liveListings = app.listings.filter((l) => !isListingDeleted(l) && !l.isTest);
		for (const u of app.users) {
			const entries = liveEntries.filter((e) => e.hostId === u.id || u.uid && e.hostUid === u.uid);
			const bookings = app.bookings.filter((b) => !b.isTest && (b.hostId === u.id || u.uid && b.hostUid === u.uid));
			const summary = calcHostCommissionSummary(bookings, entries);
			const listings = liveListings.filter((l) => l.hostId === u.id || u.uid && l.hostUid === u.uid).length;
			map.set(u.id, {
				debt: summary.currentDebt,
				overdue: summary.overdueDebt,
				listings
			});
		}
		return map;
	}, [
		app.users,
		app.commissionEntries,
		app.bookings,
		app.listings
	]);
	const filtered = (0, import_react.useMemo)(() => {
		const q = query.trim().toLowerCase();
		return app.users.filter((u) => {
			const fin = hostDebtByUserId.get(u.id);
			if (filter === "host" && u.role !== "host" && !u.canHost) return false;
			if (filter === "traveler" && u.role !== "traveler") return false;
			if (filter === "admin" && u.role !== "admin") return false;
			if (filter === "debtors" && (!fin || fin.debt <= 0)) return false;
			if (filter === "blocked" && u.status !== "blocked") return false;
			if (q && !`${u.name} ${u.email} ${u.phone} ${u.city}`.toLowerCase().includes(q)) return false;
			return true;
		});
	}, [
		app.users,
		filter,
		query,
		hostDebtByUserId
	]);
	const handleToggleBlock = (u) => {
		const nextStatus = u.status === "blocked" ? "active" : "blocked";
		try {
			setUserStatus(u.id, nextStatus, nextStatus === "blocked" ? "Заблоковано адміністратором" : "Розблоковано адміністратором");
			toast.success(nextStatus === "blocked" ? "Користувача заблоковано" : "Користувача розблоковано");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося змінити статус");
		}
	};
	const handleSaveHostRate = (u) => {
		const trimmed = rateDraft.trim();
		const pct = trimmed === "" ? null : Number(trimmed);
		if (pct !== null && (!Number.isFinite(pct) || pct < 0 || pct > 50)) {
			toast.error("Вкажіть ставку від 0% до 50% або залиште порожнім для глобальної");
			return;
		}
		try {
			setHostCommissionOverride(u.id, pct, rateReason.trim());
			setEditingRateUserId(null);
			setRateDraft("");
			setRateReason("");
			toast.success(pct === null ? `Для ${u.name} відновлено глобальну ставку (${app.settings.commissionPct}%)` : `Для ${u.name} встановлено індивідуальну комісію ${pct}%`);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося зберегти комісію");
		}
	};
	const handleResetHostRate = (u) => {
		try {
			setHostCommissionOverride(u.id, null, "Скинуто до глобальної ставки платформи");
			setEditingRateUserId(null);
			toast.success(`Ставку для ${u.name} скинуто до глобальної (${app.settings.commissionPct}%)`);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося скинути ставку");
		}
	};
	const handleToggleRestriction = (u, restrict, reasonText = "") => {
		try {
			setHostBookingRestriction(u.id, restrict, reasonText);
			setRestrictingUserId(null);
			setRestrictReason("");
			toast.success(restrict ? `Обмежено нові бронювання для ${u.name} (існуючі збережено)` : `Відновлено прийом нових бронювань для ${u.name}`);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося змінити обмеження");
		}
	};
	const handleDelete = async (u) => {
		try {
			await adminDeleteUser(u.id, "Видалення акаунту адміністратором");
			setConfirmDeleteId(null);
			toast.success("Користувача видалено");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося видалити користувача");
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl",
				children: "Користувачі"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-1 text-sm text-slate-600 tabular-nums",
				children: [
					"Усього акаунтів: ",
					app.users.length,
					" · Глобальна комісія: ",
					app.settings.commissionPct,
					"%"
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
							id: "host",
							label: "Власники"
						},
						{
							id: "traveler",
							label: "Мандрівники"
						},
						{
							id: "admin",
							label: "Адміни"
						},
						{
							id: "debtors",
							label: "З боргом"
						},
						{
							id: "blocked",
							label: "Заблоковані"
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
					placeholder: "Пошук за ім'ям, email або телефоном…",
					className: "h-10 rounded-xl bg-white sm:w-72"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "divide-y divide-slate-200/70 overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs",
				children: filtered.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-10 text-center text-sm text-slate-500",
					children: "Користувачів не знайдено."
				}) : filtered.map((u) => {
					const isSelf = me?.id === u.id || me?.uid && u.uid === me.uid;
					const isHostCapable = u.role === "host" || Boolean(u.canHost);
					const fin = hostDebtByUserId.get(u.id);
					const hasOverride = typeof u.commissionOverridePct === "number";
					const effPct = hasOverride ? u.commissionOverridePct : app.settings.commissionPct;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3 p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 space-y-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-display text-base font-semibold text-slate-950",
													children: u.name
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-xs font-medium text-slate-500",
													children: u.role === "admin" ? "Адмін" : isHostCapable ? "Власник" : "Мандрівник"
												}),
												u.status === "blocked" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-xs font-semibold text-red-700",
													children: "· Заблоковано"
												}),
												u.newBookingsRestricted && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-xs font-semibold text-amber-700",
													children: "· Нові бронювання обмежено"
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-sm text-slate-600",
											children: [
												u.email,
												u.phone ? ` · ${u.phone}` : "",
												u.city ? ` · ${u.city}` : ""
											]
										}),
										isHostCapable && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs text-slate-500 tabular-nums",
											children: [
												"Об'єктів: ",
												fin?.listings ?? 0,
												" · Комісія:",
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
													className: hasOverride ? "text-[#0F4C45]" : "text-slate-800",
													children: [
														effPct,
														"% ",
														hasOverride ? "(індивідуальна)" : "(глобальна)"
													]
												}),
												fin && fin.debt > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
													" ",
													"·",
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: cn("font-semibold", fin.overdue > 0 ? "text-red-700" : "text-amber-700"),
														children: [
															"Борг: ",
															money(fin.debt),
															fin.overdue > 0 ? ` (прострочено ${money(fin.overdue)})` : ""
														]
													})
												] })
											]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2 sm:shrink-0",
									children: [isHostCapable && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										size: "sm",
										variant: "outline",
										onClick: () => {
											if (editingRateUserId === u.id) setEditingRateUserId(null);
											else {
												setEditingRateUserId(u.id);
												setRateDraft(hasOverride ? String(u.commissionOverridePct) : String(effPct));
												setRateReason("");
											}
										},
										className: "h-9 rounded-xl bg-white",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Percent, { className: "size-3.5" }),
											" Комісія (",
											effPct,
											"%)"
										]
									}), u.newBookingsRestricted ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										size: "sm",
										variant: "outline",
										onClick: () => handleToggleRestriction(u, false),
										className: "h-9 rounded-xl border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "size-3.5" }), " Зняти обмеження"]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										size: "sm",
										variant: "outline",
										onClick: () => {
											setRestrictingUserId(restrictingUserId === u.id ? null : u.id);
											setRestrictReason("Обмеження нових бронювань через заборгованість по комісії");
										},
										className: "h-9 rounded-xl border-amber-200 bg-white text-amber-800 hover:bg-amber-50",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "size-3.5" }), " Обмежити"]
									})] }), !isSelf && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										type: "button",
										size: "sm",
										variant: "outline",
										onClick: () => handleToggleBlock(u),
										className: "h-9 rounded-xl bg-white",
										children: u.status === "blocked" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-4" }), " Розблокувати"] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, { className: "size-4" }), " Блокувати"] })
									}), confirmDeleteId === u.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "button",
											size: "sm",
											variant: "destructive",
											onClick: () => void handleDelete(u),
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
										onClick: () => setConfirmDeleteId(u.id),
										className: "h-9 rounded-xl text-red-700 hover:bg-red-50",
										"aria-label": "Видалити користувача",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-4" })
									})] })]
								})]
							}),
							editingRateUserId === u.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50/90 p-3.5 sm:flex-row sm:items-center",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs font-medium text-slate-600 whitespace-nowrap",
											children: "Ставка (%):"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											type: "number",
											min: 0,
											max: 50,
											step: .5,
											value: rateDraft,
											onChange: (e) => setRateDraft(e.target.value),
											className: "h-9 w-24 rounded-lg bg-white tabular-nums"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: rateReason,
										onChange: (e) => setRateReason(e.target.value),
										placeholder: "Причина або індивідуальна умова (необов'язково)",
										className: "h-9 flex-1 rounded-lg bg-white"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap gap-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												size: "sm",
												onClick: () => handleSaveHostRate(u),
												className: "h-9 rounded-lg bg-[#0F4C45] text-white hover:bg-[#0B3B35]",
												children: "Зберегти"
											}),
											hasOverride && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
												type: "button",
												size: "sm",
												variant: "outline",
												onClick: () => handleResetHostRate(u),
												className: "h-9 rounded-lg bg-white",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "size-3.5" }), " Глобальна"]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												size: "sm",
												variant: "ghost",
												onClick: () => setEditingRateUserId(null),
												className: "h-9 rounded-lg",
												children: "Скасувати"
											})
										]
									})
								]
							}),
							restrictingUserId === u.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-2 rounded-2xl border border-amber-200 bg-amber-50/80 p-3.5 sm:flex-row sm:items-center",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "size-4 shrink-0 text-amber-700" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: restrictReason,
										onChange: (e) => setRestrictReason(e.target.value),
										placeholder: "Причина обмеження нових бронювань",
										className: "h-9 flex-1 rounded-lg bg-white"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "button",
											size: "sm",
											onClick: () => handleToggleRestriction(u, true, restrictReason),
											className: "h-9 rounded-lg bg-amber-700 text-white hover:bg-amber-800",
											children: "Підтвердити обмеження"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "button",
											size: "sm",
											variant: "ghost",
											onClick: () => setRestrictingUserId(null),
											className: "h-9 rounded-lg",
											children: "Скасувати"
										})]
									})
								]
							})
						]
					}, u.id);
				})
			})
		]
	});
}
function AdminUsersPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminPeopleConsole, { initialFilter: "all" });
}
function AdminHostsPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminPeopleConsole, { initialFilter: "host" });
}
function AdminTravelersPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminPeopleConsole, { initialFilter: "traveler" });
}
//#endregion
export { AdminAnalyticsPage, AdminHostsPage, AdminTravelersPage, AdminUsersPage };
