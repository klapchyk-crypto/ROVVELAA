import { Link, useNavigate } from "@tanstack/react-router";
import {
  CalendarCheck,
  CheckCircle2,
  Compass,
  ExternalLink,
  Heart,
  MapPin,
  MessageSquare,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { BookingStatusLabel, fmtRange } from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { money } from "@/modules/shared/format";
import {
  cancelBookingWithPolicyRefund,
  currentUser,
  isTravelerOfRecord,
  sendTravelerMessage,
  submitStayConfirmation,
  toggleFavorite,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";
import type { Booking } from "@/modules/shared/types";

type BookingFilter = "all" | "active" | "completed" | "cancelled";

export function TravelerBookingsPage({ showGreeting = false }: { showGreeting?: boolean }) {
  const app = useApp();
  const session = useAuthSession();
  const navigate = useNavigate();
  const [tab, setTab] = useState<BookingFilter>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  const me = currentUser(app);
  const firstName = (me?.name ?? session.displayName ?? "").trim().split(/\s+/)[0] || "Мандрівнику";

  const myBookings = useMemo(() => {
    if (!me) return [];
    return app.bookings
      .filter((b) => !b.isTest && isTravelerOfRecord(b, me))
      .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
  }, [app.bookings, me]);

  const activeList = useMemo(
    () =>
      myBookings.filter((b) =>
        ["pending", "awaiting_payment", "confirmed", "checked_in", "awaiting_stay_confirmation", "needs_review"].includes(
          b.status,
        ),
      ),
    [myBookings],
  );
  const completedList = useMemo(
    () => myBookings.filter((b) => b.status === "completed"),
    [myBookings],
  );
  const cancelledList = useMemo(
    () => myBookings.filter((b) => ["cancelled", "rejected", "no_show"].includes(b.status)),
    [myBookings],
  );

  const shown =
    tab === "all"
      ? myBookings
      : tab === "active"
        ? activeList
        : tab === "completed"
          ? completedList
          : cancelledList;

  const listingMap = useMemo(() => {
    const map = new Map(app.listings.map((l) => [l.id, l]));
    return map;
  }, [app.listings]);

  const handleConfirmStay = (booking: Booking) => {
    try {
      submitStayConfirmation(booking.id, "traveler", "confirmed");
      toast.success("Проживання підтверджено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося підтвердити проживання");
    }
  };

  const handleCancel = async (booking: Booking) => {
    setBusyId(booking.id);
    try {
      await cancelBookingWithPolicyRefund(booking.id, "traveler", "Скасовано гостем");
      toast.success("Бронювання скасовано");
      setConfirmCancelId(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося скасувати бронювання");
    } finally {
      setBusyId(null);
    }
  };

  const handleMessageHost = (booking: Booking) => {
    try {
      const existing = app.threads.find(
        (t) =>
          t.listingId === booking.listingId &&
          (t.travelerId === me?.id || (me?.uid && t.travelerUid === me.uid)),
      );
      if (!existing) {
        sendTravelerMessage(
          booking.listingId,
          `Доброго дня! Питання щодо бронювання ${booking.id} (${fmtRange(booking.from, booking.to)}).`,
        );
      }
      void navigate({ to: "/account/messages" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося відкрити чат");
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          {showGreeting && (
            <p className="text-sm font-medium text-[#0F4C45]">Вітаємо, {firstName}</p>
          )}
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
            Мої бронювання
          </h1>
          <p className="mt-1 text-sm text-neutral-600 tabular-nums">
            Усього бронювань: {myBookings.length} · Активних: {activeList.length}
          </p>
        </div>

        <Button
          asChild
          className="h-11 rounded-xl bg-[#0F4C45] px-5 font-semibold text-white hover:bg-[#0B3B35]"
        >
          <Link to="/" search={{}}>
            <Compass className="size-4" /> Знайти житло
          </Link>
        </Button>
      </div>

      {/* Segmented Filter */}
      <div className="inline-flex flex-wrap rounded-xl border border-neutral-200/80 bg-white/70 p-1 backdrop-blur-sm">
        {(
          [
            { id: "all", label: "Усі", count: myBookings.length },
            { id: "active", label: "Активні", count: activeList.length },
            { id: "completed", label: "Завершені", count: completedList.length },
            { id: "cancelled", label: "Скасовані", count: cancelledList.length },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 text-sm font-medium transition-all whitespace-nowrap",
              tab === item.id
                ? "bg-neutral-950 text-white shadow-xs"
                : "text-neutral-600 hover:text-neutral-950",
            )}
          >
            <span>{item.label}</span>
            <span className="tabular-nums text-xs opacity-75">{item.count}</span>
          </button>
        ))}
      </div>

      {/* Booking List or Empty State */}
      {shown.length === 0 ? (
        <div className="glass-sheet rounded-3xl p-10 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#0F4C45]/10 text-[#0F4C45]">
            <CalendarCheck className="size-6" />
          </div>
          <h2 className="mt-4 font-display text-lg font-semibold text-neutral-950">
            {tab === "all" || tab === "active"
              ? "Поки немає запланованих поїздок"
              : tab === "completed"
                ? "Завершених поїздок ще немає"
                : "Скасованих бронювань немає"}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-neutral-600">
            Оберіть житло на інтерактивній карті України — ваші запити та підтверджені поїздки
            з&apos;являться тут.
          </p>
          <Button
            asChild
            className="mt-6 h-11 rounded-xl bg-[#0F4C45] px-6 text-white hover:bg-[#0B3B35]"
          >
            <Link to="/" search={{}}>
              Відкрити карту житла
            </Link>
          </Button>
        </div>
      ) : (
        <div className="divide-y divide-neutral-200/80 overflow-hidden rounded-3xl border border-white/80 bg-white/80 shadow-xs backdrop-blur-md">
          {shown.map((b) => {
            const listing = listingMap.get(b.listingId);
            const host = app.users.find((u) => u.id === b.hostId || (b.hostUid && u.uid === b.hostUid));
            const canCancel = ["pending", "awaiting_payment", "confirmed"].includes(b.status);
            const canConfirmStay =
              ["confirmed", "checked_in", "awaiting_stay_confirmation"].includes(b.status) &&
              b.travelerStayConfirmation !== "confirmed";

            return (
              <article
                key={b.id}
                className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
              >
                <div className="flex min-w-0 gap-4">
                  <Link
                    to="/listing/$id"
                    params={{ id: b.listingId }}
                    className="h-20 w-24 shrink-0 overflow-hidden rounded-2xl bg-neutral-200"
                  >
                    {listing?.photos?.[0] ? (
                      <img
                        src={listing.photos[0]}
                        alt={listing.title}
                        referrerPolicy="no-referrer"
                        className="size-full object-cover transition-transform duration-300 hover:scale-105"
                      />
                    ) : (
                      <div className="grid size-full place-items-center text-xs text-neutral-500">
                        Фото
                      </div>
                    )}
                  </Link>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-neutral-500">
                      <BookingStatusLabel status={b.status} />
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{b.id}</span>
                      {listing?.city && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{listing.city}</span>
                        </>
                      )}
                    </div>

                    <Link
                      to="/listing/$id"
                      params={{ id: b.listingId }}
                      className="block truncate font-display text-base font-semibold text-neutral-950 hover:text-[#0F4C45]"
                    >
                      {listing?.title ?? "Об'єкт розміщення"}
                    </Link>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-neutral-600 tabular-nums">
                      <span>{fmtRange(b.from, b.to)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{b.nights} ноч.</span>
                      <span aria-hidden="true">·</span>
                      <span>{b.guests} гост.</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-neutral-950">{money(b.total)}</span>
                    </div>

                    <p className="text-xs text-neutral-500">
                      {b.status === "completed"
                        ? "Обидві сторони підтвердили проживання та пряму оплату"
                        : `Пряма оплата власнику${host?.name ? ` (${host.name})` : ""}`}
                      {host?.phone && b.status === "confirmed" ? ` · ${host.phone}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  {canConfirmStay && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleConfirmStay(b)}
                      className="h-10 rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35]"
                    >
                      <CheckCircle2 className="size-4" /> Підтвердити проживання
                    </Button>
                  )}

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleMessageHost(b)}
                    className="h-10 rounded-xl bg-white/80"
                  >
                    <MessageSquare className="size-4" /> Написати
                  </Button>

                  <Button
                    asChild
                    size="sm"
                    variant="ghost"
                    className="h-10 rounded-xl text-neutral-600"
                  >
                    <Link to="/listing/$id" params={{ id: b.listingId }}>
                      <ExternalLink className="size-4" />
                    </Link>
                  </Button>

                  {canCancel &&
                    (confirmCancelId === b.id ? (
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          disabled={busyId === b.id}
                          onClick={() => void handleCancel(b)}
                          className="h-10 rounded-xl"
                        >
                          Так, скасувати
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setConfirmCancelId(null)}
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
                        onClick={() => setConfirmCancelId(b.id)}
                        className="h-10 rounded-xl text-red-700 hover:bg-red-50 hover:text-red-800"
                      >
                        <XCircle className="size-4" /> Скасувати
                      </Button>
                    ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function TravelerTripsPage() {
  return <TravelerBookingsPage />;
}

export function TravelerFavoritesPage() {
  const app = useApp();

  const savedListings = useMemo(
    () => app.listings.filter((l) => app.favorites.includes(l.id) && l.status === "published"),
    [app.listings, app.favorites],
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
            Обране житло
          </h1>
          <p className="mt-1 text-sm text-neutral-600 tabular-nums">
            Збережених об&apos;єктів: {savedListings.length}
          </p>
        </div>

        <Button asChild variant="outline" className="h-11 rounded-xl bg-white/75">
          <Link to="/" search={{}}>
            <Compass className="size-4" /> Пошук на карті
          </Link>
        </Button>
      </div>

      {savedListings.length === 0 ? (
        <div className="glass-sheet rounded-3xl p-10 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#0F4C45]/10 text-[#0F4C45]">
            <Heart className="size-6" />
          </div>
          <h2 className="mt-4 font-display text-lg font-semibold text-neutral-950">
            Список обраного порожній
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-neutral-600">
            Натискайте на серце біля вподобаного житла, щоб швидко повернутися до нього пізніше.
          </p>
          <Button
            asChild
            className="mt-6 h-11 rounded-xl bg-[#0F4C45] px-6 text-white hover:bg-[#0B3B35]"
          >
            <Link to="/" search={{}}>
              Перейти до пошуку
            </Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {savedListings.map((l) => (
            <div
              key={l.id}
              className="group overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs backdrop-blur-sm transition-shadow hover:shadow-md"
            >
              <div className="relative aspect-[4/3] bg-neutral-200">
                <Link to="/listing/$id" params={{ id: l.id }} className="block size-full">
                  {l.photos?.[0] && (
                    <img
                      src={l.photos[0]}
                      alt={l.title}
                      referrerPolicy="no-referrer"
                      className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                </Link>
                <button
                  type="button"
                  aria-label="Прибрати з обраного"
                  onClick={() => {
                    toggleFavorite(l.id);
                    toast.success("Прибрано з обраного");
                  }}
                  className="absolute top-3 right-3 grid size-10 place-items-center rounded-full bg-white/90 text-rose-600 shadow-xs transition-transform hover:scale-105"
                >
                  <Heart className="size-4 fill-current" />
                </button>
              </div>
              <Link to="/listing/$id" params={{ id: l.id }} className="block space-y-1.5 p-4">
                <p className="flex items-center gap-1 text-xs text-neutral-500">
                  <MapPin className="size-3.5 shrink-0" />
                  <span className="truncate">{l.city}</span>
                </p>
                <h3 className="truncate font-display text-base font-semibold text-neutral-950">
                  {l.title}
                </h3>
                <p className="text-sm font-semibold text-neutral-950 tabular-nums">
                  {money(l.price)} <span className="font-normal text-neutral-500">/ ніч</span>
                </p>
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
