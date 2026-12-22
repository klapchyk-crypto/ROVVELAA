import { Link, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Compass,
  DoorOpen,
  ExternalLink,
  Heart,
  MapPin,
  MessageSquare,
  Star,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  BookingCheckInAndStayBadges,
  BookingLifecycleTimeline,
  BookingStatusLabel,
  BookingStayPaymentSummary,
  fmtRange,
  useBookingDeepLinkParam,
} from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { fmtDate, money } from "@/modules/shared/format";
import { isListingDeleted } from "@/modules/shared/rules";
import {
  addReview,
  canUseTestMode,
  cancelBookingWithPolicyRefund,
  confirmBookingCheckIn,
  currentUser,
  isTravelerOfRecord,
  openBookingDispute,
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
  const { t } = useI18n();
  const deepLinkBookingId = useBookingDeepLinkParam();
  const [tab, setTab] = useState<BookingFilter>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  const [reviewBookingId, setReviewBookingId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewText, setReviewText] = useState<string>("");

  const [disputeBookingId, setDisputeBookingId] = useState<string | null>(null);
  const [disputeReason, setDisputeReason] = useState<string>("");
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});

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
      const el = cardRefs.current[deepLinkBookingId];
      if (el && typeof el.scrollIntoView === "function") {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }, [deepLinkBookingId, myBookings]);

  const handleConfirmCheckIn = (booking: Booking) => {
    try {
      const res = confirmBookingCheckIn(booking.id, "traveler", "confirmed");
      if (res.idempotent) {
        toast.info("Заселення вже підтверджено з вашого боку");
      } else if (res.mutualConfirmed) {
        toast.success("Взаємне заселення зафіксовано обома сторонами");
      } else {
        toast.success("Заселення підтверджено · власнику надіслано нагадування");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося підтвердити заселення");
    }
  };

  const handleConfirmStay = (booking: Booking) => {
    try {
      const res = submitStayConfirmation(booking.id, "traveler", "confirmed");
      if (res.status === "completed") {
        toast.success("Проживання взаємно підтверджено обома сторонами");
      } else {
        toast.success("Проживання підтверджено · очікуємо підтвердження власника");
      }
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

  const handleSubmitReview = (booking: Booking) => {
    const clean = reviewText.trim();
    if (clean.length < 5) {
      toast.error("Напишіть короткий відгук (щонайменше 5 символів)");
      return;
    }
    try {
      addReview(booking.listingId, reviewRating, clean);
      setReviewBookingId(null);
      setReviewRating(5);
      setReviewText("");
      toast.success("Дякуємо! Відгук опубліковано");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося залишити відгук");
    }
  };

  const handleSubmitDispute = (booking: Booking) => {
    const clean = disputeReason.trim();
    if (clean.length < 5) {
      toast.error("Опишіть проблему (щонайменше 5 символів)");
      return;
    }
    try {
      openBookingDispute(booking.id, "stay", clean);
      setDisputeBookingId(null);
      setDisputeReason("");
      toast.success("Спір відкрито — команда ROVVELA розгляне звернення");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося відкрити спір");
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          {showGreeting && (
            <p className="text-sm font-medium text-[#0F4C45]">
              {t("traveler.bookings.greeting", { name: firstName })}
            </p>
          )}
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
            {t("traveler.bookings.title")}
          </h1>
          <p className="mt-1 text-sm text-neutral-600 tabular-nums">
            {t("traveler.bookings.summary", { total: myBookings.length, active: activeList.length })}
          </p>
        </div>

        <Button
          asChild
          className="h-11 rounded-xl bg-[#0F4C45] px-5 font-semibold text-white hover:bg-[#0B3B35]"
        >
          <Link to="/" search={{}}>
            <Compass className="size-4" /> {t("traveler.bookings.findStay")}
          </Link>
        </Button>
      </div>

      {/* Segmented Filter */}
      <div className="inline-flex flex-wrap rounded-xl border border-neutral-200/80 bg-white/70 p-1 backdrop-blur-sm">
        {(
          [
            { id: "all", label: t("traveler.bookings.tabAll"), count: myBookings.length },
            { id: "active", label: t("traveler.bookings.tabActive"), count: activeList.length },
            { id: "completed", label: t("traveler.bookings.tabCompleted"), count: completedList.length },
            { id: "cancelled", label: t("traveler.bookings.tabCancelled"), count: cancelledList.length },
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
              ? t("traveler.bookings.emptyActive")
              : tab === "completed"
                ? t("traveler.bookings.emptyCompleted")
                : t("traveler.bookings.emptyCancelled")}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-neutral-600">
            {t("traveler.bookings.emptyHint")}
          </p>
          <Button
            asChild
            className="mt-6 h-11 rounded-xl bg-[#0F4C45] px-6 text-white hover:bg-[#0B3B35]"
          >
            <Link to="/" search={{}}>
              {t("traveler.bookings.openMap")}
            </Link>
          </Button>
        </div>
      ) : (
        <div className="divide-y divide-neutral-200/80 overflow-hidden rounded-3xl border border-white/80 bg-white/80 shadow-xs backdrop-blur-md">
          {shown.map((b) => {
            const listing = listingMap.get(b.listingId);
            const host = app.users.find((u) => u.id === b.hostId || (b.hostUid && u.uid === b.hostUid));
            const isHighlighted = deepLinkBookingId === b.id;
            const isLiveStay = ["confirmed", "checked_in", "awaiting_stay_confirmation"].includes(
              b.status,
            );
            const guestCheckIn = b.travelerCheckInStatus ?? "pending";
            const hostCheckIn = b.hostCheckInStatus ?? "pending";
            const canCancel = ["pending", "awaiting_payment", "confirmed"].includes(b.status);
            const canConfirmCheckIn = isLiveStay && guestCheckIn !== "confirmed";
            const canConfirmStay = isLiveStay && b.travelerStayConfirmation !== "confirmed";
            const hasOpenDispute = Boolean(b.disputeOpenedAt && !b.disputeResolvedAt);
            const canOpenDispute = isLiveStay && !hasOpenDispute;
            const alreadyReviewed = myReviewedListingIds.has(b.listingId);
            const canLeaveReview = b.status === "completed" && !alreadyReviewed;

            return (
              <article
                key={b.id}
                ref={(el) => {
                  cardRefs.current[b.id] = el;
                }}
                data-testid={`traveler-booking-card-${b.id}`}
                className={cn(
                  "space-y-4 p-5 transition-colors sm:p-6",
                  isHighlighted && "bg-[#0F4C45]/[0.04] ring-2 ring-inset ring-[#0F4C45]",
                )}
              >
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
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

                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-neutral-500">
                        <BookingStatusLabel status={b.status} />
                        {b.isTest && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            TEST
                          </span>
                        )}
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

                      {/* Contextual status & reminder notice */}
                      {b.status === "pending" && (
                        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
                          <Clock className="size-3.5 shrink-0" /> Заявку надіслано власнику —
                          очікуйте підтвердження.
                        </p>
                      )}
                      {b.status === "confirmed" &&
                        guestCheckIn !== "confirmed" &&
                        hostCheckIn === "confirmed" && (
                          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F4C45]">
                            <DoorOpen className="size-3.5 shrink-0" /> Власник вже підтвердив ваше
                            заселення — натисніть «Підтвердити заселення».
                          </p>
                        )}
                      {isLiveStay && guestCheckIn === "confirmed" && hostCheckIn !== "confirmed" && (
                        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
                          <Clock className="size-3.5 shrink-0" /> Ви підтвердили заселення ·
                          очікуємо підтвердження від власника.
                        </p>
                      )}
                      {b.status === "confirmed" &&
                        guestCheckIn !== "confirmed" &&
                        hostCheckIn !== "confirmed" && (
                          <p className="text-xs text-neutral-600">
                            Бронювання підтверджено · заїзд {fmtDate(b.from)}
                            {host?.phone ? ` · контакти власника: ${host.phone}` : ""}
                          </p>
                        )}

                      <p className="text-xs text-neutral-500">
                        {b.status === "completed"
                          ? t("booking.stay.completedBoth")
                          : b.status === "needs_review" || hasOpenDispute
                            ? t("booking.stay.disputeReview")
                            : `${t("booking.stay.directToHost")}${host?.name ? ` (${host.name})` : ""}`}
                      </p>

                      <BookingCheckInAndStayBadges booking={b} viewerRole="traveler" />
                      <BookingStayPaymentSummary booking={b} viewerRole="traveler" />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 lg:max-w-[400px] lg:shrink-0 lg:justify-end">
                    {canConfirmCheckIn && (
                      <Button
                        type="button"
                        size="sm"
                        data-testid={`traveler-confirm-checkin-btn-${b.id}`}
                        onClick={() => handleConfirmCheckIn(b)}
                        className="min-h-[44px] rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35]"
                      >
                        <DoorOpen className="size-4" /> Підтвердити заселення
                      </Button>
                    )}

                    {canConfirmStay && (
                      <Button
                        type="button"
                        size="sm"
                        variant={canConfirmCheckIn ? "outline" : "default"}
                        data-testid={`traveler-confirm-stay-btn-${b.id}`}
                        onClick={() => handleConfirmStay(b)}
                        className={cn(
                          "min-h-[44px] rounded-xl px-4",
                          canConfirmCheckIn
                            ? "border-[#0F4C45]/30 bg-white text-[#0F4C45] hover:bg-[#0F4C45]/5"
                            : "bg-[#0F4C45] text-white hover:bg-[#0B3B35]",
                        )}
                      >
                        <CheckCircle2 className="size-4" /> Підтвердити проживання
                      </Button>
                    )}

                    {canLeaveReview && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setReviewBookingId((prev) => (prev === b.id ? null : b.id));
                          setDisputeBookingId(null);
                          setReviewRating(5);
                          setReviewText("");
                        }}
                        className="min-h-[44px] rounded-xl border-amber-300 bg-amber-50/70 text-amber-900 hover:bg-amber-100/70"
                      >
                        <Star className="size-4" /> Залишити відгук
                      </Button>
                    )}

                    {b.status === "completed" && alreadyReviewed && (
                      <span className="inline-flex items-center gap-1 px-2 text-xs font-medium text-emerald-700">
                        <Star className="size-3.5 fill-current" /> Відгук залишено
                      </span>
                    )}

                    {canOpenDispute && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setDisputeBookingId((prev) => (prev === b.id ? null : b.id));
                          setReviewBookingId(null);
                          setDisputeReason("");
                        }}
                        className="min-h-[44px] rounded-xl text-amber-800 hover:bg-amber-50"
                      >
                        <AlertTriangle className="size-4" /> Проблема
                      </Button>
                    )}

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleMessageHost(b)}
                      className="min-h-[44px] rounded-xl bg-white/80"
                    >
                      <MessageSquare className="size-4" /> Написати
                    </Button>

                    <Button
                      asChild
                      size="sm"
                      variant="ghost"
                      className="min-h-[44px] rounded-xl text-neutral-600"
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
                            className="min-h-[44px] rounded-xl"
                          >
                            Так, скасувати
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setConfirmCancelId(null)}
                            className="min-h-[44px] rounded-xl"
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
                          className="min-h-[44px] rounded-xl text-red-700 hover:bg-red-50 hover:text-red-800"
                        >
                          <XCircle className="size-4" /> Скасувати
                        </Button>
                      ))}
                  </div>
                </div>

                {reviewBookingId === b.id && (
                  <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-neutral-900">
                        Оцініть проживання у «{listing?.title ?? "об'єкті"}»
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
                                : "text-neutral-300 hover:text-amber-500",
                            )}
                          >
                            <Star
                              className={cn("size-4", star <= reviewRating && "fill-current")}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <Textarea
                      value={reviewText}
                      onChange={(e) => setReviewText(e.target.value)}
                      rows={2}
                      placeholder="Що сподобалося під час перебування? Чи відповідає житло опису?"
                      className="rounded-xl bg-white"
                    />
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleSubmitReview(b)}
                        className="h-9 rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35]"
                      >
                        Опублікувати відгук
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setReviewBookingId(null)}
                        className="h-9 rounded-xl"
                      >
                        Скасувати
                      </Button>
                    </div>
                  </div>
                )}

                {disputeBookingId === b.id && (
                  <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4 space-y-3">
                    <p className="text-sm font-semibold text-neutral-900">
                      Повідомити про проблему з бронюванням {b.id}
                    </p>
                    <Textarea
                      value={disputeReason}
                      onChange={(e) => setDisputeReason(e.target.value)}
                      rows={2}
                      placeholder="Опишіть ситуацію (заселення, умови, невідповідність або оплата)…"
                      className="rounded-xl bg-white"
                    />
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleSubmitDispute(b)}
                        className="h-9 rounded-xl bg-amber-700 px-4 text-white hover:bg-amber-800"
                      >
                        Відкрити спір
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setDisputeBookingId(null)}
                        className="h-9 rounded-xl"
                      >
                        Скасувати
                      </Button>
                    </div>
                  </div>
                )}

                <BookingLifecycleTimeline booking={b} defaultOpen={isHighlighted} />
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
