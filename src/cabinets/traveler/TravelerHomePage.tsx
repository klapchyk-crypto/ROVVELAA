import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarDays,
  Clock,
  Compass,
  Heart,
  Luggage,
  MapPin,
  Search,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { CATEGORY_MAP } from "@/modules/shared/catalog";
import { fmtDate, guestsLabel, money, nightsLabel, toISODate } from "@/modules/shared/format";
import { currentUser, isTravelerOfRecord, useApp } from "@/modules/shared/store";
import {
  BookingStatusLabel,
  EmptyState,
  Panel,
  PhotoBox,
  fieldInputClass,
} from "../shared/primitives";

const POPULAR_DESTINATIONS = [
  { name: "Буковель", region: "Карпати · Івано-Франківська обл.", query: "Буковель" },
  { name: "Львів", region: "Історичний центр · Львівська обл.", query: "Львів" },
  { name: "Яремче", region: "Гори та водоспади · Карпати", query: "Яремче" },
  { name: "Київ", region: "Столиця · Київська обл.", query: "Київ" },
  { name: "Одеса", region: "Узбережжя Чорного моря", query: "Одеса" },
  { name: "Світязь", region: "Шацькі озера · Волинь", query: "Світязь" },
] as const;

export function TravelerHomePage() {
  const app = useApp();
  const navigate = useNavigate();
  const me = currentUser(app);
  const today = toISODate(new Date());

  const [quickQuery, setQuickQuery] = useState("");
  const [quickDate, setQuickDate] = useState("");
  const [quickGuests, setQuickGuests] = useState(2);
  const [recentIds, setRecentIds] = useState<string[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem("rovvela_recently_viewed");
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          setRecentIds(parsed.filter((x): x is string => typeof x === "string"));
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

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

  const savedListings = useMemo(
    () => app.listings.filter((l) => app.favorites.includes(l.id) && l.status === "published"),
    [app.listings, app.favorites],
  );

  const recentlyViewedListings = useMemo(() => {
    if (recentIds.length === 0) return [];
    const byId = new Map(app.listings.filter((l) => l.status === "published").map((l) => [l.id, l]));
    return recentIds.map((id) => byId.get(id)).filter((l): l is NonNullable<typeof l> => Boolean(l));
  }, [recentIds, app.listings]);

  const nextTrip = upcomingBookings[0];
  const nextListing = nextTrip ? app.listings.find((l) => l.id === nextTrip.listingId) : undefined;
  const firstName = (me?.name ?? "Мандрівнику").trim().split(/\s+/)[0] || "Мандрівнику";

  const handleQuickSearch = (e: FormEvent) => {
    e.preventDefault();
    void navigate({
      to: "/",
      search: {
        ...(quickQuery.trim() ? { q: quickQuery.trim() } : {}),
        ...(quickDate ? { from: quickDate } : {}),
        ...(quickGuests > 1 ? { guests: quickGuests, adults: quickGuests } : {}),
      },
    });
  };

  return (
    <div className="space-y-8">
      {/* Personal Greeting + Quick Glassmorphism Property Search */}
      <section className="glass-sheet overflow-hidden rounded-3xl p-5 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F4C45]">
              Кабінет мандрівника
            </p>
            <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-neutral-950 sm:text-3xl">
              Вітаємо, {firstName}
            </h1>
            <p className="mt-1 text-sm text-neutral-600">
              Усього бронювань: {myBookings.length} · Обраних місць: {savedListings.length}
            </p>
          </div>
          <Button
            asChild
            className="h-11 rounded-xl bg-[#0F4C45] px-5 text-white hover:bg-[#0B3B35]"
          >
            <Link to="/" search={{}}>
              <Compass className="size-4" /> Знайти житло
            </Link>
          </Button>
        </div>

        {/* Inline Airbnb-inspired Search Bar */}
        <form
          onSubmit={handleQuickSearch}
          className="mt-5 grid gap-2.5 sm:grid-cols-[1.5fr_1fr_0.8fr_auto]"
        >
          <div className="relative">
            <MapPin className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#0F4C45]" />
            <input
              type="text"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Куди плануєте поїздку? (місто, село, гори…)"
              aria-label="Напрямок подорожі"
              className={`${fieldInputClass} pl-10`}
            />
          </div>
          <div className="relative">
            <CalendarDays className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#0F4C45]" />
            <input
              type="date"
              min={today}
              value={quickDate}
              onChange={(e) => setQuickDate(e.target.value)}
              aria-label="Дата заїзду"
              className={`${fieldInputClass} pl-10`}
            />
          </div>
          <div className="relative">
            <Users className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#0F4C45]" />
            <select
              value={quickGuests}
              onChange={(e) => setQuickGuests(Number(e.target.value))}
              aria-label="Кількість гостей"
              className={`${fieldInputClass} pl-10`}
            >
              {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                <option key={n} value={n}>
                  {guestsLabel(n)}
                </option>
              ))}
            </select>
          </div>
          <Button
            type="submit"
            className="h-11 rounded-xl bg-neutral-950 px-5 text-white hover:bg-neutral-800"
          >
            <Search className="size-4" /> Знайти
          </Button>
        </form>
      </section>

      {/* Upcoming Trip Hero Spotlight */}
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
          <div className="grid gap-5 md:grid-cols-[280px_1fr] md:items-center">
            <PhotoBox
              src={nextListing?.photos[0]}
              alt={nextListing?.title ?? "Житло"}
              className="aspect-[4/3] w-full rounded-2xl"
            />
            <div className="min-w-0 space-y-2.5">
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
              <h3 className="font-display text-xl font-semibold text-neutral-950">
                {nextListing?.title ?? nextTrip.listingId}
              </h3>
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
            description="Оберіть напрямок нижче або відкрийте карту України — бронювання підтверджується одразу з прямою оплатою власнику."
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

      {/* Popular Ukraine Destinations (real search shortcuts — zero demo cards) */}
      <section className="space-y-3.5">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-neutral-950">
              Популярні напрямки України
            </h2>
            <p className="text-xs text-neutral-600">
              Швидкий перехід до пошуку реальних об&apos;єктів на карті
            </p>
          </div>
          <Link
            to="/"
            search={{}}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C45] hover:underline"
          >
            Уся карта <ArrowRight className="size-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {POPULAR_DESTINATIONS.map((dest) => (
            <Link
              key={dest.name}
              to="/"
              search={{ q: dest.query }}
              className="glass-card group flex min-h-[88px] flex-col justify-between rounded-2xl p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/80"
            >
              <div className="grid size-8 place-items-center rounded-xl bg-[#0F4C45]/10 text-[#0F4C45] transition-colors group-hover:bg-[#0F4C45] group-hover:text-white">
                <MapPin className="size-4" />
              </div>
              <div className="mt-3">
                <p className="font-display text-sm font-semibold text-neutral-950">{dest.name}</p>
                <p className="mt-0.5 line-clamp-1 text-[11px] text-neutral-600">{dest.region}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Recently Viewed Listings (Real User History from localStorage) */}
      {recentlyViewedListings.length > 0 && (
        <section className="space-y-3.5">
          <div className="flex items-center gap-2">
            <Clock className="size-4 text-[#0F4C45]" />
            <h2 className="font-display text-lg font-semibold text-neutral-950">
              Нещодавно переглянуті
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyViewedListings.slice(0, 4).map((l) => (
              <Link
                key={l.id}
                to="/listing/$id"
                params={{ id: l.id }}
                className="glass-card group overflow-hidden rounded-2xl transition-all hover:-translate-y-0.5"
              >
                <PhotoBox src={l.photos[0]} alt={l.title} className="aspect-[4/3] w-full" />
                <div className="p-3.5">
                  <p className="text-[11px] text-neutral-600">
                    {CATEGORY_MAP[l.category]?.label ?? l.category} · {l.city}
                  </p>
                  <p className="mt-0.5 truncate font-display text-sm font-semibold text-neutral-950 group-hover:text-[#0F4C45]">
                    {l.title}
                  </p>
                  <p className="mt-1.5 text-sm font-semibold text-neutral-950 tabular-nums">
                    {money(l.price, l.currency)}{" "}
                    <span className="text-xs font-normal text-neutral-600">/ ніч</span>
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Favorites Preview */}
      <Panel
        title="Обране житло"
        description="Ваші збережені варіанти для наступного відпочинку"
        noPadding
        action={
          <Link
            to="/account/favorites"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C45] hover:underline"
          >
            Усі ({savedListings.length}) <ArrowRight className="size-3.5" />
          </Link>
        }
      >
        {savedListings.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="Список обраного порожній"
            description="Натискайте на серце на картках житла, щоб швидко повертатися до улюблених місць."
          />
        ) : (
          <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {savedListings.slice(0, 3).map((l) => (
              <Link
                key={l.id}
                to="/listing/$id"
                params={{ id: l.id }}
                className="group overflow-hidden rounded-2xl border border-neutral-900/10 bg-white/75 transition-all hover:bg-white"
              >
                <PhotoBox src={l.photos[0]} alt={l.title} className="aspect-[4/3] w-full" />
                <div className="p-3.5">
                  <p className="truncate font-display text-sm font-semibold text-neutral-950 group-hover:text-[#0F4C45]">
                    {l.title}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-600">{l.city}</p>
                  <p className="mt-2 text-sm font-semibold text-neutral-950 tabular-nums">
                    {money(l.price, l.currency)}{" "}
                    <span className="text-xs font-normal text-neutral-600">/ ніч</span>
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
