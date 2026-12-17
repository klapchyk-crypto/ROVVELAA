import { Search, type LucideIcon, Image as ImageIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";
import { BOOKING_LABELS, COMMISSION_STATUS_LABELS, STATUS_LABELS } from "@/modules/shared/catalog";
import { money, shortMoney } from "@/modules/shared/format";
import { resolveListingPhotoUrl } from "@/modules/shared/photos";
import type {
  BookingStatus,
  CommissionEntryStatus,
  ListingStatus,
  TicketStatus,
} from "@/modules/shared/types";

export const wsInput =
  "h-10 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 outline-hidden transition-colors focus:border-[#0F4C45] focus:ring-2 focus:ring-[#0F4C45]/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400";

export const wsSelect =
  "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-hidden transition-colors focus:border-[#0F4C45] focus:ring-2 focus:ring-[#0F4C45]/15";

export const wsTextarea =
  "w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-hidden transition-colors focus:border-[#0F4C45] focus:ring-2 focus:ring-[#0F4C45]/15";

export function WorkspacePage({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-[1320px] space-y-6 pb-10", className)}>{children}</div>
  );
}

export function PageTitle({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-950 text-balance sm:text-[26px]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-500">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export interface MetricItem {
  label: string;
  value: string | number;
  hint?: string | undefined;
  tone?: "default" | "positive" | "warning" | "danger" | undefined;
}

export function MetricStrip({
  items,
  columns = 4,
}: {
  items: MetricItem[];
  columns?: 2 | 3 | 4 | 5 | 6;
}) {
  const colsClass: Record<number, string> = {
    2: "sm:grid-cols-2",
    3: "sm:grid-cols-3",
    4: "sm:grid-cols-2 lg:grid-cols-4",
    5: "sm:grid-cols-2 lg:grid-cols-5",
    6: "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6",
  };
  return (
    <div
      className={cn(
        "grid divide-y divide-slate-200/80 overflow-hidden rounded-xl border border-slate-200/80 bg-white sm:divide-x sm:divide-y-0",
        colsClass[columns],
      )}
    >
      {items.map((item) => {
        const toneColor =
          item.tone === "positive"
            ? "text-emerald-700"
            : item.tone === "warning"
              ? "text-amber-700"
              : item.tone === "danger"
                ? "text-rose-700"
                : "text-slate-950";
        return (
          <div key={item.label} className="px-5 py-4">
            <p className="text-xs font-medium text-slate-500">{item.label}</p>
            <p
              className={cn(
                "mt-1.5 font-display text-2xl font-semibold tracking-tight tabular-nums",
                toneColor,
              )}
            >
              {item.value}
            </p>
            {item.hint && <p className="mt-1 truncate text-xs text-slate-500">{item.hint}</p>}
          </div>
        );
      })}
    </div>
  );
}

export function Surface({
  title,
  subtitle,
  action,
  children,
  noPadding = false,
  className,
}: {
  title?: string | undefined;
  subtitle?: string | undefined;
  action?: ReactNode;
  children: ReactNode;
  noPadding?: boolean;
  className?: string | undefined;
}) {
  return (
    <section
      className={cn("overflow-hidden rounded-xl border border-slate-200/80 bg-white", className)}
    >
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="min-w-0">
            {title && (
              <h2 className="font-display text-base font-semibold tracking-tight text-slate-950">
                {title}
              </h2>
            )}
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
        </div>
      )}
      <div className={noPadding ? "" : "p-5"}>{children}</div>
    </section>
  );
}

export function SegmentedFilter<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (next: T) => void;
  options: { value: T; label: string; count?: number }[];
}) {
  return (
    <div
      role="tablist"
      className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors",
              active ? "bg-white text-slate-950 shadow-xs" : "text-slate-600 hover:text-slate-950",
            )}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span
                className={cn(
                  "tabular-nums text-[11px]",
                  active ? "text-slate-500" : "text-slate-400",
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder = "Пошук…",
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(wsInput, "h-9 pl-9 text-sm")}
      />
    </div>
  );
}

