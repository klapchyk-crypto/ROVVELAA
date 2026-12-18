import { Link } from "@tanstack/react-router";
import {
  Ban,
  CalendarDays,
  CalendarRange,
  Check,
  CheckCircle2,
  Inbox,
  LockOpen,
  MessageSquare,
  Plus,
  Send,
  ShieldAlert,
  Tag,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { expandInclusiveDates, getBookedDatesForListing } from "@/modules/shared/booking-rules";
import { DIRECT_PAYMENT_METHOD_LABELS, HOST_PAYMENT_STATUS_LABELS } from "@/modules/shared/catalog";
import {
  addDays,
  fmtDate,
  fmtDateTime,
  guestsLabel,
  money,
  nightsBetween,
  nightsLabel,
} from "@/modules/shared/format";
import { calcPrice, priceForDate } from "@/modules/shared/pricing";
import {
  cancelBookingWithPolicyRefund,
  currentUser,
  isHostOfRecord,
  isOwnerOfListing,
  markBookingCheckedIn,
  markThreadRead,
  openBookingDispute,
  rejectBooking,
  sendThreadMessage,
  setBasePrice,
  setBlockedDatesBatch,
  setBookingStatus,
  setMinNights,
  setSeasonal,
  submitStayConfirmation,
  toggleBlockedDate,
  updateHostPaymentStatus,
  upsertSeasonalPrice,
  useApp,
  useBookingLocks,
} from "@/modules/shared/store";
import type { Booking } from "@/modules/shared/types";
import { ConfirmDialog, type PendingAction } from "@/modules/shared/ui/confirm";
import { DateGrid } from "@/modules/shared/ui/date-grid";
import {
  BookingStatusText,
  EmptyView,
  FieldRow,
  PageTitle,
  PhotoFrame,
  SearchField,
  SegmentedFilter,
  StatusText,
  Surface,
  UserAvatar,
  WorkspacePage,
  wsInput,
  wsSelect,
} from "../core/ui";

/* ============================================================================
 * 5. КАЛЕНДАР — Interactive Multi-Property Availability Calendar
 * ==========================================================================*/
export function HostCalendarPage() {
  const app = useApp();
  const locks = useBookingLocks();
  const me = currentUser(app);
  const myListings = useMemo(
    () => (me ? app.listings.filter((l) => isOwnerOfListing(l, me) && l.status !== "deleted") : []),
    [app.listings, me],
  );

  const [selectedId, setSelectedId] = useState(myListings[0]?.id ?? "");
  const listing = myListings.find((l) => l.id === selectedId) ?? myListings[0] ?? null;

  const [inspectedDay, setInspectedDay] = useState<string>("");
  const [rangeFrom, setRangeFrom] = useState("");
  const [rangeTo, setRangeTo] = useState("");
  const [blockReason, setBlockReason] = useState("");

  const relevantBookings = useMemo(() => {
    if (!listing) return [];
    return app.bookings.filter((b) => b.listingId === listing.id && !b.isTest);
  }, [app.bookings, listing]);

  const occupiedDates = useMemo(() => {
    if (!listing) return [];
    const booked = getBookedDatesForListing(listing.id, relevantBookings).dates;
    for (const lk of locks) {
      if (lk.listingId === listing.id) booked.add(lk.date);
    }
    return Array.from(booked);
  }, [listing, relevantBookings, locks]);

  const pendingDates = useMemo(() => {
    if (!listing) return [];
    const set = new Set<string>();
    for (const b of relevantBookings) {
      if (b.status !== "pending" && b.status !== "awaiting_payment") continue;
      const nights = nightsBetween(b.from, b.to);
      for (let i = 0; i < nights; i += 1) set.add(addDays(b.from, i));
    }
    return Array.from(set);
  }, [listing, relevantBookings]);

  const checkInDates = useMemo(
    () =>
      relevantBookings
        .filter((b) => ["confirmed", "checked_in"].includes(b.status))
        .map((b) => b.from),
    [relevantBookings],
  );

  const checkOutDates = useMemo(
    () =>
      relevantBookings
        .filter((b) => ["confirmed", "checked_in"].includes(b.status))
        .map((b) => b.to),
    [relevantBookings],
  );

  const dayBooking = useMemo(() => {
    if (!inspectedDay || !listing) return null;
    return (
      relevantBookings.find(
        (b) =>
          !["cancelled", "rejected", "no_show"].includes(b.status) &&
          b.from <= inspectedDay &&
          inspectedDay < b.to,
      ) ?? null
    );
  }, [relevantBookings, listing, inspectedDay]);

  const handleRangeAction = (action: "block" | "unblock") => {
    if (!listing || !rangeFrom || !rangeTo) {
      toast.error("Вкажіть початкову та кінцеву дати");
      return;
    }
    try {
      const dates = expandInclusiveDates(rangeFrom, rangeTo);
      const res = setBlockedDatesBatch(listing.id, dates, action, blockReason.trim() || undefined);
      toast.success(
        action === "block"
          ? `Закрито ${res.changed.length} дат${res.skippedBooked.length ? ` (пропущено заброньованих: ${res.skippedBooked.length})` : ""}`
          : `Відкрито ${res.changed.length} дат`,
      );
      setBlockReason("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Помилка оновлення календаря");
    }
  };

  return (
    <WorkspacePage>
      <PageTitle
        title="Календар доступності"
        subtitle="Керуйте вільними та закритими датами, переглядайте заїзди, виїзди й активні бронювання."
        actions={
          myListings.length > 0 ? (
            <select
              value={listing?.id ?? ""}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setInspectedDay("");
              }}
              className={`${wsSelect} w-64`}
            >
              {myListings.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title} ({l.city})
                </option>
              ))}
            </select>
          ) : undefined
        }
      />

      {!listing ? (
        <Surface>
          <EmptyView
            icon={CalendarDays}
            title="Поки що немає об'єктів"
            description="Додайте перший об'єкт, щоб керувати його календарем доступності."
            action={
              <Button className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]" asChild>
                <Link to="/host/add">
                  <Plus className="size-4" /> Додати об&apos;єкт
                </Link>
              </Button>
            }
          />
        </Surface>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <Surface
            title={listing.title}
            subtitle={`Базова ціна: ${money(listing.price, listing.currency)}/ніч · Мін. ${listing.minNights} ${nightsLabel(listing.minNights)}`}
          >
            <DateGrid
              mode="owner"
              blocked={listing.blockedDates}
              occupied={occupiedDates}
              pending={pendingDates}
              checkInDates={checkInDates}
              checkOutDates={checkOutDates}
              onSelectDay={(date) => setInspectedDay(date)}
            />
          </Surface>

          <div className="space-y-6">
            <Surface title="Інспектор дня">
              {!inspectedDay ? (
                <p className="text-sm text-slate-500">
                  Оберіть будь-яку дату на календарі, щоб переглянути тариф, статус або заблокувати
                  день.
                </p>
              ) : (
                <div className="space-y-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-lg font-semibold tabular-nums text-slate-950">
                      {fmtDate(inspectedDay)}
                    </span>
                    <span className="font-semibold tabular-nums text-[#0F4C45]">
                      {money(priceForDate(listing, inspectedDay), listing.currency)} / ніч
                    </span>
                  </div>

                  {dayBooking ? (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900">
                          Бронювання #{dayBooking.id.slice(0, 8)}
                        </span>
                        <BookingStatusText status={dayBooking.status} />
                      </div>
                      <p className="text-xs text-slate-600 tabular-nums">
                        {fmtDate(dayBooking.from, false)} – {fmtDate(dayBooking.to)} ·{" "}
                        {dayBooking.guests} {guestsLabel(dayBooking.guests)}
                      </p>
                      <p className="text-xs font-medium text-slate-900 tabular-nums">
                        Сума: {money(dayBooking.total, dayBooking.currency ?? "UAH")}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-xs text-slate-600">
                        Статус:{" "}
                        <strong>
                          {listing.blockedDates.includes(inspectedDay)
                            ? `Закрито власником${listing.blockedReasons?.[inspectedDay] ? ` (${listing.blockedReasons[inspectedDay]})` : ""}`
                            : "Вільно для бронювання"}
                        </strong>
                      </p>
                      <Button
                        size="sm"
                        variant={
                          listing.blockedDates.includes(inspectedDay) ? "outline" : "default"
                        }
                        className={
                          listing.blockedDates.includes(inspectedDay)
                            ? ""
                            : "bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                        }
                        onClick={() => {
                          try {
                            toggleBlockedDate(listing.id, inspectedDay);
                            toast.success("Статус дати оновлено");
                          } catch (err) {
                            toast.error(err instanceof Error ? err.message : "Помилка");
                          }
                        }}
                      >
                        {listing.blockedDates.includes(inspectedDay) ? (
                          <>
                            <LockOpen className="size-4" /> Відкрити дату
                          </>
                        ) : (
                          <>
                            <Ban className="size-4" /> Закрити дату
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </Surface>

            <Surface title="Масове блокування періоду">
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <FieldRow label="З дати">
                    <input
                      type="date"
                      value={rangeFrom}
                      onChange={(e) => setRangeFrom(e.target.value)}
                      className={wsInput}
                    />
                  </FieldRow>
                  <FieldRow label="По дату">
                    <input
                      type="date"
                      value={rangeTo}
                      onChange={(e) => setRangeTo(e.target.value)}
                      className={wsInput}
                    />
                  </FieldRow>
                </div>
                <FieldRow label="Причина (необов'язково)">
                  <input
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                    placeholder="Ремонт, власний відпочинок…"
                    className={wsInput}
                  />
                </FieldRow>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                    onClick={() => handleRangeAction("block")}
                  >
                    <Ban className="size-3.5" /> Закрити період
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleRangeAction("unblock")}>
                    <LockOpen className="size-3.5" /> Відкрити період
                  </Button>
                </div>
              </div>
            </Surface>
          </div>
        </div>
      )}
    </WorkspacePage>
  );
}

/* ============================================================================
 * 6. ЦІНИ ТА ДОСТУПНІСТЬ — Dedicated Pricing & Seasonal Rates Manager
 * ==========================================================================*/
export function HostPricingPage() {
  const app = useApp();
  const me = currentUser(app);
  const myListings = useMemo(
    () => (me ? app.listings.filter((l) => isOwnerOfListing(l, me) && l.status !== "deleted") : []),
    [app.listings, me],
  );

  const [selectedId, setSelectedId] = useState(myListings[0]?.id ?? "");
  const listing = myListings.find((l) => l.id === selectedId) ?? myListings[0] ?? null;

  const [priceInput, setPriceInput] = useState(String(listing?.price ?? 0));
  const [minNightsInput, setMinNightsInput] = useState(String(listing?.minNights ?? 1));
  const [seasonLabel, setSeasonLabel] = useState("");
  const [seasonFrom, setSeasonFrom] = useState("");
  const [seasonTo, setSeasonTo] = useState("");
  const [seasonPrice, setSeasonPrice] = useState("");

  useEffect(() => {
    if (!listing) return;
    setPriceInput(String(listing.price));
    setMinNightsInput(String(listing.minNights));
  }, [listing?.id, listing?.price, listing?.minNights]);

  const previewQuote = useMemo(() => {
    if (!listing) return null;
    const today = new Date();
    const from = new Date(today.getTime() + 7 * 86_400_000).toISOString().slice(0, 10);
    const to = new Date(today.getTime() + 10 * 86_400_000).toISOString().slice(0, 10);
    return calcPrice(listing, from, to, Math.min(2, listing.guests), app.settings.commissionPct);
  }, [listing, app.settings.commissionPct]);

  return (
    <WorkspacePage>
      <PageTitle
        title="Ціни та доступність"
        subtitle="Керуйте базовим тарифом, мінімальним терміном проживання та сезонними цінами без повторної модерації."
        actions={
          myListings.length > 0 ? (
            <select
              value={listing?.id ?? ""}
              onChange={(e) => setSelectedId(e.target.value)}
              className={`${wsSelect} w-64`}
            >
              {myListings.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title}
                </option>
              ))}
            </select>
          ) : undefined
        }
      />

      {!listing ? (
        <Surface>
          <EmptyView
            icon={Tag}
            title="Поки що немає об'єктів"
            description="Створіть оголошення, щоб налаштувати базову та сезонну цінову політику."
            action={
              <Button className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]" asChild>
                <Link to="/host/add">
                  <Plus className="size-4" /> Додати об&apos;єкт
                </Link>
              </Button>
            }
          />
        </Surface>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Surface title="Базовий тариф та обмеження">
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldRow label={`Базова ціна за ніч (${listing.currency})`}>
                  <input
                    type="number"
                    min={1}
                    value={priceInput}
                    onChange={(e) => setPriceInput(e.target.value)}
                    className={wsInput}
                  />
                </FieldRow>
                <FieldRow label="Мінімальний термін (ночей)">
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={minNightsInput}
                    onChange={(e) => setMinNightsInput(e.target.value)}
                    className={wsInput}
                  />
                </FieldRow>
              </div>
              <Button
                className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                onClick={() => {
                  try {
                    const p = Math.round(Number(priceInput));
                    const mn = Math.round(Number(minNightsInput));
                    if (p > 0) setBasePrice(listing.id, p);
                    if (mn >= 1) setMinNights(listing.id, mn);
                    toast.success("Тариф і мінімальний термін оновлено");
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Помилка оновлення");
                  }
                }}
              >
                Зберегти базовий тариф
              </Button>

              {previewQuote && (
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-600 space-y-1.5">
                  <p className="font-semibold text-slate-900">
                    Приклад розрахунку (3 ночі, до {Math.min(2, listing.guests)} гостей)
                  </p>
                  <div className="flex justify-between tabular-nums">
                    <span>Сума до сплати гостем на місці:</span>
                    <strong className="text-slate-950">
                      {money(previewQuote.total, listing.currency)}
                    </strong>
                  </div>
                  <div className="flex justify-between tabular-nums">
                    <span>Комісія ROVVELA ({app.settings.commissionPct}%):</span>
                    <span>{money(previewQuote.commission, listing.currency)}</span>
                  </div>
                  <div className="flex justify-between tabular-nums">
                    <span>Ваш чистий дохід:</span>
                    <strong className="text-emerald-700">
                      {money(previewQuote.payout, listing.currency)}
                    </strong>
                  </div>
                </div>
              )}
            </div>
          </Surface>

          <Surface title="Сезонні та святкові тарифи">
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <FieldRow label="Назва періоду">
                  <input
                    value={seasonLabel}
                    onChange={(e) => setSeasonLabel(e.target.value)}
                    placeholder="Новорічні свята / Літо"
                    className={wsInput}
                  />
                </FieldRow>
                <FieldRow label={`Ціна за ніч (${listing.currency})`}>
                  <input
                    type="number"
                    min={1}
                    value={seasonPrice}
                    onChange={(e) => setSeasonPrice(e.target.value)}
                    placeholder={String(Math.round(listing.price * 1.25))}
                    className={wsInput}
                  />
                </FieldRow>
                <FieldRow label="З дати">
                  <input
                    type="date"
                    value={seasonFrom}
                    onChange={(e) => setSeasonFrom(e.target.value)}
                    className={wsInput}
                  />
                </FieldRow>
                <FieldRow label="По дату">
                  <input
                    type="date"
                    value={seasonTo}
                    onChange={(e) => setSeasonTo(e.target.value)}
                    className={wsInput}
                  />
                </FieldRow>
              </div>
              <Button
                variant="outline"
                onClick={() => {
                  try {
                    upsertSeasonalPrice(listing.id, {
                      from: seasonFrom,
                      to: seasonTo,
                      price: Number(seasonPrice),
                      label: seasonLabel.trim() || "Сезонний тариф",
                    });
                    setSeasonLabel("");
                    setSeasonFrom("");
                    setSeasonTo("");
                    setSeasonPrice("");
                    toast.success("Сезонний тариф додано");
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Не вдалося додати сезон");
                  }
                }}
              >
                <Plus className="size-4" /> Додати сезонний тариф
              </Button>

              <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
                {listing.seasonal.length === 0 ? (
                  <p className="py-3 text-xs text-slate-500">
                    Сезонних тарифів поки немає — діє базова ціна.
                  </p>
                ) : (
                  listing.seasonal.map((s) => (
                    <div key={s.id} className="flex items-center justify-between py-2.5 text-sm">
                      <div>
                        <p className="font-medium text-slate-900">{s.label || "Сезон"}</p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {fmtDate(s.from)} – {fmtDate(s.to)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold tabular-nums text-slate-950">
                          {money(s.price, listing.currency)}/ніч
                        </span>
                        <button
                          type="button"
                          aria-label="Видалити сезон"
                          onClick={() => {
                            setSeasonal(
                              listing.id,
                              listing.seasonal.filter((x) => x.id !== s.id),
                            );
                            toast.success("Сезон видалено");
                          }}
                          className="text-rose-600 hover:text-rose-800"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </Surface>
        </div>
      )}
    </WorkspacePage>
  );
}

/* ============================================================================
 * 7. БРОНЮВАННЯ — Host Bookings Table & Operational Actions
 * ==========================================================================*/
export function HostBookingsPage() {
  const app = useApp();
  const me = currentUser(app);
  const [filter, setFilter] = useState<"all" | "confirmed" | "completed" | "issues" | "cancelled">(
    "all",
  );
  const [query, setQuery] = useState("");
  const [confirmAction, setConfirmAction] = useState<PendingAction | null>(null);
  const [inspect, setInspect] = useState<Booking | null>(null);

  const myBookings = useMemo(
    () =>
      me
        ? app.bookings
            .filter((b) => isHostOfRecord(b, me))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [app.bookings, me],
  );

  const visible = myBookings.filter((b) => {
    if (
      filter === "confirmed" &&
      !["confirmed", "checked_in", "awaiting_stay_confirmation"].includes(b.status)
    )
      return false;
    if (filter === "completed" && b.status !== "completed") return false;
    if (filter === "issues" && !["needs_review", "early_checkout", "no_show"].includes(b.status))
      return false;
    if (filter === "cancelled" && !["cancelled", "rejected"].includes(b.status)) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      const listing = app.listings.find((l) => l.id === b.listingId);
      const guest = app.users.find((u) => u.id === b.travelerId);
      if (!`${b.id} ${listing?.title ?? ""} ${guest?.name ?? ""}`.toLowerCase().includes(q))
        return false;
    }
    return true;
  });

  return (
    <WorkspacePage>
      <PageTitle
        title="Бронювання"
        subtitle="Повний контроль заїздів, оплат на місці, підтверджень фактичного проживання та спірних ситуацій."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedFilter
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "Усі", count: myBookings.length },
            {
              value: "confirmed",
              label: "Активні",
              count: myBookings.filter((b) =>
                ["confirmed", "checked_in", "awaiting_stay_confirmation"].includes(b.status),
              ).length,
            },
            {
              value: "completed",
              label: "Завершені",
              count: myBookings.filter((b) => b.status === "completed").length,
            },
            {
              value: "issues",
              label: "Спірні / перевірка",
              count: myBookings.filter((b) =>
                ["needs_review", "early_checkout", "no_show"].includes(b.status),
              ).length,
            },
            {
              value: "cancelled",
              label: "Скасовані",
              count: myBookings.filter((b) => ["cancelled", "rejected"].includes(b.status)).length,
            },
          ]}
        />
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Пошук за гостем або об'єктом…"
          className="sm:w-64"
        />
      </div>

      <Surface noPadding>
        {visible.length === 0 ? (
          <EmptyView
            icon={CalendarRange}
            title="Бронювань не знайдено"
            description="Тут відображатимуться всі заявки та підтверджені проживання за вашими об'єктами."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Гість і об&apos;єкт</th>
                  <th className="px-4 py-3">Дати</th>
                  <th className="px-4 py-3">Статус</th>
                  <th className="px-4 py-3">Оплата на місці</th>
                  <th className="px-4 py-3 text-right">Сума</th>
                  <th className="px-5 py-3 text-right">Дії</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((b) => {
                  const listing = app.listings.find((l) => l.id === b.listingId);
                  const guest = app.users.find(
                    (u) => u.id === b.travelerId || (b.travelerUid && u.uid === b.travelerUid),
                  );
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{guest?.name ?? "Гість"}</p>
                        <p className="text-xs text-slate-500">{listing?.title ?? b.listingId}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {fmtDate(b.from, false)} – {fmtDate(b.to)} ({b.nights} н.)
                      </td>
                      <td className="px-4 py-3.5">
                        <BookingStatusText status={b.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <StatusText
                          tone={
                            b.hostPaymentStatus === "owner_confirmed"
                              ? "positive"
                              : b.hostPaymentStatus === "disputed"
                                ? "danger"
                                : "warning"
                          }
                          label={
                            HOST_PAYMENT_STATUS_LABELS[b.hostPaymentStatus ?? "awaiting_onsite"]
                          }
                        />
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-slate-950">
                        {money(b.total, b.currency ?? "UAH")}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Button size="sm" variant="outline" onClick={() => setInspect(b)}>
                          Керувати
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Surface>

      {/* Operational Booking Drawer Dialog */}
      <Dialog open={Boolean(inspect)} onOpenChange={(o) => !o && setInspect(null)}>
        <DialogContent className="max-w-lg">
          <DialogTitle>Керування бронюванням #{inspect?.id.slice(0, 8)}</DialogTitle>
          <DialogDescription>
            {inspect ? `${fmtDate(inspect.from)} — ${fmtDate(inspect.to)}` : ""}
          </DialogDescription>
          {inspect &&
            (() => {
              const current = app.bookings.find((x) => x.id === inspect.id) ?? inspect;
              const listing = app.listings.find((l) => l.id === current.listingId);
              const guest = app.users.find(
                (u) =>
                  u.id === current.travelerId ||
                  (current.travelerUid && u.uid === current.travelerUid),
              );
              return (
                <div className="mt-3 space-y-4 text-sm">
                  <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 p-3.5">
                    <div>
                      <p className="text-xs text-slate-500">Об&apos;єкт</p>
                      <p className="font-medium text-slate-950">
                        {listing?.title ?? current.listingId}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Гість</p>
                      <p className="font-medium text-slate-950">
                        {guest?.name ?? "Гість"} {guest?.phone ? `· ${guest.phone}` : ""}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Сума / Комісія</p>
                      <p className="font-semibold tabular-nums">
                        {money(current.total, current.currency ?? "UAH")} /{" "}
                        <span className="text-slate-600">
                          {money(current.commission, current.currency ?? "UAH")}
                        </span>
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Спосіб оплати</p>
                      <p className="font-medium">
                        {current.paymentMethod
                          ? DIRECT_PAYMENT_METHOD_LABELS[current.paymentMethod]
                          : "При заїзді"}
                      </p>
                    </div>
                  </div>

                  {(current.hostStayConfirmation === "confirmed" ||
                    current.travelerStayConfirmation === "confirmed") && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900">
                      {current.hostStayConfirmation === "confirmed" &&
                      current.travelerStayConfirmation === "confirmed"
                        ? "Обидві сторони підтвердили проживання та пряму оплату. Бронювання завершено, комісію нараховано."
                        : current.hostStayConfirmation === "confirmed"
                          ? "Ви підтвердили проживання та оплату — очікуємо підтвердження мандрівника для завершення."
                          : "Мандрівник підтвердив проживання та пряму оплату — підтвердіть зі свого боку для завершення."}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {["pending", "awaiting_payment"].includes(current.status) && (
                      <>
                        <Button
                          size="sm"
                          className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                          onClick={() => {
                            try {
                              setBookingStatus(current.id, "confirmed");
                              toast.success("Бронювання підтверджено");
                            } catch (err) {
                              toast.error(err instanceof Error ? err.message : "Помилка");
                            }
                          }}
                        >
                          <Check className="size-4" /> Підтвердити бронювання
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-rose-700 hover:bg-rose-50"
                          onClick={() =>
                            setConfirmAction({
                              title: "Відхилити запит на бронювання?",
                              description: "Вкажіть коротку причину — гість отримає сповіщення.",
                              confirmLabel: "Відхилити",
                              destructive: true,
                              reasonLabel: "Причина відхилення",
                              onConfirm: (reason) => {
                                try {
                                  rejectBooking(current.id, reason);
                                  toast.success("Запит відхилено");
                                  setInspect(null);
                                } catch (err) {
                                  toast.error(err instanceof Error ? err.message : "Помилка");
                                }
                              },
                            })
                          }
                        >
                          <X className="size-4" /> Відхилити
                        </Button>
                      </>
                    )}

                    {current.status === "confirmed" && (
                      <Button
                        size="sm"
                        className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                        onClick={() => {
                          try {
                            markBookingCheckedIn(current.id);
                            toast.success("Заїзд гостя зафіксовано");
                          } catch (err) {
                            toast.error(err instanceof Error ? err.message : "Помилка");
                          }
                        }}
                      >
                        <Check className="size-4" /> Зафіксувати заїзд
                      </Button>
                    )}

                    {[
                      "confirmed",
                      "checked_in",
                      "awaiting_stay_confirmation",
                      "completed",
                    ].includes(current.status) &&
                      current.hostPaymentStatus !== "owner_confirmed" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            try {
                              updateHostPaymentStatus(
                                current.id,
                                "owner_confirmed",
                                "Оплачено при заїзді",
                              );
                              toast.success("Оплату від гостя на місці підтверджено");
                            } catch (err) {
                              toast.error(err instanceof Error ? err.message : "Помилка");
                            }
                          }}
                        >
                          <CheckCircle2 className="size-4" /> Підтвердити оплату на місці
                        </Button>
                      )}

                    {["confirmed", "checked_in", "awaiting_stay_confirmation"].includes(
                      current.status,
                    ) &&
                      (!current.hostStayConfirmation ||
                        current.hostStayConfirmation === "pending") && (
                        <>
                          <Button
                            size="sm"
                            className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                            onClick={() => {
                              try {
                                const res = submitStayConfirmation(
                                  current.id,
                                  "host",
                                  "confirmed",
                                );
                                toast.success(
                                  res.status === "completed"
                                    ? "Проживання та оплату підтверджено обома сторонами"
                                    : "Ваше підтвердження зафіксовано — очікуємо підтвердження гостя",
                                );
                              } catch (err) {
                                toast.error(err instanceof Error ? err.message : "Помилка");
                              }
                            }}
                          >
                            Підтвердити проживання та оплату
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              try {
                                submitStayConfirmation(current.id, "host", "no_show", {
                                  note: "Гість не з'явився",
                                });
                                toast.success("Зафіксовано незаїзд (no-show)");
                              } catch (err) {
                                toast.error(err instanceof Error ? err.message : "Помилка");
                              }
                            }}
                          >
                            Гість не заїхав
                          </Button>
                        </>
                      )}

                    {!["cancelled", "rejected"].includes(current.status) &&
                      !current.disputeOpenedAt && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setConfirmAction({
                              title: "Відкрити спір по бронюванню?",
                              description: "Опишіть причину звернення до адміністрації ROVVELA.",
                              confirmLabel: "Відкрити спір",
                              reasonLabel: "Причина спору",
                              onConfirm: (reason) => {
                                try {
                                  openBookingDispute(
                                    current.id,
                                    "stay",
                                    reason || "Спірна ситуація",
                                  );
                                  toast.success("Спір відкрито");
                                } catch (err) {
                                  toast.error(err instanceof Error ? err.message : "Помилка");
                                }
                              },
                            })
                          }
                        >
                          <ShieldAlert className="size-4" /> Спір
                        </Button>
                      )}

                    {["pending", "confirmed"].includes(current.status) && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-rose-700 hover:bg-rose-50"
                        onClick={() =>
                          setConfirmAction({
                            title: "Скасувати бронювання з боку власника?",
                            description: "Дати буде звільнено, а гість отримає сповіщення.",
                            confirmLabel: "Скасувати",
                            destructive: true,
                            reasonLabel: "Причина скасування",
                            onConfirm: (reason) => {
                              void cancelBookingWithPolicyRefund(current.id, "host", reason)
                                .then(() => {
                                  toast.success("Бронювання скасовано");
                                  setInspect(null);
                                })
                                .catch((err) =>
                                  toast.error(err instanceof Error ? err.message : "Помилка"),
                                );
                            },
                          })
                        }
                      >
                        <X className="size-4" /> Скасувати
                      </Button>
                    )}
                  </div>
                </div>
              );
            })()}
        </DialogContent>
      </Dialog>

      <ConfirmDialog action={confirmAction} onClose={() => setConfirmAction(null)} />
    </WorkspacePage>
  );
}

