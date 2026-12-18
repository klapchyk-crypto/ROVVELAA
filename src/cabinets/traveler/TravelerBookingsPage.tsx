import { Link } from "@tanstack/react-router";
import {
  CalendarCheck,
  CheckCircle2,
  Heart,
  Luggage,
  MapPin,
  MessageSquare,
  ShieldAlert,
  Star,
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
  type ConfirmRequest,
} from "../shared/primitives";

/* ============================================================================
 * 1. БРОНЮВАННЯ — Full Traveler Bookings Management + Dual Confirmation
 * ==========================================================================*/
export function TravelerBookingsPage() {
  const app = useApp();
  const me = currentUser(app);
  const [tab, setTab] = useState<"all" | "active" | "awaiting" | "completed" | "cancelled">("all");
  const [query, setQuery] = useState("");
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
        title="Мої бронювання"
        subtitle="Усі заявки та підтверджені проживання. Після завершення проживання та прямої оплати власнику підтвердіть факт проживання обома сторонами."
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

      <Panel noPadding>
        {filtered.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title="Бронювань не знайдено"
            description="Змініть фільтр або оберіть нове житло у каталозі ROVVELA."
            action={
              <Button asChild variant="outline">
                <Link to="/" search={{}}>
                  Перейти до каталогу
                </Link>
              </Button>
            }
          />
        ) : (
          <div className="divide-y divide-neutral-100">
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
                <div key={b.id} className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center">
                  <div className="flex min-w-0 flex-1 gap-4">
                    <PhotoBox
                      src={listing?.photos[0]}
                      alt={listing?.title ?? "Об'єкт"}
                      className="size-20 shrink-0 rounded-xl"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                        <BookingStatusLabel status={b.status} />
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
                        className="mt-1 block truncate font-display text-base font-semibold text-neutral-950 hover:text-[#0F4C45]"
                      >
                        {listing?.title ?? b.listingId}
                      </Link>

                      <p className="mt-0.5 text-xs text-neutral-600 tabular-nums">
                        {fmtDate(b.from)} — {fmtDate(b.to)} · {nightsLabel(b.nights)} ·{" "}
                        {guestsLabel(b.guests)}
                        {b.paymentMethod
                          ? ` · ${DIRECT_PAYMENT_METHOD_LABELS[b.paymentMethod]}`
                          : ""}
                      </p>

                      {(b.hostStayConfirmation === "confirmed" ||
                        b.travelerStayConfirmation === "confirmed") && (
                        <p className="mt-1.5 text-xs font-medium text-[#0F4C45]">
                          {b.hostStayConfirmation === "confirmed" &&
                          b.travelerStayConfirmation === "confirmed"
                            ? "Обидві сторони підтвердили проживання та пряму оплату"
                            : b.travelerStayConfirmation === "confirmed"
                              ? "Ви підтвердили проживання та оплату · очікуємо підтвердження власника"
                              : "Власник підтвердив проживання та оплату · очікує вашого підтвердження"}
                        </p>
                      )}

                      {(b.disputeReason || b.refundReason || b.rejectionReason) && (
                        <p className="mt-1 text-xs text-amber-700">
                          Примітка: {b.disputeReason || b.refundReason || b.rejectionReason}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-3 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
                    <div className="text-left lg:text-right">
                      <p className="font-display text-lg font-semibold text-neutral-950 tabular-nums">
                        {money(b.total, b.currency ?? "UAH")}
                      </p>
                      <p className="text-xs text-neutral-500">Пряма оплата власнику</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => setChatBooking(b)}>
                        <MessageSquare className="size-3.5" /> Чат
                      </Button>

                      {needsConfirm && (
                        <Button
                          size="sm"
                          className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                          onClick={() => {
                            try {
                              const res = submitStayConfirmation(b.id, "traveler", "confirmed");
                              toast.success(
                                res.status === "completed"
                                  ? "Проживання та оплату підтверджено обома сторонами"
                                  : "Ваше підтвердження збережено — очікуємо підтвердження власника",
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
                          <Star className="size-3.5" /> Відгук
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
                          className="text-red-700 hover:bg-red-50 hover:text-red-800"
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
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      {/* Quick Message Dialog */}
      <Dialog open={Boolean(chatBooking)} onOpenChange={(o) => !o && setChatBooking(null)}>
        <DialogContent>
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
        <DialogContent>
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
                    className={`grid size-9 place-items-center rounded-lg border text-sm font-semibold tabular-nums transition-colors ${
                      n <= rating
                        ? "border-[#0F4C45] bg-[#0F4C45] text-white"
                        : "border-neutral-200 bg-white text-neutral-600"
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
        <DialogContent>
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
        subtitle="Маршрут, адреси, час заїзду/виїзду та контакти власників по всіх ваших подорожах."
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
              <Button asChild className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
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
              <Panel key={b.id} noPadding>
                <PhotoBox
                  src={listing?.photos[0]}
                  alt={listing?.title ?? "Поїздка"}
                  className="aspect-[16/9] w-full"
                />
                <div className="space-y-2.5 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500">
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
                      <MapPin className="size-3.5 text-neutral-400" />
                      {listing.city}, {listing.address}
                    </p>
                  )}
                  <p className="text-xs text-neutral-500 tabular-nums">
                    Заїзд після {listing?.checkIn ?? "14:00"} · Виїзд до{" "}
                    {listing?.checkOut ?? "12:00"} · {nightsLabel(b.nights)} ·{" "}
                    {guestsLabel(b.guests)}
                  </p>
                  <div className="flex items-center justify-between border-t border-neutral-100 pt-3">
                    <div className="text-xs text-neutral-600">
                      Власник: <span className="font-medium text-neutral-950">{host?.name ?? "—"}</span>
                    </div>
                    <Button asChild size="sm" variant="outline">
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
              <Button asChild className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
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
              className="group overflow-hidden rounded-xl border border-neutral-200/90 bg-white"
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
                  className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-white/95 text-red-600 shadow-xs transition-transform hover:scale-105"
                >
                  <Heart className="size-4 fill-current" />
                </button>
              </div>
              <div className="p-4">
                <p className="text-xs text-neutral-500">
                  {CATEGORY_MAP[l.category]?.label ?? l.category} · {l.city}
                </p>
                <Link
                  to="/listing/$id"
                  params={{ id: l.id }}
                  className="mt-1 block truncate font-display text-base font-semibold text-neutral-950 hover:text-[#0F4C45]"
                >
                  {l.title}
                </Link>
                <div className="mt-3 flex items-center justify-between border-t border-neutral-100 pt-3">
                  <span className="font-display text-base font-semibold text-neutral-950 tabular-nums">
                    {money(l.price, l.currency)}{" "}
                    <span className="text-xs font-normal text-neutral-500">/ ніч</span>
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
