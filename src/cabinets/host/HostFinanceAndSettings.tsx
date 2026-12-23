import { Link } from "@tanstack/react-router";
import {
  Building,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  Landmark,
  Mail,
  Settings,
  ShieldCheck,
  Wallet,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { NotificationsView } from "@/cabinets/shared/NotificationsView";
import {
  CommissionStatusLabel,
  useBookingDeepLinkParam,
} from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/lib/i18n";
import { resolvePublicSupportEmail } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import { fmtDate, money, toISODate } from "@/modules/shared/format";
import { getLegalDocList } from "@/modules/shared/legal-defaults";
import {
  buildFinancialReportCsv,
  calcHostCommissionSummary,
} from "@/modules/shared/pricing";
import {
  acceptHostLegalAgreement,
  createTicket,
  currentUser,
  getCommissionSettlementClaims,
  getCurrentHostAgreementVersion,
  getPendingClaimAmountForEntry,
  hasAcceptedCurrentHostAgreement,
  isHostOfRecord,
  saveHostPayoutSettings,
  submitCombinedCommissionPaymentClaim,
  submitHostCommissionPaymentClaim,
  updateProfile,
  useApp,
} from "@/modules/shared/store";
import type { CommissionPaymentMethod, LegalDocSlug } from "@/modules/shared/types";
import { LegalDocumentReader } from "@/modules/shared/ui/legal-reader";
import { HostHomePage } from "./HostDashboardAndListings";

function downloadCsvFile(filename: string, csvContent: string) {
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

function isSafeHttpsUrl(raw: string | undefined): boolean {
  if (!raw) return false;
  try {
    const u = new URL(raw.trim());
    return u.protocol === "https:";
  } catch {
    return false;
  }
}

function HostFinanceHub({ initialTab }: { initialTab: "finance" | "settings" }) {
  const app = useApp();
  const { t } = useI18n();
  const me = currentUser(app);
  const deepLinkBookingId = useBookingDeepLinkParam();
  const [tab, setTab] = useState<"finance" | "settings">(initialTab);

  // Profile fields
  const [name, setName] = useState(me?.name ?? "");
  const [phone, setPhone] = useState(me?.phone ?? "");
  const [city, setCity] = useState(me?.city ?? "");

  // Payout / settlement requisites
  const [payoutMethod, setPayoutMethod] = useState<"iban" | "card">(
    me?.payoutSettings?.method ?? "iban",
  );
  const [payoutDest, setPayoutDest] = useState(me?.payoutSettings?.destination ?? "");
  const [payoutOkpo, setPayoutOkpo] = useState(me?.payoutSettings?.okpo ?? "");
  const [payoutRecipient, setPayoutRecipient] = useState(
    me?.payoutSettings?.recipientName ?? me?.name ?? "",
  );

  // Host commission payment confirmation drawer (single or combined batch)
  const [payingEntryId, setPayingEntryId] = useState<string | null>(null);
  const [payingBatch, setPayingBatch] = useState(false);
  const [payMethod, setPayMethod] = useState<CommissionPaymentMethod>("bank_transfer");
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(toISODate(new Date()));
  const [payRef, setPayRef] = useState("");
  const [payNote, setPayNote] = useState("");
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Support ticket
  const [supportSubject, setSupportSubject] = useState("");
  const [supportText, setSupportText] = useState("");

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (deepLinkBookingId) {
      setTab("finance");
    }
  }, [deepLinkBookingId]);

  useEffect(() => {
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

  const myBookings = useMemo(
    () => app.bookings.filter((b) => !b.isTest && isHostOfRecord(b, me)),
    [app.bookings, me],
  );

  const myCommissions = useMemo(
    () =>
      (app.commissionEntries ?? [])
        .filter(
          (c) =>
            !c.isTest &&
            me &&
            (c.hostId === me.id || (me.uid && c.hostUid === me.uid)),
        )
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")),
    [app.commissionEntries, me],
  );

  const myPayments = useMemo(
    () =>
      (app.commissionPayments ?? [])
        .filter((p) => me && (p.hostId === me.id || (me.uid && p.hostUid === me.uid)))
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")),
    [app.commissionPayments, me],
  );

  const myClaims = useMemo(
    () =>
      getCommissionSettlementClaims(app).filter(
        (cl) => me && (cl.hostId === me.id || (me.uid && cl.hostUid === me.uid)),
      ),
    [app, me],
  );

  const pendingAmountByEntry = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of myCommissions) {
      const pending = getPendingClaimAmountForEntry(app, c.id);
      if (pending > 0) map.set(c.id, pending);
    }
    return map;
  }, [app, myCommissions]);

  const summary = useMemo(
    () => calcHostCommissionSummary(myBookings, myCommissions),
    [myBookings, myCommissions],
  );

  const openUnpaidEntries = useMemo(
    () =>
      myCommissions
        .filter((c) => {
          if (c.status === "paid" || c.status === "waived" || c.status === "cancelled") {
            return false;
          }
          const remaining = Math.max(0, c.commissionAmount - c.paidAmount);
          const pending = pendingAmountByEntry.get(c.id) ?? 0;
          return remaining - pending > 0;
        })
        .sort(
          (a, b) =>
            (a.dueAt || a.createdAt || "").localeCompare(b.dueAt || b.createdAt || "") ||
            (a.createdAt || "").localeCompare(b.createdAt || "") ||
            a.id.localeCompare(b.id),
        ),
    [myCommissions, pendingAmountByEntry],
  );

  const totalAvailableBatchDebt = useMemo(
    () =>
      openUnpaidEntries.reduce((sum, c) => {
        const remaining = Math.max(0, c.commissionAmount - c.paidAmount);
        const pending = pendingAmountByEntry.get(c.id) ?? 0;
        return sum + Math.max(0, remaining - pending);
      }, 0),
    [openUnpaidEntries, pendingAmountByEntry],
  );

  const firstUnpaidEntry = openUnpaidEntries[0] ?? null;

  const activeEntry = useMemo(
    () => myCommissions.find((c) => c.id === payingEntryId) ?? null,
    [myCommissions, payingEntryId],
  );

  const batchAllocationPreview = useMemo(() => {
    if (!payingBatch) return [];
    let left = Math.max(0, Math.round(Number(payAmount) || 0));
    return openUnpaidEntries
      .map((c) => {
        const remaining = Math.max(0, c.commissionAmount - c.paidAmount);
        const pending = pendingAmountByEntry.get(c.id) ?? 0;
        const available = Math.max(0, remaining - pending);
        const take = Math.min(available, left);
        left -= take;
        return {
          entry: c,
          available,
          allocated: take,
          remainderAfter: Math.max(0, available - take),
        };
      })
      .filter((item) => item.allocated > 0);
  }, [openUnpaidEntries, payAmount, payingBatch, pendingAmountByEntry]);

  const activeRate =
    typeof me?.commissionOverridePct === "number"
      ? me.commissionOverridePct
      : app.settings.commissionPct;

  const hasHostedLink =
    Boolean(app.settings.operatorPaymentChannels?.includes("hosted_link")) &&
    isSafeHttpsUrl(app.settings.operatorCommissionPaymentUrl);
  const hasCardTransfer =
    Boolean(app.settings.operatorBankCard?.trim()) &&
    (app.settings.operatorPaymentChannels?.includes("card_transfer") ?? true);
  const hasBankTransfer =
    Boolean(app.settings.operatorIban?.trim()) ||
    (app.settings.operatorPaymentChannels?.includes("bank_transfer") ?? true);

  const defaultPayMethod = (): CommissionPaymentMethod => {
    const pref = app.settings.operatorActivePaymentMethod;
    if (pref === "card_transfer" && hasCardTransfer) return "card_transfer";
    if (pref === "bank_transfer" && hasBankTransfer) return "bank_transfer";
    if (hasCardTransfer && !app.settings.operatorIban?.trim()) return "card_transfer";
    if (hasBankTransfer) return "bank_transfer";
    if (hasCardTransfer) return "card_transfer";
    return "hosted_link";
  };

  const hasOperatorRequisites = Boolean(
    app.settings.operatorIban ||
      app.settings.operatorBankCard ||
      app.settings.operatorLegalName ||
      app.settings.operatorContactEmail ||
      hasHostedLink,
  );
  const supportEmail = resolvePublicSupportEmail(
    app.settings.operatorContactEmail,
    app.settings.supportEmail,
  );

  const openPayDrawerFor = (entryId: string) => {
    const target = myCommissions.find((c) => c.id === entryId);
    if (!target) return;
    const remaining = Math.max(0, target.commissionAmount - target.paidAmount);
    const pendingSum = pendingAmountByEntry.get(target.id) ?? 0;
    const suggested = Math.max(0, remaining - pendingSum);
    setPayingBatch(false);
    setPayingEntryId(target.id);
    setPayMethod(defaultPayMethod());
    setPayAmount(String(suggested > 0 ? suggested : remaining));
    setPayDate(toISODate(new Date()));
    setPayRef("");
    setPayNote("");
  };

  const openBatchPayDrawer = () => {
    if (totalAvailableBatchDebt <= 0) return;
    setPayingEntryId(null);
    setPayingBatch(true);
    setPayMethod(defaultPayMethod());
    setPayAmount(String(totalAvailableBatchDebt));
    setPayDate(toISODate(new Date()));
    setPayRef("");
    setPayNote("");
  };

  const handleCopy = (label: string, value: string) => {
    if (!value) return;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopiedField(label);
    toast.success(`${t("common.copied")}: ${label}`);
    setTimeout(() => setCopiedField((prev) => (prev === label ? null : prev)), 2000);
  };

  const handleSubmitClaim = (e: React.FormEvent) => {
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
          paymentDate: payDate || toISODate(new Date()),
          reference: payRef.trim(),
          method: payMethod,
          note: payNote.trim(),
          entryIds: openUnpaidEntries.map((c) => c.id),
        });
        setPayingBatch(false);
      } else if (activeEntry) {
        submitHostCommissionPaymentClaim(activeEntry.id, {
          amount,
          paymentDate: payDate || toISODate(new Date()),
          reference: payRef.trim(),
          method: payMethod,
          note: payNote.trim(),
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
      "Статус",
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
        c.status,
      ];
    });
    downloadCsvFile(
      `rovvela-host-commissions-${toISODate(new Date())}.csv`,
      buildFinancialReportCsv(headers, rows),
    );
    toast.success("Звіт по комісіях CSV завантажено");
  };

  const handleSaveHostProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!me) return;
    try {
      updateProfile(me.id, { name: name.trim(), phone: phone.trim(), city: city.trim() });
      toast.success("Дані власника збережено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося зберегти");
    }
  };

  const handleSavePayout = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      saveHostPayoutSettings({
        method: payoutMethod,
        destination: payoutDest.trim(),
        recipientName: payoutRecipient.trim(),
        ...(payoutOkpo.trim() ? { okpo: payoutOkpo.trim() } : {}),
      });
      toast.success("Платіжні реквізити збережено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Перевірте формат реквізитів");
    }
  };

  const handleSupport = (e: React.FormEvent) => {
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

  const formattedPurpose = (bookingId?: string) => {
    const tpl =
      app.settings.operatorPaymentPurposeTemplate?.trim() ||
      "Оплата комісії ROVVELA за бронюванням {bookingId}";
    return tpl.replaceAll("{bookingId}", bookingId || "ID_БРОНЮВАННЯ");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
            {tab === "finance"
              ? t("settlements.host.title")
              : t("settlements.host.settingsTitle")}
          </h1>
          <p className="mt-1 text-sm text-neutral-600 tabular-nums">
            {t("settlements.host.rateInfo", {
              rate: activeRate,
              rateType:
                typeof me?.commissionOverridePct === "number"
                  ? t("settlements.host.rateIndividual")
                  : t("settlements.host.rateGlobal"),
              days: app.settings.commissionDueDays ?? 14,
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tab === "finance" && totalAvailableBatchDebt > 0 && (
            <Button
              type="button"
              data-testid="host-pay-commission-cta"
              onClick={() =>
                openUnpaidEntries.length > 1
                  ? openBatchPayDrawer()
                  : firstUnpaidEntry && openPayDrawerFor(firstUnpaidEntry.id)
              }
              className="h-10 rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35]"
            >
              <CreditCard className="size-4" />{" "}
              {openUnpaidEntries.length > 1
                ? `Сплатити все (${money(totalAvailableBatchDebt)})`
                : t("settlements.host.payCommission")}
            </Button>
          )}

          <div className="inline-flex rounded-xl border border-neutral-200/80 bg-white/75 p-1">
            <button
              type="button"
              onClick={() => setTab("finance")}
              className={cn(
                "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 text-sm font-medium transition-all",
                tab === "finance"
                  ? "bg-neutral-950 text-white"
                  : "text-neutral-600 hover:text-neutral-950",
              )}
            >
              <Wallet className="size-4" /> {t("settlements.host.tabFinance")}
            </button>
            <button
              type="button"
              onClick={() => setTab("settings")}
              className={cn(
                "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 text-sm font-medium transition-all",
                tab === "settings"
                  ? "bg-neutral-950 text-white"
                  : "text-neutral-600 hover:text-neutral-950",
              )}
            >
              <Settings className="size-4" /> {t("settlements.host.tabSettings")}
            </button>
          </div>
        </div>
      </div>

      {tab === "finance" ? (
        <div className="space-y-6">
          {/* 4 Live Financial KPIs */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs">
              <p className="text-xs font-medium text-neutral-500">
                {t("settlements.host.kpiTurnover")}
              </p>
              <p className="mt-2 font-display text-2xl font-bold text-neutral-950 tabular-nums">
                {money(summary.completedStayTurnover)}
              </p>
              <p className="mt-1 text-xs text-neutral-500 tabular-nums">
                {t("settlements.host.kpiTrips", { count: summary.completedCount })}
              </p>
            </div>
            <div className="rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs">
              <p className="text-xs font-medium text-neutral-500">
                {t("settlements.host.kpiAccrued")}
              </p>
              <p className="mt-2 font-display text-2xl font-bold text-neutral-950 tabular-nums">
                {money(summary.totalAccrued)}
              </p>
              <p className="mt-1 text-xs text-neutral-500 tabular-nums">
                {t("settlements.host.kpiAccruals", { count: myCommissions.length })}
              </p>
            </div>
            <div className="rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs">
              <p className="text-xs font-medium text-neutral-500">
                {t("settlements.host.kpiPaid")}
              </p>
              <p className="mt-2 font-display text-2xl font-bold text-emerald-700 tabular-nums">
                {money(summary.totalPaid)}
              </p>
              <p className="mt-1 text-xs text-neutral-500 tabular-nums">
                {t("settlements.host.kpiPayments", { count: myPayments.length })}
              </p>
            </div>
            <div className="rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs">
              <p className="text-xs font-medium text-neutral-500">
                {t("settlements.host.kpiDebt")}
              </p>
              <p
                className={cn(
                  "mt-2 font-display text-2xl font-bold tabular-nums",
                  summary.overdueDebt > 0
                    ? "text-red-700"
                    : summary.currentDebt > 0
                      ? "text-amber-700"
                      : "text-emerald-700",
                )}
              >
                {money(summary.currentDebt)}
              </p>
              <p className="mt-1 text-xs text-neutral-500 tabular-nums">
                {summary.overdueDebt > 0
                  ? t("settlements.host.overdue", { amount: money(summary.overdueDebt) })
                  : summary.nextDueAt
                    ? t("settlements.host.dueBy", { date: summary.nextDueAt.slice(0, 10) })
                    : t("settlements.host.settled")}
              </p>
            </div>
          </div>

          {/* Platform Bank Requisites & Direct Settlement Model */}
          <section
            data-testid="host-platform-requisites"
            className="space-y-4 rounded-3xl border border-emerald-200/80 bg-emerald-50/55 p-6 shadow-xs"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[#0F4C45] text-white">
                  <Building className="size-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-semibold text-neutral-950">
                    {t("settlements.host.requisitesTitle")}
                  </h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-neutral-600">
                    {t("settlements.host.modelNote")}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                {hasHostedLink && app.settings.operatorCommissionPaymentUrl && (
                  <a
                    href={app.settings.operatorCommissionPaymentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="host-hosted-payment-link"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0F4C45] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#0B3B35]"
                  >
                    <ExternalLink className="size-3.5" /> {t("settlements.host.payOnlineLink")}
                  </a>
                )}
                {myCommissions.length > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleExportCsv}
                    className="h-9 rounded-xl bg-white"
                  >
                    <Download className="size-3.5" /> {t("common.exportCsv")}
                  </Button>
                )}
              </div>
            </div>

            {hasOperatorRequisites ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {app.settings.operatorIban && (
                  <div className="rounded-2xl border border-emerald-200/80 bg-white/90 p-3.5 sm:col-span-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium uppercase tracking-wide text-neutral-500">
                        {t("settlements.host.iban")}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy("IBAN", app.settings.operatorIban ?? "")}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#0F4C45] hover:bg-emerald-50"
                      >
                        {copiedField === "IBAN" ? (
                          <Check className="size-3.5" />
                        ) : (
                          <Copy className="size-3.5" />
                        )}
                        {copiedField === "IBAN" ? t("common.copied") : t("common.copy")}
                      </button>
                    </div>
                    <p
                      data-testid="host-operator-iban"
                      className="mt-1 break-all font-mono text-sm font-semibold text-neutral-950"
                    >
                      {app.settings.operatorIban}
                    </p>
                  </div>
                )}

                {app.settings.operatorBankCard && (
                  <div className="rounded-2xl border border-emerald-200/80 bg-white/90 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium uppercase tracking-wide text-neutral-500">
                        {t("settlements.host.bankCard")}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            t("settlements.host.bankCard"),
                            app.settings.operatorBankCard ?? "",
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#0F4C45] hover:bg-emerald-50"
                      >
                        {copiedField === t("settlements.host.bankCard") ? (
                          <Check className="size-3.5" />
                        ) : (
                          <Copy className="size-3.5" />
                        )}
                        {copiedField === t("settlements.host.bankCard")
                          ? t("common.copied")
                          : t("common.copy")}
                      </button>
                    </div>
                    <p
                      data-testid="host-operator-bank-card"
                      className="mt-1 break-all font-mono text-sm font-semibold text-neutral-950"
                    >
                      {app.settings.operatorBankCard}
                    </p>
                    {(app.settings.operatorCardHolder || app.settings.operatorLegalName) && (
                      <p className="mt-1 text-xs text-neutral-600">
                        {t("settlements.host.cardHolder")}:{" "}
                        <span className="font-medium text-neutral-900">
                          {app.settings.operatorCardHolder || app.settings.operatorLegalName}
                        </span>
                      </p>
                    )}
                  </div>
                )}

                {app.settings.operatorBankName && (
                  <div className="rounded-2xl border border-emerald-200/70 bg-white/90 p-3.5">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-neutral-500">
                      {t("settlements.host.bankName")}
                    </span>
                    <p className="mt-1 text-sm font-semibold text-neutral-950">
                      {app.settings.operatorBankName}
                      {app.settings.operatorMfo ? ` (МФО ${app.settings.operatorMfo})` : ""}
                    </p>
                  </div>
                )}

                {(app.settings.operatorLegalName || app.settings.operatorEdrpou) && (
                  <div className="rounded-2xl border border-emerald-200/70 bg-white/90 p-3.5">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-neutral-500">
                      {t("settlements.host.recipient")}
                    </span>
                    <p className="mt-1 text-sm font-semibold text-neutral-950">
                      {app.settings.operatorLegalName?.trim().toUpperCase() === "ROVVELAA"
                        ? "ROVVELA"
                        : app.settings.operatorLegalName || "ROVVELA"}
                    </p>
                    {app.settings.operatorEdrpou && (
                      <p className="mt-0.5 font-mono text-xs text-neutral-600">
                        {t("settlements.host.edrpou")}: {app.settings.operatorEdrpou}
                      </p>
                    )}
                  </div>
                )}

                <div className="rounded-2xl border border-emerald-200/70 bg-white/90 p-3.5 sm:col-span-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-neutral-500">
                      {t("settlements.host.purpose")}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          t("settlements.host.purpose"),
                          formattedPurpose(activeEntry?.bookingId ?? firstUnpaidEntry?.bookingId),
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#0F4C45] hover:bg-emerald-50"
                    >
                      <Copy className="size-3.5" /> {t("common.copy")}
                    </button>
                  </div>
                  <p className="mt-1 text-xs font-medium text-neutral-800">
                    {formattedPurpose(activeEntry?.bookingId ?? firstUnpaidEntry?.bookingId)}
                  </p>
                </div>
              </div>
            ) : (
              <p className="rounded-2xl border border-emerald-200/70 bg-white/80 p-3.5 text-xs text-neutral-600">
                {t("settlements.host.requisitesMissing")}
              </p>
            )}
            {app.settings.operatorPaymentNote && (
              <p
                data-testid="host-operator-payment-note"
                className="rounded-xl border border-emerald-200/70 bg-white/80 px-3.5 py-2.5 text-xs text-neutral-700"
              >
                <span className="font-semibold text-neutral-900">Примітка оператора: </span>
                {app.settings.operatorPaymentNote}
              </p>
            )}
            <p className="text-xs text-neutral-600">{t("settlements.host.cardSafetyNote")}</p>
          </section>

          {/* Combined Batch Commission Payment Callout */}
          {openUnpaidEntries.length > 0 && totalAvailableBatchDebt > 0 && !payingBatch && !activeEntry && (
            <section
              data-testid="host-batch-payment-callout"
              className="flex flex-col gap-3 rounded-3xl border border-neutral-200/80 bg-white/90 p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-display text-base font-semibold text-neutral-950">
                  Сплатити накопичену комісію одним платежем
                </p>
                <p className="mt-0.5 text-xs text-neutral-600 tabular-nums">
                  До сплати:{" "}
                  <strong className="text-[#0F4C45]">{money(totalAvailableBatchDebt)}</strong> за{" "}
                  {openUnpaidEntries.length}{" "}
                  {openUnpaidEntries.length === 1 ? "бронюванням" : "бронюваннями"}. Можна сплатити
                  повністю або частково — сума розподілиться автоматично від найдавніших нарахувань.
                </p>
              </div>
              <Button
                type="button"
                data-testid="host-open-batch-pay-btn"
                onClick={openBatchPayDrawer}
                className="h-10 shrink-0 rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35]"
              >
                <CreditCard className="size-4" /> Сплатити одним переказом ({money(totalAvailableBatchDebt)})
              </Button>
            </section>
          )}

          {/* Interactive Host Payment Confirmation Form (Single or Combined Batch) */}
          {(activeEntry || payingBatch) && (
            <form
              onSubmit={handleSubmitClaim}
              data-testid={payingBatch ? "host-batch-pay-form" : "host-pay-commission-form"}
              className="space-y-4 rounded-3xl border-2 border-[#0F4C45]/30 bg-white p-6 shadow-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-neutral-950">
                    <ShieldCheck className="size-5 text-[#0F4C45]" />
                    {payingBatch
                      ? `Зведена оплата комісії (${openUnpaidEntries.length} бронювань)`
                      : t("settlements.host.payDrawerTitle", { bookingId: activeEntry!.bookingId })}
                  </h2>
                  <p className="mt-0.5 text-xs text-neutral-600">
                    {payingBatch
                      ? `Оплата комісії ROVVELA за ${openUnpaidEntries.map((c) => c.bookingId).join(", ")}`
                      : formattedPurpose(activeEntry!.bookingId)}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setPayingEntryId(null);
                    setPayingBatch(false);
                  }}
                >
                  {t("common.close")}
                </Button>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-neutral-600">
                  {t("settlements.host.payMethodLabel")}
                </p>
                <div className="flex flex-wrap gap-2">
                  {hasBankTransfer && (
                    <button
                      type="button"
                      data-testid="host-pay-method-bank"
                      onClick={() => setPayMethod("bank_transfer")}
                      className={cn(
                        "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors",
                        payMethod === "bank_transfer"
                          ? "border-[#0F4C45] bg-[#0F4C45] text-white"
                          : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100",
                      )}
                    >
                      <Landmark className="size-3.5" /> {t("settlements.host.payMethodBank")}
                    </button>
                  )}
                  {hasCardTransfer && (
                    <button
                      type="button"
                      data-testid="host-pay-method-card"
                      onClick={() => setPayMethod("card_transfer")}
                      className={cn(
                        "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors",
                        payMethod === "card_transfer"
                          ? "border-[#0F4C45] bg-[#0F4C45] text-white"
                          : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100",
                      )}
                    >
                      <CreditCard className="size-3.5" /> {t("settlements.host.payMethodCard")}
                    </button>
                  )}
                  {hasHostedLink && (
                    <button
                      type="button"
                      data-testid="host-pay-method-online"
                      onClick={() => setPayMethod("hosted_link")}
                      className={cn(
                        "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors",
                        payMethod === "hosted_link"
                          ? "border-[#0F4C45] bg-[#0F4C45] text-white"
                          : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100",
                      )}
                    >
                      <ExternalLink className="size-3.5" /> {t("settlements.host.payMethodOnline")}
                    </button>
                  )}
                </div>
              </div>

              {payMethod === "card_transfer" && app.settings.operatorBankCard && (
                <div
                  data-testid="host-card-transfer-box"
                  className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-neutral-700"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-medium uppercase tracking-wide text-neutral-500">
                        {t("settlements.host.bankCard")}
                      </span>
                      <p className="mt-0.5 font-mono text-base font-bold text-neutral-950">
                        {app.settings.operatorBankCard}
                      </p>
                      {(app.settings.operatorCardHolder || app.settings.operatorLegalName) && (
                        <p className="mt-0.5 text-neutral-700">
                          {t("settlements.host.cardHolder")}:{" "}
                          <strong>
                            {app.settings.operatorCardHolder || app.settings.operatorLegalName}
                          </strong>
                          {app.settings.operatorBankName
                            ? ` · ${app.settings.operatorBankName}`
                            : ""}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          t("settlements.host.bankCard"),
                          app.settings.operatorBankCard ?? "",
                        )
                      }
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 text-xs font-semibold text-[#0F4C45] hover:bg-emerald-50"
                    >
                      <Copy className="size-3.5" /> {t("common.copy")}
                    </button>
                  </div>
                  <p>{t("settlements.host.requisitesHint")}</p>
                  <p className="text-neutral-500">{t("settlements.host.cardSafetyNote")}</p>
                </div>
              )}

              {payMethod === "hosted_link" &&
                hasHostedLink &&
                app.settings.operatorCommissionPaymentUrl && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-neutral-700">
                    <p>
                      Перейдіть на захищену сторінку платіжного провайдера, сплатіть комісію та
                      вкажіть номер квитанції нижче для підтвердження.
                    </p>
                    <a
                      href={app.settings.operatorCommissionPaymentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#0F4C45] px-4 font-semibold text-white hover:bg-[#0B3B35]"
                    >
                      <ExternalLink className="size-3.5" /> {t("settlements.host.payOnlineLink")}
                    </a>
                  </div>
                )}

              {payingBatch && batchAllocationPreview.length > 0 && (
                <div
                  data-testid="host-batch-allocation-preview"
                  className="rounded-2xl border border-neutral-200/80 bg-neutral-50/75 p-3.5 text-xs"
                >
                  <p className="font-semibold text-neutral-800">
                    Розподіл платежу по бронюваннях ({batchAllocationPreview.length}):
                  </p>
                  <ul className="mt-1.5 space-y-1 tabular-nums text-neutral-700">
                    {batchAllocationPreview.map((item) => (
                      <li
                        key={item.entry.id}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="font-mono text-[11px]">{item.entry.bookingId}</span>
                        <span>
                          <strong>{money(item.allocated)}</strong>{" "}
                          <span className="text-neutral-500">
                            {item.remainderAfter === 0
                              ? "(закриється повністю)"
                              : `(залишок ${money(item.remainderAfter)})`}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-neutral-700">
                    {t("settlements.host.payAmount", {
                      max: payingBatch
                        ? totalAvailableBatchDebt
                        : Math.max(0, (activeEntry?.commissionAmount ?? 0) - (activeEntry?.paidAmount ?? 0)),
                    })}
                  </span>
                  <Input
                    type="number"
                    min={1}
                    max={Math.max(
                      1,
                      payingBatch
                        ? totalAvailableBatchDebt
                        : (activeEntry?.commissionAmount ?? 0) - (activeEntry?.paidAmount ?? 0),
                    )}
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    data-testid="host-pay-amount-input"
                    className="h-10 rounded-xl bg-white tabular-nums"
                    required
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-medium text-neutral-700">
                    {t("settlements.host.payDate")}
                  </span>
                  <Input
                    type="date"
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    data-testid="host-pay-date-input"
                    className="h-10 rounded-xl bg-white tabular-nums"
                    required
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-medium text-neutral-700">
                    {t("settlements.host.payRef")}
                  </span>
                  <Input
                    value={payRef}
                    onChange={(e) => setPayRef(e.target.value)}
                    placeholder="PB-2026-0041"
                    data-testid="host-pay-ref-input"
                    className="h-10 rounded-xl bg-white font-mono"
                    required
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-medium text-neutral-700">
                    {t("settlements.host.payNote")}
                  </span>
                  <Input
                    value={payNote}
                    onChange={(e) => setPayNote(e.target.value)}
                    placeholder="Приват24 / Monobank"
                    data-testid="host-pay-note-input"
                    className="h-10 rounded-xl bg-white"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setPayingEntryId(null);
                    setPayingBatch(false);
                  }}
                  className="h-10 rounded-xl bg-white"
                >
                  {t("common.cancel")}
                </Button>
                <Button
                  type="submit"
                  data-testid="host-pay-submit-btn"
                  className="h-10 rounded-xl bg-[#0F4C45] px-5 text-white hover:bg-[#0B3B35]"
                >
                  <CheckCircle2 className="size-4" /> {t("settlements.host.submitClaim")}
                </Button>
              </div>
            </form>
          )}

          {/* Commission Accruals Table */}
          {myCommissions.length === 0 ? (
            <div className="glass-sheet rounded-3xl p-10 text-center">
              <Wallet className="mx-auto size-10 text-[#0F4C45]" />
              <h2 className="mt-4 font-display text-lg font-semibold text-neutral-950">
                {t("settlements.host.noAccrualsTitle")}
              </h2>
              <p className="mt-1 text-sm text-neutral-600">
                {t("settlements.host.noAccrualsDesc")}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-3xl border border-white/80 bg-white/85 shadow-xs">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-neutral-200/80 text-xs text-neutral-500">
                  <tr>
                    <th className="px-5 py-3.5 font-medium">{t("settlements.host.tableListing")}</th>
                    <th className="px-5 py-3.5 font-medium">
                      {t("settlements.host.tableStayTotal")}
                    </th>
                    <th className="px-5 py-3.5 font-medium">{t("settlements.host.tableRate")}</th>
                    <th className="px-5 py-3.5 font-medium">
                      {t("settlements.host.tableCommission")}
                    </th>
                    <th className="px-5 py-3.5 font-medium">{t("settlements.host.tableDue")}</th>
                    <th className="px-5 py-3.5 font-medium">{t("settlements.host.tableStatus")}</th>
                    <th className="px-5 py-3.5 text-right font-medium">
                      {t("settlements.host.tableAction")}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200/70 tabular-nums">
                  {myCommissions.map((c) => {
                    const listing = app.listings.find((l) => l.id === c.listingId);
                    const remaining = Math.max(0, c.commissionAmount - c.paidAmount);
                    const pendingSum = pendingAmountByEntry.get(c.id) ?? 0;
                    const canPay =
                      remaining > 0 &&
                      c.status !== "paid" &&
                      c.status !== "waived" &&
                      c.status !== "cancelled" &&
                      remaining - pendingSum > 0;

                    const isDeepLinked = deepLinkBookingId === c.bookingId;

                    return (
                      <tr
                        key={c.id}
                        data-testid={`host-commission-row-${c.bookingId}`}
                        className={cn(
                          "hover:bg-neutral-50/70",
                          isDeepLinked && "bg-[#0F4C45]/[0.06] ring-2 ring-inset ring-[#0F4C45]",
                        )}
                      >
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-neutral-950">
                            {listing?.title ?? "Об'єкт"}
                          </p>
                          <p className="font-mono text-xs text-neutral-500">{c.bookingId}</p>
                        </td>
                        <td className="px-5 py-3.5">{money(c.bookingTotal)}</td>
                        <td className="px-5 py-3.5">{c.commissionPct}%</td>
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-neutral-950">
                            {money(c.commissionAmount)}
                          </p>
                          {remaining > 0 && c.status !== "waived" && (
                            <p className="text-xs text-amber-700">
                              {t("settlements.host.remaining", { amount: money(remaining) })}
                            </p>
                          )}
                          {pendingSum > 0 && (
                            <p className="text-xs font-medium text-[#0F4C45]">
                              {t("settlements.host.pendingBadge", { amount: money(pendingSum) })}
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-neutral-600">
                          {c.dueAt.slice(0, 10)}
                        </td>
                        <td className="px-5 py-3.5">
                          <CommissionStatusLabel status={c.status} />
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {canPay ? (
                            <Button
                              type="button"
                              size="sm"
                              data-testid={`pay-commission-${c.id}`}
                              onClick={() => openPayDrawerFor(c.id)}
                              className="h-8 rounded-lg bg-[#0F4C45] px-3 text-xs text-white hover:bg-[#0B3B35]"
                            >
                              {t("settlements.host.payCommission")}
                            </Button>
                          ) : pendingSum > 0 ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                              <Clock className="size-3.5" /> {t("settlements.host.claimPending")}
                            </span>
                          ) : (
                            <span className="text-xs text-neutral-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Host Submitted Payment Confirmations */}
          {myClaims.length > 0 && (
            <section
              data-testid="host-settlement-claims"
              className="space-y-3 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs"
            >
              <h2 className="font-display text-base font-semibold text-neutral-950">
                {t("settlements.host.claimsTitle", { count: myClaims.length })}
              </h2>
              <div className="divide-y divide-neutral-200/70">
                {myClaims.map((cl) => {
                  const allocations = cl.allocations ?? [];
                  const isBatchClaim = Boolean(cl.isBatch || allocations.length > 1);
                  return (
                    <div
                      key={cl.id}
                      data-testid={`host-claim-row-${cl.id}`}
                      className="flex flex-col gap-2 py-3 text-sm sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-neutral-950">
                            {isBatchClaim
                              ? `Зведений платіж (${allocations.length} бронювань)`
                              : cl.bookingId}{" "}
                            · <span className="font-mono text-xs">{cl.reference}</span>
                          </span>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 text-xs font-semibold",
                              cl.status === "approved"
                                ? "text-emerald-700"
                                : cl.status === "rejected"
                                  ? "text-red-700"
                                  : "text-amber-700",
                            )}
                          >
                            {cl.status === "approved" ? (
                              <CheckCircle2 className="size-3.5" />
                            ) : cl.status === "rejected" ? (
                              <XCircle className="size-3.5" />
                            ) : (
                              <Clock className="size-3.5" />
                            )}
                            {cl.status === "approved"
                              ? t("settlements.host.claimApproved")
                              : cl.status === "rejected"
                                ? t("settlements.host.claimRejected")
                                : t("settlements.host.claimPending")}
                          </span>
                        </div>
                        <p className="text-xs text-neutral-500">
                          {cl.paymentDate} ·{" "}
                          {cl.method === "hosted_link"
                            ? t("settlements.host.payMethodOnline")
                            : cl.method === "card_transfer"
                              ? t("settlements.host.payMethodCard")
                              : t("settlements.host.payMethodBank")}
                          {cl.note ? ` · ${cl.note}` : ""}
                        </p>
                        {isBatchClaim && allocations.length > 0 && (
                          <p className="text-xs text-neutral-600 tabular-nums">
                            Покриті бронювання:{" "}
                            {allocations
                              .map((a) => `${a.bookingId} (${money(a.allocatedAmount)})`)
                              .join(" · ")}
                          </p>
                        )}
                        {cl.rejectionReason && (
                          <p className="mt-1 text-xs font-medium text-red-700">
                            Причина: {cl.rejectionReason}
                          </p>
                        )}
                      </div>
                      <p className="shrink-0 font-display font-bold text-neutral-950 tabular-nums">
                        {money(cl.amount)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Confirmed Payments History */}
          <section
            data-testid="host-commission-payment-history"
            className="space-y-3 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs"
          >
            <h2 className="font-display text-base font-semibold text-neutral-950">
              {t("settlements.host.historyTitle", { count: myPayments.length })}
            </h2>
            {myPayments.length === 0 ? (
              <p className="text-sm text-neutral-500">
                Підтверджених оплат комісії поки немає. Після перевірки адміністратором перекази
                з&apos;являться тут.
              </p>
            ) : (
              <div className="divide-y divide-neutral-200/70">
                {myPayments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <div>
                      <p className="font-medium text-neutral-950">
                        Бронювання <span className="font-mono text-xs">{p.bookingId}</span> ·
                        Референс <span className="font-mono text-xs">{p.reference}</span>
                      </p>
                      <p className="text-xs text-neutral-500">
                        Дата: {p.paymentDate}
                        {p.note ? ` · ${p.note}` : ""}
                      </p>
                    </div>
                    <p className="font-display font-bold text-emerald-700 tabular-nums">
                      {money(p.amount)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Host Contact & Legal */}
          <form
            onSubmit={handleSaveHostProfile}
            className="space-y-4 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs"
          >
            <h2 className="font-display text-base font-semibold text-neutral-950">
              Контактні дані власника
            </h2>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-neutral-700">Ім&apos;я</span>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11 rounded-xl bg-white"
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-neutral-700">Телефон для гостей</span>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-11 rounded-xl bg-white"
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-neutral-700">Місто</span>
              <Input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-11 rounded-xl bg-white"
              />
            </label>
            <Button type="submit" className="h-10 rounded-xl bg-[#0F4C45] px-5 text-white">
              {t("common.save")}
            </Button>

            <div className="space-y-2 border-t border-neutral-200/70 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Юридичні документи власника
              </p>
              <div className="flex flex-col gap-1.5">
                <Link
                  to="/host/documents"
                  className="inline-flex min-h-[38px] items-center gap-2 text-sm font-semibold text-[#0F4C45] hover:underline"
                >
                  <FileText className="size-4 shrink-0" /> Відкрити центр юридичних документів
                </Link>
                <Link
                  to="/legal/$slug"
                  params={{ slug: "host-terms" }}
                  className="inline-flex min-h-[36px] items-center gap-2 text-xs font-medium text-neutral-700 hover:text-[#0F4C45] hover:underline"
                >
                  Умови для власників житла
                </Link>
                <Link
                  to="/legal/$slug"
                  params={{ slug: "commission-rules" }}
                  className="inline-flex min-h-[36px] items-center gap-2 text-xs font-medium text-neutral-700 hover:text-[#0F4C45] hover:underline"
                >
                  Політика комісії та взаєморозрахунків
                </Link>
              </div>
            </div>
          </form>

          {/* Host Settlement Requisites + Support */}
          <div className="space-y-6">
            <form
              onSubmit={handleSavePayout}
              className="space-y-4 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs"
            >
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-neutral-950">
                <Landmark className="size-4 text-[#0F4C45]" /> Реквізити власника
              </h2>
              <div className="inline-flex rounded-xl border border-neutral-200 bg-neutral-50 p-1">
                {(["iban", "card"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPayoutMethod(m)}
                    className={cn(
                      "rounded-lg px-3.5 py-1.5 text-xs font-medium",
                      payoutMethod === m
                        ? "bg-neutral-950 text-white"
                        : "text-neutral-600 hover:text-neutral-950",
                    )}
                  >
                    {m === "iban" ? "IBAN (UA...)" : "Картка (16 цифр)"}
                  </button>
                ))}
              </div>
              <Input
                value={payoutRecipient}
                onChange={(e) => setPayoutRecipient(e.target.value)}
                placeholder="ПІБ або назва ФОП отримувача"
                className="h-11 rounded-xl bg-white"
              />
              <Input
                value={payoutDest}
                onChange={(e) => setPayoutDest(e.target.value)}
                placeholder={
                  payoutMethod === "iban"
                    ? "UA000000000000000000000000000"
                    : "5375 4112 0000 0000"
                }
                className="h-11 rounded-xl bg-white font-mono"
              />
              {payoutMethod === "iban" && (
                <Input
                  value={payoutOkpo}
                  onChange={(e) => setPayoutOkpo(e.target.value)}
                  placeholder="ЄДРПОУ / РНОКПП (8 або 10 цифр, необов'язково)"
                  className="h-11 rounded-xl bg-white font-mono"
                />
              )}
              <Button type="submit" variant="outline" className="h-10 rounded-xl bg-white">
                Зберегти реквізити
              </Button>
            </form>

            <form
              onSubmit={handleSupport}
              className="space-y-4 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-neutral-950">
                  Підтримка власників
                </h2>
                <a
                  href={`mailto:${supportEmail}`}
                  data-testid="host-support-email-link"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F4C45] hover:underline"
                >
                  <Mail className="size-3.5" /> {supportEmail}
                </a>
              </div>
              <Input
                value={supportSubject}
                onChange={(e) => setSupportSubject(e.target.value)}
                placeholder="Тема звернення"
                className="h-11 rounded-xl bg-white"
              />
              <Textarea
                value={supportText}
                onChange={(e) => setSupportText(e.target.value)}
                rows={3}
                placeholder="Опишіть питання щодо бронювань, об'єкта або комісій…"
                className="rounded-xl bg-white"
              />
              <Button type="submit" className="h-10 rounded-xl bg-neutral-950 px-5 text-white">
                Надіслати звернення
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function HostCommissionsPage() {
  return <HostFinanceHub initialTab="finance" />;
}
export function HostIncomePage() {
  return <HostFinanceHub initialTab="finance" />;
}
export function HostCommissionPaymentsPage() {
  return <HostFinanceHub initialTab="finance" />;
}
export function HostSettingsPage() {
  return <HostFinanceHub initialTab="settings" />;
}
const HOST_DOC_ORDER: LegalDocSlug[] = [
  "host-terms",
  "commission-rules",
  "booking-rules",
  "terms",
  "privacy",
  "cookies",
];

export function HostDocumentsPage() {
  const app = useApp();
  const me = currentUser(app);
  const docs = useMemo(() => {
    const list = getLegalDocList(app.legalDocs);
    return [...list].sort(
      (a, b) => HOST_DOC_ORDER.indexOf(a.slug) - HOST_DOC_ORDER.indexOf(b.slug),
    );
  }, [app.legalDocs]);

  const [selectedSlug, setSelectedSlug] = useState<LegalDocSlug>("host-terms");
  const activeDoc = docs.find((d) => d.slug === selectedSlug) ?? docs[0];
  const currentHostVersion = getCurrentHostAgreementVersion(app);
  const agreementAccepted = me ? hasAcceptedCurrentHostAgreement(me, app.legalDocs) : false;

  return (
    <div
      data-testid="host-documents-center"
      className="min-w-0 max-w-full space-y-5 overflow-x-clip pb-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0F4C45]">
            ROVVELA HOST · Документи
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
            Юридичні документи власника
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-neutral-600">
            Актуальні умови співпраці, політика комісії та правила платформи в одному зручному
            розділі.
          </p>
        </div>

        <Link
          to="/host/commissions"
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-neutral-200 bg-white px-4 text-xs font-semibold text-neutral-800 shadow-2xs hover:bg-neutral-50 sm:self-auto"
        >
          <Wallet className="size-4 text-[#0F4C45]" />
          Фінанси та комісії
        </Link>
      </div>

      {/* Host legal agreement acceptance status banner */}
      <div
        className={cn(
          "flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between",
          agreementAccepted
            ? "border-emerald-200/80 bg-emerald-50/70 text-emerald-950"
            : "border-amber-200 bg-amber-50/80 text-amber-950",
        )}
      >
        <div className="flex min-w-0 items-start gap-2.5">
          <ShieldCheck
            className={cn(
              "mt-0.5 size-5 shrink-0",
              agreementAccepted ? "text-emerald-700" : "text-amber-700",
            )}
          />
          <div className="min-w-0 text-xs leading-relaxed">
            <p className="font-semibold">
              {agreementAccepted
                ? `Актуальні умови власника (v${currentHostVersion}) прийнято`
                : `Доступна нова редакція умов для власників (v${currentHostVersion})`}
            </p>
            <p className="mt-0.5 opacity-85">
              {agreementAccepted && me?.hostTermsAcceptedAt
                ? `Дата акцепту: ${fmtDate(me.hostTermsAcceptedAt)}. Усі попередні згоди збережено в історії.`
                : "Ознайомтеся з Умовами для власників житла та Політикою комісії нижче і підтвердьте актуальну редакцію."}
            </p>
          </div>
        </div>

        {!agreementAccepted && (
          <Button
            type="button"
            size="sm"
            className="min-h-[42px] shrink-0 bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
            onClick={() => {
              try {
                acceptHostLegalAgreement(currentHostVersion);
                toast.success(`Умови власника v${currentHostVersion} прийнято`);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : "Не вдалося підтвердити умови");
              }
            }}
          >
            <CheckCircle2 className="size-4" />
            Прийняти v{currentHostVersion}
          </Button>
        )}
      </div>

      {/* Mobile-friendly wrapped document selector (no clipped titles, no horizontal page overflow) */}
      <nav
        aria-label="Юридичні документи власника"
        className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3"
      >
        {docs.map((doc) => {
          const active = activeDoc?.slug === doc.slug;
          const isHostPrimary = doc.slug === "host-terms" || doc.slug === "commission-rules";
          return (
            <button
              key={doc.slug}
              type="button"
              onClick={() => setSelectedSlug(doc.slug)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-[52px] min-w-0 flex-col items-start justify-center rounded-2xl border px-3.5 py-2.5 text-left transition-colors",
                active
                  ? "border-[#0F4C45] bg-[#0F4C45] text-white shadow-xs"
                  : "border-neutral-200/90 bg-white/90 text-neutral-800 hover:border-[#0F4C45]/40 hover:bg-white",
              )}
            >
              <span className="flex w-full items-center justify-between gap-2">
                <span className="min-w-0 break-words text-sm font-semibold leading-snug">
                  {doc.shortTitle ?? doc.title}
                </span>
                <span
                  className={cn(
                    "shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold",
                    active
                      ? "bg-white/20 text-white"
                      : isHostPrimary
                        ? "bg-[#0F4C45]/10 text-[#0F4C45]"
                        : "bg-neutral-100 text-neutral-600",
                  )}
                >
                  v{doc.version}
                </span>
              </span>
              <span
                className={cn(
                  "mt-0.5 text-[11px] leading-snug",
                  active ? "text-white/80" : "text-neutral-500",
                )}
              >
                {isHostPrimary ? "Основний документ власника" : "Загальний документ платформи"}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Mobile-optimized document reader */}
      {activeDoc && (
        <LegalDocumentReader doc={activeDoc} settings={app.settings} compactHeader />
      )}
    </div>
  );
}
export function HostSupportPage() {
  return <HostFinanceHub initialTab="settings" />;
}
export function HostAnalyticsPage() {
  return <HostHomePage />;
}
export function HostReviewsPage() {
  return <HostHomePage />;
}
export function HostNotificationsPage() {
  return <NotificationsView role="host" />;
}
