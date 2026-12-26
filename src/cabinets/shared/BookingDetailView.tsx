import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Calendar,
  Check,
  CheckCircle2,
  Coins,
  CreditCard,
  Flag,
  Home,
  Info,
  MapPin,
  MessageSquare,
  Moon,
  Sparkles,
  Star,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  CATEGORY_MAP,
  DIRECT_PAYMENT_METHOD_LABELS,
  HOST_PAYMENT_STATUS_LABELS,
} from "@/modules/shared/catalog";
import { fmtDate, money, plural, toISODate } from "@/modules/shared/format";
import type { Booking, CommissionEntry, Listing, User } from "@/modules/shared/types";
import {
  BookingLifecycleTimeline,
  CommissionStatusLabel,
  PhotoBox,
  fmtDateTimeShort,
  fmtRange,
} from "./primitives";

export interface BookingStageInfo {
  stageIndex: 1 | 2 | 3;
  isClosedWithoutStay: boolean;
  isDisputed: boolean;
  displayStatusKey: TranslationKey;
}

/**
 * Computes the simplified 3-stage Instant Booking progress model:
 * 1: Confirmed (instant booking confirmed before check-in)
 * 2: Stay period (confirmed/checked_in during stay or awaiting auto-completion at check-out time)
 * 3: Completed (automatically completed after check-out date + check-out time)
 *
 * Legacy statuses (pending, awaiting_stay_confirmation, rejected, no_show, cancelled)
 * remain cleanly readable in history without deleting or hiding records.
 */
export function computeBookingStage(
  booking: Pick<Booking, "status" | "from" | "to">,
  todayIso: string = toISODate(new Date()),
): BookingStageInfo {
  if (
    booking.status === "cancelled" ||
    booking.status === "rejected" ||
    booking.status === "no_show"
  ) {
    return {
      stageIndex: booking.status === "no_show" ? 2 : 1,
      isClosedWithoutStay: true,
      isDisputed: false,
      displayStatusKey: `status.${booking.status}` as TranslationKey,
    };
  }

  if (booking.status === "completed" || booking.status === "early_checkout") {
    return {
      stageIndex: 3,
      isClosedWithoutStay: false,
      isDisputed: false,
      displayStatusKey: "status.completed",
    };
  }

  if (booking.status === "needs_review") {
    return {
      stageIndex: 2,
      isClosedWithoutStay: false,
      isDisputed: true,
      displayStatusKey: "status.needs_review",
    };
  }

  if (booking.status === "pending" || booking.status === "awaiting_payment") {
    return {
      stageIndex: 1,
      isClosedWithoutStay: false,
      isDisputed: false,
      displayStatusKey: "status.pending",
    };
  }

  if (todayIso >= booking.from) {
    return {
      stageIndex: 2,
      isClosedWithoutStay: false,
      isDisputed: false,
      displayStatusKey: "status.checked_in",
    };
  }

  return {
    stageIndex: 1,
    isClosedWithoutStay: false,
    isDisputed: false,
    displayStatusKey: "status.confirmed",
  };
}

function getStatusPillStyle(booking: Booking, stage: BookingStageInfo): {
  cls: string;
  Icon: typeof CheckCircle2;
} {
  if (booking.status === "cancelled") {
    return {
      cls: "border-slate-200 bg-slate-100 text-slate-700",
      Icon: XCircle,
    };
  }
  if (booking.status === "rejected" || booking.status === "no_show") {
    return {
      cls: "border-rose-200 bg-rose-50 text-rose-700",
      Icon: XCircle,
    };
  }
  if (stage.isDisputed || booking.status === "pending") {
    return {
      cls: "border-amber-200 bg-amber-50 text-amber-800",
      Icon: Info,
    };
  }
  return {
    cls: "border-emerald-200 bg-emerald-50 text-emerald-700",
    Icon: CheckCircle2,
  };
}

function findEventTime(booking: Booking, types: string[]): string | undefined {
  const ev = booking.lifecycleEvents?.find((e) => types.includes(e.type));
  return ev?.at;
}

