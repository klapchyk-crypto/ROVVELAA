import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Compass,
  Heart,
  Luggage,
  MapPin,
  MessageSquare,
  ShieldAlert,
  Star,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  CATEGORIES,
  CATEGORY_MAP,
  DIRECT_PAYMENT_METHOD_LABELS,
  HOST_PAYMENT_STATUS_LABELS,
} from "@/modules/shared/catalog";
import { fmtDate, guestsLabel, money, nightsLabel, toISODate } from "@/modules/shared/format";
import { isVisibleToTravelers } from "@/modules/shared/rules";
import {
  addReview,
  cancelBookingWithPolicyRefund,
  currentUser,
  isTravelerOfRecord,
  openBookingDispute,
  sendTravelerMessage,
  submitStayConfirmation,
  toggleFavorite,
  useApp,
} from "@/modules/shared/store";
import type { Booking, BookingDisputeType, CategoryId } from "@/modules/shared/types";
import { ConfirmDialog, type PendingAction } from "@/modules/shared/ui/confirm";
import {
  BookingStatusText,
  EmptyView,
  FieldRow,
  MetricStrip,
  PageTitle,
  PhotoFrame,
  SearchField,
  SegmentedFilter,
  Surface,
  WorkspacePage,
  wsSelect,
  wsTextarea,
} from "../core/ui";

function daysUntil(isoDate: string): number {
  const today = Date.parse(`${toISODate(new Date())}T00:00:00Z`);
  const target = Date.parse(`${isoDate}T00:00:00Z`);
  return Math.round((target - today) / 86_400_000);
}

/* ============================================================================
 * 1. ГОЛОВНА — Traveler Overview Dashboard
 * ==========================================================================*/
