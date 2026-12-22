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
  UserCheck,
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
  stageIndex: 1 | 2 | 3 | 4 | 5;
  isClosedWithoutStay: boolean;
  canOwnerConfirmStay: boolean;
  displayStatusKey: TranslationKey;
}

/**
 * Computes the simplified 5-stage progress model from booking status and reference date:
 * 1: Booking request (pending)
 * 2: Booking confirmed (confirmed before check-in)
 * 3: Stay period (confirmed/checked_in while check_in <= today < check_out)
 * 4: Awaiting owner confirmation (awaiting_stay_confirmation or confirmed/checked_in with today >= check_out)
 * 5: Completed (completed / early_checkout)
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
      stageIndex: booking.status === "no_show" ? 4 : booking.status === "rejected" ? 1 : 2,
      isClosedWithoutStay: true,
      canOwnerConfirmStay: false,
      displayStatusKey: `status.${booking.status}` as TranslationKey,
    };
  }

  if (booking.status === "completed" || booking.status === "early_checkout") {
    return {
      stageIndex: 5,
      isClosedWithoutStay: false,
      canOwnerConfirmStay: false,
      displayStatusKey: "status.completed",
    };
  }

  if (booking.status === "pending" || booking.status === "awaiting_payment") {
    return {
      stageIndex: 1,
      isClosedWithoutStay: false,
      canOwnerConfirmStay: false,
      displayStatusKey: "status.pending",
    };
  }

  if (booking.status === "awaiting_stay_confirmation" || todayIso >= booking.to) {
    return {
      stageIndex: 4,
      isClosedWithoutStay: false,
      canOwnerConfirmStay: todayIso >= booking.to,
      displayStatusKey: "status.awaiting_stay_confirmation",
    };
  }

  if (todayIso >= booking.from && todayIso < booking.to) {
    return {
      stageIndex: 3,
      isClosedWithoutStay: false,
      canOwnerConfirmStay: false,
      displayStatusKey: "status.checked_in",
    };
  }

  return {
    stageIndex: 2,
    isClosedWithoutStay: false,
    canOwnerConfirmStay: false,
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
  if (stage.stageIndex === 1 || stage.stageIndex === 4) {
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
  onAcceptRequest?: (booking: Booking) => void;
  onRejectRequest?: (booking: Booking, reason: string) => void;
  onConfirmStayHappened?: (booking: Booking) => void;
  onConfirmStayDidNotHappen?: (booking: Booking, reason: string) => void;
  onToggleOnsitePaid?: (booking: Booking, paid: boolean) => void;
  // Traveler actions
  onCancelBooking?: (booking: Booking) => void;
  onLeaveReview?: (booking: Booking) => void;
  hasReview?: boolean;
  // Shared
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
  onAcceptRequest,
  onRejectRequest,
  onConfirmStayHappened,
  onConfirmStayDidNotHappen,
  onToggleOnsitePaid,
  onCancelBooking,
  onLeaveReview,
  hasReview = false,
  onMessage,
}: BookingDetailViewProps) {
  const { locale, t } = useI18n();
  const todayIso = referenceDateIso ?? toISODate(new Date());
  const stage = useMemo(() => computeBookingStage(booking, todayIso), [booking, todayIso]);
  const pill = getStatusPillStyle(booking, stage);
  const PillIcon = pill.Icon;

  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [showNoShowForm, setShowNoShowForm] = useState(false);
  const [noShowReason, setNoShowReason] = useState("");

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

  const createdTime = booking.createdAt ? fmtDateTimeShort(booking.createdAt) : undefined;
  const confirmedTime = findEventTime(booking, [
    "booking_confirmed",
    "booking_auto_confirmed",
    "status_confirmed",
  ]);
  const completedTime =
    booking.hostStayConfirmedAt ??
    findEventTime(booking, ["stay_completed", "host_stay_confirmed"]);

  const steps = [
    {
      index: 1 as const,
      label: t("bookingUi.stage1"),
      sub: createdTime ?? "",
      Icon: Check,
    },
    {
      index: 2 as const,
      label: t("bookingUi.stage2"),
      sub: confirmedTime ? fmtDateTimeShort(confirmedTime) : "",
      Icon: Check,
    },
    {
      index: 3 as const,
      label: t("bookingUi.stage3"),
      sub: `${fmtDate(booking.from)} — ${fmtDate(booking.to)}`,
      Icon: BedDouble,
    },
    {
      index: 4 as const,
      label: t("bookingUi.stage4"),
      sub: stage.stageIndex >= 4 ? fmtDate(booking.to) : "",
      Icon: UserCheck,
    },
    {
      index: 5 as const,
      label: t("bookingUi.stage5"),
      sub: completedTime && booking.status === "completed" ? fmtDateTimeShort(completedTime) : "",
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

  const isHostPendingRequest = viewerRole === "host" && booking.status === "pending";
  const isHostActiveStay =
    viewerRole === "host" &&
    (booking.status === "confirmed" ||
      booking.status === "checked_in" ||
      booking.status === "awaiting_stay_confirmation");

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
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-[28px]">
              {t("bookingUi.bookingNumber", { id: booking.id })}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600">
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
              "inline-flex shrink-0 items-center gap-2 self-start rounded-full border px-3.5 py-1.5 text-xs font-semibold sm:text-sm",
              pill.cls,
            )}
          >
            <PillIcon className="size-4 shrink-0" />
            <span>{t(stage.displayStatusKey)}</span>
          </span>
        </div>

        {/* 5-step horizontal progress bar */}
        <div
          data-testid={`booking-stepper-${booking.id}`}
          className="no-scrollbar mt-6 overflow-x-auto pb-1"
        >
          <div className="grid min-w-[600px] grid-cols-5 gap-2">
            {steps.map((step, idx) => {
              const isCompleted = !stage.isClosedWithoutStay && step.index < stage.stageIndex;
              const isCurrent = !stage.isClosedWithoutStay && step.index === stage.stageIndex;
              const isDoneFinal =
                !stage.isClosedWithoutStay && step.index === 5 && stage.stageIndex === 5;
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
                      "mt-2.5 px-1 text-xs leading-snug",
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
                    <p className="mt-0.5 text-[11px] text-slate-400 tabular-nums">{step.sub}</p>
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
                    className="font-display text-lg font-bold tracking-tight text-slate-950 hover:text-[#1A6EF5]"
                  >
                    {listing.title}
                  </Link>
                ) : (
                  <h3 className="font-display text-lg font-bold tracking-tight text-slate-950">
                    {booking.listingId}
                  </h3>
                )}

                {listing && (
                  <p className="flex items-center gap-1.5 text-sm text-slate-600">
                    <MapPin className="size-4 shrink-0 text-slate-400" />
                    <span className="truncate">
                      {listing.city}
                      {listing.region ? `, ${listing.region}` : ""}
                    </span>
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-sm text-slate-700">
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
                  <p className="text-xs font-medium text-slate-500">{t("bookingUi.totalPrice")}</p>
                  <p className="font-display text-xl font-bold text-slate-950 tabular-nums">
                    {money(booking.total)}
                  </p>
                </div>

                {/* Counterpart quick details */}
                {viewerRole === "host" && traveler && (
                  <div className="text-right text-xs text-slate-600">
                    <p className="font-semibold text-slate-900">
                      {t("bookingUi.guestLabel")}: {traveler.name}
                    </p>
                    {(traveler.phone || traveler.email) && (
                      <p className="mt-0.5 text-slate-500">{traveler.phone || traveler.email}</p>
                    )}
                  </div>
                )}
                {viewerRole === "traveler" && host && (
                  <div className="text-right text-xs text-slate-600">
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
              <h3 className="font-display text-base font-bold text-slate-950">
                {t("bookingUi.importantInfoTitle")}
              </h3>
            </div>
            <ul className="mt-3 space-y-2 pl-5 text-sm leading-relaxed text-slate-700 list-disc">
              <li>{t("bookingUi.importantBullet1")}</li>
              <li>{t("bookingUi.importantBullet2")}</li>
              <li>
                {viewerRole === "traveler"
                  ? "Після завершення проживання власник підтверджує факт проживання, після чого ви зможете залишити відгук."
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

              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {stage.isClosedWithoutStay
                  ? t("bookingUi.commissionZero")
                  : commissionEntry
                    ? commissionEntry.status === "paid"
                      ? t("bookingUi.commissionPaid")
                      : t("bookingUi.commissionAccrued", { date: fmtDate(commissionEntry.dueAt) })
                    : t("bookingUi.commissionPending")}
              </p>

              {commissionEntry && (
                <Link
                  to={settlementsLink}
                  data-testid={`booking-settlements-link-${booking.id}`}
                  className="mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-white px-3.5 py-2.5 text-xs font-semibold text-[#1A6EF5] shadow-2xs ring-1 ring-[#BFDBFE] transition-colors hover:bg-[#DBEAFE]/40"
                >
                  <span>{t("bookingUi.openSettlements")}</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              )}
            </div>
          )}

          {/* Direct payment info card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
            <div className="flex items-center gap-2 text-slate-950">
              <CreditCard className="size-4 shrink-0 text-[#1A6EF5]" />
              <h3 className="font-display text-sm font-bold">{t("bookingUi.directPaymentTitle")}</h3>
            </div>
            <p className="mt-2 text-xs font-medium text-slate-800">{paymentMethodLabel}</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {t("bookingUi.directPaymentHint")}
            </p>

            {booking.hostPaymentStatus === "owner_confirmed" && (
              <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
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
                    className="text-xs font-medium text-[#1A6EF5] hover:underline"
                  >
                    {booking.hostPaymentStatus === "owner_confirmed"
                      ? "Зняти позначку про оплату на місці"
                      : "Позначити оплату отриманою"}
                  </button>
                </div>
              )}
          </div>

          {/* Owner Actions Panel — strictly role-gated & checkout-date-gated */}
          {(isHostPendingRequest || isHostActiveStay) && (
            <div
              data-testid={`booking-owner-actions-${booking.id}`}
              className="rounded-2xl border border-slate-200/90 bg-white p-4"
            >
              <div className="flex items-center gap-2 text-slate-950">
                <Sparkles className="size-4 shrink-0 text-[#1A6EF5]" />
                <h3 className="font-display text-sm font-bold">{t("bookingUi.actionsTitle")}</h3>
              </div>

              {/* Stage 1: Pending booking request */}
              {isHostPendingRequest && (
                <div className="mt-3 space-y-2.5">
                  {onAcceptRequest && (
                    <Button
                      type="button"
                      data-testid={`host-accept-request-${booking.id}`}
                      onClick={() => onAcceptRequest(booking)}
                      className="h-11 w-full rounded-full bg-[#1A6EF5] font-semibold text-white hover:bg-[#155AD0]"
                    >
                      <Check className="size-4" />
                      {t("bookingUi.acceptRequest")}
                    </Button>
                  )}

                  {onRejectRequest && !showRejectForm && (
                    <Button
                      type="button"
                      variant="outline"
                      data-testid={`host-reject-request-${booking.id}`}
                      onClick={() => setShowRejectForm(true)}
                      className="h-11 w-full rounded-full border-slate-300 font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <X className="size-4" />
                      {t("bookingUi.rejectRequest")}
                    </Button>
                  )}

                  {onRejectRequest && showRejectForm && (
                    <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <textarea
                        rows={2}
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder={t("bookingUi.rejectReasonPlaceholder")}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1A6EF5] focus:outline-hidden"
                      />
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          data-testid={`host-confirm-reject-${booking.id}`}
                          onClick={() => {
                            onRejectRequest(booking, rejectReason.trim());
                            setRejectReason("");
                            setShowRejectForm(false);
                          }}
                          className="flex-1 rounded-full"
                        >
                          {t("bookingUi.rejectRequest")}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setShowRejectForm(false);
                            setRejectReason("");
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

              {/* Post-checkout stay outcome buttons: rendered ONLY when today >= check_out */}
              {isHostActiveStay && stage.canOwnerConfirmStay && (
                <div className="mt-3 space-y-2.5">
                  {onConfirmStayHappened && (
                    <Button
                      type="button"
                      data-testid={`host-stay-happened-btn-${booking.id}`}
                      onClick={() => onConfirmStayHappened(booking)}
                      className="h-11 w-full rounded-full bg-[#1A6EF5] font-semibold text-white hover:bg-[#155AD0]"
                    >
                      <Check className="size-4" />
                      {t("bookingUi.stayHappened")}
                    </Button>
                  )}

                  {onConfirmStayDidNotHappen && !showNoShowForm && (
                    <Button
                      type="button"
                      variant="outline"
                      data-testid={`host-stay-not-happened-btn-${booking.id}`}
                      onClick={() => setShowNoShowForm(true)}
                      className="h-11 w-full rounded-full border-[#1A6EF5]/45 font-semibold text-[#1A6EF5] hover:bg-[#EFF6FF] hover:text-[#155AD0]"
                    >
                      <X className="size-4" />
                      {t("bookingUi.stayDidNotHappen")}
                    </Button>
                  )}

                  {onConfirmStayDidNotHappen && showNoShowForm && (
                    <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <label className="block text-xs font-medium text-slate-700">
                        {t("bookingUi.noShowReasonLabel")}
                      </label>
                      <textarea
                        rows={2}
                        data-testid={`host-no-show-reason-${booking.id}`}
                        value={noShowReason}
                        onChange={(e) => setNoShowReason(e.target.value)}
                        placeholder={t("bookingUi.noShowReasonPlaceholder")}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1A6EF5] focus:outline-hidden"
                      />
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          data-testid={`host-confirm-no-show-btn-${booking.id}`}
                          onClick={() => {
                            onConfirmStayDidNotHappen(booking, noShowReason.trim());
                            setNoShowReason("");
                            setShowNoShowForm(false);
                          }}
                          className="flex-1 rounded-full bg-slate-900 text-white hover:bg-slate-800"
                        >
                          {t("bookingUi.confirmNoShow")}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setShowNoShowForm(false);
                            setNoShowReason("");
                          }}
                          className="rounded-full"
                        >
                          {t("common.cancel")}
                        </Button>
                      </div>
                    </div>
                  )}

                  <div className="flex items-start gap-2 rounded-xl bg-[#EFF6FF] px-3 py-2.5 text-xs leading-relaxed text-[#1E40AF]">
                    <Info className="mt-0.5 size-3.5 shrink-0 text-[#1A6EF5]" />
                    <span>{t("bookingUi.onceNote")}</span>
                  </div>
                </div>
              )}

              {/* Before checkout date: buttons hidden, calm explanation */}
              {isHostActiveStay && !stage.canOwnerConfirmStay && (
                <div
                  data-testid={`host-before-checkout-note-${booking.id}`}
                  className="mt-3 flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-600"
                >
                  <Calendar className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
                  <span>{t("bookingUi.beforeCheckoutNote", { date: fmtDate(booking.to) })}</span>
                </div>
              )}
            </div>
          )}

          {/* Traveler passive hint when stay is awaiting owner confirmation */}
          {viewerRole === "traveler" && stage.stageIndex === 4 && !stage.isClosedWithoutStay && (
            <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-900">
              {t("bookingUi.guestWaitingOwner")}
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
            <span className="truncate font-display text-base font-bold text-slate-950">
              {listing?.title ?? booking.listingId}
            </span>
            <span className="shrink-0 font-mono text-xs text-slate-400">{booking.id}</span>
          </div>

          <span
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
              pill.cls,
            )}
          >
            <PillIcon className="size-3.5 shrink-0" />
            {t(stage.displayStatusKey)}
          </span>
        </div>

        <p className="text-xs text-slate-600 tabular-nums">
          {fmtRange(booking.from, booking.to)} · {booking.nights} н. · {booking.guests} г.
          {listing?.city ? ` · ${listing.city}` : ""}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
          <span className="text-slate-500">
            {counterpartName ? `${counterpartRoleLabel ?? ""}: ${counterpartName}` : ""}
            {viewerRole !== "traveler" && commissionEntry && (
              <span className="ml-2 font-medium text-[#1A6EF5]">
                · {t("bookingUi.commissionTitle")}: {money(commissionEntry.commissionAmount)}
              </span>
            )}
          </span>
          <span className="inline-flex items-center gap-1 font-display text-sm font-bold text-slate-950 tabular-nums">
            {money(booking.total)}
            <ArrowRight className="size-3.5 text-slate-400" />
          </span>
        </div>
      </div>
    </button>
  );
}
