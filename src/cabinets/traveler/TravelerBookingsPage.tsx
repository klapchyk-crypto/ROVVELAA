import { Link } from "@tanstack/react-router";
import {
  CalendarCheck,
  CheckCircle2,
  ChevronRight,
  Clock,
  Heart,
  Luggage,
  MapPin,
  MessageSquare,
  Phone,
  ShieldAlert,
  Star,
  Wallet,
  XCircle,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  CATEGORY_MAP,
  DIRECT_PAYMENT_METHOD_LABELS,
  HOST_PAYMENT_STATUS_LABELS,
} from "@/modules/shared/catalog";
import { fmtDate, guestsLabel, money, nightsLabel, toISODate } from "@/modules/shared/format";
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
import type { Booking, BookingDisputeType } from "@/modules/shared/types";
import {
  BookingStatusLabel,
  CabinetHeader,
  ConfirmModal,
  EmptyState,
  Field,
  fieldSelectClass,
  fieldTextareaClass,
  FilterTabs,
  Panel,
  PhotoBox,
  SearchBox,
  UserAvatar,
  type ConfirmRequest,
} from "../shared/primitives";

/* ============================================================================
 * 1. МОЇ БРОНЮВАННЯ — Airbnb-style Photographic Cards + Dedicated Booking Details
 * ==========================================================================*/