export function FieldRow({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-medium text-slate-700">{label}</label>
      {children}
      {error ? (
        <p className="text-xs text-rose-600">{error}</p>
      ) : hint ? (
        <p className="text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

export function EmptyView({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      {Icon && (
        <div className="mb-3 grid size-11 place-items-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500">
          <Icon className="size-5" />
        </div>
      )}
      <p className="font-display text-base font-semibold text-slate-900">{title}</p>
      {description && (
        <p className="mt-1 max-w-md text-sm leading-relaxed text-slate-500">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function StatusText({
  tone,
  label,
}: {
  tone: "positive" | "warning" | "danger" | "info" | "neutral";
  label: string;
}) {
  const toneClass: Record<typeof tone, string> = {
    positive: "text-emerald-700",
    warning: "text-amber-700",
    danger: "text-rose-700",
    info: "text-sky-700",
    neutral: "text-slate-500",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center text-xs font-semibold whitespace-nowrap",
        toneClass[tone],
      )}
    >
      {label}
    </span>
  );
}

export function ListingStatusText({ status }: { status: ListingStatus }) {
  const tone: Record<ListingStatus, "positive" | "warning" | "danger" | "info" | "neutral"> = {
    published: "positive",
    approved: "positive",
    pending: "warning",
    moderation: "warning",
    needs_fixes: "warning",
    paused: "neutral",
    draft: "neutral",
    demo: "info",
    archived: "neutral",
    rejected: "danger",
    blocked: "danger",
    deleted: "danger",
  };
  return <StatusText tone={tone[status] ?? "neutral"} label={STATUS_LABELS[status] ?? status} />;
}

export function BookingStatusText({ status }: { status: BookingStatus }) {
  const tone: Record<BookingStatus, "positive" | "warning" | "danger" | "info" | "neutral"> = {
    confirmed: "positive",
    checked_in: "positive",
    completed: "positive",
    pending: "warning",
    awaiting_payment: "warning",
    awaiting_stay_confirmation: "info",
    needs_review: "warning",
    early_checkout: "warning",
    no_show: "danger",
    rejected: "danger",
    cancelled: "neutral",
  };
  return <StatusText tone={tone[status] ?? "neutral"} label={BOOKING_LABELS[status] ?? status} />;
}

export function CommissionStatusText({ status }: { status: CommissionEntryStatus }) {
  const tone: Record<
    CommissionEntryStatus,
    "positive" | "warning" | "danger" | "info" | "neutral"
  > = {
    paid: "positive",
    waived: "neutral",
    cancelled: "neutral",
    unpaid: "warning",
    accrued: "warning",
    partial: "info",
    partially_paid: "info",
    adjusted: "info",
    overdue: "danger",
    disputed: "danger",
  };
  return (
    <StatusText
      tone={tone[status] ?? "neutral"}
      label={COMMISSION_STATUS_LABELS[status] ?? status}
    />
  );
}

export function TicketStatusText({ status }: { status: TicketStatus }) {
  const map: Record<TicketStatus, { label: string; tone: "warning" | "info" | "positive" }> = {
    open: { label: "Відкрито", tone: "warning" },
    in_progress: { label: "У роботі", tone: "info" },
    resolved: { label: "Вирішено", tone: "positive" },
  };
  const cfg = map[status];
  return <StatusText tone={cfg.tone} label={cfg.label} />;
}

export function PhotoFrame({
  src,
  alt,
  className,
}: {
  src?: string | null | undefined;
  alt: string;
  className?: string | undefined;
}) {
  const [failed, setFailed] = useState(false);
  const resolved = src ? resolveListingPhotoUrl(src) : "";
  if (!resolved || failed) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200/70 text-slate-400",
          className,
        )}
      >
        <ImageIcon className="size-5" />
      </div>
    );
  }
  return (
    <img
      src={resolved}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn("object-cover", className)}
    />
  );
}

export function UserAvatar({
  name,
  avatarUrl,
  size = "md",
}: {
  name: string;
  avatarUrl?: string | null | undefined;
  size?: "sm" | "md" | "lg";
}) {
  const [failed, setFailed] = useState(false);
  const initials = (name || "?")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
  const sizeClass =
    size === "sm" ? "size-8 text-xs" : size === "lg" ? "size-12 text-base" : "size-9 text-xs";

  if (avatarUrl && !failed) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={cn("shrink-0 rounded-full object-cover ring-1 ring-slate-200", sizeClass)}
      />
    );
  }
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-[#0F4C45] font-semibold text-white",
        sizeClass,
      )}
    >
      {initials || "R"}
    </span>
  );
}

export function AreaTrendChart({
  data,
  valueFormatter = (v) => money(v),
  color = "#0F4C45",
  height = 240,
}: {
  data: { label: string; value: number; secondary?: number }[];
  valueFormatter?: (v: number) => string;
  color?: string;
  height?: number;
}) {
  if (!data.length) {
    return (
      <EmptyView
        title="Немає даних для графіка"
        description="Дані з'являться після перших операцій."
      />
    );
  }
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="rovvelaAreaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.22} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: "#64748B" }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            width={56}
            tickFormatter={(v) => shortMoney(Number(v))}
            tick={{ fontSize: 11, fill: "#64748B" }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #E2E8F0",
              borderRadius: "8px",
              fontSize: "12px",
            }}
            formatter={(val) => [valueFormatter(Number(val ?? 0)), "Значення"]}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            fill="url(#rovvelaAreaFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryBarChart({
  data,
  valueFormatter = (v) => String(v),
  color = "#0F4C45",
  height = 240,
}: {
  data: { label: string; value: number }[];
  valueFormatter?: (v: number) => string;
  color?: string;
  height?: number;
}) {
  if (!data.length) {
    return <EmptyView title="Немає даних" description="Показники оновляться автоматично." />;
  }
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: "#64748B" }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            width={44}
            tick={{ fontSize: 11, fill: "#64748B" }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #E2E8F0",
              borderRadius: "8px",
              fontSize: "12px",
            }}
            formatter={(val) => [valueFormatter(Number(val ?? 0)), "Кількість"]}
          />
          <Bar dataKey="value" fill={color} radius={[5, 5, 0, 0]} maxBarSize={38} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