export function TravelerHomePage() {
  const app = useApp();
  const me = currentUser(app);
  const disabledRegions = useMemo(
    () => app.regions.filter((r) => !r.enabled).map((r) => r.id),
    [app.regions],
  );

  const myBookings = useMemo(
    () =>
      me
        ? app.bookings
            .filter((b) => isTravelerOfRecord(b, me))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [app.bookings, me],
  );

  const todayIso = toISODate(new Date());
  const upcoming = myBookings
    .filter(
      (b) =>
        ["confirmed", "checked_in", "pending", "awaiting_payment"].includes(b.status) &&
        b.to >= todayIso,
    )
    .sort((a, b) => a.from.localeCompare(b.from));

  const nextTrip = upcoming[0];
  const nextListing = nextTrip ? app.listings.find((l) => l.id === nextTrip.listingId) : undefined;
  const nextHost = nextTrip
    ? app.users.find(
        (u) => u.id === nextTrip.hostId || (nextTrip.hostUid && u.uid === nextTrip.hostUid),
      )
    : undefined;

  const completedCount = myBookings.filter((b) => b.status === "completed").length;
  const unreadMessages = me
    ? app.threads.filter(
        (t) => (t.travelerId === me.id || (me.uid && t.travelerUid === me.uid)) && t.unread,
      ).length
    : 0;

  const visibleFavoriteListings = app.listings.filter(
    (l) =>
      app.favorites.includes(l.id) &&
      isVisibleToTravelers(l, app.disabledCategories, disabledRegions),
  );
  const favoriteListings = visibleFavoriteListings.slice(0, 3);

  const firstName = (me?.name ?? "Мандрівнику").split(" ")[0];

  return (
    <WorkspacePage>
      <PageTitle
        title={`Вітаємо, ${firstName}`}
        subtitle="Усі ваші подорожі, бронювання, збережені місця та листування з власниками в одному просторі."
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to="/account/bookings">Усі бронювання</Link>
          </Button>
        }
      />

      <MetricStrip
        columns={4}
        items={[
          {
            label: "Активні поїздки",
            value: upcoming.length,
            hint: upcoming[0] ? `Найближча: ${fmtDate(upcoming[0].from)}` : "Немає запланованих",
          },
          {
            label: "Завершені подорожі",
            value: completedCount,
            hint: `Усього бронювань: ${myBookings.length}`,
          },
          {
            label: "Збережене житло",
            value: visibleFavoriteListings.length,
            hint: "У вашій колекції обраного",
          },
          {
            label: "Нові повідомлення",
            value: unreadMessages,
            tone: unreadMessages > 0 ? "positive" : "default",
            hint: "Діалоги з власниками",
          },
        ]}
      />

      {/* Featured Upcoming Journey */}
      <Surface
        title="Найближча поїздка"
        subtitle={nextTrip ? "Деталі вашого наступного заїзду" : "Заплануйте наступний відпочинок"}
        action={
          nextTrip ? (
            <Button variant="outline" size="sm" asChild>
              <Link to="/account/trips">Усі поїздки</Link>
            </Button>
          ) : undefined
        }
      >
        {nextTrip && nextListing ? (
          <div className="grid gap-6 md:grid-cols-[260px_1fr] items-stretch">
            <PhotoFrame
              src={nextListing.photos[0]}
              alt={nextListing.title}
              className="aspect-[4/3] w-full rounded-lg md:h-full md:aspect-auto"
            />
            <div className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <BookingStatusText status={nextTrip.status} />
                  <span aria-hidden="true">·</span>
                  <span>{CATEGORY_MAP[nextListing.category]?.label}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {daysUntil(nextTrip.from) > 0
                      ? `Заїзд через ${daysUntil(nextTrip.from)} дн.`
                      : "Триває зараз"}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-xl font-semibold text-slate-950">
                  {nextListing.title}
                </h3>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
                  <MapPin className="size-4 text-slate-400" />
                  {nextListing.city}, {nextListing.address}
                </p>

                <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-slate-500">Дати проживання</p>
                    <p className="mt-0.5 font-medium tabular-nums text-slate-900">
                      {fmtDate(nextTrip.from, false)} — {fmtDate(nextTrip.to)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Умови та гості</p>
                    <p className="mt-0.5 font-medium tabular-nums text-slate-900">
                      {nextTrip.nights} {nightsLabel(nextTrip.nights)} · {nextTrip.guests}{" "}
                      {guestsLabel(nextTrip.guests)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Вартість (оплата на місці)</p>
                    <p className="mt-0.5 font-semibold tabular-nums text-slate-950">
                      {money(nextTrip.total, nextTrip.currency ?? "UAH")}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <p className="text-xs text-slate-500">
                  Власник:{" "}
                  <span className="font-medium text-slate-800">{nextHost?.name ?? "—"}</span>
                  {nextHost?.phone ? ` · ${nextHost.phone}` : ""}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" asChild>
                    <Link to="/listing/$id" params={{ id: nextListing.id }}>
                      Сторінка об&apos;єкта
                    </Link>
                  </Button>
                  <Button size="sm" className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]" asChild>
                    <Link to="/account/messages">
                      <MessageSquare className="size-4" /> Написати власнику
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <EmptyView
            icon={Compass}
            title="Поки немає запланованих поїздок"
            description="Оберіть затишний котедж у Карпатах, апартаменти у Львові чи глемпінг біля озера — усі бронювання з'являться тут."
            action={
              <Button className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]" asChild>
                <Link to="/">Перейти до каталогу</Link>
              </Button>
            }
          />
        )}
      </Surface>

      {/* Two-column secondary strip: Recent bookings + Favorites preview */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Surface
          title="Останні бронювання"
          action={
            <Link
              to="/account/bookings"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0F4C45] hover:underline"
            >
              Дивитись усі <ArrowRight className="size-3.5" />
            </Link>
          }
          noPadding
        >
          {myBookings.length === 0 ? (
            <EmptyView
              icon={CalendarCheck}
              title="Історія бронювань порожня"
              description="Створіть перше бронювання у каталозі ROVVELA."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {myBookings.slice(0, 4).map((b) => {
                const listing = app.listings.find((l) => l.id === b.listingId);
                return (
                  <div key={b.id} className="flex items-center gap-3.5 px-5 py-3.5">
                    <PhotoFrame
                      src={listing?.photos[0]}
                      alt={listing?.title ?? "Об'єкт"}
                      className="size-12 shrink-0 rounded-lg"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {listing?.title ?? b.listingId}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                        {fmtDate(b.from, false)} – {fmtDate(b.to)} ·{" "}
                        {money(b.total, b.currency ?? "UAH")}
                      </p>
                    </div>
                    <BookingStatusText status={b.status} />
                  </div>
                );
              })}
            </div>
          )}
        </Surface>

        <Surface
          title="Обрані об'єкти"
          action={
            <Link
              to="/account/favorites"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0F4C45] hover:underline"
            >
              Усі збережені <ArrowRight className="size-3.5" />
            </Link>
          }
          noPadding
        >
          {favoriteListings.length === 0 ? (
            <EmptyView
              icon={Heart}
              title="Список обраного порожній"
              description="Натискайте серце на картках житла, щоб швидко повертатися до найкращих варіантів."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {favoriteListings.map((l) => (
                <Link
                  key={l.id}
                  to="/listing/$id"
                  params={{ id: l.id }}
                  className="flex items-center gap-3.5 px-5 py-3.5 transition-colors hover:bg-slate-50"
                >
                  <PhotoFrame
                    src={l.photos[0]}
                    alt={l.title}
                    className="size-12 shrink-0 rounded-lg"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{l.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {l.city} · {CATEGORY_MAP[l.category]?.label}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-900">
                    {money(l.price, l.currency)}
                    <span className="text-xs font-normal text-slate-400">/ніч</span>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Surface>
      </div>
    </WorkspacePage>
  );
}

/* ============================================================================
 * 2. МОЇ ПОЇЗДКИ — Trips Timeline & Itinerary Detail Modal
 * ==========================================================================*/
export function TravelerTripsPage() {
  const app = useApp();
  const me = currentUser(app);
  const [tab, setTab] = useState<"upcoming" | "past" | "all">("upcoming");
  const [selected, setSelected] = useState<Booking | null>(null);

  const todayIso = toISODate(new Date());
  const myBookings = useMemo(
    () =>
      me
        ? app.bookings
            .filter(
              (b) =>
                isTravelerOfRecord(b, me) && b.status !== "cancelled" && b.status !== "rejected",
            )
            .sort((a, b) => a.from.localeCompare(b.from))
        : [],
    [app.bookings, me],
  );

  const upcoming = myBookings.filter((b) => b.to >= todayIso && b.status !== "completed");
  const past = myBookings
    .filter((b) => b.to < todayIso || b.status === "completed")
    .sort((a, b) => b.from.localeCompare(a.from));

  const visible = tab === "upcoming" ? upcoming : tab === "past" ? past : myBookings;
  const selectedListing = selected
    ? app.listings.find((l) => l.id === selected.listingId)
    : undefined;
  const selectedHost = selected
    ? app.users.find(
        (u) => u.id === selected.hostId || (selected.hostUid && u.uid === selected.hostUid),
      )
    : undefined;

  return (
    <WorkspacePage>
      <PageTitle
        title="Мої поїздки"
        subtitle="Маршрути майбутніх подорожей, контакти власників, часи заїзду та архів завершених поїздок."
      />

      <SegmentedFilter
        value={tab}
        onChange={setTab}
        options={[
          { value: "upcoming", label: "Заплановані", count: upcoming.length },
          { value: "past", label: "Завершені", count: past.length },
          { value: "all", label: "Усі поїздки", count: myBookings.length },
        ]}
      />

      {visible.length === 0 ? (
        <Surface>
          <EmptyView
            icon={Luggage}
            title="Поїздок у цьому розділі немає"
            description="Щойно ви забронюєте житло, маршрут поїздки з адресою та контактами власника з'явиться тут."
            action={
              <Button className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]" asChild>
                <Link to="/">Шукати житло</Link>
              </Button>
            }
          />
        </Surface>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visible.map((b) => {
            const listing = app.listings.find((l) => l.id === b.listingId);
            const host = app.users.find(
              (u) => u.id === b.hostId || (b.hostUid && u.uid === b.hostUid),
            );
            return (
              <div
                key={b.id}
                className="flex flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white transition-colors hover:border-slate-300"
              >
                <div className="flex gap-4 p-4">
                  <PhotoFrame
                    src={listing?.photos[0]}
                    alt={listing?.title ?? "Поїздка"}
                    className="size-24 shrink-0 rounded-lg"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <BookingStatusText status={b.status} />
                      <span className="text-xs text-slate-400 tabular-nums">
                        #{b.id.slice(0, 8)}
                      </span>
                    </div>
                    <h3 className="mt-1 truncate font-display text-base font-semibold text-slate-950">
                      {listing?.title ?? b.listingId}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {listing?.city ?? "Україна"} · {fmtDate(b.from, false)} – {fmtDate(b.to)}
                    </p>
                    <p className="mt-2 text-xs text-slate-600 tabular-nums">
                      {b.nights} {nightsLabel(b.nights)} · {b.guests} {guestsLabel(b.guests)} ·{" "}
                      <span className="font-semibold text-slate-900">
                        {money(b.total, b.currency ?? "UAH")}
                      </span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-4 py-2.5 text-xs">
                  <span className="truncate text-slate-500">
                    Власник:{" "}
                    <strong className="font-medium text-slate-700">{host?.name ?? "—"}</strong>
                  </span>
                  <Button variant="ghost" size="sm" onClick={() => setSelected(b)}>
                    Деталі маршруту
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={Boolean(selected)} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-lg">
          <DialogTitle>{selectedListing?.title ?? "Деталі поїздки"}</DialogTitle>
          <DialogDescription>
            {selected
              ? `Бронювання #${selected.id} · ${fmtDate(selected.from)} — ${fmtDate(selected.to)}`
              : ""}
          </DialogDescription>
          {selected && (
            <div className="mt-3 space-y-4 text-sm">
              {selectedListing?.photos[0] && (
                <PhotoFrame
                  src={selectedListing.photos[0]}
                  alt={selectedListing.title}
                  className="h-44 w-full rounded-lg"
                />
              )}
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 p-3.5">
                <div>
                  <p className="text-xs text-slate-500">Заїзд</p>
                  <p className="font-medium tabular-nums">
                    {fmtDate(selected.from)}{" "}
                    {selectedListing?.checkIn ? `з ${selectedListing.checkIn}` : ""}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Виїзд</p>
                  <p className="font-medium tabular-nums">
                    {fmtDate(selected.to)}{" "}
                    {selectedListing?.checkOut ? `до ${selectedListing.checkOut}` : ""}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Адреса</p>
                  <p className="font-medium">
                    {selectedListing ? `${selectedListing.city}, ${selectedListing.address}` : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Сума до сплати</p>
                  <p className="font-semibold tabular-nums">
                    {money(selected.total, selected.currency ?? "UAH")}
                  </p>
                </div>
              </div>
              {selectedHost && (
                <div className="rounded-lg border border-slate-200 p-3.5">
                  <p className="text-xs text-slate-500">Контакти власника</p>
                  <p className="mt-0.5 font-medium text-slate-900">{selectedHost.name}</p>
                  <p className="text-xs text-slate-600">
                    {selectedHost.phone || "Телефон не вказано"} · {selectedHost.email}
                  </p>
                </div>
              )}
              <div className="flex flex-wrap justify-end gap-2">
                {selectedListing && (
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/listing/$id" params={{ id: selectedListing.id }}>
                      Відкрити об&apos;єкт
                    </Link>
                  </Button>
                )}
                <Button size="sm" className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]" asChild>
                  <Link to="/account/messages">Перейти в чат</Link>
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </WorkspacePage>
  );
}

/* ============================================================================
 * 3. БРОНЮВАННЯ — Full Bookings Lifecycle Management
 * ==========================================================================*/
export function TravelerBookingsPage() {
  const app = useApp();
  const me = currentUser(app);
  const [statusTab, setStatusTab] = useState<"all" | "active" | "completed" | "cancelled">("all");
  const [query, setQuery] = useState("");
  const [confirmAction, setConfirmAction] = useState<PendingAction | null>(null);
  const [reviewBooking, setReviewBooking] = useState<Booking | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [disputeBooking, setDisputeBooking] = useState<Booking | null>(null);
  const [disputeType, setDisputeType] = useState<BookingDisputeType>("stay");
  const [disputeReason, setDisputeReason] = useState("");
  const [chatBooking, setChatBooking] = useState<Booking | null>(null);
  const [chatText, setChatText] = useState("");

  const myBookings = useMemo(
    () =>
      me
        ? app.bookings
            .filter((b) => isTravelerOfRecord(b, me))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [app.bookings, me],
  );

  const activeStatuses = [
    "pending",
    "awaiting_payment",
    "confirmed",
    "checked_in",
    "awaiting_stay_confirmation",
    "needs_review",
  ];

  const counts = {
    all: myBookings.length,
    active: myBookings.filter((b) => activeStatuses.includes(b.status)).length,
    completed: myBookings.filter((b) => b.status === "completed").length,
    cancelled: myBookings.filter((b) => ["cancelled", "rejected", "no_show"].includes(b.status))
      .length,
  };

  const filtered = myBookings.filter((b) => {
    if (statusTab === "active" && !activeStatuses.includes(b.status)) return false;
    if (statusTab === "completed" && b.status !== "completed") return false;
    if (statusTab === "cancelled" && !["cancelled", "rejected", "no_show"].includes(b.status))
      return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      const listing = app.listings.find((l) => l.id === b.listingId);
      const hay = `${b.id} ${listing?.title ?? ""} ${listing?.city ?? ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewBooking) return;
    try {
      addReview(reviewBooking.listingId, reviewRating, reviewText);
      toast.success("Дякуємо! Ваш відгук опубліковано");
      setReviewBooking(null);
      setReviewText("");
      setReviewRating(5);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося додати відгук");
    }
  };

  const handleDisputeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!disputeBooking) return;
    try {
      openBookingDispute(disputeBooking.id, disputeType, disputeReason);
      toast.success("Звернення по бронюванню передано адміністрації ROVVELA");
      setDisputeBooking(null);
      setDisputeReason("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося відкрити спір");
    }
  };

  const handleQuickChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatBooking || !chatText.trim()) return;
    try {
      sendTravelerMessage(chatBooking.listingId, chatText.trim());
      toast.success("Повідомлення надіслано власнику");
      setChatBooking(null);
      setChatText("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Помилка надсилання");
    }
  };

  return (
    <WorkspacePage>
      <PageTitle
        title="Бронювання"
        subtitle="Керуйте статусами заявок, підтверджуйте проживання, залишайте відгуки або скасовуйте поїздки."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedFilter
          value={statusTab}
          onChange={setStatusTab}
          options={[
            { value: "all", label: "Усі", count: counts.all },
            { value: "active", label: "Активні", count: counts.active },
            { value: "completed", label: "Завершені", count: counts.completed },
            { value: "cancelled", label: "Скасовані", count: counts.cancelled },
          ]}
        />
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Пошук за об'єктом або ID…"
          className="sm:w-64"
        />
      </div>

      <Surface noPadding>
        {filtered.length === 0 ? (
          <EmptyView
            icon={CalendarCheck}
            title="Бронювань не знайдено"
            description="Спробуйте змінити фільтр або оберіть нове житло в каталозі."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((b) => {
              const listing = app.listings.find((l) => l.id === b.listingId);
              const canCancel = ["pending", "awaiting_payment", "confirmed"].includes(b.status);
              const needsStayConfirm =
                ["confirmed", "checked_in", "awaiting_stay_confirmation"].includes(b.status) &&
                (!b.travelerStayConfirmation || b.travelerStayConfirmation === "pending");
              const alreadyReviewed = app.reviews.some(
                (r) =>
                  r.listingId === b.listingId &&
                  (r.authorId === me?.id || (me?.uid && r.authorUid === me.uid)),
              );

              return (
                <div key={b.id} className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center">
                  <div className="flex min-w-0 flex-1 gap-4">
                    <PhotoFrame
                      src={listing?.photos[0]}
                      alt={listing?.title ?? "Об'єкт"}
                      className="size-20 shrink-0 rounded-lg"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <BookingStatusText status={b.status} />
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">#{b.id.slice(0, 8)}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {HOST_PAYMENT_STATUS_LABELS[b.hostPaymentStatus ?? "awaiting_onsite"]}
                        </span>
                      </div>
                      <Link
                        to="/listing/$id"
                        params={{ id: b.listingId }}
                        className="mt-1 block truncate font-display text-base font-semibold text-slate-950 hover:text-[#0F4C45]"
                      >
                        {listing?.title ?? b.listingId}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
                        {fmtDate(b.from)} — {fmtDate(b.to)} · {b.nights} {nightsLabel(b.nights)} ·{" "}
                        {b.guests} {guestsLabel(b.guests)}
                        {b.paymentMethod
                          ? ` · ${DIRECT_PAYMENT_METHOD_LABELS[b.paymentMethod]}`
                          : ""}
                      </p>
                      {(b.hostStayConfirmation === "confirmed" ||
                        b.travelerStayConfirmation === "confirmed") && (
                        <p className="mt-1 text-xs font-medium text-[#0F4C45]">
                          {b.hostStayConfirmation === "confirmed" &&
                          b.travelerStayConfirmation === "confirmed"
                            ? "Обидві сторони підтвердили проживання та пряму оплату"
                            : b.travelerStayConfirmation === "confirmed"
                              ? "Ви підтвердили проживання та оплату · очікуємо підтвердження власника"
                              : "Власник підтвердив проживання та оплату · очікує вашого підтвердження"}
                        </p>
                      )}
                      {(b.rejectionReason || b.refundReason || b.disputeReason) && (
                        <p className="mt-1.5 text-xs text-amber-700">
                          Примітка: {b.disputeReason || b.refundReason || b.rejectionReason}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
                    <div className="text-left lg:text-right">
                      <p className="font-display text-lg font-semibold tabular-nums text-slate-950">
                        {money(b.total, b.currency ?? "UAH")}
                      </p>
                      <p className="text-[11px] text-slate-500">Створено {fmtDate(b.createdAt)}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button variant="outline" size="sm" onClick={() => setChatBooking(b)}>
                        <MessageSquare className="size-3.5" /> Чат
                      </Button>
                      {needsStayConfirm && (
                        <Button
                          size="sm"
                          className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                          onClick={() => {
                            try {
                              const res = submitStayConfirmation(b.id, "traveler", "confirmed");
                              toast.success(
                                res.status === "completed"
                                  ? "Проживання та оплату підтверджено обома сторонами"
                                  : "Ваше підтвердження зафіксовано — очікуємо підтвердження власника",
                              );
                            } catch (err) {
                              toast.error(
                                err instanceof Error ? err.message : "Помилка підтвердження",
                              );
                            }
                          }}
                        >
                          <CheckCircle2 className="size-3.5" /> Підтвердити проживання та оплату
                        </Button>
                      )}
                      {b.status === "completed" && !alreadyReviewed && (
                        <Button size="sm" variant="outline" onClick={() => setReviewBooking(b)}>
                          <Star className="size-3.5" /> Залишити відгук
                        </Button>
                      )}
                      {!["cancelled", "rejected"].includes(b.status) && !b.disputeOpenedAt && (
                        <Button size="sm" variant="ghost" onClick={() => setDisputeBooking(b)}>
                          <ShieldAlert className="size-3.5" /> Спір
                        </Button>
                      )}
                      {canCancel && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                          onClick={() =>
                            setConfirmAction({
                              title: "Скасувати бронювання?",
                              description: `Ви впевнені, що хочете скасувати бронювання «${listing?.title ?? b.id}»? Дати будуть автоматично звільнені.`,
                              confirmLabel: "Скасувати бронювання",
                              destructive: true,
                              reasonLabel: "Причина скасування",
                              onConfirm: (reason) => {
                                void cancelBookingWithPolicyRefund(b.id, "traveler", reason)
                                  .then(() => toast.success("Бронювання скасовано"))
                                  .catch((err) =>
                                    toast.error(
                                      err instanceof Error ? err.message : "Не вдалося скасувати",
                                    ),
                                  );
                              },
                            })
                          }
                        >
                          <XCircle className="size-3.5" /> Скасувати
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Surface>

      {/* Review Dialog */}
      <Dialog open={Boolean(reviewBooking)} onOpenChange={(o) => !o && setReviewBooking(null)}>
        <DialogContent>
          <DialogTitle>Залишити відгук про проживання</DialogTitle>
          <DialogDescription>
            Поділіться враженнями — ваш відгук допоможе іншим мандрівникам ROVVELA.
          </DialogDescription>
          <form onSubmit={handleReviewSubmit} className="mt-3 space-y-4">
            <FieldRow label="Оцінка">
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setReviewRating(n)}
                    className={`flex size-10 items-center justify-center rounded-lg border text-sm font-semibold transition-colors ${
                      n <= reviewRating
                        ? "border-[#0F4C45] bg-[#0F4C45] text-white"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </FieldRow>
            <FieldRow label="Ваш відгук">
              <textarea
                required
                minLength={10}
                rows={4}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Розкажіть про чистоту, розташування, спілкування з власником…"
                className={wsTextarea}
              />
            </FieldRow>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setReviewBooking(null)}>
                Скасувати
              </Button>
              <Button type="submit" className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
                Опублікувати відгук
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dispute Dialog */}
      <Dialog open={Boolean(disputeBooking)} onOpenChange={(o) => !o && setDisputeBooking(null)}>
        <DialogContent>
          <DialogTitle>Відкрити спір по бронюванню</DialogTitle>
          <DialogDescription>
            Опишіть ситуацію — команда ROVVELA розгляне звернення та зафіксує рішення.
          </DialogDescription>
          <form onSubmit={handleDisputeSubmit} className="mt-3 space-y-4">
            <FieldRow label="Тип проблеми">
              <select
                value={disputeType}
                onChange={(e) => setDisputeType(e.target.value as BookingDisputeType)}
                className={wsSelect}
              >
                <option value="stay">Проблема з проживанням / невідповідність опису</option>
                <option value="payment">Питання щодо оплати на місці</option>
                <option value="no_response">Власник не виходить на зв&apos;язок</option>
                <option value="cancellation">Суперечка щодо скасування</option>
                <option value="other">Інше</option>
              </select>
            </FieldRow>
            <FieldRow label="Деталі ситуації">
              <textarea
                required
                minLength={10}
                rows={4}
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                placeholder="Опишіть деталі інциденту…"
                className={wsTextarea}
              />
            </FieldRow>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDisputeBooking(null)}>
                Скасувати
              </Button>
              <Button type="submit" variant="destructive">
                Відкрити спір
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Quick Chat Dialog */}
      <Dialog open={Boolean(chatBooking)} onOpenChange={(o) => !o && setChatBooking(null)}>
        <DialogContent>
          <DialogTitle>Написати власнику</DialogTitle>
          <DialogDescription>
            Повідомлення з&apos;явиться в розділі «Повідомлення».
          </DialogDescription>
          <form onSubmit={handleQuickChat} className="mt-3 space-y-4">
            <FieldRow label="Повідомлення">
              <textarea
                required
                rows={4}
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Добрий день! Підкажіть, будь ласка, щодо часу заїзду…"
                className={wsTextarea}
              />
            </FieldRow>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setChatBooking(null)}>
                Скасувати
              </Button>
              <Button type="submit" className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
                Надіслати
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
 * 4. ОБРАНЕ — Saved Properties Collection
 * ==========================================================================*/
export function TravelerFavoritesPage() {
  const app = useApp();
  const [cat, setCat] = useState<CategoryId | "all">("all");
  const disabledRegions = useMemo(
    () => app.regions.filter((r) => !r.enabled).map((r) => r.id),
    [app.regions],
  );

  const saved = useMemo(
    () =>
      app.listings.filter(
        (l) =>
          app.favorites.includes(l.id) &&
          isVisibleToTravelers(l, app.disabledCategories, disabledRegions),
      ),
    [app.listings, app.favorites, app.disabledCategories, disabledRegions],
  );

  const visible = cat === "all" ? saved : saved.filter((l) => l.category === cat);
  const usedCats = CATEGORIES.filter((c) => saved.some((l) => l.category === c.id));

  return (
    <WorkspacePage>
      <PageTitle
        title="Обране"
        subtitle="Збережені варіанти житла, до яких ви можете повернутися в будь-який момент."
      />

      {usedCats.length > 0 && (
        <SegmentedFilter
          value={cat}
          onChange={setCat}
          options={[
            { value: "all", label: "Усі", count: saved.length },
            ...usedCats.map((c) => ({
              value: c.id,
              label: c.label,
              count: saved.filter((l) => l.category === c.id).length,
            })),
          ]}
        />
      )}

      {visible.length === 0 ? (
        <Surface>
          <EmptyView
            icon={Heart}
            title="Поки немає збережених об'єктів"
            description="Зберігайте улюблені будинки, квартири та глемпінги під час перегляду каталогу."
            action={
              <Button className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]" asChild>
                <Link to="/">Відкрити каталог</Link>
              </Button>
            }
          />
        </Surface>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((l) => (
            <div
              key={l.id}
              className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white transition-colors hover:border-slate-300"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                <PhotoFrame
                  src={l.photos[0]}
                  alt={l.title}
                  className="size-full transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <button
                  type="button"
                  aria-label="Прибрати з обраного"
                  onClick={() => {
                    toggleFavorite(l.id);
                    toast.success("Прибрано з обраного");
                  }}
                  className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-white/95 text-rose-600 shadow-xs transition-transform hover:scale-105"
                >
                  <Heart className="size-4 fill-current" />
                </button>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <p className="text-xs text-slate-500">
                  {CATEGORY_MAP[l.category]?.label} · {l.city}
                </p>
                <Link
                  to="/listing/$id"
                  params={{ id: l.id }}
                  className="mt-1 line-clamp-1 font-display text-base font-semibold text-slate-950 hover:text-[#0F4C45]"
                >
                  {l.title}
                </Link>
                <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
                  <span className="font-semibold tabular-nums text-slate-950">
                    {money(l.price, l.currency)}
                    <span className="text-xs font-normal text-slate-500"> / ніч</span>
                  </span>
                  <Link
                    to="/listing/$id"
                    params={{ id: l.id }}
                    className="text-xs font-medium text-[#0F4C45] hover:underline"
                  >
                    Забронювати →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </WorkspacePage>
  );
}