export function TravelerBookingsPage() {
  const app = useApp();
  const me = currentUser(app);
  const [tab, setTab] = useState<"all" | "active" | "awaiting" | "completed" | "cancelled">("all");
  const [query, setQuery] = useState("");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [confirmReq, setConfirmReq] = useState<ConfirmRequest | null>(null);
  const [chatBooking, setChatBooking] = useState<Booking | null>(null);
  const [chatText, setChatText] = useState("");
  const [reviewBooking, setReviewBooking] = useState<Booking | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [disputeBooking, setDisputeBooking] = useState<Booking | null>(null);
  const [disputeType, setDisputeType] = useState<BookingDisputeType>("stay");
  const [disputeReason, setDisputeReason] = useState("");

  const myBookings = useMemo(
    () =>
      me
        ? app.bookings
            .filter((b) => isTravelerOfRecord(b, me) && !b.isTest)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [app.bookings, me],
  );

  const isAwaiting = (b: Booking) =>
    ["confirmed", "checked_in", "awaiting_stay_confirmation"].includes(b.status) &&
    (!b.travelerStayConfirmation || b.travelerStayConfirmation === "pending");

  const filtered = myBookings.filter((b) => {
    if (
      tab === "active" &&
      !["pending", "awaiting_payment", "confirmed", "checked_in", "awaiting_stay_confirmation"].includes(
        b.status,
      )
    ) {
      return false;
    }
    if (tab === "awaiting" && !isAwaiting(b)) return false;
    if (tab === "completed" && b.status !== "completed") return false;
    if (tab === "cancelled" && !["cancelled", "rejected", "no_show"].includes(b.status)) {
      return false;
    }
    if (query.trim()) {
      const q = query.toLowerCase();
      const l = app.listings.find((x) => x.id === b.listingId);
      if (!`${b.id} ${l?.title ?? ""} ${l?.city ?? ""}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const detailBooking = detailId ? myBookings.find((b) => b.id === detailId) ?? null : null;

  const handleConfirmStay = (booking: Booking) => {
    try {
      const res = submitStayConfirmation(booking.id, "traveler", "confirmed");
      toast.success(
        res.status === "completed"
          ? "Проживання та оплату підтверджено обома сторонами"
          : "Ваше підтвердження збережено — очікуємо підтвердження власника",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Помилка підтвердження");
    }
  };

  const handleSendChat = (e: FormEvent) => {
    e.preventDefault();
    if (!chatBooking || !chatText.trim()) return;
    try {
      sendTravelerMessage(chatBooking.listingId, chatText.trim());
      setChatText("");
      setChatBooking(null);
      toast.success("Повідомлення надіслано власнику");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося надіслати повідомлення");
    }
  };

  const handleSubmitReview = (e: FormEvent) => {
    e.preventDefault();
    if (!reviewBooking || reviewText.trim().length < 5) return;
    try {
      addReview(reviewBooking.listingId, rating, reviewText.trim());
      setReviewText("");
      setReviewBooking(null);
      toast.success("Дякуємо! Відгук опубліковано");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося зберегти відгук");
    }
  };

  const handleOpenDispute = (e: FormEvent) => {
    e.preventDefault();
    if (!disputeBooking || disputeReason.trim().length < 5) return;
    try {
      openBookingDispute(disputeBooking.id, disputeType, disputeReason.trim());
      setDisputeReason("");
      setDisputeBooking(null);
      toast.success("Звернення передано адміністратору ROVVELA");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося відкрити спір");
    }
  };

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Мої бронювання та поїздки"
        subtitle="Усі ваші майбутні та завершені поїздки. Натисніть на будь-яку картку, щоб відкрити деталі маршруту, контакти власника та статус підтвердження."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterTabs
          value={tab}
          onChange={setTab}
          options={[
            { value: "all", label: "Усі", count: myBookings.length },
            {
              value: "active",
              label: "Активні",
              count: myBookings.filter((b) =>
                [
                  "pending",
                  "awaiting_payment",
                  "confirmed",
                  "checked_in",
                  "awaiting_stay_confirmation",
                ].includes(b.status),
              ).length,
            },
            {
              value: "awaiting",
              label: "Підтвердити",
              count: myBookings.filter(isAwaiting).length,
            },
            {
              value: "completed",
              label: "Завершені",
              count: myBookings.filter((b) => b.status === "completed").length,
            },
            {
              value: "cancelled",
              label: "Скасовані",
              count: myBookings.filter((b) =>
                ["cancelled", "rejected", "no_show"].includes(b.status),
              ).length,
            },
          ]}
        />
        <SearchBox
          value={query}
          onChange={setQuery}
          placeholder="Пошук за назвою, містом або ID…"
          className="sm:w-64"
        />
      </div>

      {filtered.length === 0 ? (
        <Panel>
          <EmptyState
            icon={CalendarCheck}
            title="Бронювань не знайдено"
            description="Змініть фільтр або оберіть затишне житло у каталозі ROVVELA."
            action={
              <Button asChild className="h-11 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
                <Link to="/" search={{}}>
                  Перейти до каталогу
                </Link>
              </Button>
            }
          />
        </Panel>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((b) => {
            const listing = app.listings.find((l) => l.id === b.listingId);
            const canCancel = ["pending", "awaiting_payment", "confirmed"].includes(b.status);
            const needsConfirm = isAwaiting(b);
            const alreadyReviewed = app.reviews.some(
              (r) =>
                r.listingId === b.listingId &&
                (r.authorId === me?.id || (me?.uid && r.authorUid === me.uid)),
            );

            return (
              <article
                key={b.id}
                className="glass-card flex flex-col overflow-hidden rounded-3xl transition-all hover:shadow-(--shadow-float)"
              >
                <button
                  type="button"
                  onClick={() => setDetailId(b.id)}
                  className="group relative block w-full text-left"
                >
                  <PhotoBox
                    src={listing?.photos[0]}
                    alt={listing?.title ?? "Об'єкт"}
                    className="aspect-[16/10] w-full transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                  <div className="glass-soft absolute top-3 left-3 rounded-full px-3 py-1">
                    <BookingStatusLabel status={b.status} />
                  </div>
                  <div className="glass-soft absolute right-3 bottom-3 rounded-full px-3 py-1 text-xs font-semibold text-neutral-950 tabular-nums">
                    {money(b.total, b.currency ?? "UAH")}
                  </div>
                </button>

                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-neutral-600">
                      <span className="tabular-nums">#{b.id.slice(0, 8)}</span>
                      <span>
                        {HOST_PAYMENT_STATUS_LABELS[b.hostPaymentStatus ?? "awaiting_onsite"]}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDetailId(b.id)}
                      className="mt-1 block w-full truncate text-left font-display text-lg font-semibold text-neutral-950 transition-colors hover:text-[#0F4C45]"
                    >
                      {listing?.title ?? b.listingId}
                    </button>
                    {listing?.city && (
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-neutral-600">
                        <MapPin className="size-3.5 text-[#0F4C45]" />
                        {listing.city}
                        {listing.address ? `, ${listing.address}` : ""}
                      </p>
                    )}
                    <p className="mt-2 text-sm font-medium text-neutral-800 tabular-nums">
                      {fmtDate(b.from)} — {fmtDate(b.to)} · {nightsLabel(b.nights)} ·{" "}
                      {guestsLabel(b.guests)}
                    </p>
                  </div>

                  {(b.hostStayConfirmation === "confirmed" ||
                    b.travelerStayConfirmation === "confirmed") && (
                    <p className="rounded-xl bg-[#0F4C45]/[0.08] px-3 py-2 text-xs font-medium text-[#0F4C45]">
                      {b.hostStayConfirmation === "confirmed" &&
                      b.travelerStayConfirmation === "confirmed"
                        ? "Обидві сторони підтвердили проживання та пряму оплату"
                        : b.travelerStayConfirmation === "confirmed"
                          ? "Ви підтвердили проживання та оплату · очікуємо підтвердження власника"
                          : "Власник підтвердив проживання та оплату · очікує вашого підтвердження"}
                    </p>
                  )}

                  {(b.disputeReason || b.refundReason || b.rejectionReason) && (
                    <p className="text-xs text-amber-800">
                      Примітка: {b.disputeReason || b.refundReason || b.rejectionReason}
                    </p>
                  )}

                  <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-neutral-900/[0.08] pt-3.5">
                    {needsConfirm && (
                      <Button
                        size="sm"
                        className="h-10 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                        onClick={() => handleConfirmStay(b)}
                      >
                        <CheckCircle2 className="size-3.5" /> Підтвердити проживання та оплату
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-10 rounded-xl bg-white/75"
                      onClick={() => setDetailId(b.id)}
                    >
                      Деталі <ChevronRight className="size-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-10 rounded-xl bg-white/75"
                      onClick={() => setChatBooking(b)}
                    >
                      <MessageSquare className="size-3.5" /> Чат
                    </Button>
                    {b.status === "completed" && !alreadyReviewed && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-10 rounded-xl bg-white/75"
                        onClick={() => setReviewBooking(b)}
                      >
                        <Star className="size-3.5" /> Відгук
                      </Button>
                    )}
                    {canCancel && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-10 rounded-xl text-red-700 hover:bg-red-50/80 hover:text-red-800"
                        onClick={() =>
                          setConfirmReq({
                            title: "Скасувати бронювання?",
                            description: `Дати для «${listing?.title ?? b.id}» будуть автоматично звільнені в календарі.`,
                            confirmLabel: "Скасувати",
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
              </article>
            );
          })}
        </div>
      )}

      {/* Dedicated Booking Detail Screen / Sheet */}
      <Dialog open={Boolean(detailBooking)} onOpenChange={(o) => !o && setDetailId(null)}>
        <DialogContent className="glass-sheet max-h-[88dvh] max-w-xl overflow-y-auto rounded-3xl border-white/75 p-0">
          {detailBooking &&
            (() => {
              const listing = app.listings.find((l) => l.id === detailBooking.listingId);
              const host = app.users.find(
                (u) =>
                  u.id === detailBooking.hostId ||
                  (detailBooking.hostUid && u.uid === detailBooking.hostUid),
              );
              const needsConfirm = isAwaiting(detailBooking);
              const canCancel = ["pending", "awaiting_payment", "confirmed"].includes(
                detailBooking.status,
              );
              const alreadyReviewed = app.reviews.some(
                (r) =>
                  r.listingId === detailBooking.listingId &&
                  (r.authorId === me?.id || (me?.uid && r.authorUid === me.uid)),
              );

              return (
                <div>
                  <div className="relative">
                    <PhotoBox
                      src={listing?.photos[0]}
                      alt={listing?.title ?? "Об'єкт"}
                      className="aspect-[16/9] w-full"
                    />
                    <div className="glass-soft absolute top-4 left-4 rounded-full px-3 py-1">
                      <BookingStatusLabel status={detailBooking.status} />
                    </div>
                  </div>

                  <div className="space-y-5 p-6">
                    <div>
                      <DialogTitle className="font-display text-xl font-semibold text-neutral-950">
                        {listing?.title ?? detailBooking.listingId}
                      </DialogTitle>
                      <DialogDescription className="mt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-600">
                        <span className="tabular-nums">Бронювання #{detailBooking.id.slice(0, 8)}</span>
                        {listing?.city && (
                          <>
                            <span>·</span>
                            <span>
                              {listing.city}
                              {listing.address ? `, ${listing.address}` : ""}
                            </span>
                          </>
                        )}
                      </DialogDescription>
                    </div>

                    {/* Itinerary */}
                    <div className="grid grid-cols-2 gap-3 rounded-2xl border border-neutral-900/10 bg-white/65 p-4 text-xs">
                      <div>
                        <p className="text-neutral-500">Заїзд</p>
                        <p className="mt-1 text-sm font-semibold text-neutral-950 tabular-nums">
                          {fmtDate(detailBooking.from)}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-neutral-600">
                          <Clock className="size-3" /> після {listing?.checkIn ?? "14:00"}
                        </p>
                      </div>
                      <div>
                        <p className="text-neutral-500">Виїзд</p>
                        <p className="mt-1 text-sm font-semibold text-neutral-950 tabular-nums">
                          {fmtDate(detailBooking.to)}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-neutral-600">
                          <Clock className="size-3" /> до {listing?.checkOut ?? "12:00"}
                        </p>
                      </div>
                      <div className="col-span-2 border-t border-neutral-900/[0.07] pt-2.5 text-neutral-700 tabular-nums">
                        {nightsLabel(detailBooking.nights)} · {guestsLabel(detailBooking.guests)}
                      </div>
                    </div>

                    {/* Direct payment details */}
                    <div className="space-y-2 rounded-2xl border border-neutral-900/10 bg-white/65 p-4 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 font-semibold text-neutral-950">
                          <Wallet className="size-3.5 text-[#0F4C45]" /> Пряма оплата власнику
                        </span>
                        <span className="font-display text-base font-semibold text-neutral-950 tabular-nums">
                          {money(detailBooking.total, detailBooking.currency ?? "UAH")}
                        </span>
                      </div>
                      <p className="text-neutral-600">
                        Спосіб:{" "}
                        <strong>
                          {detailBooking.paymentMethod
                            ? DIRECT_PAYMENT_METHOD_LABELS[detailBooking.paymentMethod]
                            : "За домовленістю з власником"}
                        </strong>{" "}
                        ·{" "}
                        {HOST_PAYMENT_STATUS_LABELS[
                          detailBooking.hostPaymentStatus ?? "awaiting_onsite"
                        ]}
                      </p>
                      <p className="text-neutral-600">
                        Двостороннє підтвердження — Ви:{" "}
                        <strong>
                          {detailBooking.travelerStayConfirmation === "confirmed"
                            ? "Підтверджено"
                            : "Очікується"}
                        </strong>{" "}
                        · Власник:{" "}
                        <strong>
                          {detailBooking.hostStayConfirmation === "confirmed"
                            ? "Підтверджено"
                            : "Очікується"}
                        </strong>
                      </p>
                    </div>

                    {/* Host card */}
                    {host && (
                      <div className="flex items-center justify-between gap-3 rounded-2xl border border-neutral-900/10 bg-white/65 p-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <UserAvatar name={host.name} avatarUrl={host.avatarUrl} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-neutral-950">
                              {host.name}
                            </p>
                            <p className="truncate text-xs text-neutral-600">
                              {host.phone ? (
                                <span className="inline-flex items-center gap-1">
                                  <Phone className="size-3" /> {host.phone}
                                </span>
                              ) : (
                                "Власник об'єкта"
                              )}
                            </p>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-10 rounded-xl bg-white"
                          onClick={() => {
                            setDetailId(null);
                            setChatBooking(detailBooking);
                          }}
                        >
                          <MessageSquare className="size-3.5" /> Написати
                        </Button>
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="flex flex-wrap gap-2">
                      {needsConfirm && (
                        <Button
                          className="h-11 flex-1 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                          onClick={() => handleConfirmStay(detailBooking)}
                        >
                          <CheckCircle2 className="size-4" /> Підтвердити проживання та оплату
                        </Button>
                      )}
                      <Button asChild variant="outline" className="h-11 rounded-xl bg-white/80">
                        <Link to="/listing/$id" params={{ id: detailBooking.listingId }}>
                          Сторінка житла
                        </Link>
                      </Button>
                      {detailBooking.status === "completed" && !alreadyReviewed && (
                        <Button
                          variant="outline"
                          className="h-11 rounded-xl bg-white/80"
                          onClick={() => {
                            setDetailId(null);
                            setReviewBooking(detailBooking);
                          }}
                        >
                          <Star className="size-4" /> Залишити відгук
                        </Button>
                      )}
                      {!["cancelled", "rejected"].includes(detailBooking.status) &&
                        !detailBooking.disputeOpenedAt && (
                          <Button
                            variant="ghost"
                            className="h-11 rounded-xl"
                            onClick={() => {
                              setDetailId(null);
                              setDisputeBooking(detailBooking);
                            }}
                          >
                            <ShieldAlert className="size-4" /> Спір
                          </Button>
                        )}
                      {canCancel && (
                        <Button
                          variant="ghost"
                          className="h-11 rounded-xl text-red-700 hover:bg-red-50"
                          onClick={() => {
                            setDetailId(null);
                            setConfirmReq({
                              title: "Скасувати бронювання?",
                              description: `Дати для «${listing?.title ?? detailBooking.id}» будуть автоматично звільнені в календарі.`,
                              confirmLabel: "Скасувати",
                              destructive: true,
                              reasonLabel: "Причина скасування",
                              onConfirm: (reason) => {
                                void cancelBookingWithPolicyRefund(
                                  detailBooking.id,
                                  "traveler",
                                  reason,
                                )
                                  .then(() => toast.success("Бронювання скасовано"))
                                  .catch((err) =>
                                    toast.error(
                                      err instanceof Error ? err.message : "Не вдалося скасувати",
                                    ),
                                  );
                              },
                            });
                          }}
                        >
                          <XCircle className="size-4" /> Скасувати
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}
        </DialogContent>
      </Dialog>

      {/* Quick Message Dialog */}
      <Dialog open={Boolean(chatBooking)} onOpenChange={(o) => !o && setChatBooking(null)}>
        <DialogContent className="glass-sheet rounded-3xl border-white/75">
          <DialogTitle>Повідомлення власнику</DialogTitle>
          <DialogDescription>
            {chatBooking ? `Бронювання #${chatBooking.id.slice(0, 8)}` : ""}
          </DialogDescription>
          <form onSubmit={handleSendChat} className="mt-3 space-y-4">
            <Field label="Текст повідомлення">
              <textarea
                required
                rows={4}
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Уточніть час заселення, маршрут або деталі оплати на місці…"
                className={fieldTextareaClass}
              />
            </Field>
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

      {/* Review Dialog */}
      <Dialog open={Boolean(reviewBooking)} onOpenChange={(o) => !o && setReviewBooking(null)}>
        <DialogContent className="glass-sheet rounded-3xl border-white/75">
          <DialogTitle>Залишити відгук</DialogTitle>
          <DialogDescription>
            Поділіться враженнями від проживання — це допомагає іншим мандрівникам ROVVELA.
          </DialogDescription>
          <form onSubmit={handleSubmitReview} className="mt-3 space-y-4">
            <Field label="Оцінка">
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className={`grid size-11 place-items-center rounded-xl border text-sm font-semibold tabular-nums transition-colors ${
                      n <= rating
                        ? "border-[#0F4C45] bg-[#0F4C45] text-white"
                        : "border-neutral-200 bg-white/80 text-neutral-600"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Ваш коментар">
              <textarea
                required
                minLength={5}
                rows={4}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Що найбільше сподобалося в об'єкті та гостинності власника?"
                className={fieldTextareaClass}
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setReviewBooking(null)}>
                Скасувати
              </Button>
              <Button type="submit" className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
                Опублікувати
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dispute Dialog */}
      <Dialog open={Boolean(disputeBooking)} onOpenChange={(o) => !o && setDisputeBooking(null)}>
        <DialogContent className="glass-sheet rounded-3xl border-white/75">
          <DialogTitle>Відкрити спір по бронюванню</DialogTitle>
          <DialogDescription>
            Адміністратор ROVVELA розгляне звернення до нарахування комісії.
          </DialogDescription>
          <form onSubmit={handleOpenDispute} className="mt-3 space-y-4">
            <Field label="Тип звернення">
              <select
                value={disputeType}
                onChange={(e) => setDisputeType(e.target.value as BookingDisputeType)}
                className={fieldSelectClass}
              >
                <option value="stay">Проблема з проживанням</option>
                <option value="payment">Питання щодо оплати на місці</option>
                <option value="early_checkout">Достроковий виїзд</option>
                <option value="no_show">Незаїзд</option>
              </select>
            </Field>
            <Field label="Опис ситуації (мін. 5 символів)">
              <textarea
                required
                minLength={5}
                rows={4}
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                className={fieldTextareaClass}
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDisputeBooking(null)}>
                Скасувати
              </Button>
              <Button type="submit" variant="destructive">
                Відправити на перевірку
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmModal request={confirmReq} onClose={() => setConfirmReq(null)} />
    </div>
  );
}

/* ============================================================================
 * 2. ПОЇЗДКИ — Chronological Itinerary View (Upcoming & Past)
 * ==========================================================================*/
export function TravelerTripsPage() {
  const app = useApp();
  const me = currentUser(app);
  const today = toISODate(new Date());
  const [segment, setSegment] = useState<"upcoming" | "past">("upcoming");

  const myBookings = useMemo(
    () => (me ? app.bookings.filter((b) => isTravelerOfRecord(b, me) && !b.isTest) : []),
    [app.bookings, me],
  );

  const upcoming = myBookings
    .filter(
      (b) =>
        ["confirmed", "checked_in", "pending", "awaiting_stay_confirmation"].includes(b.status) &&
        b.to >= today,
    )
    .sort((a, b) => a.from.localeCompare(b.from));

  const past = myBookings
    .filter((b) => b.status === "completed" || b.to < today)
    .sort((a, b) => b.to.localeCompare(a.to));

  const shown = segment === "upcoming" ? upcoming : past;

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Мої поїздки"
        subtitle="Маршрути, адреси, час заїзду/виїзду та контакти власників по всіх ваших подорожах."
      />

      <FilterTabs
        value={segment}
        onChange={setSegment}
        options={[
          { value: "upcoming", label: "Майбутні та поточні", count: upcoming.length },
          { value: "past", label: "Минулі поїздки", count: past.length },
        ]}
      />

      {shown.length === 0 ? (
        <Panel>
          <EmptyState
            icon={Luggage}
            title={segment === "upcoming" ? "Немає запланованих поїздок" : "Минулих поїздок ще немає"}
            description="Знайдіть затишне місце в Карпатах, біля моря чи в історичному центрі України."
            action={
              <Button asChild className="h-11 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
                <Link to="/" search={{}}>
                  Відкрити каталог
                </Link>
              </Button>
            }
          />
        </Panel>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {shown.map((b) => {
            const listing = app.listings.find((l) => l.id === b.listingId);
            const host = app.users.find(
              (u) => u.id === b.hostId || (b.hostUid && u.uid === b.hostUid),
            );
            return (
              <Panel key={b.id} noPadding className="rounded-3xl">
                <PhotoBox
                  src={listing?.photos[0]}
                  alt={listing?.title ?? "Поїздка"}
                  className="aspect-[16/10] w-full"
                />
                <div className="space-y-2.5 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600">
                    <BookingStatusLabel status={b.status} />
                    <span className="tabular-nums">
                      {fmtDate(b.from, false)} — {fmtDate(b.to)}
                    </span>
                  </div>
                  <Link
                    to="/listing/$id"
                    params={{ id: b.listingId }}
                    className="block font-display text-lg font-semibold text-neutral-950 hover:text-[#0F4C45]"
                  >
                    {listing?.title ?? b.listingId}
                  </Link>
                  {listing && (
                    <p className="flex items-center gap-1.5 text-xs text-neutral-600">
                      <MapPin className="size-3.5 text-[#0F4C45]" />
                      {listing.city}, {listing.address}
                    </p>
                  )}
                  <p className="text-xs text-neutral-600 tabular-nums">
                    Заїзд після {listing?.checkIn ?? "14:00"} · Виїзд до{" "}
                    {listing?.checkOut ?? "12:00"} · {nightsLabel(b.nights)} ·{" "}
                    {guestsLabel(b.guests)}
                  </p>
                  <div className="flex items-center justify-between border-t border-neutral-900/[0.08] pt-3">
                    <div className="text-xs text-neutral-600">
                      Власник: <span className="font-medium text-neutral-950">{host?.name ?? "—"}</span>
                    </div>
                    <Button asChild size="sm" variant="outline" className="h-9 rounded-xl bg-white/75">
                      <Link to="/account/bookings">Деталі</Link>
                    </Button>
                  </div>
                </div>
              </Panel>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 3. ОБРАНЕ — Airbnb-style Saved Homes Grid
 * ==========================================================================*/
export function TravelerFavoritesPage() {
  const app = useApp();
  const saved = app.listings.filter(
    (l) => app.favorites.includes(l.id) && l.status === "published",
  );

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Обране житло"
        subtitle="Об'єкти, які ви зберегли для майбутніх подорожей."
      />

      {saved.length === 0 ? (
        <Panel>
          <EmptyState
            icon={Heart}
            title="У вас поки немає збережених об'єктів"
            description="Натисніть на значок серця на будь-якому об'єкті в каталозі, щоб повернутися до нього пізніше."
            action={
              <Button asChild className="h-11 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
                <Link to="/" search={{}}>
                  Переглянути житло
                </Link>
              </Button>
            }
          />
        </Panel>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {saved.map((l) => (
            <div
              key={l.id}
              className="glass-card group overflow-hidden rounded-3xl transition-all hover:-translate-y-0.5 hover:shadow-(--shadow-float)"
            >
              <div className="relative">
                <Link to="/listing/$id" params={{ id: l.id }}>
                  <PhotoBox src={l.photos[0]} alt={l.title} className="aspect-[4/3] w-full" />
                </Link>
                <button
                  type="button"
                  aria-label="Прибрати з обраного"
                  onClick={() => {
                    toggleFavorite(l.id);
                    toast.success("Прибрано з обраного");
                  }}
                  className="glass-soft absolute top-3 right-3 grid size-10 place-items-center rounded-full text-red-600 transition-transform hover:scale-105"
                >
                  <Heart className="size-4 fill-current" />
                </button>
              </div>
              <div className="p-4">
                <p className="text-xs text-neutral-600">
                  {CATEGORY_MAP[l.category]?.label ?? l.category} · {l.city}
                </p>
                <Link
                  to="/listing/$id"
                  params={{ id: l.id }}
                  className="mt-1 block truncate font-display text-base font-semibold text-neutral-950 hover:text-[#0F4C45]"
                >
                  {l.title}
                </Link>
                <div className="mt-3 flex items-center justify-between border-t border-neutral-900/[0.08] pt-3">
                  <span className="font-display text-base font-semibold text-neutral-950 tabular-nums">
                    {money(l.price, l.currency)}{" "}
                    <span className="text-xs font-normal text-neutral-600">/ ніч</span>
                  </span>
                  <Link
                    to="/listing/$id"
                    params={{ id: l.id }}
                    className="text-xs font-semibold text-[#0F4C45] hover:underline"
                  >
                    Обрати дати
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
