import { Link, useNavigate } from "@tanstack/react-router";
import {
  Archive,
  ArrowRight,
  Building2,
  CalendarDays,
  Edit3,
  Eye,
  Inbox,
  PauseCircle,
  PlayCircle,
  Plus,
  RotateCcw,
  Tag,
  Trash2,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CATEGORY_MAP } from "@/modules/shared/catalog";
import { addDays, fmtDate, guestsLabel, money, toISODate } from "@/modules/shared/format";
import { calcHostCommissionSummary } from "@/modules/shared/pricing";
import {
  archiveListing,
  currentUser,
  deleteListing,
  editListingAsDraft,
  hostPause,
  isHostOfRecord,
  isOwnerOfListing,
  startNewDraft,
  useApp,
} from "@/modules/shared/store";
import type { ListingStatus } from "@/modules/shared/types";
import { ConfirmDialog, type PendingAction } from "@/modules/shared/ui/confirm";
import {
  AreaTrendChart,
  BookingStatusText,
  EmptyView,
  ListingStatusText,
  MetricStrip,
  PageTitle,
  PhotoFrame,
  SearchField,
  SegmentedFilter,
  Surface,
  WorkspacePage,
} from "../core/ui";
import { PropertyStudio } from "./PropertyStudio";

type PeriodKey = "7d" | "30d" | "90d" | "365d" | "all";

function periodDays(p: PeriodKey): number {
  return p === "7d" ? 7 : p === "30d" ? 30 : p === "90d" ? 90 : p === "365d" ? 365 : 365;
}

/* ============================================================================
 * 1. ГОЛОВНА БІЗНЕС-ПАНЕЛЬ — Host Executive Dashboard
 * ==========================================================================*/
