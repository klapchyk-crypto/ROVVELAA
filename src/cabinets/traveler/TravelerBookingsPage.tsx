import { Link, useNavigate } from "@tanstack/react-router";
import { CalendarCheck, Compass, Heart, MapPin, Star } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { BookingDetailView, BookingListCard } from "@/cabinets/shared/BookingDetailView";
import { fmtRange, useBookingDeepLinkParam } from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { money } from "@/modules/shared/format";
import { isListingDeleted } from "@/modules/shared/rules";
import {
  addReview,
  canUseTestMode,
  cancelBookingWithPolicyRefund,
  currentUser,
  isTravelerOfRecord,
  openBookingDispute,
  sendTravelerMessage,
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
  const { t } = useI18n();
  const deepLinkBookingId = useBookingDeepLinkParam();

  const [tab, setTab] = useState<BookingFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(deepLinkBookingId);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmCancelBooking, setConfirmCancelBooking] = useState<Booking | null>(null);

  const [reviewBooking, setReviewBooking] = useState<Booking | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewText, setReviewText] = useState<string>("");

  const me = currentUser(app);
  const includeTest = canUseTestMode(app, session);
  const firstName = (me?.name ?? session.displayName ?? "").trim().split(/\s+/)[0] || "Мандрівнику";

  const myBookings = useMemo(() => {
    if (!me) return [];
    return app.bookings
      .filter((b) => (includeTest || !b.isTest) && isTravelerOfRecord(b, me))
      .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
  }, [app.bookings, includeTest, me]);

  const activeList = useMemo(
    () =>
      myBookings.filter((b) =>
        ["pending", "awaiting_payment", "confirmed", "checked_in", "awaiting_stay_confirmation"].includes(
          b.status,
        ),
      ),
    [myBookings],
  );
  const completedList = useMemo(
    () => myBookings.filter((b) => b.status === "completed" || b.status === "early_checkout"),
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

  const listingMap = useMemo(() => new Map(app.listings.map((l) => [l.id, l])), [app.listings]);

  const myReviewedListingIds = useMemo(() => {
    if (!me) return new Set<string>();
    return new Set(
      app.reviews
        .filter((r) => r.authorId === me.id || (me.uid && r.authorUid === me.uid))
        .map((r) => r.listingId),
    );
  }, [app.reviews, me]);

  useEffect(() => {
    if (!deepLinkBookingId) return;
    if (myBookings.some((b) => b.id === deepLinkBookingId)) {
      setTab("all");
      setSelectedId(deepLinkBookingId);
    }
  }, [deepLinkBookingId, myBookings]);

  const activeDetailBooking = useMemo(() => {
    if (selectedId) {
      const found = myBookings.find((b) => b.id === selectedId);
      if (found) return found;
    }
    if (shown.length === 1) return shown[0]!;
    return null;
  }, [selectedId, myBookings, shown]);

  const handleCancel = async (booking: Booking) => {
    setBusyId(booking.id);
    try {
      await cancelBookingWithPolicyRefund(booking.id, "traveler", "Скасовано гостем");
      toast.success("Бронювання скасовано");
      setConfirmCancelBooking(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося скасувати бронювання");
    } finally {
      setBusyId(null);
    }
  };

  const handleMessageHost = (booking: Booking) => {
    try {
      const existing = app.threads.find(
        (tr) =>
          tr.listingId === booking.listingId &&
          (tr.travelerId === me?.id || (me?.uid && tr.travelerUid === me.uid)),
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

  const handleSubmitReview = () => {
    if (!reviewBooking) return;
    const clean = reviewText.trim();
    if (clean.length < 5) {
      toast.error("Напишіть короткий відгук (щонайменше 5 символів)");
      return;
    }
    try {
      addReview(reviewBooking.listingId, reviewRating, clean);
      setReviewBooking(null);
      setReviewRating(5);
      setReviewText("");
      toast.success("Дякуємо! Відгук опубліковано");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося залишити відгук");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          {showGreeting && (
            <p className="text-sm font-medium text-[#1A6EF5]">
              {t("traveler.bookings.greeting", { name: firstName })}
            </p>
          )}
          <h1 className="font-display text-[26px] leading-tight font-bold tracking-tight text-slate-950 sm:text-3xl">
            {t("traveler.bookings.title")}
          </h1>
          <p className="mt-1 text-[15px] text-slate-600 tabular-nums sm:text-sm">
            {t("traveler.bookings.summary", { total: myBookings.length, active: activeList.length })}
          </p>
        </div>

        <Button
          asChild
          className="h-11 rounded-xl bg-[#1A6EF5] px-5 font-semibold text-white hover:bg-[#155AD0]"
        >
          <Link to="/" search={{}}>
            <Compass className="size-4" /> {t("traveler.bookings.findStay")}
          </Link>
        </Button>
      </div>

      {/* Filter Tabs */}
      {!activeDetailBooking && (
        <div className="inline-flex flex-wrap rounded-xl border border-slate-200/80 bg-white p-1">
          {(
            [
              { id: "all", label: t("traveler.bookings.tabAll"), count: myBookings.length },
              { id: "active", label: t("traveler.bookings.tabActive"), count: activeList.length },
              {
                id: "completed",
                label: t("traveler.bookings.tabCompleted"),
                count: completedList.length,
              },
              {
                id: "cancelled",
                label: t("traveler.bookings.tabCancelled"),
                count: cancelledList.length,
              },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setSelectedId(null);
              }}
              className={cn(
                "inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 text-[15px] font-medium transition-all whitespace-nowrap sm:min-h-[38px] sm:text-sm",
                tab === item.id
                  ? "bg-slate-950 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-950",
              )}
            >
              <span>{item.label}</span>
              <span className="tabular-nums text-[13px] opacity-75 sm:text-xs">{item.count}</span>
            </button>
          ))}
        </div>
      )}

      {/* Cancel confirmation strip */}
      {confirmCancelBooking && (
        <div className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-medium text-rose-900">
            Підтвердіть скасування бронювання {confirmCancelBooking.id} (
            {fmtRange(confirmCancelBooking.from, confirmCancelBooking.to)}). Обрані дати одразу
            звільняться в календарі.
          </p>
          <div className="flex shrink-0 gap-2">
            <Button
              type="button"
              size="sm"
              variant="destructive"
              disabled={busyId === confirmCancelBooking.id}
              onClick={() => void handleCancel(confirmCancelBooking)}
              className="rounded-xl"
            >
              {t("bookingUi.cancelBooking")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setConfirmCancelBooking(null)}
              className="rounded-xl bg-white"
            >
              {t("common.cancel")}
            </Button>
          </div>
        </div>
      )}

      {/* Review submission box */}
      {reviewBooking && (
        <div className="space-y-3 rounded-2xl border border-amber-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display text-base font-semibold text-slate-950">
              {t("bookingUi.leaveReview")} ·{" "}
              {listingMap.get(reviewBooking.listingId)?.title ?? reviewBooking.listingId}
            </p>
            <div className="flex items-center gap-1" role="radiogroup" aria-label="Оцінка від 1 до 5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={`${star} з 5`}
                  onClick={() => setReviewRating(star)}
                  className={cn(
                    "grid size-8 place-items-center rounded-lg transition-colors",
                    star <= reviewRating
                      ? "bg-amber-400/20 text-amber-600"
                      : "text-slate-300 hover:text-amber-500",
                  )}
                >
                  <Star className={cn("size-4", star <= reviewRating && "fill-current")} />
                </button>
              ))}
            </div>
          </div>
          <Textarea
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            rows={3}
            placeholder="Що сподобалося під час перебування? Чи відповідає житло опису?"
            className="rounded-xl bg-slate-50"
          />
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={handleSubmitReview}
              className="h-10 rounded-xl bg-[#1A6EF5] px-4 text-white hover:bg-[#155AD0]"
            >
              {t("common.send")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setReviewBooking(null)}
              className="h-10 rounded-xl"
            >
              {t("common.cancel")}
            </Button>
          </div>
        </div>
      )}

      {/* Detail View OR Booking List OR Empty State */}
      {shown.length === 0 && !activeDetailBooking ? (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-10 text-center shadow-2xs">
          <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#EFF6FF] text-[#1A6EF5]">
            <CalendarCheck className="size-6" />
          </div>
          <h2 className="mt-4 font-display text-[22px] leading-snug font-semibold text-slate-950 sm:text-lg">
            {tab === "all" || tab === "active"
              ? t("traveler.bookings.emptyActive")
              : tab === "completed"
                ? t("traveler.bookings.emptyCompleted")
                : t("traveler.bookings.emptyCancelled")}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-[15px] leading-relaxed text-slate-600 sm:text-sm">
            {t("traveler.bookings.emptyHint")}
          </p>
          <Button
            asChild
            className="mt-6 h-11 rounded-xl bg-[#1A6EF5] px-6 text-white hover:bg-[#155AD0]"
          >
            <Link to="/" search={{}}>
              {t("traveler.bookings.openMap")}
            </Link>
          </Button>
        </div>
      ) : activeDetailBooking ? (
        <BookingDetailView
          booking={activeDetailBooking}
          listing={listingMap.get(activeDetailBooking.listingId)}
          host={app.users.find(
            (u) =>
              u.id === activeDetailBooking.hostId ||
              (activeDetailBooking.hostUid && u.uid === activeDetailBooking.hostUid),
          )}
          viewerRole="traveler"
          {...(myBookings.length > 1 ? { onBack: () => setSelectedId(null) } : {})}
          onMessage={handleMessageHost}
          onCancelBooking={(b) => setConfirmCancelBooking(b)}
          onReportIssue={(b, reason) => {
            try {
              openBookingDispute(b.id, "stay", reason || "Гість повідомив про проблему по бронюванню");
              toast.success("Звернення зафіксовано та передано адміністратору.");
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "Не вдалося надіслати звернення");
            }
          }}
          onLeaveReview={(b) => {
            setReviewBooking(b);
            setReviewRating(5);
            setReviewText("");
          }}
          hasReview={myReviewedListingIds.has(activeDetailBooking.listingId)}
        />
      ) : (
        <div className="space-y-3">
          {shown.map((b) => {
            const listing = listingMap.get(b.listingId);
            const host = app.users.find(
              (u) => u.id === b.hostId || (b.hostUid && u.uid === b.hostUid),
            );
            return (
              <BookingListCard
                key={b.id}
                booking={b}
                listing={listing}
                counterpartName={host?.name}
                counterpartRoleLabel={t("bookingUi.hostLabel")}
                viewerRole="traveler"
                onSelect={() => setSelectedId(b.id)}
              />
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
    () =>
      app.listings.filter(
        (l) => app.favorites.includes(l.id) && !isListingDeleted(l) && l.status === "published",
      ),
    [app.listings, app.favorites],
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[26px] leading-tight font-bold tracking-tight text-slate-950 sm:text-3xl">
            Обране житло
          </h1>
          <p className="mt-1 text-[15px] text-slate-600 tabular-nums sm:text-sm">
            Збережених об&apos;єктів: {savedListings.length}
          </p>
        </div>

        <Button asChild variant="outline" className="h-11 rounded-xl bg-white">
          <Link to="/" search={{}}>
            <Compass className="size-4" /> Пошук на карті
          </Link>
        </Button>
      </div>

      {savedListings.length === 0 ? (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-10 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#EFF6FF] text-[#1A6EF5]">
            <Heart className="size-6" />
          </div>
          <h2 className="mt-4 font-display text-lg font-semibold text-slate-950">
            Список обраного порожній
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
            Натискайте на серце біля вподобаного житла, щоб швидко повернутися до нього пізніше.
          </p>
          <Button
            asChild
            className="mt-6 h-11 rounded-xl bg-[#1A6EF5] px-6 text-white hover:bg-[#155AD0]"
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
              className="group overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xs transition-shadow hover:shadow-md"
            >
              <div className="relative aspect-[4/3] bg-slate-200">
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
                <p className="flex items-center gap-1 text-sm text-slate-500 sm:text-xs">
                  <MapPin className="size-4 shrink-0 sm:size-3.5" />
                  <span className="truncate">{l.city}</span>
                </p>
                <h3 className="line-clamp-2 font-display text-[19px] leading-snug font-semibold text-slate-950 sm:truncate sm:text-base">
                  {l.title}
                </h3>
                <p className="text-base font-semibold text-slate-950 tabular-nums sm:text-sm">
                  {money(l.price)} <span className="font-normal text-slate-500">/ ніч</span>
                </p>
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
