import { i as __toESM } from "../_runtime.mjs";
import { C as calcHostCommissionSummary, X as money, b as buildFinancialReportCsv, ft as toISODate, p as SITE_EMAILS } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { B as getPendingClaimAmountForEntry, C as currentUser, Lt as saveHostPayoutSettings, N as getCommissionSettlementClaims, S as createTicket, X as isHostOfRecord, _ as cn, _n as useApp, en as submitCombinedCommissionPaymentClaim, mn as updateProfile, nn as submitHostCommissionPaymentClaim, t as Button } from "./store-Dq-N5U6i.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-B6J5b4iM~AdminAnalyticsAndPeople-fl6Mjr7F~AdminInven~mgd7gh88+[...].mjs";
import { t as Building } from "../_libs/lucide-react12.mjs";
import { t as Check } from "../_libs/lucide-react18.mjs";
import { t as CircleCheck } from "../_libs/lucide-react23.mjs";
import { t as CircleX } from "../_libs/lucide-react24.mjs";
import { t as Clock } from "../_libs/lucide-react27.mjs";
import { t as Copy } from "../_libs/lucide-react30.mjs";
import { t as CreditCard } from "../_libs/lucide-react31.mjs";
import { t as Download } from "../_libs/lucide-react32.mjs";
import { t as ExternalLink } from "../_libs/lucide-react33.mjs";
import { t as FileText } from "../_libs/lucide-react36.mjs";
import { t as Landmark } from "../_libs/lucide-react42.mjs";
import { t as Mail } from "../_libs/lucide-react49.mjs";
import { t as Settings } from "../_libs/lucide-react64.mjs";
import { t as ShieldCheck } from "../_libs/lucide-react67.mjs";
import { t as Wallet } from "../_libs/lucide-react73.mjs";
import { t as useI18n } from "./i18n-D2bgXz2x.mjs";
import { h as useBookingDeepLinkParam, i as CommissionStatusLabel } from "./primitives-BSMzPKTD.mjs";
import { t as Input } from "./input-DIpaNJdh.mjs";
import { t as NotificationsView } from "./NotificationsView-CgGgbCin.mjs";
import { t as Textarea } from "./textarea-BYSiDBbL.mjs";
import { HostHomePage } from "./HostDashboardAndListings-C6AYswky.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/HostFinanceAndSettings-COWY8OTR.js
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
function isSafeHttpsUrl(raw) {
	if (!raw) return false;
	try {
		return new URL(raw.trim()).protocol === "https:";
	} catch {
		return false;
	}
}
function HostFinanceHub({ initialTab }) {
	const app = useApp();
	const { t } = useI18n();
	const me = currentUser(app);
	const deepLinkBookingId = useBookingDeepLinkParam();
	const [tab, setTab] = (0, import_react.useState)(initialTab);
	const [name, setName] = (0, import_react.useState)(me?.name ?? "");
	const [phone, setPhone] = (0, import_react.useState)(me?.phone ?? "");
	const [city, setCity] = (0, import_react.useState)(me?.city ?? "");
	const [payoutMethod, setPayoutMethod] = (0, import_react.useState)(me?.payoutSettings?.method ?? "iban");
	const [payoutDest, setPayoutDest] = (0, import_react.useState)(me?.payoutSettings?.destination ?? "");
	const [payoutOkpo, setPayoutOkpo] = (0, import_react.useState)(me?.payoutSettings?.okpo ?? "");
	const [payoutRecipient, setPayoutRecipient] = (0, import_react.useState)(me?.payoutSettings?.recipientName ?? me?.name ?? "");
	const [payingEntryId, setPayingEntryId] = (0, import_react.useState)(null);
	const [payingBatch, setPayingBatch] = (0, import_react.useState)(false);
	const [payMethod, setPayMethod] = (0, import_react.useState)("bank_transfer");
	const [payAmount, setPayAmount] = (0, import_react.useState)("");
	const [payDate, setPayDate] = (0, import_react.useState)(toISODate(/* @__PURE__ */ new Date()));
	const [payRef, setPayRef] = (0, import_react.useState)("");
	const [payNote, setPayNote] = (0, import_react.useState)("");
	const [copiedField, setCopiedField] = (0, import_react.useState)(null);
	const [supportSubject, setSupportSubject] = (0, import_react.useState)("");
	const [supportText, setSupportText] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		setTab(initialTab);
	}, [initialTab]);
	(0, import_react.useEffect)(() => {
		if (deepLinkBookingId) setTab("finance");
	}, [deepLinkBookingId]);
	(0, import_react.useEffect)(() => {
		if (!me) return;
		setName(me.name ?? "");
		setPhone(me.phone ?? "");
		setCity(me.city ?? "");
		if (me.payoutSettings) {
			setPayoutMethod(me.payoutSettings.method);
			setPayoutDest(me.payoutSettings.destination);
			setPayoutOkpo(me.payoutSettings.okpo ?? "");
			setPayoutRecipient(me.payoutSettings.recipientName);
		}
	}, [me]);
	const myBookings = (0, import_react.useMemo)(() => app.bookings.filter((b) => !b.isTest && isHostOfRecord(b, me)), [app.bookings, me]);
	const myCommissions = (0, import_react.useMemo)(() => (app.commissionEntries ?? []).filter((c) => !c.isTest && me && (c.hostId === me.id || me.uid && c.hostUid === me.uid)).sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")), [app.commissionEntries, me]);
	const myPayments = (0, import_react.useMemo)(() => (app.commissionPayments ?? []).filter((p) => me && (p.hostId === me.id || me.uid && p.hostUid === me.uid)).sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")), [app.commissionPayments, me]);
	const myClaims = (0, import_react.useMemo)(() => getCommissionSettlementClaims(app).filter((cl) => me && (cl.hostId === me.id || me.uid && cl.hostUid === me.uid)), [app, me]);
	const pendingAmountByEntry = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const c of myCommissions) {
			const pending = getPendingClaimAmountForEntry(app, c.id);
			if (pending > 0) map.set(c.id, pending);
		}
		return map;
	}, [app, myCommissions]);
	const summary = (0, import_react.useMemo)(() => calcHostCommissionSummary(myBookings, myCommissions), [myBookings, myCommissions]);
	const openUnpaidEntries = (0, import_react.useMemo)(() => myCommissions.filter((c) => {
		if (c.status === "paid" || c.status === "waived" || c.status === "cancelled") return false;
		return Math.max(0, c.commissionAmount - c.paidAmount) - (pendingAmountByEntry.get(c.id) ?? 0) > 0;
	}).sort((a, b) => (a.dueAt || a.createdAt || "").localeCompare(b.dueAt || b.createdAt || "") || (a.createdAt || "").localeCompare(b.createdAt || "") || a.id.localeCompare(b.id)), [myCommissions, pendingAmountByEntry]);
	const totalAvailableBatchDebt = (0, import_react.useMemo)(() => openUnpaidEntries.reduce((sum, c) => {
		const remaining = Math.max(0, c.commissionAmount - c.paidAmount);
		const pending = pendingAmountByEntry.get(c.id) ?? 0;
		return sum + Math.max(0, remaining - pending);
	}, 0), [openUnpaidEntries, pendingAmountByEntry]);
	const firstUnpaidEntry = openUnpaidEntries[0] ?? null;
	const activeEntry = (0, import_react.useMemo)(() => myCommissions.find((c) => c.id === payingEntryId) ?? null, [myCommissions, payingEntryId]);
	const batchAllocationPreview = (0, import_react.useMemo)(() => {
		if (!payingBatch) return [];
		let left = Math.max(0, Math.round(Number(payAmount) || 0));
		return openUnpaidEntries.map((c) => {
			const remaining = Math.max(0, c.commissionAmount - c.paidAmount);
			const pending = pendingAmountByEntry.get(c.id) ?? 0;
			const available = Math.max(0, remaining - pending);
			const take = Math.min(available, left);
			left -= take;
			return {
				entry: c,
				available,
				allocated: take,
				remainderAfter: Math.max(0, available - take)
			};
		}).filter((item) => item.allocated > 0);
	}, [
		openUnpaidEntries,
		payAmount,
		payingBatch,
		pendingAmountByEntry
	]);
	const activeRate = typeof me?.commissionOverridePct === "number" ? me.commissionOverridePct : app.settings.commissionPct;
	const hasHostedLink = Boolean(app.settings.operatorPaymentChannels?.includes("hosted_link")) && isSafeHttpsUrl(app.settings.operatorCommissionPaymentUrl);
	const hasCardTransfer = Boolean(app.settings.operatorBankCard?.trim()) && (app.settings.operatorPaymentChannels?.includes("card_transfer") ?? true);
	const hasBankTransfer = Boolean(app.settings.operatorIban?.trim()) || (app.settings.operatorPaymentChannels?.includes("bank_transfer") ?? true);
	const defaultPayMethod = () => {
		const pref = app.settings.operatorActivePaymentMethod;
		if (pref === "card_transfer" && hasCardTransfer) return "card_transfer";
		if (pref === "bank_transfer" && hasBankTransfer) return "bank_transfer";
		if (hasCardTransfer && !app.settings.operatorIban?.trim()) return "card_transfer";
		if (hasBankTransfer) return "bank_transfer";
		if (hasCardTransfer) return "card_transfer";
		return "hosted_link";
	};
	const hasOperatorRequisites = Boolean(app.settings.operatorIban || app.settings.operatorBankCard || app.settings.operatorLegalName || app.settings.operatorContactEmail || hasHostedLink);
	const supportEmail = app.settings.operatorContactEmail?.trim() || app.settings.supportEmail?.trim() || SITE_EMAILS.support;
	const openPayDrawerFor = (entryId) => {
		const target = myCommissions.find((c) => c.id === entryId);
		if (!target) return;
		const remaining = Math.max(0, target.commissionAmount - target.paidAmount);
		const pendingSum = pendingAmountByEntry.get(target.id) ?? 0;
		const suggested = Math.max(0, remaining - pendingSum);
		setPayingBatch(false);
		setPayingEntryId(target.id);
		setPayMethod(defaultPayMethod());
		setPayAmount(String(suggested > 0 ? suggested : remaining));
		setPayDate(toISODate(/* @__PURE__ */ new Date()));
		setPayRef("");
		setPayNote("");
	};
	const openBatchPayDrawer = () => {
		if (totalAvailableBatchDebt <= 0) return;
		setPayingEntryId(null);
		setPayingBatch(true);
		setPayMethod(defaultPayMethod());
		setPayAmount(String(totalAvailableBatchDebt));
		setPayDate(toISODate(/* @__PURE__ */ new Date()));
		setPayRef("");
		setPayNote("");
	};
	const handleCopy = (label, value) => {
		if (!value) return;
		if (typeof navigator !== "undefined" && navigator.clipboard) navigator.clipboard.writeText(value).catch(() => {});
		setCopiedField(label);
		toast.success(`${t("common.copied")}: ${label}`);
		setTimeout(() => setCopiedField((prev) => prev === label ? null : prev), 2e3);
	};
	const handleSubmitClaim = (e) => {
		e.preventDefault();
		if (!activeEntry && !payingBatch) return;
		const amount = Math.round(Number(payAmount));
		if (!Number.isFinite(amount) || amount <= 0) {
			toast.error("Вкажіть коректну суму переказу");
			return;
		}
		if (payRef.trim().length < 3) {
			toast.error("Вкажіть номер платіжки або референс (мін. 3 символи)");
			return;
		}
		try {
			if (payingBatch) {
				submitCombinedCommissionPaymentClaim({
					amount,
					paymentDate: payDate || toISODate(/* @__PURE__ */ new Date()),
					reference: payRef.trim(),
					method: payMethod,
					note: payNote.trim(),
					entryIds: openUnpaidEntries.map((c) => c.id)
				});
				setPayingBatch(false);
			} else if (activeEntry) {
				submitHostCommissionPaymentClaim(activeEntry.id, {
					amount,
					paymentDate: payDate || toISODate(/* @__PURE__ */ new Date()),
					reference: payRef.trim(),
					method: payMethod,
					note: payNote.trim()
				});
				setPayingEntryId(null);
			}
			setPayAmount("");
			setPayRef("");
			setPayNote("");
			toast.success(t("settlements.host.claimSubmitted"));
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося надіслати підтвердження");
		}
	};
	const handleExportCsv = () => {
		const headers = [
			"ID нарахування",
			"Бронювання",
			"Об'єкт",
			"Сума проживання (UAH)",
			"Ставка (%)",
			"Комісія (UAH)",
			"Сплачено (UAH)",
			"Залишок (UAH)",
			"Термін сплати",
			"Статус"
		];
		const rows = myCommissions.map((c) => {
			const listing = app.listings.find((l) => l.id === c.listingId);
			return [
				c.id,
				c.bookingId,
				listing?.title ?? c.listingId,
				c.bookingTotal,
				c.commissionPct,
				c.commissionAmount,
				c.paidAmount,
				Math.max(0, c.commissionAmount - c.paidAmount),
				c.dueAt.slice(0, 10),
				c.status
			];
		});
		downloadCsvFile(`rovvela-host-commissions-${toISODate(/* @__PURE__ */ new Date())}.csv`, buildFinancialReportCsv(headers, rows));
		toast.success("Звіт по комісіях CSV завантажено");
	};
	const handleSaveHostProfile = (e) => {
		e.preventDefault();
		if (!me) return;
		try {
			updateProfile(me.id, {
				name: name.trim(),
				phone: phone.trim(),
				city: city.trim()
			});
			toast.success("Дані власника збережено");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося зберегти");
		}
	};
	const handleSavePayout = (e) => {
		e.preventDefault();
		try {
			saveHostPayoutSettings({
				method: payoutMethod,
				destination: payoutDest.trim(),
				recipientName: payoutRecipient.trim(),
				...payoutOkpo.trim() ? { okpo: payoutOkpo.trim() } : {}
			});
			toast.success("Платіжні реквізити збережено");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Перевірте формат реквізитів");
		}
	};
	const handleSupport = (e) => {
		e.preventDefault();
		if (!supportSubject.trim() || !supportText.trim()) {
			toast.error("Заповніть тему та текст звернення");
			return;
		}
		try {
			createTicket("host", supportSubject.trim(), supportText.trim());
			setSupportSubject("");
			setSupportText("");
			toast.success("Звернення надіслано підтримці ROVVELA");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося надіслати звернення");
		}
	};
	const formattedPurpose = (bookingId) => {
		return (app.settings.operatorPaymentPurposeTemplate?.trim() || "Оплата комісії ROVVELA за бронюванням {bookingId}").replaceAll("{bookingId}", bookingId || "ID_БРОНЮВАННЯ");
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl",
				children: tab === "finance" ? t("settlements.host.title") : t("settlements.host.settingsTitle")
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-neutral-600 tabular-nums",
				children: t("settlements.host.rateInfo", {
					rate: activeRate,
					rateType: typeof me?.commissionOverridePct === "number" ? t("settlements.host.rateIndividual") : t("settlements.host.rateGlobal"),
					days: app.settings.commissionDueDays ?? 14
				})
			})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-2",
				children: [tab === "finance" && totalAvailableBatchDebt > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					type: "button",
					"data-testid": "host-pay-commission-cta",
					onClick: () => openUnpaidEntries.length > 1 ? openBatchPayDrawer() : firstUnpaidEntry && openPayDrawerFor(firstUnpaidEntry.id),
					className: "h-10 rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CreditCard, { className: "size-4" }),
						" ",
						openUnpaidEntries.length > 1 ? `Сплатити все (${money(totalAvailableBatchDebt)})` : t("settlements.host.payCommission")
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "inline-flex rounded-xl border border-neutral-200/80 bg-white/75 p-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setTab("finance"),
						className: cn("inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 text-sm font-medium transition-all", tab === "finance" ? "bg-neutral-950 text-white" : "text-neutral-600 hover:text-neutral-950"),
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, { className: "size-4" }),
							" ",
							t("settlements.host.tabFinance")
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setTab("settings"),
						className: cn("inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 text-sm font-medium transition-all", tab === "settings" ? "bg-neutral-950 text-white" : "text-neutral-600 hover:text-neutral-950"),
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings, { className: "size-4" }),
							" ",
							t("settlements.host.tabSettings")
						]
					})]
				})]
			})]
		}), tab === "finance" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 gap-4 lg:grid-cols-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-medium text-neutral-500",
									children: t("settlements.host.kpiTurnover")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-2 font-display text-2xl font-bold text-neutral-950 tabular-nums",
									children: money(summary.completedStayTurnover)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-xs text-neutral-500 tabular-nums",
									children: t("settlements.host.kpiTrips", { count: summary.completedCount })
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-medium text-neutral-500",
									children: t("settlements.host.kpiAccrued")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-2 font-display text-2xl font-bold text-neutral-950 tabular-nums",
									children: money(summary.totalAccrued)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-xs text-neutral-500 tabular-nums",
									children: t("settlements.host.kpiAccruals", { count: myCommissions.length })
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-medium text-neutral-500",
									children: t("settlements.host.kpiPaid")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-2 font-display text-2xl font-bold text-emerald-700 tabular-nums",
									children: money(summary.totalPaid)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-xs text-neutral-500 tabular-nums",
									children: t("settlements.host.kpiPayments", { count: myPayments.length })
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-medium text-neutral-500",
									children: t("settlements.host.kpiDebt")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: cn("mt-2 font-display text-2xl font-bold tabular-nums", summary.overdueDebt > 0 ? "text-red-700" : summary.currentDebt > 0 ? "text-amber-700" : "text-emerald-700"),
									children: money(summary.currentDebt)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-xs text-neutral-500 tabular-nums",
									children: summary.overdueDebt > 0 ? t("settlements.host.overdue", { amount: money(summary.overdueDebt) }) : summary.nextDueAt ? t("settlements.host.dueBy", { date: summary.nextDueAt.slice(0, 10) }) : t("settlements.host.settled")
								})
							]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					"data-testid": "host-platform-requisites",
					className: "space-y-4 rounded-3xl border border-emerald-200/80 bg-emerald-50/55 p-6 shadow-xs",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid size-10 shrink-0 place-items-center rounded-2xl bg-[#0F4C45] text-white",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building, { className: "size-5" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-base font-semibold text-neutral-950",
									children: t("settlements.host.requisitesTitle")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 text-xs leading-relaxed text-neutral-600",
									children: t("settlements.host.modelNote")
								})] })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2 sm:shrink-0",
								children: [hasHostedLink && app.settings.operatorCommissionPaymentUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
									href: app.settings.operatorCommissionPaymentUrl,
									target: "_blank",
									rel: "noopener noreferrer",
									"data-testid": "host-hosted-payment-link",
									className: "inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0F4C45] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#0B3B35]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "size-3.5" }),
										" ",
										t("settlements.host.payOnlineLink")
									]
								}), myCommissions.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									type: "button",
									size: "sm",
									variant: "outline",
									onClick: handleExportCsv,
									className: "h-9 rounded-xl bg-white",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "size-3.5" }),
										" ",
										t("common.exportCsv")
									]
								})]
							})]
						}),
						hasOperatorRequisites ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3 sm:grid-cols-2 lg:grid-cols-3",
							children: [
								app.settings.operatorIban && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-emerald-200/80 bg-white/90 p-3.5 sm:col-span-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] font-medium uppercase tracking-wide text-neutral-500",
											children: t("settlements.host.iban")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => handleCopy("IBAN", app.settings.operatorIban ?? ""),
											className: "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#0F4C45] hover:bg-emerald-50",
											children: [copiedField === "IBAN" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "size-3.5" }), copiedField === "IBAN" ? t("common.copied") : t("common.copy")]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										"data-testid": "host-operator-iban",
										className: "mt-1 break-all font-mono text-sm font-semibold text-neutral-950",
										children: app.settings.operatorIban
									})]
								}),
								app.settings.operatorBankCard && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-emerald-200/80 bg-white/90 p-3.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[11px] font-medium uppercase tracking-wide text-neutral-500",
												children: t("settlements.host.bankCard")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => handleCopy(t("settlements.host.bankCard"), app.settings.operatorBankCard ?? ""),
												className: "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#0F4C45] hover:bg-emerald-50",
												children: [copiedField === t("settlements.host.bankCard") ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "size-3.5" }), copiedField === t("settlements.host.bankCard") ? t("common.copied") : t("common.copy")]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											"data-testid": "host-operator-bank-card",
											className: "mt-1 break-all font-mono text-sm font-semibold text-neutral-950",
											children: app.settings.operatorBankCard
										}),
										(app.settings.operatorCardHolder || app.settings.operatorLegalName) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-1 text-xs text-neutral-600",
											children: [
												t("settlements.host.cardHolder"),
												":",
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-medium text-neutral-900",
													children: app.settings.operatorCardHolder || app.settings.operatorLegalName
												})
											]
										})
									]
								}),
								app.settings.operatorBankName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-emerald-200/70 bg-white/90 p-3.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] font-medium uppercase tracking-wide text-neutral-500",
										children: t("settlements.host.bankName")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-sm font-semibold text-neutral-950",
										children: [app.settings.operatorBankName, app.settings.operatorMfo ? ` (МФО ${app.settings.operatorMfo})` : ""]
									})]
								}),
								(app.settings.operatorLegalName || app.settings.operatorEdrpou) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-emerald-200/70 bg-white/90 p-3.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] font-medium uppercase tracking-wide text-neutral-500",
											children: t("settlements.host.recipient")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-sm font-semibold text-neutral-950",
											children: app.settings.operatorLegalName || "ROVVELA"
										}),
										app.settings.operatorEdrpou && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-0.5 font-mono text-xs text-neutral-600",
											children: [
												t("settlements.host.edrpou"),
												": ",
												app.settings.operatorEdrpou
											]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-emerald-200/70 bg-white/90 p-3.5 sm:col-span-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] font-medium uppercase tracking-wide text-neutral-500",
											children: t("settlements.host.purpose")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => handleCopy(t("settlements.host.purpose"), formattedPurpose(activeEntry?.bookingId ?? firstUnpaidEntry?.bookingId)),
											className: "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#0F4C45] hover:bg-emerald-50",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "size-3.5" }),
												" ",
												t("common.copy")
											]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs font-medium text-neutral-800",
										children: formattedPurpose(activeEntry?.bookingId ?? firstUnpaidEntry?.bookingId)
									})]
								})
							]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "rounded-2xl border border-emerald-200/70 bg-white/80 p-3.5 text-xs text-neutral-600",
							children: t("settlements.host.requisitesMissing")
						}),
						app.settings.operatorPaymentNote && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							"data-testid": "host-operator-payment-note",
							className: "rounded-xl border border-emerald-200/70 bg-white/80 px-3.5 py-2.5 text-xs text-neutral-700",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-semibold text-neutral-900",
								children: "Примітка оператора: "
							}), app.settings.operatorPaymentNote]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-neutral-600",
							children: t("settlements.host.cardSafetyNote")
						})
					]
				}),
				openUnpaidEntries.length > 0 && totalAvailableBatchDebt > 0 && !payingBatch && !activeEntry && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					"data-testid": "host-batch-payment-callout",
					className: "flex flex-col gap-3 rounded-3xl border border-neutral-200/80 bg-white/90 p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-display text-base font-semibold text-neutral-950",
						children: "Сплатити накопичену комісію одним платежем"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-0.5 text-xs text-neutral-600 tabular-nums",
						children: [
							"До сплати:",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-[#0F4C45]",
								children: money(totalAvailableBatchDebt)
							}),
							" за",
							" ",
							openUnpaidEntries.length,
							" ",
							openUnpaidEntries.length === 1 ? "бронюванням" : "бронюваннями",
							". Можна сплатити повністю або частково — сума розподілиться автоматично від найдавніших нарахувань."
						]
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						type: "button",
						"data-testid": "host-open-batch-pay-btn",
						onClick: openBatchPayDrawer,
						className: "h-10 shrink-0 rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35]",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CreditCard, { className: "size-4" }),
							" Сплатити одним переказом (",
							money(totalAvailableBatchDebt),
							")"
						]
					})]
				}),
				(activeEntry || payingBatch) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSubmitClaim,
					"data-testid": payingBatch ? "host-batch-pay-form" : "host-pay-commission-form",
					className: "space-y-4 rounded-3xl border-2 border-[#0F4C45]/30 bg-white p-6 shadow-md",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "flex items-center gap-2 font-display text-lg font-semibold text-neutral-950",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "size-5 text-[#0F4C45]" }), payingBatch ? `Зведена оплата комісії (${openUnpaidEntries.length} бронювань)` : t("settlements.host.payDrawerTitle", { bookingId: activeEntry.bookingId })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-xs text-neutral-600",
								children: payingBatch ? `Оплата комісії ROVVELA за ${openUnpaidEntries.map((c) => c.bookingId).join(", ")}` : formattedPurpose(activeEntry.bookingId)
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								size: "sm",
								variant: "ghost",
								onClick: () => {
									setPayingEntryId(null);
									setPayingBatch(false);
								},
								children: t("common.close")
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium text-neutral-600",
								children: t("settlements.host.payMethodLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap gap-2",
								children: [
									hasBankTransfer && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										"data-testid": "host-pay-method-bank",
										onClick: () => setPayMethod("bank_transfer"),
										className: cn("inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors", payMethod === "bank_transfer" ? "border-[#0F4C45] bg-[#0F4C45] text-white" : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100"),
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Landmark, { className: "size-3.5" }),
											" ",
											t("settlements.host.payMethodBank")
										]
									}),
									hasCardTransfer && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										"data-testid": "host-pay-method-card",
										onClick: () => setPayMethod("card_transfer"),
										className: cn("inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors", payMethod === "card_transfer" ? "border-[#0F4C45] bg-[#0F4C45] text-white" : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100"),
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CreditCard, { className: "size-3.5" }),
											" ",
											t("settlements.host.payMethodCard")
										]
									}),
									hasHostedLink && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										"data-testid": "host-pay-method-online",
										onClick: () => setPayMethod("hosted_link"),
										className: cn("inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors", payMethod === "hosted_link" ? "border-[#0F4C45] bg-[#0F4C45] text-white" : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100"),
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "size-3.5" }),
											" ",
											t("settlements.host.payMethodOnline")
										]
									})
								]
							})]
						}),
						payMethod === "card_transfer" && app.settings.operatorBankCard && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							"data-testid": "host-card-transfer-box",
							className: "space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-neutral-700",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] font-medium uppercase tracking-wide text-neutral-500",
											children: t("settlements.host.bankCard")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-0.5 font-mono text-base font-bold text-neutral-950",
											children: app.settings.operatorBankCard
										}),
										(app.settings.operatorCardHolder || app.settings.operatorLegalName) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-0.5 text-neutral-700",
											children: [
												t("settlements.host.cardHolder"),
												":",
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: app.settings.operatorCardHolder || app.settings.operatorLegalName }),
												app.settings.operatorBankName ? ` · ${app.settings.operatorBankName}` : ""
											]
										})
									] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => handleCopy(t("settlements.host.bankCard"), app.settings.operatorBankCard ?? ""),
										className: "inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 text-xs font-semibold text-[#0F4C45] hover:bg-emerald-50",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "size-3.5" }),
											" ",
											t("common.copy")
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("settlements.host.requisitesHint") }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-neutral-500",
									children: t("settlements.host.cardSafetyNote")
								})
							]
						}),
						payMethod === "hosted_link" && hasHostedLink && app.settings.operatorCommissionPaymentUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-neutral-700",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Перейдіть на захищену сторінку платіжного провайдера, сплатіть комісію та вкажіть номер квитанції нижче для підтвердження." }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
								href: app.settings.operatorCommissionPaymentUrl,
								target: "_blank",
								rel: "noopener noreferrer",
								className: "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#0F4C45] px-4 font-semibold text-white hover:bg-[#0B3B35]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "size-3.5" }),
									" ",
									t("settlements.host.payOnlineLink")
								]
							})]
						}),
						payingBatch && batchAllocationPreview.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							"data-testid": "host-batch-allocation-preview",
							className: "rounded-2xl border border-neutral-200/80 bg-neutral-50/75 p-3.5 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-semibold text-neutral-800",
								children: [
									"Розподіл платежу по бронюваннях (",
									batchAllocationPreview.length,
									"):"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
								className: "mt-1.5 space-y-1 tabular-nums text-neutral-700",
								children: batchAllocationPreview.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-[11px]",
										children: item.entry.bookingId
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: money(item.allocated) }),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-neutral-500",
											children: item.remainderAfter === 0 ? "(закриється повністю)" : `(залишок ${money(item.remainderAfter)})`
										})
									] })]
								}, item.entry.id))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3 sm:grid-cols-2 lg:grid-cols-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "space-y-1 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium text-neutral-700",
										children: t("settlements.host.payAmount", { max: payingBatch ? totalAvailableBatchDebt : Math.max(0, (activeEntry?.commissionAmount ?? 0) - (activeEntry?.paidAmount ?? 0)) })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "number",
										min: 1,
										max: Math.max(1, payingBatch ? totalAvailableBatchDebt : (activeEntry?.commissionAmount ?? 0) - (activeEntry?.paidAmount ?? 0)),
										value: payAmount,
										onChange: (e) => setPayAmount(e.target.value),
										"data-testid": "host-pay-amount-input",
										className: "h-10 rounded-xl bg-white tabular-nums",
										required: true
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "space-y-1 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium text-neutral-700",
										children: t("settlements.host.payDate")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "date",
										value: payDate,
										onChange: (e) => setPayDate(e.target.value),
										"data-testid": "host-pay-date-input",
										className: "h-10 rounded-xl bg-white tabular-nums",
										required: true
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "space-y-1 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium text-neutral-700",
										children: t("settlements.host.payRef")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: payRef,
										onChange: (e) => setPayRef(e.target.value),
										placeholder: "PB-2026-0041",
										"data-testid": "host-pay-ref-input",
										className: "h-10 rounded-xl bg-white font-mono",
										required: true
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "space-y-1 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium text-neutral-700",
										children: t("settlements.host.payNote")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: payNote,
										onChange: (e) => setPayNote(e.target.value),
										placeholder: "Приват24 / Monobank",
										"data-testid": "host-pay-note-input",
										className: "h-10 rounded-xl bg-white"
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								variant: "outline",
								onClick: () => {
									setPayingEntryId(null);
									setPayingBatch(false);
								},
								className: "h-10 rounded-xl bg-white",
								children: t("common.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "submit",
								"data-testid": "host-pay-submit-btn",
								className: "h-10 rounded-xl bg-[#0F4C45] px-5 text-white hover:bg-[#0B3B35]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-4" }),
									" ",
									t("settlements.host.submitClaim")
								]
							})]
						})
					]
				}),
				myCommissions.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "glass-sheet rounded-3xl p-10 text-center",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, { className: "mx-auto size-10 text-[#0F4C45]" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "mt-4 font-display text-lg font-semibold text-neutral-950",
							children: t("settlements.host.noAccrualsTitle")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-sm text-neutral-600",
							children: t("settlements.host.noAccrualsDesc")
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "overflow-x-auto rounded-3xl border border-white/80 bg-white/85 shadow-xs",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "w-full text-left text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
							className: "border-b border-neutral-200/80 text-xs text-neutral-500",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-5 py-3.5 font-medium",
									children: t("settlements.host.tableListing")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-5 py-3.5 font-medium",
									children: t("settlements.host.tableStayTotal")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-5 py-3.5 font-medium",
									children: t("settlements.host.tableRate")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-5 py-3.5 font-medium",
									children: t("settlements.host.tableCommission")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-5 py-3.5 font-medium",
									children: t("settlements.host.tableDue")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-5 py-3.5 font-medium",
									children: t("settlements.host.tableStatus")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-5 py-3.5 text-right font-medium",
									children: t("settlements.host.tableAction")
								})
							] })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
							className: "divide-y divide-neutral-200/70 tabular-nums",
							children: myCommissions.map((c) => {
								const listing = app.listings.find((l) => l.id === c.listingId);
								const remaining = Math.max(0, c.commissionAmount - c.paidAmount);
								const pendingSum = pendingAmountByEntry.get(c.id) ?? 0;
								const canPay = remaining > 0 && c.status !== "paid" && c.status !== "waived" && c.status !== "cancelled" && remaining - pendingSum > 0;
								const isDeepLinked = deepLinkBookingId === c.bookingId;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									"data-testid": `host-commission-row-${c.bookingId}`,
									className: cn("hover:bg-neutral-50/70", isDeepLinked && "bg-[#0F4C45]/[0.06] ring-2 ring-inset ring-[#0F4C45]"),
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-5 py-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-medium text-neutral-950",
												children: listing?.title ?? "Об'єкт"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-mono text-xs text-neutral-500",
												children: c.bookingId
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-5 py-3.5",
											children: money(c.bookingTotal)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-5 py-3.5",
											children: [c.commissionPct, "%"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-5 py-3.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-semibold text-neutral-950",
													children: money(c.commissionAmount)
												}),
												remaining > 0 && c.status !== "waived" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-amber-700",
													children: t("settlements.host.remaining", { amount: money(remaining) })
												}),
												pendingSum > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-medium text-[#0F4C45]",
													children: t("settlements.host.pendingBadge", { amount: money(pendingSum) })
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-5 py-3.5 text-xs text-neutral-600",
											children: c.dueAt.slice(0, 10)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-5 py-3.5",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CommissionStatusLabel, { status: c.status })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-5 py-3.5 text-right",
											children: canPay ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												size: "sm",
												"data-testid": `pay-commission-${c.id}`,
												onClick: () => openPayDrawerFor(c.id),
												className: "h-8 rounded-lg bg-[#0F4C45] px-3 text-xs text-white hover:bg-[#0B3B35]",
												children: t("settlements.host.payCommission")
											}) : pendingSum > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1 text-xs font-medium text-amber-700",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "size-3.5" }),
													" ",
													t("settlements.host.claimPending")
												]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-xs text-neutral-400",
												children: "—"
											})
										})
									]
								}, c.id);
							})
						})]
					})
				}),
				myClaims.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					"data-testid": "host-settlement-claims",
					className: "space-y-3 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-base font-semibold text-neutral-950",
						children: t("settlements.host.claimsTitle", { count: myClaims.length })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y divide-neutral-200/70",
						children: myClaims.map((cl) => {
							const allocations = cl.allocations ?? [];
							const isBatchClaim = Boolean(cl.isBatch || allocations.length > 1);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								"data-testid": `host-claim-row-${cl.id}`,
								className: "flex flex-col gap-2 py-3 text-sm sm:flex-row sm:items-start sm:justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 space-y-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-semibold text-neutral-950",
												children: [
													isBatchClaim ? `Зведений платіж (${allocations.length} бронювань)` : cl.bookingId,
													" ",
													"· ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono text-xs",
														children: cl.reference
													})
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: cn("inline-flex items-center gap-1 text-xs font-semibold", cl.status === "approved" ? "text-emerald-700" : cl.status === "rejected" ? "text-red-700" : "text-amber-700"),
												children: [cl.status === "approved" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-3.5" }) : cl.status === "rejected" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "size-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "size-3.5" }), cl.status === "approved" ? t("settlements.host.claimApproved") : cl.status === "rejected" ? t("settlements.host.claimRejected") : t("settlements.host.claimPending")]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs text-neutral-500",
											children: [
												cl.paymentDate,
												" ·",
												" ",
												cl.method === "hosted_link" ? t("settlements.host.payMethodOnline") : cl.method === "card_transfer" ? t("settlements.host.payMethodCard") : t("settlements.host.payMethodBank"),
												cl.note ? ` · ${cl.note}` : ""
											]
										}),
										isBatchClaim && allocations.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs text-neutral-600 tabular-nums",
											children: [
												"Покриті бронювання:",
												" ",
												allocations.map((a) => `${a.bookingId} (${money(a.allocatedAmount)})`).join(" · ")
											]
										}),
										cl.rejectionReason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-1 text-xs font-medium text-red-700",
											children: ["Причина: ", cl.rejectionReason]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "shrink-0 font-display font-bold text-neutral-950 tabular-nums",
									children: money(cl.amount)
								})]
							}, cl.id);
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					"data-testid": "host-commission-payment-history",
					className: "space-y-3 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-base font-semibold text-neutral-950",
						children: t("settlements.host.historyTitle", { count: myPayments.length })
					}), myPayments.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-neutral-500",
						children: "Підтверджених оплат комісії поки немає. Після перевірки адміністратором перекази з'являться тут."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y divide-neutral-200/70",
						children: myPayments.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-3 py-3 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-medium text-neutral-950",
								children: [
									"Бронювання ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-xs",
										children: p.bookingId
									}),
									" · Референс ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-xs",
										children: p.reference
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-neutral-500",
								children: [
									"Дата: ",
									p.paymentDate,
									p.note ? ` · ${p.note}` : ""
								]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-display font-bold text-emerald-700 tabular-nums",
								children: money(p.amount)
							})]
						}, p.id))
					})]
				})
			]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-6 lg:grid-cols-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: handleSaveHostProfile,
				className: "space-y-4 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-base font-semibold text-neutral-950",
						children: "Контактні дані власника"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block space-y-1 text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-medium text-neutral-700",
							children: "Ім'я"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							value: name,
							onChange: (e) => setName(e.target.value),
							className: "h-11 rounded-xl bg-white"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block space-y-1 text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-medium text-neutral-700",
							children: "Телефон для гостей"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							value: phone,
							onChange: (e) => setPhone(e.target.value),
							className: "h-11 rounded-xl bg-white"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block space-y-1 text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-medium text-neutral-700",
							children: "Місто"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							value: city,
							onChange: (e) => setCity(e.target.value),
							className: "h-11 rounded-xl bg-white"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "submit",
						className: "h-10 rounded-xl bg-[#0F4C45] px-5 text-white",
						children: t("common.save")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "border-t border-neutral-200/70 pt-4",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/legal/$slug",
							params: { slug: "host-terms" },
							className: "inline-flex items-center gap-1.5 text-sm font-medium text-[#0F4C45] hover:underline",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "size-4" }), " Умови співпраці власника з ROVVELA"]
						})
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSavePayout,
					className: "space-y-4 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "flex items-center gap-2 font-display text-base font-semibold text-neutral-950",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Landmark, { className: "size-4 text-[#0F4C45]" }), " Реквізити власника"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "inline-flex rounded-xl border border-neutral-200 bg-neutral-50 p-1",
							children: ["iban", "card"].map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setPayoutMethod(m),
								className: cn("rounded-lg px-3.5 py-1.5 text-xs font-medium", payoutMethod === m ? "bg-neutral-950 text-white" : "text-neutral-600 hover:text-neutral-950"),
								children: m === "iban" ? "IBAN (UA...)" : "Картка (16 цифр)"
							}, m))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							value: payoutRecipient,
							onChange: (e) => setPayoutRecipient(e.target.value),
							placeholder: "ПІБ або назва ФОП отримувача",
							className: "h-11 rounded-xl bg-white"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							value: payoutDest,
							onChange: (e) => setPayoutDest(e.target.value),
							placeholder: payoutMethod === "iban" ? "UA000000000000000000000000000" : "5375 4112 0000 0000",
							className: "h-11 rounded-xl bg-white font-mono"
						}),
						payoutMethod === "iban" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							value: payoutOkpo,
							onChange: (e) => setPayoutOkpo(e.target.value),
							placeholder: "ЄДРПОУ / РНОКПП (8 або 10 цифр, необов'язково)",
							className: "h-11 rounded-xl bg-white font-mono"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							variant: "outline",
							className: "h-10 rounded-xl bg-white",
							children: "Зберегти реквізити"
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSupport,
					className: "space-y-4 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-base font-semibold text-neutral-950",
								children: "Підтримка власників"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
								href: `mailto:${supportEmail}`,
								"data-testid": "host-support-email-link",
								className: "inline-flex items-center gap-1.5 text-xs font-medium text-[#0F4C45] hover:underline",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "size-3.5" }),
									" ",
									supportEmail
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							value: supportSubject,
							onChange: (e) => setSupportSubject(e.target.value),
							placeholder: "Тема звернення",
							className: "h-11 rounded-xl bg-white"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
							value: supportText,
							onChange: (e) => setSupportText(e.target.value),
							rows: 3,
							placeholder: "Опишіть питання щодо бронювань, об'єкта або комісій…",
							className: "rounded-xl bg-white"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							className: "h-10 rounded-xl bg-neutral-950 px-5 text-white",
							children: "Надіслати звернення"
						})
					]
				})]
			})]
		})]
	});
}
function HostCommissionsPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HostFinanceHub, { initialTab: "finance" });
}
function HostIncomePage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HostFinanceHub, { initialTab: "finance" });
}
function HostCommissionPaymentsPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HostFinanceHub, { initialTab: "finance" });
}
function HostSettingsPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HostFinanceHub, { initialTab: "settings" });
}
function HostDocumentsPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HostFinanceHub, { initialTab: "settings" });
}
function HostSupportPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HostFinanceHub, { initialTab: "settings" });
}
function HostAnalyticsPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HostHomePage, {});
}
function HostReviewsPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HostHomePage, {});
}
function HostNotificationsPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotificationsView, { role: "host" });
}
//#endregion
export { HostAnalyticsPage, HostCommissionPaymentsPage, HostCommissionsPage, HostDocumentsPage, HostIncomePage, HostNotificationsPage, HostReviewsPage, HostSettingsPage, HostSupportPage };
