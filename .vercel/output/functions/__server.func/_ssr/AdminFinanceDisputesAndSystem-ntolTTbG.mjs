import { i as __toESM } from "../_runtime.mjs";
import { C as calcHostCommissionSummary, G as isListingDeleted, X as money, b as buildFinancialReportCsv, ft as toISODate, i as CATEGORIES, x as calcControlCommissionMetrics } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { $ as isSettlementClaimTicket, Ct as recordCommissionPayment, Gt as setHostCommissionOverride, N as getCommissionSettlementClaims, Ot as rejectCommissionSettlementClaim, Pt as runStayAndCommissionAutomation, Wt as setHostBookingRestriction, Xt as setTicketStatus, _ as cn, _n as useApp, cn as toggleRegion, d as approveCommissionSettlementClaim, dn as updateLegalDocument, hn as updateSettings, kt as replyTicket, on as toggleCategory, s as adjustCommissionEntry, t as Button } from "./store-Dq-N5U6i.mjs";
import { t as Building } from "../_libs/lucide-react12.mjs";
import { t as CircleCheck } from "../_libs/lucide-react23.mjs";
import { t as CircleX } from "../_libs/lucide-react24.mjs";
import { t as Clock } from "../_libs/lucide-react27.mjs";
import { t as Download } from "../_libs/lucide-react32.mjs";
import { t as FileText } from "../_libs/lucide-react36.mjs";
import { t as History } from "../_libs/lucide-react38.mjs";
import { t as MessageSquare } from "../_libs/lucide-react52.mjs";
import { t as PenLine } from "../_libs/lucide-react56.mjs";
import { n as Percent, t as RotateCcw } from "../_libs/lucide-react58.mjs";
import { t as RefreshCw } from "../_libs/lucide-react60.mjs";
import { t as ScrollText } from "../_libs/lucide-react61.mjs";
import { t as Send } from "../_libs/lucide-react63.mjs";
import { t as Settings } from "../_libs/lucide-react64.mjs";
import { t as ShieldAlert } from "../_libs/lucide-react66.mjs";
import { t as ShieldCheck } from "../_libs/lucide-react67.mjs";
import { t as useI18n } from "./i18n-D2bgXz2x.mjs";
import { i as CommissionStatusLabel } from "./primitives-BSMzPKTD.mjs";
import { t as Input } from "./input-DIpaNJdh.mjs";
import { t as NotificationsView } from "./NotificationsView-CgGgbCin.mjs";
import { t as Textarea } from "./textarea-BYSiDBbL.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/AdminFinanceDisputesAndSystem-ntolTTbG.js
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
var SCOPE_LABELS = {
	global: "Глобальна",
	category: "Категорія",
	host: "Власник",
	listing: "Об'єкт"
};
function AdminSystemHub({ initialTab }) {
	const app = useApp();
	const { t } = useI18n();
	const [tab, setTab] = (0, import_react.useState)(initialTab);
	const [pctInput, setPctInput] = (0, import_react.useState)(String(app.settings.commissionPct));
	const [pctReason, setPctReason] = (0, import_react.useState)("");
	const [dueDaysInput, setDueDaysInput] = (0, import_react.useState)(String(app.settings.commissionDueDays ?? 14));
	const [restrictDaysInput, setRestrictDaysInput] = (0, import_react.useState)(String(app.settings.overdueRestrictionDays ?? 14));
	const [confirmWindowInput, setConfirmWindowInput] = (0, import_react.useState)(String(app.settings.stayConfirmationWindowDays ?? 5));
	const [catDrafts, setCatDrafts] = (0, import_react.useState)(() => {
		const out = {};
		for (const c of CATEGORIES) {
			const val = app.settings.categoryCommissions?.[c.id];
			out[c.id] = typeof val === "number" ? String(val) : "";
		}
		return out;
	});
	const [hostRateDrafts, setHostRateDrafts] = (0, import_react.useState)({});
	const [hostRateReasons, setHostRateReasons] = (0, import_react.useState)({});
	const [entryFilter, setEntryFilter] = (0, import_react.useState)("all");
	const [entryQuery, setEntryQuery] = (0, import_react.useState)("");
	const [payingEntryId, setPayingEntryId] = (0, import_react.useState)(null);
	const [payAmount, setPayAmount] = (0, import_react.useState)("");
	const [payDate, setPayDate] = (0, import_react.useState)(toISODate(/* @__PURE__ */ new Date()));
	const [payRef, setPayRef] = (0, import_react.useState)("");
	const [payNote, setPayNote] = (0, import_react.useState)("");
	const [adjustingEntryId, setAdjustingEntryId] = (0, import_react.useState)(null);
	const [adjAmount, setAdjAmount] = (0, import_react.useState)("");
	const [adjReason, setAdjReason] = (0, import_react.useState)("");
	const [rejectingClaimId, setRejectingClaimId] = (0, import_react.useState)(null);
	const [rejectClaimReason, setRejectClaimReason] = (0, import_react.useState)("");
	const [opName, setOpName] = (0, import_react.useState)(app.settings.operatorLegalName ?? "");
	const [opStatus, setOpStatus] = (0, import_react.useState)(app.settings.operatorStatus ?? "");
	const [opEmail, setOpEmail] = (0, import_react.useState)(app.settings.operatorContactEmail ?? app.settings.supportEmail ?? "");
	const [opEdrpou, setOpEdrpou] = (0, import_react.useState)(app.settings.operatorEdrpou ?? "");
	const [opAddress, setOpAddress] = (0, import_react.useState)(app.settings.operatorAddress ?? "");
	const [opIban, setOpIban] = (0, import_react.useState)(app.settings.operatorIban ?? "");
	const [opBankCard, setOpBankCard] = (0, import_react.useState)(app.settings.operatorBankCard ?? "");
	const [opCardHolder, setOpCardHolder] = (0, import_react.useState)(app.settings.operatorCardHolder ?? "");
	const [opBankName, setOpBankName] = (0, import_react.useState)(app.settings.operatorBankName ?? "");
	const [opMfo, setOpMfo] = (0, import_react.useState)(app.settings.operatorMfo ?? "");
	const [opPurposeTpl, setOpPurposeTpl] = (0, import_react.useState)(app.settings.operatorPaymentPurposeTemplate ?? "Оплата комісії ROVVELA за бронюванням {bookingId}");
	const [opPaymentUrl, setOpPaymentUrl] = (0, import_react.useState)(app.settings.operatorCommissionPaymentUrl ?? "");
	const [channelBank, setChannelBank] = (0, import_react.useState)(app.settings.operatorPaymentChannels?.includes("bank_transfer") ?? true);
	const [channelCard, setChannelCard] = (0, import_react.useState)(app.settings.operatorPaymentChannels?.includes("card_transfer") ?? Boolean(app.settings.operatorBankCard));
	const [channelHosted, setChannelHosted] = (0, import_react.useState)(app.settings.operatorPaymentChannels?.includes("hosted_link") ?? false);
	const [opActiveMethod, setOpActiveMethod] = (0, import_react.useState)(app.settings.operatorActivePaymentMethod ?? "both");
	const [opPaymentNote, setOpPaymentNote] = (0, import_react.useState)(app.settings.operatorPaymentNote ?? "");
	const [premoderation, setPremoderation] = (0, import_react.useState)(app.settings.premoderation);
	const [minPhotos, setMinPhotos] = (0, import_react.useState)(String(app.settings.minPhotos ?? 3));
	const [selectedSlug, setSelectedSlug] = (0, import_react.useState)(app.legalDocs[0]?.slug ?? "terms");
	const activeDoc = app.legalDocs.find((d) => d.slug === selectedSlug) ?? app.legalDocs[0];
	const [docTitle, setDocTitle] = (0, import_react.useState)(activeDoc?.title ?? "");
	const [docVersion, setDocVersion] = (0, import_react.useState)(activeDoc?.version ?? "1.0");
	const [docContent, setDocContent] = (0, import_react.useState)(activeDoc?.content ?? "");
	const [ticketReplies, setTicketReplies] = (0, import_react.useState)({});
	const [auditQuery, setAuditQuery] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		setTab(initialTab);
	}, [initialTab]);
	(0, import_react.useEffect)(() => {
		setPctInput(String(app.settings.commissionPct));
		setDueDaysInput(String(app.settings.commissionDueDays ?? 14));
		setRestrictDaysInput(String(app.settings.overdueRestrictionDays ?? 14));
		setConfirmWindowInput(String(app.settings.stayConfirmationWindowDays ?? 5));
		setOpName(app.settings.operatorLegalName ?? "");
		setOpStatus(app.settings.operatorStatus ?? "");
		setOpEmail(app.settings.operatorContactEmail ?? app.settings.supportEmail ?? "");
		setOpEdrpou(app.settings.operatorEdrpou ?? "");
		setOpAddress(app.settings.operatorAddress ?? "");
		setOpIban(app.settings.operatorIban ?? "");
		setOpBankCard(app.settings.operatorBankCard ?? "");
		setOpCardHolder(app.settings.operatorCardHolder ?? "");
		setOpBankName(app.settings.operatorBankName ?? "");
		setOpMfo(app.settings.operatorMfo ?? "");
		setOpPurposeTpl(app.settings.operatorPaymentPurposeTemplate ?? "Оплата комісії ROVVELA за бронюванням {bookingId}");
		setOpPaymentUrl(app.settings.operatorCommissionPaymentUrl ?? "");
		setChannelBank(app.settings.operatorPaymentChannels?.includes("bank_transfer") ?? true);
		setChannelCard(app.settings.operatorPaymentChannels?.includes("card_transfer") ?? Boolean(app.settings.operatorBankCard));
		setChannelHosted(app.settings.operatorPaymentChannels?.includes("hosted_link") ?? false);
		setOpActiveMethod(app.settings.operatorActivePaymentMethod ?? "both");
		setOpPaymentNote(app.settings.operatorPaymentNote ?? "");
		setPremoderation(app.settings.premoderation);
		setMinPhotos(String(app.settings.minPhotos ?? 3));
		const nextCats = {};
		for (const c of CATEGORIES) {
			const val = app.settings.categoryCommissions?.[c.id];
			nextCats[c.id] = typeof val === "number" ? String(val) : "";
		}
		setCatDrafts(nextCats);
	}, [app.settings]);
	(0, import_react.useEffect)(() => {
		if (!activeDoc) return;
		setDocTitle(activeDoc.title);
		setDocVersion(activeDoc.version);
		setDocContent(activeDoc.content);
	}, [activeDoc]);
	const entries = (0, import_react.useMemo)(() => (app.commissionEntries ?? []).filter((c) => !c.isTest).sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")), [app.commissionEntries]);
	const payments = (0, import_react.useMemo)(() => [...app.commissionPayments ?? []].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")), [app.commissionPayments]);
	const rateHistory = (0, import_react.useMemo)(() => [...app.commissionRateHistory ?? []].sort((a, b) => (b.changedAt ?? "").localeCompare(a.changedAt ?? "")), [app.commissionRateHistory]);
	const settlementClaims = (0, import_react.useMemo)(() => getCommissionSettlementClaims(app), [app]);
	const pendingClaims = (0, import_react.useMemo)(() => settlementClaims.filter((cl) => cl.status === "pending_review"), [settlementClaims]);
	const supportTickets = (0, import_react.useMemo)(() => app.tickets.filter((tk) => !isSettlementClaimTicket(tk)), [app.tickets]);
	const metrics = (0, import_react.useMemo)(() => calcControlCommissionMetrics(app.bookings.filter((b) => !b.isTest), entries, payments), [
		app.bookings,
		entries,
		payments
	]);
	const filteredEntries = (0, import_react.useMemo)(() => {
		const q = entryQuery.trim().toLowerCase();
		const todayIso = toISODate(/* @__PURE__ */ new Date());
		return entries.filter((c) => {
			const remaining = Math.max(0, c.commissionAmount - c.paidAmount);
			const isOverdue = c.status === "overdue" || remaining > 0 && c.dueAt.slice(0, 10) < todayIso && c.status !== "waived" && c.status !== "paid";
			if (entryFilter === "open" && (remaining <= 0 || c.status === "paid" || c.status === "waived")) return false;
			if (entryFilter === "overdue" && !isOverdue) return false;
			if (entryFilter === "paid" && c.status !== "paid") return false;
			if (entryFilter === "waived" && c.status !== "waived") return false;
			if (q) {
				const host = app.users.find((u) => u.id === c.hostId || c.hostUid && u.uid === c.hostUid);
				const listing = app.listings.find((l) => l.id === c.listingId);
				if (!`${c.id} ${c.bookingId} ${host?.name ?? ""} ${host?.email ?? ""} ${listing?.title ?? ""}`.toLowerCase().includes(q)) return false;
			}
			return true;
		});
	}, [
		entries,
		entryFilter,
		entryQuery,
		app.users,
		app.listings
	]);
	const hostsMatrix = (0, import_react.useMemo)(() => {
		const liveListings = app.listings.filter((l) => !isListingDeleted(l) && !l.isTest);
		const liveBookings = app.bookings.filter((b) => !b.isTest);
		return app.users.filter((u) => u.role === "host" || u.canHost).map((host) => {
			const hostListings = liveListings.filter((l) => l.hostId === host.id || host.uid && l.hostUid === host.uid);
			const hostBookings = liveBookings.filter((b) => b.hostId === host.id || host.uid && b.hostUid === host.uid);
			const hostEntries = entries.filter((e) => e.hostId === host.id || host.uid && e.hostUid === host.uid);
			const summary = calcHostCommissionSummary(hostBookings, hostEntries);
			return {
				host,
				listingsCount: hostListings.length,
				summary
			};
		}).sort((a, b) => b.summary.currentDebt - a.summary.currentDebt);
	}, [
		app.users,
		app.listings,
		app.bookings,
		entries
	]);
	const handleSaveGlobalTerms = (e) => {
		e.preventDefault();
		const pct = Number(pctInput);
		const dueDays = Math.round(Number(dueDaysInput));
		const restrictDays = Math.round(Number(restrictDaysInput));
		const confirmDays = Math.round(Number(confirmWindowInput));
		if (!Number.isFinite(pct) || pct < 0 || pct > 50) {
			toast.error("Вкажіть коректну ставку комісії (0–50%)");
			return;
		}
		if (!Number.isFinite(dueDays) || dueDays < 1 || dueDays > 60) {
			toast.error("Термін сплати комісії має бути від 1 до 60 днів");
			return;
		}
		if (!Number.isFinite(restrictDays) || restrictDays < 1 || restrictDays > 90) {
			toast.error("Поріг обмеження прострочення має бути від 1 до 90 днів");
			return;
		}
		try {
			updateSettings({
				commissionPct: pct,
				commissionDueDays: dueDays,
				overdueRestrictionDays: restrictDays,
				stayConfirmationWindowDays: Math.max(1, Math.min(30, confirmDays || 5))
			}, pctReason.trim() || `Оновлено комерційні умови платформи (комісія ${pct}%)`);
			setPctReason("");
			toast.success(`Умови збережено: глобальна комісія ${pct}%, термін сплати ${dueDays} дн.`);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося оновити умови");
		}
	};
	const handleSaveCategoryRates = () => {
		const nextMap = {};
		for (const c of CATEGORIES) {
			const raw = (catDrafts[c.id] ?? "").trim();
			if (raw === "") continue;
			const val = Number(raw);
			if (!Number.isFinite(val) || val < 0 || val > 50) {
				toast.error(`Некоректна ставка для категорії «${c.label}» (0–50%)`);
				return;
			}
			nextMap[c.id] = Math.round(val * 100) / 100;
		}
		try {
			updateSettings({ categoryCommissions: nextMap }, "Оновлено індивідуальні ставки комісії за категоріями житла");
			toast.success("Ставки за категоріями збережено");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося зберегти категорії");
		}
	};
	const handleSaveHostOverride = (hostId, hostName) => {
		const raw = (hostRateDrafts[hostId] ?? "").trim();
		const pct = raw === "" ? null : Number(raw);
		if (pct !== null && (!Number.isFinite(pct) || pct < 0 || pct > 50)) {
			toast.error("Вкажіть ставку від 0% до 50% або залиште порожнім");
			return;
		}
		try {
			setHostCommissionOverride(hostId, pct, (hostRateReasons[hostId] ?? "").trim());
			setHostRateReasons((prev) => ({
				...prev,
				[hostId]: ""
			}));
			toast.success(pct === null ? `Для ${hostName} діє глобальна ставка (${app.settings.commissionPct}%)` : `Для ${hostName} встановлено індивідуальну ставку ${pct}% (для майбутніх бронювань)`);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося оновити ставку власника");
		}
	};
	const handleToggleHostRestrict = (hostId, restricted, hostName) => {
		try {
			setHostBookingRestriction(hostId, restricted, restricted ? "Обмеження нових бронювань через прострочену заборгованість по комісії" : "Обмеження знято адміністратором");
			toast.success(restricted ? `Обмежено нові бронювання для ${hostName}` : `Відновлено прийом бронювань для ${hostName}`);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося змінити обмеження");
		}
	};
	const handleSubmitPayment = (entryId) => {
		const amount = Math.round(Number(payAmount));
		if (!Number.isFinite(amount) || amount <= 0) {
			toast.error("Вкажіть коректну суму переказу");
			return;
		}
		if (payRef.trim().length < 3) {
			toast.error("Вкажіть номер платіжного доручення або референс (мін. 3 символи)");
			return;
		}
		try {
			recordCommissionPayment(entryId, {
				amount,
				paymentDate: payDate || toISODate(/* @__PURE__ */ new Date()),
				reference: payRef.trim(),
				note: payNote.trim()
			});
			setPayingEntryId(null);
			setPayAmount("");
			setPayRef("");
			setPayNote("");
			toast.success(`Оплату ${money(amount)} підтверджено та зафіксовано в історії`);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося зафіксувати оплату");
		}
	};
	const handleSubmitAdjust = (entryId) => {
		const nextAmt = Math.round(Number(adjAmount));
		if (!Number.isFinite(nextAmt) || nextAmt < 0) {
			toast.error("Сума не може бути від'ємною");
			return;
		}
		if (adjReason.trim().length < 5) {
			toast.error("Вкажіть причину коригування (мін. 5 символів)");
			return;
		}
		try {
			adjustCommissionEntry(entryId, nextAmt, adjReason.trim());
			setAdjustingEntryId(null);
			setAdjAmount("");
			setAdjReason("");
			toast.success(nextAmt === 0 ? "Нарахування списано (обнулено)" : `Суму комісії скориговано до ${money(nextAmt)}`);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося скоригувати комісію");
		}
	};
	const handleRunAutomation = () => {
		try {
			const res = runStayAndCommissionAutomation(toISODate(/* @__PURE__ */ new Date()));
			toast.success(`Перевірка завершена: прострочено ${res.markedOverdue}, обмежено власників ${res.hostsRestricted}`);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося виконати перевірку");
		}
	};
	const handleExportCommissionsCsv = () => {
		const headers = [
			"ID нарахування",
			"Бронювання",
			"Власник",
			"Об'єкт",
			"Сума проживання (UAH)",
			"Ставка (%)",
			"Комісія (UAH)",
			"Сплачено (UAH)",
			"Залишок (UAH)",
			"Термін сплати",
			"Статус"
		];
		const rows = entries.map((c) => {
			const host = app.users.find((u) => u.id === c.hostId || c.hostUid && u.uid === c.hostUid);
			const listing = app.listings.find((l) => l.id === c.listingId);
			return [
				c.id,
				c.bookingId,
				host?.name ?? c.hostId,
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
		downloadCsvFile(`rovvela-commissions-${toISODate(/* @__PURE__ */ new Date())}.csv`, buildFinancialReportCsv(headers, rows));
		toast.success("Реєстр комісій CSV завантажено");
	};
	const handleApproveClaim = (claimId) => {
		try {
			approveCommissionSettlementClaim(claimId);
			toast.success("Надходження комісії підтверджено та зафіксовано в історії");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося підтвердити заявку");
		}
	};
	const handleRejectClaim = (claimId) => {
		const clean = rejectClaimReason.trim();
		if (clean.length < 3) {
			toast.error("Вкажіть причину відхилення (мін. 3 символи)");
			return;
		}
		try {
			rejectCommissionSettlementClaim(claimId, clean);
			setRejectingClaimId(null);
			setRejectClaimReason("");
			toast.success("Заявку відхилено, власнику надіслано сповіщення");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося відхилити заявку");
		}
	};
	const handleSaveSettlementRequisites = (e) => {
		e.preventDefault();
		const cleanIban = opIban.replace(/\s+/g, "").toUpperCase();
		if (cleanIban && !/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(cleanIban)) {
			toast.error("Вкажіть коректний формат IBAN (наприклад, UA213223130000026007233566001)");
			return;
		}
		const cleanCardDigits = opBankCard.replace(/[\s-]+/g, "");
		if (cleanCardDigits && !/^\d{16}$/.test(cleanCardDigits)) {
			toast.error("Вкажіть коректний 16-значний номер банківської картки");
			return;
		}
		if (channelCard && !cleanCardDigits) {
			toast.error("Вкажіть 16-значний номер картки для отримання оплат на картку");
			return;
		}
		const formattedBankCard = cleanCardDigits ? cleanCardDigits.replace(/(\d{4})(?=\d)/g, "$1 ") : "";
		const cleanUrl = opPaymentUrl.trim();
		if (cleanUrl) try {
			if (new URL(cleanUrl).protocol !== "https:") {
				toast.error("Посилання на оплату повинно використовувати захищений протокол https://");
				return;
			}
		} catch {
			toast.error("Вкажіть коректне https:// посилання платіжного провайдера");
			return;
		}
		const channels = [];
		if (channelBank) channels.push("bank_transfer");
		if (channelCard && cleanCardDigits) channels.push("card_transfer");
		if (channelHosted && cleanUrl) channels.push("hosted_link");
		if (channels.length === 0) channels.push(cleanCardDigits ? "card_transfer" : "bank_transfer");
		try {
			updateSettings({
				operatorLegalName: opName.trim(),
				operatorEdrpou: opEdrpou.trim(),
				operatorContactEmail: opEmail.trim(),
				operatorIban: cleanIban,
				operatorBankCard: formattedBankCard,
				operatorCardHolder: opCardHolder.trim(),
				operatorBankName: opBankName.trim(),
				operatorMfo: opMfo.trim(),
				operatorPaymentPurposeTemplate: opPurposeTpl.trim() || "Оплата комісії ROVVELA за бронюванням {bookingId}",
				operatorPaymentChannels: channels,
				operatorActivePaymentMethod: opActiveMethod,
				operatorPaymentNote: opPaymentNote.trim(),
				operatorCommissionPaymentUrl: cleanUrl,
				hostCommissionOnlinePayEnabled: Boolean(channelHosted && cleanUrl)
			}, "Оновлено банківські реквізити та способи отримання комісії ROVVELA");
			toast.success("Реквізити для отримання комісії збережено в базі");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося зберегти реквізити");
		}
	};
	const handleSaveSettings = (e) => {
		e.preventDefault();
		const pct = Number(pctInput);
		const photosNum = Math.max(1, Math.min(20, Math.round(Number(minPhotos) || 3)));
		try {
			updateSettings({
				commissionPct: Number.isFinite(pct) ? pct : app.settings.commissionPct,
				operatorLegalName: opName.trim(),
				operatorStatus: opStatus.trim(),
				operatorContactEmail: opEmail.trim(),
				supportEmail: opEmail.trim() || app.settings.supportEmail,
				operatorEdrpou: opEdrpou.trim(),
				operatorAddress: opAddress.trim(),
				premoderation,
				minPhotos: photosNum
			});
			toast.success("Налаштування платформи збережено в базі");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося зберегти налаштування");
		}
	};
	const handleSaveDoc = (e) => {
		e.preventDefault();
		if (!activeDoc) return;
		try {
			updateLegalDocument(activeDoc.slug, {
				title: docTitle.trim() || activeDoc.title,
				summary: activeDoc.summary,
				version: docVersion.trim() || activeDoc.version,
				content: docContent
			});
			toast.success("Юридичний документ оновлено");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося зберегти документ");
		}
	};
	const handleReplyTicket = (ticketId) => {
		const text = (ticketReplies[ticketId] ?? "").trim();
		if (!text) return;
		try {
			replyTicket(ticketId, text);
			setTicketReplies((prev) => ({
				...prev,
				[ticketId]: ""
			}));
			toast.success("Відповідь надіслано користувачу");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося відповісти");
		}
	};
	const filteredAudit = (0, import_react.useMemo)(() => {
		const q = auditQuery.trim().toLowerCase();
		return app.audit.filter((a) => !q || `${a.action} ${a.actor} ${a.target}`.toLowerCase().includes(q)).slice(0, 60);
	}, [app.audit, auditQuery]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl",
					children: tab === "commissions" ? "Фінанси та комісії" : tab === "history" ? "Історія фінансових операцій" : tab === "settings" ? "Налаштування платформи" : tab === "legal" ? "Юридичні документи" : "Журнал аудиту та підтримка"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-1 text-sm text-slate-600 tabular-nums",
					children: [
						"Глобальна ставка: ",
						app.settings.commissionPct,
						"% · Нарахувань: ",
						entries.length,
						" · Платежів: ",
						payments.length
					]
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "inline-flex flex-wrap rounded-xl border border-slate-200/80 bg-white/80 p-1",
					children: [
						{
							id: "commissions",
							label: "Комісії та борги",
							icon: Percent
						},
						{
							id: "history",
							label: "Історія операцій",
							icon: History
						},
						{
							id: "settings",
							label: "Налаштування",
							icon: Settings
						},
						{
							id: "legal",
							label: "Документи",
							icon: FileText
						},
						{
							id: "audit",
							label: "Журнал",
							icon: ScrollText
						}
					].map((item) => {
						const Icon = item.icon;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setTab(item.id),
							className: cn("inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors whitespace-nowrap", tab === item.id ? "bg-slate-950 text-white" : "text-slate-600 hover:text-slate-950"),
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-4" }),
								" ",
								item.label
							]
						}, item.id);
					})
				})]
			}),
			tab === "commissions" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-4 lg:grid-cols-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-slate-500",
										children: "Нараховано комісії"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 font-display text-2xl font-bold text-slate-950 tabular-nums",
										children: money(metrics.totalAccrued)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-xs text-slate-500 tabular-nums",
										children: ["Оборот: ", money(metrics.completedStaysTurnover)]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-slate-500",
										children: "Отримано на рахунок"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 font-display text-2xl font-bold text-emerald-700 tabular-nums",
										children: money(metrics.totalReceived)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-xs text-slate-500 tabular-nums",
										children: ["Підтверджених оплат: ", metrics.receiptsCount]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-slate-500",
										children: "Загальна заборгованість"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 font-display text-2xl font-bold text-amber-700 tabular-nums",
										children: money(metrics.totalDebt)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-xs text-slate-500 tabular-nums",
										children: ["Боржників: ", metrics.hostsWithDebtCount]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-slate-500",
										children: "Прострочений борг"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: cn("mt-2 font-display text-2xl font-bold tabular-nums", metrics.totalOverdue > 0 ? "text-red-700" : "text-slate-950"),
										children: money(metrics.totalOverdue)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-xs text-slate-500 tabular-nums",
										children: ["Прострочених рахунків: ", metrics.overdueEntriesCount]
									})
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						"data-testid": "admin-pending-claims",
						className: "space-y-4 rounded-3xl border border-emerald-200/80 bg-emerald-50/50 p-6 shadow-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap items-center justify-between gap-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "flex items-center gap-2 font-display text-base font-semibold text-slate-950",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "size-4 text-[#0F4C45]" }), t("settlements.admin.claimsTitle", { count: pendingClaims.length })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-xs text-slate-600",
								children: t("settlements.admin.claimsSubtitle")
							})] })
						}), pendingClaims.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "rounded-2xl border border-emerald-200/60 bg-white/80 px-4 py-3 text-sm text-slate-500",
							children: t("settlements.admin.noPendingClaims")
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "divide-y divide-emerald-200/70 overflow-hidden rounded-2xl border border-emerald-200/80 bg-white",
							children: pendingClaims.map((cl) => {
								const allocations = cl.allocations ?? [];
								const isBatchClaim = Boolean(cl.isBatch || allocations.length > 1);
								const snap = cl.requisitesSnapshot;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									"data-testid": `admin-claim-row-${cl.id}`,
									className: "space-y-3 p-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0 space-y-1.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-semibold text-slate-950",
														children: cl.hostName
													}), isBatchClaim ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														"data-testid": `admin-batch-claim-badge-${cl.id}`,
														className: "rounded-md bg-[#0F4C45]/10 px-2 py-0.5 text-xs font-semibold text-[#0F4C45]",
														children: [
															"Зведений платіж (",
															allocations.length,
															" бронювань)"
														]
													}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono text-xs text-slate-600",
														children: cl.bookingId
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-sm text-slate-700 tabular-nums",
													children: [
														"Сума:",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
															className: "text-[#0F4C45]",
															children: money(cl.amount)
														}),
														" · Референс:",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-mono font-semibold text-slate-950",
															children: cl.reference
														}),
														" ",
														"· Дата: ",
														cl.paymentDate
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-xs text-slate-500",
													children: [
														"Спосіб:",
														" ",
														cl.method === "hosted_link" ? t("settlements.host.payMethodOnline") : cl.method === "card_transfer" ? t("settlements.host.payMethodCard") : t("settlements.host.payMethodBank"),
														cl.note ? ` · ${cl.note}` : ""
													]
												}),
												allocations.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													"data-testid": `admin-claim-allocations-${cl.id}`,
													className: "mt-2 rounded-xl border border-slate-200/80 bg-slate-50/75 p-2.5 text-xs",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "font-medium text-slate-700",
														children: [
															"Покриті нарахування (",
															allocations.length,
															"):"
														]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
														className: "mt-1 space-y-1 text-slate-600 tabular-nums",
														children: allocations.map((alloc) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
															className: "flex items-center justify-between gap-2",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-mono text-[11px] text-slate-700",
																children: alloc.bookingId
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-semibold text-slate-900",
																children: money(alloc.allocatedAmount)
															})]
														}, `${cl.id}-${alloc.commissionEntryId}`))
													})]
												}),
												snap && (snap.iban || snap.bankCard || snap.legalName) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													"data-testid": `admin-claim-snapshot-${cl.id}`,
													className: "text-[11px] text-slate-500",
													children: [
														"Реквізити на момент оплати:",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-mono",
															children: cl.method === "card_transfer" ? snap.bankCard || snap.iban || "—" : snap.iban || snap.bankCard || "—"
														}),
														snap.legalName ? ` (${snap.legalName})` : ""
													]
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-2 sm:shrink-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
												type: "button",
												size: "sm",
												"data-testid": `approve-claim-${cl.id}`,
												onClick: () => handleApproveClaim(cl.id),
												className: "h-9 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-3.5" }),
													" ",
													t("settlements.admin.approve")
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
												type: "button",
												size: "sm",
												variant: "outline",
												"data-testid": `reject-claim-${cl.id}`,
												onClick: () => {
													if (rejectingClaimId === cl.id) setRejectingClaimId(null);
													else {
														setRejectingClaimId(cl.id);
														setRejectClaimReason("");
													}
												},
												className: "h-9 rounded-xl border-red-200 bg-white text-red-700 hover:bg-red-50",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "size-3.5" }),
													" ",
													t("settlements.admin.reject")
												]
											})]
										})]
									}), rejectingClaimId === cl.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50/70 p-3 sm:flex-row",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											value: rejectClaimReason,
											onChange: (e) => setRejectClaimReason(e.target.value),
											placeholder: t("settlements.admin.rejectReason"),
											"data-testid": "reject-claim-reason-input",
											className: "h-9 flex-1 rounded-lg bg-white text-sm"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												size: "sm",
												"data-testid": "confirm-reject-claim-btn",
												onClick: () => handleRejectClaim(cl.id),
												className: "h-9 rounded-lg bg-red-700 text-white hover:bg-red-800",
												children: t("settlements.admin.confirmReject")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												size: "sm",
												variant: "ghost",
												onClick: () => setRejectingClaimId(null),
												className: "h-9 rounded-lg",
												children: t("common.cancel")
											})]
										})]
									})]
								}, cl.id);
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleSaveSettlementRequisites,
						"data-testid": "admin-settlement-requisites",
						className: "space-y-4 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "flex items-center gap-2 font-display text-base font-semibold text-slate-950",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building, { className: "size-4 text-[#0F4C45]" }), t("settlements.admin.requisitesTitle")]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-xs text-slate-500",
								children: t("settlements.admin.requisitesSubtitle")
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid gap-3 sm:grid-cols-2 lg:grid-cols-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-1 text-xs sm:col-span-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium text-slate-700",
											children: t("settlements.host.iban")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											value: opIban,
											onChange: (e) => setOpIban(e.target.value),
											placeholder: "UA213223130000026007233566001",
											"data-testid": "admin-iban-input",
											className: "h-10 rounded-xl bg-white font-mono"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-1 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium text-slate-700",
											children: t("settlements.admin.bankCardLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											value: opBankCard,
											onChange: (e) => {
												const val = e.target.value;
												setOpBankCard(val);
												if (val.replace(/[\s-]+/g, "").length >= 16) setChannelCard(true);
											},
											placeholder: "4149 4991 0000 0000",
											inputMode: "numeric",
											"data-testid": "admin-bank-card-input",
											className: "h-10 rounded-xl bg-white font-mono"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-1 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium text-slate-700",
											children: t("settlements.admin.cardHolderLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											value: opCardHolder,
											onChange: (e) => setOpCardHolder(e.target.value),
											placeholder: "Іван Петренко / ФОП РОВВЕЛА",
											"data-testid": "admin-card-holder-input",
											className: "h-10 rounded-xl bg-white"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-1 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium text-slate-700",
											children: t("settlements.host.bankName")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											value: opBankName,
											onChange: (e) => setOpBankName(e.target.value),
											placeholder: "АТ КБ «ПриватБанк»",
											"data-testid": "admin-bank-input",
											className: "h-10 rounded-xl bg-white"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-1 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium text-slate-700",
											children: t("settlements.host.recipient")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											value: opName,
											onChange: (e) => setOpName(e.target.value),
											placeholder: "ФОП / ТОВ РОВВЕЛА",
											"data-testid": "admin-legal-name-input",
											className: "h-10 rounded-xl bg-white"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-1 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium text-slate-700",
											children: t("settlements.host.edrpou")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											value: opEdrpou,
											onChange: (e) => setOpEdrpou(e.target.value),
											placeholder: "12345678",
											className: "h-10 rounded-xl bg-white font-mono"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-1 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium text-slate-700",
											children: t("settlements.host.mfo")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											value: opMfo,
											onChange: (e) => setOpMfo(e.target.value),
											placeholder: "305299",
											className: "h-10 rounded-xl bg-white font-mono"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-1 text-xs sm:col-span-2 lg:col-span-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium text-slate-700",
											children: t("settlements.admin.purposeTemplate")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											value: opPurposeTpl,
											onChange: (e) => setOpPurposeTpl(e.target.value),
											placeholder: "Оплата комісії ROVVELA за бронюванням {bookingId}",
											className: "h-10 rounded-xl bg-white"
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid gap-3 sm:grid-cols-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-medium text-slate-800",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: channelBank,
											onChange: (e) => setChannelBank(e.target.checked),
											className: "size-4 accent-[#0F4C45]"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("settlements.admin.channelBank") })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-medium text-slate-800",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: channelCard,
											onChange: (e) => setChannelCard(e.target.checked),
											"data-testid": "admin-channel-card-checkbox",
											className: "size-4 accent-[#0F4C45]"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("settlements.admin.channelCard") })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-medium text-slate-800",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: channelHosted,
											onChange: (e) => setChannelHosted(e.target.checked),
											className: "size-4 accent-[#0F4C45]"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("settlements.admin.channelHosted") })]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid gap-3 sm:grid-cols-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "space-y-1 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium text-slate-700",
										children: "Активний / пріоритетний спосіб отримання комісії"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: opActiveMethod,
										onChange: (e) => setOpActiveMethod(e.target.value),
										"data-testid": "admin-active-method-select",
										className: "h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "both",
												children: "Обидва способи (IBAN та банківська картка)"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "bank_transfer",
												children: "Пріоритетно — переказ за IBAN"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "card_transfer",
												children: "Пріоритетно — переказ на картку"
											})
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "space-y-1 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium text-slate-700",
										children: "Примітка / інструкція з оплати для власників"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: opPaymentNote,
										onChange: (e) => setOpPaymentNote(e.target.value),
										placeholder: "Напр.: Вкажіть номер бронювання або e-mail акаунта у коментарі до переказу",
										"data-testid": "admin-payment-note-input",
										className: "h-10 rounded-xl bg-white"
									})]
								})]
							}),
							channelHosted && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block space-y-1 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-medium text-slate-700",
									children: t("settlements.admin.paymentUrl")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "url",
									value: opPaymentUrl,
									onChange: (e) => setOpPaymentUrl(e.target.value),
									placeholder: "https://pay.liqpay.ua/...",
									"data-testid": "admin-payment-url-input",
									className: "h-10 rounded-xl bg-white font-mono"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: "Зміна реквізитів діє лише для майбутніх переказів і не змінює вже подані заявки та історію платежів."
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "submit",
									"data-testid": "admin-save-requisites-btn",
									className: "h-10 shrink-0 rounded-xl bg-[#0F4C45] px-5 text-white hover:bg-[#0B3B35]",
									children: t("settlements.admin.saveRequisites")
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleSaveGlobalTerms,
						className: "space-y-4 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-base font-semibold text-slate-950",
									children: "Глобальна ставка платформи та правила розрахунків"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-slate-500",
									children: [
										"Пріоритет розрахунку для майбутніх бронювань: Об'єкт → Власник → Категорія → Глобальна (",
										app.settings.commissionPct,
										"%). Існуючі бронювання зберігають свою ставку."
									]
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										size: "sm",
										variant: "outline",
										onClick: handleRunAutomation,
										className: "h-9 rounded-xl bg-white",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "size-3.5" }), " Перевірити прострочення"]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										size: "sm",
										variant: "outline",
										onClick: handleExportCommissionsCsv,
										className: "h-9 rounded-xl bg-white",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "size-3.5" }), " Експорт CSV"]
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid gap-3 sm:grid-cols-2 lg:grid-cols-5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-1 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium text-slate-700",
											children: "Глобальна комісія (%)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											type: "number",
											min: 0,
											max: 50,
											step: .5,
											value: pctInput,
											onChange: (e) => setPctInput(e.target.value),
											className: "h-10 rounded-xl bg-white tabular-nums"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-1 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium text-slate-700",
											children: "Термін сплати (днів)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											type: "number",
											min: 1,
											max: 60,
											value: dueDaysInput,
											onChange: (e) => setDueDaysInput(e.target.value),
											className: "h-10 rounded-xl bg-white tabular-nums"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-1 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium text-slate-700",
											children: "Обмеження після (днів)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											type: "number",
											min: 1,
											max: 90,
											value: restrictDaysInput,
											onChange: (e) => setRestrictDaysInput(e.target.value),
											className: "h-10 rounded-xl bg-white tabular-nums"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-1 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium text-slate-700",
											children: "Підтвердження проживання (дн.)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											type: "number",
											min: 1,
											max: 30,
											value: confirmWindowInput,
											onChange: (e) => setConfirmWindowInput(e.target.value),
											className: "h-10 rounded-xl bg-white tabular-nums"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-1 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium text-slate-700",
											children: "Причина зміни"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											value: pctReason,
											onChange: (e) => setPctReason(e.target.value),
											placeholder: "Напр.: Сезонний тариф",
											className: "h-10 rounded-xl bg-white"
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex justify-end",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "submit",
									className: "h-10 rounded-xl bg-slate-950 px-5 text-white hover:bg-slate-800",
									children: "Зберегти глобальні умови"
								})
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-3 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-base font-semibold text-slate-950",
							children: "Індивідуальні умови для власників"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-slate-500",
							children: [
								"Задайте персональний % для окремого власника (порожнє поле = глобальна ставка",
								" ",
								app.settings.commissionPct,
								"%) або обмежте нові бронювання при простроченні."
							]
						})] }), hostsMatrix.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "py-4 text-sm text-slate-500",
							children: "Зареєстрованих власників поки немає."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-x-auto",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "w-full text-left text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
									className: "border-b border-slate-200/80 text-xs text-slate-500",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2.5 pr-4 font-medium",
											children: "Власник"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3 py-2.5 font-medium",
											children: "Оборот / Борг"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3 py-2.5 font-medium",
											children: "Діюча ставка"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3 py-2.5 font-medium",
											children: "Нова ставка (%) і коментар"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2.5 pl-3 text-right font-medium",
											children: "Дії"
										})
									] })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
									className: "divide-y divide-slate-200/70 tabular-nums",
									children: hostsMatrix.map(({ host, listingsCount, summary }) => {
										const hasOverride = typeof host.commissionOverridePct === "number";
										const effPct = hasOverride ? host.commissionOverridePct : app.settings.commissionPct;
										const draftVal = hostRateDrafts[host.id] !== void 0 ? hostRateDrafts[host.id] : hasOverride ? String(host.commissionOverridePct) : "";
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											className: "align-middle",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "py-3 pr-4",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-semibold text-slate-950",
														children: host.name
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-xs text-slate-500",
														children: [
															host.email,
															" · Об'єктів: ",
															listingsCount
														]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "px-3 py-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-medium text-slate-900",
														children: money(summary.completedStayTurnover)
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: cn("text-xs font-medium", summary.overdueDebt > 0 ? "text-red-700" : summary.currentDebt > 0 ? "text-amber-700" : "text-emerald-700"),
														children: summary.currentDebt > 0 ? `Борг: ${money(summary.currentDebt)}` : "Боргу немає"
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "px-3 py-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: cn("font-semibold", hasOverride ? "text-[#0F4C45]" : "text-slate-800"),
														children: [effPct, "%"]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] text-slate-500",
														children: hasOverride ? "Індивідуальна" : "Глобальна"
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-3",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
															type: "number",
															min: 0,
															max: 50,
															step: .5,
															value: draftVal,
															placeholder: `${app.settings.commissionPct}`,
															onChange: (e) => setHostRateDrafts((prev) => ({
																...prev,
																[host.id]: e.target.value
															})),
															"aria-label": `Ставка комісії для ${host.name}`,
															className: "h-9 w-22 rounded-lg bg-white tabular-nums"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
															value: hostRateReasons[host.id] ?? "",
															onChange: (e) => setHostRateReasons((prev) => ({
																...prev,
																[host.id]: e.target.value
															})),
															placeholder: "Умова / причина",
															className: "h-9 w-40 rounded-lg bg-white"
														})]
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-3 pl-3 text-right",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "inline-flex flex-wrap justify-end gap-1.5",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
																type: "button",
																size: "sm",
																onClick: () => handleSaveHostOverride(host.id, host.name),
																className: "h-8 rounded-lg bg-[#0F4C45] text-white hover:bg-[#0B3B35]",
																children: "Застосувати"
															}),
															hasOverride && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
																type: "button",
																size: "sm",
																variant: "ghost",
																onClick: () => {
																	setHostRateDrafts((prev) => ({
																		...prev,
																		[host.id]: ""
																	}));
																	setHostCommissionOverride(host.id, null, "Скинуто до глобальної ставки");
																	toast.success(`Ставку для ${host.name} скинуто до глобальної`);
																},
																className: "h-8 rounded-lg text-slate-600",
																title: "Скинути до глобальної ставки",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "size-3.5" })
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
																type: "button",
																size: "sm",
																variant: "outline",
																onClick: () => handleToggleHostRestrict(host.id, !host.newBookingsRestricted, host.name),
																className: cn("h-8 rounded-lg bg-white", host.newBookingsRestricted ? "border-emerald-200 text-emerald-800" : "border-amber-200 text-amber-800"),
																children: host.newBookingsRestricted ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "size-3.5" }), " Зняти"] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "size-3.5" }), " Обмежити"] })
															})
														]
													})
												})
											]
										}, host.id);
									})
								})]
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-3 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-base font-semibold text-slate-950",
								children: "Ставки за категоріями житла"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-slate-500",
								children: [
									"Залиште поле порожнім, щоб категорія наслідувала глобальну ставку",
									" ",
									app.settings.commissionPct,
									"%."
								]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								size: "sm",
								onClick: handleSaveCategoryRates,
								className: "h-9 rounded-xl bg-slate-950 px-4 text-white",
								children: "Зберегти категорії"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5",
							children: CATEGORIES.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-1 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate font-medium text-slate-700",
									children: c.label
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "number",
									min: 0,
									max: 50,
									step: .5,
									value: catDrafts[c.id] ?? "",
									placeholder: `${app.settings.commissionPct}%`,
									onChange: (e) => setCatDrafts((prev) => ({
										...prev,
										[c.id]: e.target.value
									})),
									className: "h-9 rounded-lg bg-white tabular-nums"
								})]
							}, c.id))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "inline-flex flex-wrap rounded-xl border border-slate-200/80 bg-white/80 p-1",
								children: [
									{
										id: "all",
										label: "Усі"
									},
									{
										id: "open",
										label: "До сплати"
									},
									{
										id: "overdue",
										label: "Прострочені"
									},
									{
										id: "paid",
										label: "Оплачені"
									},
									{
										id: "waived",
										label: "Списані"
									}
								].map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setEntryFilter(f.id),
									className: cn("min-h-[34px] rounded-lg px-3 text-xs font-medium transition-colors", entryFilter === f.id ? "bg-slate-950 text-white" : "text-slate-600 hover:text-slate-950"),
									children: f.label
								}, f.id))
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								value: entryQuery,
								onChange: (e) => setEntryQuery(e.target.value),
								placeholder: "Пошук за власником, об'єктом або ID…",
								className: "h-10 rounded-xl bg-white sm:w-72"
							})]
						}), filteredEntries.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "glass-sheet rounded-3xl p-10 text-center text-sm text-slate-600",
							children: "Нарахувань комісії у цьому фільтрі поки немає."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "divide-y divide-slate-200/70 overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs",
							children: filteredEntries.map((c) => {
								const remaining = Math.max(0, c.commissionAmount - c.paidAmount);
								const host = app.users.find((u) => u.id === c.hostId || c.hostUid && u.uid === c.hostUid);
								const listing = app.listings.find((l) => l.id === c.listingId);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-3 p-5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0 space-y-1",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center gap-2 text-xs text-slate-500",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CommissionStatusLabel, { status: c.status }),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "·" }),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-mono",
																children: c.bookingId
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "·" }),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "tabular-nums",
																children: ["Термін сплати: ", c.dueAt.slice(0, 10)]
															})
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "font-display text-base font-semibold text-slate-950",
														children: [
															host?.name ?? "Власник",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "font-normal text-slate-500",
																children: ["— ", listing?.title ?? "Об'єкт"]
															})
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-sm text-slate-600 tabular-nums",
														children: [
															"Проживання: ",
															money(c.bookingTotal),
															" · Комісія",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
																className: "text-slate-950",
																children: [
																	money(c.commissionAmount),
																	" (",
																	c.commissionPct,
																	"%)"
																]
															}),
															" ",
															"· Сплачено: ",
															money(c.paidAmount),
															" · Залишок:",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																className: remaining > 0 ? "text-amber-700" : "text-emerald-700",
																children: money(remaining)
															})
														]
													}),
													c.adjustmentReason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-xs text-slate-500",
														children: ["Коригування: ", c.adjustmentReason]
													})
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2 sm:shrink-0",
												children: [remaining > 0 && c.status !== "waived" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
													type: "button",
													size: "sm",
													onClick: () => {
														setAdjustingEntryId(null);
														if (payingEntryId === c.id) setPayingEntryId(null);
														else {
															setPayingEntryId(c.id);
															setPayAmount(String(remaining));
															setPayDate(toISODate(/* @__PURE__ */ new Date()));
															setPayRef(`PB-${c.bookingId}`);
															setPayNote("");
														}
													},
													className: "h-9 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-3.5" }), " Зафіксувати оплату"]
												}), c.status !== "paid" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
													type: "button",
													size: "sm",
													variant: "outline",
													onClick: () => {
														setPayingEntryId(null);
														if (adjustingEntryId === c.id) setAdjustingEntryId(null);
														else {
															setAdjustingEntryId(c.id);
															setAdjAmount(String(c.commissionAmount));
															setAdjReason("");
														}
													},
													className: "h-9 rounded-xl bg-white",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "size-3.5" }), " Скоригувати / Списати"]
												})]
											})]
										}),
										payingEntryId === c.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:grid-cols-2 lg:grid-cols-5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "space-y-1 text-xs",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-medium text-slate-700",
														children: [
															"Сума (макс. ",
															remaining,
															" UAH)"
														]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
														type: "number",
														min: 1,
														max: remaining,
														value: payAmount,
														onChange: (e) => setPayAmount(e.target.value),
														className: "h-9 rounded-lg bg-white tabular-nums"
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "space-y-1 text-xs",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-medium text-slate-700",
														children: "Дата переказу"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
														type: "date",
														value: payDate,
														onChange: (e) => setPayDate(e.target.value),
														className: "h-9 rounded-lg bg-white tabular-nums"
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "space-y-1 text-xs",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-medium text-slate-700",
														children: "Референс / № платіжки *"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
														value: payRef,
														onChange: (e) => setPayRef(e.target.value),
														placeholder: "PB-12345",
														className: "h-9 rounded-lg bg-white"
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "space-y-1 text-xs",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-medium text-slate-700",
														children: "Примітка"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
														value: payNote,
														onChange: (e) => setPayNote(e.target.value),
														placeholder: "Часткова / повна оплата",
														className: "h-9 rounded-lg bg-white"
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-end gap-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
														type: "button",
														size: "sm",
														onClick: () => handleSubmitPayment(c.id),
														className: "h-9 flex-1 rounded-lg bg-[#0F4C45] text-white",
														children: "Підтвердити"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
														type: "button",
														size: "sm",
														variant: "ghost",
														onClick: () => setPayingEntryId(null),
														className: "h-9 rounded-lg",
														children: "Ні"
													})]
												})
											]
										}),
										adjustingEntryId === c.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:grid-cols-4",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "space-y-1 text-xs",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-medium text-slate-700",
														children: "Нова сума (0 = списати)"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
														type: "number",
														min: 0,
														value: adjAmount,
														onChange: (e) => setAdjAmount(e.target.value),
														className: "h-9 rounded-lg bg-white tabular-nums"
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "space-y-1 text-xs sm:col-span-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-medium text-slate-700",
														children: "Обов'язкова причина (мін. 5 символів)"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
														value: adjReason,
														onChange: (e) => setAdjReason(e.target.value),
														placeholder: "Напр.: Перерахунок за фактичні ночі або списання за рішенням адміністратора",
														className: "h-9 rounded-lg bg-white"
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-end gap-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
														type: "button",
														size: "sm",
														onClick: () => handleSubmitAdjust(c.id),
														className: "h-9 flex-1 rounded-lg bg-slate-950 text-white",
														children: "Зберегти"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
														type: "button",
														size: "sm",
														variant: "ghost",
														onClick: () => setAdjustingEntryId(null),
														className: "h-9 rounded-lg",
														children: "Ні"
													})]
												})
											]
										})
									]
								}, c.id);
							})
						})]
					})
				]
			}),
			tab === "history" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-6 lg:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "space-y-3 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "font-display text-base font-semibold text-slate-950",
						children: [
							"Підтверджені оплати комісій (",
							payments.length,
							")"
						]
					}), payments.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "py-6 text-sm text-slate-500",
						children: "Зафіксованих оплат комісій поки немає."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y divide-slate-200/70",
						children: payments.map((p) => {
							const host = app.users.find((u) => u.id === p.hostId || p.hostUid && u.uid === p.hostUid);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start justify-between gap-3 py-3 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-semibold text-slate-950",
											children: [
												host?.name ?? p.hostId,
												" ·",
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono text-xs text-slate-500",
													children: p.bookingId
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs text-slate-500",
											children: [
												"Референс: ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono",
													children: p.reference
												}),
												" · Дата:",
												" ",
												p.paymentDate,
												p.note ? ` · ${p.note}` : ""
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px] text-slate-400",
											children: ["Підтвердив: ", p.confirmedBy]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "shrink-0 font-display text-base font-bold text-emerald-700 tabular-nums",
									children: ["+", money(p.amount)]
								})]
							}, p.id);
						})
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "space-y-3 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "font-display text-base font-semibold text-slate-950",
						children: [
							"Історія змін тарифів і ставок (",
							rateHistory.length,
							")"
						]
					}), rateHistory.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "py-6 text-sm text-slate-500",
						children: "Змін ставок комісії ще не зафіксовано."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y divide-slate-200/70",
						children: rateHistory.map((rc) => {
							const oldVal = rc.oldPct ?? rc.previousPct;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "py-3 text-sm",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-semibold text-slate-950",
											children: [
												SCOPE_LABELS[rc.scope] ?? rc.scope,
												": ",
												rc.targetLabel
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono text-xs font-semibold text-[#0F4C45] tabular-nums",
											children: [
												oldVal !== null && oldVal !== void 0 ? `${oldVal}%` : "глоб.",
												" →",
												" ",
												rc.newPct !== null ? `${rc.newPct}%` : "глоб."
											]
										})]
									}),
									rc.reason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-0.5 text-xs text-slate-600",
										children: rc.reason
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-0.5 text-[11px] text-slate-400 tabular-nums",
										children: [
											rc.changedBy,
											" · ",
											(rc.changedAt ?? rc.createdAt ?? "").slice(0, 16).replace("T", " ")
										]
									})
								]
							}, rc.id);
						})
					})]
				})]
			}),
			tab === "settings" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-6 lg:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSaveSettings,
					className: "space-y-4 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-base font-semibold text-slate-950",
							children: "Реквізити оператора, модерація та комісія"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3 sm:grid-cols-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block space-y-1 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-medium text-slate-700",
									children: "Ставка комісії (%)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "number",
									min: 0,
									max: 50,
									step: .5,
									value: pctInput,
									onChange: (e) => setPctInput(e.target.value),
									className: "h-11 rounded-xl bg-white tabular-nums"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block space-y-1 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-medium text-slate-700",
									children: "Мін. фото для оголошення"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "number",
									min: 1,
									max: 20,
									value: minPhotos,
									onChange: (e) => setMinPhotos(e.target.value),
									className: "h-11 rounded-xl bg-white tabular-nums"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: premoderation,
								onChange: (e) => setPremoderation(e.target.checked),
								className: "size-4 accent-[#0F4C45]"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-slate-800",
								children: "Попередня модерація нових об'єктів перед публікацією"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block space-y-1 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-medium text-slate-700",
								children: "Юридична назва оператора"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								value: opName,
								onChange: (e) => setOpName(e.target.value),
								placeholder: "ФОП / ТОВ ...",
								className: "h-11 rounded-xl bg-white"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3 sm:grid-cols-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block space-y-1 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-medium text-slate-700",
									children: "Організаційна форма"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									value: opStatus,
									onChange: (e) => setOpStatus(e.target.value),
									placeholder: "ФОП 3 групи / ТОВ",
									className: "h-11 rounded-xl bg-white"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block space-y-1 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-medium text-slate-700",
									children: "ЄДРПОУ / РНОКПП"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									value: opEdrpou,
									onChange: (e) => setOpEdrpou(e.target.value),
									className: "h-11 rounded-xl bg-white"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block space-y-1 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-medium text-slate-700",
								children: "Контактний email / підтримка"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								value: opEmail,
								onChange: (e) => setOpEmail(e.target.value),
								className: "h-11 rounded-xl bg-white"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block space-y-1 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-medium text-slate-700",
								children: "Юридична адреса"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								value: opAddress,
								onChange: (e) => setOpAddress(e.target.value),
								className: "h-11 rounded-xl bg-white"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							className: "h-10 rounded-xl bg-slate-950 px-5 text-white",
							children: "Зберегти налаштування"
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-6 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-base font-semibold text-slate-950",
						children: "Категорії житла"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-3 flex flex-wrap gap-2",
						children: CATEGORIES.map((c) => {
							const disabled = app.disabledCategories.includes(c.id);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => toggleCategory(c.id, c.label),
								className: cn("min-h-[36px] rounded-xl border px-3 text-xs font-medium transition-colors", disabled ? "border-slate-200 bg-slate-100 text-slate-400 line-through" : "border-emerald-200 bg-emerald-50/70 text-emerald-900"),
								children: c.label
							}, c.id);
						})
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "border-t border-slate-200/70 pt-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "font-display text-base font-semibold text-slate-950",
							children: [
								"Регіони України (",
								app.regions.length,
								")"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-3 flex max-h-56 flex-wrap gap-2 overflow-y-auto",
							children: app.regions.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => toggleRegion(r.id),
								className: cn("min-h-[34px] rounded-xl border px-3 text-xs font-medium transition-colors", !r.enabled ? "border-slate-200 bg-slate-100 text-slate-400 line-through" : "border-slate-200 bg-white text-slate-800 hover:border-slate-400"),
								children: r.name
							}, r.id))
						})]
					})]
				})]
			}),
			tab === "legal" && activeDoc && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-6 lg:grid-cols-[240px_1fr]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-1 rounded-3xl border border-white/80 bg-white/85 p-3 shadow-xs",
					children: app.legalDocs.map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setSelectedSlug(d.slug),
						className: cn("w-full rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors", d.slug === activeDoc.slug ? "bg-slate-950 text-white" : "text-slate-700 hover:bg-slate-100"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "truncate",
							children: d.title
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[11px] opacity-70",
							children: ["v", d.version]
						})]
					}, d.slug))
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSaveDoc,
					className: "space-y-4 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3 sm:grid-cols-[1fr_120px]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								value: docTitle,
								onChange: (e) => setDocTitle(e.target.value),
								className: "h-11 rounded-xl bg-white"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								value: docVersion,
								onChange: (e) => setDocVersion(e.target.value),
								placeholder: "Версія",
								className: "h-11 rounded-xl bg-white"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
							value: docContent,
							onChange: (e) => setDocContent(e.target.value),
							rows: 14,
							className: "rounded-xl bg-white font-sans text-sm leading-relaxed"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							className: "h-10 rounded-xl bg-slate-950 px-6 text-white",
							children: "Опублікувати документ"
						})
					]
				})]
			}),
			tab === "audit" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-6 lg:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "space-y-3 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center justify-between gap-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "flex items-center gap-2 font-display text-base font-semibold text-slate-950",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, { className: "size-4 text-[#0F4C45]" }),
								" Звернення підтримки (",
								supportTickets.length,
								")"
							]
						})
					}), supportTickets.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "py-6 text-sm text-slate-500",
						children: "Відкритих звернень поки немає."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y divide-slate-200/70",
						children: supportTickets.map((t) => {
							const author = app.users.find((u) => u.id === t.userId || t.userUid && u.uid === t.userUid);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2.5 py-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "truncate font-semibold text-slate-950",
												children: t.subject
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs text-slate-500",
												children: [
													author?.name ?? t.from,
													" ·",
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: cn("font-semibold", t.status === "resolved" ? "text-emerald-700" : t.status === "in_progress" ? "text-amber-700" : "text-red-700"),
														children: t.status === "resolved" ? "Вирішено" : t.status === "in_progress" ? "У роботі" : "Відкрито"
													})
												]
											})]
										}), t.status !== "resolved" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "button",
											size: "sm",
											variant: "outline",
											onClick: () => {
												setTicketStatus(t.id, "resolved");
												toast.success("Звернення закрито");
											},
											className: "h-8 rounded-lg bg-white text-xs",
											children: "Закрити"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs",
										children: t.messages.slice(-3).map((m, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-slate-700",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
													className: "text-slate-950",
													children: m.from === "support" ? "Підтримка:" : "Користувач:"
												}),
												" ",
												m.text
											]
										}, `${m.at}-${idx}`))
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											value: ticketReplies[t.id] ?? "",
											onChange: (e) => setTicketReplies((prev) => ({
												...prev,
												[t.id]: e.target.value
											})),
											placeholder: "Відповісти користувачу…",
											className: "h-9 rounded-lg bg-white text-sm"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "button",
											size: "sm",
											onClick: () => handleReplyTicket(t.id),
											className: "h-9 rounded-lg bg-slate-950 px-3 text-white",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "size-3.5" })
										})]
									})
								]
							}, t.id);
						})
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "space-y-3 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "font-display text-base font-semibold text-slate-950",
							children: [
								"Журнал дій (",
								app.audit.length,
								")"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							value: auditQuery,
							onChange: (e) => setAuditQuery(e.target.value),
							placeholder: "Фільтр журналу…",
							className: "h-9 w-48 rounded-lg bg-white text-xs"
						})]
					}), filteredAudit.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "py-6 text-sm text-slate-500",
						children: "Журнал дій порожній."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "max-h-[540px] divide-y divide-slate-200/70 overflow-y-auto",
						children: filteredAudit.map((entry) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-center sm:justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-medium text-slate-950",
									children: entry.action
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "truncate text-xs text-slate-500",
									children: [
										entry.actor,
										" · ",
										entry.target
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "shrink-0 font-mono text-[11px] text-slate-400 tabular-nums",
								children: entry.at?.slice(0, 16).replace("T", " ")
							})]
						}, entry.id))
					})]
				})]
			})
		]
	});
}
function AdminCommissionsPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminSystemHub, { initialTab: "commissions" });
}
function AdminFinancePage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminSystemHub, { initialTab: "commissions" });
}
function AdminPayoutsPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminSystemHub, { initialTab: "history" });
}
function AdminSettingsPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminSystemHub, { initialTab: "settings" });
}
function AdminRegionsPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminSystemHub, { initialTab: "settings" });
}
function AdminCategoriesPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminSystemHub, { initialTab: "settings" });
}
function AdminLegalPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminSystemHub, { initialTab: "legal" });
}
function AdminAuditPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminSystemHub, { initialTab: "audit" });
}
function AdminDisputesPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminSystemHub, { initialTab: "audit" });
}
function AdminSupportPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminSystemHub, { initialTab: "audit" });
}
function AdminReviewsPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminSystemHub, { initialTab: "audit" });
}
function AdminNotificationsPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotificationsView, { role: "admin" });
}
//#endregion
export { AdminAuditPage, AdminCategoriesPage, AdminCommissionsPage, AdminDisputesPage, AdminFinancePage, AdminLegalPage, AdminNotificationsPage, AdminPayoutsPage, AdminRegionsPage, AdminReviewsPage, AdminSettingsPage, AdminSupportPage };