export function HostDashboardPage() {
  const app = useApp();
  const me = currentUser(app);
  const [period, setPeriod] = useState<PeriodKey>("30d");

  const todayIso = toISODate(new Date());
  const cutoffIso = period === "all" ? "2000-01-01" : addDays(todayIso, -periodDays(period));

  const myListings = useMemo(
    () => (me ? app.listings.filter((l) => isOwnerOfListing(l, me) && l.status !== "deleted") : []),
    [app.listings, me],
  );
  const activeListings = myListings.filter((l) => l.status === "published");

  const myBookings = useMemo(
    () =>
      me
        ? app.bookings
            .filter((b) => isHostOfRecord(b, me) && !b.isTest)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [app.bookings, me],
  );

  const periodBookings = myBookings.filter((b) => b.createdAt.slice(0, 10) >= cutoffIso);
  const revenueBookings = periodBookings.filter((b) =>
    ["confirmed", "checked_in", "awaiting_stay_confirmation", "completed"].includes(b.status),
  );
  const periodRevenue = revenueBookings.reduce((s, b) => s + b.total, 0);

  const bookedNights = revenueBookings.reduce((s, b) => s + b.nights, 0);
  const capacityNights = Math.max(1, activeListings.length * periodDays(period));
  const occupancyPct =
    activeListings.length === 0
      ? 0
      : Math.min(100, Math.round((bookedNights / capacityNights) * 100));

  const pendingRequests = myBookings.filter((b) =>
    ["pending", "awaiting_payment"].includes(b.status),
  );
  const upcomingCheckIns = myBookings
    .filter((b) => ["confirmed", "checked_in"].includes(b.status) && b.from >= todayIso)
    .sort((a, b) => a.from.localeCompare(b.from))
    .slice(0, 5);

  const commissionEntries = useMemo(
    () =>
      me
        ? (app.commissionEntries ?? []).filter(
            (c) => (c.hostId === me.id || (me.uid && c.hostUid === me.uid)) && !c.isTest,
          )
        : [],
    [app.commissionEntries, me],
  );
  const commSummary = calcHostCommissionSummary(myBookings, commissionEntries);

  // Build real monthly trend from bookings
  const trendData = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of myBookings) {
      if (
        !["confirmed", "checked_in", "awaiting_stay_confirmation", "completed"].includes(b.status)
      )
        continue;
      const month = b.from.slice(0, 7);
      map.set(month, (map.get(month) ?? 0) + b.total);
    }
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, value]) => ({ label: month, value }));
  }, [myBookings]);

  return (
    <WorkspacePage>
      <PageTitle
        title="Бізнес-панель власника"
        subtitle="Операційна картина за об'єктами, доходом, заповнюваністю, найближчими заїздами та комісіями ROVVELA."
        actions={
          <SegmentedFilter
            value={period}
            onChange={setPeriod}
            options={[
              { value: "7d", label: "7 днів" },
              { value: "30d", label: "30 днів" },
              { value: "90d", label: "90 днів" },
              { value: "365d", label: "Рік" },
              { value: "all", label: "Увесь час" },
            ]}
          />
        }
      />

      {me?.newBookingsRestricted && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-900">
          <p className="font-semibold">Нові бронювання тимчасово обмежено</p>
          <p className="mt-1 text-xs text-rose-800">
            {me.restrictionReason ||
              "Виявлено прострочену заборгованість за комісією ROVVELA. Підтверджені бронювання залишаються активними."}
          </p>
        </div>
      )}

      <MetricStrip
        columns={6}
        items={[
          {
            label: "Дохід за період",
            value: money(periodRevenue),
            tone: periodRevenue > 0 ? "positive" : "default",
            hint: `${revenueBookings.length} підтверджених броней`,
          },
          {
            label: "Заповнюваність",
            value: `${occupancyPct}%`,
            hint: `${bookedNights} ночей заброньовано`,
          },
          {
            label: "Активні об'єкти",
            value: `${activeListings.length} / ${myListings.length}`,
            hint: "Опубліковано в каталозі",
          },
          {
            label: "Нові запити",
            value: pendingRequests.length,
            tone: pendingRequests.length > 0 ? "warning" : "default",
            hint: "Потребують відповіді",
          },
          {
            label: "Найближчі заїзди",
            value: upcomingCheckIns.length,
            hint: upcomingCheckIns[0] ? `Наступний: ${fmtDate(upcomingCheckIns[0].from)}` : "Немає",
          },
          {
            label: "Комісія до сплати",
            value: money(commSummary.currentDebt),
            tone:
              commSummary.overdueDebt > 0
                ? "danger"
                : commSummary.currentDebt > 0
                  ? "warning"
                  : "default",
            hint:
              commSummary.overdueDebt > 0
                ? `Прострочено ${money(commSummary.overdueDebt)}`
                : "Без прострочень",
          },
        ]}
      />

      {/* Revenue chart + Quick operations */}
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Surface
          title="Динаміка доходу по місяцях"
          subtitle="Підтверджені та завершені бронювання ваших об'єктів"
          action={
            <Link
              to="/host/analytics"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0F4C45] hover:underline"
            >
              Повна аналітика <ArrowRight className="size-3.5" />
            </Link>
          }
        >
          <AreaTrendChart data={trendData} height={240} />
        </Surface>

        <Surface title="Швидкі дії" subtitle="Ключові операції керування">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {[
              {
                to: "/host/add",
                icon: Plus,
                title: "Додати новий об'єкт",
                hint: "9-крокова студія публікації",
                onClick: () => startNewDraft(),
              },
              {
                to: "/host/requests",
                icon: Inbox,
                title: `Опрацювати запити (${pendingRequests.length})`,
                hint: "Підтвердження або відхилення заявок",
              },
              {
                to: "/host/calendar",
                icon: CalendarDays,
                title: "Керувати календарем",
                hint: "Блокування дат та заїзди",
              },
              {
                to: "/host/pricing",
                icon: Tag,
                title: "Оновити ціни та сезони",
                hint: "Тарифи та мінімальний термін",
              },
              {
                to: "/host/commissions",
                icon: Wallet,
                title: "Перевірити комісії ROVVELA",
                hint: `До сплати: ${money(commSummary.currentDebt)}`,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={item.onClick}
                  className="flex items-center gap-3 rounded-lg border border-slate-200/80 px-3.5 py-2.5 transition-colors hover:border-[#0F4C45]/40 hover:bg-slate-50"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#0F4C45]/10 text-[#0F4C45]">
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{item.title}</p>
                    <p className="truncate text-xs text-slate-500">{item.hint}</p>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-slate-400" />
                </Link>
              );
            })}
          </div>
        </Surface>
      </div>

      {/* Upcoming arrivals & Pending requests */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Surface
          title="Найближчі заїзди"
          action={
            <Link
              to="/host/bookings"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0F4C45] hover:underline"
            >
              Усі бронювання <ArrowRight className="size-3.5" />
            </Link>
          }
          noPadding
        >
          {upcomingCheckIns.length === 0 ? (
            <EmptyView
              icon={CalendarDays}
              title="Найближчих заїздів немає"
              description="Підтверджені бронювання з майбутньою датою заїзду з'являться тут."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingCheckIns.map((b) => {
                const listing = app.listings.find((l) => l.id === b.listingId);
                const guest = app.users.find(
                  (u) => u.id === b.travelerId || (b.travelerUid && u.uid === b.travelerUid),
                );
                return (
                  <div key={b.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {guest?.name ?? "Гість"} · {listing?.title ?? b.listingId}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                        {fmtDate(b.from, false)} – {fmtDate(b.to)} · {b.guests}{" "}
                        {guestsLabel(b.guests)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold tabular-nums text-slate-950">
                        {money(b.total, b.currency ?? "UAH")}
                      </p>
                      <BookingStatusText status={b.status} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Surface>

        <Surface
          title="Вхідні запити на бронювання"
          action={
            <Link
              to="/host/requests"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0F4C45] hover:underline"
            >
              Черга запитів <ArrowRight className="size-3.5" />
            </Link>
          }
          noPadding
        >
          {pendingRequests.length === 0 ? (
            <EmptyView
              icon={Inbox}
              title="Немає неопрацьованих запитів"
              description="Усі заявки гостей вже оброблені."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingRequests.slice(0, 5).map((b) => {
                const listing = app.listings.find((l) => l.id === b.listingId);
                const guest = app.users.find(
                  (u) => u.id === b.travelerId || (b.travelerUid && u.uid === b.travelerUid),
                );
                return (
                  <div key={b.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {guest?.name ?? "Гість"}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500 tabular-nums">
                        {listing?.title ?? b.listingId} · {fmtDate(b.from, false)} – {fmtDate(b.to)}
                      </p>
                    </div>
                    <Button size="sm" variant="outline" asChild>
                      <Link to="/host/requests">Розглянути</Link>
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </Surface>
      </div>
    </WorkspacePage>
  );
}

/* ============================================================================
 * 2. МОЇ ОБ'ЄКТИ — Property Portfolio Management
 * ==========================================================================*/
export function HostListingsPage() {
  const app = useApp();
  const me = currentUser(app);
  const navigate = useNavigate();
  const [filter, setFilter] = useState<"all" | "published" | "moderation" | "paused" | "archived">(
    "all",
  );
  const [query, setQuery] = useState("");
  const [confirmAction, setConfirmAction] = useState<PendingAction | null>(null);

  const myListings = useMemo(
    () =>
      me
        ? app.listings
            .filter((l) => isOwnerOfListing(l, me) && l.status !== "deleted")
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        : [],
    [app.listings, me],
  );

  const moderationStatuses: ListingStatus[] = ["pending", "moderation", "needs_fixes", "rejected"];
  const visible = myListings.filter((l) => {
    if (filter === "published" && l.status !== "published") return false;
    if (filter === "moderation" && !moderationStatuses.includes(l.status)) return false;
    if (filter === "paused" && l.status !== "paused") return false;
    if (filter === "archived" && l.status !== "archived") return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      if (!`${l.title} ${l.city} ${l.address}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  return (
    <WorkspacePage>
      <PageTitle
        title="Мої об'єкти"
        subtitle="Керуйте публікацією, цінами, фотографіями, календарем та статусами ваших об'єктів розміщення."
        actions={
          <Button
            className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
            onClick={() => {
              startNewDraft();
              void navigate({ to: "/host/add" });
            }}
          >
            <Plus className="size-4" /> Створити оголошення
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedFilter
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "Усі", count: myListings.length },
            {
              value: "published",
              label: "Активні",
              count: myListings.filter((l) => l.status === "published").length,
            },
            {
              value: "moderation",
              label: "Модерація",
              count: myListings.filter((l) => moderationStatuses.includes(l.status)).length,
            },
            {
              value: "paused",
              label: "На паузі",
              count: myListings.filter((l) => l.status === "paused").length,
            },
            {
              value: "archived",
              label: "Архів",
              count: myListings.filter((l) => l.status === "archived").length,
            },
          ]}
        />
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Пошук за назвою або містом…"
          className="sm:w-64"
        />
      </div>

      <Surface noPadding>
        {visible.length === 0 ? (
          <EmptyView
            icon={Building2}
            title={myListings.length === 0 ? "Поки що немає об'єктів" : "Об'єктів не знайдено"}
            description="Створіть перше оголошення, щоб почати приймати бронювання на ROVVELA."
            action={
              <Button
                className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                onClick={() => {
                  startNewDraft();
                  void navigate({ to: "/host/add" });
                }}
              >
                <Plus className="size-4" /> Додати об&apos;єкт
              </Button>
            }
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {visible.map((l) => {
              const bookingsCount = app.bookings.filter((b) => b.listingId === l.id).length;
              return (
                <div
                  key={l.id}
                  className="flex flex-col gap-4 p-5 transition-colors hover:bg-slate-50/50 xl:flex-row xl:items-center"
                >
                  <div className="flex min-w-0 flex-1 gap-4">
                    <PhotoFrame
                      src={l.photos[0]}
                      alt={l.title}
                      className="size-24 shrink-0 rounded-lg"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <ListingStatusText status={l.status} />
                        <span aria-hidden="true">·</span>
                        <span>{CATEGORY_MAP[l.category]?.label}</span>
                        <span aria-hidden="true">·</span>
                        <span>{l.city}</span>
                      </div>
                      <h3 className="mt-1 truncate font-display text-base font-semibold text-slate-950">
                        {l.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
                        {money(l.price, l.currency)}/ніч · до {l.guests} {guestsLabel(l.guests)} ·{" "}
                        {l.photos.length} фото · {bookingsCount} бронювань · {l.views} переглядів
                      </p>
                      {l.moderationNote && (
                        <p className="mt-1.5 text-xs text-amber-700">
                          Коментар модератора: {l.moderationNote}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        editListingAsDraft(l.id, 1);
                        void navigate({ to: "/host/listings/$id/edit", params: { id: l.id } });
                      }}
                    >
                      <Edit3 className="size-3.5" /> Редагувати
                    </Button>
                    <Button size="sm" variant="outline" asChild>
                      <Link to="/host/calendar">
                        <CalendarDays className="size-3.5" /> Календар
                      </Link>
                    </Button>
                    <Button size="sm" variant="ghost" asChild>
                      <Link to="/listing/$id" params={{ id: l.id }}>
                        <Eye className="size-3.5" /> Перегляд
                      </Link>
                    </Button>
                    {l.status === "published" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          try {
                            hostPause(l.id, true);
                            toast.success("Публікацію призупинено");
                          } catch (err) {
                            toast.error(err instanceof Error ? err.message : "Помилка");
                          }
                        }}
                      >
                        <PauseCircle className="size-3.5" /> Пауза
                      </Button>
                    )}
                    {l.status === "paused" && l.pausedBy !== "admin" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          try {
                            hostPause(l.id, false);
                            toast.success("Публікацію відновлено");
                          } catch (err) {
                            toast.error(err instanceof Error ? err.message : "Помилка");
                          }
                        }}
                      >
                        <PlayCircle className="size-3.5" /> Відновити
                      </Button>
                    )}
                    {l.status !== "archived" ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setConfirmAction({
                            title: "Архівувати об'єкт?",
                            description: `Об'єкт «${l.title}» буде приховано з каталогу, але дані та історія збережуться.`,
                            confirmLabel: "Архівувати",
                            onConfirm: () => {
                              void archiveListing(l.id, true)
                                .then(() => toast.success("Об'єкт перенесено в архів"))
                                .catch((err) =>
                                  toast.error(
                                    err instanceof Error ? err.message : "Не вдалося архівувати",
                                  ),
                                );
                            },
                          })
                        }
                      >
                        <Archive className="size-3.5" /> В архів
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          void archiveListing(l.id, false)
                            .then(() => toast.success("Об'єкт відновлено з архіву"))
                            .catch((err) =>
                              toast.error(
                                err instanceof Error ? err.message : "Помилка відновлення",
                              ),
                            );
                        }}
                      >
                        <RotateCcw className="size-3.5" /> Відновити
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                      onClick={() =>
                        setConfirmAction({
                          title: "Видалити об'єкт?",
                          description: `Ви впевнені, що хочете видалити «${l.title}»? Якщо є активні бронювання, видалення буде заблоковано.`,
                          confirmLabel: "Видалити назавжди",
                          destructive: true,
                          onConfirm: () => {
                            void deleteListing(l.id)
                              .then(() => toast.success("Об'єкт видалено"))
                              .catch((err) =>
                                toast.error(
                                  err instanceof Error ? err.message : "Не вдалося видалити",
                                ),
                              );
                          },
                        })
                      }
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Surface>

      <ConfirmDialog action={confirmAction} onClose={() => setConfirmAction(null)} />
    </WorkspacePage>
  );
}

/* ============================================================================
 * 4. РЕДАГУВАННЯ ОБ'ЄКТА — Direct /host/listings/$id/edit Route
 * ==========================================================================*/
export function HostEditListingPage({ listingId }: { listingId: string }) {
  const app = useApp();

  useEffect(() => {
    if (app.draft?.listingId !== listingId) {
      editListingAsDraft(listingId, 1);
    }
  }, [listingId, app.draft?.listingId]);

  return <PropertyStudio />;
}
