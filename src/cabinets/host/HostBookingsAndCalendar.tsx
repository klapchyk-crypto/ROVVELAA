import {
  AlertTriangle,
  Banknote,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  DoorOpen,
  Lock,
  MessageSquare,
  Send,
  Trash2,
  Unlock,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { NotificationsView } from "@/cabinets/shared/NotificationsView";
import {
  BookingStatusLabel,
  BookingStayPaymentSummary,
  fmtRange,
} from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { addDays, money, nightsBetween, toISODate } from "@/modules/shared/format";
import { priceForDate } from "@/modules/shared/pricing";
import { isListingDeleted } from "@/modules/shared/rules";
import {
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
} from "@/modules/shared/store";

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];

function getMonthGrid(year: number, month: number): Array<string | null> {
  const first = new Date(year, month, 1);
  const startOffset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: Array<string | null> = [];
  for (let i = 0; i < startOffset; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push(toISODate(new Date(year, month, d)));
  }
  return cells;
}

function enumerateRangeDates(from: string, to: string): string[] {
  if (!from || !to || from > to) return [];
  const count = nightsBetween(from, to);
  if (count > 366) return [];
  const dates: string[] = [];
  for (let i = 0; i <= count; i += 1) {
    dates.push(addDays(from, i));
  }
  return dates;
}

