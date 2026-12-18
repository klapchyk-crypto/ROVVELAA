import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  Eye,
  Home,
  Percent,
  Shield,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  CabinetHeader,
  ConfirmModal,
  EmptyState,
  Field,
  FilterTabs,
  KpiRow,
  Panel,
  SearchBox,
  StatusLabel,
  UserAvatar,
  fieldInputClass,
  type ConfirmRequest,
} from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { CATEGORIES, ROLE_LABELS } from "@/modules/shared/catalog";
import { fmtDate, money } from "@/modules/shared/format";
import { calcControlCommissionMetrics } from "@/modules/shared/pricing";
import { isListingDeleted } from "@/modules/shared/rules";
import {
  adminDeleteUser,
  currentUser,
  setHostBookingRestriction,
  setHostCommissionOverride,
  setUserStatus,
  setUserTester,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";
import type { Role, User } from "@/modules/shared/types";

const MONTHS_UK = [
  "Січ",
  "Лют",
  "Бер",
  "Кві",
  "Тра",
  "Чер",
  "Лип",
  "Сер",
  "Вер",
  "Жов",
  "Лис",
  "Гру",
];

function buildRecentMonths(count = 6): { key: string; label: string }[] {
  const nowDate = new Date();
  const list: { key: string; label: string }[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(nowDate.getFullYear(), nowDate.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    list.push({ key, label: `${MONTHS_UK[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}` });
  }
  return list;
}

export function AdminAnalyticsPage() {
  const app = useApp();

  const liveListings = useMemo(
    () => app.listings.filter((l) => !l.isDemo && !isListingDeleted(l)),
    [app.listings],
  );
  const liveBookings = useMemo(() => app.bookings.filter((b) => !b.isTest), [app.bookings]);

  const metrics = useMemo(
    () =>
      calcControlCommissionMetrics(
        liveBookings,
        app.commissionEntries ?? [],
        app.commissionPayments ?? [],
      ),
    [liveBookings, app.commissionEntries, app.commissionPayments],
  );

  const moderationCount = liveListings.filter(
    (l) => l.status === "pending" || l.status === "moderation" || l.status === "needs_fixes",
  ).length;
  const openTickets = app.tickets.filter((t) => t.status !== "resolved").length;
  const flaggedReviews = app.reviews.filter((r) => r.status === "flagged").length;

  const byCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const l of liveListings) {
      counts.set(l.category, (counts.get(l.category) ?? 0) + 1);
    }
    return CATEGORIES.map((c) => ({
      id: c.id,
      label: c.plural,
      count: counts.get(c.id) ?? 0,
    }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [liveListings]);

  const maxCat = Math.max(1, ...byCategory.map((c) => c.count));

  const bookingStatuses = useMemo(() => {
    const active = liveBookings.filter((b) =>
      ["pending", "awaiting_payment", "confirmed", "checked_in", "awaiting_stay_confirmation"].includes(
        b.status,
      ),
    ).length;
    const completed = liveBookings.filter(
      (b) => b.status === "completed" || b.status === "early_checkout",
    ).length;
    const disputed = liveBookings.filter(
      (b) => b.status === "needs_review" || b.hostPaymentStatus === "disputed",
    ).length;
    const cancelled = liveBookings.filter(
      (b) => b.status === "cancelled" || b.status === "rejected" || b.status === "no_show",
    ).length;
    return [
      { label: "Активні / підтверджені", count: active, barClass: "bg-[#0F4C45]" },
      { label: "Завершені проживання", count: completed, barClass: "bg-emerald-600" },
      { label: "Спірні / на перевірці", count: disputed, barClass: "bg-amber-500" },
      { label: "Скасовані / незаїзди", count: cancelled, barClass: "bg-neutral-400" },
    ];
  }, [liveBookings]);

  const monthlyDynamics = useMemo(() => {
    const months = buildRecentMonths(6);
    const liveEntries = (app.commissionEntries ?? []).filter((e) => !e.isTest);
    return months.map((m) => {
      const users = app.users.filter((u) => (u.joinedAt ?? "").startsWith(m.key)).length;
      const listings = liveListings.filter((l) => (l.createdAt ?? "").startsWith(m.key)).length;
      const bookings = liveBookings.filter((b) => (b.createdAt ?? "").startsWith(m.key));
      const gmv = bookings
        .filter((b) => b.status !== "cancelled" && b.status !== "rejected" && b.status !== "no_show")
        .reduce((sum, b) => sum + (b.actualTotalAmount ?? b.total), 0);
      const commission = liveEntries
        .filter((e) => (e.accruedAt ?? "").startsWith(m.key))
        .reduce((sum, e) => sum + e.commissionAmount, 0);
      return { ...m, users, listings, bookingsCount: bookings.length, gmv, commission };
    });
  }, [app.users, liveListings, liveBookings, app.commissionEntries]);

  const maxMonthlyActivity = Math.max(
    1,
    ...monthlyDynamics.map((m) => m.users + m.listings + m.bookingsCount),
  );

  const hostsCount = app.users.filter((u) => u.role === "host" || u.canHost).length;
  const travelersCount = app.users.filter((u) => u.role === "traveler").length;

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Аналітика платформи"
        subtitle={`Операційні та фінансові показники ROVVELA в реальному часі (прямі оплати + базова комісія ${app.settings.commissionPct}%).`}
      />

      <KpiRow
        items={[
          {
            label: "Оборот підтверджених проживань",
            value: money(metrics.completedStaysTurnover, "UAH"),
            note: `Усього бронювань: ${liveBookings.length}`,
          },
          {
            label: `Нараховано комісії (${app.settings.commissionPct}%)`,
            value: money(metrics.totalAccrued, "UAH"),
            note: `Отримано: ${money(metrics.totalReceived, "UAH")}`,
            tone: "positive",
          },
          {
            label: "Заборгованість власників",
            value: money(metrics.totalDebt, "UAH"),
            note:
              metrics.overdueEntriesCount > 0
                ? `Прострочено: ${metrics.overdueEntriesCount} (${money(metrics.totalOverdue, "UAH")})`
                : `Власників із балансом: ${metrics.hostsWithDebtCount}`,
            tone:
              metrics.totalOverdue > 0 ? "danger" : metrics.totalDebt > 0 ? "warning" : "default",
          },
          {
            label: "Активні об'єкти та користувачі",
            value: liveListings.filter((l) => l.status === "published").length,
            note: `Об'єктів: ${liveListings.length} · Користувачів: ${app.users.length}`,
          },
        ]}
      />

      <Panel
        title="Динаміка платформи (останні 6 місяців)"
        description="Реєстрації, нові об'єкти, бронювання та нараховані комісії на основі реальних записів."
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-xs">
            <thead className="border-b border-neutral-200 text-neutral-500">
              <tr>
                <th className="py-2 pr-4">Місяць</th>
                <th className="px-3 py-2 text-right">Нові акаунти</th>
                <th className="px-3 py-2 text-right">Нові об'єкти</th>
                <th className="px-3 py-2 text-right">Бронювання</th>
                <th className="px-3 py-2 text-right">Оборот (GMV)</th>
                <th className="px-3 py-2 text-right">Комісія</th>
                <th className="w-32 py-2 pl-4">Активність</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {monthlyDynamics.map((m) => {
                const activityScore = m.users + m.listings + m.bookingsCount;
                const widthPct =
                  activityScore > 0 ? Math.max(8, Math.round((activityScore / maxMonthlyActivity) * 100)) : 0;
                return (
                  <tr key={m.key}>
                    <td className="py-2.5 pr-4 font-semibold text-neutral-900">{m.label}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-neutral-700">{m.users}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-neutral-700">
                      {m.listings}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-neutral-700">
                      {m.bookingsCount}
                    </td>
                    <td className="px-3 py-2.5 text-right font-medium tabular-nums text-neutral-900">
                      {money(m.gmv, "UAH")}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-emerald-700">
                      {money(m.commission, "UAH")}
                    </td>
                    <td className="py-2.5 pl-4">
                      <div className="h-2 overflow-hidden rounded-full bg-neutral-100">
                        <div
                          className="h-full rounded-full bg-slate-900 transition-all"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Panel
            title="Операційна черга"
            description="Розділи, що потребують рішення адміністратора"
          >
            <div className="divide-y divide-neutral-100 text-sm">
              <Link
                to="/control/moderation"
                className="flex items-center justify-between py-3 transition-colors hover:text-[#0F4C45]"
              >
                <span>Об'єкти на модерації</span>
                <span className="inline-flex items-center gap-2 font-semibold tabular-nums">
                  {moderationCount} <ArrowRight className="size-3.5 text-neutral-400" />
                </span>
              </Link>
              <Link
                to="/control/complaints"
                className="flex items-center justify-between py-3 transition-colors hover:text-[#0F4C45]"
              >
                <span>Спірні бронювання (потребують перевірки)</span>
                <span className="inline-flex items-center gap-2 font-semibold tabular-nums">
                  {metrics.disputedBookingsCount}{" "}
                  <ArrowRight className="size-3.5 text-neutral-400" />
                </span>
              </Link>
              <Link
                to="/control/commissions"
                className="flex items-center justify-between py-3 transition-colors hover:text-[#0F4C45]"
              >
                <span>Прострочені нарахування комісії</span>
                <span className="inline-flex items-center gap-2 font-semibold tabular-nums">
                  {metrics.overdueEntriesCount}{" "}
                  <ArrowRight className="size-3.5 text-neutral-400" />
                </span>
              </Link>
              <Link
                to="/control/support"
                className="flex items-center justify-between py-3 transition-colors hover:text-[#0F4C45]"
              >
                <span>Відкриті тікети підтримки та скарги на відгуки</span>
                <span className="inline-flex items-center gap-2 font-semibold tabular-nums">
                  {openTickets + flaggedReviews}{" "}
                  <ArrowRight className="size-3.5 text-neutral-400" />
                </span>
              </Link>
            </div>
          </Panel>

          <Panel
            title="Статуси бронювань"
            action={
              <Link
                to="/control/bookings"
                className="text-xs font-semibold text-slate-700 hover:underline"
              >
                Усі бронювання
              </Link>
            }
          >
            {liveBookings.length === 0 ? (
              <p className="text-sm text-neutral-500">Бронювань поки немає.</p>
            ) : (
              <div className="space-y-3">
                {bookingStatuses.map((st) => {
                  const pct = Math.round((st.count / Math.max(1, liveBookings.length)) * 100);
                  return (
                    <div key={st.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-neutral-800">{st.label}</span>
                        <span className="font-semibold text-neutral-950 tabular-nums">
                          {st.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-neutral-100">
                        <div className={`h-full rounded-full ${st.barClass}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>

          <Panel title="Структура каталогу за категоріями">
            {byCategory.length === 0 ? (
              <p className="text-sm text-neutral-500">
                Поки що немає опублікованих об'єктів для побудови розподілу.
              </p>
            ) : (
              <div className="space-y-3">
                {byCategory.map((c) => (
                  <div key={c.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-neutral-800">{c.label}</span>
                      <span className="font-semibold text-neutral-950 tabular-nums">{c.count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-neutral-100">
                      <div
                        className="h-full rounded-full bg-slate-900"
                        style={{ width: `${Math.round((c.count / maxCat) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <Panel
            title="Аудиторія платформи"
            action={
              <Link
                to="/control/users"
                className="text-xs font-semibold text-slate-700 hover:underline"
              >
                Усі користувачі
              </Link>
            }
          >
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                <span className="text-neutral-600">Усього акаунтів</span>
                <span className="font-semibold text-neutral-950 tabular-nums">{app.users.length}</span>
              </div>
              <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                <span className="text-neutral-600">Власники житла</span>
                <span className="font-semibold text-neutral-950 tabular-nums">{hostsCount}</span>
              </div>
              <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                <span className="text-neutral-600">Мандрівники</span>
                <span className="font-semibold text-neutral-950 tabular-nums">{travelersCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-600">Заблоковані акаунти</span>
                <span className="font-semibold text-neutral-950 tabular-nums">
                  {app.users.filter((u) => u.status === "blocked").length}
                </span>
              </div>
            </div>
          </Panel>

          <Panel
            title="Останні дії в журналі"
            action={
              <Link
                to="/control/audit"
                className="text-xs font-semibold text-slate-700 hover:underline"
              >
                Увесь журнал
              </Link>
            }
          >
            {app.audit.length === 0 ? (
              <p className="text-xs text-neutral-500">Записів у журналі поки немає.</p>
            ) : (
              <div className="space-y-3 text-xs">
                {app.audit.slice(0, 6).map((a) => (
                  <div
                    key={a.id}
                    className="border-b border-neutral-100 pb-2.5 last:border-b-0 last:pb-0"
                  >
                    <p className="font-medium text-neutral-900">{a.action}</p>
                    <p className="mt-0.5 text-neutral-500">
                      {a.actor} · {a.target} · {fmtDate(a.at)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}

function UserProfileModal({
  user,
  onClose,
  onBlockToggle,
  onDelete,
}: {
  user: User | null;
  onClose: () => void;
  onBlockToggle?: (u: User) => void;
  onDelete?: (u: User) => void;
}) {
  const app = useApp();
  const session = useAuthSession();
  const me = currentUser(app);

  if (!user) return null;

  const uidMatch = user.uid ?? user.id;
  const userListings = app.listings.filter(
    (l) => !l.isDemo && !isListingDeleted(l) && (l.hostId === user.id || l.hostUid === uidMatch),
  );
  const guestBookings = app.bookings.filter(
    (b) => !b.isTest && (b.travelerId === user.id || b.travelerUid === uidMatch),
  );
  const hostBookings = app.bookings.filter(
    (b) => !b.isTest && (b.hostId === user.id || b.hostUid === uidMatch),
  );
  const openCommissionDebt = (app.commissionEntries ?? [])
    .filter(
      (c) =>
        !c.isTest &&
        (c.hostId === user.id || c.hostUid === uidMatch) &&
        c.status !== "paid" &&
        c.status !== "waived",
    )
    .reduce((sum, c) => sum + Math.max(0, c.commissionAmount - c.paidAmount), 0);

  const isCurrentOrAdmin =
    user.role === "admin" ||
    user.id === me?.id ||
    (Boolean(session.uid) && (user.id === session.uid || user.uid === session.uid));

  const blockingReasons: string[] = [];
  if (userListings.filter((l) => !l.isTest).length > 0) {
    blockingReasons.push(`об'єктів: ${userListings.filter((l) => !l.isTest).length}`);
  }
  if (guestBookings.length + hostBookings.length > 0) {
    blockingReasons.push(`бронювань: ${guestBookings.length + hostBookings.length}`);
  }
  if (openCommissionDebt > 0) {
    blockingReasons.push(`комісійний борг: ${money(openCommissionDebt, "UAH")}`);
  }

  return (
    <Dialog open={Boolean(user)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-xl overflow-y-auto">
        <DialogTitle className="flex items-center gap-3 pr-6">
          <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="sm" />
          <div className="min-w-0">
            <span className="block truncate">{user.name}</span>
            <span className="block text-xs font-normal text-neutral-500">
              {ROLE_LABELS[user.role] ?? user.role}
              {user.canHost && user.role !== "host" ? " · Власник" : ""}
              {user.isTester ? " · Тестувальник" : ""}
            </span>
          </div>
        </DialogTitle>
        <DialogDescription>ID: {user.id}</DialogDescription>

        <div className="mt-3 grid gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 text-xs sm:grid-cols-2">
          <div>
            <p className="text-neutral-500">Контакти</p>
            <p className="font-semibold text-neutral-950">{user.email || "—"}</p>
            <p className="text-neutral-600">{user.phone || "Телефон не вказано"}</p>
            <p className="text-neutral-600">{user.city || "Місто не вказано"}</p>
          </div>
          <div>
            <p className="text-neutral-500">Статус та активність</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
              <StatusLabel
                tone={user.status === "active" ? "positive" : "danger"}
                label={user.status === "active" ? "Активний" : "Заблокований"}
              />
              {user.newBookingsRestricted && (
                <StatusLabel tone="warning" label="Обмежено нові броні" />
              )}
            </div>
            <p className="mt-1 text-neutral-600">Реєстрація: {fmtDate(user.joinedAt)}</p>
            <p className="text-neutral-600">Остання активність: {fmtDate(user.lastActive)}</p>
          </div>
          <div>
            <p className="text-neutral-500">Пов'язані записи</p>
            <p className="font-semibold text-neutral-950 tabular-nums">
              Об'єктів: {userListings.length} · Бронювань гостя: {guestBookings.length}
            </p>
            <p className="text-neutral-600 tabular-nums">Бронювань власника: {hostBookings.length}</p>
          </div>
          <div>
            <p className="text-neutral-500">Комісійний профіль</p>
            <p className="font-semibold text-neutral-950 tabular-nums">
              Ставка: {user.commissionOverridePct ?? app.settings.commissionPct}%
              {user.commissionOverridePct != null ? " (інд.)" : " (глобальна)"}
            </p>
            <p className="text-neutral-600 tabular-nums">
              Борг по комісії: {money(openCommissionDebt, "UAH")}
            </p>
          </div>
        </div>

        {user.about && (
          <div className="mt-3">
            <p className="text-xs font-semibold text-neutral-500">Про користувача</p>
            <p className="mt-1 text-sm text-neutral-700">{user.about}</p>
          </div>
        )}

        {userListings.length > 0 && (
          <div className="mt-3">
            <p className="text-xs font-semibold text-neutral-500">Об'єкти користувача</p>
            <div className="mt-1 space-y-1 text-xs">
              {userListings.slice(0, 5).map((l) => (
                <div key={l.id} className="flex items-center justify-between rounded bg-neutral-50 px-2.5 py-1.5">
                  <Link
                    to="/listing/$id"
                    params={{ id: l.id }}
                    className="truncate font-medium text-neutral-900 hover:underline"
                  >
                    {l.title}
                  </Link>
                  <span className="shrink-0 text-neutral-500">{l.city}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {user.activity.length > 0 && (
          <div className="mt-3">
            <p className="text-xs font-semibold text-neutral-500">Останні події акаунта</p>
            <div className="mt-1 max-h-28 space-y-1 overflow-y-auto text-xs text-neutral-600">
              {user.activity.slice(0, 6).map((a, idx) => (
                <p key={idx}>
                  <span className="tabular-nums text-neutral-400">{fmtDate(a.at)}</span> · {a.text}
                </p>
              ))}
            </div>
          </div>
        )}

        {!isCurrentOrAdmin && blockingReasons.length > 0 && (
          <p className="mt-3 rounded-lg bg-slate-100 px-3 py-2 text-[11px] text-slate-600">
            Акаунт має пов'язані реальні дані ({blockingReasons.join(", ")}), тому пряме видалення
            заблоковано. Для обмеження доступу використайте «Блокувати».
          </p>
        )}

        <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-neutral-200 pt-4">
          {!isCurrentOrAdmin && onBlockToggle && (
            <Button
              size="sm"
              variant="outline"
              className={user.status === "active" ? "text-amber-800 hover:bg-amber-50" : ""}
              onClick={() => onBlockToggle(user)}
            >
              {user.status === "active" ? (
                <>
                  <Ban className="size-3.5" /> Заблокувати
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-3.5" /> Розблокувати
                </>
              )}
            </Button>
          )}
          {!isCurrentOrAdmin && blockingReasons.length === 0 && onDelete && (
            <Button
              size="sm"
              variant="outline"
              className="text-red-700 hover:bg-red-50"
              onClick={() => onDelete(user)}
            >
              <Trash2 className="size-3.5" /> Видалити акаунт
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={onClose}>
            Закрити
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

type UserRoleFilter = "all" | Role | "blocked";

export function AdminUsersPage() {
  const app = useApp();
  const session = useAuthSession();
  const me = currentUser(app);
  const [filter, setFilter] = useState<UserRoleFilter>("all");
  const [query, setQuery] = useState("");
  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [confirmReq, setConfirmReq] = useState<ConfirmRequest | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return app.users.filter((u) => {
      if (filter === "blocked" && u.status !== "blocked") return false;
      if (filter !== "all" && filter !== "blocked" && u.role !== filter) return false;
      if (q) {
        const hay = `${u.name} ${u.email} ${u.phone} ${u.city}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [app.users, filter, query]);

  const isProtectedAccount = (u: User) =>
    u.role === "admin" ||
    u.id === me?.id ||
    (Boolean(session.uid) && (u.id === session.uid || u.uid === session.uid));

  const askBlockToggle = (u: User) => {
    setConfirmReq({
      title: u.status === "active" ? "Заблокувати користувача?" : "Розблокувати користувача?",
      description: `${u.name} (${u.email})`,
      confirmLabel: u.status === "active" ? "Заблокувати" : "Розблокувати",
      destructive: u.status === "active",
      reasonLabel: "Коментар адміністратора",
      onConfirm: (reason) => {
        try {
          setUserStatus(
            u.id,
            u.status === "active" ? "blocked" : "active",
            reason || "Рішення адміністратора",
          );
          toast.success("Статус користувача оновлено");
          if (profileUser?.id === u.id) {
            setProfileUser({
              ...u,
              status: u.status === "active" ? "blocked" : "active",
            });
          }
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Помилка");
        }
      },
    });
  };

  const askDeleteUser = (u: User) => {
    setConfirmReq({
      title: "Видалити тестовий або помилковий акаунт?",
      description: `Обліковий запис ${u.name} (${u.email}) буде видалено, якщо за ним немає реальних об'єктів, бронювань чи фінансових нарахувань.`,
      confirmLabel: "Видалити акаунт",
      destructive: true,
      reasonLabel: "Підстава видалення",
      onConfirm: (reason) => {
        void adminDeleteUser(u.id, reason || "Видалено адміністратором як тестовий/помилковий акаунт")
          .then(() => {
            toast.success("Обліковий запис видалено");
            if (profileUser?.id === u.id) setProfileUser(null);
          })
          .catch((err) => {
            toast.error(err instanceof Error ? err.message : "Не вдалося видалити користувача");
          });
      },
    });
  };

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Користувачі"
        subtitle="Перегляд профілів, керування доступом, блокування та безпечне видалення тестових або помилкових акаунтів."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterTabs<UserRoleFilter>
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "Усі", count: app.users.length },
            {
              value: "traveler",
              label: "Мандрівники",
              count: app.users.filter((u) => u.role === "traveler").length,
            },
            {
              value: "host",
              label: "Власники",
              count: app.users.filter((u) => u.role === "host").length,
            },
            {
              value: "admin",
              label: "Адміністратори",
              count: app.users.filter((u) => u.role === "admin").length,
            },
            {
              value: "blocked",
              label: "Заблоковані",
              count: app.users.filter((u) => u.status === "blocked").length,
            },
          ]}
        />
        <SearchBox
          value={query}
          onChange={setQuery}
          placeholder="Ім'я, email або телефон…"
          className="sm:w-64"
        />
      </div>

      <Panel noPadding>
        {filtered.length === 0 ? (
          <EmptyState icon={Users} title="Користувачів не знайдено" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50/80 text-xs font-medium text-neutral-500">
                <tr>
                  <th className="px-5 py-3">Користувач</th>
                  <th className="px-4 py-3">Роль</th>
                  <th className="px-4 py-3">Реєстрація</th>
                  <th className="px-4 py-3">Статус</th>
                  <th className="px-5 py-3 text-right">Дії</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filtered.map((u) => {
                  const protectedAcc = isProtectedAccount(u);
                  return (
                    <tr key={u.id} className="hover:bg-neutral-50/60">
                      <td className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => setProfileUser(u)}
                          className="flex items-center gap-3 text-left"
                        >
                          <UserAvatar name={u.name} avatarUrl={u.avatarUrl} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-neutral-950 hover:underline">
                              {u.name}
                            </p>
                            <p className="truncate text-xs text-neutral-500">
                              {u.email} {u.phone ? `· ${u.phone}` : ""}
                            </p>
                          </div>
                        </button>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-neutral-700">
                        {ROLE_LABELS[u.role] ?? u.role}
                        {u.canHost && u.role !== "host" ? " · Host" : ""}
                        {u.isTester ? " · Тестувальник" : ""}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-neutral-600 tabular-nums">
                        {fmtDate(u.joinedAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusLabel
                          tone={u.status === "active" ? "positive" : "danger"}
                          label={u.status === "active" ? "Активний" : "Заблокований"}
                        />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setProfileUser(u)}
                            title="Переглянути профіль"
                          >
                            <Eye className="size-3.5" /> Профіль
                          </Button>
                          {!protectedAcc && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  try {
                                    setUserTester(u.id, !u.isTester);
                                    toast.success(
                                      u.isTester
                                        ? "Статус тестувальника знято"
                                        : "Надано доступ тестувальника",
                                    );
                                  } catch (err) {
                                    toast.error(err instanceof Error ? err.message : "Помилка");
                                  }
                                }}
                              >
                                {u.isTester ? "Зняти тест" : "Тестувальник"}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className={
                                  u.status === "active" ? "text-amber-800 hover:bg-amber-50" : ""
                                }
                                onClick={() => askBlockToggle(u)}
                              >
                                {u.status === "active" ? (
                                  <>
                                    <Ban className="size-3.5" /> Блок
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className="size-3.5" /> Розблокувати
                                  </>
                                )}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-red-700 hover:bg-red-50"
                                title="Видалити тестовий або помилковий акаунт"
                                onClick={() => askDeleteUser(u)}
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <UserProfileModal
        user={profileUser}
        onClose={() => setProfileUser(null)}
        onBlockToggle={askBlockToggle}
        onDelete={askDeleteUser}
      />

      <ConfirmModal request={confirmReq} onClose={() => setConfirmReq(null)} />
    </div>
  );
}

export function AdminHostsPage() {
  const app = useApp();
  const [query, setQuery] = useState("");
  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [rateModalHost, setRateModalHost] = useState<User | null>(null);
  const [rateValue, setRateValue] = useState("");
  const [rateReason, setRateReason] = useState("");

  const hosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return app.users
      .filter((u) => u.role === "host" || u.canHost)
      .filter((u) => !q || `${u.name} ${u.email} ${u.city}`.toLowerCase().includes(q))
      .map((u) => {
        const uid = u.uid ?? u.id;
        const listingsCount = app.listings.filter(
          (l) => !l.isDemo && !isListingDeleted(l) && (l.hostId === u.id || l.hostUid === uid),
        ).length;
        const bookings = app.bookings.filter(
          (b) => !b.isTest && (b.hostId === u.id || b.hostUid === uid),
        );
        const gmv = bookings
          .filter(
            (b) =>
              b.status === "confirmed" ||
              b.status === "checked_in" ||
              b.status === "awaiting_stay_confirmation" ||
              b.status === "completed" ||
              b.status === "early_checkout",
          )
          .reduce((sum, b) => sum + (b.actualTotalAmount ?? b.total), 0);
        const entries = (app.commissionEntries ?? []).filter(
          (e) =>
            !e.isTest &&
            (e.hostId === u.id || e.hostUid === uid) &&
            e.status !== "paid" &&
            e.status !== "waived",
        );
        const debt = entries.reduce(
          (sum, e) => sum + Math.max(0, e.commissionAmount - e.paidAmount),
          0,
        );
        return { user: u, listingsCount, bookingsCount: bookings.length, gmv, debt };
      });
  }, [app.users, app.listings, app.bookings, app.commissionEntries, query]);

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Власники"
        subtitle="Індивідуальні ставки комісії, оборот, перегляд профілів та обмеження нових бронювань."
        actions={
          <SearchBox
            value={query}
            onChange={setQuery}
            placeholder="Пошук власника…"
            className="w-64"
          />
        }
      />

      <Panel noPadding>
        {hosts.length === 0 ? (
          <EmptyState icon={Home} title="Власників поки немає" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50/80 text-xs font-medium text-neutral-500">
                <tr>
                  <th className="px-5 py-3">Власник</th>
                  <th className="px-4 py-3 text-right">Об'єкти</th>
                  <th className="px-4 py-3 text-right">Оборот</th>
                  <th className="px-4 py-3 text-right">Ставка</th>
                  <th className="px-4 py-3 text-right">Борг комісії</th>
                  <th className="px-5 py-3 text-right">Керування</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {hosts.map(({ user, listingsCount, bookingsCount, gmv, debt }) => (
                  <tr key={user.id} className="hover:bg-neutral-50/60">
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => setProfileUser(user)}
                        className="text-left"
                      >
                        <p className="font-semibold text-neutral-950 hover:underline">{user.name}</p>
                        <p className="text-xs text-neutral-500">
                          {user.email} · Бронювань: {bookingsCount}
                          {user.newBookingsRestricted ? " · Обмежено нові броні" : ""}
                        </p>
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums">{listingsCount}</td>
                    <td className="px-4 py-3.5 text-right font-medium tabular-nums">
                      {money(gmv, "UAH")}
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums">
                      {user.commissionOverridePct ?? app.settings.commissionPct}%
                      {user.commissionOverridePct != null && (
                        <span className="ml-1 text-[11px] text-sky-700">(інд.)</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold tabular-nums">
                      {money(debt, "UAH")}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setProfileUser(user)}
                          title="Профіль власника"
                        >
                          <Eye className="size-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setRateModalHost(user);
                            setRateValue(
                              user.commissionOverridePct != null
                                ? String(user.commissionOverridePct)
                                : "",
                            );
                            setRateReason("");
                          }}
                        >
                          <Percent className="size-3.5" /> Ставка
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            try {
                              setHostBookingRestriction(user.id, !user.newBookingsRestricted);
                              toast.success(
                                user.newBookingsRestricted
                                  ? "Обмеження знято"
                                  : "Нові бронювання обмежено",
                              );
                            } catch (err) {
                              toast.error(err instanceof Error ? err.message : "Помилка");
                            }
                          }}
                        >
                          <Shield className="size-3.5" />
                          {user.newBookingsRestricted ? "Зняти обмеження" : "Обмежити"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <UserProfileModal user={profileUser} onClose={() => setProfileUser(null)} />

      <Dialog open={Boolean(rateModalHost)} onOpenChange={(o) => !o && setRateModalHost(null)}>
        <DialogContent className="max-w-md">
          <DialogTitle>Індивідуальна комісія власника</DialogTitle>
          <DialogDescription>
            {rateModalHost?.name}. Залиште поле порожнім, щоб повернути стандартну ставку (
            {app.settings.commissionPct}%). Діє лише для майбутніх бронювань.
          </DialogDescription>
          <div className="mt-3 space-y-3">
            <Field label="Ставка комісії (%)">
              <input
                type="number"
                min={0}
                max={50}
                step={0.5}
                value={rateValue}
                onChange={(e) => setRateValue(e.target.value)}
                placeholder={String(app.settings.commissionPct)}
                className={fieldInputClass}
              />
            </Field>
            <Field label="Причина зміни">
              <input
                value={rateReason}
                onChange={(e) => setRateReason(e.target.value)}
                placeholder="Партнерські умови або акційний період"
                className={fieldInputClass}
              />
            </Field>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRateModalHost(null)}>
              Скасувати
            </Button>
            <Button
              className="bg-slate-900 text-white hover:bg-slate-800"
              onClick={() => {
                if (!rateModalHost) return;
                try {
                  const pct = rateValue.trim() === "" ? null : Number(rateValue);
                  setHostCommissionOverride(rateModalHost.id, pct, rateReason);
                  toast.success("Індивідуальну ставку збережено");
                  setRateModalHost(null);
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Помилка");
                }
              }}
            >
              Зберегти
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function AdminTravelersPage() {
  const app = useApp();
  const [query, setQuery] = useState("");
  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [confirmReq, setConfirmReq] = useState<ConfirmRequest | null>(null);

  const travelers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return app.users
      .filter((u) => u.role === "traveler")
      .filter((u) => !q || `${u.name} ${u.email} ${u.city}`.toLowerCase().includes(q))
      .map((u) => {
        const uid = u.uid ?? u.id;
        const bookings = app.bookings.filter(
          (b) => !b.isTest && (b.travelerId === u.id || b.travelerUid === uid),
        );
        const completed = bookings.filter((b) => b.status === "completed").length;
        const spend = bookings
          .filter((b) => b.status !== "cancelled" && b.status !== "rejected")
          .reduce((sum, b) => sum + b.total, 0);
        return { user: u, bookingsCount: bookings.length, completed, spend };
      });
  }, [app.users, app.bookings, query]);

  const askBlockToggle = (u: User) => {
    setConfirmReq({
      title: u.status === "active" ? "Заблокувати мандрівника?" : "Розблокувати мандрівника?",
      description: `${u.name} (${u.email})`,
      confirmLabel: u.status === "active" ? "Заблокувати" : "Розблокувати",
      destructive: u.status === "active",
      reasonLabel: "Коментар адміністратора",
      onConfirm: (reason) => {
        try {
          setUserStatus(
            u.id,
            u.status === "active" ? "blocked" : "active",
            reason || "Рішення адміністратора",
          );
          toast.success("Статус користувача оновлено");
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Помилка");
        }
      },
    });
  };

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Мандрівники"
        subtitle="Активність бронювань, профілі та статус акаунтів гостей."
        actions={
          <SearchBox
            value={query}
            onChange={setQuery}
            placeholder="Пошук мандрівника…"
            className="w-64"
          />
        }
      />

      <Panel noPadding>
        {travelers.length === 0 ? (
          <EmptyState icon={UserCheck} title="Мандрівників не знайдено" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50/80 text-xs font-medium text-neutral-500">
                <tr>
                  <th className="px-5 py-3">Мандрівник</th>
                  <th className="px-4 py-3 text-right">Бронювання</th>
                  <th className="px-4 py-3 text-right">Завершені</th>
                  <th className="px-4 py-3 text-right">Сума поїздок</th>
                  <th className="px-4 py-3">Статус</th>
                  <th className="px-5 py-3 text-right">Дії</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {travelers.map(({ user, bookingsCount, completed, spend }) => (
                  <tr key={user.id} className="hover:bg-neutral-50/60">
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => setProfileUser(user)}
                        className="text-left"
                      >
                        <p className="font-semibold text-neutral-950 hover:underline">{user.name}</p>
                        <p className="text-xs text-neutral-500">{user.email}</p>
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums">{bookingsCount}</td>
                    <td className="px-4 py-3.5 text-right tabular-nums">{completed}</td>
                    <td className="px-4 py-3.5 text-right font-semibold tabular-nums">
                      {money(spend, "UAH")}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusLabel
                        tone={user.status === "active" ? "positive" : "danger"}
                        label={user.status === "active" ? "Активний" : "Заблокований"}
                      />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => setProfileUser(user)}>
                          <Eye className="size-3.5" /> Профіль
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className={
                            user.status === "active" ? "text-amber-800 hover:bg-amber-50" : ""
                          }
                          onClick={() => askBlockToggle(user)}
                        >
                          {user.status === "active" ? "Блок" : "Розблокувати"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <UserProfileModal
        user={profileUser}
        onClose={() => setProfileUser(null)}
        onBlockToggle={askBlockToggle}
      />

      <ConfirmModal request={confirmReq} onClose={() => setConfirmReq(null)} />
    </div>
  );
}
