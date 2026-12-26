import { getRouteApi, Link, useHydrated, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  DoorOpen,
  Flag,
  Images,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Star,
  Users,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import {
  AMENITY_LABELS,
  CANCELLATION,
  CATEGORY_MAP,
  DIRECT_PAYMENT_METHOD_LABELS,
} from "@/modules/shared/catalog";
import { addDays, fmtDate, money, nightsLabel, toISODate } from "@/modules/shared/format";
import { bookingIssue, getMonthDates } from "@/modules/shared/booking-rules";
import { getCookiePreferences } from "@/modules/shared/cookie-consent";
import { readActiveSearchContext } from "@/modules/shared/geolocation";
import { isVisibleToTravelers } from "@/modules/shared/rules";
import {
  calcPrice,
  priceForDate,
  resolveEffectiveCommissionPct,
} from "@/modules/shared/pricing";
import {
  canUseTestMode,
  createInstantBooking,
  currentUser,
  getLockedBookingsForAvailability,
  isDemoListingRecord,
  isOwnerOfListing,
  loginWithGoogle,
  reportListing,
  sendTravelerMessage,
  useApp,
  useAuthSession,
  useBookingLocks,
} from "@/modules/shared/store";
import type { DirectPaymentMethod, Listing } from "@/modules/shared/types";
import { DateGrid } from "@/modules/shared/ui/date-grid";
import { EmailVerificationCard } from "@/modules/shared/ui/email-verification-card";
import {
  Avatar,
  Empty,
  inputClass,
  ListingStatusPill,
  Stepper,
} from "@/modules/shared/ui/primitives";
import { FavButton } from "../ListingCard";
import { LocationMap } from "../maps";
import { TravelShell } from "../TravelShell";

const route = getRouteApi("/listing/$id");

function Gallery({ photos, title }: { photos: string[]; title: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState<number | null>(null);
  const shown = photos.slice(0, 5);
  const current = open ?? 0;
  const step = (d: number) => setOpen((current + d + photos.length) % photos.length);
  return (
    <>
      <div className="no-scrollbar -mx-3 flex snap-x snap-mandatory gap-2 overflow-x-auto px-3 md:hidden">
        {photos.map((p, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setOpen(i)}
            className="aspect-[4/3] w-[86%] shrink-0 snap-center overflow-hidden rounded-xl bg-secondary"
            aria-label={`Фото ${i + 1}`}
          >
            <img
              src={p}
              alt={`${title} — фото ${i + 1}`}
              width={1400}
              height={933}
              decoding="async"
              {...(i === 0 ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
              className="size-full object-cover"
            />
          </button>
        ))}
      </div>
      <div className="relative hidden h-[27rem] grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-xl md:grid">
        {shown.map((p, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setOpen(i)}
            aria-label={`Фото ${i + 1}`}
            className={`group overflow-hidden bg-secondary ${i === 0 ? (shown.length > 1 ? "col-span-2 row-span-2" : "col-span-4 row-span-2") : shown.length === 2 ? "col-span-2 row-span-2" : shown.length === 3 ? "col-span-2" : shown.length === 4 && i === 3 ? "col-span-2" : ""}`}
          >
            <img
              src={p}
              alt={`${title} — фото ${i + 1}`}
              width={1400}
              height={933}
              decoding="async"
              {...(i === 0 ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
              className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          </button>
        ))}
        <Button
          variant="secondary"
          size="sm"
          className="absolute bottom-3 right-3 shadow-md"
          onClick={() => setOpen(0)}
        >
          <Images /> {t("listing.allPhotos")} ({photos.length})
        </Button>
      </div>
      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent
          aria-describedby={undefined}
          className="max-w-5xl border-0 bg-ink p-3 text-ink-foreground sm:p-4"
        >
          <DialogTitle className="pr-8 text-base font-medium sm:text-sm">
            {title} · {current + 1} / {photos.length}
          </DialogTitle>
          <div className="relative">
            <img
              src={photos[current]}
              alt={`${title} — фото ${current + 1}`}
              className="max-h-[70vh] w-full rounded-lg object-contain"
            />
            <button
              type="button"
              aria-label="Попереднє фото"
              onClick={() => step(-1)}
              className="glass-ink absolute left-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              aria-label="Наступне фото"
              onClick={() => step(1)}
              className="glass-ink absolute right-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
          <div className="no-scrollbar flex gap-2 overflow-x-auto">
            {photos.map((p, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setOpen(i)}
                aria-label={`Перейти до фото ${i + 1}`}
                className={`h-14 w-20 shrink-0 overflow-hidden rounded-md border-2 ${i === current ? "border-ember" : "border-transparent opacity-60"}`}
              >
                <img
                  src={p}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover"
                />
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

interface SharedBookingProps {
  listing: Listing;
  rating?: number;
  from: string;
  to: string;
  onFromChange: (v: string) => void;
  onToChange: (v: string) => void;
  guests: number;
  onGuestsChange: (v: number) => void;
  availableMethods: DirectPaymentMethod[];
  selectedMethod: DirectPaymentMethod;
  onPaymentMethodChange: (v: DirectPaymentMethod) => void;
  price: ReturnType<typeof calcPrice>;
  isDemo: boolean;
  canTest: boolean;
  useTestBooking: boolean;
  onUseTestBookingChange: (v: boolean) => void;
  effectiveIsTest: boolean;
  demoBlockedForVisitor: boolean;
  hostRestricted: boolean;
  visible: boolean;
  error: string;
  ready: boolean;
  busy: boolean;
  onBook: () => Promise<void>;
}

function BookingCard({
  listing,
  rating,
  from,
  to,
  onFromChange,
  onToChange,
  guests,
  onGuestsChange,
  availableMethods,
  selectedMethod,
  onPaymentMethodChange,
  price,
  isDemo,
  canTest,
  useTestBooking,
  onUseTestBookingChange,
  effectiveIsTest,
  demoBlockedForVisitor,
  hostRestricted,
  visible,
  error,
  ready,
  busy,
  onBook,
}: SharedBookingProps) {
  const session = useAuthSession();
  const { t } = useI18n();
  const hydrated = useHydrated();
  const def = CATEGORY_MAP[listing.category];
  const today = hydrated ? toISODate(new Date()) : "";

  return (
    <aside className="glass-sheet rounded-2xl p-5 lg:sticky lg:top-20">
      <div className="flex items-baseline justify-between gap-2">
        <p>
          <span className="tabular font-display text-2xl font-semibold">
            {money(listing.price, listing.currency)}
          </span>{" "}
          <span className="text-[15px] text-muted-foreground sm:text-sm">{def.unit}</span>
        </p>
        {(rating ?? listing.rating) > 0 && (
          <span className="tabular flex items-center gap-1 text-[15px] font-medium sm:text-sm">
            <Star className="size-4 fill-ember text-ember" />{" "}
            {(rating ?? listing.rating).toFixed(1)}
          </span>
        )}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-2">
        <label className="block">
          <span className="mb-1.5 block text-[13.5px] font-medium text-muted-foreground sm:mb-1 sm:text-xs">
            {t("listing.checkin")}
          </span>
          <input
            id="booking-checkin-input"
            type="date"
            aria-label="Дата заїзду"
            min={today}
            value={from}
            className={inputClass}
            onChange={(e) => {
              const v = e.target.value;
              onFromChange(v);
              if (v && (!to || to <= v)) onToChange(addDays(v, Math.max(1, listing.minNights)));
            }}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[13.5px] font-medium text-muted-foreground sm:mb-1 sm:text-xs">
            {t("listing.checkout")}
          </span>
          <input
            id="booking-checkout-input"
            type="date"
            aria-label="Дата виїзду"
            min={from ? addDays(from, 1) : today}
            value={to}
            onChange={(e) => onToChange(e.target.value)}
            className={inputClass}
          />
        </label>
      </div>
      <div className="mt-2.5 sm:mt-2">
        <Stepper
          label={t("listing.guests")}
          value={guests}
          min={1}
          max={listing.guests}
          onChange={onGuestsChange}
        />
      </div>
      <div className="mt-3">
        <label className="block">
          <span className="mb-1.5 block text-[13.5px] font-medium text-muted-foreground sm:mb-1 sm:text-xs">
            {t("listing.paymentMethodLabel")}
          </span>
          <select
            aria-label="Спосіб оплати власнику"
            value={selectedMethod}
            onChange={(e) => onPaymentMethodChange(e.target.value as DirectPaymentMethod)}
            className={inputClass}
          >
            {availableMethods.map((m) => (
              <option key={m} value={m}>
                {DIRECT_PAYMENT_METHOD_LABELS[m]}
              </option>
            ))}
          </select>
        </label>
        {listing.paymentInstructions && (
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground sm:text-xs">
            {listing.paymentInstructions}
          </p>
        )}
      </div>
      {hostRestricted && (
        <p
          role="alert"
          className="mt-2.5 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive sm:mt-2 sm:text-xs"
        >
          Прийом нових бронювань для цього власника тимчасово обмежено платформою.
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="mt-2.5 rounded-md bg-destructive/10 px-3 py-2 text-[15px] text-destructive sm:mt-2 sm:text-sm"
        >
          {error}
        </p>
      )}
      {from && to && !error && (
        <dl className="mt-4 space-y-2 text-[15px] sm:space-y-1.5 sm:text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">{nightsLabel(price.nights)}</dt>
            <dd className="tabular">{money(price.base, listing.currency)}</dd>
          </div>
          {price.extraGuests > 0 && (
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{t("listing.extraGuests")}</dt>
              <dd className="tabular">{money(price.extraGuests, listing.currency)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t pt-2 text-base font-semibold">
            <dt>{t("listing.totalToHost")}</dt>
            <dd className="tabular" data-testid="booking-total">
              {money(price.total, listing.currency)}
            </dd>
          </div>
        </dl>
      )}
      <div className="mt-3 rounded-lg border bg-secondary/40 px-3 py-2.5 text-[13.5px] leading-relaxed text-foreground/85 sm:py-2 sm:text-xs">
        <p className="font-medium">{t("listing.directPaymentTitle")}</p>
        <p className="mt-0.5 text-muted-foreground">
          {t("listing.directPaymentNote")} {CANCELLATION[listing.cancellation].text}
        </p>
      </div>
      {canTest && !isDemo && !listing.isTest && (
        <label className="mt-3 flex items-center gap-2 rounded-lg border border-amber-300/60 bg-amber-50/70 px-3 py-2.5 text-[13.5px] text-amber-950 dark:bg-amber-950/30 dark:text-amber-100 sm:py-2 sm:text-xs">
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
      {canTest && (isDemo || listing.isTest) && (
        <p className="mt-3 rounded-lg border border-amber-300/60 bg-amber-50/70 px-3 py-2.5 text-[13.5px] text-amber-950 dark:bg-amber-950/30 dark:text-amber-100 sm:py-2 sm:text-xs">
          <strong>TEST MODE активний:</strong> бронювання пройде в ізольованому тестовому контурі.
        </p>
      )}
      <Button
        className="mt-4 h-12 w-full text-base font-semibold sm:h-11"
        disabled={
          demoBlockedForVisitor ||
          hostRestricted ||
          busy ||
          !visible ||
          (session.uid !== null && session.emailVerified && !ready)
        }
        onClick={onBook}
      >
        {demoBlockedForVisitor
          ? t("listing.unavailableBtn")
          : hostRestricted
            ? t("listing.hostRestrictedBtn")
            : !session.uid
              ? t("listing.loginToBook")
              : !session.emailVerified
                ? t("listing.verifyToBook")
                : effectiveIsTest
                  ? t("listing.reserveTestBtn")
                  : t("listing.reserveBtn")}
      </Button>
      {!session.uid && !demoBlockedForVisitor && (
        <p className="mt-2.5 text-center text-[13.5px] text-muted-foreground sm:mt-2 sm:text-xs">
          {t("listing.loginHintPrefix")}{" "}
          <Link to="/login" className="font-medium text-primary hover:underline">
            {t("listing.loginHintLink")}
          </Link>
        </p>
      )}
      <p className="mt-3 flex items-start gap-1.5 text-[13.5px] leading-relaxed text-muted-foreground sm:text-xs">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 sm:size-3.5" />
        <span>
          {effectiveIsTest
            ? "Тестове бронювання (TEST) ізольоване від реальних фінансів і календаря гостей."
            : "Миттєве бронювання: вільні дати підтверджуються автоматично одразу після натискання кнопки. Оплата проживання здійснюється безпосередньо власнику."}
        </span>
      </p>
      <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground sm:text-[11px]">
        Оформлюючи бронювання, ви погоджуєтеся з{" "}
        <Link
          to="/legal/$slug"
          params={{ slug: "booking-rules" }}
          className="font-medium text-foreground underline underline-offset-2 hover:text-primary"
        >
          Правилами бронювання, скасування та проживання
        </Link>
        ,{" "}
        <Link
          to="/legal/$slug"
          params={{ slug: "terms" }}
          className="font-medium text-foreground underline underline-offset-2 hover:text-primary"
        >
          Умовами використання
        </Link>{" "}
        та{" "}
        <Link
          to="/legal/$slug"
          params={{ slug: "privacy" }}
          className="font-medium text-foreground underline underline-offset-2 hover:text-primary"
        >
          Політикою конфіденційності
        </Link>
        .
      </p>
    </aside>
  );
}

function MobileStickyBookingBar({
  listing,
  displayRating,
  displayReviewsCount,
  from,
  to,
  price,
  error,
  effectiveIsTest,
  demoBlockedForVisitor,
  hostRestricted,
  visible,
  busy,
  onPrimaryClick,
}: {
  listing: Listing;
  displayRating: number;
  displayReviewsCount: number;
  from: string;
  to: string;
  price: ReturnType<typeof calcPrice>;
  error: string;
  effectiveIsTest: boolean;
  demoBlockedForVisitor: boolean;
  hostRestricted: boolean;
  visible: boolean;
  busy: boolean;
  onPrimaryClick: () => void;
}) {
  const { t } = useI18n();
  const def = CATEGORY_MAP[listing.category];
  const hasValidRange = Boolean(from && to && !error);
  const disabled = demoBlockedForVisitor || hostRestricted || busy || !visible;

  const ctaLabel = demoBlockedForVisitor
    ? t("listing.unavailableBtn")
    : hostRestricted
      ? t("listing.hostRestrictedBtn")
      : effectiveIsTest
        ? t("listing.reserveTestBtn")
        : t("listing.reserveBtn");

  return (
    <div
      data-testid="mobile-sticky-booking-bar"
      role="region"
      aria-label="Швидке бронювання"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-foreground/10 bg-card/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] shadow-[0_-10px_30px_-14px_rgba(15,23,42,0.22)] backdrop-blur-xl lg:hidden"
    >
      <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          {hasValidRange ? (
            <>
              <p className="flex items-baseline gap-1.5 leading-tight">
                <span className="tabular font-display text-xl font-bold text-foreground">
                  {money(price.total, listing.currency)}
                </span>
                <span className="text-[13px] text-muted-foreground">разом</span>
              </p>
              <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
                {fmtDate(from, false)} – {fmtDate(to, false)} · {nightsLabel(price.nights)}
              </p>
            </>
          ) : (
            <>
              <p className="flex items-baseline gap-1 leading-tight">
                <span className="tabular font-display text-xl font-bold text-foreground">
                  {money(listing.price, listing.currency)}
                </span>
                <span className="text-[13.5px] font-normal text-muted-foreground">{def.unit}</span>
              </p>
              <p className="mt-0.5 flex items-center gap-1 truncate text-[13px] text-muted-foreground">
                {displayRating > 0 ? (
                  <>
                    <Star className="size-3.5 shrink-0 fill-ember text-ember" />
                    <span className="tabular font-medium text-foreground">
                      {displayRating.toFixed(1)}
                    </span>
                    <span className="truncate">· {displayReviewsCount} відгуків</span>
                  </>
                ) : (
                  <span className="truncate">мін. {nightsLabel(listing.minNights)}</span>
                )}
              </p>
            </>
          )}
        </div>
        <Button
          type="button"
          data-testid="mobile-sticky-book-button"
          className="h-12 min-w-[148px] shrink-0 rounded-xl px-5 text-base font-semibold shadow-sm"
          disabled={disabled}
          onClick={onPrimaryClick}
        >
          {ctaLabel}
        </Button>
      </div>
    </div>
  );
}

function ListingDetailContent({ listing }: { listing: Listing }) {
  const app = useApp();
  const session = useAuthSession();
  const navigate = useNavigate();
  useBookingLocks();
  const nowRef = useMemo(() => new Date(), []);
  const bookingCardRef = useRef<HTMLDivElement | null>(null);

  const [calYear, setCalYear] = useState(nowRef.getFullYear());
  const [calMonth, setCalMonth] = useState(nowRef.getMonth());
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [guests, setGuests] = useState(Math.min(2, listing.guests));
  const [busy, setBusy] = useState(false);
  const [msgOpen, setMsgOpen] = useState(false);
  const [msgText, setMsgText] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportText, setReportText] = useState("");

  const availableMethods: DirectPaymentMethod[] =
    listing.acceptedPaymentMethods && listing.acceptedPaymentMethods.length > 0
      ? listing.acceptedPaymentMethods
      : ["cash", "card_to_owner"];
  const [paymentMethod, setPaymentMethod] = useState<DirectPaymentMethod>(
    availableMethods[0] ?? "cash",
  );
  const selectedMethod: DirectPaymentMethod = availableMethods.includes(paymentMethod)
    ? paymentMethod
    : (availableMethods[0] ?? "cash");

  const isDemo = isDemoListingRecord(listing);
  const canTest = canUseTestMode(app, session);
  const [useTestBooking, setUseTestBooking] = useState(Boolean(isDemo || listing.isTest));
  const effectiveIsTest = Boolean(isDemo || listing.isTest || (canTest && useTestBooking));
  const demoBlockedForVisitor = isDemo && !canTest;

  const def = CATEGORY_MAP[listing.category];
  const region = app.regions.find((r) => r.id === listing.region)?.name ?? "";
  const host = app.users.find(
    (u) => u.id === listing.hostId || (listing.hostUid && u.uid === listing.hostUid),
  );
  const hostRestricted = Boolean(host?.newBookingsRestricted);

  const me = currentUser(app);
  const isOwnListing = Boolean(
    (me && isOwnerOfListing(listing, me)) ||
      (session.uid && listing.hostUid && session.uid === listing.hostUid),
  );

  const visible = isVisibleToTravelers(
    listing,
    app.disabledCategories,
    app.regions.filter((r) => !r.enabled).map((r) => r.id),
    false,
    canTest,
  );
  const occupiedBookings = effectiveIsTest
    ? app.bookings.filter((b) => Boolean(b.isTest))
    : getLockedBookingsForAvailability(
        listing.id,
        app.bookings.filter((b) => !b.isTest),
      );
  const effectiveCommissionPct = resolveEffectiveCommissionPct(app.settings, listing, host);
  const price = calcPrice(listing, from, to, guests, effectiveCommissionPct, 0);
  const bookingError = from && to ? bookingIssue(listing, occupiedBookings, from, to, guests) : "";
  const ready =
    Boolean(from && to) && !bookingError && visible && !demoBlockedForVisitor && !hostRestricted;

  const showMobileStickyBar = !isOwnListing && (visible || (canTest && listing.isTest));

  const monthPrices = useMemo(() => {
    const map: Record<string, number> = {};
    for (const iso of getMonthDates(calYear, calMonth)) {
      map[iso] = priceForDate(listing, iso);
    }
    return map;
  }, [listing, calYear, calMonth]);

  const reviews = app.reviews.filter((r) => r.listingId === listing.id && r.status !== "hidden");
  const displayReviewsCount = Math.max(listing.reviewsCount, reviews.length);
  const computedRating =
    reviews.length > 0
      ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
      : 0;
  const displayRating =
    listing.rating > 0 && reviews.length <= listing.reviewsCount ? listing.rating : computedRating;
  const occupiedDates = getLockedBookingsForAvailability(listing.id, app.bookings)
    .filter(
      (b) =>
        b.listingId === listing.id &&
        (b.status === "confirmed" || b.status === "checked_in"),
    )
    .flatMap((b) => {
      const nights = Math.max(1, Math.round((Date.parse(b.to) - Date.parse(b.from)) / 86_400_000));
      return Array.from({ length: nights }, (_, i) => addDays(b.from, i));
    });
  const facts = [
    { icon: Users, text: `до ${listing.guests} гостей` },
    ...(def.fields.includes("bedrooms")
      ? [{ icon: DoorOpen, text: `${listing.bedrooms} спалень` }]
      : []),
    ...(def.fields.includes("beds") ? [{ icon: BedDouble, text: `${listing.beds} ліжок` }] : []),
    ...(def.fields.includes("bathrooms")
      ? [{ icon: Bath, text: `${listing.bathrooms} санвузлів` }]
      : []),
    ...(!def.fields.includes("beds")
      ? [{ icon: MapPin, text: `${def.sleepsLabel.toLowerCase()}: ${listing.sleeps}` }]
      : []),
  ];

  const book = async () => {
    if (demoBlockedForVisitor) {
      toast.info("Об'єкт наразі недоступний для бронювання");
      return;
    }
    if (hostRestricted) {
      toast.error("Власник тимчасово обмежений у прийомі нових бронювань");
      return;
    }
    if (!session.uid) {
      toast.info("Увійдіть або зареєструйтеся, щоб завершити бронювання");
      void navigate({ to: "/login" });
      return;
    }
    if (!session.emailVerified) {
      toast.info("Спочатку підтвердіть електронну пошту");
      void navigate({ to: "/login" });
      return;
    }
    setBusy(true);
    try {
      const { bookingId: id } = await createInstantBooking(listing.id, from, to, guests, {
        paymentMethod: selectedMethod,
        ...(effectiveIsTest ? { isTest: true } : {}),
      });
      toast.success(
        effectiveIsTest
          ? `Тестове бронювання ${id} (TEST) підтверджено автоматично`
          : `Бронювання ${id} підтверджено`,
        {
          description:
            "Дати автоматично закріплено в календарі. Оплата проживання здійснюється безпосередньо власнику.",
        },
      );
      await navigate({ to: "/account/bookings", search: { booking: id } as never });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося створити бронювання");
    } finally {
      setBusy(false);
    }
  };

  const handleStickyBookClick = () => {
    if (demoBlockedForVisitor || hostRestricted || busy || !visible) return;
    if (!from || !to || Boolean(bookingError)) {
      bookingCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      if (typeof window !== "undefined") {
        window.setTimeout(() => {
          const checkinEl = document.getElementById("booking-checkin-input");
          checkinEl?.focus({ preventScroll: true });
        }, 220);
      }
      if (bookingError) {
        toast.error(bookingError);
      } else {
        toast.info("Оберіть дати заїзду та виїзду для бронювання");
      }
      return;
    }
    void book();
  };

  const handleRangeChange = (nextFrom: string, nextTo: string) => {
    setFrom(nextFrom);
    setTo(nextTo);
    if (nextFrom && nextTo) {
      toast.success(`Обрано період: ${fmtDate(nextFrom, false)} – ${fmtDate(nextTo, false)}`);
    } else if (nextFrom) {
      toast.info(`Заїзд: ${fmtDate(nextFrom, false)} — тепер оберіть дату виїзду`);
    }
  };

  const handleSendMessage = () => {
    try {
      sendTravelerMessage(listing.id, msgText);
      setMsgText("");
      setMsgOpen(false);
      toast.success("Повідомлення надіслано власнику", {
        description: "Продовжити переписку можна у розділі «Повідомлення».",
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося надіслати повідомлення");
    }
  };

  const handleReportListing = () => {
    try {
      reportListing(listing.id, reportText);
      setReportText("");
      setReportOpen(false);
      toast.success("Скаргу надіслано адміністраторам", {
        description: "Ми перевіримо це оголошення та вживемо заходів у разі порушень.",
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося надіслати скаргу");
    }
  };

  const backSearch = readActiveSearchContext();

  return (
    <TravelShell wide stickyBottomOffset={showMobileStickyBar}>
      <nav
        aria-label="Хлібні крихти"
        className="mb-3 text-[13.5px] text-muted-foreground sm:text-xs"
      >
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link to="/" search={{}} className="hover:text-foreground">
              Головна
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link to="/" search={{ cat: listing.category }} className="hover:text-foreground">
              {def.label}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="truncate font-medium text-foreground">{listing.title}</li>
        </ol>
      </nav>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/" search={backSearch}>
            <ArrowLeft /> {backSearch.q ? `До пошуку (${backSearch.q})` : "До карти"}
          </Link>
        </Button>
        {listing.isTest && (
          <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[13px] font-semibold text-amber-800 dark:text-amber-200 sm:text-xs">
            TEST MODE
          </span>
        )}
        {listing.status !== "published" && listing.status !== "demo" && (
          <ListingStatusPill status={listing.status} />
        )}
      </div>
      {listing.isTest ? (
        <p className="mb-4 rounded-lg border border-amber-400/50 bg-amber-50/70 px-4 py-3 text-[15px] leading-relaxed text-amber-950 dark:bg-amber-950/30 dark:text-amber-100 sm:text-sm">
          <strong>TEST MODE:</strong> це ізольоване тестове оголошення видиме лише адміністратору та
          дозволеним тестувальникам.
        </p>
      ) : listing.status !== "published" ? (
        <p className="mb-4 rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-[15px] leading-relaxed sm:text-sm">
          Це попередній перегляд: об'єкт не опубліковано, мандрівники його не бачать і забронювати
          не можуть.
        </p>
      ) : null}

      <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-medium uppercase tracking-widest text-muted-foreground sm:text-xs">
            {def.label}
          </p>
          <h1 className="mt-1 text-[26px] font-semibold leading-tight sm:text-3xl">
            {listing.title}
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[15px] text-muted-foreground sm:mt-1.5 sm:text-sm">
            <span className="flex items-center gap-1">
              <MapPin className="size-4 shrink-0" />
              {listing.city}, {region} область
            </span>
            {displayRating > 0 && (
              <span className="tabular flex items-center gap-1">
                <Star className="size-4 fill-ember text-ember" />
                {displayRating.toFixed(1)} · {displayReviewsCount} відгуків
              </span>
            )}
          </p>
        </div>
        <FavButton id={listing.id} className="size-10 shadow-none" />
      </div>

      <Gallery photos={listing.photos} title={listing.title} />

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="min-w-0 space-y-8">
          <ul className="flex flex-wrap gap-2">
            {facts.map(({ icon: Icon, text }) => (
              <li
                key={text}
                className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-[15px] sm:text-sm"
              >
                <Icon className="size-4 text-primary" />
                {text}
              </li>
            ))}
          </ul>

          <section>
            <h2 className="text-[22px] font-semibold leading-snug sm:text-lg">Опис</h2>
            <p className="mt-2 whitespace-pre-line text-base leading-[1.65] text-foreground/85">
              {listing.description}
            </p>
            {listing.features.length > 0 && (
              <div className="mt-3.5 flex flex-wrap gap-2 sm:mt-3 sm:gap-1.5">
                {listing.features.map((f) => (
                  <span
                    key={f}
                    className="rounded-full bg-secondary px-3 py-1.5 text-[13.5px] font-medium sm:px-2.5 sm:py-1 sm:text-xs"
                  >
                    {f}
                  </span>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="text-[22px] font-semibold leading-snug sm:text-lg">Зручності</h2>
            <ul className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2 sm:gap-y-2.5">
              {listing.amenities.map((a) => (
                <li key={a} className="flex items-center gap-2.5 text-[15px] sm:gap-2 sm:text-sm">
                  <Check className="size-4 shrink-0 text-success" />
                  {AMENITY_LABELS[a] ?? a}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-[22px] font-semibold leading-snug sm:text-lg">Умови проживання</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border bg-card p-4 text-[15px] leading-relaxed sm:text-sm">
                <Clock className="mb-2 size-4 text-primary" />
                <p className="font-medium">
                  Заїзд після {listing.checkIn}, виїзд до {listing.checkOut}
                </p>
                <p className="mt-1 text-muted-foreground">
                  Мінімальний термін — {nightsLabel(listing.minNights)}
                </p>
              </div>
              <div className="rounded-lg border bg-card p-4 text-[15px] leading-relaxed sm:text-sm">
                <ShieldCheck className="mb-2 size-4 text-primary" />
                <p className="font-medium">
                  Скасування: {CANCELLATION[listing.cancellation].label.toLowerCase()}
                </p>
                <p className="mt-1 text-muted-foreground">
                  {CANCELLATION[listing.cancellation].text}
                </p>
              </div>
              <div className="rounded-lg border bg-card p-4 text-[15px] leading-relaxed sm:text-sm">
                <Users className="mb-2 size-4 text-primary" />
                <p className="font-medium">У ціну включено гостей: {listing.includedGuests}</p>
                <p className="mt-1 text-muted-foreground">
                  {listing.extraGuestFee > 0
                    ? `Кожен додатковий гість — ${money(listing.extraGuestFee, listing.currency)} за ніч`
                    : "Додаткові гості без доплати"}
                </p>
              </div>
              <div className="rounded-lg border bg-card p-4 text-[15px] leading-relaxed sm:text-sm">
                <Wallet className="mb-2 size-4 text-primary" />
                <p className="font-medium">Оплата безпосередньо власнику при заселенні</p>
                <p className="mt-1 text-muted-foreground">
                  {(listing.acceptedPaymentMethods?.length
                    ? listing.acceptedPaymentMethods
                    : (["cash", "card_to_owner"] as DirectPaymentMethod[])
                  )
                    .map((m) => DIRECT_PAYMENT_METHOD_LABELS[m])
                    .join(" · ")}
                  {listing.deposit > 0
                    ? ` · Застава ${money(listing.deposit, listing.currency)}`
                    : ""}
                </p>
              </div>
            </div>
          </section>

          <section>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-[22px] font-semibold leading-snug sm:text-lg">
                Календар доступності та цін
              </h2>
              {(from || to) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setFrom("");
                    setTo("");
                  }}
                >
                  Очистити дати
                </Button>
              )}
            </div>
            <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground sm:mt-1 sm:text-sm">
              Оберіть дату заїзду та виїзду. День виїзду може збігатися з днем заїзду наступного
              гостя; мінімум — {nightsLabel(listing.minNights)}.
            </p>
            <div className="mt-3 rounded-xl border bg-card p-4">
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
                onMonthChange={(y, m) => {
                  setCalYear(y);
                  setCalMonth(m);
                }}
                onRangeChange={handleRangeChange}
              />
            </div>
          </section>

          <section>
            <h2 className="text-[22px] font-semibold leading-snug sm:text-lg">Розташування</h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground sm:mt-1 sm:text-sm">
              {listing.address}, {listing.city} · точні орієнтири надаються після підтвердження
            </p>
            <div className="relative z-0 mt-3 h-72 overflow-hidden rounded-xl border">
              <LocationMap lat={listing.lat} lng={listing.lng} />
            </div>
          </section>

          {host && (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={host.name} className="size-12 text-sm" />
                <div className="min-w-0">
                  <p className="text-base font-medium sm:text-sm">Власник: {host.name}</p>
                  <p className="text-[14.5px] text-muted-foreground sm:text-sm">
                    На ROVVELA з {fmtDate(host.joinedAt)}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => setMsgOpen(true)}>
                  <MessageSquare /> Написати власнику
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setReportOpen(true)}>
                  <Flag /> Поскаржитися
                </Button>
              </div>
            </section>
          )}

          <section>
            <h2 className="text-[22px] font-semibold leading-snug sm:text-lg">Відгуки</h2>
            {reviews.length === 0 ? (
              <p className="mt-2 text-[15px] text-muted-foreground sm:text-sm">
                Поки що немає відгуків.
              </p>
            ) : (
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {reviews.slice(0, 6).map((r) => {
                  const author =
                    app.users.find(
                      (u) => u.id === r.authorId || (r.authorUid && u.uid === r.authorUid),
                    )?.name ?? "Гість";
                  return (
                    <li
                      key={r.id}
                      className="rounded-xl border bg-card p-4 text-[15px] leading-relaxed sm:text-sm"
                    >
                      <div className="flex items-center gap-2">
                        <Avatar name={author} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{author}</p>
                          <p className="text-[13.5px] text-muted-foreground sm:text-xs">
                            {fmtDate(r.at)}
                          </p>
                        </div>
                        <span className="tabular flex items-center gap-1 font-medium">
                          <Star className="size-3.5 fill-ember text-ember" />
                          {r.rating}
                        </span>
                      </div>
                      <p className="mt-2.5 text-foreground/85">{r.text}</p>
                      {r.reply && (
                        <p className="mt-2.5 rounded-md bg-muted px-3 py-2 text-[14px] sm:text-xs">
                          <span className="font-medium">Відповідь власника:</span> {r.reply}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
        <div id="booking-card-section" ref={bookingCardRef} className="min-w-0 scroll-mt-24">
          <BookingCard
            listing={listing}
            rating={displayRating}
            from={from}
            to={to}
            onFromChange={setFrom}
            onToChange={setTo}
            guests={guests}
            onGuestsChange={setGuests}
            availableMethods={availableMethods}
            selectedMethod={selectedMethod}
            onPaymentMethodChange={setPaymentMethod}
            price={price}
            isDemo={isDemo}
            canTest={canTest}
            useTestBooking={useTestBooking}
            onUseTestBookingChange={setUseTestBooking}
            effectiveIsTest={effectiveIsTest}
            demoBlockedForVisitor={demoBlockedForVisitor}
            hostRestricted={hostRestricted}
            visible={visible}
            error={bookingError}
            ready={ready}
            busy={busy}
            onBook={book}
          />
        </div>
      </div>

      {showMobileStickyBar && (
        <MobileStickyBookingBar
          listing={listing}
          displayRating={displayRating}
          displayReviewsCount={displayReviewsCount}
          from={from}
          to={to}
          price={price}
          error={bookingError}
          effectiveIsTest={effectiveIsTest}
          demoBlockedForVisitor={demoBlockedForVisitor}
          hostRestricted={hostRestricted}
          visible={visible}
          busy={busy}
          onPrimaryClick={handleStickyBookClick}
        />
      )}

      <Dialog open={msgOpen} onOpenChange={setMsgOpen}>
        <DialogContent>
          <DialogTitle>Повідомлення власнику</DialogTitle>
          <DialogDescription>
            {host ? `${host.name} · ${listing.title}` : listing.title}
          </DialogDescription>
          {!session.uid ? (
            <div className="space-y-3">
              <p className="text-[15px] leading-relaxed text-muted-foreground sm:text-sm">
                Увійдіть через Google або Email, щоб розпочати переписку з власником.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button asChild>
                  <Link to="/login">Перейти до входу</Link>
                </Button>
                <Button
                  variant="outline"
                  disabled={authBusy}
                  onClick={() => {
                    setAuthBusy(true);
                    void loginWithGoogle().catch((err) => {
                      toast.error(err instanceof Error ? err.message : "Не вдалося увійти");
                      setAuthBusy(false);
                    });
                  }}
                >
                  Увійти через Google
                </Button>
              </div>
            </div>
          ) : !session.emailVerified ? (
            <EmailVerificationCard compact />
          ) : (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
            >
              <textarea
                required
                rows={4}
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
                placeholder="Запитайте про заїзд, зручності або умови проживання…"
                className={`${inputClass} h-auto py-2.5`}
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setMsgOpen(false)}>
                  Скасувати
                </Button>
                <Button type="submit" disabled={!msgText.trim()}>
                  Надіслати
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent>
          <DialogTitle>Поскаржитися на оголошення</DialogTitle>
          <DialogDescription>{listing.title}</DialogDescription>
          {!session.uid ? (
            <div className="space-y-3">
              <p className="text-[15px] leading-relaxed text-muted-foreground sm:text-sm">
                Увійдіть в акаунт, щоб надіслати скаргу адміністрації ROVVELA.
              </p>
              <Button variant="outline" asChild>
                <Link to="/login">Увійти в акаунт</Link>
              </Button>
            </div>
          ) : !session.emailVerified ? (
            <EmailVerificationCard compact />
          ) : (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                handleReportListing();
              }}
            >
              <textarea
                required
                minLength={5}
                rows={4}
                value={reportText}
                onChange={(e) => setReportText(e.target.value)}
                placeholder="Опишіть, що саме викликає підозру або порушує правила платформи…"
                className={`${inputClass} h-auto py-2.5`}
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setReportOpen(false)}>
                  Скасувати
                </Button>
                <Button type="submit" variant="destructive" disabled={reportText.trim().length < 5}>
                  Надіслати скаргу
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </TravelShell>
  );
}

export function ListingPage() {
  const { id } = route.useParams();
  const app = useApp();
  const hydrated = useHydrated();
  const listing = app.listings.find((l) => l.id === id);

  useEffect(() => {
    if (!id || typeof window === "undefined") return;
    if (!getCookiePreferences().functional) return;
    try {
      const raw = window.localStorage.getItem("rovvela_recently_viewed");
      const prev: string[] = raw ? (JSON.parse(raw) as string[]) : [];
      const next = [id, ...prev.filter((x) => typeof x === "string" && x !== id)].slice(0, 8);
      window.localStorage.setItem("rovvela_recently_viewed", JSON.stringify(next));
    } catch {
      // ignore storage restrictions
    }
  }, [id]);

  useEffect(() => {
    if (typeof document === "undefined" || !listing) return;
    const categoryLabel = CATEGORY_MAP[listing.category]?.label ?? "Житло";
    document.title = `${listing.title} — ${categoryLabel} у ${listing.city} | ROVVELA`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && listing.description) {
      metaDesc.setAttribute(
        "content",
        `${categoryLabel} «${listing.title}» у ${listing.city}, до ${listing.guests} гостей. ${listing.description.slice(0, 120)}`,
      );
    }
  }, [listing]);

  if (!listing) {
    return (
      <TravelShell>
        {hydrated ? (
          <Empty
            title="Об'єкт не знайдено"
            text="Можливо, його видалено або посилання неточне."
            action={
              <Button asChild>
                <Link to="/">До карти</Link>
              </Button>
            }
          />
        ) : (
          <div className="h-96 animate-pulse rounded-xl bg-secondary" />
        )}
      </TravelShell>
    );
  }

  return <ListingDetailContent key={listing.id} listing={listing} />;
}