/* ============================================================================
 * 8. ЗАПИТИ — Dedicated Incoming Booking Requests Queue
 * ==========================================================================*/
export function HostRequestsPage() {
  const app = useApp();
  const me = currentUser(app);
  const [confirmAction, setConfirmAction] = useState<PendingAction | null>(null);

  const requests = useMemo(
    () =>
      me
        ? app.bookings
            .filter(
              (b) => isHostOfRecord(b, me) && ["pending", "awaiting_payment"].includes(b.status),
            )
            .sort((a, b) => a.from.localeCompare(b.from))
        : [],
    [app.bookings, me],
  );

  return (
    <WorkspacePage>
      <PageTitle
        title="Вхідні запити"
        subtitle="Опрацьовуйте нові заявки гостей максимально швидко, щоб підвищити конверсію бронювань."
      />

      <Surface noPadding>
        {requests.length === 0 ? (
          <EmptyView
            icon={Inbox}
            title="Черга запитів порожня"
            description="Усі вхідні заявки на бронювання вже розглянуті."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {requests.map((b) => {
              const listing = app.listings.find((l) => l.id === b.listingId);
              const guest = app.users.find(
                (u) => u.id === b.travelerId || (b.travelerUid && u.uid === b.travelerUid),
              );
              return (
                <div
                  key={b.id}
                  className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3.5">
                    <UserAvatar name={guest?.name ?? "Гість"} avatarUrl={guest?.avatarUrl} />
                    <div>
                      <p className="font-semibold text-slate-950">
                        {guest?.name ?? "Гість"} ·{" "}
                        <span className="font-normal text-slate-600">
                          {listing?.title ?? b.listingId}
                        </span>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
                        {fmtDate(b.from)} — {fmtDate(b.to)} · {b.nights} {nightsLabel(b.nights)} ·{" "}
                        {b.guests} {guestsLabel(b.guests)}
                      </p>
                      <p className="mt-1 text-sm font-semibold tabular-nums text-slate-950">
                        {money(b.total, b.currency ?? "UAH")}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                      onClick={() => {
                        try {
                          setBookingStatus(b.id, "confirmed");
                          toast.success("Запит підтверджено!");
                        } catch (err) {
                          toast.error(err instanceof Error ? err.message : "Помилка підтвердження");
                        }
                      }}
                    >
                      <Check className="size-4" /> Підтвердити
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-rose-700 hover:bg-rose-50"
                      onClick={() =>
                        setConfirmAction({
                          title: "Відхилити запит на бронювання?",
                          description: "Вкажіть коротку причину — гість отримає сповіщення.",
                          confirmLabel: "Відхилити",
                          destructive: true,
                          reasonLabel: "Причина відхилення",
                          onConfirm: (reason) => {
                            try {
                              rejectBooking(b.id, reason);
                              toast.success("Запит відхилено");
                            } catch (err) {
                              toast.error(err instanceof Error ? err.message : "Помилка");
                            }
                          },
                        })
                      }
                    >
                      <X className="size-4" /> Відхилити
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Surface>

      <ConfirmDialog action={confirmAction} onClose={() => setConfirmAction(null)} />
    </WorkspacePage>
  );
}

/* ============================================================================
 * 9. ГОСТІ — Host Guest CRM Directory
 * ==========================================================================*/
export function HostGuestsPage() {
  const app = useApp();
  const me = currentUser(app);
  const [query, setQuery] = useState("");

  const guestRows = useMemo(() => {
    if (!me) return [];
    const myBookings = app.bookings.filter((b) => isHostOfRecord(b, me));
    const map = new Map<
      string,
      {
        id: string;
        name: string;
        email: string;
        phone: string;
        avatarUrl?: string | undefined;
        bookingsCount: number;
        completedCount: number;
        totalSpend: number;
        lastStay: string;
      }
    >();

    for (const b of myBookings) {
      const user = app.users.find(
        (u) => u.id === b.travelerId || (b.travelerUid && u.uid === b.travelerUid),
      );
      const key = user?.id ?? b.travelerId;
      const existing = map.get(key) ?? {
        id: key,
        name: user?.name ?? "Гість ROVVELA",
        email: user?.email ?? "—",
        phone: user?.phone ?? "—",
        avatarUrl: user?.avatarUrl,
        bookingsCount: 0,
        completedCount: 0,
        totalSpend: 0,
        lastStay: b.from,
      };
      existing.bookingsCount += 1;
      if (b.status === "completed") existing.completedCount += 1;
      if (["confirmed", "checked_in", "completed"].includes(b.status)) {
        existing.totalSpend += b.total;
      }
      if (b.from > existing.lastStay) existing.lastStay = b.from;
      map.set(key, existing);
    }

    return [...map.values()]
      .filter((g) =>
        query.trim()
          ? `${g.name} ${g.email} ${g.phone}`.toLowerCase().includes(query.toLowerCase())
          : true,
      )
      .sort((a, b) => b.totalSpend - a.totalSpend);
  }, [app.bookings, app.users, me, query]);

  return (
    <WorkspacePage>
      <PageTitle
        title="База гостей"
        subtitle="Усі мандрівники, які бронювали ваші об'єкти: історія проживань, контакти та загальний оборот."
        actions={
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Пошук гостя…"
            className="w-64"
          />
        }
      />

      <Surface noPadding>
        {guestRows.length === 0 ? (
          <EmptyView
            icon={Users}
            title="Гостей поки немає"
            description="Після першого бронювання контактні дані та історія кожного гостя з'являться тут."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Гість</th>
                  <th className="px-4 py-3">Контакти</th>
                  <th className="px-4 py-3 text-right">Бронювань</th>
                  <th className="px-4 py-3 text-right">Завершено</th>
                  <th className="px-4 py-3">Останній заїзд</th>
                  <th className="px-5 py-3 text-right">Загальний оборот</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {guestRows.map((g) => (
                  <tr key={g.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <UserAvatar name={g.name} avatarUrl={g.avatarUrl} size="sm" />
                        <span className="font-semibold text-slate-900">{g.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <p>{g.phone}</p>
                      <p className="text-slate-400">{g.email}</p>
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums text-slate-800">
                      {g.bookingsCount}
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums text-emerald-700">
                      {g.completedCount}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 tabular-nums">
                      {fmtDate(g.lastStay)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-slate-950">
                      {money(g.totalSpend)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Surface>
    </WorkspacePage>
  );
}

/* ============================================================================
 * 10. ПОВІДОМЛЕННЯ — Host Guest Inbox
 * ==========================================================================*/
export function HostMessagesPage() {
  const app = useApp();
  const me = currentUser(app);
  const myThreads = useMemo(
    () =>
      me ? app.threads.filter((t) => t.hostId === me.id || (me.uid && t.hostUid === me.uid)) : [],
    [app.threads, me],
  );

  const [activeId, setActiveId] = useState(myThreads[0]?.id ?? "");
  const [draft, setDraft] = useState("");
  const activeThread = myThreads.find((t) => t.id === activeId) ?? myThreads[0] ?? null;

  useEffect(() => {
    if (activeThread?.unread) markThreadRead(activeThread.id);
  }, [activeThread?.id, activeThread?.unread]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !draft.trim()) return;
    try {
      sendThreadMessage(activeThread.id, draft.trim());
      setDraft("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося надіслати");
    }
  };

  return (
    <WorkspacePage>
      <PageTitle
        title="Повідомлення від гостей"
        subtitle="Відповідайте гостям щодо вільних дат, умов заїзду та додаткових послуг."
      />

      {myThreads.length === 0 ? (
        <Surface>
          <EmptyView
            icon={MessageSquare}
            title="Вхідних повідомлень поки немає"
            description="Коли гість напише вам щодо вашого об'єкта, діалог з'явиться тут."
          />
        </Surface>
      ) : (
        <div className="grid min-h-[540px] overflow-hidden rounded-xl border border-slate-200/80 bg-white lg:grid-cols-[320px_1fr]">
          <div className="divide-y divide-slate-100 border-b border-slate-200/80 lg:border-r lg:border-b-0">
            {myThreads.map((t) => {
              const listing = app.listings.find((l) => l.id === t.listingId);
              const guest = app.users.find(
                (u) => u.id === t.travelerId || (t.travelerUid && u.uid === t.travelerUid),
              );
              const last = t.messages[t.messages.length - 1];
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveId(t.id)}
                  className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                    activeThread?.id === t.id ? "bg-[#0F4C45]/[0.07]" : "hover:bg-slate-50"
                  }`}
                >
                  <PhotoFrame
                    src={listing?.photos[0]}
                    alt={listing?.title ?? "Об'єкт"}
                    className="size-11 shrink-0 rounded-lg"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {guest?.name ?? "Гість"}
                      </p>
                      {t.unread && (
                        <span className="text-[11px] font-semibold text-[#0F4C45]">Нове</span>
                      )}
                    </div>
                    <p className="truncate text-xs text-slate-500">
                      {listing?.title ?? t.listingId}
                    </p>
                    {last && <p className="mt-1 truncate text-xs text-slate-600">{last.text}</p>}
                  </div>
                </button>
              );
            })}
          </div>

          {activeThread && (
            <div className="flex flex-col">
              <div className="border-b border-slate-100 px-5 py-3.5">
                <p className="text-sm font-semibold text-slate-950">
                  {app.users.find((u) => u.id === activeThread.travelerId)?.name ?? "Гість"}
                </p>
                <p className="text-xs text-slate-500">
                  {app.listings.find((l) => l.id === activeThread.listingId)?.title ??
                    activeThread.listingId}
                </p>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto p-5">
                {activeThread.messages.map((m, idx) => {
                  const mine = m.from === "host";
                  return (
                    <div
                      key={`${m.at}-${idx}`}
                      className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                          mine
                            ? "bg-[#0F4C45] text-white"
                            : "border border-slate-200 bg-slate-50 text-slate-900"
                        }`}
                      >
                        {m.text}
                      </div>
                      <span className="mt-1 text-[11px] text-slate-400 tabular-nums">
                        {fmtDateTime(m.at)}
                      </span>
                    </div>
                  );
                })}
              </div>
              <form
                onSubmit={handleSend}
                className="flex items-center gap-2 border-t border-slate-100 p-4"
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Напишіть відповідь гостю…"
                  className={wsInput}
                />
                <Button
                  type="submit"
                  disabled={!draft.trim()}
                  className="shrink-0 bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                >
                  <Send className="size-4" /> Надіслати
                </Button>
              </form>
            </div>
          )}
        </div>
      )}
    </WorkspacePage>
  );
}
