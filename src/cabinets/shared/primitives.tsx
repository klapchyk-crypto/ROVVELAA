import { useRouterState } from "@tanstack/react-router";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  History,
  Home,
  Search,
  type LucideIcon,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { STATUS_LABELS } from "@/modules/shared/catalog";
import { fmtDate } from "@/modules/shared/format";
import type {
  Booking,
  BookingLifecycleEvent,
  BookingStatus,
  CommissionEntryStatus,
  HostCheckInStatus,
  HostStayConfirmation,
  ListingStatus,
  TravelerCheckInStatus,
  TravelerStayConfirmation,
} from "@/modules/shared/types";

export function fmtRange(from: string, to: string): string {
  return `${fmtDate(from)} — ${fmtDate(to)}`;
}

export function fmtDateTimeShort(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16).replace("T", " ");
  const datePart = fmtDate(iso);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${datePart}, ${hh}:${mm}`;
}

/** Reads ?booking=<id> from TanStack Router location (SSR, browser, and memory history safe). */
export function useBookingDeepLinkParam(): string | null {
  const searchStr = useRouterState({
    select: (state) => state.location.searchStr ?? "",
  });
  return useMemo(() => {
    if (!searchStr) return null;
    try {
      const val = new URLSearchParams(searchStr).get("booking")?.trim();
      return val || null;
    } catch {
      return null;
    }
  }, [searchStr]);
}

export const fieldInputClass =
  "h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-base text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60 md:text-sm";

export const fieldTextareaClass =
  "w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 py-2.5 text-base text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60 md:text-sm";

export const fieldSelectClass =
  "h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-base text-neutral-950 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 md:text-sm";

/** Clean page header with optional right-aligned actions. */
export function CabinetHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-neutral-900/[0.08] pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-[26px] leading-tight font-semibold tracking-tight text-neutral-950 text-balance sm:text-[28px]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-neutral-600 md:text-sm">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Translucent Glassmorphism section surface with subtle luminous border (no nested cards). */
export function Panel({
  title,
  description,
  action,
  noPadding,
  className,
  children,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  noPadding?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "glass-card overflow-hidden rounded-2xl transition-shadow duration-200",
        className,
      )}
    >
      {(title || description || action) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-900/[0.07] px-5 py-4">
          <div className="min-w-0">
            {title && (
              <h2 className="font-display text-[20px] leading-snug font-semibold tracking-tight text-neutral-950 md:text-base">
                {title}
              </h2>
            )}
            {description && <p className="mt-0.5 text-sm text-neutral-600 md:text-xs">{description}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className={noPadding ? "" : "p-5"}>{children}</div>
    </section>
  );
}

/** Translucent metric strip separated by hairline dividers. */
export interface MetricCell {
  label: string;
  value: string | number;
  note?: string;
  tone?: "default" | "positive" | "warning" | "danger";
}

export function KpiRow({ items, columns = 4 }: { items: MetricCell[]; columns?: 2 | 3 | 4 }) {
  const colsClass =
    columns === 2
      ? "grid-cols-1 sm:grid-cols-2"
      : columns === 3
        ? "grid-cols-1 sm:grid-cols-3"
        : "grid-cols-2 lg:grid-cols-4";
  return (
    <div
      className={cn(
        "glass-card grid divide-y divide-neutral-900/[0.07] overflow-hidden rounded-2xl sm:divide-x sm:divide-y-0",
        colsClass,
      )}
    >
      {items.map((item) => (
        <div key={item.label} className="px-4 py-4 sm:px-5">
          <p className="text-[13.5px] font-medium text-neutral-600 md:text-xs">{item.label}</p>
          <p
            className={cn(
              "mt-1.5 font-display text-2xl font-semibold tracking-tight tabular-nums",
              item.tone === "positive"
                ? "text-emerald-700"
                : item.tone === "warning"
                  ? "text-amber-700"
                  : item.tone === "danger"
                    ? "text-red-700"
                    : "text-neutral-950",
            )}
          >
            {item.value}
          </p>
          {item.note && <p className="mt-1 text-[13px] text-neutral-600 md:text-xs">{item.note}</p>}
        </div>
      ))}
    </div>
  );
}

/** Zero-pill semantic status text label (explicit text + restrained color). */
export function StatusLabel({
  tone = "neutral",
  label,
}: {
  tone?: "neutral" | "positive" | "warning" | "danger" | "info";
  label: string;
}) {
  const cls =
    tone === "positive"
      ? "text-emerald-700"
      : tone === "warning"
        ? "text-amber-700"
        : tone === "danger"
          ? "text-red-700"
          : tone === "info"
            ? "text-sky-700"
            : "text-neutral-600";
  return <span className={cn("text-[13.5px] font-semibold whitespace-nowrap md:text-xs", cls)}>{label}</span>;
}

export function BookingStatusLabel({ status }: { status: BookingStatus }) {
  const { t } = useI18n();
  const tone: "neutral" | "positive" | "warning" | "danger" | "info" =
    status === "completed" || status === "confirmed" || status === "checked_in"
      ? "positive"
      : status === "pending" ||
          status === "awaiting_payment" ||
          status === "awaiting_stay_confirmation"
        ? "warning"
        : status === "needs_review" || status === "rejected" || status === "no_show"
          ? "danger"
          : "neutral";
  const key = `status.${status}` as TranslationKey;
  return <StatusLabel tone={tone} label={t(key)} />;
}

export function BookingStayPaymentSummary({
  booking,
  viewerRole = "traveler",
}: {
  booking: Booking;
  viewerRole?: "traveler" | "host" | "admin";
}) {
  const { t } = useI18n();
  const isClosedWithoutStay =
    booking.status === "cancelled" ||
    booking.status === "rejected" ||
    booking.status === "no_show";

  const paymentKey: TranslationKey = isClosedWithoutStay
    ? booking.hostPaymentStatus === "disputed"
      ? "booking.payment.disputed"
      : booking.hostPaymentStatus === "owner_confirmed"
        ? "booking.payment.owner_confirmed"
        : "booking.payment.notRequired"
    : booking.status === "completed" || booking.hostPaymentStatus === "owner_confirmed"
      ? "booking.payment.owner_confirmed"
      : booking.hostPaymentStatus === "disputed"
        ? "booking.payment.disputed"
        : booking.hostPaymentStatus === "unconfirmed"
          ? "booking.payment.unconfirmed"
          : "booking.payment.awaiting_onsite";

  const paymentTone =
    paymentKey === "booking.payment.owner_confirmed"
      ? "border-emerald-200/80 bg-emerald-50 text-emerald-800"
      : paymentKey === "booking.payment.disputed"
        ? "border-red-200/80 bg-red-50 text-red-800"
        : paymentKey === "booking.payment.notRequired"
          ? "border-neutral-200/70 bg-neutral-100 text-neutral-600"
          : "border-amber-200/80 bg-amber-50/90 text-amber-800";

  const guestConf = booking.travelerStayConfirmation ?? "pending";
  const hostConf = booking.hostStayConfirmation ?? "pending";
  const guestConfKey = `booking.stay.${guestConf}` as TranslationKey;
  const hostConfKey = `booking.stay.${hostConf}` as TranslationKey;

  const guestLabel =
    viewerRole === "traveler"
      ? `${t("booking.stay.guestLabel")} (${t("booking.stay.youLabel")})`
      : t("booking.stay.guestLabel");
  const hostLabel =
    viewerRole === "host"
      ? `${t("booking.stay.hostLabel")} (${t("booking.stay.youLabel")})`
      : t("booking.stay.hostLabel");

  const confTextTone = (val: HostStayConfirmation | TravelerStayConfirmation) =>
    val === "confirmed"
      ? "text-emerald-800"
      : val === "issue" || val === "no_show" || val === "early_checkout"
        ? "text-red-700"
        : "text-neutral-800";

  return (
    <div
      data-testid={`booking-stay-payment-summary-${booking.id}`}
      className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[13px] text-neutral-600 md:text-[11px]"
    >
      <span className={cn("rounded-md border px-2 py-0.5", paymentTone)}>
        {t("booking.payment.label")}:{" "}
        <strong className="font-semibold">{t(paymentKey)}</strong>
      </span>
      <span className="rounded-md border border-neutral-200/70 bg-neutral-50/90 px-2 py-0.5">
        {guestLabel}:{" "}
        <strong className={cn("font-semibold", confTextTone(guestConf))}>
          {t(guestConfKey)}
        </strong>
      </span>
      <span className="rounded-md border border-neutral-200/70 bg-neutral-50/90 px-2 py-0.5">
        {hostLabel}:{" "}
        <strong className={cn("font-semibold", confTextTone(hostConf))}>
          {t(hostConfKey)}
        </strong>
      </span>
    </div>
  );
}

function checkInLabel(status: HostCheckInStatus | TravelerCheckInStatus): string {
  if (status === "confirmed") return "Підтверджено";
  if (status === "no_show") return "Незаїзд";
  if (status === "issue") return "Проблема";
  return "Очікує";
}

function checkInTone(status: HostCheckInStatus | TravelerCheckInStatus): string {
  if (status === "confirmed") return "text-emerald-800";
  if (status === "no_show" || status === "issue") return "text-red-700";
  return "text-neutral-700";
}

/** Dual-side check-in confirmation status row (host + guest + mutual check-in milestone). */
export function BookingCheckInAndStayBadges({
  booking,
  viewerRole = "traveler",
}: {
  booking: Booking;
  viewerRole?: "traveler" | "host" | "admin";
}) {
  const hostCi: HostCheckInStatus = booking.hostCheckInStatus ?? "pending";
  const guestCi: TravelerCheckInStatus = booking.travelerCheckInStatus ?? "pending";
  const isMutual = Boolean(
    booking.mutualCheckInConfirmedAt || (hostCi === "confirmed" && guestCi === "confirmed"),
  );
  const isPartial =
    !isMutual &&
    ((hostCi === "confirmed" && guestCi === "pending") ||
      (guestCi === "confirmed" && hostCi === "pending"));

  if (booking.status === "pending" || booking.status === "rejected" || booking.status === "cancelled") {
    return null;
  }

  return (
    <div
      data-testid={`booking-checkin-badges-${booking.id}`}
      className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[13px] text-neutral-600 md:text-[11px]"
    >
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-md border px-2 py-0.5",
          hostCi === "confirmed"
            ? "border-emerald-200/80 bg-emerald-50/80"
            : hostCi === "no_show" || hostCi === "issue"
              ? "border-red-200/80 bg-red-50/80"
              : "border-neutral-200/70 bg-neutral-50/90",
        )}
      >
        Заселення · {viewerRole === "host" ? "Власник (ви)" : "Власник"}:{" "}
        <strong className={cn("font-semibold", checkInTone(hostCi))}>
          {checkInLabel(hostCi)}
        </strong>
      </span>
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-md border px-2 py-0.5",
          guestCi === "confirmed"
            ? "border-emerald-200/80 bg-emerald-50/80"
            : guestCi === "issue"
              ? "border-red-200/80 bg-red-50/80"
              : "border-neutral-200/70 bg-neutral-50/90",
        )}
      >
        Заселення · {viewerRole === "traveler" ? "Гість (ви)" : "Гість"}:{" "}
        <strong className={cn("font-semibold", checkInTone(guestCi))}>
          {checkInLabel(guestCi)}
        </strong>
      </span>
      {isMutual && (
        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-300/80 bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800">
          <CheckCircle2 className="size-3" /> Взаємне заселення зафіксовано
        </span>
      )}
      {isPartial && (
        <span className="inline-flex items-center gap-1 rounded-md border border-amber-200/90 bg-amber-50/90 px-2 py-0.5 font-medium text-amber-800">
          <Clock className="size-3" /> Очікує підтвердження другої сторони
        </span>
      )}
    </div>
  );
}

const ACTOR_LABELS_BY_LOCALE: Record<"uk" | "ru" | "en", Record<BookingLifecycleEvent["actorRole"], string>> = {
  uk: { traveler: "Гість", host: "Власник", admin: "Адміністратор", system: "Система" },
  ru: { traveler: "Гость", host: "Владелец", admin: "Администратор", system: "Система" },
  en: { traveler: "Guest", host: "Owner", admin: "Administrator", system: "System" },
};

const EVENT_LABELS_BY_LOCALE: Record<"uk" | "ru" | "en", Record<string, string>> = {
  uk: {
    booking_created: "Створено заявку на бронювання",
    booking_requested: "Створено заявку на бронювання",
    booking_auto_confirmed: "Бронювання підтверджено",
    booking_confirmed: "Бронювання підтверджено власником",
    status_confirmed: "Бронювання підтверджено власником",
    booking_rejected: "Заявку відхилено власником",
    status_rejected: "Заявку відхилено власником",
    booking_cancelled: "Бронювання скасовано",
    status_cancelled: "Бронювання скасовано",
    stay_confirmation_requested: "Очікується підтвердження власника після виїзду",
    host_stay_confirmed: "Власник підтвердив, що проживання відбулося",
    stay_completed: "Проживання завершено",
    booking_no_show: "Проживання не відбулося",
    commission_accrued: "Нараховано комісію ROVVELA",
    host_checkin_confirmed: "Власник підтвердив заселення",
    traveler_checkin_confirmed: "Гість підтвердив заселення",
    mutual_checkin_confirmed: "Заселення підтверджено",
    traveler_stay_confirmed: "Гість підтвердив проживання",
    stay_early_checkout: "Зафіксовано достроковий виїзд",
    stay_needs_review: "Передано на перевірку адміністратору",
    dispute_opened: "Зафіксовано звернення щодо бронювання",
    dispute_resolved: "Рішення адміністратора",
  },
  ru: {
    booking_created: "Создана заявка на бронирование",
    booking_requested: "Создана заявка на бронирование",
    booking_auto_confirmed: "Бронирование подтверждено",
    booking_confirmed: "Бронирование подтверждено владельцем",
    status_confirmed: "Бронирование подтверждено владельцем",
    booking_rejected: "Заявка отклонена владельцем",
    status_rejected: "Заявка отклонена владельцем",
    booking_cancelled: "Бронирование отменено",
    status_cancelled: "Бронирование отменено",
    stay_confirmation_requested: "Ожидает подтверждения владельца после выезда",
    host_stay_confirmed: "Владелец подтвердил, что проживание состоялось",
    stay_completed: "Проживание завершено",
    booking_no_show: "Проживание не состоялось",
    commission_accrued: "Начислена комиссия ROVVELA",
    host_checkin_confirmed: "Владелец подтвердил заселение",
    traveler_checkin_confirmed: "Гость подтвердил заселение",
    mutual_checkin_confirmed: "Заселение подтверждено",
    traveler_stay_confirmed: "Гость подтвердил проживание",
    stay_early_checkout: "Зафиксирован ранний выезд",
    stay_needs_review: "Передано на проверку администратору",
    dispute_opened: "Зафиксировано обращение по бронированию",
    dispute_resolved: "Решение администратора",
  },
  en: {
    booking_created: "Booking request created",
    booking_requested: "Booking request created",
    booking_auto_confirmed: "Booking confirmed",
    booking_confirmed: "Booking confirmed by owner",
    status_confirmed: "Booking confirmed by owner",
    booking_rejected: "Request declined by owner",
    status_rejected: "Request declined by owner",
    booking_cancelled: "Booking cancelled",
    status_cancelled: "Booking cancelled",
    stay_confirmation_requested: "Awaiting owner confirmation after checkout",
    host_stay_confirmed: "Owner confirmed the stay took place",
    stay_completed: "Stay completed",
    booking_no_show: "Stay did not take place",
    commission_accrued: "ROVVELA commission accrued",
    host_checkin_confirmed: "Owner confirmed check-in",
    traveler_checkin_confirmed: "Guest confirmed check-in",
    mutual_checkin_confirmed: "Check-in confirmed",
    traveler_stay_confirmed: "Guest confirmed stay",
    stay_early_checkout: "Early checkout recorded",
    stay_needs_review: "Sent for admin review",
    dispute_opened: "Booking report recorded",
    dispute_resolved: "Administrator decision",
  },
};

function synthesizeLegacyEvents(booking: Booking): BookingLifecycleEvent[] {
  const list: BookingLifecycleEvent[] = [];
  if (booking.createdAt) {
    list.push({
      id: `${booking.id}-created`,
      type: "booking_requested",
      actorRole: "traveler",
      at: booking.createdAt,
    });
  }
  if (booking.hostStayConfirmedAt) {
    list.push({
      id: `${booking.id}-host-stay`,
      type: booking.status === "no_show" ? "booking_no_show" : "host_stay_confirmed",
      actorRole: "host",
      at: booking.hostStayConfirmedAt,
      ...(booking.hostStayNote ? { note: booking.hostStayNote } : {}),
    });
  }
  if (booking.disputeResolvedAt) {
    list.push({
      id: `${booking.id}-dispute-resolved`,
      type: "dispute_resolved",
      actorRole: "admin",
      at: booking.disputeResolvedAt,
      ...(booking.disputeResolution ? { note: booking.disputeResolution } : {}),
    });
  }
  return list.sort((a, b) => a.at.localeCompare(b.at));
}

/** Collapsible chronological lifecycle event timeline for a booking. */
export function BookingLifecycleTimeline({
  booking,
  defaultOpen = false,
}: {
  booking: Booking;
  defaultOpen?: boolean;
}) {
  const { locale, t } = useI18n();
  const [open, setOpen] = useState(defaultOpen);
  const events = useMemo(() => {
    const raw =
      booking.lifecycleEvents && booking.lifecycleEvents.length > 0
        ? booking.lifecycleEvents
        : synthesizeLegacyEvents(booking);
    return [...raw].sort((a, b) => a.at.localeCompare(b.at));
  }, [booking]);

  if (events.length === 0) return null;

  const actorLabels = ACTOR_LABELS_BY_LOCALE[locale] ?? ACTOR_LABELS_BY_LOCALE.uk;
  const eventLabels = EVENT_LABELS_BY_LOCALE[locale] ?? EVENT_LABELS_BY_LOCALE.uk;

  return (
    <div
      data-testid={`booking-timeline-${booking.id}`}
      className="rounded-xl border border-neutral-200/80 bg-neutral-50/70"
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-sm font-medium text-neutral-700 hover:text-neutral-950 md:min-h-[42px] md:text-xs"
      >
        <span className="inline-flex items-center gap-2">
          <History className="size-4 text-[#1A6EF5] md:size-3.5" />
          {t("bookingUi.historyTitle", { count: events.length })}
        </span>
        {open ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
      </button>

      {open && (
        <ol className="space-y-2.5 border-t border-neutral-200/75 px-3.5 py-3 text-sm md:text-xs">
          {events.map((ev) => (
            <li key={ev.id} className="flex items-start gap-2.5">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[#1A6EF5] md:mt-1.5" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="font-semibold text-neutral-900">
                    {eventLabels[ev.type] ?? ev.type}
                  </span>
                  <span className="text-[13px] text-neutral-500 md:text-[11px]">
                    {actorLabels[ev.actorRole] ?? ev.actorRole}
                  </span>
                  <span className="text-[13px] text-neutral-400 tabular-nums md:text-[11px]">
                    {fmtDateTimeShort(ev.at)}
                  </span>
                </div>
                {ev.note && (
                  <p className="mt-0.5 text-[13px] leading-relaxed text-neutral-600 md:text-[11px]">{ev.note}</p>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}


export function ListingStatusLabel({ status }: { status: ListingStatus }) {
  const tone: "neutral" | "positive" | "warning" | "danger" | "info" =
    status === "published"
      ? "positive"
      : status === "pending" || status === "moderation" || status === "needs_fixes"
        ? "warning"
        : status === "rejected" || status === "blocked" || status === "deleted"
          ? "danger"
          : "neutral";
  return <StatusLabel tone={tone} label={STATUS_LABELS[status] ?? status} />;
}

export function CommissionStatusLabel({ status }: { status: CommissionEntryStatus }) {
  const { t } = useI18n();
  const tone: "neutral" | "positive" | "warning" | "danger" | "info" =
    status === "paid" || status === "waived"
      ? "positive"
      : status === "overdue" || status === "disputed"
        ? "danger"
        : "warning";
  const key = `commission.${status}` as TranslationKey;
  return <StatusLabel tone={tone} label={t(key)} />;
}

/** Interactive frosted-glass segmented filter buttons (single-line, touch-friendly). */
export function FilterTabs<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (next: T) => void;
  options: { value: T; label: string; count?: number }[];
}) {
  return (
    <div className="no-scrollbar glass-soft inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl p-1">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-all md:min-h-[36px] md:text-xs",
              active
                ? "bg-white/90 text-neutral-950 shadow-xs"
                : "text-neutral-700 hover:bg-white/45 hover:text-neutral-950",
            )}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span className="tabular-nums text-[13px] text-neutral-500 md:text-[11px]">{opt.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Compact inline frosted search box. */
export function SearchBox({
  value,
  onChange,
  placeholder = "Пошук…",
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-neutral-500" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(fieldInputClass, "pl-10")}
      />
    </div>
  );
}

/** Clean empty state placeholder with action slot. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="glass-soft grid size-12 place-items-center rounded-2xl text-[#0F4C45]">
        <Icon className="size-5" />
      </div>
      <h3 className="mt-4 font-display text-lg font-semibold text-neutral-950 md:text-base">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-md text-[15px] leading-relaxed text-neutral-600 md:text-sm">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Form field wrapper with label and optional hint. */
export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-neutral-700 md:text-xs">{label}</label>
      {children}
      {hint && <p className="text-[13px] text-neutral-500 md:text-xs">{hint}</p>}
    </div>
  );
}

/** Resilient property photo box with styled fallback (Zero-Broken-Image Policy). */
export function PhotoBox({
  src,
  alt,
  className,
}: {
  src?: string | undefined;
  alt: string;
  className?: string | undefined;
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div
        className={cn(
          "grid place-items-center bg-neutral-100 text-neutral-400",
          className,
        )}
      >
        <Home className="size-5" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn("object-cover", className)}
    />
  );
}

/** Initials/photo avatar without decorative dots. */
export function UserAvatar({
  name,
  avatarUrl,
  size = "md",
}: {
  name: string;
  avatarUrl?: string | undefined;
  size?: "sm" | "md" | "lg";
}) {
  const [failed, setFailed] = useState(false);
  const dim =
    size === "sm"
      ? "size-8 text-xs"
      : size === "lg"
        ? "size-14 text-lg"
        : "size-10 text-sm";
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "R";

  if (avatarUrl && !failed) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={cn("shrink-0 rounded-full border border-neutral-200 object-cover", dim)}
      />
    );
  }
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-[#0F4C45] font-display font-semibold text-white",
        dim,
      )}
    >
      {initials}
    </span>
  );
}

/** Reusable confirmation dialog with optional mandatory/optional reason field. */
export interface ConfirmRequest {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  reasonLabel?: string;
  reasonRequired?: boolean;
  onConfirm: (reason: string) => void;
}

export function ConfirmModal({
  request,
  onClose,
}: {
  request: ConfirmRequest | null;
  onClose: () => void;
}) {
  const [reason, setReason] = useState("");
  const canConfirm = !request?.reasonRequired || reason.trim().length >= 3;

  return (
    <Dialog
      open={Boolean(request)}
      onOpenChange={(open) => {
        if (!open) {
          setReason("");
          onClose();
        }
      }}
    >
      <DialogContent className="max-w-md">
        <DialogTitle>{request?.title}</DialogTitle>
        <DialogDescription>{request?.description}</DialogDescription>
        {request?.reasonLabel && (
          <div className="mt-3">
            <Field label={request.reasonLabel}>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Вкажіть коментар або причину…"
                className={fieldTextareaClass}
              />
            </Field>
          </div>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setReason("");
              onClose();
            }}
          >
            Скасувати
          </Button>
          <Button
            type="button"
            variant={request?.destructive ? "destructive" : "default"}
            className={
              request?.destructive ? "" : "bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
            }
            disabled={!canConfirm}
            onClick={() => {
              const fn = request?.onConfirm;
              const val = reason.trim();
              setReason("");
              onClose();
              fn?.(val);
            }}
          >
            {request?.confirmLabel ?? "Підтвердити"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
