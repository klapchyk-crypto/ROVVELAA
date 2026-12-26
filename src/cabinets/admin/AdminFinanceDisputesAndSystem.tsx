import {
  Building,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  FileText,
  History,
  KeyRound,
  MessageSquare,
  Percent,
  RefreshCw,
  RotateCcw,
  ScrollText,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AdminPermissionDenied } from "@/cabinets/admin/AdminLayout";
import { NotificationsView } from "@/cabinets/shared/NotificationsView";
import { CommissionStatusLabel } from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/lib/i18n";
import { resolvePublicSupportEmail } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import { CATEGORIES } from "@/modules/shared/catalog";
import { money, toISODate } from "@/modules/shared/format";
import { getLegalDocList } from "@/modules/shared/legal-defaults";
import {
  buildFinancialReportCsv,
  calcControlCommissionMetrics,
  calcHostCommissionSummary,
} from "@/modules/shared/pricing";
import { isListingDeleted } from "@/modules/shared/rules";
import {
  adjustCommissionEntry,
  approveCommissionSettlementClaim,
  changeCurrentAccountPassword,
  currentAdminHasPermission,
  currentUser,
  getCommissionDelinquencyStages,
  getCommissionSettlementClaims,
  isCurrentUserPrimaryAdmin,
  isSettlementClaimTicket,
  recordCommissionPayment,
  rejectCommissionSettlementClaim,
  replyTicket,
  runStayAndCommissionAutomation,
  setHostBookingRestriction,
  setHostCommissionOverride,
  setTicketStatus,
  toggleCategory,
  toggleRegion,
  updateLegalDocument,
  updateSettings,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";
import type { CategoryId, CommissionPaymentMethod, LegalDocSlug } from "@/modules/shared/types";
import { CategoryIcon } from "@/modules/shared/ui/category-icon";

type SystemTab = "commissions" | "history" | "settings" | "legal" | "audit";
type EntryFilter = "all" | "open" | "overdue" | "paid" | "waived";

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

function AdminPasswordChangeCard() {
  const app = useApp();
  const session = useAuthSession();
  const me = currentUser(app);
  const isPrimaryAdmin = isCurrentUserPrimaryAdmin(app, session);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!currentPassword) {
      setErrorMsg("Введіть поточний пароль для підтвердження.");
      return;
    }
    if (newPassword.length < 8) {
      setErrorMsg("Новий пароль має містити щонайменше 8 символів.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Новий пароль і підтвердження не збігаються.");
      return;
    }
    if (newPassword === currentPassword) {
      setErrorMsg("Новий пароль має відрізнятися від поточного.");
      return;
    }

    setSubmitting(true);
    try {
      await changeCurrentAccountPassword(currentPassword, newPassword, confirmPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSuccessMsg("Пароль успішно оновлено.");
      toast.success("Пароль адміністратора успішно змінено");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Не вдалося змінити пароль.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      data-testid="admin-password-change-card"
      className="space-y-4 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs lg:col-span-2"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-slate-950">
            <KeyRound className="size-4 text-[#0F4C45]" />
            Безпека акаунта · Зміна пароля
          </h2>
          <p className="text-xs text-slate-500">
            {me?.email ?? session.email ?? "Поточний адміністратор"} ·{" "}
            <strong className="font-semibold text-slate-700">
              {isPrimaryAdmin ? "Головний адміністратор" : "Адміністратор"}
            </strong>{" "}
            — для зміни пароля обов&apos;язково підтвердіть чинний пароль.
          </p>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-700">Поточний пароль</span>
          <Input
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Введіть поточний пароль"
            data-testid="admin-current-password-input"
            className="h-11 rounded-xl bg-white"
            disabled={submitting}
          />
        </label>

        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-700">Новий пароль</span>
          <Input
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Мінімум 8 символів"
            data-testid="admin-new-password-input"
            className="h-11 rounded-xl bg-white"
            disabled={submitting}
          />
        </label>

        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-700">Підтвердіть новий пароль</span>
          <Input
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Повторіть новий пароль"
            data-testid="admin-confirm-password-input"
            className="h-11 rounded-xl bg-white"
            disabled={submitting}
          />
        </label>
      </div>

      {errorMsg && (
        <div
          role="alert"
          data-testid="admin-password-error"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
        >
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          data-testid="admin-password-success"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900"
        >
          {successMsg}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Використовуйте надійний пароль від 8 символів. Зміна діє лише для вашого власного акаунта.
        </p>
        <Button
          type="submit"
          disabled={submitting}
          data-testid="admin-change-password-submit"
          className="h-10 rounded-xl bg-[#0F4C45] px-5 text-white hover:bg-[#0B3B35]"
        >
          {submitting ? "Оновлення..." : "Змінити пароль"}
        </Button>
      </div>
    </form>
  );
}

const SCOPE_LABELS: Record<string, string> = {
  global: "Глобальна",
  category: "Категорія",
  host: "Власник",
  listing: "Об'єкт",
};

function AdminSystemHub({ initialTab }: { initialTab: SystemTab }) {
  const app = useApp();
  const session = useAuthSession();
  const { t } = useI18n();
  const [tab, setTab] = useState<SystemTab>(initialTab);

  const canSiteSettings = currentAdminHasPermission("siteSettings", app, session);
  const canCommissionsFinance = currentAdminHasPermission("commissionsFinance", app, session);
  const canBankingRequisites = currentAdminHasPermission("bankingRequisites", app, session);
  const canUsersListings = currentAdminHasPermission("usersListings", app, session);

  // Global commission & settlement terms
  const [pctInput, setPctInput] = useState(String(app.settings.commissionPct));
  const [pctReason, setPctReason] = useState("");
  const [dueDaysInput, setDueDaysInput] = useState(String(app.settings.commissionDueDays ?? 14));
  const [restrictDaysInput, setRestrictDaysInput] = useState(
    String(app.settings.overdueRestrictionDays ?? 14),
  );
  const [confirmWindowInput, setConfirmWindowInput] = useState(
    String(app.settings.stayConfirmationWindowDays ?? 5),
  );

  // Category commission overrides draft
  const [catDrafts, setCatDrafts] = useState<Partial<Record<CategoryId, string>>>(() => {
    const out: Partial<Record<CategoryId, string>> = {};
    for (const c of CATEGORIES) {
      const val = app.settings.categoryCommissions?.[c.id];
      out[c.id] = typeof val === "number" ? String(val) : "";
    }
    return out;
  });

  // Per-host inline commission override
  const [hostRateDrafts, setHostRateDrafts] = useState<Record<string, string>>({});
  const [hostRateReasons, setHostRateReasons] = useState<Record<string, string>>({});

  // Commission entries filter & interactive payment / adjust panels
  const [entryFilter, setEntryFilter] = useState<EntryFilter>("all");
  const [entryQuery, setEntryQuery] = useState("");
  const [payingEntryId, setPayingEntryId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(toISODate(new Date()));
  const [payRef, setPayRef] = useState("");
  const [payNote, setPayNote] = useState("");

  const [adjustingEntryId, setAdjustingEntryId] = useState<string | null>(null);
  const [adjAmount, setAdjAmount] = useState("");
  const [adjReason, setAdjReason] = useState("");

  // Host payment claim rejection inline state
  const [rejectingClaimId, setRejectingClaimId] = useState<string | null>(null);
  const [rejectClaimReason, setRejectClaimReason] = useState("");

  // Platform operator & settlement banking requisites
  const [opName, setOpName] = useState(app.settings.operatorLegalName ?? "");
  const [opStatus, setOpStatus] = useState(app.settings.operatorStatus ?? "");
  const [opEmail, setOpEmail] = useState(
    resolvePublicSupportEmail(app.settings.operatorContactEmail, app.settings.supportEmail),
  );
  const [opEdrpou, setOpEdrpou] = useState(app.settings.operatorEdrpou ?? "");
  const [opAddress, setOpAddress] = useState(app.settings.operatorAddress ?? "");
  const [opIban, setOpIban] = useState(app.settings.operatorIban ?? "");
  const [opBankCard, setOpBankCard] = useState(app.settings.operatorBankCard ?? "");
  const [opCardHolder, setOpCardHolder] = useState(app.settings.operatorCardHolder ?? "");
  const [opBankName, setOpBankName] = useState(app.settings.operatorBankName ?? "");
  const [opMfo, setOpMfo] = useState(app.settings.operatorMfo ?? "");
  const [opPurposeTpl, setOpPurposeTpl] = useState(
    app.settings.operatorPaymentPurposeTemplate ??
      "Оплата комісії ROVVELA за бронюванням {bookingId}",
  );
  const [opPaymentUrl, setOpPaymentUrl] = useState(app.settings.operatorCommissionPaymentUrl ?? "");
  const [channelBank, setChannelBank] = useState(
    app.settings.operatorPaymentChannels?.includes("bank_transfer") ?? true,
  );
  const [channelCard, setChannelCard] = useState(
    app.settings.operatorPaymentChannels?.includes("card_transfer") ??
      Boolean(app.settings.operatorBankCard),
  );
  const [channelHosted, setChannelHosted] = useState(
    app.settings.operatorPaymentChannels?.includes("hosted_link") ?? false,
  );
  const [opActiveMethod, setOpActiveMethod] = useState<"both" | "bank_transfer" | "card_transfer">(
    app.settings.operatorActivePaymentMethod ?? "both",
  );
  const [opPaymentNote, setOpPaymentNote] = useState(app.settings.operatorPaymentNote ?? "");
  const [premoderation, setPremoderation] = useState(app.settings.premoderation);
  const [minPhotos, setMinPhotos] = useState(String(app.settings.minPhotos ?? 3));

  // Legal docs editor (always uses the consolidated 6-document package)
  const legalDocs = useMemo(() => getLegalDocList(app.legalDocs), [app.legalDocs]);
  const [selectedSlug, setSelectedSlug] = useState<LegalDocSlug>(
    legalDocs[0]?.slug ?? "terms",
  );
  const activeDoc = legalDocs.find((d) => d.slug === selectedSlug) ?? legalDocs[0];
  const [docTitle, setDocTitle] = useState(activeDoc?.title ?? "");
  const [docVersion, setDocVersion] = useState(activeDoc?.version ?? "3.0");
  const [docContent, setDocContent] = useState(activeDoc?.content ?? "");

  // Support tickets reply
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});
  const [auditQuery, setAuditQuery] = useState("");

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setPctInput(String(app.settings.commissionPct));
    setDueDaysInput(String(app.settings.commissionDueDays ?? 14));
    setRestrictDaysInput(String(app.settings.overdueRestrictionDays ?? 14));
    setConfirmWindowInput(String(app.settings.stayConfirmationWindowDays ?? 5));
    setOpName(app.settings.operatorLegalName ?? "");
    setOpStatus(app.settings.operatorStatus ?? "");
    setOpEmail(
      resolvePublicSupportEmail(app.settings.operatorContactEmail, app.settings.supportEmail),
    );
    setOpEdrpou(app.settings.operatorEdrpou ?? "");
    setOpAddress(app.settings.operatorAddress ?? "");
    setOpIban(app.settings.operatorIban ?? "");
    setOpBankCard(app.settings.operatorBankCard ?? "");
    setOpCardHolder(app.settings.operatorCardHolder ?? "");
    setOpBankName(app.settings.operatorBankName ?? "");
    setOpMfo(app.settings.operatorMfo ?? "");
    setOpPurposeTpl(
      app.settings.operatorPaymentPurposeTemplate ??
        "Оплата комісії ROVVELA за бронюванням {bookingId}",
    );
    setOpPaymentUrl(app.settings.operatorCommissionPaymentUrl ?? "");
    setChannelBank(app.settings.operatorPaymentChannels?.includes("bank_transfer") ?? true);
    setChannelCard(
      app.settings.operatorPaymentChannels?.includes("card_transfer") ??
        Boolean(app.settings.operatorBankCard),
    );
    setChannelHosted(app.settings.operatorPaymentChannels?.includes("hosted_link") ?? false);
    setOpActiveMethod(app.settings.operatorActivePaymentMethod ?? "both");
    setOpPaymentNote(app.settings.operatorPaymentNote ?? "");
    setPremoderation(app.settings.premoderation);
    setMinPhotos(String(app.settings.minPhotos ?? 3));
    const nextCats: Partial<Record<CategoryId, string>> = {};
    for (const c of CATEGORIES) {
      const val = app.settings.categoryCommissions?.[c.id];
      nextCats[c.id] = typeof val === "number" ? String(val) : "";
    }
    setCatDrafts(nextCats);
  }, [app.settings]);

  useEffect(() => {
    if (!activeDoc) return;
    setDocTitle(activeDoc.title);
    setDocVersion(activeDoc.version);
    setDocContent(activeDoc.content);
  }, [activeDoc]);

  const entries = useMemo(
    () =>
      (app.commissionEntries ?? [])
        .filter((c) => !c.isTest)
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")),
    [app.commissionEntries],
  );

  const payments = useMemo(
    () =>
      [...(app.commissionPayments ?? [])].sort((a, b) =>
        (b.createdAt ?? "").localeCompare(a.createdAt ?? ""),
      ),
    [app.commissionPayments],
  );

  const rateHistory = useMemo(
    () =>
      [...(app.commissionRateHistory ?? [])].sort((a, b) =>
        (b.changedAt ?? "").localeCompare(a.changedAt ?? ""),
      ),
    [app.commissionRateHistory],
  );

  const adjustmentHistory = useMemo(() => {
    const items: Array<{
      id: string;
      entryId: string;
      bookingId: string;
      hostId: string;
      hostUid?: string;
      currency: string;
      previousAmount?: number;
      newAmount: number;
      reason: string;
      adjustedBy: string;
      adjustedAt: string;
    }> = [];
    for (const c of entries) {
      if (c.adjustmentHistory && c.adjustmentHistory.length > 0) {
        for (const h of c.adjustmentHistory) {
          items.push({
            id: h.id,
            entryId: c.id,
            bookingId: c.bookingId,
            hostId: c.hostId,
            hostUid: c.hostUid,
            currency: c.currency,
            previousAmount: h.previousAmount,
            newAmount: h.newAmount,
            reason: h.reason,
            adjustedBy: h.adjustedBy,
            adjustedAt: h.adjustedAt,
          });
        }
      } else if (c.adjustmentReason) {
        items.push({
          id: `adj-${c.id}`,
          entryId: c.id,
          bookingId: c.bookingId,
          hostId: c.hostId,
          hostUid: c.hostUid,
          currency: c.currency,
          newAmount: c.commissionAmount,
          reason: c.adjustmentReason,
          adjustedBy: c.adjustedBy ?? "Адміністратор",
          adjustedAt: c.adjustedAt ?? c.updatedAt,
        });
      }
    }
    return items.sort((a, b) => (b.adjustedAt ?? "").localeCompare(a.adjustedAt ?? ""));
  }, [entries]);

  const delinquencyStages = useMemo(
    () => getCommissionDelinquencyStages(Number(restrictDaysInput) || app.settings.overdueRestrictionDays || 14),
    [restrictDaysInput, app.settings.overdueRestrictionDays],
  );

  const settlementClaims = useMemo(() => getCommissionSettlementClaims(app), [app]);
  const pendingClaims = useMemo(
    () => settlementClaims.filter((cl) => cl.status === "pending_review"),
    [settlementClaims],
  );
  const supportTickets = useMemo(
    () => app.tickets.filter((tk) => !isSettlementClaimTicket(tk)),
    [app.tickets],
  );

  const metrics = useMemo(
    () =>
      calcControlCommissionMetrics(
        app.bookings.filter((b) => !b.isTest),
        entries,
        payments,
      ),
    [app.bookings, entries, payments],
  );

  const filteredEntries = useMemo(() => {
    const q = entryQuery.trim().toLowerCase();
    const todayIso = toISODate(new Date());
    return entries.filter((c) => {
      const remaining = Math.max(0, c.commissionAmount - c.paidAmount);
      const isOverdue = c.status === "overdue" || (remaining > 0 && c.dueAt.slice(0, 10) < todayIso && c.status !== "waived" && c.status !== "paid");
      if (entryFilter === "open" && (remaining <= 0 || c.status === "paid" || c.status === "waived"))
        return false;
      if (entryFilter === "overdue" && !isOverdue) return false;
      if (entryFilter === "paid" && c.status !== "paid") return false;
      if (entryFilter === "waived" && c.status !== "waived") return false;
      if (q) {
        const host = app.users.find(
          (u) => u.id === c.hostId || (c.hostUid && u.uid === c.hostUid),
        );
        const listing = app.listings.find((l) => l.id === c.listingId);
        const hay = `${c.id} ${c.bookingId} ${host?.name ?? ""} ${host?.email ?? ""} ${listing?.title ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [entries, entryFilter, entryQuery, app.users, app.listings]);

  const hostsMatrix = useMemo(() => {
    const liveListings = app.listings.filter((l) => !isListingDeleted(l) && !l.isTest);
    const liveBookings = app.bookings.filter((b) => !b.isTest);
    return app.users
      .filter((u) => u.role === "host" || u.canHost)
      .map((host) => {
        const hostListings = liveListings.filter(
          (l) => l.hostId === host.id || (host.uid && l.hostUid === host.uid),
        );
        const hostBookings = liveBookings.filter(
          (b) => b.hostId === host.id || (host.uid && b.hostUid === host.uid),
        );
        const hostEntries = entries.filter(
          (e) => e.hostId === host.id || (host.uid && e.hostUid === host.uid),
        );
        const summary = calcHostCommissionSummary(hostBookings, hostEntries);
        return { host, listingsCount: hostListings.length, summary };
      })
      .sort((a, b) => b.summary.currentDebt - a.summary.currentDebt);
  }, [app.users, app.listings, app.bookings, entries]);

  const handleSaveGlobalTerms = (e: React.FormEvent) => {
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
      updateSettings(
        {
          commissionPct: pct,
          commissionDueDays: dueDays,
          overdueRestrictionDays: restrictDays,
          stayConfirmationWindowDays: Math.max(1, Math.min(30, confirmDays || 5)),
        },
        pctReason.trim() || `Оновлено комерційні умови платформи (комісія ${pct}%)`,
      );
      setPctReason("");
      toast.success(`Умови збережено: глобальна комісія ${pct}%, термін сплати ${dueDays} дн.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося оновити умови");
    }
  };

  const handleSaveCategoryRates = () => {
    const nextMap: Partial<Record<CategoryId, number>> = {};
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
      updateSettings(
        { categoryCommissions: nextMap },
        "Оновлено індивідуальні ставки комісії за категоріями житла",
      );
      toast.success("Ставки за категоріями збережено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося зберегти категорії");
    }
  };

  const handleSaveHostOverride = (hostId: string, hostName: string) => {
    const raw = (hostRateDrafts[hostId] ?? "").trim();
    const pct = raw === "" ? null : Number(raw);
    if (pct !== null && (!Number.isFinite(pct) || pct < 0 || pct > 50)) {
      toast.error("Вкажіть ставку від 0% до 50% або залиште порожнім");
      return;
    }
    try {
      setHostCommissionOverride(hostId, pct, (hostRateReasons[hostId] ?? "").trim());
      setHostRateReasons((prev) => ({ ...prev, [hostId]: "" }));
      toast.success(
        pct === null
          ? `Для ${hostName} діє глобальна ставка (${app.settings.commissionPct}%)`
          : `Для ${hostName} встановлено індивідуальну ставку ${pct}% (для майбутніх бронювань)`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося оновити ставку власника");
    }
  };

  const handleToggleHostRestrict = (hostId: string, restricted: boolean, hostName: string) => {
    try {
      setHostBookingRestriction(
        hostId,
        restricted,
        restricted
          ? "Обмеження нових бронювань через прострочену заборгованість по комісії"
          : "Обмеження знято адміністратором",
      );
      toast.success(
        restricted
          ? `Обмежено нові бронювання для ${hostName}`
          : `Відновлено прийом бронювань для ${hostName}`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося змінити обмеження");
    }
  };

  const handleSubmitPayment = (entryId: string) => {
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
        paymentDate: payDate || toISODate(new Date()),
        reference: payRef.trim(),
        note: payNote.trim(),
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

  const handleSubmitAdjust = (entryId: string) => {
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
      toast.success(
        nextAmt === 0 ? "Нарахування списано (обнулено)" : `Суму комісії скориговано до ${money(nextAmt)}`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося скоригувати комісію");
    }
  };

  const handleRunAutomation = () => {
    try {
      const res = runStayAndCommissionAutomation(toISODate(new Date()));
      const warningsTotal = res.overdueNotices + res.overdueWarnings;
      toast.success(
        `Перевірка завершена: прострочено ${res.markedOverdue}, попереджень ${warningsTotal}, обмежено ${res.hostsRestricted}, відновлено ${res.hostsRestored}`,
      );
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
      "Статус",
    ];
    const rows = entries.map((c) => {
      const host = app.users.find((u) => u.id === c.hostId || (c.hostUid && u.uid === c.hostUid));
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
        c.status,
      ];
    });
    downloadCsvFile(
      `rovvela-commissions-${toISODate(new Date())}.csv`,
      buildFinancialReportCsv(headers, rows),
    );
    toast.success("Реєстр комісій CSV завантажено");
  };

  const handleApproveClaim = (claimId: string) => {
    try {
      approveCommissionSettlementClaim(claimId);
      toast.success("Надходження комісії підтверджено та зафіксовано в історії");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося підтвердити заявку");
    }
  };

  const handleRejectClaim = (claimId: string) => {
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

  const handleSaveSettlementRequisites = (e: React.FormEvent) => {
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
    const formattedBankCard = cleanCardDigits
      ? cleanCardDigits.replace(/(\d{4})(?=\d)/g, "$1 ")
      : "";
    const cleanUrl = opPaymentUrl.trim();
    if (cleanUrl) {
      try {
        const parsed = new URL(cleanUrl);
        if (parsed.protocol !== "https:") {
          toast.error("Посилання на оплату повинно використовувати захищений протокол https://");
          return;
        }
      } catch {
        toast.error("Вкажіть коректне https:// посилання платіжного провайдера");
        return;
      }
    }
    const channels: CommissionPaymentMethod[] = [];
    if (channelBank) channels.push("bank_transfer");
    if (channelCard && cleanCardDigits) channels.push("card_transfer");
    if (channelHosted && cleanUrl) channels.push("hosted_link");
    if (channels.length === 0) channels.push(cleanCardDigits ? "card_transfer" : "bank_transfer");

    try {
      const requisitesPatch = {
        ...(canSiteSettings
          ? {
              operatorLegalName: opName.trim(),
              operatorEdrpou: opEdrpou.trim(),
              operatorContactEmail: opEmail.trim(),
            }
          : {}),
        operatorIban: cleanIban,
        operatorBankCard: formattedBankCard,
        operatorCardHolder: opCardHolder.trim(),
        operatorBankName: opBankName.trim(),
        operatorMfo: opMfo.trim(),
        operatorPaymentPurposeTemplate:
          opPurposeTpl.trim() || "Оплата комісії ROVVELA за бронюванням {bookingId}",
        operatorPaymentChannels: channels,
        operatorActivePaymentMethod: opActiveMethod,
        operatorPaymentNote: opPaymentNote.trim(),
        operatorCommissionPaymentUrl: cleanUrl,
        hostCommissionOnlinePayEnabled: Boolean(channelHosted && cleanUrl),
      };
      updateSettings(
        requisitesPatch,
        "Оновлено банківські реквізити та способи отримання комісії ROVVELA",
      );
      toast.success("Реквізити для отримання комісії збережено в базі");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося зберегти реквізити");
    }
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const pct = Number(pctInput);
    const photosNum = Math.max(1, Math.min(20, Math.round(Number(minPhotos) || 3)));
    try {
      updateSettings({
        ...(canCommissionsFinance
          ? {
              commissionPct: Number.isFinite(pct) ? pct : app.settings.commissionPct,
            }
          : {}),
        operatorLegalName: opName.trim(),
        operatorStatus: opStatus.trim(),
        operatorContactEmail: opEmail.trim(),
        supportEmail: opEmail.trim() || app.settings.supportEmail,
        operatorEdrpou: opEdrpou.trim(),
        operatorAddress: opAddress.trim(),
        premoderation,
        minPhotos: photosNum,
      });
      toast.success("Налаштування платформи збережено в базі");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося зберегти налаштування");
    }
  };

  const handleSaveDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDoc) return;
    try {
      updateLegalDocument(activeDoc.slug, {
        title: docTitle.trim() || activeDoc.title,
        summary: activeDoc.summary,
        version: docVersion.trim() || activeDoc.version,
        content: docContent,
      });
      toast.success("Юридичний документ оновлено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося зберегти документ");
    }
  };

  const handleReplyTicket = (ticketId: string) => {
    const text = (ticketReplies[ticketId] ?? "").trim();
    if (!text) return;
    try {
      replyTicket(ticketId, text);
      setTicketReplies((prev) => ({ ...prev, [ticketId]: "" }));
      toast.success("Відповідь надіслано користувачу");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося відповісти");
    }
  };

  const filteredAudit = useMemo(() => {
    const q = auditQuery.trim().toLowerCase();
    return app.audit
      .filter((a) => !q || `${a.action} ${a.actor} ${a.target}`.toLowerCase().includes(q))
      .slice(0, 60);
  }, [app.audit, auditQuery]);

  const canAccessTab = (candidate: SystemTab): boolean => {
    if (candidate === "commissions") return canCommissionsFinance || canBankingRequisites;
    if (candidate === "history") return canCommissionsFinance;
    if (candidate === "settings") return true;
    if (candidate === "legal") return canSiteSettings;
    if (candidate === "audit") return canSiteSettings || canUsersListings || canCommissionsFinance;
    return false;
  };

  if (!canAccessTab(tab)) {
    const denialMeta: Record<SystemTab, { sectionName: string; permissionLabel: string }> = {
      commissions: {
        sectionName: "Комісії та платіжні реквізити",
        permissionLabel:
          "Комісії та фінансові налаштування або Банківські картки та платіжні реквізити",
      },
      history: {
        sectionName: "Історія фінансових операцій",
        permissionLabel: "Комісії та фінансові налаштування",
      },
      settings: {
        sectionName: "Налаштування платформи",
        permissionLabel: "Налаштування сайту",
      },
      legal: {
        sectionName: "Юридичні документи",
        permissionLabel: "Налаштування сайту",
      },
      audit: {
        sectionName: "Журнал аудиту та підтримка",
        permissionLabel: "Доступ до розділу адміністратора",
      },
    };
    const meta = denialMeta[tab];
    return (
      <AdminPermissionDenied
        sectionName={meta.sectionName}
        permissionLabel={meta.permissionLabel}
      />
    );
  }

  const visibleTabs = (
    [
      {
        id: "commissions",
        label: canCommissionsFinance ? "Комісії та борги" : "Банківські реквізити",
        icon: Percent,
      },
      { id: "history", label: "Історія операцій", icon: History },
      { id: "settings", label: canSiteSettings ? "Налаштування" : "Безпека", icon: Settings },
      { id: "legal", label: "Документи", icon: FileText },
      { id: "audit", label: "Журнал", icon: ScrollText },
    ] as const
  ).filter((item) => canAccessTab(item.id));

  return (
    <div className="min-w-0 w-full max-w-full space-y-6">
      {/* Header + permitted section tabs */}
      <div className="flex min-w-0 flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            {tab === "commissions"
              ? canCommissionsFinance
                ? "Фінанси та комісії"
                : "Банківські картки та реквізити"
              : tab === "history"
                ? "Історія фінансових операцій"
                : tab === "settings"
                  ? canSiteSettings
                    ? "Налаштування платформи"
                    : "Безпека облікового запису"
                  : tab === "legal"
                    ? "Юридичні документи"
                    : "Журнал аудиту та підтримка"}
          </h1>
          {canCommissionsFinance && (
            <p className="mt-1 text-sm text-slate-600 tabular-nums">
              Глобальна ставка: {app.settings.commissionPct}% · Нарахувань: {entries.length} ·
              Платежів: {payments.length}
            </p>
          )}
        </div>

        <div className="flex w-full max-w-full flex-wrap gap-1 rounded-xl border border-slate-200/80 bg-white/80 p-1 lg:w-auto">
          {visibleTabs.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  "inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors whitespace-nowrap",
                  tab === item.id ? "bg-slate-950 text-white" : "text-slate-600 hover:text-slate-950",
                )}
              >
                <Icon className="size-4 shrink-0" /> {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: COMMISSIONS, 4-TIER RATES, HOST MATRIX, BANKING REQUISITES & DEBT LEDGER */}
      {tab === "commissions" && (
        <div className="space-y-6">
          {canCommissionsFinance ? (
            <>
              {/* 4 Live Financial KPIs */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs">
              <p className="text-xs font-medium text-slate-500">Нараховано комісії</p>
              <p className="mt-2 font-display text-2xl font-bold text-slate-950 tabular-nums">
                {money(metrics.totalAccrued)}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                Оборот: {money(metrics.completedStaysTurnover)}
              </p>
            </div>
            <div className="rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs">
              <p className="text-xs font-medium text-slate-500">Отримано на рахунок</p>
              <p className="mt-2 font-display text-2xl font-bold text-emerald-700 tabular-nums">
                {money(metrics.totalReceived)}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                Підтверджених оплат: {metrics.receiptsCount}
              </p>
            </div>
            <div className="rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs">
              <p className="text-xs font-medium text-slate-500">Загальна заборгованість</p>
              <p className="mt-2 font-display text-2xl font-bold text-amber-700 tabular-nums">
                {money(metrics.totalDebt)}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                Боржників: {metrics.hostsWithDebtCount}
              </p>
            </div>
            <div className="rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs">
              <p className="text-xs font-medium text-slate-500">Прострочений борг</p>
              <p
                className={cn(
                  "mt-2 font-display text-2xl font-bold tabular-nums",
                  metrics.totalOverdue > 0 ? "text-red-700" : "text-slate-950",
                )}
              >
                {money(metrics.totalOverdue)}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                Прострочених рахунків: {metrics.overdueEntriesCount}
              </p>
            </div>
          </div>

          {/* Pending Host Payment Confirmations Review Queue */}
          <section
            data-testid="admin-pending-claims"
            className="space-y-4 rounded-3xl border border-emerald-200/80 bg-emerald-50/50 p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 font-display text-base font-semibold text-slate-950">
                  <Clock className="size-4 text-[#0F4C45]" />
                  {t("settlements.admin.claimsTitle", { count: pendingClaims.length })}
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  {t("settlements.admin.claimsSubtitle")}
                </p>
              </div>
            </div>

            {pendingClaims.length === 0 ? (
              <p className="rounded-2xl border border-emerald-200/60 bg-white/80 px-4 py-3 text-sm text-slate-500">
                {t("settlements.admin.noPendingClaims")}
              </p>
            ) : (
              <div className="divide-y divide-emerald-200/70 overflow-hidden rounded-2xl border border-emerald-200/80 bg-white">
                {pendingClaims.map((cl) => {
                  const allocations = cl.allocations ?? [];
                  const isBatchClaim = Boolean(cl.isBatch || allocations.length > 1);
                  const snap = cl.requisitesSnapshot;
                  return (
                    <div
                      key={cl.id}
                      data-testid={`admin-claim-row-${cl.id}`}
                      className="space-y-3 p-4"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-slate-950">
                              {cl.hostName}
                            </p>
                            {isBatchClaim ? (
                              <span
                                data-testid={`admin-batch-claim-badge-${cl.id}`}
                                className="rounded-md bg-[#0F4C45]/10 px-2 py-0.5 text-xs font-semibold text-[#0F4C45]"
                              >
                                Зведений платіж ({allocations.length} бронювань)
                              </span>
                            ) : (
                              <span className="font-mono text-xs text-slate-600">
                                {cl.bookingId}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-slate-700 tabular-nums">
                            Сума:{" "}
                            <strong className="text-[#0F4C45]">{money(cl.amount)}</strong> ·
                            Референс:{" "}
                            <span className="font-mono font-semibold text-slate-950">
                              {cl.reference}
                            </span>{" "}
                            · Дата: {cl.paymentDate}
                          </p>
                          <p className="text-xs text-slate-500">
                            Спосіб:{" "}
                            {cl.method === "hosted_link"
                              ? t("settlements.host.payMethodOnline")
                              : cl.method === "card_transfer"
                                ? t("settlements.host.payMethodCard")
                                : t("settlements.host.payMethodBank")}
                            {cl.note ? ` · ${cl.note}` : ""}
                          </p>
                          {allocations.length > 0 && (
                            <div
                              data-testid={`admin-claim-allocations-${cl.id}`}
                              className="mt-2 rounded-xl border border-slate-200/80 bg-slate-50/75 p-2.5 text-xs"
                            >
                              <p className="font-medium text-slate-700">
                                Покриті нарахування ({allocations.length}):
                              </p>
                              <ul className="mt-1 space-y-1 text-slate-600 tabular-nums">
                                {allocations.map((alloc) => (
                                  <li
                                    key={`${cl.id}-${alloc.commissionEntryId}`}
                                    className="flex items-center justify-between gap-2"
                                  >
                                    <span className="font-mono text-[11px] text-slate-700">
                                      {alloc.bookingId}
                                    </span>
                                    <span className="font-semibold text-slate-900">
                                      {money(alloc.allocatedAmount)}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {snap && (snap.iban || snap.bankCard || snap.legalName) && (
                            <p
                              data-testid={`admin-claim-snapshot-${cl.id}`}
                              className="text-[11px] text-slate-500"
                            >
                              Реквізити на момент оплати:{" "}
                              <span className="font-mono">
                                {cl.method === "card_transfer"
                                  ? snap.bankCard || snap.iban || "—"
                                  : snap.iban || snap.bankCard || "—"}
                              </span>
                              {snap.legalName ? ` (${snap.legalName})` : ""}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                        <Button
                          type="button"
                          size="sm"
                          data-testid={`approve-claim-${cl.id}`}
                          onClick={() => handleApproveClaim(cl.id)}
                          className="h-9 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                        >
                          <CheckCircle2 className="size-3.5" /> {t("settlements.admin.approve")}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          data-testid={`reject-claim-${cl.id}`}
                          onClick={() => {
                            if (rejectingClaimId === cl.id) {
                              setRejectingClaimId(null);
                            } else {
                              setRejectingClaimId(cl.id);
                              setRejectClaimReason("");
                            }
                          }}
                          className="h-9 rounded-xl border-red-200 bg-white text-red-700 hover:bg-red-50"
                        >
                          <XCircle className="size-3.5" /> {t("settlements.admin.reject")}
                        </Button>
                      </div>
                    </div>

                    {rejectingClaimId === cl.id && (
                      <div className="flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50/70 p-3 sm:flex-row">
                        <Input
                          value={rejectClaimReason}
                          onChange={(e) => setRejectClaimReason(e.target.value)}
                          placeholder={t("settlements.admin.rejectReason")}
                          data-testid="reject-claim-reason-input"
                          className="h-9 flex-1 rounded-lg bg-white text-sm"
                        />
                        <div className="flex gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            data-testid="confirm-reject-claim-btn"
                            onClick={() => handleRejectClaim(cl.id)}
                            className="h-9 rounded-lg bg-red-700 text-white hover:bg-red-800"
                          >
                            {t("settlements.admin.confirmReject")}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setRejectingClaimId(null)}
                            className="h-9 rounded-lg"
                          >
                            {t("common.cancel")}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                  );
                })}
              </div>
            )}
          </section>
            </>
          ) : (
            <div
              data-testid="commissions-finance-restricted-notice"
              className="rounded-3xl border border-amber-200/80 bg-amber-50/60 p-5 text-sm text-amber-950"
            >
              <p className="font-semibold">Комісії та фінансові розрахунки обмежено</p>
              <p className="mt-1 text-xs text-amber-900">
                Для вашого облікового запису відкрито керування банківськими картками та платіжними
                реквізитами, але доступ до ставок комісії та реєстру боргів вимкнено головним
                адміністратором.
              </p>
            </div>
          )}

          {/* Platform Bank Requisites & Receiving Channels Management */}
          {canBankingRequisites ? (
          <form
            onSubmit={handleSaveSettlementRequisites}
            data-testid="admin-settlement-requisites"
            className="space-y-4 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs"
          >
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-slate-950">
                <Building className="size-4 text-[#0F4C45]" />
                {t("settlements.admin.requisitesTitle")}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {t("settlements.admin.requisitesSubtitle")}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label className="space-y-1 text-xs sm:col-span-2">
                <span className="font-medium text-slate-700">{t("settlements.host.iban")}</span>
                <Input
                  value={opIban}
                  onChange={(e) => setOpIban(e.target.value)}
                  placeholder="UA213223130000026007233566001"
                  data-testid="admin-iban-input"
                  className="h-10 rounded-xl bg-white font-mono"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-slate-700">
                  {t("settlements.admin.bankCardLabel")}
                </span>
                <Input
                  value={opBankCard}
                  onChange={(e) => {
                    const val = e.target.value;
                    setOpBankCard(val);
                    if (val.replace(/[\s-]+/g, "").length >= 16) {
                      setChannelCard(true);
                    }
                  }}
                  placeholder="4149 4991 0000 0000"
                  inputMode="numeric"
                  data-testid="admin-bank-card-input"
                  className="h-10 rounded-xl bg-white font-mono"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-slate-700">
                  {t("settlements.admin.cardHolderLabel")}
                </span>
                <Input
                  value={opCardHolder}
                  onChange={(e) => setOpCardHolder(e.target.value)}
                  placeholder="Іван Петренко / ФОП РОВВЕЛА"
                  data-testid="admin-card-holder-input"
                  className="h-10 rounded-xl bg-white"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-slate-700">{t("settlements.host.bankName")}</span>
                <Input
                  value={opBankName}
                  onChange={(e) => setOpBankName(e.target.value)}
                  placeholder="АТ КБ «ПриватБанк»"
                  data-testid="admin-bank-input"
                  className="h-10 rounded-xl bg-white"
                />
              </label>
              {canSiteSettings && (
                <>
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-slate-700">{t("settlements.host.recipient")}</span>
                    <Input
                      value={opName}
                      onChange={(e) => setOpName(e.target.value)}
                      placeholder="ФОП / ТОВ РОВВЕЛА"
                      data-testid="admin-legal-name-input"
                      className="h-10 rounded-xl bg-white"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-slate-700">{t("settlements.host.edrpou")}</span>
                    <Input
                      value={opEdrpou}
                      onChange={(e) => setOpEdrpou(e.target.value)}
                      placeholder="12345678"
                      className="h-10 rounded-xl bg-white font-mono"
                    />
                  </label>
                </>
              )}
              <label className="space-y-1 text-xs">
                <span className="font-medium text-slate-700">{t("settlements.host.mfo")}</span>
                <Input
                  value={opMfo}
                  onChange={(e) => setOpMfo(e.target.value)}
                  placeholder="305299"
                  className="h-10 rounded-xl bg-white font-mono"
                />
              </label>
              <label className="space-y-1 text-xs sm:col-span-2 lg:col-span-3">
                <span className="font-medium text-slate-700">
                  {t("settlements.admin.purposeTemplate")}
                </span>
                <Input
                  value={opPurposeTpl}
                  onChange={(e) => setOpPurposeTpl(e.target.value)}
                  placeholder="Оплата комісії ROVVELA за бронюванням {bookingId}"
                  className="h-10 rounded-xl bg-white"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={channelBank}
                  onChange={(e) => setChannelBank(e.target.checked)}
                  className="size-4 accent-[#0F4C45]"
                />
                <span>{t("settlements.admin.channelBank")}</span>
              </label>
              <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={channelCard}
                  onChange={(e) => setChannelCard(e.target.checked)}
                  data-testid="admin-channel-card-checkbox"
                  className="size-4 accent-[#0F4C45]"
                />
                <span>{t("settlements.admin.channelCard")}</span>
              </label>
              <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={channelHosted}
                  onChange={(e) => setChannelHosted(e.target.checked)}
                  className="size-4 accent-[#0F4C45]"
                />
                <span>{t("settlements.admin.channelHosted")}</span>
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs">
                <span className="font-medium text-slate-700">
                  Активний / пріоритетний спосіб отримання комісії
                </span>
                <select
                  value={opActiveMethod}
                  onChange={(e) =>
                    setOpActiveMethod(e.target.value as "both" | "bank_transfer" | "card_transfer")
                  }
                  data-testid="admin-active-method-select"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900"
                >
                  <option value="both">Обидва способи (IBAN та банківська картка)</option>
                  <option value="bank_transfer">Пріоритетно — переказ за IBAN</option>
                  <option value="card_transfer">Пріоритетно — переказ на картку</option>
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-medium text-slate-700">
                  Примітка / інструкція з оплати для власників
                </span>
                <Input
                  value={opPaymentNote}
                  onChange={(e) => setOpPaymentNote(e.target.value)}
                  placeholder="Напр.: Вкажіть номер бронювання або e-mail акаунта у коментарі до переказу"
                  data-testid="admin-payment-note-input"
                  className="h-10 rounded-xl bg-white"
                />
              </label>
            </div>

            {channelHosted && (
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-700">
                  {t("settlements.admin.paymentUrl")}
                </span>
                <Input
                  type="url"
                  value={opPaymentUrl}
                  onChange={(e) => setOpPaymentUrl(e.target.value)}
                  placeholder="https://pay.liqpay.ua/..."
                  data-testid="admin-payment-url-input"
                  className="h-10 rounded-xl bg-white font-mono"
                />
              </label>
            )}

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">
                Зміна реквізитів діє лише для майбутніх переказів і не змінює вже подані заявки та
                історію платежів.
              </p>
              <Button
                type="submit"
                data-testid="admin-save-requisites-btn"
                className="h-10 shrink-0 rounded-xl bg-[#0F4C45] px-5 text-white hover:bg-[#0B3B35]"
              >
                {t("settlements.admin.saveRequisites")}
              </Button>
            </div>
          </form>
          ) : (
            <div
              data-testid="banking-requisites-restricted-notice"
              className="rounded-3xl border border-slate-200/80 bg-white/85 p-5 text-sm text-slate-700 shadow-xs"
            >
              <p className="font-semibold text-slate-950">
                Банківські картки та платіжні реквізити обмежено
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Редагування IBAN, номерів банківських карток і платіжних реквізитів вимкнено для
                цього адміністратора головним адміністратором.
              </p>
            </div>
          )}

          {/* Global Rate & Settlement Terms */}
          {canCommissionsFinance && (
          <>
          <form
            onSubmit={handleSaveGlobalTerms}
            className="space-y-4 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-950">
                  Глобальна ставка платформи та правила розрахунків
                </h2>
                <p className="text-xs text-slate-500">
                  Пріоритет розрахунку для майбутніх бронювань: Об&apos;єкт → Власник → Категорія →
                  Глобальна ({app.settings.commissionPct}%). Існуючі бронювання зберігають свою
                  ставку.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleRunAutomation}
                  className="h-9 rounded-xl bg-white"
                >
                  <RefreshCw className="size-3.5" /> Перевірити прострочення
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleExportCommissionsCsv}
                  className="h-9 rounded-xl bg-white"
                >
                  <Download className="size-3.5" /> Експорт CSV
                </Button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <label className="space-y-1 text-xs">
                <span className="font-medium text-slate-700">Глобальна комісія (%)</span>
                <Input
                  type="number"
                  min={0}
                  max={50}
                  step={0.5}
                  value={pctInput}
                  onChange={(e) => setPctInput(e.target.value)}
                  className="h-10 rounded-xl bg-white tabular-nums"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-slate-700">Термін сплати (днів)</span>
                <Input
                  type="number"
                  min={1}
                  max={60}
                  value={dueDaysInput}
                  onChange={(e) => setDueDaysInput(e.target.value)}
                  className="h-10 rounded-xl bg-white tabular-nums"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-slate-700">Обмеження після (днів)</span>
                <Input
                  type="number"
                  min={1}
                  max={90}
                  value={restrictDaysInput}
                  onChange={(e) => setRestrictDaysInput(e.target.value)}
                  className="h-10 rounded-xl bg-white tabular-nums"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-slate-700">Підтвердження проживання (дн.)</span>
                <Input
                  type="number"
                  min={1}
                  max={30}
                  value={confirmWindowInput}
                  onChange={(e) => setConfirmWindowInput(e.target.value)}
                  className="h-10 rounded-xl bg-white tabular-nums"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-slate-700">Причина зміни</span>
                <Input
                  value={pctReason}
                  onChange={(e) => setPctReason(e.target.value)}
                  placeholder="Напр.: Сезонний тариф"
                  className="h-10 rounded-xl bg-white"
                />
              </label>
            </div>

            <div
              data-testid="commission-delinquency-schedule"
              className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 text-xs text-slate-700"
            >
              <p className="font-semibold text-slate-900">
                Автоматичний регламент контролю простроченої комісії:
              </p>
              <p className="mt-1 leading-relaxed tabular-nums">
                За 3 дн. до строку — нагадування · День {delinquencyStages.stage1OverdueDay} прострочення —
                сповіщення про борг
                {delinquencyStages.stage2WarningDay
                  ? ` · День ${delinquencyStages.stage2WarningDay} — повторне попередження`
                  : ""}
                {delinquencyStages.stage3FinalWarningDay
                  ? ` · День ${delinquencyStages.stage3FinalWarningDay} — фінальне попередження`
                  : ""}
                {" · "}День {delinquencyStages.restrictDays} — автоматичне обмеження нових бронювань ·
                Після підтвердження оплати — автоматичне зняття обмежень. Усі кроки фіксуються в журналі дій.
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Фінансовий захист: автоматика не списує борг, не змінює суми та не позначає комісію
                оплаченою без підтвердженого платежу.
              </p>
            </div>

            <div className="flex justify-end">
              <Button type="submit" className="h-10 rounded-xl bg-slate-950 px-5 text-white hover:bg-slate-800">
                Зберегти глобальні умови
              </Button>
            </div>
          </form>

          {/* Individual Host Commission Matrix */}
          <section className="space-y-3 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-950">
                Індивідуальні умови для власників
              </h2>
              <p className="text-xs text-slate-500">
                Задайте персональний % для окремого власника (порожнє поле = глобальна ставка{" "}
                {app.settings.commissionPct}%) або обмежте нові бронювання при простроченні.
              </p>
            </div>

            {hostsMatrix.length === 0 ? (
              <p className="py-4 text-sm text-slate-500">Зареєстрованих власників поки немає.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200/80 text-xs text-slate-500">
                    <tr>
                      <th className="py-2.5 pr-4 font-medium">Власник</th>
                      <th className="px-3 py-2.5 font-medium">Оборот / Борг</th>
                      <th className="px-3 py-2.5 font-medium">Діюча ставка</th>
                      <th className="px-3 py-2.5 font-medium">Нова ставка (%) і коментар</th>
                      <th className="py-2.5 pl-3 text-right font-medium">Дії</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 tabular-nums">
                    {hostsMatrix.map(({ host, listingsCount, summary }) => {
                      const hasOverride = typeof host.commissionOverridePct === "number";
                      const effPct = hasOverride
                        ? host.commissionOverridePct!
                        : app.settings.commissionPct;
                      const draftVal =
                        hostRateDrafts[host.id] !== undefined
                          ? hostRateDrafts[host.id]
                          : hasOverride
                            ? String(host.commissionOverridePct)
                            : "";

                      return (
                        <tr key={host.id} className="align-middle">
                          <td className="py-3 pr-4">
                            <p className="font-semibold text-slate-950">{host.name}</p>
                            <p className="text-xs text-slate-500">
                              {host.email} · Об&apos;єктів: {listingsCount}
                            </p>
                            {host.newBookingsRestricted && (
                              <p className="mt-1 text-[11px] font-medium text-red-700">
                                Обмежено нові бронювання
                                {host.restrictionReason ? ` · ${host.restrictionReason}` : ""}
                              </p>
                            )}
                          </td>
                          <td className="px-3 py-3">
                            <p className="font-medium text-slate-900">
                              {money(summary.completedStayTurnover)}
                            </p>
                            <p
                              className={cn(
                                "text-xs font-medium",
                                summary.overdueDebt > 0
                                  ? "text-red-700"
                                  : summary.currentDebt > 0
                                    ? "text-amber-700"
                                    : "text-emerald-700",
                              )}
                            >
                              {summary.currentDebt > 0
                                ? `Борг: ${money(summary.currentDebt)}`
                                : "Боргу немає"}
                            </p>
                          </td>
                          <td className="px-3 py-3">
                            <span
                              className={cn(
                                "font-semibold",
                                hasOverride ? "text-[#0F4C45]" : "text-slate-800",
                              )}
                            >
                              {effPct}%
                            </span>
                            <p className="text-[11px] text-slate-500">
                              {hasOverride ? "Індивідуальна" : "Глобальна"}
                            </p>
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <Input
                                type="number"
                                min={0}
                                max={50}
                                step={0.5}
                                value={draftVal}
                                placeholder={`${app.settings.commissionPct}`}
                                onChange={(e) =>
                                  setHostRateDrafts((prev) => ({
                                    ...prev,
                                    [host.id]: e.target.value,
                                  }))
                                }
                                aria-label={`Ставка комісії для ${host.name}`}
                                className="h-9 w-22 rounded-lg bg-white tabular-nums"
                              />
                              <Input
                                value={hostRateReasons[host.id] ?? ""}
                                onChange={(e) =>
                                  setHostRateReasons((prev) => ({
                                    ...prev,
                                    [host.id]: e.target.value,
                                  }))
                                }
                                placeholder="Умова / причина"
                                className="h-9 w-40 rounded-lg bg-white"
                              />
                            </div>
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <div className="inline-flex flex-wrap justify-end gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => handleSaveHostOverride(host.id, host.name)}
                                className="h-8 rounded-lg bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                              >
                                Застосувати
                              </Button>
                              {hasOverride && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    setHostRateDrafts((prev) => ({ ...prev, [host.id]: "" }));
                                    setHostCommissionOverride(
                                      host.id,
                                      null,
                                      "Скинуто до глобальної ставки",
                                    );
                                    toast.success(`Ставку для ${host.name} скинуто до глобальної`);
                                  }}
                                  className="h-8 rounded-lg text-slate-600"
                                  title="Скинути до глобальної ставки"
                                >
                                  <RotateCcw className="size-3.5" />
                                </Button>
                              )}
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  handleToggleHostRestrict(
                                    host.id,
                                    !host.newBookingsRestricted,
                                    host.name,
                                  )
                                }
                                className={cn(
                                  "h-8 rounded-lg bg-white",
                                  host.newBookingsRestricted
                                    ? "border-emerald-200 text-emerald-800"
                                    : "border-amber-200 text-amber-800",
                                )}
                              >
                                {host.newBookingsRestricted ? (
                                  <>
                                    <ShieldCheck className="size-3.5" /> Зняти
                                  </>
                                ) : (
                                  <>
                                    <ShieldAlert className="size-3.5" /> Обмежити
                                  </>
                                )}
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Category Commission Overrides */}
          <section className="space-y-3 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-950">
                  Ставки за категоріями житла
                </h2>
                <p className="text-xs text-slate-500">
                  Залиште поле порожнім, щоб категорія наслідувала глобальну ставку{" "}
                  {app.settings.commissionPct}%.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={handleSaveCategoryRates}
                className="h-9 rounded-xl bg-slate-950 px-4 text-white"
              >
                Зберегти категорії
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {CATEGORIES.map((c) => (
                <label
                  key={c.id}
                  className="flex flex-col gap-1 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs"
                >
                  <span className="truncate font-medium text-slate-700">{c.label}</span>
                  <Input
                    type="number"
                    min={0}
                    max={50}
                    step={0.5}
                    value={catDrafts[c.id] ?? ""}
                    placeholder={`${app.settings.commissionPct}%`}
                    onChange={(e) =>
                      setCatDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                    }
                    className="h-9 rounded-lg bg-white tabular-nums"
                  />
                </label>
              ))}
            </div>
          </section>

          {/* Commission Accruals & Debt Ledger */}
          <section className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="inline-flex flex-wrap rounded-xl border border-slate-200/80 bg-white/80 p-1">
                {(
                  [
                    { id: "all", label: "Усі" },
                    { id: "open", label: "До сплати" },
                    { id: "overdue", label: "Прострочені" },
                    { id: "paid", label: "Оплачені" },
                    { id: "waived", label: "Списані" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setEntryFilter(f.id)}
                    className={cn(
                      "min-h-[34px] rounded-lg px-3 text-xs font-medium transition-colors",
                      entryFilter === f.id
                        ? "bg-slate-950 text-white"
                        : "text-slate-600 hover:text-slate-950",
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <Input
                value={entryQuery}
                onChange={(e) => setEntryQuery(e.target.value)}
                placeholder="Пошук за власником, об'єктом або ID…"
                className="h-10 rounded-xl bg-white sm:w-72"
              />
            </div>

            {filteredEntries.length === 0 ? (
              <div className="glass-sheet rounded-3xl p-10 text-center text-sm text-slate-600">
                Нарахувань комісії у цьому фільтрі поки немає.
              </div>
            ) : (
              <div className="divide-y divide-slate-200/70 overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs">
                {filteredEntries.map((c) => {
                  const remaining = Math.max(0, c.commissionAmount - c.paidAmount);
                  const host = app.users.find(
                    (u) => u.id === c.hostId || (c.hostUid && u.uid === c.hostUid),
                  );
                  const listing = app.listings.find((l) => l.id === c.listingId);

                  return (
                    <div key={c.id} className="space-y-3 p-5">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <CommissionStatusLabel status={c.status} />
                            <span>·</span>
                            <span className="font-mono">{c.bookingId}</span>
                            <span>·</span>
                            <span className="tabular-nums">
                              Термін сплати: {c.dueAt.slice(0, 10)}
                            </span>
                            {(c.remindersCount ?? 0) > 0 && (
                              <>
                                <span>·</span>
                                <span className="tabular-nums">
                                  Нагадувань: {c.remindersCount}
                                </span>
                              </>
                            )}
                          </div>
                          <p className="font-display text-base font-semibold text-slate-950">
                            {host?.name ?? "Власник"}{" "}
                            <span className="font-normal text-slate-500">
                              — {listing?.title ?? "Об'єкт"}
                            </span>
                          </p>
                          <p className="text-sm text-slate-600 tabular-nums">
                            Проживання: {money(c.bookingTotal)} · Комісія{" "}
                            <strong className="text-slate-950">
                              {money(c.commissionAmount)} ({c.commissionPct}%)
                            </strong>{" "}
                            · Сплачено: {money(c.paidAmount)} · Залишок:{" "}
                            <strong
                              className={remaining > 0 ? "text-amber-700" : "text-emerald-700"}
                            >
                              {money(remaining)}
                            </strong>
                          </p>
                          {c.adjustmentHistory && c.adjustmentHistory.length > 0 ? (
                            <div className="space-y-0.5 text-xs text-slate-500">
                              {c.adjustmentHistory.slice(0, 3).map((adj) => (
                                <p key={adj.id} className="break-words">
                                  Коригування ({money(adj.previousAmount)} → {money(adj.newAmount)}):{" "}
                                  {adj.reason} · {adj.adjustedBy} ·{" "}
                                  {adj.adjustedAt.slice(0, 16).replace("T", " ")}
                                </p>
                              ))}
                            </div>
                          ) : c.adjustmentReason ? (
                            <p className="break-words text-xs text-slate-500">
                              Коригування: {c.adjustmentReason}
                              {c.adjustedBy ? ` · ${c.adjustedBy}` : ""}
                            </p>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                          {remaining > 0 && c.status !== "waived" && (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => {
                                setAdjustingEntryId(null);
                                if (payingEntryId === c.id) {
                                  setPayingEntryId(null);
                                } else {
                                  setPayingEntryId(c.id);
                                  setPayAmount(String(remaining));
                                  setPayDate(toISODate(new Date()));
                                  setPayRef(`PB-${c.bookingId}`);
                                  setPayNote("");
                                }
                              }}
                              className="h-9 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                            >
                              <CheckCircle2 className="size-3.5" /> Зафіксувати оплату
                            </Button>
                          )}

                          {c.status !== "paid" && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setPayingEntryId(null);
                                if (adjustingEntryId === c.id) {
                                  setAdjustingEntryId(null);
                                } else {
                                  setAdjustingEntryId(c.id);
                                  setAdjAmount(String(c.commissionAmount));
                                  setAdjReason("");
                                }
                              }}
                              className="h-9 rounded-xl bg-white"
                            >
                              <Edit3 className="size-3.5" /> Скоригувати / Списати
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Real Partial/Full Payment Recording Drawer */}
                      {payingEntryId === c.id && (
                        <div className="grid gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:grid-cols-2 lg:grid-cols-5">
                          <label className="space-y-1 text-xs">
                            <span className="font-medium text-slate-700">
                              Сума (макс. {remaining} UAH)
                            </span>
                            <Input
                              type="number"
                              min={1}
                              max={remaining}
                              value={payAmount}
                              onChange={(e) => setPayAmount(e.target.value)}
                              className="h-9 rounded-lg bg-white tabular-nums"
                            />
                          </label>
                          <label className="space-y-1 text-xs">
                            <span className="font-medium text-slate-700">Дата переказу</span>
                            <Input
                              type="date"
                              value={payDate}
                              onChange={(e) => setPayDate(e.target.value)}
                              className="h-9 rounded-lg bg-white tabular-nums"
                            />
                          </label>
                          <label className="space-y-1 text-xs">
                            <span className="font-medium text-slate-700">
                              Референс / № платіжки *
                            </span>
                            <Input
                              value={payRef}
                              onChange={(e) => setPayRef(e.target.value)}
                              placeholder="PB-12345"
                              className="h-9 rounded-lg bg-white"
                            />
                          </label>
                          <label className="space-y-1 text-xs">
                            <span className="font-medium text-slate-700">Примітка</span>
                            <Input
                              value={payNote}
                              onChange={(e) => setPayNote(e.target.value)}
                              placeholder="Часткова / повна оплата"
                              className="h-9 rounded-lg bg-white"
                            />
                          </label>
                          <div className="flex items-end gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleSubmitPayment(c.id)}
                              className="h-9 flex-1 rounded-lg bg-[#0F4C45] text-white"
                            >
                              Підтвердити
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setPayingEntryId(null)}
                              className="h-9 rounded-lg"
                            >
                              Ні
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Real Commission Adjustment / Waive Drawer */}
                      {adjustingEntryId === c.id && (
                        <div className="grid gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:grid-cols-4">
                          <label className="space-y-1 text-xs">
                            <span className="font-medium text-slate-700">
                              Нова сума (0 = списати)
                            </span>
                            <Input
                              type="number"
                              min={0}
                              value={adjAmount}
                              onChange={(e) => setAdjAmount(e.target.value)}
                              className="h-9 rounded-lg bg-white tabular-nums"
                            />
                          </label>
                          <label className="space-y-1 text-xs sm:col-span-2">
                            <span className="font-medium text-slate-700">
                              Обов&apos;язкова причина (мін. 5 символів)
                            </span>
                            <Input
                              value={adjReason}
                              onChange={(e) => setAdjReason(e.target.value)}
                              placeholder="Напр.: Перерахунок за фактичні ночі або списання за рішенням адміністратора"
                              className="h-9 rounded-lg bg-white"
                            />
                          </label>
                          <div className="flex items-end gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleSubmitAdjust(c.id)}
                              className="h-9 flex-1 rounded-lg bg-slate-950 text-white"
                            >
                              Зберегти
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setAdjustingEntryId(null)}
                              className="h-9 rounded-lg"
                            >
                              Ні
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
          </>
          )}
        </div>
      )}

      {/* TAB 2: OPERATIONS & RATE CHANGE HISTORY */}
      {tab === "history" && (
        <div className="space-y-6">
          <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="min-w-0 w-full max-w-full overflow-hidden space-y-3 rounded-3xl border border-white/80 bg-white/85 p-4 shadow-xs sm:p-6">
              <h2 className="font-display text-base font-semibold text-slate-950">
                Підтверджені оплати комісій ({payments.length})
              </h2>
              {payments.length === 0 ? (
                <p className="py-6 text-sm text-slate-500">Зафіксованих оплат комісій поки немає.</p>
              ) : (
                <div className="divide-y divide-slate-200/70">
                  {payments.map((p) => {
                    const host = app.users.find(
                      (u) => u.id === p.hostId || (p.hostUid && u.uid === p.hostUid),
                    );
                    return (
                      <div key={p.id} className="flex min-w-0 items-start justify-between gap-3 py-3 text-sm">
                        <div className="min-w-0 flex-1">
                          <p className="break-words font-semibold text-slate-950">
                            {host?.name ?? p.hostId} ·{" "}
                            <span className="font-mono text-xs text-slate-500">{p.bookingId}</span>
                          </p>
                          <p className="break-words text-xs text-slate-500">
                            Референс: <span className="font-mono">{p.reference}</span> · Дата:{" "}
                            {p.paymentDate}
                            {p.note ? ` · ${p.note}` : ""}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Підтвердив: {p.confirmedBy}
                          </p>
                        </div>
                        <p className="shrink-0 font-display text-base font-bold text-emerald-700 tabular-nums">
                          +{money(p.amount)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="min-w-0 w-full max-w-full overflow-hidden space-y-3 rounded-3xl border border-white/80 bg-white/85 p-4 shadow-xs sm:p-6">
              <h2 className="font-display text-base font-semibold text-slate-950">
                Історія змін тарифів і ставок ({rateHistory.length})
              </h2>
              {rateHistory.length === 0 ? (
                <p className="py-6 text-sm text-slate-500">Змін ставок комісії ще не зафіксовано.</p>
              ) : (
                <div className="divide-y divide-slate-200/70">
                  {rateHistory.map((rc) => {
                    const oldVal = rc.oldPct ?? rc.previousPct;
                    return (
                      <div key={rc.id} className="min-w-0 py-3 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="break-words font-semibold text-slate-950">
                            {SCOPE_LABELS[rc.scope] ?? rc.scope}: {rc.targetLabel}
                          </p>
                          <span className="shrink-0 font-mono text-xs font-semibold text-[#0F4C45] tabular-nums">
                            {oldVal !== null && oldVal !== undefined ? `${oldVal}%` : "глоб."} →{" "}
                            {rc.newPct !== null ? `${rc.newPct}%` : "глоб."}
                          </span>
                        </div>
                        {rc.reason && <p className="mt-0.5 break-words text-xs text-slate-600">{rc.reason}</p>}
                        <p className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                          {rc.changedBy} · {(rc.changedAt ?? rc.createdAt ?? "").slice(0, 16).replace("T", " ")}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          <section
            data-testid="commission-adjustments-history"
            className="min-w-0 w-full max-w-full overflow-hidden space-y-3 rounded-3xl border border-white/80 bg-white/85 p-4 shadow-xs sm:p-6"
          >
            <h2 className="font-display text-base font-semibold text-slate-950">
              Історія ручних коригувань заборгованості ({adjustmentHistory.length})
            </h2>
            {adjustmentHistory.length === 0 ? (
              <p className="py-4 text-sm text-slate-500">Ручних коригувань комісії ще не зафіксовано.</p>
            ) : (
              <div className="divide-y divide-slate-200/70">
                {adjustmentHistory.map((adj) => {
                  const host = app.users.find(
                    (u) => u.id === adj.hostId || (adj.hostUid && u.uid === adj.hostUid),
                  );
                  return (
                    <div
                      key={adj.id}
                      className="flex min-w-0 flex-col gap-1 py-3 text-sm sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="break-words font-semibold text-slate-950">
                          {host?.name ?? adj.hostId} ·{" "}
                          <span className="font-mono text-xs text-slate-500">{adj.bookingId}</span>
                        </p>
                        <p className="mt-0.5 break-words text-xs text-slate-600">
                          Причина: {adj.reason}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                          {adj.adjustedBy} · {(adj.adjustedAt ?? "").slice(0, 16).replace("T", " ")}
                        </p>
                      </div>
                      <p className="shrink-0 font-mono text-xs font-semibold text-amber-800 tabular-nums">
                        {adj.previousAmount !== undefined
                          ? `${money(adj.previousAmount)} → ${money(adj.newAmount)}`
                          : money(adj.newAmount)}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: PLATFORM SETTINGS, ACCOUNT SECURITY, OPERATOR REQUISITES, CATEGORIES & REGIONS */}
      {tab === "settings" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <AdminPasswordChangeCard />
          {canSiteSettings ? (
            <>
              <form
                onSubmit={handleSaveSettings}
                data-testid="admin-site-settings-form"
                className="space-y-4 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs"
              >
                <h2 className="font-display text-base font-semibold text-slate-950">
                  Реквізити оператора, модерація{canCommissionsFinance ? " та комісія" : ""}
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {canCommissionsFinance && (
                    <label className="block space-y-1 text-sm">
                      <span className="font-medium text-slate-700">Ставка комісії (%)</span>
                      <Input
                        type="number"
                        min={0}
                        max={50}
                        step={0.5}
                        value={pctInput}
                        onChange={(e) => setPctInput(e.target.value)}
                        className="h-11 rounded-xl bg-white tabular-nums"
                      />
                    </label>
                  )}
                  <label className="block space-y-1 text-sm">
                    <span className="font-medium text-slate-700">Мін. фото для оголошення</span>
                    <Input
                      type="number"
                      min={1}
                      max={20}
                      value={minPhotos}
                      onChange={(e) => setMinPhotos(e.target.value)}
                      className="h-11 rounded-xl bg-white tabular-nums"
                    />
                  </label>
                </div>
                <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm">
                  <input
                    type="checkbox"
                    checked={premoderation}
                    onChange={(e) => setPremoderation(e.target.checked)}
                    className="size-4 accent-[#0F4C45]"
                  />
                  <span className="text-slate-800">
                    Попередня модерація нових об&apos;єктів перед публікацією
                  </span>
                </label>
                <label className="block space-y-1 text-sm">
                  <span className="font-medium text-slate-700">Юридична назва оператора</span>
                  <Input
                    value={opName}
                    onChange={(e) => setOpName(e.target.value)}
                    placeholder="ФОП / ТОВ ..."
                    className="h-11 rounded-xl bg-white"
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block space-y-1 text-sm">
                    <span className="font-medium text-slate-700">Організаційна форма</span>
                    <Input
                      value={opStatus}
                      onChange={(e) => setOpStatus(e.target.value)}
                      placeholder="ФОП 3 групи / ТОВ"
                      className="h-11 rounded-xl bg-white"
                    />
                  </label>
                  <label className="block space-y-1 text-sm">
                    <span className="font-medium text-slate-700">ЄДРПОУ / РНОКПП</span>
                    <Input
                      value={opEdrpou}
                      onChange={(e) => setOpEdrpou(e.target.value)}
                      className="h-11 rounded-xl bg-white"
                    />
                  </label>
                </div>
                <label className="block space-y-1 text-sm">
                  <span className="font-medium text-slate-700">Контактний email / підтримка</span>
                  <Input
                    value={opEmail}
                    onChange={(e) => setOpEmail(e.target.value)}
                    className="h-11 rounded-xl bg-white"
                  />
                </label>
                <label className="block space-y-1 text-sm">
                  <span className="font-medium text-slate-700">Юридична адреса</span>
                  <Input
                    value={opAddress}
                    onChange={(e) => setOpAddress(e.target.value)}
                    className="h-11 rounded-xl bg-white"
                  />
                </label>
                <Button type="submit" className="h-10 rounded-xl bg-slate-950 px-5 text-white">
                  Зберегти налаштування
                </Button>
              </form>

              <div
                className="space-y-6 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs"
                data-testid="admin-categories-panel"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-base font-semibold text-slate-950">
                      Категорії житла
                    </h2>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
                      Активні: {CATEGORIES.length - app.disabledCategories.length} з{" "}
                      {CATEGORIES.length}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    Вимкнення категорії приховує її на головній сторінці, у фільтрах пошуку та при
                    створенні нових оголошень. Існуючі оголошення, користувачі та історія бронювань
                    зберігаються.
                  </p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {CATEGORIES.map((c) => {
                      const disabled = app.disabledCategories.includes(c.id);
                      const listingCount = app.listings.filter(
                        (l) => l.category === c.id && !isListingDeleted(l),
                      ).length;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          role="switch"
                          aria-checked={!disabled}
                          data-testid={`toggle-category-${c.id}`}
                          onClick={() => {
                            toggleCategory(c.id, c.label);
                            toast.success(
                              disabled
                                ? `Категорію «${c.label}» увімкнено`
                                : `Категорію «${c.label}» приховано з каталогу`,
                            );
                          }}
                          className={cn(
                            "flex min-h-[44px] items-center justify-between gap-2.5 rounded-2xl border px-3 py-2 text-left transition-colors",
                            disabled
                              ? "border-slate-200 bg-slate-50/90 text-slate-500 hover:border-slate-300"
                              : "border-emerald-200/90 bg-emerald-50/60 text-slate-900 hover:bg-emerald-50",
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <span
                              className={cn(
                                "grid size-7 shrink-0 place-items-center rounded-xl",
                                disabled
                                  ? "bg-slate-200/80 text-slate-400"
                                  : "bg-emerald-700/10 text-[#0F4C45]",
                              )}
                            >
                              <CategoryIcon id={c.id} className="size-3.5" />
                            </span>
                            <span className="min-w-0">
                              <span
                                className={cn(
                                  "block truncate text-xs font-semibold",
                                  disabled && "line-through opacity-75",
                                )}
                              >
                                {c.label}
                              </span>
                              <span className="block text-[11px] text-slate-500 tabular-nums">
                                {listingCount} оголошень · {disabled ? "Вимкнено" : "Активна"}
                              </span>
                            </span>
                          </span>
                          <span
                            aria-hidden="true"
                            className={cn(
                              "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
                              disabled ? "bg-slate-300" : "bg-[#0F4C45]",
                            )}
                          >
                            <span
                              className={cn(
                                "inline-block size-3.5 rounded-full bg-white shadow-xs transition-transform",
                                disabled ? "translate-x-1" : "translate-x-[18px]",
                              )}
                            />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-slate-200/70 pt-5">
                  <h2 className="font-display text-base font-semibold text-slate-950">
                    Регіони України ({app.regions.length})
                  </h2>
                  <div className="mt-3 flex max-h-56 flex-wrap gap-2 overflow-y-auto">
                    {app.regions.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => toggleRegion(r.id)}
                        className={cn(
                          "min-h-[34px] rounded-xl border px-3 text-xs font-medium transition-colors",
                          !r.enabled
                            ? "border-slate-200 bg-slate-100 text-slate-400 line-through"
                            : "border-slate-200 bg-white text-slate-800 hover:border-slate-400",
                        )}
                      >
                        {r.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div
              data-testid="site-settings-restricted-notice"
              className="rounded-3xl border border-slate-200/80 bg-white/85 p-6 text-sm text-slate-700 shadow-xs"
            >
              <h2 className="font-display text-base font-semibold text-slate-950">
                Налаштування сайту обмежено
              </h2>
              <p className="mt-2 leading-relaxed text-slate-600">
                Для вашого облікового запису вимкнено дозвіл «Налаштування сайту». Ви можете
                змінювати власний пароль, але редагування параметрів платформи, категорій, регіонів
                та юридичних документів недоступне.
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: LEGAL DOCUMENTS */}
      {tab === "legal" && activeDoc && (
        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
          <div className="space-y-1 rounded-3xl border border-white/80 bg-white/85 p-3 shadow-xs">
            {legalDocs.map((d) => (
              <button
                key={d.slug}
                type="button"
                onClick={() => setSelectedSlug(d.slug)}
                className={cn(
                  "w-full rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors",
                  d.slug === activeDoc.slug
                    ? "bg-slate-950 text-white"
                    : "text-slate-700 hover:bg-slate-100",
                )}
              >
                <p className="break-words leading-snug">{d.title}</p>
                <p className="mt-0.5 text-[11px] opacity-70">
                  v{d.version} · {d.audience === "host" ? "Для власників" : "Загальний"}
                </p>
              </button>
            ))}
          </div>

          <form
            onSubmit={handleSaveDoc}
            className="space-y-4 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs"
          >
            <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
              <Input
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                className="h-11 rounded-xl bg-white"
              />
              <Input
                value={docVersion}
                onChange={(e) => setDocVersion(e.target.value)}
                placeholder="Версія"
                className="h-11 rounded-xl bg-white"
              />
            </div>
            <Textarea
              value={docContent}
              onChange={(e) => setDocContent(e.target.value)}
              rows={14}
              className="rounded-xl bg-white font-sans text-sm leading-relaxed"
            />
            <Button type="submit" className="h-10 rounded-xl bg-slate-950 px-6 text-white">
              Опублікувати документ
            </Button>
          </form>
        </div>
      )}

      {/* TAB 5: AUDIT LOG & SUPPORT TICKETS */}
      {tab === "audit" && (
        <div
          data-testid="admin-audit-support-grid"
          className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-2"
        >
          <section
            data-testid="admin-support-log-section"
            className="min-w-0 w-full max-w-full overflow-hidden space-y-3 rounded-3xl border border-white/80 bg-white/85 p-4 shadow-xs sm:p-6"
          >
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
              <h2 className="flex min-w-0 items-center gap-2 font-display text-base font-semibold text-slate-950">
                <MessageSquare className="size-4 shrink-0 text-[#0F4C45]" />
                <span className="break-words">
                  Звернення підтримки ({supportTickets.length})
                </span>
              </h2>
            </div>

            {supportTickets.length === 0 ? (
              <p className="py-6 text-sm text-slate-500">Відкритих звернень поки немає.</p>
            ) : (
              <div className="min-w-0 divide-y divide-slate-200/70">
                {supportTickets.map((t) => {
                  const author = app.users.find(
                    (u) => u.id === t.userId || (t.userUid && u.uid === t.userUid),
                  );
                  return (
                    <div key={t.id} className="min-w-0 space-y-2.5 py-4">
                      <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="break-words [overflow-wrap:anywhere] font-semibold text-slate-950">
                            {t.subject}
                          </p>
                          <p className="break-words [overflow-wrap:anywhere] text-xs text-slate-500">
                            {author?.name ?? t.from} ·{" "}
                            <span
                              className={cn(
                                "font-semibold",
                                t.status === "resolved"
                                  ? "text-emerald-700"
                                  : t.status === "in_progress"
                                    ? "text-amber-700"
                                    : "text-red-700",
                              )}
                            >
                              {t.status === "resolved"
                                ? "Вирішено"
                                : t.status === "in_progress"
                                  ? "У роботі"
                                  : "Відкрито"}
                            </span>
                          </p>
                        </div>
                        {canUsersListings && t.status !== "resolved" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setTicketStatus(t.id, "resolved");
                              toast.success("Звернення закрито");
                            }}
                            className="h-8 shrink-0 rounded-lg bg-white text-xs"
                          >
                            Закрити
                          </Button>
                        )}
                      </div>

                      <div className="min-w-0 overflow-hidden space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs">
                        {t.messages.slice(-3).map((m, idx) => (
                          <p
                            key={`${m.at}-${idx}`}
                            className="break-words [overflow-wrap:anywhere] text-slate-700"
                          >
                            <strong className="text-slate-950">
                              {m.from === "support" ? "Підтримка:" : "Користувач:"}
                            </strong>{" "}
                            {m.text}
                          </p>
                        ))}
                      </div>

                      {canUsersListings && (
                        <div className="flex min-w-0 items-center gap-2">
                          <Input
                            value={ticketReplies[t.id] ?? ""}
                            onChange={(e) =>
                              setTicketReplies((prev) => ({ ...prev, [t.id]: e.target.value }))
                            }
                            placeholder="Відповісти користувачу…"
                            className="h-9 min-w-0 flex-1 rounded-lg bg-white text-sm"
                          />
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleReplyTicket(t.id)}
                            className="h-9 shrink-0 rounded-lg bg-slate-950 px-3 text-white"
                          >
                            <Send className="size-3.5" />
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section
            data-testid="admin-audit-log-section"
            className="min-w-0 w-full max-w-full overflow-hidden space-y-3 rounded-3xl border border-white/80 bg-white/85 p-4 shadow-xs sm:p-6"
          >
            <div className="flex min-w-0 flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="font-display text-base font-semibold text-slate-950">
                Журнал дій ({app.audit.length})
              </h2>
              <Input
                value={auditQuery}
                onChange={(e) => setAuditQuery(e.target.value)}
                placeholder="Фільтр журналу…"
                className="h-9 w-full rounded-lg bg-white text-xs sm:w-56"
              />
            </div>

            {filteredAudit.length === 0 ? (
              <p className="py-6 text-sm text-slate-500">Журнал дій порожній.</p>
            ) : (
              <div className="max-h-[540px] min-w-0 divide-y divide-slate-200/70 overflow-y-auto overflow-x-hidden">
                {filteredAudit.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex min-w-0 flex-col gap-1 py-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="break-words [overflow-wrap:anywhere] text-sm font-medium text-slate-950">
                        {entry.action}
                      </p>
                      <p className="break-words [overflow-wrap:anywhere] text-xs text-slate-500">
                        {entry.actor} · {entry.target}
                      </p>
                    </div>
                    <p className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                      {entry.at?.slice(0, 16).replace("T", " ")}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export function AdminCommissionsPage() {
  return <AdminSystemHub initialTab="commissions" />;
}
export function AdminFinancePage() {
  return <AdminSystemHub initialTab="commissions" />;
}
export function AdminPayoutsPage() {
  return <AdminSystemHub initialTab="history" />;
}
export function AdminSettingsPage() {
  return <AdminSystemHub initialTab="settings" />;
}
export function AdminRegionsPage() {
  return <AdminSystemHub initialTab="settings" />;
}
export function AdminCategoriesPage() {
  return <AdminSystemHub initialTab="settings" />;
}
export function AdminLegalPage() {
  return <AdminSystemHub initialTab="legal" />;
}
export function AdminAuditPage() {
  return <AdminSystemHub initialTab="audit" />;
}
export function AdminDisputesPage() {
  return <AdminSystemHub initialTab="audit" />;
}
export function AdminSupportPage() {
  return <AdminSystemHub initialTab="audit" />;
}
export function AdminReviewsPage() {
  return <AdminSystemHub initialTab="audit" />;
}
export function AdminNotificationsPage() {
  return <NotificationsView role="admin" />;
}