export function HostCalendarPage() {
  const app = useApp();
  const me = currentUser(app);

  const myListings = useMemo(
    () => app.listings.filter((l) => !isListingDeleted(l) && isOwnerOfListing(l, me)),
    [app.listings, me],
  );

  const [selectedListingId, setSelectedListingId] = useState<string>(myListings[0]?.id ?? "");
  const activeListing = myListings.find((l) => l.id === selectedListingId) ?? myListings[0] ?? null;

  const nowDate = new Date();
  const [year, setYear] = useState(nowDate.getFullYear());
  const [month, setMonth] = useState(nowDate.getMonth());

  // Base pricing & min nights
  const [priceInput, setPriceInput] = useState(String(activeListing?.price ?? ""));
  const [minNightsInput, setMinNightsInput] = useState(String(activeListing?.minNights ?? 1));

  // Bulk block/unblock range
  const [blockFrom, setBlockFrom] = useState("");
  const [blockTo, setBlockTo] = useState("");
  const [blockReason, setBlockReason] = useState("");

  // Seasonal pricing
  const [seasonFrom, setSeasonFrom] = useState("");
  const [seasonTo, setSeasonTo] = useState("");
  const [seasonPrice, setSeasonPrice] = useState("");
  const [seasonLabel, setSeasonLabel] = useState("");

  useEffect(() => {
    if (!activeListing) return;
    setSelectedListingId(activeListing.id);
    setPriceInput(String(activeListing.price));
    setMinNightsInput(String(activeListing.minNights ?? 1));
  }, [activeListing]);

  const bookedDates = useMemo(() => {
    const set = new Set<string>();
    if (!activeListing) return set;
    for (const b of app.bookings) {
      if (b.isTest || b.listingId !== activeListing.id) continue;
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

  const handleToggleDay = (iso: string) => {
    if (!activeListing) return;
    if (bookedDates.has(iso)) {
      toast.info("На цю дату вже є підтверджене бронювання");
      return;
    }
    try {
      toggleBlockedDate(activeListing.id, iso);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося змінити доступність");
    }
  };

  const handleBatchAvailability = (action: "block" | "unblock") => {
    if (!activeListing) return;
    const dates = enumerateRangeDates(blockFrom, blockTo);
    if (dates.length === 0) {
      toast.error("Вкажіть коректний період дат (початок ≤ кінець)");
      return;
    }
    try {
      const res = setBlockedDatesBatch(activeListing.id, dates, action, blockReason.trim());
      if (res.skippedBooked.length > 0) {
        toast.info(
          `${action === "block" ? "Закрито" : "Відкрито"} дат: ${res.changed.length}. Пропущено зайнятих бронюваннями: ${res.skippedBooked.length}`,
        );
      } else {
        toast.success(
          `${action === "block" ? "Закрито" : "Відкрито"} ${res.changed.length} дн. у календарі`,
        );
      }
      setBlockReason("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося оновити період");
    }
  };

  const handleSavePricing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeListing) return;
    const price = Math.round(Number(priceInput));
    const minN = Math.max(1, Math.round(Number(minNightsInput) || 1));
    if (!Number.isFinite(price) || price <= 0) {
      toast.error("Вкажіть коректну ціну за ніч");
      return;
    }
    try {
      setBasePrice(activeListing.id, price);
      setMinNights(activeListing.id, minN);
      toast.success("Базову ціну та мін. термін оновлено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося зберегти ціну");
    }
  };

  const handleAddSeason = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeListing) return;
    const price = Math.round(Number(seasonPrice));
    if (!seasonFrom || !seasonTo || seasonFrom > seasonTo || !Number.isFinite(price) || price <= 0) {
      toast.error("Вкажіть коректний період дат та сезонну ціну");
      return;
    }
    try {
      upsertSeasonalPrice(activeListing.id, {
        from: seasonFrom,
        to: seasonTo,
        price,
        ...(seasonLabel.trim() ? { label: seasonLabel.trim() } : {}),
      });
      setSeasonFrom("");
      setSeasonTo("");
      setSeasonPrice("");
      setSeasonLabel("");
      toast.success("Сезонну ціну збережено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося додати сезонну ціну");
    }
  };

  const handleDeleteSeason = (ruleId: string) => {
    if (!activeListing) return;
    try {
      setSeasonal(
        activeListing.id,
        activeListing.seasonal.filter((sp) => sp.id !== ruleId),
      );
      toast.success("Сезонне правило видалено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося видалити правило");
    }
  };

  return (
    <div className="w-full min-w-0 max-w-full space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
            Календар і ціни
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Натискайте на дні для швидкого блокування або закривайте періоди з сезонними цінами.
          </p>
        </div>

        {myListings.length > 1 ? (
          <select
            value={activeListing?.id ?? ""}
            onChange={(e) => setSelectedListingId(e.target.value)}
            aria-label="Обрати об'єкт"
            className="h-11 w-full max-w-full rounded-xl border border-neutral-300 bg-white px-3.5 text-sm font-medium text-neutral-900 sm:w-auto"
          >
            {myListings.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title} ({l.city})
              </option>
            ))}
          </select>
        ) : activeListing ? (
          <div className="max-w-full truncate rounded-xl border border-neutral-200/80 bg-white/85 px-4 py-2 text-sm font-semibold text-neutral-900">
            {activeListing.title} · <span className="font-normal text-neutral-500">{activeListing.city}</span>
          </div>
        ) : null}
      </div>

      {!activeListing ? (
        <div className="glass-sheet rounded-3xl p-10 text-center">
          <Calendar className="mx-auto size-10 text-[#0F4C45]" />
          <h2 className="mt-4 font-display text-lg font-semibold text-neutral-950">
            Спершу додайте об&apos;єкт житла
          </h2>
          <p className="mt-1 text-sm text-neutral-600">
            Після створення об&apos;єкта тут з&apos;явиться інтерактивний календар доступності та
            цін.
          </p>
        </div>
      ) : (
        <div className="grid w-full min-w-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* Interactive Month Grid + Batch Range Control */}
          <div className="w-full min-w-0 space-y-4">
            <div
              data-testid="host-calendar-card"
              className="mx-auto w-full min-w-0 rounded-3xl border border-white/80 bg-white/85 p-3.5 shadow-xs backdrop-blur-md sm:p-6"
            >
              <div className="mb-4 flex items-center justify-between gap-2 sm:mb-5">
                <h2 className="min-w-0 truncate font-display text-lg font-semibold capitalize text-neutral-950">
                  {monthLabel}
                </h2>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    onClick={prevMonth}
                    className="size-9 rounded-xl bg-white"
                    aria-label="Попередній місяць"
                  >
                    <ChevronLeft className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    onClick={nextMonth}
                    className="size-9 rounded-xl bg-white"
                    aria-label="Наступний місяць"
                  >
                    <ChevronRight className="size-4" />
                  </Button>
                </div>
              </div>

              <div className="mx-auto grid w-full grid-cols-7 gap-1 text-center text-xs font-medium text-neutral-500 sm:gap-1.5">
                {WEEKDAYS.map((w) => (
                  <div key={w} className="min-w-0 py-1">
                    {w}
                  </div>
                ))}
              </div>

              <div
                data-testid="host-calendar-grid"
                className="mx-auto mt-1 grid w-full grid-cols-7 gap-1 sm:gap-1.5"
              >
                {grid.map((iso, idx) => {
                  if (!iso) return <div key={`empty-${idx}`} className="min-w-0" />;
                  const dayNum = Number(iso.slice(-2));
                  const isBooked = bookedDates.has(iso);
                  const isBlocked = blockedSet.has(iso);
                  const dayPrice = priceForDate(activeListing, iso);
                  const isCustomPrice = dayPrice !== activeListing.price;
                  const blockNote = activeListing.blockedReasons?.[iso];

                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => handleToggleDay(iso)}
                      title={
                        isBooked
                          ? "Заброньовано гостем"
                          : isBlocked
                            ? blockNote || "Закрито власником"
                            : `Вільно · ${money(dayPrice)}`
                      }
                      className={cn(
                        "flex min-h-[48px] w-full min-w-0 flex-col items-center justify-center overflow-hidden rounded-xl border px-0.5 py-1 text-xs transition-all tabular-nums sm:min-h-[56px] sm:px-1",
                        isBooked
                          ? "border-emerald-300 bg-emerald-100/90 text-emerald-950"
                          : isBlocked
                            ? "border-neutral-300 bg-neutral-200/85 text-neutral-500"
                            : isCustomPrice
                              ? "border-amber-300 bg-amber-50/75 text-neutral-950 hover:border-[#0F4C45]"
                              : "border-neutral-200/80 bg-white text-neutral-900 hover:border-[#0F4C45] hover:bg-[#0F4C45]/5",
                      )}
                    >
                      <span className={cn("font-semibold leading-none", isBlocked && "line-through")}>
                        {dayNum}
                      </span>
                      <span className="mt-1 max-w-full truncate text-[9px] leading-none opacity-80 sm:text-[10px]">
                        {isBooked ? "Бронь" : isBlocked ? "Закр." : `${dayPrice}₴`}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-neutral-200/70 pt-4 text-xs text-neutral-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-3 rounded-sm border border-neutral-300 bg-white" /> Вільно
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-3 rounded-sm bg-emerald-200" /> Заброньовано
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-3 rounded-sm bg-neutral-300" /> Закрито
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-3 rounded-sm border border-amber-300 bg-amber-100" />{" "}
                  Сезонна ціна
                </span>
              </div>
            </div>

            {/* Bulk Date-Range Block / Unblock */}
            <div className="w-full min-w-0 space-y-3 rounded-3xl border border-white/80 bg-white/85 p-4 shadow-xs sm:p-5">
              <h3 className="font-display text-base font-semibold text-neutral-950">
                Масове закриття або відкриття періоду
              </h3>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <Input
                  type="date"
                  value={blockFrom}
                  onChange={(e) => setBlockFrom(e.target.value)}
                  aria-label="Початок періоду"
                  className="h-10 w-full min-w-0 rounded-xl bg-white"
                />
                <Input
                  type="date"
                  value={blockTo}
                  onChange={(e) => setBlockTo(e.target.value)}
                  aria-label="Кінець періоду"
                  className="h-10 w-full min-w-0 rounded-xl bg-white"
                />
                <Input
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  placeholder="Причина (напр. ремонт)"
                  className="h-10 w-full min-w-0 rounded-xl bg-white"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleBatchAvailability("block")}
                  className="h-9 rounded-xl bg-neutral-950 text-white"
                >
                  <Lock className="size-3.5" /> Закрити період
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleBatchAvailability("unblock")}
                  className="h-9 rounded-xl bg-white"
                >
                  <Unlock className="size-3.5" /> Відкрити період
                </Button>
              </div>
            </div>
          </div>

          {/* Right Panel: Base Price & Seasonal Rules */}
          <div className="w-full min-w-0 space-y-5">
            <form
              onSubmit={handleSavePricing}
              className="space-y-4 rounded-3xl border border-white/80 bg-white/85 p-4 shadow-xs sm:p-5"
            >
              <h3 className="font-display text-base font-semibold text-neutral-950">
                Базовий тариф
              </h3>
              <label className="block space-y-1 text-sm">
                <span className="font-medium text-neutral-700">Ціна за ніч (UAH)</span>
                <Input
                  type="number"
                  min={1}
                  value={priceInput}
                  onChange={(e) => setPriceInput(e.target.value)}
                  className="h-11 rounded-xl bg-white tabular-nums"
                />
              </label>
              <label className="block space-y-1 text-sm">
                <span className="font-medium text-neutral-700">Мінімум ночей</span>
                <Input
                  type="number"
                  min={1}
                  max={90}
                  value={minNightsInput}
                  onChange={(e) => setMinNightsInput(e.target.value)}
                  className="h-11 rounded-xl bg-white tabular-nums"
                />
              </label>
              <Button
                type="submit"
                className="h-10 w-full rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
              >
                Зберегти тариф
              </Button>
            </form>

            <form
              onSubmit={handleAddSeason}
              className="space-y-3 rounded-3xl border border-white/80 bg-white/85 p-4 shadow-xs sm:p-5"
            >
              <h3 className="font-display text-base font-semibold text-neutral-950">
                Сезонна або святкова ціна
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Input
                  type="date"
                  value={seasonFrom}
                  onChange={(e) => setSeasonFrom(e.target.value)}
                  className="h-10 w-full min-w-0 rounded-xl bg-white"
                />
                <Input
                  type="date"
                  value={seasonTo}
                  onChange={(e) => setSeasonTo(e.target.value)}
                  className="h-10 w-full min-w-0 rounded-xl bg-white"
                />
              </div>
              <Input
                type="number"
                min={1}
                value={seasonPrice}
                onChange={(e) => setSeasonPrice(e.target.value)}
                placeholder="Ціна за ніч (UAH)"
                className="h-10 rounded-xl bg-white tabular-nums"
              />
              <Input
                value={seasonLabel}
                onChange={(e) => setSeasonLabel(e.target.value)}
                placeholder="Назва (напр. Святковий сезон)"
                className="h-10 rounded-xl bg-white"
              />
              <Button type="submit" variant="outline" className="h-10 w-full rounded-xl bg-white">
                Додати сезонну ціну
              </Button>

              {activeListing.seasonal.length > 0 && (
                <div className="space-y-1.5 border-t border-neutral-200/70 pt-3">
                  {activeListing.seasonal.map((sp) => (
                    <div
                      key={sp.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-neutral-50 px-3 py-2 text-xs tabular-nums"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-neutral-900">
                          {sp.label ? `${sp.label} · ` : ""}
                          {fmtRange(sp.from, sp.to)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-semibold text-neutral-950">{money(sp.price)}</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteSeason(sp.id)}
                          aria-label="Видалити сезонну ціну"
                          className="text-neutral-400 transition-colors hover:text-red-600"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function HostPricingPage() {
  return <HostCalendarPage />;
}

export function HostBookingsPage({
  defaultSection = "bookings",
}: {
  defaultSection?: "bookings" | "messages" | "notifications";
}) {
  const app = useApp();
  const me = currentUser(app);
  const [section, setSection] = useState<"bookings" | "messages" | "notifications">(defaultSection);
  const [statusFilter, setStatusFilter] = useState<
    "all" | "pending" | "active" | "completed" | "dispute" | "cancelled"
  >("all");
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [disputeBookingId, setDisputeBookingId] = useState<string | null>(null);
  const [disputeText, setDisputeText] = useState("");

  useEffect(() => {
    setSection(defaultSection);
  }, [defaultSection]);

  const myBookings = useMemo(
    () =>
      app.bookings
        .filter((b) => !b.isTest && isHostOfRecord(b, me))
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")),
    [app.bookings, me],
  );

  const shownBookings = useMemo(
    () =>
      myBookings.filter((b) => {
        if (statusFilter === "pending") return b.status === "pending";
        if (statusFilter === "active")
          return ["confirmed", "checked_in", "awaiting_stay_confirmation"].includes(b.status);
        if (statusFilter === "completed")
          return b.status === "completed" || b.status === "early_checkout";
        if (statusFilter === "dispute")
          return b.status === "needs_review" || b.hostPaymentStatus === "disputed";
        if (statusFilter === "cancelled")
          return ["cancelled", "rejected", "no_show"].includes(b.status);
        return true;
      }),
    [myBookings, statusFilter],
  );

  // Threads for host
  const myThreads = useMemo(() => {
    if (!me) return [];
    return app.threads
      .filter((t) => t.hostId === me.id || (me.uid && t.hostUid === me.uid))
      .sort((a, b) =>
        (b.messages.at(-1)?.at ?? "").localeCompare(a.messages.at(-1)?.at ?? ""),
      );
  }, [app.threads, me]);

  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const activeThread =
    myThreads.find((t) => t.id === selectedThreadId) ?? myThreads[0] ?? null;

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
      rejectBooking(id, rejectReason.trim() || "Обрані дати недоступні");
      setRejectingId(null);
      setRejectReason("");
      toast.success("Запит відхилено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося відхилити");
    }
  };

  const handleCheckIn = (id: string) => {
    try {
      markBookingCheckedIn(id);
      toast.success("Заселення гостя зафіксовано");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося зафіксувати заселення");
    }
  };

  const handleConfirmOnSitePayment = (id: string) => {
    try {
      updateHostPaymentStatus(id, "owner_confirmed", "Власник підтвердив отримання оплати на місці");
      toast.success("Отримання прямої оплати зафіксовано");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося оновити статус оплати");
    }
  };

  const handleStayOutcome = (id: string, outcome: "confirmed" | "no_show") => {
    try {
      submitStayConfirmation(id, "host", outcome);
      toast.success(
        outcome === "confirmed" ? "Проживання підтверджено" : "Зафіксовано незаїзд гостя",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося оновити статус проживання");
    }
  };

  const handleOpenDispute = (id: string) => {
    if (disputeText.trim().length < 5) {
      toast.error("Опишіть проблему (щонайменше 5 символів)");
      return;
    }
    try {
      openBookingDispute(id, "stay", disputeText.trim());
      setDisputeBookingId(null);
      setDisputeText("");
      toast.success("Спір передано адміністратору ROVVELA на перевірку");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося відкрити спір");
    }
  };

  const handleSendMessage = () => {
    if (!activeThread || !replyDraft.trim()) return;
    try {
      sendThreadMessage(activeThread.id, replyDraft.trim(), "host");
      setReplyDraft("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося надіслати");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
            {section === "bookings"
              ? "Бронювання гостей"
              : section === "messages"
                ? "Повідомлення гостей"
                : "Сповіщення"}
          </h1>
          <p className="mt-1 text-sm text-neutral-600 tabular-nums">
            Усього бронювань: {myBookings.length} · Чати: {myThreads.length}
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-neutral-200/80 bg-white/75 p-1">
          {(
            [
              { id: "bookings", label: "Бронювання", icon: Calendar },
              { id: "messages", label: "Чати", icon: MessageSquare },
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
                  "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium transition-all",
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
                const listing = app.listings.find((l) => l.id === t.listingId);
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
                    {listing && (
                      <p className="truncate text-[11px] text-[#0F4C45]">{listing.title}</p>
                    )}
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
                      <div
                        key={`${m.at}-${idx}`}
                        className={cn("flex", mine ? "justify-end" : "justify-start")}
                      >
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
        <div className="space-y-4">
          <div className="inline-flex flex-wrap rounded-xl border border-neutral-200/80 bg-white/75 p-1">
            {(
              [
                { id: "all", label: "Усі" },
                { id: "pending", label: "Очікують" },
                { id: "active", label: "Активні" },
                { id: "completed", label: "Завершені" },
                { id: "dispute", label: "Спори" },
                { id: "cancelled", label: "Скасовані" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={cn(
                  "min-h-[36px] rounded-lg px-3.5 text-sm font-medium transition-colors",
                  statusFilter === f.id
                    ? "bg-neutral-950 text-white"
                    : "text-neutral-600 hover:text-neutral-950",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          {shownBookings.length === 0 ? (
            <div className="glass-sheet rounded-3xl p-10 text-center">
              <h2 className="font-display text-lg font-semibold text-neutral-950">
                Бронювань у цьому фільтрі немає
              </h2>
            </div>
          ) : (
            <div className="divide-y divide-neutral-200/80 overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs backdrop-blur-md">
              {shownBookings.map((b) => {
                const listing = app.listings.find((l) => l.id === b.listingId);
                const guest = app.users.find(
                  (u) => u.id === b.travelerId || (b.travelerUid && u.uid === b.travelerUid),
                );
                const isLiveStay = ["confirmed", "checked_in", "awaiting_stay_confirmation"].includes(
                  b.status,
                );
                const canCheckIn = b.status === "confirmed";
                const canMarkPaid =
                  isLiveStay && b.hostPaymentStatus !== "owner_confirmed";
                const canConfirmStay =
                  isLiveStay && b.hostStayConfirmation !== "confirmed";

                return (
                  <div key={b.id} className="space-y-3 p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <p className="text-xs text-neutral-500">
                          <BookingStatusLabel status={b.status} /> ·{" "}
                          <span className="font-mono tabular-nums">{b.id}</span> · Комісія{" "}
                          {money(b.commission)} ({b.commissionPct ?? app.settings.commissionPct}%)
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
                        <BookingStayPaymentSummary booking={b} viewerRole="host" />
                      </div>

                      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                        {b.status === "pending" && (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleConfirm(b.id)}
                              className="h-9 rounded-xl bg-[#0F4C45] text-white"
                            >
                              <Check className="size-4" /> Підтвердити
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setRejectingId(b.id)}
                              className="h-9 rounded-xl border-red-200 text-red-700 hover:bg-red-50"
                            >
                              <X className="size-4" /> Відхилити
                            </Button>
                          </>
                        )}

                        {canCheckIn && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleCheckIn(b.id)}
                            className="h-9 rounded-xl bg-white"
                          >
                            <DoorOpen className="size-4" /> Заселився
                          </Button>
                        )}

                        {canMarkPaid && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleConfirmOnSitePayment(b.id)}
                            className="h-9 rounded-xl bg-white"
                          >
                            <Banknote className="size-4" /> Оплату отримано
                          </Button>
                        )}

                        {canConfirmStay && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleStayOutcome(b.id, "confirmed")}
                            className="h-9 rounded-xl bg-[#0F4C45] text-white"
                          >
                            <CheckCircle2 className="size-4" /> Підтвердити проживання
                          </Button>
                        )}

                        {isLiveStay && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setDisputeBookingId(disputeBookingId === b.id ? null : b.id)
                            }
                            className="h-9 rounded-xl text-amber-800 hover:bg-amber-50"
                          >
                            <AlertTriangle className="size-4" /> Проблема / Спір
                          </Button>
                        )}
                      </div>
                    </div>

                    {rejectingId === b.id && (
                      <div className="flex flex-col gap-2 rounded-2xl bg-red-50/70 p-3 sm:flex-row">
                        <Input
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Причина відхилення"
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
                            Відхилити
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

                    {disputeBookingId === b.id && (
                      <div className="flex flex-col gap-2 rounded-2xl bg-amber-50/80 p-3 sm:flex-row">
                        <Input
                          value={disputeText}
                          onChange={(e) => setDisputeText(e.target.value)}
                          placeholder="Опишіть ситуацію (незаїзд, несплата або спір)…"
                          className="h-10 rounded-xl bg-white"
                        />
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleOpenDispute(b.id)}
                            className="h-10 rounded-xl bg-amber-700 text-white"
                          >
                            Надіслати адміністратору
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              handleStayOutcome(b.id, "no_show");
                              setDisputeBookingId(null);
                            }}
                            className="h-10 rounded-xl bg-white"
                          >
                            Позначити «Незаїзд»
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function HostRequestsPage() {
  return <HostBookingsPage defaultSection="bookings" />;
}
export function HostGuestsPage() {
  return <HostBookingsPage defaultSection="bookings" />;
}
export function HostMessagesPage() {
  return <HostBookingsPage defaultSection="messages" />;
}
