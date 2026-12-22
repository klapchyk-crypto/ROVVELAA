import { Link, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  Building2,
  Calendar,
  Check,
  ExternalLink,
  Pause,
  Pencil,
  Play,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { fmtRange, ListingStatusLabel } from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { money } from "@/modules/shared/format";
import {
  calcHostCommissionSummary,
  resolveEffectiveCommissionPct,
} from "@/modules/shared/pricing";
import { isListingDeleted } from "@/modules/shared/rules";
import {
  currentUser,
  deleteListing,
  editListingAsDraft,
  hostPause,
  isHostOfRecord,
  isOwnerOfListing,
  rejectBooking,
  setBookingStatus,
  startNewDraft,
  useApp,
  useAuthSession,
  useCatalogSync,
} from "@/modules/shared/store";
import { ListingWizard } from "./ListingWizard";

export function HostHomePage() {
  const app = useApp();
  const session = useAuthSession();
  const navigate = useNavigate();
  const { t } = useI18n();
  const me = currentUser(app);

  const myListings = useMemo(
    () => app.listings.filter((l) => !isListingDeleted(l) && isOwnerOfListing(l, me)),
    [app.listings, me],
  );

  const myBookings = useMemo(
    () => app.bookings.filter((b) => !b.isTest && isHostOfRecord(b, me)),
    [app.bookings, me],
  );

  const myCommissions = useMemo(
    () =>
      (app.commissionEntries ?? []).filter(
        (c) =>
          !c.isTest &&
          me &&
          (c.hostId === me.id || (me.uid && c.hostUid === me.uid)),
      ),
    [app.commissionEntries, me],
  );

  const summary = useMemo(
    () => calcHostCommissionSummary(myBookings, myCommissions),
    [myBookings, myCommissions],
  );

  const pendingRequests = useMemo(
    () => myBookings.filter((b) => b.status === "pending"),
    [myBookings],
  );

  const upcomingCheckIns = useMemo(
    () =>
      myBookings
        .filter((b) => b.status === "confirmed" || b.status === "checked_in")
        .sort((a, b) => a.from.localeCompare(b.from))
        .slice(0, 4),
    [myBookings],
  );

  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const handleAdd = () => {
    startNewDraft();
    void navigate({ to: "/host/add" });
  };

  const handleConfirm = (bookingId: string) => {
    try {
      setBookingStatus(bookingId, "confirmed");
      toast.success("Бронювання підтверджено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося підтвердити");
    }
  };

  const handleReject = (bookingId: string) => {
    try {
      rejectBooking(bookingId, rejectReason.trim() || "Обрані дати недоступні");
      setRejectingId(null);
      setRejectReason("");
      toast.success("Запит відхилено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося відхилити");
    }
  };

  const firstName =
    (me?.name ?? session.displayName ?? "").trim().split(/\s+/)[0] || "Власнику";
  const hostBaseRate =
    typeof me?.commissionOverridePct === "number"
      ? me.commissionOverridePct
      : app.settings.commissionPct;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-[#0F4C45]">{t("nav.hostCabinet")}</p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
            {t("host.home.welcome", { name: firstName })}
          </h1>
          <p className="mt-1 text-sm text-neutral-600 tabular-nums">
            {t("host.home.summary", {
              rate: hostBaseRate,
              kind:
                typeof me?.commissionOverridePct === "number"
                  ? t("host.home.rateCustom")
                  : t("host.home.rateBase"),
              count: myListings.filter((l) => l.status === "published").length,
            })}
          </p>
        </div>
        <Button
          type="button"
          onClick={handleAdd}
          className="h-11 rounded-xl bg-[#0F4C45] px-5 font-semibold text-white hover:bg-[#0B3B35]"
        >
          <Plus className="size-4" /> {t("host.home.addListing")}
        </Button>
      </div>

      {/* Restriction / Overdue Debt Warning */}
      {(me?.newBookingsRestricted || summary.overdueDebt > 0) && (
        <div className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50/90 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-sm text-red-950">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-red-700" />
            <div>
              <p className="font-semibold">
                {me?.newBookingsRestricted
                  ? "Прийом нових бронювань тимчасово обмежено"
                  : `Є прострочена комісія: ${money(summary.overdueDebt)}`}
              </p>
              <p className="mt-0.5 text-xs text-red-800">
                {me?.restrictionReason ||
                  "Врегулюйте заборгованість по комісії платформи. Уже підтверджені бронювання гостей залишаються чинними."}
              </p>
            </div>
          </div>
          <Button
            asChild
            size="sm"
            className="h-9 shrink-0 rounded-xl bg-red-700 text-white hover:bg-red-800"
          >
            <Link to="/host/commissions">{t("host.home.goToSettlements")}</Link>
          </Button>
        </div>
      )}

      {/* 4 Clean Real KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            label: t("host.home.kpiTurnover"),
            value: money(summary.completedStayTurnover),
            sub: `Завершених поїздок: ${summary.completedCount}`,
            tone: "text-neutral-950",
          },
          {
            label: t("host.home.kpiUpcoming"),
            value: String(summary.upcomingCount + summary.activeStaysCount),
            sub:
              summary.awaitingConfirmationCount > 0
                ? `Очікують підтвердження: ${summary.awaitingConfirmationCount}`
                : `Запитів на розгляд: ${pendingRequests.length}`,
            tone: "text-neutral-950",
          },
          {
            label: t("host.home.kpiPending"),
            value: String(pendingRequests.length),
            sub: `Усього бронювань: ${myBookings.length}`,
            tone: pendingRequests.length > 0 ? "text-amber-700" : "text-neutral-950",
          },
          {
            label: t("host.home.kpiCommissionDue"),
            value: money(summary.currentDebt),
            sub:
              summary.overdueDebt > 0
                ? `Прострочено: ${money(summary.overdueDebt)}`
                : summary.nextDueAt
                  ? `Сплатити до ${summary.nextDueAt.slice(0, 10)}`
                  : "Заборгованості немає",
            tone:
              summary.overdueDebt > 0
                ? "text-red-700"
                : summary.currentDebt > 0
                  ? "text-amber-700"
                  : "text-emerald-700",
          },
        ].map((k) => (
          <div
            key={k.label}
            className="rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs backdrop-blur-sm"
          >
            <p className="text-xs font-medium text-neutral-500">{k.label}</p>
            <p className={cn("mt-2 font-display text-2xl font-bold tabular-nums", k.tone)}>
              {k.value}
            </p>
            <p className="mt-1 text-xs text-neutral-500 tabular-nums">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* Actionable Pending Requests */}
      {pendingRequests.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-neutral-950">
              Нові запити на бронювання ({pendingRequests.length})
            </h2>
            <Link to="/host/bookings" className="text-sm font-medium text-[#0F4C45] hover:underline">
              Усі бронювання
            </Link>
          </div>
          <div className="divide-y divide-neutral-200/80 overflow-hidden rounded-3xl border border-amber-200/70 bg-white/90 shadow-xs">
            {pendingRequests.slice(0, 5).map((b) => {
              const listing = myListings.find((l) => l.id === b.listingId);
              const guest = app.users.find(
                (u) => u.id === b.travelerId || (b.travelerUid && u.uid === b.travelerUid),
              );
              return (
                <div key={b.id} className="space-y-3 p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="font-display text-base font-semibold text-neutral-950">
                        {listing?.title ?? "Об'єкт"}
                      </p>
                      <p className="mt-0.5 text-sm text-neutral-600 tabular-nums">
                        {guest?.name ?? "Гість"} · {fmtRange(b.from, b.to)} · {b.guests} гост. ·{" "}
                        <span className="font-semibold text-neutral-950">{money(b.total)}</span>
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleConfirm(b.id)}
                        className="h-10 rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35]"
                      >
                        <Check className="size-4" /> Підтвердити
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setRejectingId(b.id)}
                        className="h-10 rounded-xl border-red-200 text-red-700 hover:bg-red-50"
                      >
                        <X className="size-4" /> Відхилити
                      </Button>
                    </div>
                  </div>
                  {rejectingId === b.id && (
                    <div className="flex flex-col gap-2 rounded-2xl bg-red-50/70 p-3 sm:flex-row">
                      <Input
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Причина відхилення (напр. дати вже зайняті)"
                        className="h-10 rounded-xl bg-white"
                      />
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => handleReject(b.id)}
                          className="h-10 rounded-xl"
                        >
                          Підтвердити
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setRejectingId(null)}
                          className="h-10 rounded-xl"
                        >
                          Скасувати
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Upcoming Check-ins */}
      {upcomingCheckIns.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-neutral-950">
              Найближчі заїзди
            </h2>
            <Link to="/host/bookings" className="text-sm font-medium text-[#0F4C45] hover:underline">
              Керувати бронюваннями
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {upcomingCheckIns.map((b) => {
              const listing = myListings.find((l) => l.id === b.listingId);
              const guest = app.users.find(
                (u) => u.id === b.travelerId || (b.travelerUid && u.uid === b.travelerUid),
              );
              return (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-white/80 bg-white/85 p-4 shadow-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-neutral-950">
                      {listing?.title ?? "Об'єкт"}
                    </p>
                    <p className="text-xs text-neutral-600 tabular-nums">
                      {guest?.name ?? "Гість"} · {fmtRange(b.from, b.to)} · {b.guests} гост.
                    </p>
                  </div>
                  <p className="shrink-0 font-display text-sm font-bold text-neutral-950 tabular-nums">
                    {money(b.total)}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* My Properties Preview */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-neutral-950">Мої об&apos;єкти</h2>
          {myListings.length > 0 && (
            <Link to="/host/listings" className="text-sm font-medium text-[#0F4C45] hover:underline">
              Усі об&apos;єкти ({myListings.length})
            </Link>
          )}
        </div>

        {myListings.length === 0 ? (
          <div className="glass-sheet rounded-3xl p-10 text-center">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#0F4C45]/10 text-[#0F4C45]">
              <Building2 className="size-6" />
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold text-neutral-950">
              Додайте перший об&apos;єкт житла
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-neutral-600">
              Опублікуйте квартиру, котедж, глемпінг або кемпінг на карті України та отримуйте
              прямі бронювання.
            </p>
            <Button
              type="button"
              onClick={handleAdd}
              className="mt-6 h-11 rounded-xl bg-[#0F4C45] px-6 text-white hover:bg-[#0B3B35]"
            >
              <Plus className="size-4" /> Додати об&apos;єкт
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {myListings.slice(0, 6).map((l) => {
              const effPct = resolveEffectiveCommissionPct(app.settings, l, me);
              return (
                <div
                  key={l.id}
                  className="overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs backdrop-blur-sm"
                >
                  <div className="aspect-[16/10] bg-neutral-200">
                    {l.photos?.[0] && (
                      <img
                        src={l.photos[0]}
                        alt={l.title}
                        referrerPolicy="no-referrer"
                        className="size-full object-cover"
                      />
                    )}
                  </div>
                  <div className="space-y-3 p-4">
                    <div>
                      <p className="text-xs text-neutral-500">
                        <ListingStatusLabel status={l.status} /> · {l.city} · Комісія {effPct}%
                      </p>
                      <h3 className="mt-0.5 truncate font-display text-base font-semibold text-neutral-950">
                        {l.title}
                      </h3>
                      <p className="mt-1 text-sm font-semibold text-neutral-950 tabular-nums">
                        {money(l.price)} <span className="font-normal text-neutral-500">/ ніч</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          try {
                            editListingAsDraft(l.id);
                            void navigate({ to: "/host/listings/$id/edit", params: { id: l.id } });
                          } catch (err) {
                            toast.error(
                              err instanceof Error ? err.message : "Не вдалося відкрити редагування",
                            );
                          }
                        }}
                        className="h-9 flex-1 rounded-xl bg-white"
                      >
                        <Pencil className="size-3.5" /> Редагувати
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void navigate({ to: "/host/calendar" })}
                        className="h-9 rounded-xl bg-white"
                      >
                        <Calendar className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export function HostListingsPage() {
  const app = useApp();
  const navigate = useNavigate();
  const me = currentUser(app);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "published" | "pending" | "paused">("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const myListings = useMemo(
    () => app.listings.filter((l) => !isListingDeleted(l) && isOwnerOfListing(l, me)),
    [app.listings, me],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return myListings.filter((l) => {
      if (filter === "published" && l.status !== "published") return false;
      if (filter === "pending" && l.status !== "pending" && l.status !== "moderation") return false;
      if (filter === "paused" && l.status !== "paused") return false;
      if (q && !`${l.title} ${l.city}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [myListings, filter, query]);

  const handleAdd = () => {
    startNewDraft();
    void navigate({ to: "/host/add" });
  };

  const handleTogglePause = (id: string, currentlyPaused: boolean) => {
    try {
      hostPause(id, !currentlyPaused);
      toast.success(currentlyPaused ? "Об'єкт знову активний" : "Об'єкт поставлено на паузу");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося змінити статус");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteListing(id);
      setConfirmDeleteId(null);
      toast.success("Об'єкт видалено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося видалити об'єкт");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
            Мої об&apos;єкти
          </h1>
          <p className="mt-1 text-sm text-neutral-600 tabular-nums">Усього: {myListings.length}</p>
        </div>
        <Button
          type="button"
          onClick={handleAdd}
          className="h-11 rounded-xl bg-[#0F4C45] px-5 font-semibold text-white hover:bg-[#0B3B35]"
        >
          <Plus className="size-4" /> Додати об&apos;єкт
        </Button>
      </div>

      {myListings.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex flex-wrap rounded-xl border border-neutral-200/80 bg-white/75 p-1">
            {(
              [
                { id: "all", label: "Усі" },
                { id: "published", label: "Опубліковані" },
                { id: "pending", label: "На модерації" },
                { id: "paused", label: "На паузі" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={cn(
                  "min-h-[36px] rounded-lg px-3.5 text-sm font-medium transition-colors",
                  filter === t.id
                    ? "bg-neutral-950 text-white"
                    : "text-neutral-600 hover:text-neutral-950",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Пошук за назвою або містом…"
            className="h-10 rounded-xl bg-white sm:w-64"
          />
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="glass-sheet rounded-3xl p-10 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#0F4C45]/10 text-[#0F4C45]">
            <Building2 className="size-6" />
          </div>
          <h2 className="mt-4 font-display text-lg font-semibold text-neutral-950">
            Поки що немає об&apos;єктів
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-neutral-600">
            Створіть оголошення з фото, ціною та координатами на карті України.
          </p>
          <Button
            type="button"
            onClick={handleAdd}
            className="mt-6 h-11 rounded-xl bg-[#0F4C45] px-6 text-white hover:bg-[#0B3B35]"
          >
            <Plus className="size-4" /> Додати об&apos;єкт
          </Button>
        </div>
      ) : (
        <div className="divide-y divide-neutral-200/80 overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs backdrop-blur-md">
          {filtered.map((l) => {
            const isPaused = l.status === "paused";
            const effPct = resolveEffectiveCommissionPct(app.settings, l, me);
            return (
              <div
                key={l.id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 gap-4">
                  <div className="h-20 w-24 shrink-0 overflow-hidden rounded-2xl bg-neutral-200">
                    {l.photos?.[0] && (
                      <img
                        src={l.photos[0]}
                        alt={l.title}
                        referrerPolicy="no-referrer"
                        className="size-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs text-neutral-500">
                      <ListingStatusLabel status={l.status} /> · {l.city} · до {l.guests} гост. ·
                      Комісія {effPct}%
                    </p>
                    <h3 className="truncate font-display text-base font-semibold text-neutral-950">
                      {l.title}
                    </h3>
                    <p className="text-sm font-semibold text-neutral-950 tabular-nums">
                      {money(l.price)} <span className="font-normal text-neutral-500">/ ніч</span> ·
                      мін. {l.minNights} ноч.
                    </p>
                    {l.moderationNote && (
                      <p className="text-xs text-amber-800">Модерація: {l.moderationNote}</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      try {
                        editListingAsDraft(l.id);
                        void navigate({ to: "/host/listings/$id/edit", params: { id: l.id } });
                      } catch (err) {
                        toast.error(
                          err instanceof Error ? err.message : "Не вдалося відкрити редагування",
                        );
                      }
                    }}
                    className="h-10 rounded-xl bg-white"
                  >
                    <Pencil className="size-4" /> Редагувати
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void navigate({ to: "/host/calendar" })}
                    className="h-10 rounded-xl bg-white"
                  >
                    <Calendar className="size-4" /> Календар
                  </Button>

                  {(l.status === "published" || isPaused) && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleTogglePause(l.id, isPaused)}
                      className="h-10 rounded-xl bg-white"
                    >
                      {isPaused ? <Play className="size-4" /> : <Pause className="size-4" />}
                      {isPaused ? "Активувати" : "Пауза"}
                    </Button>
                  )}

                  <Button asChild size="sm" variant="ghost" className="h-10 rounded-xl">
                    <Link to="/listing/$id" params={{ id: l.id }}>
                      <ExternalLink className="size-4" />
                    </Link>
                  </Button>

                  {confirmDeleteId === l.id ? (
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        onClick={() => void handleDelete(l.id)}
                        className="h-10 rounded-xl"
                      >
                        Видалити
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setConfirmDeleteId(null)}
                        className="h-10 rounded-xl"
                      >
                        Ні
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setConfirmDeleteId(l.id)}
                      className="h-10 rounded-xl text-red-700 hover:bg-red-50"
                      aria-label="Видалити об'єкт"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function HostEditListingPage({ listingId }: { listingId: string }) {
  const app = useApp();
  const session = useAuthSession();
  const catalogSync = useCatalogSync();
  const me = currentUser(app);
  const [loadError, setLoadError] = useState<string | null>(null);
  const savedListingIdRef = useRef<string | null>(null);
  const isLeavingAfterSave = savedListingIdRef.current === listingId;

  const listing = useMemo(
    () => app.listings.find((l) => l.id === listingId && !isListingDeleted(l)),
    [app.listings, listingId],
  );

  const isAdminActor = Boolean(
    session.isAdmin || (import.meta.env.MODE === "test" && app.role === "admin"),
  );
  const canManage = Boolean(listing && (isAdminActor || isOwnerOfListing(listing, me)));
  const isBlockedForHost = Boolean(listing && listing.status === "blocked" && !isAdminActor);
  const isSyncPending = Boolean(
    session.syncing || catalogSync.status === "loading" || catalogSync.refreshing,
  );

  useEffect(() => {
    setLoadError(null);
  }, [listingId]);

  useEffect(() => {
    if (savedListingIdRef.current === listingId) return;
    if (!listing || !canManage || isBlockedForHost) return;
    if (app.draft?.listingId === listingId) return;
    try {
      editListingAsDraft(listingId);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Не вдалося підготувати дані об'єкта до редагування",
      );
    }
  }, [listing, canManage, isBlockedForHost, listingId, app.draft?.listingId]);

  if (!listing && isSyncPending) {
    return (
      <div
        className="flex min-h-[40vh] w-full flex-col items-center justify-center gap-3 p-6"
        role="status"
        aria-live="polite"
      >
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#085C5E]/20 border-t-[#085C5E]" />
        <p className="text-sm text-neutral-600">Завантаження даних об&apos;єкта…</p>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="glass-sheet rounded-3xl p-8 text-center">
        <h2 className="font-display text-lg font-semibold text-neutral-950">
          Об&apos;єкт не знайдено
        </h2>
        <p className="mt-2 text-sm text-neutral-600">
          Можливо, оголошення було видалено або посилання застаріло.
        </p>
        <Button asChild className="mt-4 h-10 rounded-xl bg-[#0F4C45] text-white">
          <Link to="/host/listings">Повернутися до моїх об&apos;єктів</Link>
        </Button>
      </div>
    );
  }

  if (!canManage) {
    return (
      <div className="glass-sheet rounded-3xl p-8 text-center">
        <h2 className="font-display text-lg font-semibold text-neutral-950">
          Доступ до редагування обмежено
        </h2>
        <p className="mt-2 text-sm text-neutral-600">
          Ви можете редагувати лише власні об&apos;єкти розміщення.
        </p>
        <Button asChild className="mt-4 h-10 rounded-xl bg-[#0F4C45] text-white">
          <Link to="/host/listings">Повернутися до моїх об&apos;єктів</Link>
        </Button>
      </div>
    );
  }

  if (isBlockedForHost) {
    return (
      <div className="glass-sheet rounded-3xl p-8 text-center">
        <h2 className="font-display text-lg font-semibold text-neutral-950">
          Об&apos;єкт заблоковано адміністратором
        </h2>
        <p className="mt-2 text-sm text-neutral-600">
          {listing.moderationNote ||
            "Заблоковане оголошення може змінити або відновити лише адміністратор ROVVELA CONTROL."}
        </p>
        <Button asChild className="mt-4 h-10 rounded-xl bg-[#0F4C45] text-white">
          <Link to="/host/listings">Повернутися до моїх об&apos;єктів</Link>
        </Button>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="glass-sheet rounded-3xl p-8 text-center">
        <h2 className="font-display text-lg font-semibold text-neutral-950">
          Не вдалося відкрити редагування
        </h2>
        <p className="mt-2 text-sm text-neutral-600">{loadError}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2.5">
          <Button
            type="button"
            className="h-10 rounded-xl bg-[#0F4C45] text-white"
            onClick={() => {
              savedListingIdRef.current = null;
              setLoadError(null);
              try {
                editListingAsDraft(listingId);
              } catch (err) {
                setLoadError(err instanceof Error ? err.message : "Помилка завантаження");
              }
            }}
          >
            Спробувати ще раз
          </Button>
          <Button asChild variant="outline" className="h-10 rounded-xl bg-white">
            <Link to="/host/listings">До моїх об&apos;єктів</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!isLeavingAfterSave && app.draft?.listingId !== listingId) {
    return (
      <div
        className="flex min-h-[40vh] w-full flex-col items-center justify-center gap-3 p-6"
        role="status"
        aria-live="polite"
      >
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#085C5E]/20 border-t-[#085C5E]" />
        <p className="text-sm text-neutral-600">Підготовка форми редагування…</p>
      </div>
    );
  }

  return (
    <ListingWizard
      key={`edit-${listingId}`}
      expectedListingId={listingId}
      onSaved={() => {
        savedListingIdRef.current = listingId;
      }}
      onExit={() => {
        savedListingIdRef.current = listingId;
      }}
    />
  );
}
