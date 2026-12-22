import {
  AlertTriangle,
  Bell,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  Link2,
  Lock,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  Unlock,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  BookingDetailView,
  BookingListCard,
  computeBookingStage,
} from "@/cabinets/shared/BookingDetailView";
import { NotificationsView } from "@/cabinets/shared/NotificationsView";
import { fmtDateTimeShort, fmtRange, useBookingDeepLinkParam } from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { addDays, money, nightsBetween, toISODate } from "@/modules/shared/format";
import { validateIcalFeedUrl } from "@/modules/shared/ical";
import { priceForDate } from "@/modules/shared/pricing";
import { isListingDeleted } from "@/modules/shared/rules";
import type { Booking, CommissionEntry, IcalSourcePlatform } from "@/modules/shared/types";
import {
  addListingIcalFeed,
  confirmOwnerStayOutcome,
  currentUser,
  deleteListingIcalFeed,
  getOrCreateListingIcalToken,
  isHostOfRecord,
  isOwnerOfListing,
  markThreadRead,
  rejectBooking,
  rotateListingIcalToken,
  sendThreadMessage,
  setBasePrice,
  setBlockedDatesBatch,
  setBookingStatus,
  setMinNights,
  setSeasonal,
  syncListingIcalFeed,
  toggleBlockedDate,
  updateHostPaymentStatus,
  updateListingIcalFeed,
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

  // iCal calendar synchronization state
  const [icalPlatform, setIcalPlatform] = useState<IcalSourcePlatform>("airbnb");
  const [icalLabel, setIcalLabel] = useState("");
  const [icalUrl, setIcalUrl] = useState("");
  const [syncingFeedId, setSyncingFeedId] = useState<string | null>(null);
  const [editingFeedId, setEditingFeedId] = useState<string | null>(null);
  const [editFeedUrl, setEditFeedUrl] = useState("");
  const [editFeedLabel, setEditFeedLabel] = useState("");
  const [copiedExport, setCopiedExport] = useState(false);

  useEffect(() => {
    if (!activeListing) return;
    setSelectedListingId(activeListing.id);
    setPriceInput(String(activeListing.price));
    setMinNightsInput(String(activeListing.minNights ?? 1));
  }, [activeListing]);

  useEffect(() => {
    if (!activeListing || activeListing.icalExportToken) return;
    try {
      getOrCreateListingIcalToken(activeListing.id);
    } catch {
      // Ignore read-only/guest state
    }
  }, [activeListing?.id, activeListing?.icalExportToken]);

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

  const externalBlockByDate = useMemo(() => {
    const map = new Map<string, { platform: IcalSourcePlatform; summary: string }>();
    for (const blk of activeListing?.icalBlocks ?? []) {
      const n = nightsBetween(blk.startDate, blk.endDate);
      if (n <= 0 || n > 366) continue;
      for (let i = 0; i < n; i += 1) {
        const iso = addDays(blk.startDate, i);
        if (!map.has(iso)) {
          map.set(iso, {
            platform: blk.sourcePlatform,
            summary: blk.summary || blk.sourcePlatform,
          });
        }
      }
    }
    return map;
  }, [activeListing?.icalBlocks]);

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
    const ext = externalBlockByDate.get(iso);
    if (ext) {
      toast.info(`Дата зайнята у зовнішньому календарі (${ext.platform.toUpperCase()})`);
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

  const exportUrl = useMemo(() => {
    if (!activeListing?.icalExportToken) return "";
    const origin =
      typeof window !== "undefined" && window.location?.origin
        ? window.location.origin
        : "https://rovvela.com";
    return `${origin}/api/ical/export/${encodeURIComponent(activeListing.id)}?token=${encodeURIComponent(activeListing.icalExportToken)}`;
  }, [activeListing?.id, activeListing?.icalExportToken]);

  const handleCopyExportUrl = () => {
    if (!exportUrl) return;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(exportUrl).catch(() => {});
    }
    setCopiedExport(true);
    toast.success("Посилання iCal скопійовано");
    setTimeout(() => setCopiedExport(false), 2000);
  };

  const handleRotateExportToken = () => {
    if (!activeListing) return;
    try {
      rotateListingIcalToken(activeListing.id);
      toast.success("Секретне посилання iCal оновлено. Старе посилання більше не діє.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося оновити посилання");
    }
  };

  const handleAddIcalFeed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeListing) return;
    const check = validateIcalFeedUrl(icalUrl);
    if (!check.ok || !check.normalizedUrl) {
      toast.error(check.error ?? "Невалідний URL iCal-календаря");
      return;
    }
    try {
      const feed = addListingIcalFeed(activeListing.id, {
        sourcePlatform: icalPlatform,
        label: icalLabel.trim(),
        feedUrl: check.normalizedUrl,
      });
      setIcalUrl("");
      setIcalLabel("");
      toast.success("Зовнішній календар додано");
      setSyncingFeedId(feed.id);
      const res = await syncListingIcalFeed(activeListing.id, feed.id);
      if (res.ok) {
        toast.success(`Синхронізовано: знайдено ${res.eventsCount} зайнятих періодів`);
      } else {
        toast.info(`Календар збережено, але синхронізація потребує перевірки: ${res.error}`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося додати календар");
    } finally {
      setSyncingFeedId(null);
    }
  };

  const handleManualSyncFeed = async (feedId: string) => {
    if (!activeListing) return;
    setSyncingFeedId(feedId);
    try {
      const res = await syncListingIcalFeed(activeListing.id, feedId);
      if (res.ok) {
        toast.success(`Синхронізовано: ${res.eventsCount} подій`);
      } else {
        toast.error(res.error);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Помилка синхронізації");
    } finally {
      setSyncingFeedId(null);
    }
  };

  const handleSaveEditFeed = (feedId: string) => {
    if (!activeListing) return;
    try {
      updateListingIcalFeed(activeListing.id, feedId, {
        feedUrl: editFeedUrl.trim(),
        label: editFeedLabel.trim(),
      });
      setEditingFeedId(null);
      toast.success("Налаштування iCal оновлено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося оновити посилання");
    }
  };

  const handleDeleteFeed = (feedId: string) => {
    if (!activeListing) return;
    try {
      deleteListingIcalFeed(activeListing.id, feedId);
      toast.success("Зовнішній календар видалено, його блокування очищено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося видалити календар");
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
                  const extBlock = externalBlockByDate.get(iso);
                  const isExternal = Boolean(extBlock);
                  const isBlocked = blockedSet.has(iso);
                  const dayPrice = priceForDate(activeListing, iso);
                  const isCustomPrice = dayPrice !== activeListing.price;
                  const blockNote = activeListing.blockedReasons?.[iso];
                  const extShortLabel =
                    extBlock?.platform === "airbnb"
                      ? "Airbnb"
                      : extBlock?.platform === "booking"
                        ? "Booking"
                        : "iCal";

                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => handleToggleDay(iso)}
                      title={
                        isBooked
                          ? "Заброньовано гостем на ROVVELA"
                          : isExternal
                            ? `Зайнято у зовнішньому календарі (${extShortLabel})`
                            : isBlocked
                              ? blockNote || "Закрито власником"
                              : `Вільно · ${money(dayPrice)}`
                      }
                      className={cn(
                        "flex min-h-[48px] w-full min-w-0 flex-col items-center justify-center overflow-hidden rounded-xl border px-0.5 py-1 text-xs transition-all tabular-nums sm:min-h-[56px] sm:px-1",
                        isBooked
                          ? "border-emerald-300 bg-emerald-100/90 text-emerald-950"
                          : isExternal
                            ? "border-indigo-300 bg-indigo-100/85 text-indigo-950"
                            : isBlocked
                              ? "border-neutral-300 bg-neutral-200/85 text-neutral-500"
                              : isCustomPrice
                                ? "border-amber-300 bg-amber-50/75 text-neutral-950 hover:border-[#0F4C45]"
                                : "border-neutral-200/80 bg-white text-neutral-900 hover:border-[#0F4C45] hover:bg-[#0F4C45]/5",
                      )}
                    >
                      <span
                        className={cn(
                          "font-semibold leading-none",
                          (isBlocked || isExternal) && "line-through",
                        )}
                      >
                        {dayNum}
                      </span>
                      <span className="mt-1 max-w-full truncate text-[9px] leading-none opacity-80 sm:text-[10px]">
                        {isBooked
                          ? "Бронь"
                          : isExternal
                            ? extShortLabel
                            : isBlocked
                              ? "Закр."
                              : `${dayPrice}₴`}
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
                  <span className="size-3 rounded-sm bg-indigo-200" /> Зовнішній календар (iCal)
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

            {/* iCal Calendar Sync (Airbnb, Booking.com, Other) */}
            <section
              data-testid="host-ical-sync-panel"
              className="w-full min-w-0 space-y-5 rounded-3xl border border-white/80 bg-white/85 p-4 shadow-xs sm:p-5"
            >
              <div className="space-y-1">
                <h3 className="flex items-center gap-2 font-display text-base font-semibold text-neutral-950">
                  <Link2 className="size-4 text-[#0F4C45]" /> Синхронізація календарів (iCal)
                </h3>
                <p className="text-xs leading-relaxed text-neutral-600">
                  Підключіть Airbnb, Booking.com або інший сервіс через iCal, щоб автоматично
                  закривати зайняті дати й уникати подвійних бронювань.
                </p>
              </div>

              {/* Export ROVVELA Calendar */}
              <div className="space-y-2.5 rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-neutral-950">
                    Експорт календаря ROVVELA (вставте в Airbnb / Booking.com)
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    data-testid="host-ical-rotate-btn"
                    onClick={handleRotateExportToken}
                    className="h-8 rounded-lg bg-white text-xs"
                  >
                    <RefreshCw className="size-3" /> Оновити / відкликати посилання
                  </Button>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    readOnly
                    value={exportUrl || "Генерується секретне посилання…"}
                    data-testid="host-ical-export-url"
                    aria-label="Посилання експорту iCal"
                    className="h-9 flex-1 rounded-xl bg-white font-mono text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleCopyExportUrl}
                    disabled={!exportUrl}
                    className="h-9 shrink-0 rounded-xl bg-[#0F4C45] px-3.5 text-white hover:bg-[#0B3B35]"
                  >
                    {copiedExport ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                    {copiedExport ? "Скопійовано" : "Копіювати"}
                  </Button>
                </div>
                <p className="text-[11px] leading-relaxed text-neutral-600">
                  У файл .ics передаються лише недоступні дати (підтверджені бронювання та ручні
                  блокування) — без імен, телефонів, e-mail чи інших персональних даних гостей.
                </p>
              </div>

              {/* Import External Calendars */}
              <form onSubmit={(e) => void handleAddIcalFeed(e)} className="space-y-3">
                <p className="text-xs font-semibold text-neutral-900">
                  Імпорт зовнішніх календарів ({(activeListing.icalFeeds ?? []).length})
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <select
                    value={icalPlatform}
                    onChange={(e) => setIcalPlatform(e.target.value as IcalSourcePlatform)}
                    aria-label="Платформа iCal"
                    data-testid="host-ical-platform-select"
                    className="h-10 rounded-xl border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-900 sm:col-span-3"
                  >
                    <option value="airbnb">Airbnb</option>
                    <option value="booking">Booking.com</option>
                    <option value="other">Інша платформа</option>
                  </select>
                  <Input
                    value={icalLabel}
                    onChange={(e) => setIcalLabel(e.target.value)}
                    placeholder="Назва (необов'язково)"
                    data-testid="host-ical-label-input"
                    className="h-10 rounded-xl bg-white text-xs sm:col-span-3"
                  />
                  <Input
                    type="url"
                    value={icalUrl}
                    onChange={(e) => setIcalUrl(e.target.value)}
                    placeholder="https://www.airbnb.com/calendar/ical/..."
                    data-testid="host-ical-url-input"
                    className="h-10 rounded-xl bg-white font-mono text-xs sm:col-span-6"
                    required
                  />
                </div>
                <Button
                  type="submit"
                  size="sm"
                  data-testid="host-ical-add-btn"
                  disabled={Boolean(syncingFeedId)}
                  className="h-9 rounded-xl bg-neutral-950 px-4 text-white hover:bg-neutral-800"
                >
                  <Plus className="size-3.5" /> Додати календар iCal
                </Button>
              </form>

              {(activeListing.icalFeeds ?? []).length > 0 && (
                <div className="divide-y divide-neutral-200/70 rounded-2xl border border-neutral-200/80 bg-neutral-50/50">
                  {(activeListing.icalFeeds ?? []).map((feed) => {
                    const isEditing = editingFeedId === feed.id;
                    const isSyncing = syncingFeedId === feed.id;
                    return (
                      <div
                        key={feed.id}
                        data-testid={`host-ical-feed-${feed.id}`}
                        className="space-y-2 p-3.5 text-xs"
                      >
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-neutral-950">
                                {feed.label || feed.sourcePlatform.toUpperCase()}
                              </span>
                              <span className="rounded-md bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-indigo-800">
                                {feed.sourcePlatform}
                              </span>
                              <span
                                className={cn(
                                  "text-[11px] font-medium",
                                  feed.lastSyncStatus === "ok"
                                    ? "text-emerald-700"
                                    : feed.lastSyncStatus === "error"
                                      ? "text-red-700"
                                      : "text-neutral-500",
                                )}
                              >
                                {feed.lastSyncStatus === "ok"
                                  ? `Синхронізовано (${feed.eventsCount ?? 0} подій)`
                                  : feed.lastSyncStatus === "error"
                                    ? "Помилка синхронізації"
                                    : "Очікує синхронізації"}
                              </span>
                            </div>
                            <p className="truncate font-mono text-[11px] text-neutral-500">
                              {feed.feedUrl}
                            </p>
                            {feed.lastSyncedAt && (
                              <p className="text-[11px] text-neutral-500 tabular-nums">
                                Остання синхронізація: {fmtDateTimeShort(feed.lastSyncedAt)}
                              </p>
                            )}
                            {feed.lastSyncError && (
                              <p className="flex items-center gap-1 text-[11px] font-medium text-red-700">
                                <AlertTriangle className="size-3 shrink-0" /> {feed.lastSyncError}
                              </p>
                            )}
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              data-testid={`host-ical-sync-${feed.id}`}
                              disabled={isSyncing}
                              onClick={() => void handleManualSyncFeed(feed.id)}
                              className="h-8 rounded-lg bg-white text-xs"
                            >
                              <RefreshCw className={cn("size-3", isSyncing && "animate-spin")} />
                              {isSyncing ? "Оновлення…" : "Синхронізувати"}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                if (isEditing) {
                                  setEditingFeedId(null);
                                } else {
                                  setEditingFeedId(feed.id);
                                  setEditFeedUrl(feed.feedUrl);
                                  setEditFeedLabel(feed.label);
                                }
                              }}
                              aria-label="Редагувати календар"
                              className="h-8 rounded-lg px-2"
                            >
                              <Edit3 className="size-3.5" />
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              data-testid={`host-ical-delete-${feed.id}`}
                              onClick={() => handleDeleteFeed(feed.id)}
                              aria-label="Видалити календар"
                              className="h-8 rounded-lg px-2 text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        </div>

                        {isEditing && (
                          <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                            <Input
                              value={editFeedLabel}
                              onChange={(e) => setEditFeedLabel(e.target.value)}
                              placeholder="Назва"
                              className="h-8 rounded-lg bg-white text-xs sm:w-40"
                            />
                            <Input
                              type="url"
                              value={editFeedUrl}
                              onChange={(e) => setEditFeedUrl(e.target.value)}
                              className="h-8 flex-1 rounded-lg bg-white font-mono text-xs"
                            />
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleSaveEditFeed(feed.id)}
                              className="h-8 rounded-lg bg-[#0F4C45] text-white"
                            >
                              Зберегти
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <p className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-[11px] leading-relaxed text-amber-900">
                Зверніть увагу: iCal-синхронізація між платформами відбувається періодично (а не
                миттєво). За потреби оновлюйте календар вручну кнопкою «Синхронізувати».
              </p>
            </section>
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
  const { t } = useI18n();
  const me = currentUser(app);
  const deepLinkBookingId = useBookingDeepLinkParam();
  const todayIso = toISODate(new Date());

  const [section, setSection] = useState<"bookings" | "messages" | "notifications">(defaultSection);
  const [statusFilter, setStatusFilter] = useState<
    "all" | "pending" | "active" | "awaiting_confirm" | "completed" | "cancelled"
  >("all");
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(deepLinkBookingId);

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

  useEffect(() => {
    if (!deepLinkBookingId) return;
    if (myBookings.some((b) => b.id === deepLinkBookingId)) {
      setSection("bookings");
      setStatusFilter("all");
      setSelectedBookingId(deepLinkBookingId);
    }
  }, [deepLinkBookingId, myBookings]);

  const commissionByBooking = useMemo(() => {
    const map = new Map<string, CommissionEntry>();
    for (const c of app.commissionEntries ?? []) {
      if (!c.isTest) map.set(c.bookingId, c);
    }
    return map;
  }, [app.commissionEntries]);

  const isAwaitingConfirm = (b: Booking) => {
    const st = computeBookingStage(b, todayIso);
    return !st.isClosedWithoutStay && st.stageIndex === 4;
  };

  const counts = useMemo(
    () => ({
      all: myBookings.length,
      pending: myBookings.filter((b) => b.status === "pending").length,
      active: myBookings.filter(
        (b) => (b.status === "confirmed" || b.status === "checked_in") && !isAwaitingConfirm(b),
      ).length,
      awaiting_confirm: myBookings.filter(isAwaitingConfirm).length,
      completed: myBookings.filter(
        (b) => b.status === "completed" || b.status === "early_checkout",
      ).length,
      cancelled: myBookings.filter((b) =>
        ["cancelled", "rejected", "no_show"].includes(b.status),
      ).length,
    }),
    [myBookings, todayIso],
  );

  const shownBookings = useMemo(
    () =>
      myBookings.filter((b) => {
        if (statusFilter === "pending") return b.status === "pending";
        if (statusFilter === "active")
          return (b.status === "confirmed" || b.status === "checked_in") && !isAwaitingConfirm(b);
        if (statusFilter === "awaiting_confirm") return isAwaitingConfirm(b);
        if (statusFilter === "completed")
          return b.status === "completed" || b.status === "early_checkout";
        if (statusFilter === "cancelled")
          return ["cancelled", "rejected", "no_show"].includes(b.status);
        return true;
      }),
    [myBookings, statusFilter, todayIso],
  );

  const activeDetailBooking = useMemo(() => {
    if (selectedBookingId) {
      const found = myBookings.find((b) => b.id === selectedBookingId);
      if (found) return found;
    }
    if (shownBookings.length === 1) return shownBookings[0]!;
    return null;
  }, [selectedBookingId, myBookings, shownBookings]);

  // Threads for host
  const myThreads = useMemo(() => {
    if (!me) return [];
    return app.threads
      .filter((tr) => tr.hostId === me.id || (me.uid && tr.hostUid === me.uid))
      .sort((a, b) =>
        (b.messages.at(-1)?.at ?? "").localeCompare(a.messages.at(-1)?.at ?? ""),
      );
  }, [app.threads, me]);

  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const activeThread =
    myThreads.find((tr) => tr.id === selectedThreadId) ?? myThreads[0] ?? null;

  const handleConfirm = (booking: Booking) => {
    try {
      setBookingStatus(booking.id, "confirmed");
      toast.success("Заявку на бронювання підтверджено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося підтвердити");
    }
  };

  const handleReject = (booking: Booking, reason: string) => {
    try {
      rejectBooking(booking.id, reason || "Обрані дати недоступні");
      toast.success("Заявку відхилено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося відхилити");
    }
  };

  const handleStayHappened = (booking: Booking) => {
    try {
      const res = confirmOwnerStayOutcome(booking.id, "completed");
      if (res.idempotent) {
        toast.info("Проживання вже підтверджено раніше");
      } else {
        toast.success(t("bookingUi.hostConfirmedStay"));
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося підтвердити проживання");
    }
  };

  const handleStayDidNotHappen = (booking: Booking, reason: string) => {
    try {
      const res = confirmOwnerStayOutcome(booking.id, "no_show", { note: reason });
      if (res.idempotent) {
        toast.info("Бронювання вже закрито як таке, що не відбулося");
      } else {
        toast.success(t("bookingUi.hostMarkedNoShow"));
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося оновити статус бронювання");
    }
  };

  const handleToggleOnsitePaid = (booking: Booking, paid: boolean) => {
    try {
      updateHostPaymentStatus(
        booking.id,
        paid ? "owner_confirmed" : "awaiting_onsite",
        paid
          ? "Власник позначив пряму оплату отриманою"
          : "Власник зняв позначку про отримання оплати",
      );
      toast.success(paid ? "Позначено як оплачено на місці" : "Позначку оплати оновлено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося оновити статус оплати");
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
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            {section === "bookings"
              ? t("host.nav.bookings")
              : section === "messages"
                ? t("roleMenu.messages")
                : t("roleMenu.notifications")}
          </h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            Усього бронювань: {myBookings.length} · Очікують підтвердження:{" "}
            {counts.awaiting_confirm} · Чати: {myThreads.length}
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200/80 bg-white p-1">
          {(
            [
              { id: "bookings", label: t("host.nav.bookings"), icon: Calendar },
              { id: "messages", label: t("traveler.nav.chatsShort"), icon: MessageSquare },
              { id: "notifications", label: t("roleMenu.notifications"), icon: Bell },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={cn(
                  "inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium transition-all",
                  section === item.id
                    ? "bg-slate-950 text-white"
                    : "text-slate-600 hover:text-slate-950",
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
          <div className="rounded-3xl border border-slate-200/80 bg-white p-10 text-center">
            <MessageSquare className="mx-auto size-10 text-[#1A6EF5]" />
            <h2 className="mt-4 font-display text-lg font-semibold text-slate-950">
              Повідомлень поки немає
            </h2>
          </div>
        ) : (
          <div className="grid gap-4 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xs md:grid-cols-[260px_1fr]">
            <aside className="divide-y divide-slate-200/70 border-b border-slate-200/70 md:border-r md:border-b-0">
              {myThreads.map((tr) => {
                const guest = app.users.find(
                  (u) => u.id === tr.travelerId || (tr.travelerUid && u.uid === tr.travelerUid),
                );
                const listing = app.listings.find((l) => l.id === tr.listingId);
                return (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => {
                      setSelectedThreadId(tr.id);
                      markThreadRead(tr.id);
                    }}
                    className={cn(
                      "w-full p-4 text-left transition-colors",
                      activeThread?.id === tr.id ? "bg-[#EFF6FF]" : "hover:bg-slate-50",
                    )}
                  >
                    <p className="truncate text-sm font-semibold text-slate-950">
                      {guest?.name ?? "Гість"}
                    </p>
                    {listing && (
                      <p className="truncate text-[11px] text-[#1A6EF5]">{listing.title}</p>
                    )}
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {tr.messages.at(-1)?.text ?? "Немає повідомлень"}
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
                            mine ? "bg-[#1A6EF5] text-white" : "bg-slate-100 text-slate-900",
                          )}
                        >
                          {m.text}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex gap-2 border-t border-slate-200/70 p-4">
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
                    className="h-11 rounded-xl bg-[#1A6EF5] px-4 text-white hover:bg-[#155AD0]"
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
          {!activeDetailBooking && (
            <div className="inline-flex flex-wrap rounded-xl border border-slate-200/80 bg-white p-1">
              {(
                [
                  { id: "all", label: t("common.all"), count: counts.all },
                  { id: "pending", label: "Заявки", count: counts.pending },
                  { id: "active", label: "Активні", count: counts.active },
                  {
                    id: "awaiting_confirm",
                    label: "Очікують підтвердження",
                    count: counts.awaiting_confirm,
                  },
                  { id: "completed", label: "Завершені", count: counts.completed },
                  { id: "cancelled", label: "Скасовані / Не відбулися", count: counts.cancelled },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setStatusFilter(f.id);
                    setSelectedBookingId(null);
                  }}
                  className={cn(
                    "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium transition-colors",
                    statusFilter === f.id
                      ? "bg-slate-950 text-white"
                      : "text-slate-600 hover:text-slate-950",
                  )}
                >
                  <span>{f.label}</span>
                  <span className="tabular-nums text-xs opacity-75">{f.count}</span>
                </button>
              ))}
            </div>
          )}

          {shownBookings.length === 0 && !activeDetailBooking ? (
            <div className="rounded-3xl border border-slate-200/80 bg-white p-10 text-center">
              <h2 className="font-display text-lg font-semibold text-slate-950">
                Бронювань у цьому фільтрі немає
              </h2>
            </div>
          ) : activeDetailBooking ? (
            <BookingDetailView
              booking={activeDetailBooking}
              listing={app.listings.find((l) => l.id === activeDetailBooking.listingId)}
              traveler={app.users.find(
                (u) =>
                  u.id === activeDetailBooking.travelerId ||
                  (activeDetailBooking.travelerUid && u.uid === activeDetailBooking.travelerUid),
              )}
              commissionEntry={commissionByBooking.get(activeDetailBooking.id)}
              viewerRole="host"
              {...(myBookings.length > 1 ? { onBack: () => setSelectedBookingId(null) } : {})}
              onAcceptRequest={handleConfirm}
              onRejectRequest={handleReject}
              onConfirmStayHappened={handleStayHappened}
              onConfirmStayDidNotHappen={handleStayDidNotHappen}
              onToggleOnsitePaid={handleToggleOnsitePaid}
              onMessage={() => setSection("messages")}
            />
          ) : (
            <div className="space-y-3">
              {shownBookings.map((b) => {
                const listing = app.listings.find((l) => l.id === b.listingId);
                const guest = app.users.find(
                  (u) => u.id === b.travelerId || (b.travelerUid && u.uid === b.travelerUid),
                );
                return (
                  <BookingListCard
                    key={b.id}
                    booking={b}
                    listing={listing}
                    counterpartName={guest?.name}
                    counterpartRoleLabel={t("bookingUi.guestLabel")}
                    commissionEntry={commissionByBooking.get(b.id)}
                    onSelect={() => setSelectedBookingId(b.id)}
                  />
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
