import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  KeyRound,
  Percent,
  Play,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ROLE_LABELS } from "@/modules/shared/catalog";
import { fmtDate, fmtDateTime, money } from "@/modules/shared/format";
import {
  calcControlCommissionMetrics,
  calcControlFinancialMetrics,
  resolveEffectiveCommissionPct,
} from "@/modules/shared/pricing";
import {
  runStayAndCommissionAutomation,
  setHostBookingRestriction,
  setHostCommissionOverride,
  setUserStatus,
  setUserTester,
  useApp,
} from "@/modules/shared/store";
import type { Role, User } from "@/modules/shared/types";
import { ConfirmDialog, type PendingAction } from "@/modules/shared/ui/confirm";
import {
  AreaTrendChart,
  CategoryBarChart,
  EmptyView,
  FieldRow,
  MetricStrip,
  PageTitle,
  SearchField,
  SegmentedFilter,
  StatusText,
  Surface,
  UserAvatar,
  WorkspacePage,
  wsInput,
} from "../core/ui";

/* ============================================================================
 * 1. ГОЛОВНА АНАЛІТИЧНА ПАНЕЛЬ — Executive Control Overview
 * ==========================================================================*/
export function ControlOverviewPage() {
  const app = useApp();

  const liveListings = app.listings.filter((l) => l.status !== "deleted" && !l.isTest);
  const publishedListings = liveListings.filter((l) => l.status === "published");
  const moderationQueue = liveListings.filter((l) =>
    ["pending", "moderation", "needs_fixes"].includes(l.status),
  );
  const liveBookings = app.bookings.filter((b) => !b.isTest);
  const fin = calcControlFinancialMetrics(liveBookings, app.payments, app.payoutRequests);
  const comm = calcControlCommissionMetrics(
    liveBookings,
    (app.commissionEntries ?? []).filter((c) => !c.isTest),
    app.commissionPayments ?? [],
  );

  const monthlyGmv = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of liveBookings) {
      if (
        !["confirmed", "checked_in", "awaiting_stay_confirmation", "completed"].includes(b.status)
      )
        continue;
      const m = b.from.slice(0, 7);
      map.set(m, (map.get(m) ?? 0) + b.total);
    }
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([label, value]) => ({ label, value }));
  }, [liveBookings]);

  const bookingsByStatus = useMemo(
    () => [
      {
        label: "Підтверджені",
        value: liveBookings.filter((b) => ["confirmed", "checked_in"].includes(b.status)).length,
      },
      {
        label: "Завершені",
        value: liveBookings.filter((b) => b.status === "completed").length,
      },
      {
        label: "Очікують",
        value: liveBookings.filter((b) => ["pending", "awaiting_payment"].includes(b.status))
          .length,
      },
      {
        label: "Скасовані",
        value: liveBookings.filter((b) => ["cancelled", "rejected"].includes(b.status)).length,
      },
    ],
    [liveBookings],
  );

  const handleRunAutomation = () => {
    try {
      const res = runStayAndCommissionAutomation();
      toast.success(
        `Автосвірку виконано: запитів проживання ${res.stayConfirmationRequested}, прострочень ${res.markedOverdue}, обмежень ${res.hostsRestricted}`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Помилка запуску автосвірки");
    }
  };

  return (
    <WorkspacePage>
      <PageTitle
        title="Головна аналітична панель"
        subtitle="Ключові фінансові, операційні та модераційні показники платформи ROVVELA у реальному часі."
        actions={
          <Button
            size="sm"
            className="bg-slate-900 text-white hover:bg-slate-800"
            onClick={handleRunAutomation}
          >
            <Play className="size-3.5" /> Запустити автосвірку комісій
          </Button>
        }
      />

      <MetricStrip
        columns={6}
        items={[
          {
            label: "Оборот бронювань (GMV)",
            value: money(fin.totalPaymentsGross),
            tone: "positive",
            hint: `${liveBookings.length} бронювань`,
          },
          {
            label: "Нараховано комісій",
            value: money(comm.totalAccrued),
            hint: `Сплачено: ${money(comm.totalReceived)}`,
          },
          {
            label: "Прострочені комісії",
            value: money(comm.totalOverdue),
            tone: comm.totalOverdue > 0 ? "danger" : "default",
            hint: `Баланс до сплати: ${money(comm.totalDebt)}`,
          },
          {
            label: "Активні об'єкти",
            value: publishedListings.length,
            hint: `Усього в базі: ${liveListings.length}`,
          },
          {
            label: "Черга модерації",
            value: moderationQueue.length,
            tone: moderationQueue.length > 0 ? "warning" : "default",
            hint: "Потребують перевірки",
          },
          {
            label: "Користувачі",
            value: app.users.length,
            hint: `Власників: ${app.users.filter((u) => u.role === "host" || u.canHost).length}`,
          },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Surface
          title="Динаміка обороту платформи (GMV)"
          action={
            <Link
              to="/control/analytics"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0F4C45] hover:underline"
            >
              Глибока аналітика <ArrowRight className="size-3.5" />
            </Link>
          }
        >
          <AreaTrendChart data={monthlyGmv} height={240} />
        </Surface>

        <Surface title="Структура бронювань за статусами">
          <CategoryBarChart data={bookingsByStatus} color="#0F172A" height={240} />
        </Surface>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Surface
          title="Останні дії адміністрації"
          action={
            <Link
              to="/control/audit"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0F4C45] hover:underline"
            >
              Увесь журнал <ArrowRight className="size-3.5" />
            </Link>
          }
          noPadding
        >
          {app.audit.length === 0 ? (
            <EmptyView title="Журнал аудиту порожній" />
          ) : (
            <div className="divide-y divide-slate-100">
              {app.audit.slice(0, 6).map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-3 px-5 py-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">{a.action}</p>
                    <p className="truncate text-slate-500">
                      {a.actor} · {a.target}
                    </p>
                  </div>
                  <span className="shrink-0 tabular-nums text-slate-400">{fmtDateTime(a.at)}</span>
                </div>
              ))}
            </div>
          )}
        </Surface>

        <Surface title="Черга пріоритетних завдань" noPadding>
          <div className="divide-y divide-slate-100 text-sm">
            {[
              {
                label: "Об'єкти на модерації",
                count: moderationQueue.length,
                to: "/control/moderation",
              },
              {
                label: "Спірні бронювання",
                count: liveBookings.filter((b) => b.status === "needs_review").length,
                to: "/control/bookings",
              },
              {
                label: "Відкриті тікети та скарги на відгуки",
                count:
                  app.tickets.filter((t) => t.status !== "resolved").length +
                  app.reviews.filter((r) => r.status === "flagged").length,
                to: "/control/complaints",
              },
              {
                label: "Заявки власників на виплати",
                count: app.payoutRequests.filter((p) => p.status === "requested").length,
                to: "/control/payments",
              },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center justify-between px-5 py-3.5 transition-colors hover:bg-slate-50"
              >
                <span className="font-medium text-slate-800">{item.label}</span>
                <span
                  className={`font-semibold tabular-nums ${
                    item.count > 0 ? "text-amber-700" : "text-slate-400"
                  }`}
                >
                  {item.count} →
                </span>
              </Link>
            ))}
          </div>
        </Surface>
      </div>
    </WorkspacePage>
  );
}

