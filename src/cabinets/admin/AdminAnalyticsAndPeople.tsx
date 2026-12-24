import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  CheckCircle2,
  Crown,
  Download,
  Lock,
  MailPlus,
  Percent,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  UserMinus,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { AdminPermissionDenied } from "@/cabinets/admin/AdminLayout";
import { BookingStatusLabel, fmtRange } from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { money, toISODate } from "@/modules/shared/format";
import {
  buildFinancialReportCsv,
  calcControlCommissionMetrics,
  calcHostCommissionSummary,
} from "@/modules/shared/pricing";
import {
  ADMIN_PERMISSION_META,
  FULL_ADMIN_PERMISSIONS,
  NONE_ADMIN_PERMISSIONS,
  isListingDeleted,
  isProtectedPrimaryAdminTarget,
  normalizeAdminPermissions,
} from "@/modules/shared/rules";
import {
  adminDeleteUser,
  appointAdminByEmail,
  currentAdminHasPermission,
  currentUser,
  isCurrentUserPrimaryAdmin,
  runStayAndCommissionAutomation,
  setHostBookingRestriction,
  setHostCommissionOverride,
  setUserAdminRole,
  setUserStatus,
  updateAdminPermissions,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";
import type { AdminPermissions, User } from "@/modules/shared/types";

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

export function AdminAnalyticsPage() {
  const app = useApp();
  const session = useAuthSession();
  const { t } = useI18n();
  const [runningAuto, setRunningAuto] = useState(false);

  const canCommissionsFinance = currentAdminHasPermission("commissionsFinance", app, session);
  const canBankingRequisites = currentAdminHasPermission("bankingRequisites", app, session);
  const canUsersListings = currentAdminHasPermission("usersListings", app, session);
  const canSiteSettings = currentAdminHasPermission("siteSettings", app, session);

  const liveListings = useMemo(
    () => app.listings.filter((l) => !isListingDeleted(l) && !l.isTest),
    [app.listings],
  );
  const publishedListings = useMemo(
    () => liveListings.filter((l) => l.status === "published"),
    [liveListings],
  );
  const pendingModeration = useMemo(
    () => liveListings.filter((l) => l.status === "pending" || l.status === "moderation"),
    [liveListings],
  );
  const liveBookings = useMemo(
    () => app.bookings.filter((b) => !b.isTest),
    [app.bookings],
  );
  const commissionEntries = useMemo(
    () => (app.commissionEntries ?? []).filter((c) => !c.isTest),
    [app.commissionEntries],
  );
  const commissionPayments = useMemo(
    () => app.commissionPayments ?? [],
    [app.commissionPayments],
  );

  const metrics = useMemo(
    () => calcControlCommissionMetrics(liveBookings, commissionEntries, commissionPayments),
    [liveBookings, commissionEntries, commissionPayments],
  );

  const monthlySeries = useMemo(() => {
    const map = new Map<
      string,
      { month: string; turnover: number; accrued: number; received: number }
    >();
    const ensure = (ym: string) => {
      let bucket = map.get(ym);
      if (!bucket) {
        bucket = { month: ym, turnover: 0, accrued: 0, received: 0 };
        map.set(ym, bucket);
      }
      return bucket;
    };

    for (const b of liveBookings) {
      if (b.status === "completed" || b.status === "early_checkout") {
        const ym = (b.to || b.createdAt || "").slice(0, 7);
        if (ym.length === 7) {
          ensure(ym).turnover += Math.round(b.actualTotalAmount ?? b.total);
        }
      }
    }
    for (const e of commissionEntries) {
      if (e.status === "waived") continue;
      const ym = (e.accruedAt || e.createdAt || "").slice(0, 7);
      if (ym.length === 7) {
        ensure(ym).accrued += Math.round(e.commissionAmount);
        ensure(ym).received += Math.round(e.paidAmount);
      }
    }

    return Array.from(map.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6);
  }, [liveBookings, commissionEntries]);

  const hostFinancialSummary = useMemo(() => {
    const hosts = app.users.filter((u) => u.role === "host" || u.canHost);
    return hosts
      .map((h) => {
        const hBookings = liveBookings.filter(
          (b) => b.hostId === h.id || (h.uid && b.hostUid === h.uid),
        );
        const hEntries = commissionEntries.filter(
          (e) => e.hostId === h.id || (h.uid && e.hostUid === h.uid),
        );
        const summary = calcHostCommissionSummary(hBookings, hEntries);
        const listingsCount = liveListings.filter(
          (l) => l.hostId === h.id || (h.uid && l.hostUid === h.uid),
        ).length;
        return { host: h, summary, listingsCount };
      })
      .sort(
        (a, b) =>
          b.summary.overdueDebt - a.summary.overdueDebt ||
          b.summary.currentDebt - a.summary.currentDebt ||
          b.summary.completedStayTurnover - a.summary.completedStayTurnover,
      )
      .slice(0, 8);
  }, [app.users, liveBookings, commissionEntries, liveListings]);

  const recentBookings = useMemo(
    () =>
      [...liveBookings]
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
        .slice(0, 8),
    [liveBookings],
  );

  const handleRunAutomation = () => {
    setRunningAuto(true);
    try {
      const res = runStayAndCommissionAutomation(toISODate(new Date()));
      toast.success(
        `Перевірку виконано: запитів проживання ${res.stayConfirmationRequested}, ескалацій ${res.escalatedToReview}, прострочень ${res.markedOverdue}, обмежень ${res.hostsRestricted}`,
      );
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
      "Комісія (UAH)",
    ];
    const rows = liveBookings.map((b) => {
      const listing = app.listings.find((l) => l.id === b.listingId);
      const host = app.users.find((u) => u.id === b.hostId || (b.hostUid && u.uid === b.hostUid));
      const guest = app.users.find(
        (u) => u.id === b.travelerId || (b.travelerUid && u.uid === b.travelerUid),
      );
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
        b.commission,
      ];
    });
    const csv = buildFinancialReportCsv(headers, rows);
    downloadCsvFile(`rovvela-analytics-${toISODate(new Date())}.csv`, csv);
    toast.success("Фінансовий звіт CSV завантажено");
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
            {t("admin.home.eyebrow")}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            {t("admin.home.title")}
          </h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            {t("admin.home.summary", {
              rate: app.settings.commissionPct,
              days: app.settings.commissionDueDays ?? 14,
              users: app.users.length,
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canCommissionsFinance && (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={runningAuto}
                onClick={handleRunAutomation}
                className="h-10 rounded-xl bg-white"
              >
                <RefreshCw className={cn("size-4", runningAuto && "animate-spin")} />
                {t("admin.home.checkOverdue")}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleExportCsv}
                className="h-10 rounded-xl bg-white"
              >
                <Download className="size-4" /> {t("common.exportCsv")}
              </Button>
            </>
          )}
          {(canCommissionsFinance || canBankingRequisites) && (
            <Button asChild className="h-10 rounded-xl bg-slate-950 px-4 text-white hover:bg-slate-800">
              <Link to="/control/commissions">
                {canCommissionsFinance
                  ? t("admin.home.commissionsAndDebts")
                  : "Банківські реквізити"}{" "}
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Actionable Attention Strip (only when real issues exist & viewer has access) */}
      {((canUsersListings && pendingModeration.length > 0) ||
        ((canUsersListings || canCommissionsFinance) && metrics.disputedBookingsCount > 0) ||
        (canCommissionsFinance && metrics.totalOverdue > 0)) && (
        <div className="grid gap-3 md:grid-cols-3">
          {canUsersListings && pendingModeration.length > 0 && (
            <Link
              to="/control/moderation"
              className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-sm text-amber-950 transition-colors hover:bg-amber-100/80"
            >
              <span className="font-medium">
                На модерації: <strong className="tabular-nums">{pendingModeration.length}</strong>
              </span>
              <ArrowRight className="size-4 shrink-0" />
            </Link>
          )}
          {(canUsersListings || canCommissionsFinance) && metrics.disputedBookingsCount > 0 && (
            <Link
              to="/control/bookings"
              className="flex items-center justify-between rounded-2xl border border-red-200 bg-red-50/90 px-4 py-3 text-sm text-red-950 transition-colors hover:bg-red-100/80"
            >
              <span className="font-medium">
                Спори / перевірка:{" "}
                <strong className="tabular-nums">{metrics.disputedBookingsCount}</strong>
              </span>
              <ArrowRight className="size-4 shrink-0" />
            </Link>
          )}
          {canCommissionsFinance && metrics.totalOverdue > 0 && (
            <Link
              to="/control/commissions"
              className="flex items-center justify-between rounded-2xl border border-red-200 bg-red-50/90 px-4 py-3 text-sm text-red-950 transition-colors hover:bg-red-100/80"
            >
              <span className="font-medium">
                Прострочений борг:{" "}
                <strong className="tabular-nums">{money(metrics.totalOverdue)}</strong>
              </span>
              <ArrowRight className="size-4 shrink-0" />
            </Link>
          )}
        </div>
      )}

      {/* Executive Financial & Operational KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {[
          ...(canCommissionsFinance
            ? [
                {
                  label: "Оборот проживань",
                  value: money(metrics.completedStaysTurnover),
                  sub: `Бронювань: ${liveBookings.length}`,
                  tone: "text-slate-950",
                },
                {
                  label: "Нараховано комісії",
                  value: money(metrics.totalAccrued),
                  sub: `Базова ставка ${app.settings.commissionPct}%`,
                  tone: "text-slate-950",
                },
                {
                  label: "Отримано комісії",
                  value: money(metrics.totalReceived),
                  sub: `Платежів: ${metrics.receiptsCount}`,
                  tone: "text-emerald-700",
                },
                {
                  label: "Борг по комісіях",
                  value: money(metrics.totalDebt),
                  sub:
                    metrics.totalOverdue > 0
                      ? `Прострочено: ${money(metrics.totalOverdue)}`
                      : `Боржників: ${metrics.hostsWithDebtCount}`,
                  tone: metrics.totalOverdue > 0 ? "text-red-700" : "text-amber-700",
                },
              ]
            : []),
          ...(canUsersListings
            ? [
                {
                  label: "Об'єкти в каталозі",
                  value: String(publishedListings.length),
                  sub: `На модерації: ${pendingModeration.length}`,
                  tone: "text-slate-950",
                },
                {
                  label: "Спори / перевірка",
                  value: String(metrics.disputedBookingsCount),
                  sub: `Акаунтів: ${app.users.length}`,
                  tone: metrics.disputedBookingsCount > 0 ? "text-red-700" : "text-slate-950",
                },
              ]
            : []),
        ].map((k) => (
          <div
            key={k.label}
            className="rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs backdrop-blur-sm"
          >
            <p className="text-xs font-medium text-slate-500">{k.label}</p>
            <p className={cn("mt-2 font-display text-2xl font-bold tabular-nums", k.tone)}>
              {k.value}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">{k.sub}</p>
          </div>
        ))}
      </div>

      {!canCommissionsFinance && !canUsersListings && (
        <div className="rounded-3xl border border-slate-200/80 bg-white/85 p-6 text-sm text-slate-600 shadow-xs">
          <p className="font-semibold text-slate-950">Ваш рівень доступу до панелі</p>
          <p className="mt-1">
            Доступні розділи відображаються у меню ліворуч.{" "}
            {canBankingRequisites
              ? "Ви можете керувати банківськими картками та платіжними реквізитами у розділі «Фінанси і система»."
              : canSiteSettings
                ? "Ви можете керувати налаштуваннями сайту та документами у розділі «Фінанси і система»."
                : "Ви можете змінити пароль свого облікового запису у розділі «Безпека та пароль»."}
          </p>
        </div>
      )}

      {/* Charts + Host Financial Leaderboard */}
      {canCommissionsFinance && (
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-950">
                Фінансова динаміка по місяцях
              </h2>
              <p className="text-xs text-slate-500">
                Реальний оборот, нарахована та отримана комісія (UAH)
              </p>
            </div>
          </div>

          {monthlySeries.length === 0 ? (
            <div className="flex h-56 items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 text-center text-sm text-slate-500">
              Графік з&apos;явиться після перших завершених проживань і нарахувань комісії.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlySeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748B" }} />
                  <YAxis tick={{ fontSize: 12, fill: "#64748B" }} width={56} />
                  <Tooltip
                    formatter={(val: unknown) => money(Number(val) || 0)}
                    contentStyle={{
                      borderRadius: 12,
                      borderColor: "#E2E8F0",
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="turnover" name="Оборот" fill="#0F172A" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="accrued" name="Нараховано комісії" fill="#0F4C45" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="received" name="Отримано" fill="#10B981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-950">
                Власники: комісії та заборгованість
              </h2>
              <p className="text-xs text-slate-500">
                Індивідуальні ставки та поточний баланс розрахунків
              </p>
            </div>
            <Link
              to="/control/commissions"
              className="text-xs font-semibold text-[#0F4C45] hover:underline"
            >
              Налаштувати ставки
            </Link>
          </div>

          {hostFinancialSummary.length === 0 ? (
            <div className="flex h-56 items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 text-sm text-slate-500">
              Зареєстрованих власників поки немає.
            </div>
          ) : (
            <div className="divide-y divide-slate-200/70">
              {hostFinancialSummary.map(({ host, summary, listingsCount }) => {
                const effPct =
                  typeof host.commissionOverridePct === "number"
                    ? host.commissionOverridePct
                    : app.settings.commissionPct;
                return (
                  <div
                    key={host.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-semibold text-slate-950">{host.name}</p>
                        {host.newBookingsRestricted && (
                          <span className="text-[11px] font-semibold text-red-700">
                            Обмежено
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 tabular-nums">
                        Об&apos;єктів: {listingsCount} · Ставка:{" "}
                        <strong className="text-slate-700">
                          {effPct}%{typeof host.commissionOverridePct === "number" ? " (інд.)" : ""}
                        </strong>{" "}
                        · Оборот: {money(summary.completedStayTurnover)}
                      </p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p
                        className={cn(
                          "text-sm font-semibold",
                          summary.overdueDebt > 0
                            ? "text-red-700"
                            : summary.currentDebt > 0
                              ? "text-amber-700"
                              : "text-emerald-700",
                        )}
                      >
                        {summary.currentDebt > 0 ? `Борг ${money(summary.currentDebt)}` : "Без боргу"}
                      </p>
                      {summary.overdueDebt > 0 && (
                        <p className="text-[11px] font-medium text-red-600">
                          Прострочено: {money(summary.overdueDebt)}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
      )}

      {/* Recent Bookings */}
      {(canUsersListings || canCommissionsFinance) && (
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-slate-950">Останні бронювання</h2>
          <Link to="/control/bookings" className="text-sm font-medium text-[#0F4C45] hover:underline">
            Усі бронювання
          </Link>
        </div>

        {recentBookings.length === 0 ? (
          <div className="glass-sheet rounded-3xl p-8 text-center text-sm text-slate-600">
            Бронювань поки немає.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-3xl border border-white/80 bg-white/85 shadow-xs">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200/80 text-xs text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">ID</th>
                  <th className="px-5 py-3 font-medium">Об&apos;єкт і гість</th>
                  <th className="px-5 py-3 font-medium">Дати</th>
                  <th className="px-5 py-3 font-medium">Сума</th>
                  {canCommissionsFinance && (
                    <th className="px-5 py-3 font-medium">Комісія</th>
                  )}
                  <th className="px-5 py-3 font-medium">Статус</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 tabular-nums">
                {recentBookings.map((b) => {
                  const listing = app.listings.find((l) => l.id === b.listingId);
                  const guest = app.users.find(
                    (u) => u.id === b.travelerId || (b.travelerUid && u.uid === b.travelerUid),
                  );
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-mono text-xs text-slate-600">{b.id}</td>
                      <td className="px-5 py-3">
                        <p className="font-medium text-slate-950">{listing?.title ?? "Об'єкт"}</p>
                        <p className="text-xs text-slate-500">{guest?.name ?? "Гість"}</p>
                      </td>
                      <td className="px-5 py-3 text-slate-600">{fmtRange(b.from, b.to)}</td>
                      <td className="px-5 py-3 font-semibold text-slate-950">{money(b.total)}</td>
                      {canCommissionsFinance && (
                        <td className="px-5 py-3 text-slate-700">
                          {money(b.commission)}{" "}
                          <span className="text-xs text-slate-500">
                            ({b.commissionPct ?? app.settings.commissionPct}%)
                          </span>
                        </td>
                      )}
                      <td className="px-5 py-3">
                        <BookingStatusLabel status={b.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      )}
    </div>
  );
}

type UserRoleFilter = "all" | "host" | "traveler" | "admin" | "debtors" | "blocked";

function AdminPeopleConsole({ initialFilter }: { initialFilter: UserRoleFilter }) {
  const app = useApp();
  const session = useAuthSession();
  const me = currentUser(app);
  const viewerIsPrimaryAdmin = isCurrentUserPrimaryAdmin(app, session);
  const canUsersListings = currentAdminHasPermission("usersListings", app, session);
  const canCommissionsFinance = currentAdminHasPermission("commissionsFinance", app, session);

  const [filter, setFilter] = useState<UserRoleFilter>(initialFilter);
  const [query, setQuery] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmAdminRole, setConfirmAdminRole] = useState<{
    userId: string;
    makeAdmin: boolean;
  } | null>(null);
  const [adminActionBusyId, setAdminActionBusyId] = useState<string | null>(null);

  // Appoint administrator by email with granular permissions (Primary Admin only)
  const [appointEmail, setAppointEmail] = useState("");
  const [appointPerms, setAppointPerms] = useState<AdminPermissions>({
    ...FULL_ADMIN_PERMISSIONS,
  });
  const [appointBusy, setAppointBusy] = useState(false);

  // Inline granular permissions editor for existing appointed admins (Primary Admin only)
  const [editingPermsUserId, setEditingPermsUserId] = useState<string | null>(null);
  const [editingPermsDraft, setEditingPermsDraft] = useState<AdminPermissions>({
    ...FULL_ADMIN_PERMISSIONS,
  });

  // Inline commission editor state
  const [editingRateUserId, setEditingRateUserId] = useState<string | null>(null);
  const [rateDraft, setRateDraft] = useState("");
  const [rateReason, setRateReason] = useState("");

  // Inline restriction reason state
  const [restrictingUserId, setRestrictingUserId] = useState<string | null>(null);
  const [restrictReason, setRestrictReason] = useState("");

  const hostDebtByUserId = useMemo(() => {
    const map = new Map<string, { debt: number; overdue: number; listings: number }>();
    const liveEntries = (app.commissionEntries ?? []).filter((e) => !e.isTest);
    const liveListings = app.listings.filter((l) => !isListingDeleted(l) && !l.isTest);
    for (const u of app.users) {
      const entries = liveEntries.filter(
        (e) => e.hostId === u.id || (u.uid && e.hostUid === u.uid),
      );
      const bookings = app.bookings.filter(
        (b) => !b.isTest && (b.hostId === u.id || (u.uid && b.hostUid === u.uid)),
      );
      const summary = calcHostCommissionSummary(bookings, entries);
      const listings = liveListings.filter(
        (l) => l.hostId === u.id || (u.uid && l.hostUid === u.uid),
      ).length;
      map.set(u.id, { debt: summary.currentDebt, overdue: summary.overdueDebt, listings });
    }
    return map;
  }, [app.users, app.commissionEntries, app.bookings, app.listings]);

  const filtered = useMemo(() => {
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
  }, [app.users, filter, query, hostDebtByUserId]);

  const handleToggleBlock = (u: User) => {
    const nextStatus = u.status === "blocked" ? "active" : "blocked";
    try {
      setUserStatus(
        u.id,
        nextStatus,
        nextStatus === "blocked"
          ? "Заблоковано адміністратором"
          : "Розблоковано адміністратором",
      );
      toast.success(
        nextStatus === "blocked" ? "Користувача заблоковано" : "Користувача розблоковано",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося змінити статус");
    }
  };

  const handleSaveHostRate = (u: User) => {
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
      toast.success(
        pct === null
          ? `Для ${u.name} відновлено глобальну ставку (${app.settings.commissionPct}%)`
          : `Для ${u.name} встановлено індивідуальну комісію ${pct}%`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося зберегти комісію");
    }
  };

  const handleResetHostRate = (u: User) => {
    try {
      setHostCommissionOverride(u.id, null, "Скинуто до глобальної ставки платформи");
      setEditingRateUserId(null);
      toast.success(`Ставку для ${u.name} скинуто до глобальної (${app.settings.commissionPct}%)`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося скинути ставку");
    }
  };

  const handleToggleRestriction = (u: User, restrict: boolean, reasonText = "") => {
    try {
      setHostBookingRestriction(u.id, restrict, reasonText);
      setRestrictingUserId(null);
      setRestrictReason("");
      toast.success(
        restrict
          ? `Обмежено нові бронювання для ${u.name} (існуючі збережено)`
          : `Відновлено прийом нових бронювань для ${u.name}`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося змінити обмеження");
    }
  };

  const handleDelete = async (u: User) => {
    try {
      await adminDeleteUser(u.id, "Видалення акаунту адміністратором");
      setConfirmDeleteId(null);
      toast.success("Користувача видалено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося видалити користувача");
    }
  };

  const handleSetAdminRole = async (u: User, makeAdmin: boolean) => {
    setAdminActionBusyId(u.id);
    try {
      await setUserAdminRole(u.id, makeAdmin);
      setConfirmAdminRole(null);
      toast.success(
        makeAdmin
          ? `${u.name} призначено адміністратором ROVVELA`
          : `З ${u.name} знято роль адміністратора`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : makeAdmin
            ? "Не вдалося призначити адміністратора"
            : "Не вдалося зняти роль адміністратора",
      );
    } finally {
      setAdminActionBusyId(null);
    }
  };

  const handleAppointByEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = appointEmail.trim().toLowerCase();
    if (!cleaned || !cleaned.includes("@")) {
      toast.error("Вкажіть коректний email зареєстрованого користувача");
      return;
    }
    setAppointBusy(true);
    try {
      const updated = await appointAdminByEmail(cleaned, appointPerms);
      setAppointEmail("");
      toast.success(
        `${updated.name} (${updated.email}) призначено адміністратором із обраними правами доступу`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося призначити адміністратора");
    } finally {
      setAppointBusy(false);
    }
  };

  const handleSaveAdminPermissions = async (u: User) => {
    setAdminActionBusyId(u.id);
    try {
      await updateAdminPermissions(u.id, editingPermsDraft);
      setEditingPermsUserId(null);
      toast.success(`Права доступу адміністратора ${u.name} оновлено`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося оновити права адміністратора");
    } finally {
      setAdminActionBusyId(null);
    }
  };

  if (!canUsersListings && !viewerIsPrimaryAdmin) {
    return (
      <AdminPermissionDenied
        sectionName="Користувачі"
        permissionLabel="Керування користувачами та оголошеннями"
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
          Користувачі
        </h1>
        <p className="mt-1 text-sm text-slate-600 tabular-nums">
          Усього акаунтів: {app.users.length}
          {canCommissionsFinance ? ` · Глобальна комісія: ${app.settings.commissionPct}%` : ""}
        </p>
      </div>

      {/* Primary Admin: Appoint Administrator by Email with Individual Section Permissions */}
      {viewerIsPrimaryAdmin && (
        <form
          onSubmit={(e) => void handleAppointByEmail(e)}
          data-testid="appoint-admin-by-email-card"
          className="space-y-4 rounded-3xl border border-amber-200/80 bg-white/90 p-5 shadow-xs"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-slate-950">
                <MailPlus className="size-4 text-[#0F4C45]" />
                Призначити адміністратора за email та налаштувати права
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Вкажіть email зареєстрованого користувача та оберіть розділи, до яких він отримає
                доступ. Права можна змінити або повністю обмежити у будь-який момент.
              </p>
            </div>
            <div className="flex shrink-0 gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                data-testid="appoint-perm-select-all"
                onClick={() => setAppointPerms({ ...FULL_ADMIN_PERMISSIONS })}
                className="h-8 rounded-lg bg-white text-xs"
              >
                Усі права
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                data-testid="appoint-perm-clear-all"
                onClick={() => setAppointPerms({ ...NONE_ADMIN_PERMISSIONS })}
                className="h-8 rounded-lg bg-white text-xs"
              >
                Закрити всі
              </Button>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {ADMIN_PERMISSION_META.map((meta) => {
              const key = meta.key;
              const checked = appointPerms[key];
              return (
                <label
                  key={key}
                  className={cn(
                    "flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3 text-xs transition-colors",
                    checked
                      ? "border-[#0F4C45]/35 bg-emerald-50/50"
                      : "border-slate-200 bg-slate-50/70",
                  )}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    data-testid={`appoint-perm-${key}`}
                    onChange={(e) =>
                      setAppointPerms((prev) => ({
                        ...prev,
                        [key]: e.target.checked,
                      }))
                    }
                    className="mt-0.5 size-4 shrink-0 accent-[#0F4C45]"
                  />
                  <span className="min-w-0">
                    <span className="block font-semibold text-slate-900">{meta.label}</span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-slate-600">
                      {meta.description}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              type="email"
              value={appointEmail}
              onChange={(e) => setAppointEmail(e.target.value)}
              placeholder="Email зареєстрованого користувача (напр. manager@example.com)"
              data-testid="appoint-admin-email-input"
              className="h-10 flex-1 rounded-xl bg-white"
            />
            <Button
              type="submit"
              disabled={appointBusy}
              data-testid="appoint-admin-submit-btn"
              className="h-10 shrink-0 rounded-xl bg-[#0F4C45] px-5 text-white hover:bg-[#0B3B35]"
            >
              <UserCheck className="size-4" />{" "}
              {appointBusy ? "Збереження…" : "Призначити адміністратором"}
            </Button>
          </div>
        </form>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex flex-wrap rounded-xl border border-slate-200/80 bg-white/80 p-1">
          {(
            [
              { id: "all", label: "Усі" },
              { id: "host", label: "Власники" },
              { id: "traveler", label: "Мандрівники" },
              { id: "admin", label: "Адміни" },
              ...(canCommissionsFinance ? [{ id: "debtors", label: "З боргом" }] : []),
              { id: "blocked", label: "Заблоковані" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={cn(
                "min-h-[36px] rounded-lg px-3.5 text-sm font-medium transition-colors",
                filter === t.id ? "bg-slate-950 text-white" : "text-slate-600 hover:text-slate-950",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Пошук за ім'ям, email або телефоном…"
          className="h-10 rounded-xl bg-white sm:w-72"
        />
      </div>

      {filter === "admin" && (
        <div
          data-testid="admin-hierarchy-banner"
          className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white/85 px-4 py-3.5 text-sm text-slate-700 shadow-xs"
        >
          {viewerIsPrimaryAdmin ? (
            <Crown className="mt-0.5 size-4 shrink-0 text-amber-600" />
          ) : (
            <Lock className="mt-0.5 size-4 shrink-0 text-slate-500" />
          )}
          <p>
            {viewerIsPrimaryAdmin
              ? "Ви увійшли як головний адміністратор. Ви можете призначати адміністраторів за email, індивідуально відкривати чи закривати доступ до розділів, знімати роль адміністратора, блокувати або видаляти призначених адміністраторів."
              : "Призначення нових адміністраторів, зміна індивідуальних прав доступу, зняття ролей та керування іншими адміністраторами доступні лише головному адміністратору."}
          </p>
        </div>
      )}

      <div className="divide-y divide-slate-200/70 overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">Користувачів не знайдено.</div>
        ) : (
          filtered.map((u) => {
            const isSelf = me?.id === u.id || (me?.uid && u.uid === me.uid);
            const targetIsPrimaryAdmin = isProtectedPrimaryAdminTarget(u);
            const targetIsAdmin = u.role === "admin";
            const canManageTarget =
              !isSelf && !targetIsPrimaryAdmin && (!targetIsAdmin || viewerIsPrimaryAdmin);
            const canManageHostSettings =
              !targetIsPrimaryAdmin && (!targetIsAdmin || viewerIsPrimaryAdmin);
            const isHostCapable = u.role === "host" || Boolean(u.canHost);
            const fin = hostDebtByUserId.get(u.id);
            const hasOverride = typeof u.commissionOverridePct === "number";
            const effPct = hasOverride ? u.commissionOverridePct! : app.settings.commissionPct;
            const confirmingAdminGrant =
              confirmAdminRole?.userId === u.id && confirmAdminRole.makeAdmin === true;
            const confirmingAdminRevoke =
              confirmAdminRole?.userId === u.id && confirmAdminRole.makeAdmin === false;
            const adminBusy = adminActionBusyId === u.id;

            return (
              <div key={u.id} data-testid={`user-row-${u.id}`} className="space-y-3 p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-base font-semibold text-slate-950">
                        {u.name}
                      </p>
                      {targetIsPrimaryAdmin ? (
                        <span
                          data-testid={`primary-admin-badge-${u.id}`}
                          className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900"
                        >
                          <Crown className="size-3" /> Головний адмін
                        </span>
                      ) : targetIsAdmin ? (
                        <span
                          data-testid={`admin-role-badge-${u.id}`}
                          className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-0.5 text-xs font-semibold text-white"
                        >
                          <ShieldCheck className="size-3" /> Адмін
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-slate-500">
                          {isHostCapable ? "Власник" : "Мандрівник"}
                        </span>
                      )}
                      {u.status === "blocked" && (
                        <span className="text-xs font-semibold text-red-700">· Заблоковано</span>
                      )}
                      {u.newBookingsRestricted && (
                        <span className="text-xs font-semibold text-amber-700">
                          · Нові бронювання обмежено
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-600">
                      {u.email}
                      {u.phone ? ` · ${u.phone}` : ""}
                      {u.city ? ` · ${u.city}` : ""}
                    </p>
                    {isHostCapable && (
                      <p className="text-xs text-slate-500 tabular-nums">
                        Об&apos;єктів: {fin?.listings ?? 0} · Комісія:{" "}
                        <strong className={hasOverride ? "text-[#0F4C45]" : "text-slate-800"}>
                          {effPct}% {hasOverride ? "(індивідуальна)" : "(глобальна)"}
                        </strong>
                        {fin && fin.debt > 0 && (
                          <>
                            {" "}
                            ·{" "}
                            <span
                              className={cn(
                                "font-semibold",
                                fin.overdue > 0 ? "text-red-700" : "text-amber-700",
                              )}
                            >
                              Борг: {money(fin.debt)}
                              {fin.overdue > 0 ? ` (прострочено ${money(fin.overdue)})` : ""}
                            </span>
                          </>
                        )}
                      </p>
                    )}
                    {targetIsAdmin && !targetIsPrimaryAdmin && (
                      <div
                        data-testid={`admin-perm-summary-${u.id}`}
                        className="mt-1.5 flex flex-wrap gap-1.5"
                      >
                        {(() => {
                          const effPerms = normalizeAdminPermissions(u.adminPermissions);
                          return ADMIN_PERMISSION_META.map((meta) => {
                            const allowed = effPerms[meta.key];
                            return (
                              <span
                                key={meta.key}
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium",
                                  allowed
                                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                                    : "border-slate-200 bg-slate-100 text-slate-400 line-through",
                                )}
                              >
                                {meta.shortLabel}
                              </span>
                            );
                          });
                        })()}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                    {isHostCapable && canManageHostSettings && (
                      <>
                        {canCommissionsFinance && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              if (editingRateUserId === u.id) {
                                setEditingRateUserId(null);
                              } else {
                                setEditingRateUserId(u.id);
                                setRateDraft(
                                  hasOverride ? String(u.commissionOverridePct) : String(effPct),
                                );
                                setRateReason("");
                              }
                            }}
                            className="h-9 rounded-xl bg-white"
                          >
                            <Percent className="size-3.5" /> Комісія ({effPct}%)
                          </Button>
                        )}

                        {(canUsersListings || canCommissionsFinance) &&
                          (u.newBookingsRestricted ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => handleToggleRestriction(u, false)}
                              className="h-9 rounded-xl border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50"
                            >
                              <ShieldCheck className="size-3.5" /> Зняти обмеження
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setRestrictingUserId(restrictingUserId === u.id ? null : u.id);
                                setRestrictReason(
                                  "Обмеження нових бронювань через заборгованість по комісії",
                                );
                              }}
                              className="h-9 rounded-xl border-amber-200 bg-white text-amber-800 hover:bg-amber-50"
                            >
                              <ShieldAlert className="size-3.5" /> Обмежити
                            </Button>
                          ))}
                      </>
                    )}

                    {/* Primary Admin exclusive controls: appoint, edit granular permissions, or revoke */}
                    {viewerIsPrimaryAdmin && !isSelf && !targetIsPrimaryAdmin && (
                      <>
                        {!targetIsAdmin && u.status === "active" && (
                          confirmingAdminGrant ? (
                            <div className="flex items-center gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                disabled={adminBusy}
                                data-testid={`confirm-grant-admin-btn-${u.id}`}
                                onClick={() => void handleSetAdminRole(u, true)}
                                className="h-9 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                              >
                                Підтвердити адміна
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => setConfirmAdminRole(null)}
                                className="h-9 rounded-xl"
                              >
                                Ні
                              </Button>
                            </div>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              data-testid={`grant-admin-btn-${u.id}`}
                              onClick={() =>
                                setConfirmAdminRole({ userId: u.id, makeAdmin: true })
                              }
                              className="h-9 rounded-xl border-[#0F4C45]/30 bg-white text-[#0F4C45] hover:bg-[#0F4C45]/5"
                            >
                              <UserCheck className="size-3.5" /> Призначити адміном
                            </Button>
                          )
                        )}

                        {targetIsAdmin && (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              data-testid={`edit-admin-perms-btn-${u.id}`}
                              onClick={() => {
                                if (editingPermsUserId === u.id) {
                                  setEditingPermsUserId(null);
                                } else {
                                  setEditingPermsUserId(u.id);
                                  setEditingPermsDraft(normalizeAdminPermissions(u.adminPermissions));
                                }
                              }}
                              className="h-9 rounded-xl border-slate-300 bg-white text-slate-900 hover:bg-slate-50"
                            >
                              <SlidersHorizontal className="size-3.5" /> Права доступу
                            </Button>

                            {confirmingAdminRevoke ? (
                              <div className="flex items-center gap-1.5">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="destructive"
                                  disabled={adminBusy}
                                  data-testid={`confirm-revoke-admin-btn-${u.id}`}
                                  onClick={() => void handleSetAdminRole(u, false)}
                                  className="h-9 rounded-xl"
                                >
                                  Зняти роль
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setConfirmAdminRole(null)}
                                  className="h-9 rounded-xl"
                                >
                                  Ні
                                </Button>
                              </div>
                            ) : (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                data-testid={`revoke-admin-btn-${u.id}`}
                                onClick={() =>
                                  setConfirmAdminRole({ userId: u.id, makeAdmin: false })
                                }
                                className="h-9 rounded-xl border-amber-300 bg-white text-amber-900 hover:bg-amber-50"
                              >
                                <UserMinus className="size-3.5" /> Зняти адміна
                              </Button>
                            )}
                          </>
                        )}
                      </>
                    )}

                    {canManageTarget ? (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          data-testid={`toggle-block-btn-${u.id}`}
                          onClick={() => handleToggleBlock(u)}
                          className="h-9 rounded-xl bg-white"
                        >
                          {u.status === "blocked" ? (
                            <>
                              <CheckCircle2 className="size-4" /> Розблокувати
                            </>
                          ) : (
                            <>
                              <Ban className="size-4" /> Блокувати
                            </>
                          )}
                        </Button>

                        {confirmDeleteId === u.id ? (
                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              data-testid={`confirm-delete-user-btn-${u.id}`}
                              onClick={() => void handleDelete(u)}
                              className="h-9 rounded-xl"
                            >
                              Видалити
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setConfirmDeleteId(null)}
                              className="h-9 rounded-xl"
                            >
                              Ні
                            </Button>
                          </div>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            data-testid={`delete-user-btn-${u.id}`}
                            onClick={() => setConfirmDeleteId(u.id)}
                            className="h-9 rounded-xl text-red-700 hover:bg-red-50"
                            aria-label="Видалити користувача"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        )}
                      </>
                    ) : (
                      !isSelf &&
                      (targetIsPrimaryAdmin || targetIsAdmin) && (
                        <span
                          data-testid={`protected-admin-label-${u.id}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-500"
                        >
                          <Lock className="size-3.5" />
                          {targetIsPrimaryAdmin
                            ? "Захищений акаунт власника"
                            : "Керує головний адмін"}
                        </span>
                      )
                    )}
                  </div>
                </div>

                {/* Inline Granular Admin Permissions Editor (Primary Admin Only) */}
                {viewerIsPrimaryAdmin &&
                  targetIsAdmin &&
                  !targetIsPrimaryAdmin &&
                  editingPermsUserId === u.id && (
                    <div
                      data-testid={`admin-perms-editor-${u.id}`}
                      className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/95 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-slate-900">
                            Індивідуальні права доступу для {u.name}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Вимкнені розділи блокуються на рівні інтерфейсу, серверного API та бази
                            даних.
                          </p>
                        </div>
                        <div className="flex gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            data-testid={`admin-perm-all-${u.id}`}
                            onClick={() => setEditingPermsDraft({ ...FULL_ADMIN_PERMISSIONS })}
                            className="h-8 rounded-lg bg-white text-xs"
                          >
                            Усі права
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            data-testid={`admin-perm-none-${u.id}`}
                            onClick={() => setEditingPermsDraft({ ...NONE_ADMIN_PERMISSIONS })}
                            className="h-8 rounded-lg bg-white text-xs"
                          >
                            Закрити всі
                          </Button>
                        </div>
                      </div>

                      <div className="grid gap-2 sm:grid-cols-2">
                        {ADMIN_PERMISSION_META.map((meta) => {
                          const key = meta.key;
                          const checked = editingPermsDraft[key];
                          return (
                            <label
                              key={key}
                              className={cn(
                                "flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 text-xs transition-colors",
                                checked
                                  ? "border-[#0F4C45]/35 bg-white"
                                  : "border-slate-200 bg-slate-100/80",
                              )}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                data-testid={`admin-perm-${u.id}-${key}`}
                                onChange={(e) =>
                                  setEditingPermsDraft((prev) => ({
                                    ...prev,
                                    [key]: e.target.checked,
                                  }))
                                }
                                className="mt-0.5 size-4 shrink-0 accent-[#0F4C45]"
                              />
                              <span className="min-w-0">
                                <span className="block font-semibold text-slate-900">
                                  {meta.label}
                                </span>
                                <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">
                                  {meta.description}
                                </span>
                              </span>
                            </label>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={adminBusy}
                          data-testid={`save-admin-perms-btn-${u.id}`}
                          onClick={() => void handleSaveAdminPermissions(u)}
                          className="h-9 rounded-lg bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35]"
                        >
                          Зберегти права
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditingPermsUserId(null)}
                          className="h-9 rounded-lg"
                        >
                          Скасувати
                        </Button>
                      </div>
                    </div>
                  )}

                {/* Inline Individual Commission Override Editor */}
                {editingRateUserId === u.id && (
                  <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50/90 p-3.5 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
                        Ставка (%):
                      </span>
                      <Input
                        type="number"
                        min={0}
                        max={50}
                        step={0.5}
                        value={rateDraft}
                        onChange={(e) => setRateDraft(e.target.value)}
                        className="h-9 w-24 rounded-lg bg-white tabular-nums"
                      />
                    </div>
                    <Input
                      value={rateReason}
                      onChange={(e) => setRateReason(e.target.value)}
                      placeholder="Причина або індивідуальна умова (необов'язково)"
                      className="h-9 flex-1 rounded-lg bg-white"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleSaveHostRate(u)}
                        className="h-9 rounded-lg bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                      >
                        Зберегти
                      </Button>
                      {hasOverride && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleResetHostRate(u)}
                          className="h-9 rounded-lg bg-white"
                        >
                          <RotateCcw className="size-3.5" /> Глобальна
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingRateUserId(null)}
                        className="h-9 rounded-lg"
                      >
                        Скасувати
                      </Button>
                    </div>
                  </div>
                )}

                {/* Inline New Bookings Restriction Confirmation */}
                {restrictingUserId === u.id && (
                  <div className="flex flex-col gap-2 rounded-2xl border border-amber-200 bg-amber-50/80 p-3.5 sm:flex-row sm:items-center">
                    <AlertTriangle className="size-4 shrink-0 text-amber-700" />
                    <Input
                      value={restrictReason}
                      onChange={(e) => setRestrictReason(e.target.value)}
                      placeholder="Причина обмеження нових бронювань"
                      className="h-9 flex-1 rounded-lg bg-white"
                    />
                    <div className="flex gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleToggleRestriction(u, true, restrictReason)}
                        className="h-9 rounded-lg bg-amber-700 text-white hover:bg-amber-800"
                      >
                        Підтвердити обмеження
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setRestrictingUserId(null)}
                        className="h-9 rounded-lg"
                      >
                        Скасувати
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export function AdminUsersPage() {
  return <AdminPeopleConsole initialFilter="all" />;
}
export function AdminHostsPage() {
  return <AdminPeopleConsole initialFilter="host" />;
}
export function AdminTravelersPage() {
  return <AdminPeopleConsole initialFilter="traveler" />;
}
