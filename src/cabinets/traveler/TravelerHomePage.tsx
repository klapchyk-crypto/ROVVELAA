import { Link } from "@tanstack/react-router";
import { ArrowRight, CalendarCheck, Compass, Heart, Luggage } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { fmtDate, guestsLabel, money, nightsLabel, toISODate } from "@/modules/shared/format";
import { currentUser, isTravelerOfRecord, useApp } from "@/modules/shared/store";
import {
  BookingStatusLabel,
  CabinetHeader,
  EmptyState,
  KpiRow,
  Panel,
  PhotoBox,
} from "../shared/primitives";

export function TravelerHomePage() {
  const app = useApp();
  const me = currentUser(app);
  const today = toISODate(new Date());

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
            ["confirmed", "pending", "awaiting_payment", "checked_in"].includes(b.status) &&
            b.to >= today,
        )
        .sort((a, b) => a.from.localeCompare(b.from)),
    [myBookings, today],
  );

  const awaitingConfirmation = myBookings.filter(
    (b) =>
      ["confirmed", "checked_in", "awaiting_stay_confirmation"].includes(b.status) &&
      (!b.travelerStayConfirmation || b.travelerStayConfirmation === "pending"),
  );

  const unreadMessages = me
    ? app.threads.filter((t) => t.travelerId === me.id && t.unread).length
    : 0;

  const savedListings = app.listings.filter(
    (l) => app.favorites.includes(l.id) && l.status === "published",
  );

  const nextTrip = upcomingBookings[0];
  const nextListing = nextTrip ? app.listings.find((l) => l.id === nextTrip.listingId) : undefined;
  const firstName = (me?.name ?? "Мандрівнику").trim().split(/\s+/)[0] || "Мандрівнику";

  return (
    <div className="space-y-8">
      <CabinetHeader
        title={`Вітаємо, ${firstName}`}
        subtitle={`Усього бронювань: ${myBookings.length}. Керуйте своїми поїздками, підтверджуйте проживання та зберігайте улюблені локації України.`}
        actions={
          <Button asChild className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
            <Link to="/" search={{}}>
              <Compass className="size-4" /> Знайти житло
            </Link>
          </Button>
        }
      />

      <KpiRow
        columns={4}
        items={[
          { label: "Заплановані поїздки", value: upcomingBookings.length },
          {
            label: "Очікують підтвердження",
            value: awaitingConfirmation.length,
            tone: awaitingConfirmation.length > 0 ? "warning" : "default",
          },
          { label: "Обрані об'єкти", value: savedListings.length },
          { label: "Непрочитані чати", value: unreadMessages },
        ]}
      />

      {/* Focal Anchor: Next Upcoming Trip or Clean CTA */}
      <Panel
        title="Найближча поїздка"
        action={
          <Link
            to="/account/trips"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C45] hover:underline"
          >
            Усі поїздки <ArrowRight className="size-3.5" />
          </Link>
        }
      >
        {nextTrip ? (
          <div className="grid gap-5 md:grid-cols-[240px_1fr] md:items-center">
            <PhotoBox
              src={nextListing?.photos[0]}
              alt={nextListing?.title ?? "Житло"}
              className="aspect-[4/3] w-full rounded-xl"
            />
            <div className="min-w-0 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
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
              <p className="text-sm text-neutral-600 tabular-nums">
                {fmtDate(nextTrip.from)} — {fmtDate(nextTrip.to)} · {nightsLabel(nextTrip.nights)} ·{" "}
                {guestsLabel(nextTrip.guests)}
              </p>
              <p className="text-base font-semibold text-neutral-950 tabular-nums">
                {money(nextTrip.total, nextTrip.currency ?? "UAH")}{" "}
                <span className="text-xs font-normal text-neutral-500">
                  (пряма оплата власнику при заселенні)
                </span>
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button asChild size="sm" className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
                  <Link to="/account/bookings">Керувати бронюванням</Link>
                </Button>
                <Button asChild size="sm" variant="outline">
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
            description="Оберіть котедж, будинок, квартиру чи глемпінг у каталозі — бронювання підтверджується одразу з прямою оплатою власнику."
            action={
              <Button asChild className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
                <Link to="/" search={{}}>
                  Перейти до каталогу
                </Link>
              </Button>
            }
          />
        )}
      </Panel>

      {/* Two-Column Secondary Overview */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="Останні бронювання"
          noPadding
          action={
            <Link
              to="/account/bookings"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C45] hover:underline"
            >
              Усі <ArrowRight className="size-3.5" />
            </Link>
          }
        >
          {myBookings.length === 0 ? (
            <EmptyState
              icon={CalendarCheck}
              title="Історія бронювань порожня"
              description="Ваші майбутні та завершені бронювання відображатимуться тут."
            />
          ) : (
            <div className="divide-y divide-neutral-100">
              {myBookings.slice(0, 4).map((b) => {
                const l = app.listings.find((x) => x.id === b.listingId);
                return (
                  <Link
                    key={b.id}
                    to="/account/bookings"
                    className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-neutral-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-neutral-950">
                        {l?.title ?? b.listingId}
                      </p>
                      <p className="mt-0.5 text-xs text-neutral-500 tabular-nums">
                        {fmtDate(b.from, false)} – {fmtDate(b.to)} ·{" "}
                        <BookingStatusLabel status={b.status} />
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-neutral-950 tabular-nums">
                      {money(b.total, b.currency ?? "UAH")}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </Panel>

        <Panel
          title="Збережені місця"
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
              description="Натискайте на серце на картках об'єктів, щоб зберегти їх для наступної поїздки."
            />
          ) : (
            <div className="divide-y divide-neutral-100">
              {savedListings.slice(0, 4).map((l) => (
                <Link
                  key={l.id}
                  to="/listing/$id"
                  params={{ id: l.id }}
                  className="flex items-center gap-3.5 px-5 py-3.5 transition-colors hover:bg-neutral-50"
                >
                  <PhotoBox src={l.photos[0]} alt={l.title} className="size-12 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-neutral-950">{l.title}</p>
                    <p className="mt-0.5 text-xs text-neutral-500">{l.city}</p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-neutral-950 tabular-nums">
                    {money(l.price, l.currency)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