/* ============================================================================
 * 2. КОРИСТУВАЧІ — Global Users Directory & RBAC Controls
 * ==========================================================================*/
export function ControlUsersPage() {
  const app = useApp();
  const [roleFilter, setRoleFilter] = useState<"all" | Role>("all");
  const [query, setQuery] = useState("");
  const [confirmAction, setConfirmAction] = useState<PendingAction | null>(null);

  const visible = app.users.filter((u) => {
    if (roleFilter !== "all" && u.role !== roleFilter) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      if (!`${u.name} ${u.email} ${u.phone} ${u.city}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  return (
    <WorkspacePage>
      <PageTitle
        title="Користувачі платформи"
        subtitle="Усі зареєстровані облікові записи: ролі, статуси, режим тестування та модерація доступу."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedFilter
          value={roleFilter}
          onChange={setRoleFilter}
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
              label: "Адміни",
              count: app.users.filter((u) => u.role === "admin").length,
            },
          ]}
        />
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Пошук за ім'ям або email…"
          className="sm:w-64"
        />
      </div>

      <Surface noPadding>
        {visible.length === 0 ? (
          <EmptyView icon={Users} title="Користувачів не знайдено" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Користувач</th>
                  <th className="px-4 py-3">Роль</th>
                  <th className="px-4 py-3">Статус</th>
                  <th className="px-4 py-3">Реєстрація</th>
                  <th className="px-5 py-3 text-right">Дії</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <UserAvatar name={u.name} avatarUrl={u.avatarUrl} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900">{u.name}</p>
                          <p className="truncate text-xs text-slate-500">
                            {u.email} {u.phone ? `· ${u.phone}` : ""}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">
                      {ROLE_LABELS[u.role]}
                      {u.isTester ? " · Тестер" : ""}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusText
                        tone={u.status === "active" ? "positive" : "danger"}
                        label={u.status === "active" ? "Активний" : "Заблокований"}
                      />
                    </td>
                    <td className="px-4 py-3.5 text-xs tabular-nums text-slate-500">
                      {fmtDate(u.joinedAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            try {
                              setUserTester(u.id, !u.isTester);
                              toast.success(
                                u.isTester ? "Прапор тестера знято" : "Надано доступ до Test Mode",
                              );
                            } catch (err) {
                              toast.error(err instanceof Error ? err.message : "Помилка");
                            }
                          }}
                        >
                          {u.isTester ? "Зняти тестера" : "Тестер"}
                        </Button>
                        {u.role !== "admin" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className={
                              u.status === "active" ? "text-rose-700 hover:bg-rose-50" : ""
                            }
                            onClick={() =>
                              setConfirmAction({
                                title:
                                  u.status === "active"
                                    ? `Заблокувати користувача ${u.name}?`
                                    : `Розблокувати користувача ${u.name}?`,
                                description: "Дія буде зафіксована у журналі аудиту.",
                                confirmLabel:
                                  u.status === "active" ? "Заблокувати" : "Розблокувати",
                                destructive: u.status === "active",
                                ...(u.status === "active"
                                  ? { reasonLabel: "Причина блокування" }
                                  : {}),
                                onConfirm: (reason) => {
                                  setUserStatus(
                                    u.id,
                                    u.status === "active" ? "blocked" : "active",
                                    reason || "Рішення адміністратора",
                                  );
                                  toast.success("Статус користувача оновлено");
                                },
                              })
                            }
                          >
                            {u.status === "active" ? (
                              <>
                                <Ban className="size-3.5" /> Блокувати
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="size-3.5" /> Розблокувати
                              </>
                            )}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Surface>

      <ConfirmDialog action={confirmAction} onClose={() => setConfirmAction(null)} />
    </WorkspacePage>
  );
}

/* ============================================================================
 * 3. ВЛАСНИКИ — Dedicated Host Partners Management
 * ==========================================================================*/
export function ControlHostsPage() {
  const app = useApp();
  const [query, setQuery] = useState("");
  const [rateHost, setRateHost] = useState<User | null>(null);
  const [rateValue, setRateValue] = useState("");
  const [rateReason, setRateReason] = useState("");
  const [confirmAction, setConfirmAction] = useState<PendingAction | null>(null);

  const hosts = useMemo(() => {
    const hostList = app.users.filter(
      (u) => u.role === "host" || u.canHost || app.listings.some((l) => l.hostId === u.id),
    );
    return hostList
      .map((u) => {
        const listings = app.listings.filter(
          (l) => (l.hostId === u.id || (u.uid && l.hostUid === u.uid)) && l.status !== "deleted",
        );
        const bookings = app.bookings.filter(
          (b) => (b.hostId === u.id || (u.uid && b.hostUid === u.uid)) && !b.isTest,
        );
        const gmv = bookings
          .filter((b) =>
            ["confirmed", "checked_in", "awaiting_stay_confirmation", "completed"].includes(
              b.status,
            ),
          )
          .reduce((s, b) => s + b.total, 0);
        const debt = (app.commissionEntries ?? [])
          .filter(
            (c) =>
              (c.hostId === u.id || (u.uid && c.hostUid === u.uid)) &&
              !c.isTest &&
              ["unpaid", "partial", "overdue", "accrued", "partially_paid", "adjusted"].includes(
                c.status,
              ),
          )
          .reduce((s, c) => s + Math.max(0, c.commissionAmount - c.paidAmount), 0);
        return {
          user: u,
          listingsCount: listings.length,
          bookingsCount: bookings.length,
          gmv,
          debt,
        };
      })
      .filter((r) =>
        query.trim()
          ? `${r.user.name} ${r.user.email} ${r.user.city}`
              .toLowerCase()
              .includes(query.toLowerCase())
          : true,
      )
      .sort((a, b) => b.gmv - a.gmv);
  }, [app.users, app.listings, app.bookings, app.commissionEntries, query]);

  return (
    <WorkspacePage>
      <PageTitle
        title="Власники об'єктів"
        subtitle="Індивідуальні ставки комісії, заборгованість, оборот та обмеження прийому нових бронювань."
        actions={
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Пошук власника…"
            className="w-64"
          />
        }
      />

      <Surface noPadding>
        {hosts.length === 0 ? (
          <EmptyView icon={KeyRound} title="Власників не знайдено" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Власник</th>
                  <th className="px-4 py-3 text-right">Об&apos;єктів</th>
                  <th className="px-4 py-3 text-right">Ставка</th>
                  <th className="px-4 py-3 text-right">Оборот</th>
                  <th className="px-4 py-3 text-right">Борг комісії</th>
                  <th className="px-4 py-3">Бронювання</th>
                  <th className="px-5 py-3 text-right">Управління</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {hosts.map(({ user, listingsCount, gmv, debt }) => {
                  const pct = resolveEffectiveCommissionPct(app.settings, undefined, user);
                  return (
                    <tr key={user.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{user.name}</p>
                        <p className="text-xs text-slate-500">{user.email}</p>
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums">{listingsCount}</td>
                      <td className="px-4 py-3.5 text-right tabular-nums font-medium">
                        {pct}%{user.commissionOverridePct != null ? " (інд.)" : ""}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums font-semibold">
                        {money(gmv)}
                      </td>
                      <td
                        className={`px-4 py-3.5 text-right tabular-nums font-semibold ${
                          debt > 0 ? "text-amber-700" : "text-slate-500"
                        }`}
                      >
                        {money(debt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusText
                          tone={user.newBookingsRestricted ? "danger" : "positive"}
                          label={user.newBookingsRestricted ? "Обмежено" : "Відкрито"}
                        />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setRateHost(user);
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
                            variant="ghost"
                            className={
                              user.newBookingsRestricted ? "text-emerald-700" : "text-rose-700"
                            }
                            onClick={() =>
                              setConfirmAction({
                                title: user.newBookingsRestricted
                                  ? `Зняти обмеження бронювань для ${user.name}?`
                                  : `Обмежити нові бронювання для ${user.name}?`,
                                description:
                                  "Підтверджені раніше бронювання залишаться чинними; зміна стосується лише нових заявок.",
                                confirmLabel: user.newBookingsRestricted
                                  ? "Зняти обмеження"
                                  : "Обмежити",
                                destructive: !user.newBookingsRestricted,
                                ...(!user.newBookingsRestricted
                                  ? { reasonLabel: "Причина обмеження" }
                                  : {}),
                                onConfirm: (reason) => {
                                  setHostBookingRestriction(
                                    user.id,
                                    !user.newBookingsRestricted,
                                    reason,
                                  );
                                  toast.success("Обмеження для власника оновлено");
                                },
                              })
                            }
                          >
                            {user.newBookingsRestricted ? "Відновити" : "Обмежити"}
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
      </Surface>

      <Dialog open={Boolean(rateHost)} onOpenChange={(o) => !o && setRateHost(null)}>
        <DialogContent>
          <DialogTitle>Індивідуальна ставка комісії — {rateHost?.name}</DialogTitle>
          <DialogDescription>
            Залиште поле порожнім, щоб повернутися до стандартної ставки платформи (
            {app.settings.commissionPct}%).
          </DialogDescription>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!rateHost) return;
              try {
                const parsed = rateValue.trim() === "" ? null : Number(rateValue);
                setHostCommissionOverride(
                  rateHost.id,
                  parsed,
                  rateReason.trim() || "Оновлення ставки власника",
                );
                toast.success("Індивідуальну ставку збережено");
                setRateHost(null);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : "Помилка збереження");
              }
            }}
            className="mt-3 space-y-4"
          >
            <FieldRow label="Ставка комісії (%) — від 0 до 50">
              <input
                type="number"
                step="0.5"
                min={0}
                max={50}
                value={rateValue}
                onChange={(e) => setRateValue(e.target.value)}
                placeholder={`Стандарт: ${app.settings.commissionPct}%`}
                className={wsInput}
              />
            </FieldRow>
            <FieldRow label="Причина зміни">
              <input
                required
                value={rateReason}
                onChange={(e) => setRateReason(e.target.value)}
                placeholder="Партнерські умови або промо-період"
                className={wsInput}
              />
            </FieldRow>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setRateHost(null)}>
                Скасувати
              </Button>
              <Button type="submit" className="bg-slate-900 text-white hover:bg-slate-800">
                Зберегти ставку
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog action={confirmAction} onClose={() => setConfirmAction(null)} />
    </WorkspacePage>
  );
}

/* ============================================================================
 * 4. МАНДРІВНИКИ — Dedicated Travelers Registry
 * ==========================================================================*/
export function ControlTravelersPage() {
  const app = useApp();
  const [query, setQuery] = useState("");
  const [confirmAction, setConfirmAction] = useState<PendingAction | null>(null);

  const travelers = useMemo(
    () =>
      app.users
        .filter((u) => u.role === "traveler")
        .map((u) => {
          const bookings = app.bookings.filter(
            (b) => (b.travelerId === u.id || (u.uid && b.travelerUid === u.uid)) && !b.isTest,
          );
          return {
            user: u,
            total: bookings.length,
            completed: bookings.filter((b) => b.status === "completed").length,
            cancelled: bookings.filter((b) => b.status === "cancelled").length,
            spend: bookings
              .filter((b) => ["confirmed", "checked_in", "completed"].includes(b.status))
              .reduce((s, b) => s + b.total, 0),
          };
        })
        .filter((r) =>
          query.trim()
            ? `${r.user.name} ${r.user.email} ${r.user.city}`
                .toLowerCase()
                .includes(query.toLowerCase())
            : true,
        )
        .sort((a, b) => b.spend - a.spend),
    [app.users, app.bookings, query],
  );

  return (
    <WorkspacePage>
      <PageTitle
        title="Мандрівники"
        subtitle="Активність гостей, історія завершених і скасованих поїздок та контроль статусу облікових записів."
        actions={
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Пошук мандрівника…"
            className="w-64"
          />
        }
      />

      <Surface noPadding>
        {travelers.length === 0 ? (
          <EmptyView icon={UserRound} title="Мандрівників не знайдено" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Мандрівник</th>
                  <th className="px-4 py-3 text-right">Броней</th>
                  <th className="px-4 py-3 text-right">Завершено</th>
                  <th className="px-4 py-3 text-right">Скасовано</th>
                  <th className="px-4 py-3 text-right">Оборот</th>
                  <th className="px-4 py-3">Статус</th>
                  <th className="px-5 py-3 text-right">Дія</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {travelers.map(({ user, total, completed, cancelled, spend }) => (
                  <tr key={user.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{user.name}</p>
                      <p className="text-xs text-slate-500">{user.email}</p>
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums">{total}</td>
                    <td className="px-4 py-3.5 text-right tabular-nums text-emerald-700">
                      {completed}
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums text-slate-500">
                      {cancelled}
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums font-semibold">
                      {money(spend)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusText
                        tone={user.status === "active" ? "positive" : "danger"}
                        label={user.status === "active" ? "Активний" : "Заблокований"}
                      />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setConfirmAction({
                            title:
                              user.status === "active"
                                ? `Заблокувати ${user.name}?`
                                : `Розблокувати ${user.name}?`,
                            description: "Статус доступу буде оновлено негайно.",
                            confirmLabel: user.status === "active" ? "Заблокувати" : "Розблокувати",
                            destructive: user.status === "active",
                            ...(user.status === "active" ? { reasonLabel: "Причина" } : {}),
                            onConfirm: (reason) => {
                              setUserStatus(
                                user.id,
                                user.status === "active" ? "blocked" : "active",
                                reason || "Рішення адміністратора",
                              );
                              toast.success("Статус оновлено");
                            },
                          })
                        }
                      >
                        {user.status === "active" ? "Блокувати" : "Розблокувати"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Surface>

      <ConfirmDialog action={confirmAction} onClose={() => setConfirmAction(null)} />
    </WorkspacePage>
  );
}