export interface BookingDetailViewProps {
  booking: Booking;
  listing?: Listing | undefined;
  traveler?: User | undefined;
  host?: User | undefined;
  commissionEntry?: CommissionEntry | undefined;
  viewerRole: "traveler" | "host" | "admin";
  referenceDateIso?: string;
  onBack?: () => void;
  // Owner actions
  onToggleOnsitePaid?: (booking: Booking, paid: boolean) => void;
  onConfirmActualStay?: (booking: Booking) => void;
  onMarkNoShow?: (booking: Booking) => void;
  // Traveler actions
  onCancelBooking?: (booking: Booking) => void;
  onLeaveReview?: (booking: Booking) => void;
  hasReview?: boolean;
  // Shared optional issue reporting (pauses automatic commission accrual until resolved)
  onReportIssue?: (booking: Booking, reason: string) => void;
  onMessage?: (booking: Booking) => void;
}

export function BookingDetailView({
  booking,
  listing,
  traveler,
  host,
  commissionEntry,
  viewerRole,
  referenceDateIso,
  onBack,
  onToggleOnsitePaid,
  onConfirmActualStay,
  onMarkNoShow,
  onCancelBooking,
  onLeaveReview,
  hasReview = false,
  onReportIssue,
  onMessage,
}: BookingDetailViewProps) {
  const { locale, t } = useI18n();
  const todayIso = referenceDateIso ?? toISODate(new Date());
  const stage = useMemo(() => computeBookingStage(booking, todayIso), [booking, todayIso]);
  const pill = getStatusPillStyle(booking, stage);
  const PillIcon = pill.Icon;

  const [showIssueForm, setShowIssueForm] = useState(false);
  const [issueReason, setIssueReason] = useState("");

  const nightsLabel =
    locale === "en"
      ? `${booking.nights} ${booking.nights === 1 ? "night" : "nights"}`
      : locale === "ru"
        ? plural(booking.nights, "ночь", "ночи", "ночей")
        : plural(booking.nights, "ніч", "ночі", "ночей");

  const guestsLabel =
    locale === "en"
      ? `${booking.guests} ${booking.guests === 1 ? "guest" : "guests"}`
      : locale === "ru"
        ? plural(booking.guests, "гость", "гостя", "гостей")
        : plural(booking.guests, "гість", "гості", "гостей");

  const confirmedTime =
    findEventTime(booking, [
      "booking_auto_confirmed",
      "booking_confirmed",
      "status_confirmed",
    ]) ?? booking.createdAt;
  const completedTime =
    booking.autoCompletedAt ??
    booking.completedAt ??
    booking.hostStayConfirmedAt ??
    findEventTime(booking, ["stay_auto_completed", "stay_completed", "host_stay_confirmed"]);
  const checkOutClock = booking.checkOutTime ?? listing?.checkOut ?? "12:00";

  const steps = [
    {
      index: 1 as const,
      label: t("bookingUi.stage2"),
      sub: confirmedTime ? fmtDateTimeShort(confirmedTime) : "",
      Icon: Check,
    },
    {
      index: 2 as const,
      label: t("bookingUi.stage3"),
      sub: `${fmtDate(booking.from)} — ${fmtDate(booking.to)}`,
      Icon: BedDouble,
    },
    {
      index: 3 as const,
      label: t("bookingUi.stage5"),
      sub:
        completedTime && booking.status === "completed"
          ? fmtDateTimeShort(completedTime)
          : `${fmtDate(booking.to)} · ${checkOutClock}`,
      Icon: Flag,
    },
  ];

  const effectiveCommissionPct =
    commissionEntry?.commissionPct ??
    booking.commissionPct ??
    (booking.total > 0 ? Math.round((booking.commission / booking.total) * 100) : 10);
  const displayCommissionAmount = stage.isClosedWithoutStay
    ? 0
    : (commissionEntry?.commissionAmount ?? booking.commission);

  const canTravelerCancel =
    viewerRole === "traveler" &&
    (booking.status === "pending" || booking.status === "confirmed") &&
    booking.from > todayIso &&
    Boolean(onCancelBooking);

  const canTravelerReview =
    viewerRole === "traveler" &&
    booking.status === "completed" &&
    !hasReview &&
    Boolean(onLeaveReview);

  const paymentMethodLabel = booking.paymentMethod
    ? DIRECT_PAYMENT_METHOD_LABELS[booking.paymentMethod]
    : DIRECT_PAYMENT_METHOD_LABELS.cash;

  const isActiveAutomaticStay =
    booking.status === "confirmed" ||
    booking.status === "checked_in" ||
    booking.status === "awaiting_stay_confirmation";
  const canReportProblem =
    (viewerRole === "host" || viewerRole === "traveler") &&
    isActiveAutomaticStay &&
    Boolean(onReportIssue);

  const settlementsLink = viewerRole === "admin" ? "/control/commissions" : "/host/commissions";

  return (
    <article
      data-testid={`booking-detail-${booking.id}`}
      className="overflow-hidden rounded-[24px] border border-slate-200/90 bg-white shadow-[0_14px_38px_-18px_rgba(15,23,42,0.14)]"
    >
      {/* Top header + Back */}
      <div className="border-b border-slate-100 px-5 pt-5 pb-6 sm:px-7 sm:pt-6">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-950"
          >
            <ArrowLeft className="size-4" />
            <span>{t("bookingUi.back")}</span>
          </button>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2 className="font-display text-[26px] leading-tight font-bold tracking-tight text-slate-950 sm:text-[28px]">
              {t("bookingUi.bookingNumber", { id: booking.id })}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[15px] text-slate-600 sm:text-sm">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                <Home className="size-4 shrink-0 text-[#1A6EF5]" />
                {listing
                  ? `${CATEGORY_MAP[listing.category]?.label ?? "Житло"}${listing.city ? ` · ${listing.city}` : ""}`
                  : booking.listingId}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="size-4 shrink-0 text-slate-400" />
                {fmtRange(booking.from, booking.to)} · {nightsLabel} · {guestsLabel}
              </span>
            </div>
          </div>

          <span
            data-testid={`booking-status-badge-${booking.id}`}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 self-start rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold sm:text-sm",
              pill.cls,
            )}
          >
            <PillIcon className="size-4 shrink-0" />
            <span>{t(stage.displayStatusKey)}</span>
          </span>
        </div>

        {/* 3-step horizontal Instant Booking progress bar */}
        <div
          data-testid={`booking-stepper-${booking.id}`}
          className="no-scrollbar mt-6 overflow-x-auto pb-1"
        >
          <div className="grid min-w-[420px] grid-cols-3 gap-2">
            {steps.map((step, idx) => {
              const isCompleted = !stage.isClosedWithoutStay && step.index < stage.stageIndex;
              const isCurrent = !stage.isClosedWithoutStay && step.index === stage.stageIndex;
              const isDoneFinal =
                !stage.isClosedWithoutStay && step.index === 3 && stage.stageIndex === 3;
              const StepIcon = isCompleted || isDoneFinal ? Check : step.Icon;
              const leftFilled = !stage.isClosedWithoutStay && step.index <= stage.stageIndex;
              const rightFilled = !stage.isClosedWithoutStay && step.index < stage.stageIndex;

              return (
                <div key={step.index} className="relative flex flex-col items-center text-center">
                  {/* Connecting horizontal tracks */}
                  {idx > 0 && (
                    <div
                      aria-hidden="true"
                      className={cn(
                        "absolute top-[19px] right-1/2 left-0 h-[2px]",
                        leftFilled ? "bg-[#1A6EF5]" : "bg-slate-200",
                      )}
                    />
                  )}
                  {idx < steps.length - 1 && (
                    <div
                      aria-hidden="true"
                      className={cn(
                        "absolute top-[19px] right-0 left-1/2 h-[2px]",
                        rightFilled ? "bg-[#1A6EF5]" : "bg-slate-200",
                      )}
                    />
                  )}

                  {/* Circle icon */}
                  <div
                    className={cn(
                      "relative z-10 grid size-10 place-items-center rounded-full border-2 transition-colors",
                      isCompleted || isCurrent || isDoneFinal
                        ? "border-[#1A6EF5] bg-[#1A6EF5] text-white shadow-xs"
                        : "border-slate-200 bg-slate-100 text-slate-500",
                    )}
                  >
                    <StepIcon className="size-4" />
                  </div>

                  <p
                    className={cn(
                      "mt-2.5 px-1 text-[13.5px] leading-snug sm:text-xs",
                      isCurrent || isDoneFinal
                        ? "font-semibold text-slate-950"
                        : isCompleted
                          ? "font-medium text-slate-800"
                          : "font-medium text-slate-500",
                    )}
                  >
                    {step.label}
                  </p>
                  {step.sub && (
                    <p className="mt-0.5 text-xs text-slate-400 tabular-nums sm:text-[11px]">{step.sub}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Closed-without-stay reason callout if rejected / cancelled / no_show */}
        {stage.isClosedWithoutStay && (booking.hostStayNote || booking.rejectionReason || booking.refundReason) && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
            {booking.hostStayNote || booking.rejectionReason || booking.refundReason}
          </div>
        )}
      </div>

      {/* Main 2-column content body */}
      <div className="grid grid-cols-1 gap-5 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_336px]">
        {/* LEFT COLUMN: Property details + Important info + Collapsible history */}
        <div className="min-w-0 space-y-5">
          {/* Property summary card */}
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 sm:flex-row">
            {listing ? (
              <Link
                to="/listing/$id"
                params={{ id: listing.id }}
                className="block shrink-0 overflow-hidden rounded-xl sm:w-52"
              >
                <PhotoBox
                  src={listing.photos[0]}
                  alt={listing.title}
                  className="aspect-[4/3] w-full transition-transform duration-300 hover:scale-[1.02]"
                />
              </Link>
            ) : (
              <div className="shrink-0 overflow-hidden rounded-xl sm:w-52">
                <PhotoBox src={undefined} alt={booking.listingId} className="aspect-[4/3] w-full" />
              </div>
            )}

            <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
              <div className="space-y-1.5">
                {listing ? (
                  <Link
                    to="/listing/$id"
                    params={{ id: listing.id }}
                    className="font-display text-[19px] leading-snug font-bold tracking-tight text-slate-950 hover:text-[#1A6EF5] sm:text-lg"
                  >
                    {listing.title}
                  </Link>
                ) : (
                  <h3 className="font-display text-[19px] leading-snug font-bold tracking-tight text-slate-950 sm:text-lg">
                    {booking.listingId}
                  </h3>
                )}

                {listing && (
                  <p className="flex items-center gap-1.5 text-[15px] text-slate-600 sm:text-sm">
                    <MapPin className="size-4 shrink-0 text-slate-400" />
                    <span className="truncate">
                      {listing.city}
                      {listing.region ? `, ${listing.region}` : ""}
                    </span>
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[15px] text-slate-700 sm:text-sm">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="size-4 text-slate-400" />
                    {guestsLabel}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Moon className="size-4 text-slate-400" />
                    {nightsLabel}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-end justify-between gap-3 border-t border-slate-100 pt-3">
                <div>
                  <p className="text-[13.5px] font-medium text-slate-500 sm:text-xs">{t("bookingUi.totalPrice")}</p>
                  <p className="font-display text-xl font-bold text-slate-950 tabular-nums">
                    {money(booking.total)}
                  </p>
                </div>

                {/* Counterpart quick details */}
                {viewerRole === "host" && traveler && (
                  <div className="text-right text-[13.5px] text-slate-600 sm:text-xs">
                    <p className="font-semibold text-slate-900">
                      {t("bookingUi.guestLabel")}: {traveler.name}
                    </p>
                    {(traveler.phone || traveler.email) && (
                      <p className="mt-0.5 text-slate-500">{traveler.phone || traveler.email}</p>
                    )}
                  </div>
                )}
                {viewerRole === "traveler" && host && (
                  <div className="text-right text-[13.5px] text-slate-600 sm:text-xs">
                    <p className="font-semibold text-slate-900">
                      {t("bookingUi.hostLabel")}: {host.name}
                    </p>
                    {booking.status !== "pending" && host.phone && (
                      <p className="mt-0.5 text-slate-500">{host.phone}</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Important Information block (direct payment, no disputes, post-stay owner confirm) */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#1A6EF5] text-white">
                <Info className="size-3.5" />
              </span>
              <h3 className="font-display text-[18px] font-bold text-slate-950 sm:text-base">
                {t("bookingUi.importantInfoTitle")}
              </h3>
            </div>
            <ul className="mt-3 space-y-2 pl-5 text-[15px] leading-relaxed text-slate-700 list-disc sm:text-sm">
              <li>{t("bookingUi.importantBullet1")}</li>
              <li>{t("bookingUi.importantBullet2")}</li>
              <li>
                {viewerRole === "traveler"
                  ? "Після настання часу виїзду проживання завершується автоматично, після чого ви зможете залишити відгук."
                  : t("bookingUi.importantBullet3")}
              </li>
            </ul>
          </div>

          {/* Quick secondary action strip (message, cancel, review) */}
          {(onMessage || canTravelerCancel || canTravelerReview || (viewerRole === "traveler" && hasReview)) && (
            <div className="flex flex-wrap items-center gap-2.5">
              {onMessage && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onMessage(booking)}
                  className="rounded-xl border-slate-200"
                >
                  <MessageSquare className="size-4" />
                  {t("bookingUi.messageBtn")}
                </Button>
              )}
              {canTravelerReview && onLeaveReview && (
                <Button
                  type="button"
                  onClick={() => onLeaveReview(booking)}
                  className="rounded-xl bg-[#1A6EF5] text-white hover:bg-[#155AD0]"
                >
                  <Star className="size-4" />
                  {t("bookingUi.leaveReview")}
                </Button>
              )}
              {viewerRole === "traveler" && booking.status === "completed" && hasReview && (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="size-3.5" />
                  {t("bookingUi.reviewSubmitted")}
                </span>
              )}
              {canTravelerCancel && onCancelBooking && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onCancelBooking(booking)}
                  className="rounded-xl border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                >
                  <X className="size-4" />
                  {t("bookingUi.cancelBooking")}
                </Button>
              )}
            </div>
          )}

          {/* Collapsible event timeline (collapsed by default) */}
          <BookingLifecycleTimeline booking={booking} defaultOpen={false} />
        </div>

        {/* RIGHT COLUMN: Commission card (Host & Admin ONLY) + Direct payment + Owner Actions */}
        <div className="space-y-4">
          {/* ROVVELA Commission Card — strictly hidden from travelers (including hosts booking as travelers) */}
          {(viewerRole === "host" || viewerRole === "admin") && (
            <div
              data-testid={`booking-commission-card-${booking.id}`}
              className="rounded-2xl border border-[#DBEAFE] bg-[#EFF6FF] p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-slate-950">
                  <Coins className="size-5 shrink-0 text-[#1A6EF5]" />
                  <h3 className="font-display text-sm font-bold">{t("bookingUi.commissionTitle")}</h3>
                </div>
                {commissionEntry && <CommissionStatusLabel status={commissionEntry.status} />}
              </div>

              <p className="mt-2.5 font-display text-2xl font-bold tracking-tight text-slate-950 tabular-nums">
                {money(displayCommissionAmount)}{" "}
                <span className="text-lg font-semibold text-slate-700">
                  ({effectiveCommissionPct}%)
                </span>
              </p>

              <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-600 sm:text-xs">
                {stage.isClosedWithoutStay || booking.commissionEligible === false
                  ? t("bookingUi.commissionZero")
                  : commissionEntry
                    ? commissionEntry.status === "paid"
                      ? t("bookingUi.commissionPaid")
                      : t("bookingUi.commissionAccrued", { date: fmtDate(commissionEntry.dueAt) })
                    : booking.status === "completed"
                      ? "Проживання автоматично завершено. Комісія нараховується лише після підтвердження фактичного проживання або оплати."
                      : t("bookingUi.commissionPending")}
              </p>

              {/* Host-only post-checkout stay verification for auto-completed unverified bookings (never shown to travelers) */}
              {viewerRole === "host" &&
                booking.status === "completed" &&
                !commissionEntry &&
                booking.commissionEligible !== false &&
                !booking.stayVerifiedAt &&
                booking.hostStayConfirmation !== "confirmed" &&
                !stage.isDisputed &&
                (onConfirmActualStay || onMarkNoShow) && (
                  <div
                    data-testid={`booking-stay-verification-${booking.id}`}
                    className="mt-3 flex flex-col gap-2 border-t border-[#BFDBFE]/80 pt-3"
                  >
                    {onConfirmActualStay && (
                      <button
                        type="button"
                        data-testid={`btn-confirm-actual-stay-${booking.id}`}
                        onClick={() => onConfirmActualStay(booking)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1A6EF5] px-3.5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#155AD0] sm:py-2 sm:text-xs"
                      >
                        <CheckCircle2 className="size-4 shrink-0 sm:size-3.5" />
                        <span>Підтвердити фактичне проживання</span>
                      </button>
                    )}
                    {onMarkNoShow && (
                      <button
                        type="button"
                        data-testid={`btn-mark-no-show-${booking.id}`}
                        onClick={() => onMarkNoShow(booking)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 transition-colors hover:bg-slate-50 sm:py-2 sm:text-xs"
                      >
                        <XCircle className="size-4 shrink-0 text-rose-500 sm:size-3.5" />
                        <span>Гість не заїхав (No-show)</span>
                      </button>
                    )}
                  </div>
                )}

              {commissionEntry && (
                <Link
                  to={settlementsLink}
                  data-testid={`booking-settlements-link-${booking.id}`}
                  className="mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-white px-3.5 py-2.5 text-sm font-semibold text-[#1A6EF5] shadow-2xs ring-1 ring-[#BFDBFE] transition-colors hover:bg-[#DBEAFE]/40 sm:text-xs"
                >
                  <span>{t("bookingUi.openSettlements")}</span>
                  <ArrowRight className="size-4 sm:size-3.5" />
                </Link>
              )}
            </div>
          )}

          {/* Direct payment info card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
            <div className="flex items-center gap-2 text-slate-950">
              <CreditCard className="size-4 shrink-0 text-[#1A6EF5]" />
              <h3 className="font-display text-base font-bold sm:text-sm">{t("bookingUi.directPaymentTitle")}</h3>
            </div>
            <p className="mt-2 text-sm font-medium text-slate-800 sm:text-xs">{paymentMethodLabel}</p>
            <p className="mt-1 text-[13.5px] leading-relaxed text-slate-500 sm:text-xs">
              {t("bookingUi.directPaymentHint")}
            </p>

            {booking.hostPaymentStatus === "owner_confirmed" && (
              <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[13px] font-semibold text-emerald-700 sm:text-xs">
                <CheckCircle2 className="size-3.5 shrink-0" />
                <span>{HOST_PAYMENT_STATUS_LABELS.owner_confirmed}</span>
              </div>
            )}

            {viewerRole === "host" &&
              onToggleOnsitePaid &&
              !stage.isClosedWithoutStay &&
              booking.status !== "pending" && (
                <div className="mt-3 border-t border-slate-100 pt-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      onToggleOnsitePaid(booking, booking.hostPaymentStatus !== "owner_confirmed")
                    }
                    className="text-sm font-medium text-[#1A6EF5] hover:underline sm:text-xs"
                  >
                    {booking.hostPaymentStatus === "owner_confirmed"
                      ? "Зняти позначку про оплату на місці"
                      : "Позначити оплату отриманою"}
                  </button>
                </div>
              )}
          </div>

          {/* Automatic Instant Booking Lifecycle Card (zero manual confirmation prompts) */}
          {isActiveAutomaticStay && (
            <div
              data-testid={`booking-auto-lifecycle-${booking.id}`}
              className="rounded-2xl border border-slate-200/90 bg-white p-4"
            >
              <div className="flex items-center gap-2 text-slate-950">
                <Sparkles className="size-4 shrink-0 text-[#1A6EF5]" />
                <h3 className="font-display text-base font-bold sm:text-sm">
                  Автоматичне завершення проживання
                </h3>
              </div>
              <p className="mt-2 text-[13.5px] leading-relaxed text-slate-600 sm:text-xs">
                Бронювання підтверджено миттєво. Після настання часу виїзду ({fmtDate(booking.to)},{" "}
                {checkOutClock}) проживання завершиться автоматично та перенесеться в історію без
                ручного підтвердження.
              </p>

              {canReportProblem && !showIssueForm && (
                <div className="mt-3 border-t border-slate-100 pt-2.5">
                  <button
                    type="button"
                    data-testid={`booking-report-issue-btn-${booking.id}`}
                    onClick={() => setShowIssueForm(true)}
                    className="text-sm font-medium text-slate-500 transition-colors hover:text-amber-700 sm:text-xs"
                  >
                    Повідомити про проблему або спір
                  </button>
                </div>
              )}

              {canReportProblem && showIssueForm && (
                <div className="mt-3 space-y-2 rounded-xl border border-amber-200/80 bg-amber-50/50 p-3">
                  <label className="block text-sm font-medium text-slate-800 sm:text-xs">
                    Опишіть проблему (автоматичне нарахування комісії буде призупинено до вирішення)
                  </label>
                  <textarea
                    rows={2}
                    data-testid={`booking-issue-reason-${booking.id}`}
                    value={issueReason}
                    onChange={(e) => setIssueReason(e.target.value)}
                    placeholder="Наприклад: гість не заїхав або виникла спірна ситуація"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#1A6EF5] focus:outline-hidden sm:text-xs"
                  />
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      data-testid={`booking-submit-issue-btn-${booking.id}`}
                      onClick={() => {
                        if (!onReportIssue) return;
                        onReportIssue(booking, issueReason.trim());
                        setIssueReason("");
                        setShowIssueForm(false);
                      }}
                      className="flex-1 rounded-full bg-slate-900 text-white hover:bg-slate-800"
                    >
                      Надіслати
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setShowIssueForm(false);
                        setIssueReason("");
                      }}
                      className="rounded-full"
                    >
                      {t("common.cancel")}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Open dispute / problem notice */}
          {stage.isDisputed && (
            <div className="rounded-2xl border border-amber-200/80 bg-amber-50/80 p-4 text-xs leading-relaxed text-amber-950">
              <p className="font-semibold">Зафіксовано звернення / спір</p>
              <p className="mt-1">
                {booking.disputeReason ||
                  "Автоматичне завершення та фінансове нарахування призупинено до вирішення ситуації."}
              </p>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

/** Compact modern booking list card used in multi-booking lists; opens full BookingDetailView on click. */
export function BookingListCard({
  booking,
  listing,
  counterpartName,
  counterpartRoleLabel,
  commissionEntry,
  viewerRole = "host",
  selected = false,
  referenceDateIso,
  onSelect,
}: {
  booking: Booking;
  listing?: Listing | undefined;
  counterpartName?: string | undefined;
  counterpartRoleLabel?: string | undefined;
  commissionEntry?: CommissionEntry | undefined;
  viewerRole?: "traveler" | "host" | "admin";
  selected?: boolean;
  referenceDateIso?: string;
  onSelect: () => void;
}) {
  const { t } = useI18n();
  const stage = computeBookingStage(booking, referenceDateIso ?? toISODate(new Date()));
  const pill = getStatusPillStyle(booking, stage);
  const PillIcon = pill.Icon;

  return (
    <button
      type="button"
      data-testid={`booking-list-card-${booking.id}`}
      onClick={onSelect}
      className={cn(
        "flex w-full flex-col gap-3 rounded-2xl border bg-white p-4 text-left transition-all sm:flex-row sm:items-center",
        selected
          ? "border-[#1A6EF5] ring-2 ring-[#1A6EF5]/15 shadow-sm"
          : "border-slate-200/90 hover:border-slate-300 hover:shadow-xs",
      )}
    >
      <PhotoBox
        src={listing?.photos[0]}
        alt={listing?.title ?? booking.listingId}
        className="h-24 w-full shrink-0 rounded-xl sm:h-20 sm:w-28"
      />

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate font-display text-[18px] leading-snug font-bold text-slate-950 sm:text-base">
              {listing?.title ?? booking.listingId}
            </span>
            <span className="shrink-0 font-mono text-[13px] text-slate-400 sm:text-xs">{booking.id}</span>
          </div>

          <span
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold sm:text-[11px]",
              pill.cls,
            )}
          >
            <PillIcon className="size-3.5 shrink-0" />
            {t(stage.displayStatusKey)}
          </span>
        </div>

        <p className="text-[13.5px] text-slate-600 tabular-nums sm:text-xs">
          {fmtRange(booking.from, booking.to)} · {booking.nights} н. · {booking.guests} г.
          {listing?.city ? ` · ${listing.city}` : ""}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[13.5px] sm:text-xs">
          <span className="text-slate-500">
            {counterpartName ? `${counterpartRoleLabel ?? ""}: ${counterpartName}` : ""}
            {viewerRole !== "traveler" && commissionEntry && (
              <span className="ml-2 font-medium text-[#1A6EF5]">
                · {t("bookingUi.commissionTitle")}: {money(commissionEntry.commissionAmount)}
              </span>
            )}
          </span>
          <span className="inline-flex items-center gap-1 font-display text-base font-bold text-slate-950 tabular-nums sm:text-sm">
            {money(booking.total)}
            <ArrowRight className="size-3.5 text-slate-400" />
          </span>
        </div>
      </div>
    </button>
  );
}
