import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Bell,
  CalendarCheck,
  Compass,
  Heart,
  Home,
  KeyRound,
  Luggage,
  MessageSquare,
  UserRound,
} from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { fmtDate, guestsLabel, money, nightsLabel, toISODate } from "@/modules/shared/format";
import {
  currentUser,
  isTravelerOfRecord,
  setRole,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";
import {
  BookingStatusLabel,
  EmptyState,
  Panel,
  PhotoBox,
} from "../shared/primitives";

/**
 * Clean Airbnb-style Personal Account Overview (/account).
 * No bloated separate "Traveler Cabinet" or duplicate search dashboard —
 * shows upcoming trip, quick access to bookings/profile/messages/favorites,
 * and direct link to become a host or open Host Cabinet.
 */
export function TravelerHomePage() {
  const app = useApp();
  const session = useAuthSession();
  const me = currentUser(app);
  const today = toISODate(new Date());

  const isHost = Boolean(
    session.canHost || session.accountRole === "host" || me?.canHost || me?.role === "host",
  );

  const myBookings = useMemo(
    () =>
      me
        ? app.bookings
            .filter((b) => isTravelerOfRecord(b, me) && !b.isTest)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [app.bookings, me],
  );

  const upcomingBookings = useMemo(
    () =>
      myBookings
        .filter(
          (b) =>
            ["confirmed", "pending", "awaiting_payment", "checked_in", "awaiting_stay_confirmation"].includes(
              b.status,
            ) && b.to >= today,
        )
        .sort((a, b) => a.from.localeCompare(b.from)),
    [myBookings, today],
  );

  const savedCount = useMemo(
    () => app.listings.filter((l) => app.favorites.includes(l.id) && l.status === "published").length,
    [app.listings, app.favorites],
  );

  const unreadMessages = useMemo(
    () =>
      me
        ? app.threads.filter(
            (t) => (t.travelerId === me.id || (me.uid && t.travelerUid === me.uid)) && t.unread,
          ).length
        : 0,
    [app.threads, me],
  );

  const unreadNotifs = useMemo(
    () =>
      me
        ? app.notifications.filter(
            (n) =>
              (n.userId === me.id || (me.uid && n.userUid === me.uid)) &&
              (!n.role || n.role === "traveler") &&
              !n.read,
          ).length
        : 0,
    [app.notifications, me],
  );

  const nextTrip = upcomingBookings[0];
  const nextListing = nextTrip ? app.listings.find((l) => l.id === nextTrip.listingId) : undefined;
  const firstName = (me?.name ?? session.displayName ?? "друже").trim().split(/\s+/)[0] || "друже";

  return (
    <div className="space-y-6">
      {/* Compact Personal Greeting */}
      <section className="glass-sheet flex flex-col gap-4 rounded-3xl p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-neutral-950 sm:text-3xl">
            Вітаємо, {firstName}
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Усього бронювань: {myBookings.length} · Обране: {savedCount}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            asChild
            className="h-11 rounded-xl bg-[#0F4C45] px-5 text-white hover:bg-[#0B3B35]"
          >
            <Link to="/" search={{}}>
              <Compass className="size-4" /> Знайти житло
            </Link>
          </Button>
          {(isHost || session.isAdmin) && (
            <Button
              asChild
              variant="outline"
              className="h-11 rounded-xl bg-white/75"
              onClick={() => setRole("host")}
            >
              <Link to="/host">
                <KeyRound className="size-4" /> Кабінет власника
              </Link>
            </Button>
          )}
        </div>
      </section>

      {/* Upcoming Trip / Bookings */}
      <Panel
        title="Найближча поїздка"
        action={
          <Link
            to="/account/bookings"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C45] hover:underline"
          >
            Мої бронювання <ArrowRight className="size-3.5" />
          </Link>
        }
      >
        {nextTrip ? (
          <div className="grid gap-5 md:grid-cols-[260px_1fr] md:items-center">
            <PhotoBox
              src={nextListing?.photos[0]}
              alt={nextListing?.title ?? "Житло"}
              className="aspect-[4/3] w-full rounded-2xl"
            />
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-600">
                <BookingStatusLabel status={nextTrip.status} />
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">#{nextTrip.id.slice(0, 8)}</span>
                {nextListing?.city && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{nextListing.city}</span>
                  </>
                )}
              </div>
              <h2 className="font-display text-xl font-semibold text-neutral-950">
                {nextListing?.title ?? nextTrip.listingId}
              </h2>
              <p className="text-sm text-neutral-700 tabular-nums">
                {fmtDate(nextTrip.from)} — {fmtDate(nextTrip.to)} · {nightsLabel(nextTrip.nights)} ·{" "}
                {guestsLabel(nextTrip.guests)}
              </p>
              <p className="text-base font-semibold text-neutral-950 tabular-nums">
                {money(nextTrip.total, nextTrip.currency ?? "UAH")}{" "}
                <span className="text-xs font-normal text-neutral-600">
                  (пряма оплата власнику при заселенні)
                </span>
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button asChild className="h-10 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
                  <Link to="/account/bookings">Деталі бронювання</Link>
                </Button>
                <Button asChild variant="outline" className="h-10 rounded-xl bg-white/70">
                  <Link to="/listing/$id" params={{ id: nextTrip.listingId }}>
                    Сторінка об&apos;єкта
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <EmptyState
            icon={Luggage}
            title="Поки немає запланованих поїздок"
            description="Знайдіть житло на карті України та забронюйте у кілька кліків із прямою оплатою власнику."
            action={
              <Button asChild className="h-11 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
                <Link to="/" search={{}}>
                  Перейти до каталогу
                </Link>
              </Button>
            }
          />
        )}
      </Panel>

      {/* Clean Airbnb-style Account Links Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          to="/account/bookings"
          className="glass-card group flex min-h-[84px] items-center justify-between gap-3 rounded-2xl p-4 transition-all hover:bg-white/85"
        >
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#0F4C45]/10 text-[#0F4C45]">
              <CalendarCheck className="size-5" />
            </span>
            <div>
              <p className="font-display text-sm font-semibold text-neutral-950">Мої бронювання</p>
              <p className="text-xs text-neutral-600">Статуси, заїзди та історія поїздок</p>
            </div>
          </div>
          <ArrowRight className="size-4 shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:text-neutral-700" />
        </Link>

        <Link
          to="/account/profile"
          className="glass-card group flex min-h-[84px] items-center justify-between gap-3 rounded-2xl p-4 transition-all hover:bg-white/85"
        >
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#0F4C45]/10 text-[#0F4C45]">
              <UserRound className="size-5" />
            </span>
            <div>
              <p className="font-display text-sm font-semibold text-neutral-950">Мій профіль</p>
              <p className="text-xs text-neutral-600">Особисті дані, телефон та безпека</p>
            </div>
          </div>
          <ArrowRight className="size-4 shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:text-neutral-700" />
        </Link>

        <Link
          to="/account/favorites"
          className="glass-card group flex min-h-[84px] items-center justify-between gap-3 rounded-2xl p-4 transition-all hover:bg-white/85"
        >
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#0F4C45]/10 text-[#0F4C45]">
              <Heart className="size-5" />
            </span>
            <div>
              <p className="font-display text-sm font-semibold text-neutral-950">
                Обране {savedCount > 0 ? `(${savedCount})` : ""}
              </p>
              <p className="text-xs text-neutral-600">Збережені варіанти житла</p>
            </div>
          </div>
          <ArrowRight className="size-4 shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:text-neutral-700" />
        </Link>

        <Link
          to="/account/messages"
          className="glass-card group flex min-h-[84px] items-center justify-between gap-3 rounded-2xl p-4 transition-all hover:bg-white/85"
        >
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#0F4C45]/10 text-[#0F4C45]">
              <MessageSquare className="size-5" />
            </span>
            <div>
              <p className="font-display text-sm font-semibold text-neutral-950">
                Повідомлення {unreadMessages > 0 ? `· ${unreadMessages}` : ""}
              </p>
              <p className="text-xs text-neutral-600">Чат із власниками по бронюваннях</p>
            </div>
          </div>
          <ArrowRight className="size-4 shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:text-neutral-700" />
        </Link>

        <Link
          to="/account/notifications"
          className="glass-card group flex min-h-[84px] items-center justify-between gap-3 rounded-2xl p-4 transition-all hover:bg-white/85"
        >
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#0F4C45]/10 text-[#0F4C45]">
              <Bell className="size-5" />
            </span>
            <div>
              <p className="font-display text-sm font-semibold text-neutral-950">
                Сповіщення {unreadNotifs > 0 ? `· ${unreadNotifs}` : ""}
              </p>
              <p className="text-xs text-neutral-600">Оновлення статусів бронювань</p>
            </div>
          </div>
          <ArrowRight className="size-4 shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:text-neutral-700" />
        </Link>

        <Link
          to="/host"
          onClick={() => {
            if (isHost || session.isAdmin) setRole("host");
          }}
          className="glass-card group flex min-h-[84px] items-center justify-between gap-3 rounded-2xl p-4 transition-all hover:bg-white/85"
        >
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#0F4C45]/10 text-[#0F4C45]">
              {isHost || session.isAdmin ? <KeyRound className="size-5" /> : <Home className="size-5" />}
            </span>
            <div>
              <p className="font-display text-sm font-semibold text-neutral-950">
                {isHost || session.isAdmin ? "Кабінет власника" : "Стати власником"}
              </p>
              <p className="text-xs text-neutral-600">
                {isHost || session.isAdmin
                  ? "Керування об'єктами, календарем і фінансами"
                  : "Здавайте житло з цього ж акаунта"}
              </p>
            </div>
          </div>
          <ArrowRight className="size-4 shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:text-neutral-700" />
        </Link>
      </div>
    </div>
  );
}
