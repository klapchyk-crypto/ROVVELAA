import {
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Send,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { NotificationsView } from "@/cabinets/shared/NotificationsView";
import { BookingStatusLabel, fmtRange } from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { addDays, money, toISODate } from "@/modules/shared/format";
import { isListingDeleted } from "@/modules/shared/rules";
import {
  currentUser,
  isHostOfRecord,
  isOwnerOfListing,
  markThreadRead,
  rejectBooking,
  sendThreadMessage,
  setBasePrice,
  setBookingStatus,
  setMinNights,
  submitStayConfirmation,
  toggleBlockedDate,
  upsertSeasonalPrice,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];

function getMonthGrid(year: number, month: number): Array<string | null> {
  const first = new Date(year, month, 1);
  const startOffset = (first.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: Array<string | null> = [];
  for (let i = 0; i < startOffset; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) {
    const dt = new Date(year, month, d);
    cells.push(toISODate(dt));
  }
  return cells;
}

export function HostCalendarPage() {
  const app = useApp();
  const session = useAuthSession();
  const me = currentUser(app);

  const myListings = useMemo(
    () =>
      app.listings.filter(
        (l) => !isListingDeleted(l) && isOwnerOfListing(l, me),
      ),
    [app.listings, me],
  );

  const [selectedListingId, setSelectedListingId] = useState<string>(myListings[0]?.id ?? "");
  const activeListing = myListings.find((l) => l.id === selectedListingId) ?? myListings[0] ?? null;

  const nowDate = new Date();
  const [year, setYear] = useState(nowDate.getFullYear());
  const [month, setMonth] = useState(nowDate.getMonth());

  const [priceInput, setPriceInput] = useState(String(activeListing?.price ?? ""));
  const [minNightsInput, setMinNightsInput] = useState(String(activeListing?.minNights ?? 1));
  const [seasonFrom, setSeasonFrom] = useState("");
  const [seasonTo, setSeasonTo] = useState("");
  const [seasonPrice, setSeasonPrice] = useState("");

  useEffect(() => {
    if (!activeListing) return;
    setSelectedListingId(activeListing.id);
    setPriceInput(String(activeListing.price));
    setMinNightsInput(String(activeListing.minNights ?? 1));
  }, [activeListing?.id, activeListing?.price, activeListing?.minNights]);

  const bookedDates = useMemo(() => {
    const set = new Set<string>();
    if (!activeListing) return set;
    for (const b of app.bookings) {
      if (b.listingId !== activeListing.id) continue;
      if (!["confirmed", "checked_in", "awaiting_stay_confirmation"].includes(b.status)) continue;
      for (let i = 0; i < b.nights; i += 1) {
        set.add(addDays(b.from, i));
      }
    }
    return set;
  }, [app.bookings, activeListing]);

  const blockedSet = useMemo(
    () => new Set(activeListing?.blockedDates ?? []),
    [activeListing?.blockedDates],
  );

  const grid = useMemo(() => getMonthGrid(year, month), [year, month]);
  const monthLabel = new Intl.DateTimeFormat("uk-UA", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, month, 1));

  const prevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };
  const nextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const handleToggleDay = (dateIso: string) => {
    if (!activeListing) return;
    if (bookedDates.has(dateIso)) {
      toast.info("Ця дата зайнята підтвердженим бронюванням");
      return;
    }
    try {
      toggleBlockedDate(activeListing.id, dateIso, "Закрито власником");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося оновити дату");
    }
  };

  const handleSavePricing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeListing) return;
    const price = Math.round(Number(priceInput));
    const minNights = Math.max(1, Math.round(Number(minNightsInput)));
    if (!Number.isFinite(price) || price < 100) {
      toast.error("Вкажіть коректну ціну за ніч");
      return;
    }
    try {
      setBasePrice(activeListing.id, price);
      setMinNights(activeListing.id, minNights);
      toast.success("Базову ціну та мінімум ночей оновлено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося оновити ціни");
    }
  };

  const handleAddSeason = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeListing || !seasonFrom || !seasonTo || !seasonPrice) {
      toast.error("Заповніть дати та сезонну ціну");
      return;
    }
    try {
      upsertSeasonalPrice(activeListing.id, {
        from: seasonFrom,
        to: seasonTo,
        price: Math.round(Number(seasonPrice)),
        label: "Сезонний тариф",
      });
      setSeasonFrom("");
      setSeasonTo("");
      setSeasonPrice("");
      toast.success("Сезонну ціну додано");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося додати сезонну ціну");
    }
  };

  if (!activeListing) {
    return (
      <div className="glass-sheet rounded-3xl p-10 text-center">
        <Calendar className="mx-auto size-10 text-[#0F4C45]" />
        <h2 className="mt-4 font-display text-lg font-semibold text-neutral-950">
          Додайте об&apos;єкт, щоб керувати календарем
        </h2>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
            Календар і ціни
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Натисніть на будь-яку вільну дату, щоб заблокувати або відкрити її для бронювань.
          </p>
        </div>

        <select
          value={activeListing.id}
          onChange={(e) => setSelectedListingId(e.target.value)}
          aria-label="Оберіть об'єкт"
          className="h-11 rounded-xl border border-neutral-200 bg-white px-3.5 text-sm font-medium text-neutral-950"
        >
          {myListings.map((l) => (
            <option key={l.id} value={l.id}>
              {l.title} ({l.city})
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Interactive Month Grid */}
        <div className="rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs backdrop-blur-md sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold capitalize text-neutral-950">
              {monthLabel}
            </h2>
            <div className="flex items-center gap-1.5">
              <Button type="button" size="sm" variant="outline" onClick={prevMonth} className="size-9 p-0 rounded-xl">
                <ChevronLeft className="size-4" />
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={nextMonth} className="size-9 p-0 rounded-xl">
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-neutral-500">
            {WEEKDAYS.map((d) => (
              <div key={d} className="py-1.5">
                {d}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1.5">
            {grid.map((dateIso, idx) => {
              if (!dateIso) return <div key={`empty-${idx}`} />;
              const dayNum = Number(dateIso.slice(8, 10));
              const isBooked = bookedDates.has(dateIso);
              const isBlocked = blockedSet.has(dateIso);
              return (
                <button
                  key={dateIso}
                  type="button"
                  onClick={() => handleToggleDay(dateIso)}
                  className={cn(
                    "flex h-12 flex-col items-center justify-center rounded-xl border text-sm font-medium tabular-nums transition-all",
                    isBooked
                      ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                      : isBlocked
                        ? "border-neutral-300 bg-neutral-200/80 text-neutral-500 line-through"
                        : "border-neutral-200/70 bg-white text-neutral-900 hover:border-[#0F4C45]",
                  )}
                >
                  <span>{dayNum}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap gap-4 border-t border-neutral-200/70 pt-4 text-xs text-neutral-600">
            <span>Вільна дата — біла</span>
            <span className="font-medium text-emerald-800">Бронювання — зелена</span>
            <span className="line-through text-neutral-500">Заблоковано — сіра</span>
          </div>
        </div>

        {/* Pricing & Seasonal Controls */}
        <div className="space-y-4">
          <form
            onSubmit={handleSavePricing}
            className="space-y-4 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs backdrop-blur-md"
          >
            <h2 className="font-display text-base font-semibold text-neutral-950">Базовий тариф</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-sm">
                <span className="font-medium text-neutral-700">Ціна / ніч (₴)</span>
                <Input
                  type="number"
                  min={100}
                  value={priceInput}
                  onChange={(e) => setPriceInput(e.target.value)}
                  className="h-11 rounded-xl bg-white tabular-nums"
                />
              </label>
              <label className="space-y-1 text-sm">
                <span className="font-medium text-neutral-700">Мін. ночей</span>
                <Input
                  type="number"
                  min={1}
                  max={30}
                  value={minNightsInput}
                  onChange={(e) => setMinNightsInput(e.target.value)}
                  className="h-11 rounded-xl bg-white tabular-nums"
                />
              </label>
            </div>
            <Button
              type="submit"
              className="h-10 rounded-xl bg-[#0F4C45] px-5 text-white hover:bg-[#0B3B35]"
            >
              Зберегти тариф
            </Button>
          </form>

          <form
            onSubmit={handleAddSeason}
            className="space-y-3 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs backdrop-blur-md"
          >
            <h2 className="font-display text-base font-semibold text-neutral-950">Сезонна ціна</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <Input
                type="date"
                value={seasonFrom}
                onChange={(e) => setSeasonFrom(e.target.value)}
                className="h-10 rounded-xl bg-white"
              />
              <Input
                type="date"
                value={seasonTo}
                onChange={(e) => setSeasonTo(e.target.value)}
                className="h-10 rounded-xl bg-white"
              />
            </div>
            <Input
              type="number"
              min={100}
              value={seasonPrice}
              onChange={(e) => setSeasonPrice(e.target.value)}
              placeholder="Ціна за ніч у ці дати (₴)"
              className="h-10 rounded-xl bg-white tabular-nums"
            />
            <Button type="submit" variant="outline" className="h-10 rounded-xl bg-white">
              Додати сезонний тариф
            </Button>

            {(activeListing.seasonal?.length ?? 0) > 0 && (
              <div className="space-y-1.5 border-t border-neutral-200/70 pt-3 text-xs text-neutral-600 tabular-nums">
                {activeListing.seasonal!.map((s, i) => (
                  <div key={`${s.from}-${s.to}-${i}`} className="flex items-center justify-between">
                    <span>{fmtRange(s.from, s.to)}</span>
                    <span className="font-semibold text-neutral-950">{money(s.price)} / ніч</span>
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

export function HostPricingPage() {
  return <HostCalendarPage />;
}

function HostOperationsHub({
  initialSection = "bookings",
  initialFilter = "pending",
}: {
  initialSection?: "bookings" | "messages" | "notifications";
  initialFilter?: "pending" | "confirmed" | "completed" | "cancelled";
}) {
  const app = useApp();
  const session = useAuthSession();
  const me = currentUser(app);
  const [section, setSection] = useState<"bookings" | "messages" | "notifications">(initialSection);
  const [filter, setFilter] = useState<"pending" | "confirmed" | "completed" | "cancelled">(initialFilter);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  const myBookings = useMemo(() => {
    if (!me) return [];
    return app.bookings
      .filter((b) => !b.isTest && isHostOfRecord(b, me))
      .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
  }, [app.bookings, me]);

  const pendingList = myBookings.filter((b) => b.status === "pending");
  const confirmedList = myBookings.filter((b) =>
    ["confirmed", "checked_in", "awaiting_stay_confirmation", "needs_review", "awaiting_payment"].includes(
      b.status,
    ),
  );
  const completedList = myBookings.filter((b) => b.status === "completed");
  const cancelledList = myBookings.filter((b) =>
    ["cancelled", "rejected", "no_show"].includes(b.status),
  );

  const shownBookings =
    filter === "pending"
      ? pendingList
      : filter === "confirmed"
        ? confirmedList
        : filter === "completed"
          ? completedList
          : cancelledList;

  const uid = me?.uid ?? me?.id ?? session.uid ?? "";
  const myThreads = useMemo(
    () =>
      app.threads
        .filter((t) => t.hostId === me?.id || (uid && t.hostUid === uid))
        .sort((a, b) => (b.messages.at(-1)?.at ?? "").localeCompare(a.messages.at(-1)?.at ?? "")),
    [app.threads, me?.id, uid],
  );
  const activeThread = myThreads.find((t) => t.id === selectedThreadId) ?? myThreads[0] ?? null;

  const handleConfirm = (id: string) => {
    try {
      setBookingStatus(id, "confirmed");
      toast.success("Бронювання підтверджено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося підтвердити");
    }
  };

  const handleReject = (id: string) => {
    try {
      rejectBooking(id, rejectReason.trim() || "Відхилено власником");
      setRejectingId(null);
      setRejectReason("");
      toast.success("Запит відхилено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося відхилити");
    }
  };

  const handleConfirmStay = (id: string) => {
    try {
      submitStayConfirmation(id, "host", "confirmed");
      toast.success("Проживання підтверджено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося підтвердити проживання");
    }
  };

  const handleSendMessage = () => {
    if (!activeThread || !replyDraft.trim()) return;
    try {
      sendThreadMessage(activeThread.id, replyDraft.trim(), "host");
      setReplyDraft("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося надіслати повідомлення");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
            Бронювання та зв&apos;язок із гостями
          </h1>
          <p className="mt-1 text-sm text-neutral-600 tabular-nums">
            Усього бронювань: {myBookings.length} · Нових запитів: {pendingList.length}
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-neutral-200/80 bg-white/75 p-1">
          {(
            [
              { id: "bookings", label: "Бронювання", icon: CheckCircle2 },
              { id: "messages", label: `Чати (${myThreads.length})`, icon: MessageSquare },
              { id: "notifications", label: "Сповіщення", icon: Bell },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={cn(
                  "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium transition-colors whitespace-nowrap",
                  section === item.id
                    ? "bg-neutral-950 text-white"
                    : "text-neutral-600 hover:text-neutral-950",
                )}
              >
                <Icon className="size-4" /> {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {section === "notifications" ? (
        <NotificationsView role="host" />
      ) : section === "messages" ? (
        myThreads.length === 0 ? (
          <div className="glass-sheet rounded-3xl p-10 text-center">
            <MessageSquare className="mx-auto size-10 text-[#0F4C45]" />
            <h2 className="mt-4 font-display text-lg font-semibold text-neutral-950">
              Повідомлень поки немає
            </h2>
          </div>
        ) : (
          <div className="grid gap-4 overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs md:grid-cols-[260px_1fr]">
            <aside className="divide-y divide-neutral-200/70 border-b border-neutral-200/70 md:border-r md:border-b-0">
              {myThreads.map((t) => {
                const guest = app.users.find(
                  (u) => u.id === t.travelerId || (t.travelerUid && u.uid === t.travelerUid),
                );
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setSelectedThreadId(t.id);
                      markThreadRead(t.id);
                    }}
                    className={cn(
                      "w-full p-4 text-left transition-colors",
                      activeThread?.id === t.id ? "bg-[#0F4C45]/8" : "hover:bg-neutral-50",
                    )}
                  >
                    <p className="truncate text-sm font-semibold text-neutral-950">
                      {guest?.name ?? "Гість"}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-neutral-500">
                      {t.messages.at(-1)?.text ?? "Немає повідомлень"}
                    </p>
                  </button>
                );
              })}
            </aside>
            {activeThread && (
              <div className="flex min-h-[360px] flex-col">
                <div className="flex-1 space-y-3 overflow-y-auto p-5">
                  {activeThread.messages.map((m, idx) => {
                    const mine = m.from === "host";
                    return (
                      <div key={`${m.at}-${idx}`} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                        <div
                          className={cn(
                            "max-w-[80%] rounded-2xl px-4 py-2.5 text-sm",
                            mine ? "bg-[#0F4C45] text-white" : "bg-neutral-100 text-neutral-900",
                          )}
                        >
                          {m.text}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex gap-2 border-t border-neutral-200/70 p-4">
                  <Input
                    value={replyDraft}
                    onChange={(e) => setReplyDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                    placeholder="Відповісти гостю…"
                    className="h-11 rounded-xl bg-white"
                  />
                  <Button
                    type="button"
                    onClick={handleSendMessage}
                    disabled={!replyDraft.trim()}
                    className="h-11 rounded-xl bg-[#0F4C45] px-4 text-white"
                  >
                    <Send className="size-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )
      ) : (
        <>
          <div className="inline-flex flex-wrap rounded-xl border border-neutral-200/80 bg-white/75 p-1">
            {(
              [
                { id: "pending", label: "Запити", count: pendingList.length },
                { id: "confirmed", label: "Підтверджені", count: confirmedList.length },
                { id: "completed", label: "Завершені", count: completedList.length },
                { id: "cancelled", label: "Скасовані", count: cancelledList.length },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={cn(
                  "inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium transition-colors",
                  filter === t.id ? "bg-neutral-950 text-white" : "text-neutral-600 hover:text-neutral-950",
                )}
              >
                <span>{t.label}</span>
                <span className="tabular-nums text-xs opacity-75">{t.count}</span>
              </button>
            ))}
          </div>

          {shownBookings.length === 0 ? (
            <div className="glass-sheet rounded-3xl p-10 text-center">
              <p className="text-sm text-neutral-600">У цій категорії бронювань поки немає.</p>
            </div>
          ) : (
            <div className="divide-y divide-neutral-200/80 overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs backdrop-blur-md">
              {shownBookings.map((b) => {
                const listing = app.listings.find((l) => l.id === b.listingId);
                const guest = app.users.find(
                  (u) => u.id === b.travelerId || (b.travelerUid && u.uid === b.travelerUid),
                );
                const canConfirmStay =
                  ["confirmed", "checked_in", "awaiting_stay_confirmation"].includes(b.status) &&
                  b.hostStayConfirmation !== "confirmed";

                return (
                  <div key={b.id} className="space-y-3 p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <p className="text-xs text-neutral-500">
                          <BookingStatusLabel status={b.status} /> ·{" "}
                          <span className="font-mono tabular-nums">{b.id}</span>
                        </p>
                        <h3 className="truncate font-display text-base font-semibold text-neutral-950">
                          {listing?.title ?? "Об'єкт"}
                        </h3>
                        <p className="text-sm text-neutral-600 tabular-nums">
                          {guest?.name ?? "Гість"}
                          {guest?.phone ? ` (${guest.phone})` : ""} · {fmtRange(b.from, b.to)} ·{" "}
                          {b.guests} гост. ·{" "}
                          <span className="font-semibold text-neutral-950">{money(b.total)}</span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                        {b.status === "pending" && (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleConfirm(b.id)}
                              className="h-10 rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35]"
                            >
                              <Check className="size-4" /> Підтвердити
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setRejectingId(b.id)}
                              className="h-10 rounded-xl border-red-200 text-red-700 hover:bg-red-50"
                            >
                              <X className="size-4" /> Відхилити
                            </Button>
                          </>
                        )}

                        {canConfirmStay && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleConfirmStay(b.id)}
                            className="h-10 rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35]"
                          >
                            <CheckCircle2 className="size-4" /> Проживання відбулося
                          </Button>
                        )}
                      </div>
                    </div>

                    {rejectingId === b.id && (
                      <div className="flex flex-col gap-2 rounded-2xl bg-red-50/70 p-3 sm:flex-row">
                        <Input
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Причина відхилення (необов'язково)"
                          className="h-10 rounded-xl bg-white"
                        />
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            onClick={() => handleReject(b.id)}
                            className="h-10 rounded-xl"
                          >
                            Підтвердити відхилення
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setRejectingId(null)}
                            className="h-10 rounded-xl"
                          >
                            Скасувати
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function HostBookingsPage() {
  return <HostOperationsHub initialSection="bookings" initialFilter="confirmed" />;
}
export function HostRequestsPage() {
  return <HostOperationsHub initialSection="bookings" initialFilter="pending" />;
}
export function HostGuestsPage() {
  return <HostOperationsHub initialSection="bookings" initialFilter="confirmed" />;
}
export function HostMessagesPage() {
  return <HostOperationsHub initialSection="messages" />;
}
