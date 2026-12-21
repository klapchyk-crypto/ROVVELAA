import { Home, Search, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { STATUS_LABELS } from "@/modules/shared/catalog";
import { fmtDate } from "@/modules/shared/format";
import type {
  Booking,
  BookingStatus,
  CommissionEntryStatus,
  HostStayConfirmation,
  ListingStatus,
  TravelerStayConfirmation,
} from "@/modules/shared/types";

export function fmtRange(from: string, to: string): string {
  return `${fmtDate(from)} — ${fmtDate(to)}`;
}

export const fieldInputClass =
  "h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-sm text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60";

export const fieldTextareaClass =
  "w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60";

export const fieldSelectClass =
  "h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-sm text-neutral-950 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18";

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
        <h1 className="font-display text-2xl font-semibold tracking-tight text-neutral-950 text-balance sm:text-[28px]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-neutral-600">{subtitle}</p>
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
              <h2 className="font-display text-base font-semibold tracking-tight text-neutral-950">
                {title}
              </h2>
            )}
            {description && <p className="mt-0.5 text-xs text-neutral-600">{description}</p>}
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
          <p className="text-xs font-medium text-neutral-600">{item.label}</p>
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
          {item.note && <p className="mt-1 text-xs text-neutral-600">{item.note}</p>}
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
  return <span className={cn("text-xs font-semibold whitespace-nowrap", cls)}>{label}</span>;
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
      className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] text-neutral-600"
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
              "inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-all",
              active
                ? "bg-white/90 text-neutral-950 shadow-xs"
                : "text-neutral-700 hover:bg-white/45 hover:text-neutral-950",
            )}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span className="tabular-nums text-[11px] text-neutral-500">{opt.count}</span>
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
      <h3 className="mt-4 font-display text-base font-semibold text-neutral-950">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-neutral-600">{description}</p>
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
      <label className="block text-xs font-medium text-neutral-700">{label}</label>
      {children}
      {hint && <p className="text-xs text-neutral-500">{hint}</p>}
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
