import { CalendarDays, Minus, Plus, ShieldCheck, Users, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { CANCELLATION, CATEGORY_MAP, DIRECT_PAYMENT_METHOD_LABELS } from "@/modules/shared/catalog";
import { fmtDate, guestsLabel, money, nightsLabel, plural } from "@/modules/shared/format";
import type { calcPrice } from "@/modules/shared/pricing";
import type { DirectPaymentMethod, Listing } from "@/modules/shared/types";
import { DateGrid } from "@/modules/shared/ui/date-grid";
import { inputClass } from "@/modules/shared/ui/primitives";

const CHILD_AGE_OPTIONS = Array.from({ length: 18 }, (_, age) => ({
  value: age,
  label: age === 0 ? "До 1 року" : plural(age, "рік", "роки", "років"),
}));

function formatGuestBreakdown(adults: number, childrenCount: number, childAges: number[]): string {
  const parts = [plural(adults, "дорослий", "дорослих", "дорослих")];
  if (childrenCount > 0) {
    const childWord = plural(childrenCount, "дитина", "дитини", "дітей");
    const agesShort = childAges
      .slice(0, childrenCount)
      .map((a) => (a === 0 ? "<1 р." : `${a} р.`))
      .join(", ");
    parts.push(agesShort ? `${childWord} (${agesShort})` : childWord);
  }
  return parts.join(", ");
}

export interface MobileBookingControlsProps {
  listing: Listing;
  open: boolean;
  onOpenChange: (next: boolean) => void;
  from: string;
  to: string;
  onRangeChange: (nextFrom: string, nextTo: string) => void;
  onClearDates: () => void;
  calYear: number;
  calMonth: number;
  onMonthChange: (year: number, month: number) => void;
  occupiedDates: string[];
  monthPrices: Record<string, number>;
  adults: number;
  childrenCount: number;
  childAges: number[];
  onAdultsChange: (next: number) => void;
  onChildrenCountChange: (next: number) => void;
  onChildAgeChange: (index: number, age: number) => void;
  availableMethods: DirectPaymentMethod[];
  selectedMethod: DirectPaymentMethod;
  onPaymentMethodChange: (method: DirectPaymentMethod) => void;
  price: ReturnType<typeof calcPrice>;
  bookingError: string;
  isDemo: boolean;
  canTest: boolean;
  useTestBooking: boolean;
  onUseTestBookingChange: (v: boolean) => void;
  effectiveIsTest: boolean;
  demoBlockedForVisitor: boolean;
  hostRestricted: boolean;
  visible: boolean;
  busy: boolean;
  onContinueBooking: () => Promise<void>;
}

export function MobileBookingBarAndSheet({
  listing,
  open,
  onOpenChange,
  from,
  to,
  onRangeChange,
  onClearDates,
  calYear,
  calMonth,
  onMonthChange,
  occupiedDates,
  monthPrices,
  adults,
  childrenCount,
  childAges,
  onAdultsChange,
  onChildrenCountChange,
  onChildAgeChange,
  availableMethods,
  selectedMethod,
  onPaymentMethodChange,
  price,
  bookingError,
  isDemo,
  canTest,
  useTestBooking,
  onUseTestBookingChange,
  effectiveIsTest,
  demoBlockedForVisitor,
  hostRestricted,
  visible,
  busy,
  onContinueBooking,
}: MobileBookingControlsProps) {
  const { t } = useI18n();
  const def = CATEGORY_MAP[listing.category];
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const calendarSectionRef = useRef<HTMLElement | null>(null);

  const totalGuests = adults + childrenCount;
  const maxGuests = Math.max(1, listing.guests);
  const canAddGuest = totalGuests < maxGuests;
  const hasValidRange = Boolean(from && to && !bookingError);
  const barDisabled = demoBlockedForVisitor || hostRestricted || !visible;

  useEffect(() => {
    if (!open || typeof document === "undefined") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onOpenChange]);

  const stickyCtaLabel =
    demoBlockedForVisitor || hostRestricted
      ? "Недоступно"
      : effectiveIsTest
        ? t("listing.reserveTestBtn")
        : t("listing.reserveBtn");

  const sheetCtaLabel = demoBlockedForVisitor
    ? t("listing.unavailableBtn")
    : hostRestricted
      ? t("listing.hostRestrictedBtn")
      : effectiveIsTest
        ? t("listing.continueTestBookingBtn")
        : t("listing.continueBookingBtn");

  const handleOpenSheet = () => {
    if (barDisabled) return;
    onOpenChange(true);
  };

  const handleContinueClick = async () => {
    if (barDisabled || busy) return;
    if (!from || !to) {
      calendarSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      toast.info("Оберіть дату заїзду та виїзду");
      return;
    }
    if (bookingError) {
      toast.error(bookingError);
      return;
    }
    onOpenChange(false);
    await onContinueBooking();
  };

  return (
    <>
      {/* Persistent Sticky Mobile Booking Bar */}
      <div
        data-testid="mobile-sticky-booking-bar"
        role="region"
        aria-label="Панель швидкого бронювання"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-foreground/10 bg-card/95 px-3.5 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] shadow-[0_-10px_30px_-14px_rgba(15,23,42,0.22)] backdrop-blur-xl min-[390px]:px-4 lg:hidden"
      >
        <div className="mx-auto flex max-w-xl items-center justify-between gap-2.5 min-[390px]:gap-3">
          <button
            type="button"
            data-testid="mobile-sticky-summary-trigger"
            disabled={barDisabled}
            onClick={handleOpenSheet}
            aria-label="Обрати дати та гостей"
            className="min-w-0 flex-1 rounded-lg py-0.5 text-left transition-opacity active:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          >
            {hasValidRange ? (
              <>
                <p className="flex items-baseline gap-1.5 leading-tight">
                  <span className="tabular font-display text-[19px] font-bold text-foreground min-[390px]:text-xl">
                    {money(price.total, listing.currency)}
                  </span>
                  <span className="truncate text-[13px] text-muted-foreground">
                    · {nightsLabel(price.nights)}
                  </span>
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-[13px] text-muted-foreground">
                  <span className="truncate font-medium text-foreground underline decoration-foreground/30 underline-offset-2">
                    {fmtDate(from, false)} – {fmtDate(to, false)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="shrink-0">{guestsLabel(totalGuests)}</span>
                </p>
              </>
            ) : (
              <>
                <p className="flex items-baseline gap-1 leading-tight">
                  <span className="tabular font-display text-[19px] font-bold text-foreground min-[390px]:text-xl">
                    {money(listing.price, listing.currency)}
                  </span>
                  <span className="text-[13px] font-normal text-muted-foreground">{def.unit}</span>
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-[13px] text-muted-foreground">
                  <CalendarDays className="size-3.5 shrink-0 text-primary" />
                  <span className="truncate font-medium text-foreground/85 underline decoration-foreground/25 underline-offset-2">
                    Оберіть дати
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="shrink-0">{guestsLabel(totalGuests)}</span>
                </p>
              </>
            )}
          </button>

          <Button
            type="button"
            data-testid="mobile-sticky-book-button"
            className="h-12 shrink-0 whitespace-nowrap rounded-xl px-4 text-[15px] font-semibold shadow-sm min-[390px]:min-w-[144px] min-[390px]:px-5 min-[390px]:text-base"
            disabled={barDisabled || busy}
            onClick={handleOpenSheet}
          >
            {stickyCtaLabel}
          </Button>
        </div>
      </div>

      {/* Smooth Mobile Booking Parameters Bottom Sheet */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-end lg:hidden"
          data-testid="mobile-booking-sheet-overlay"
        >
          <div
            className="absolute inset-0 bg-ink/50 backdrop-blur-[2px] animate-fade"
            onClick={() => onOpenChange(false)}
            aria-hidden="true"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-booking-sheet-title"
            data-testid="mobile-booking-sheet"
            className="relative z-10 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-foreground/10 bg-card shadow-2xl animate-sheet-up"
          >
            {/* Sheet Header */}
            <div className="shrink-0 border-b border-foreground/8 px-3.5 pb-3 pt-2.5 min-[390px]:px-4">
              <div
                className="mx-auto mb-2.5 h-1.5 w-10 rounded-full bg-foreground/15"
                aria-hidden="true"
              />
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h2
                    id="mobile-booking-sheet-title"
                    className="text-lg font-semibold leading-tight text-foreground"
                  >
                    Параметри бронювання
                  </h2>
                  <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
                    {listing.title}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {(from || to) && (
                    <button
                      type="button"
                      onClick={onClearDates}
                      className="min-h-10 rounded-lg px-2.5 text-[13.5px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      Очистити
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Закрити вікно бронювання"
                    onClick={() => onOpenChange(false)}
                    className="grid size-11 shrink-0 place-items-center rounded-full text-foreground/75 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X className="size-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Scrollable Content */}
            <div
              ref={scrollBodyRef}
              className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-3.5 py-4 min-[390px]:px-4"
            >
              {/* 1. Date Range Selection */}
              <section ref={calendarSectionRef} aria-label="Вибір дат проживання">
                <div className="mb-2.5 flex items-baseline justify-between gap-2">
                  <h3 className="text-base font-semibold text-foreground">Дати проживання</h3>
                  <span className="text-[13px] text-muted-foreground">
                    мін. {nightsLabel(listing.minNights)}
                  </span>
                </div>

                <div className="mb-3 grid grid-cols-2 gap-2 rounded-xl bg-muted/65 p-1.5">
                  <div
                    className={cn(
                      "rounded-lg px-2.5 py-2 transition-colors",
                      !from || (from && to) ? "bg-card shadow-xs" : "bg-transparent",
                    )}
                  >
                    <span className="block text-[12px] font-medium text-muted-foreground">
                      {t("listing.checkin")}
                    </span>
                    <span
                      data-testid="sheet-selected-from"
                      className={cn(
                        "mt-0.5 block truncate text-[14.5px] font-semibold",
                        from ? "text-foreground" : "text-muted-foreground",
                      )}
                    >
                      {from ? fmtDate(from, true) : "Оберіть дату"}
                    </span>
                  </div>
                  <div
                    className={cn(
                      "rounded-lg px-2.5 py-2 transition-colors",
                      from && !to ? "bg-card shadow-xs ring-1 ring-primary/40" : "bg-transparent",
                    )}
                  >
                    <span className="block text-[12px] font-medium text-muted-foreground">
                      {t("listing.checkout")}
                    </span>
                    <span
                      data-testid="sheet-selected-to"
                      className={cn(
                        "mt-0.5 block truncate text-[14.5px] font-semibold",
                        to ? "text-foreground" : "text-muted-foreground",
                      )}
                    >
                      {to ? fmtDate(to, true) : "Оберіть дату"}
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl border border-foreground/10 bg-background/70 p-2.5 min-[390px]:p-3">
                  <DateGrid
                    mode="traveler"
                    blocked={listing.blockedDates}
                    occupied={occupiedDates}
                    prices={monthPrices}
                    currency={listing.currency}
                    blockedReasons={listing.blockedReasons ?? {}}
                    selectedFrom={from}
                    selectedTo={to}
                    initialYear={calYear}
                    initialMonth={calMonth}
                    onMonthChange={onMonthChange}
                    onRangeChange={onRangeChange}
                  />
                </div>
              </section>

              {/* 2. Guests Selection (Adults, Children & Children's Ages) */}
              <section
                aria-label="Кількість гостей"
                className="border-t border-foreground/8 pt-5"
              >
                <div className="mb-3 flex items-baseline justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
                    <Users className="size-4 text-primary" />
                    Гості
                  </h3>
                  <span className="text-[13px] text-muted-foreground">
                    до {guestsLabel(maxGuests)}
                  </span>
                </div>

                <div className="divide-y divide-foreground/8">
                  {/* Adults */}
                  <div className="flex items-center justify-between gap-3 py-3 first:pt-1">
                    <div className="min-w-0">
                      <p className="text-[15.5px] font-medium text-foreground">Дорослі</p>
                      <p className="text-[13px] text-muted-foreground">від 18 років</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        aria-label="Зменшити кількість дорослих"
                        disabled={adults <= 1}
                        onClick={() => onAdultsChange(Math.max(1, adults - 1))}
                        className="grid size-11 place-items-center rounded-full border border-foreground/15 bg-background text-foreground transition-colors hover:border-primary/50 hover:bg-primary/5 active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <Minus className="size-4" />
                      </button>
                      <span
                        data-testid="sheet-adults-count"
                        className="tabular w-7 text-center text-base font-semibold text-foreground"
                      >
                        {adults}
                      </span>
                      <button
                        type="button"
                        aria-label="Збільшити кількість дорослих"
                        disabled={!canAddGuest}
                        onClick={() => {
                          if (canAddGuest) onAdultsChange(adults + 1);
                        }}
                        className="grid size-11 place-items-center rounded-full border border-foreground/15 bg-background text-foreground transition-colors hover:border-primary/50 hover:bg-primary/5 active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <Plus className="size-4" />
                      </button>
                    </div>
                  </div>

                  {/* Children */}
                  <div className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="text-[15.5px] font-medium text-foreground">Діти</p>
                      <p className="text-[13px] text-muted-foreground">0–17 років</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        aria-label="Зменшити кількість дітей"
                        disabled={childrenCount <= 0}
                        onClick={() => onChildrenCountChange(Math.max(0, childrenCount - 1))}
                        className="grid size-11 place-items-center rounded-full border border-foreground/15 bg-background text-foreground transition-colors hover:border-primary/50 hover:bg-primary/5 active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <Minus className="size-4" />
                      </button>
                      <span
                        data-testid="sheet-children-count"
                        className="tabular w-7 text-center text-base font-semibold text-foreground"
                      >
                        {childrenCount}
                      </span>
                      <button
                        type="button"
                        aria-label="Збільшити кількість дітей"
                        disabled={!canAddGuest}
                        onClick={() => {
                          if (canAddGuest) onChildrenCountChange(childrenCount + 1);
                        }}
                        className="grid size-11 place-items-center rounded-full border border-foreground/15 bg-background text-foreground transition-colors hover:border-primary/50 hover:bg-primary/5 active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <Plus className="size-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Child Ages */}
                {childrenCount > 0 && (
                  <div
                    data-testid="sheet-child-ages-section"
                    className="mt-2 rounded-2xl bg-muted/50 p-3"
                  >
                    <p className="mb-2.5 text-[13.5px] font-medium text-foreground">
                      Вкажіть вік кожної дитини на момент заїзду
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {Array.from({ length: childrenCount }, (_, idx) => (
                        <label key={idx} className="block min-w-0">
                          <span className="mb-1 block text-[12.5px] font-medium text-muted-foreground">
                            Дитина {idx + 1}
                          </span>
                          <select
                            aria-label={`Вік дитини ${idx + 1}`}
                            value={childAges[idx] ?? 5}
                            onChange={(e) => onChildAgeChange(idx, Number(e.target.value))}
                            className={inputClass}
                          >
                            {CHILD_AGE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-2.5 space-y-1 text-[13px] leading-relaxed text-muted-foreground">
                  {!canAddGuest && (
                    <p data-testid="sheet-capacity-note" className="font-medium text-foreground/85">
                      Досягнуто максимальної місткості об'єкта ({guestsLabel(maxGuests)}).
                    </p>
                  )}
                  {listing.extraGuestFee > 0 && (
                    <p>
                      У базову вартість включено {listing.includedGuests} гост., доплата за
                      додаткового гостя — {money(listing.extraGuestFee, listing.currency)} за ніч.
                    </p>
                  )}
                </div>
              </section>

              {/* 3. Payment to owner & Price Summary */}
              <section
                aria-label="Підсумок вартості та умови оплати"
                className="space-y-3 border-t border-foreground/8 pt-5"
              >
                {availableMethods.length > 0 && (
                  <label className="block">
                    <span className="mb-1.5 block text-[13.5px] font-medium text-muted-foreground">
                      {t("listing.paymentMethodLabel")}
                    </span>
                    <select
                      aria-label="Спосіб оплати власнику (мобільна форма)"
                      value={selectedMethod}
                      onChange={(e) =>
                        onPaymentMethodChange(e.target.value as DirectPaymentMethod)
                      }
                      className={inputClass}
                    >
                      {availableMethods.map((m) => (
                        <option key={m} value={m}>
                          {DIRECT_PAYMENT_METHOD_LABELS[m]}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {canTest && !isDemo && !listing.isTest && (
                  <label className="flex items-center gap-2 rounded-xl border border-amber-300/60 bg-amber-50/70 px-3 py-2.5 text-[13.5px] text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
                    <input
                      type="checkbox"
                      checked={useTestBooking}
                      onChange={(e) => onUseTestBookingChange(e.target.checked)}
                      className="size-4 accent-primary"
                    />
                    <span>
                      <strong>TEST MODE:</strong> створити ізольоване тестове бронювання
                    </span>
                  </label>
                )}

                {bookingError && (
                  <p
                    role="alert"
                    data-testid="sheet-booking-error"
                    className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-[14.5px] font-medium text-destructive"
                  >
                    {bookingError}
                  </p>
                )}

                {hasValidRange && (
                  <div
                    data-testid="mobile-sheet-price-summary"
                    className="rounded-2xl border border-foreground/10 bg-background/75 p-3.5"
                  >
                    <p className="text-[13.5px] font-medium text-foreground">
                      {fmtDate(from, false)} – {fmtDate(to, false)} · {nightsLabel(price.nights)}
                    </p>
                    <p className="mt-0.5 text-[13px] text-muted-foreground">
                      {formatGuestBreakdown(adults, childrenCount, childAges)}
                    </p>
                    <dl className="mt-3 space-y-1.5 border-t border-foreground/8 pt-2.5 text-[14.5px]">
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-muted-foreground">
                          Проживання ({nightsLabel(price.nights)})
                        </dt>
                        <dd className="tabular font-medium">
                          {money(price.base, listing.currency)}
                        </dd>
                      </div>
                      {price.extraGuests > 0 && (
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-muted-foreground">{t("listing.extraGuests")}</dt>
                          <dd className="tabular font-medium">
                            {money(price.extraGuests, listing.currency)}
                          </dd>
                        </div>
                      )}
                      <div className="flex items-baseline justify-between gap-2 border-t border-foreground/8 pt-2 text-base font-semibold">
                        <dt>{t("listing.totalToHost")}</dt>
                        <dd className="tabular" data-testid="mobile-sheet-total">
                          {money(price.total, listing.currency)}
                        </dd>
                      </div>
                    </dl>
                  </div>
                )}

                <p className="flex items-start gap-2 text-[13px] leading-relaxed text-muted-foreground">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span>
                    {t("listing.directPaymentTitle")}. {t("listing.directPaymentNote")}{" "}
                    {CANCELLATION[listing.cancellation].text}
                  </span>
                </p>
              </section>
            </div>

            {/* Pinned Sheet Footer */}
            <div className="shrink-0 border-t border-foreground/10 bg-card/98 px-3.5 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom,0px))] shadow-[0_-8px_24px_-16px_rgba(15,23,42,0.18)] min-[390px]:px-4">
              <div className="mb-2.5 flex items-baseline justify-between gap-2">
                <span className="truncate text-[13.5px] text-muted-foreground">
                  {hasValidRange
                    ? `${fmtDate(from, false)} – ${fmtDate(to, false)} · ${nightsLabel(price.nights)}`
                    : "Оберіть дати заїзду та виїзду"}
                </span>
                <span className="tabular shrink-0 font-display text-lg font-bold text-foreground">
                  {hasValidRange
                    ? money(price.total, listing.currency)
                    : `${money(listing.price, listing.currency)} ${def.unit}`}
                </span>
              </div>
              <Button
                type="button"
                data-testid="mobile-sheet-continue-button"
                className="h-12 w-full rounded-xl text-base font-semibold shadow-sm"
                disabled={barDisabled || busy || Boolean(from && to && bookingError)}
                onClick={() => void handleContinueClick()}
              >
                {sheetCtaLabel}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
