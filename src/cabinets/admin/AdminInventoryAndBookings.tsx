import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  BellRing,
  Building2,
  Check,
  ChevronRight,
  ExternalLink,
  EyeOff,
  Percent,
  RotateCcw,
  Scale,
  ShieldCheck,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  BookingCheckInAndStayBadges,
  BookingLifecycleTimeline,
  BookingStatusLabel,
  BookingStayPaymentSummary,
  CommissionStatusLabel,
  fmtDateTimeShort,
  fmtRange,
  ListingStatusLabel,
  useBookingDeepLinkParam,
} from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { money } from "@/modules/shared/format";
import { resolveEffectiveCommissionPct } from "@/modules/shared/pricing";
import { isListingDeleted } from "@/modules/shared/rules";
import type { CommissionEntry } from "@/modules/shared/types";
import {
  adminDeleteBooking,
  deleteListing,
  moderate,
  resolveBookingDispute,
  runStayAndCommissionAutomation,
  setBookingStatus,
  updateListingCommissionOverride,
  useApp,
} from "@/modules/shared/store";

type ListingTab = "all" | "pending" | "published" | "hidden" | "rejected";

function AdminListingsConsole({
  heading,
  initialTab,
}: {
  heading: string;
  initialTab: ListingTab;
}) {
  const app = useApp();
  const [tab, setTab] = useState<ListingTab>(initialTab);
  const [query, setQuery] = useState("");
  const [actionTarget, setActionTarget] = useState<{
    id: string;
    mode: "reject" | "fixes";
  } | null>(null);
  const [actionNote, setActionNote] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Per-listing individual commission override
  const [editingRateId, setEditingRateId] = useState<string | null>(null);
  const [rateInput, setRateInput] = useState("");
  const [rateReason, setRateReason] = useState("");

  const allListings = useMemo(
    () => app.listings.filter((l) => !isListingDeleted(l)),
    [app.listings],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allListings.filter((l) => {
      if (tab === "pending" && l.status !== "pending" && l.status !== "moderation") return false;
      if (tab === "published" && l.status !== "published") return false;
      if (tab === "hidden" && l.status !== "paused" && l.status !== "archived") return false;
      if (tab === "rejected" && l.status !== "rejected" && l.status !== "needs_fixes") return false;
      if (q && !`${l.title} ${l.city} ${l.id}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allListings, tab, query]);

  const handleModerate = (
    id: string,
    decision: "approve" | "reject" | "pause" | "restore" | "fixes",
    note: string,
  ) => {
    try {
      moderate(id, decision, note);
      setActionTarget(null);
      setActionNote("");
      toast.success(
        decision === "approve"
          ? "Об'єкт схвалено та опубліковано"
          : decision === "restore"
            ? "Об'єкт відновлено в каталозі"
            : decision === "pause"
              ? "Об'єкт приховано"
              : decision === "fixes"
                ? "Надіслано на доопрацювання власнику"
                : "Об'єкт відхилено",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося виконати дію");
    }
  };

  const handleSaveListingRate = (id: string, title: string) => {
    const trimmed = rateInput.trim();
    const pct = trimmed === "" ? null : Number(trimmed);
    if (pct !== null && (!Number.isFinite(pct) || pct < 0 || pct > 50)) {
      toast.error("Вкажіть ставку від 0% до 50% або залиште порожнім");
      return;
    }
    try {
      updateListingCommissionOverride(id, pct, rateReason.trim());
      setEditingRateId(null);
      setRateInput("");
      setRateReason("");
      toast.success(
        pct === null
          ? `Для «${title}» скинуто індивідуальну ставку`
          : `Для «${title}» встановлено комісію ${pct}% (для майбутніх бронювань)`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося зберегти комісію об'єкта");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteListing(id);
      setConfirmDeleteId(null);
      toast.success("Об'єкт видалено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося видалити об'єкт");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
          {heading}
        </h1>
        <p className="mt-1 text-sm text-slate-600 tabular-nums">
          Усього в каталозі: {allListings.length} · На модерації:{" "}
          {allListings.filter((l) => l.status === "pending" || l.status === "moderation").length}
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex flex-wrap rounded-xl border border-slate-200/80 bg-white/80 p-1">
          {(
            [
              { id: "all", label: "Усі" },
              { id: "pending", label: "На модерації" },
              { id: "published", label: "Опубліковані" },
              { id: "hidden", label: "Приховані" },
              { id: "rejected", label: "Відхилені / правки" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "min-h-[36px] rounded-lg px-3.5 text-sm font-medium transition-colors",
                tab === t.id ? "bg-slate-950 text-white" : "text-slate-600 hover:text-slate-950",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Пошук за назвою або містом…"
          className="h-10 rounded-xl bg-white sm:w-64"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="glass-sheet rounded-3xl p-10 text-center">
          <Building2 className="mx-auto size-10 text-slate-400" />
          <h2 className="mt-4 font-display text-lg font-semibold text-slate-950">
            Поки що немає об&apos;єктів
          </h2>
          <p className="mt-1 text-sm text-slate-600">У цьому фільтрі зараз порожньо.</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200/70 overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs">
          {filtered.map((l) => {
            const host = app.users.find(
              (u) => u.id === l.hostId || (l.hostUid && u.uid === l.hostUid),
            );
            const effPct = resolveEffectiveCommissionPct(app.settings, l, host);
            const hasListingOverride = typeof l.commissionOverridePct === "number";
            const rateSource = hasListingOverride
              ? "об'єкт"
              : typeof host?.commissionOverridePct === "number"
                ? "власник"
                : typeof app.settings.categoryCommissions?.[l.category] === "number"
                  ? "категорія"
                  : "глоб.";

            return (
              <div key={l.id} className="space-y-3 p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 gap-4">
                    <div className="h-18 w-22 shrink-0 overflow-hidden rounded-2xl bg-slate-200">
                      {l.photos?.[0] && (
                        <img
                          src={l.photos[0]}
                          alt={l.title}
                          referrerPolicy="no-referrer"
                          className="size-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs text-slate-500">
                        <ListingStatusLabel status={l.status} /> · {l.city} ·{" "}
                        {host?.name ?? "Власник"}
                      </p>
                      <h3 className="truncate font-display text-base font-semibold text-slate-950">
                        {l.title}
                      </h3>
                      <p className="text-sm font-semibold text-slate-950 tabular-nums">
                        {money(l.price)} / ніч · до {l.guests} гост. ·{" "}
                        <span
                          className={cn(
                            "text-xs font-semibold",
                            hasListingOverride ? "text-[#0F4C45]" : "text-slate-600",
                          )}
                        >
                          Комісія {effPct}% ({rateSource})
                        </span>
                      </p>
                      {l.moderationNote && (
                        <p className="text-xs text-amber-800">Примітка: {l.moderationNote}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                    {l.status !== "published" && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          handleModerate(
                            l.id,
                            l.status === "paused" || l.status === "archived"
                              ? "restore"
                              : "approve",
                            "Схвалено адміністратором",
                          )
                        }
                        className="h-9 rounded-xl bg-[#0F4C45] px-3.5 text-white hover:bg-[#0B3B35]"
                      >
                        <Check className="size-4" />{" "}
                        {l.status === "paused" || l.status === "archived"
                          ? "Відновити"
                          : "Схвалити"}
                      </Button>
                    )}

                    {l.status === "published" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleModerate(l.id, "pause", "Приховано адміністратором")}
                        className="h-9 rounded-xl bg-white"
                      >
                        <EyeOff className="size-4" /> Приховати
                      </Button>
                    )}

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setActionTarget(null);
                        if (editingRateId === l.id) {
                          setEditingRateId(null);
                        } else {
                          setEditingRateId(l.id);
                          setRateInput(
                            hasListingOverride ? String(l.commissionOverridePct) : String(effPct),
                          );
                          setRateReason("");
                        }
                      }}
                      className="h-9 rounded-xl bg-white"
                    >
                      <Percent className="size-3.5" /> {effPct}%
                    </Button>

                    {(l.status === "pending" || l.status === "moderation") && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingRateId(null);
                          setActionTarget({ id: l.id, mode: "fixes" });
                          setActionNote("");
                        }}
                        className="h-9 rounded-xl bg-white"
                      >
                        <Wrench className="size-3.5" /> Правки
                      </Button>
                    )}

                    {l.status !== "rejected" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingRateId(null);
                          setActionTarget({ id: l.id, mode: "reject" });
                          setActionNote("");
                        }}
                        className="h-9 rounded-xl border-red-200 text-red-700 hover:bg-red-50"
                      >
                        <X className="size-4" /> Відхилити
                      </Button>
                    )}

                    <Button asChild size="sm" variant="ghost" className="h-9 rounded-xl">
                      <Link to="/listing/$id" params={{ id: l.id }}>
                        <ExternalLink className="size-4" />
                      </Link>
                    </Button>

                    {confirmDeleteId === l.id ? (
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => void handleDelete(l.id)}
                          className="h-9 rounded-xl"
                        >
                          Видалити
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setConfirmDeleteId(null)}
                          className="h-9 rounded-xl"
                        >
                          Ні
                        </Button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setConfirmDeleteId(l.id)}
                        className="h-9 rounded-xl text-red-700 hover:bg-red-50"
                        aria-label="Видалити об'єкт"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Per-Listing Commission Override Inline Editor */}
                {editingRateId === l.id && (
                  <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50/90 p-3.5 sm:flex-row sm:items-center">
                    <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
                      Комісія об&apos;єкта (%):
                    </span>
                    <Input
                      type="number"
                      min={0}
                      max={50}
                      step={0.5}
                      value={rateInput}
                      onChange={(e) => setRateInput(e.target.value)}
                      className="h-9 w-24 rounded-lg bg-white tabular-nums"
                    />
                    <Input
                      value={rateReason}
                      onChange={(e) => setRateReason(e.target.value)}
                      placeholder="Причина (напр.: Партнерський об'єкт)"
                      className="h-9 flex-1 rounded-lg bg-white"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleSaveListingRate(l.id, l.title)}
                        className="h-9 rounded-lg bg-[#0F4C45] text-white"
                      >
                        Зберегти
                      </Button>
                      {hasListingOverride && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            updateListingCommissionOverride(l.id, null, "Скинуто до спадкової ставки");
                            setEditingRateId(null);
                            toast.success("Індивідуальну ставку об'єкта скинуто");
                          }}
                          className="h-9 rounded-lg bg-white"
                        >
                          <RotateCcw className="size-3.5" /> Скинути
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingRateId(null)}
                        className="h-9 rounded-lg"
                      >
                        Ні
                      </Button>
                    </div>
                  </div>
                )}

                {/* Moderation Reject / Fixes Reason Panel */}
                {actionTarget?.id === l.id && (
                  <div className="flex flex-col gap-2 rounded-2xl bg-red-50/70 p-3 sm:flex-row">
                    <Input
                      value={actionNote}
                      onChange={(e) => setActionNote(e.target.value)}
                      placeholder={
                        actionTarget.mode === "fixes"
                          ? "Що саме власнику потрібно виправити…"
                          : "Причина відхилення…"
                      }
                      className="h-10 rounded-xl bg-white"
                    />
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant={actionTarget.mode === "reject" ? "destructive" : "default"}
                        onClick={() =>
                          handleModerate(
                            l.id,
                            actionTarget.mode,
                            actionNote.trim() ||
                              (actionTarget.mode === "fixes"
                                ? "Додайте детальніший опис і фото"
                                : "Не відповідає правилам платформи"),
                          )
                        }
                        className="h-10 rounded-xl"
                      >
                        {actionTarget.mode === "fixes" ? "Надіслати правки" : "Відхилити"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setActionTarget(null)}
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
    </div>
  );
}

export function AdminListingsPage() {
  return <AdminListingsConsole heading="Об'єкти розміщення" initialTab="all" />;
}
export function AdminModerationPage() {
  return <AdminListingsConsole heading="Модерація об'єктів" initialTab="pending" />;
}

function shortSideMark(val: string | undefined): { label: string; cls: string } {
  if (val === "confirmed") return { label: "✓ Так", cls: "text-emerald-700 font-semibold" };
  if (val === "no_show") return { label: "Незаїзд", cls: "text-red-700 font-semibold" };
  if (val === "issue") return { label: "Проблема", cls: "text-red-700 font-semibold" };
  if (val === "early_checkout") return { label: "Дострок.", cls: "text-amber-800 font-semibold" };
  return { label: "⏳ Очікує", cls: "text-slate-500" };
}

export function AdminBookingsPage() {
  const app = useApp();
  const deepLinkBookingId = useBookingDeepLinkParam();
  const [filter, setFilter] = useState<
    "all" | "pending" | "active" | "completed" | "dispute" | "cancelled"
  >("all");
  const [checkInFilter, setCheckInFilter] = useState<"all" | "mutual" | "partial" | "none">("all");
  const [commissionFilter, setCommissionFilter] = useState<"all" | "unpaid" | "paid" | "none">(
    "all",
  );
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Admin dispute resolution state
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [resOutcome, setResOutcome] = useState<
    "completed" | "early_checkout" | "cancelled" | "no_show"
  >("completed");
  const [resTotal, setResTotal] = useState("");
  const [resAccrue, setResAccrue] = useState(true);
  const [resNote, setResNote] = useState("");

  useEffect(() => {
    if (!deepLinkBookingId) return;
    if (app.bookings.some((b) => b.id === deepLinkBookingId)) {
      setFilter("all");
      setCheckInFilter("all");
      setCommissionFilter("all");
      setSelectedId(deepLinkBookingId);
    }
  }, [deepLinkBookingId, app.bookings]);

  const commissionByBooking = useMemo(() => {
    const map = new Map<string, CommissionEntry>();
    for (const c of app.commissionEntries ?? []) {
      map.set(c.bookingId, c);
    }
    return map;
  }, [app.commissionEntries]);

  const statusCounts = useMemo(
    () => ({
      all: app.bookings.length,
      pending: app.bookings.filter((b) => b.status === "pending").length,
      active: app.bookings.filter((b) =>
        ["confirmed", "checked_in", "awaiting_stay_confirmation"].includes(b.status),
      ).length,
      completed: app.bookings.filter(
        (b) => b.status === "completed" || b.status === "early_checkout",
      ).length,
      dispute: app.bookings.filter(
        (b) => b.status === "needs_review" || b.hostPaymentStatus === "disputed",
      ).length,
      cancelled: app.bookings.filter((b) =>
        ["cancelled", "rejected", "no_show"].includes(b.status),
      ).length,
    }),
    [app.bookings],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...app.bookings]
      .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
      .filter((b) => {
        if (filter === "pending" && b.status !== "pending") return false;
        if (
          filter === "active" &&
          !["confirmed", "checked_in", "awaiting_stay_confirmation"].includes(b.status)
        )
          return false;
        if (filter === "completed" && b.status !== "completed" && b.status !== "early_checkout")
          return false;
        if (
          filter === "dispute" &&
          b.status !== "needs_review" &&
          b.hostPaymentStatus !== "disputed"
        )
          return false;
        if (filter === "cancelled" && !["cancelled", "rejected", "no_show"].includes(b.status))
          return false;

        const hostCi = b.hostCheckInStatus ?? "pending";
        const guestCi = b.travelerCheckInStatus ?? "pending";
        const isMutualCi = Boolean(
          b.mutualCheckInConfirmedAt || (hostCi === "confirmed" && guestCi === "confirmed"),
        );
        const isPartialCi = !isMutualCi && (hostCi === "confirmed" || guestCi === "confirmed");
        if (checkInFilter === "mutual" && !isMutualCi) return false;
        if (checkInFilter === "partial" && !isPartialCi) return false;
        if (checkInFilter === "none" && (isMutualCi || isPartialCi)) return false;

        const comm = commissionByBooking.get(b.id);
        if (commissionFilter === "none" && comm) return false;
        if (commissionFilter === "paid" && comm?.status !== "paid" && comm?.status !== "waived")
          return false;
        if (
          commissionFilter === "unpaid" &&
          (!comm || ["paid", "waived", "cancelled"].includes(comm.status))
        )
          return false;

        if (q) {
          const listing = app.listings.find((l) => l.id === b.listingId);
          const guest = app.users.find(
            (u) => u.id === b.travelerId || (b.travelerUid && u.uid === b.travelerUid),
          );
          const host = app.users.find(
            (u) => u.id === b.hostId || (b.hostUid && u.uid === b.hostUid),
          );
          const hay =
            `${b.id} ${listing?.title ?? ""} ${listing?.city ?? ""} ${guest?.name ?? ""} ${host?.name ?? ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [
    app.bookings,
    app.listings,
    app.users,
    commissionByBooking,
    filter,
    checkInFilter,
    commissionFilter,
    query,
  ]);

  const selectedBooking = useMemo(
    () => app.bookings.find((b) => b.id === selectedId) ?? null,
    [app.bookings, selectedId],
  );

  const selectedAuditLogs = useMemo(() => {
    if (!selectedBooking) return [];
    return app.audit
      .filter((a) => a.target.includes(selectedBooking.id) || a.action.includes(selectedBooking.id))
      .sort((a, b) => b.at.localeCompare(a.at));
  }, [app.audit, selectedBooking]);

  const handleRunAutomation = () => {
    try {
      const stats = runStayAndCommissionAutomation();
      toast.success(
        `Перевірку виконано: заїзди (${stats.checkInReminders}), проживання (${stats.stayConfirmationRequested + stats.stayConfirmationReminders}), ескалації (${stats.escalatedToReview}), прострочені комісії (${stats.markedOverdue})`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося виконати перевірку");
    }
  };

  const handleCancel = (id: string) => {
    try {
      setBookingStatus(id, "cancelled", { reason: "Скасовано адміністратором" });
      toast.success("Бронювання скасовано");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося скасувати");
    }
  };

  const handleSubmitDisputeResolution = (id: string) => {
    if (resNote.trim().length < 5) {
      toast.error("Вкажіть обґрунтування рішення (мін. 5 символів)");
      return;
    }
    const parsedTotal = resTotal.trim() === "" ? undefined : Number(resTotal);
    if (parsedTotal !== undefined && (!Number.isFinite(parsedTotal) || parsedTotal < 0)) {
      toast.error("Вкажіть коректну суму");
      return;
    }
    try {
      resolveBookingDispute(id, resOutcome, resNote.trim(), {
        accrueCommission:
          resOutcome === "completed" || resOutcome === "early_checkout" ? resAccrue : false,
        ...(parsedTotal !== undefined ? { adjustedTotal: parsedTotal } : {}),
      });
      setResolvingId(null);
      setResNote("");
      toast.success("Спір врегульовано адміністратором · зафіксовано в журналі дій");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося врегулювати спір");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminDeleteBooking(id, "Видалення помилкового запису адміністратором");
      setConfirmDeleteId(null);
      if (selectedId === id) setSelectedId(null);
      toast.success("Запис бронювання видалено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося видалити запис");
    }
  };

  const openResolvePanel = (b: (typeof app.bookings)[number]) => {
    setSelectedId(b.id);
    if (resolvingId === b.id) {
      setResolvingId(null);
    } else {
      setResolvingId(b.id);
      setResOutcome("completed");
      setResTotal(String(b.actualTotal ?? b.actualTotalAmount ?? b.total));
      setResAccrue(true);
      setResNote("");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            Усі бронювання та контроль заселення
          </h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            Усього: {app.bookings.length} · Потребують перевірки: {statusCounts.dispute} ·
            Нарахованих комісій: {(app.commissionEntries ?? []).length}
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          data-testid="admin-run-automation-btn"
          onClick={handleRunAutomation}
          className="h-10 rounded-xl bg-white"
        >
          <BellRing className="size-4 text-[#0F4C45]" /> Запустити нагадування
        </Button>
      </div>

      {/* Filters & Search */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="inline-flex flex-wrap rounded-xl border border-slate-200/80 bg-white/80 p-1">
            {(
              [
                { id: "all", label: "Усі", count: statusCounts.all },
                { id: "pending", label: "Очікують", count: statusCounts.pending },
                { id: "active", label: "Активні", count: statusCounts.active },
                { id: "completed", label: "Завершені", count: statusCounts.completed },
                { id: "dispute", label: "Спори", count: statusCounts.dispute },
                { id: "cancelled", label: "Скасовані", count: statusCounts.cancelled },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={cn(
                  "inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors",
                  filter === t.id
                    ? "bg-slate-950 text-white"
                    : "text-slate-600 hover:text-slate-950",
                )}
              >
                <span>{t.label}</span>
                <span className="tabular-nums text-xs opacity-75">{t.count}</span>
              </button>
            ))}
          </div>

          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Пошук за ID, об'єктом, містом, гостем або власником…"
            className="h-10 rounded-xl bg-white lg:w-80"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white/85 px-3 py-1.5 text-slate-600">
            <span>Заселення:</span>
            <select
              value={checkInFilter}
              onChange={(e) =>
                setCheckInFilter(e.target.value as "all" | "mutual" | "partial" | "none")
              }
              aria-label="Фільтр заселення"
              className="bg-transparent font-semibold text-slate-950 focus:outline-hidden"
            >
              <option value="all">Усі</option>
              <option value="mutual">Взаємно підтверджено</option>
              <option value="partial">Лише одна сторона</option>
              <option value="none">Не підтверджено</option>
            </select>
          </label>

          <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white/85 px-3 py-1.5 text-slate-600">
            <span>Комісія:</span>
            <select
              value={commissionFilter}
              onChange={(e) =>
                setCommissionFilter(e.target.value as "all" | "unpaid" | "paid" | "none")
              }
              aria-label="Фільтр комісії"
              className="bg-transparent font-semibold text-slate-950 focus:outline-hidden"
            >
              <option value="all">Усі</option>
              <option value="unpaid">Нараховано · не сплачено</option>
              <option value="paid">Сплачено / списано</option>
              <option value="none">Ще не нараховано</option>
            </select>
          </label>
        </div>
      </div>

      {/* Selected Booking Detail Card / Drawer */}
      {selectedBooking && (() => {
        const listing = app.listings.find((l) => l.id === selectedBooking.listingId);
        const guest = app.users.find(
          (u) =>
            u.id === selectedBooking.travelerId ||
            (selectedBooking.travelerUid && u.uid === selectedBooking.travelerUid),
        );
        const host = app.users.find(
          (u) =>
            u.id === selectedBooking.hostId ||
            (selectedBooking.hostUid && u.uid === selectedBooking.hostUid),
        );
        const comm = commissionByBooking.get(selectedBooking.id);
        const relatedPayments = (app.commissionPayments ?? []).filter(
          (p) => p.bookingId === selectedBooking.id || (comm && p.commissionEntryId === comm.id),
        );
        const canCancel = ["pending", "awaiting_payment", "confirmed", "checked_in"].includes(
          selectedBooking.status,
        );

        return (
          <section
            data-testid={`admin-booking-detail-${selectedBooking.id}`}
            className="space-y-5 rounded-3xl border-2 border-[#0F4C45]/30 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex flex-col gap-3 border-b border-slate-200/80 pb-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <BookingStatusLabel status={selectedBooking.status} />
                  <span>·</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {selectedBooking.id}
                  </span>
                  <span>·</span>
                  <span>Створено {fmtDateTimeShort(selectedBooking.createdAt)}</span>
                </div>
                <h2 className="font-display text-lg font-bold text-slate-950">
                  {listing?.title ?? "Об'єкт"}
                  {listing?.city ? ` · ${listing.city}` : ""}
                </h2>
                <p className="text-sm text-slate-600 tabular-nums">
                  {fmtRange(selectedBooking.from, selectedBooking.to)} · {selectedBooking.nights}{" "}
                  ноч. · {selectedBooking.guests} гост. · Сума:{" "}
                  <strong className="text-slate-950">
                    {money(
                      selectedBooking.actualTotal ??
                        selectedBooking.actualTotalAmount ??
                        selectedBooking.total,
                    )}
                  </strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                <Button
                  type="button"
                  size="sm"
                  data-testid={`admin-open-resolve-${selectedBooking.id}`}
                  onClick={() => openResolvePanel(selectedBooking)}
                  className="h-9 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                >
                  <Scale className="size-3.5" /> Врегулювати вручну
                </Button>
                {canCancel && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleCancel(selectedBooking.id)}
                    className="h-9 rounded-xl bg-white"
                  >
                    Скасувати
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setSelectedId(null);
                    setResolvingId(null);
                  }}
                  className="h-9 rounded-xl"
                >
                  <X className="size-4" /> Закрити
                </Button>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs space-y-1.5">
                <p className="font-semibold uppercase tracking-wide text-slate-500">Учасники</p>
                <p className="text-slate-900">
                  <strong>Власник:</strong> {host?.name ?? selectedBooking.hostId}
                  {host?.phone ? ` · ${host.phone}` : ""}
                </p>
                {host?.email && <p className="text-slate-600">{host.email}</p>}
                <p className="pt-1 text-slate-900">
                  <strong>Гість:</strong> {guest?.name ?? selectedBooking.travelerId}
                  {guest?.phone ? ` · ${guest.phone}` : ""}
                </p>
                {guest?.email && <p className="text-slate-600">{guest.email}</p>}
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs space-y-2">
                <p className="font-semibold uppercase tracking-wide text-slate-500">
                  Заселення та проживання
                </p>
                <BookingCheckInAndStayBadges booking={selectedBooking} viewerRole="admin" />
                <BookingStayPaymentSummary booking={selectedBooking} viewerRole="admin" />
                {selectedBooking.mutualCheckInConfirmedAt && (
                  <p className="text-emerald-800">
                    Взаємне заселення: {fmtDateTimeShort(selectedBooking.mutualCheckInConfirmedAt)}
                  </p>
                )}
                {selectedBooking.disputeReason && (
                  <p className="flex items-start gap-1.5 font-medium text-red-700">
                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> Спір:{" "}
                    {selectedBooking.disputeReason}
                  </p>
                )}
                {selectedBooking.disputeResolution && (
                  <p className="text-emerald-800">
                    Рішення: {selectedBooking.disputeResolution}
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs space-y-1.5 tabular-nums">
                <p className="font-semibold uppercase tracking-wide text-slate-500">
                  Комісія ROVVELA
                </p>
                {comm ? (
                  <>
                    <p className="text-sm font-bold text-slate-950">
                      {money(comm.commissionAmount)} ({comm.commissionPct}%)
                    </p>
                    <p className="text-slate-700">
                      Статус: <CommissionStatusLabel status={comm.status} />
                    </p>
                    <p className="text-slate-600">
                      Сплачено: {money(comm.paidAmount)} · Залишок:{" "}
                      {money(Math.max(0, comm.commissionAmount - comm.paidAmount))}
                    </p>
                    <p className="text-slate-500">Термін: {comm.dueAt.slice(0, 10)}</p>
                    {relatedPayments.length > 0 && (
                      <p className="text-emerald-700">
                        Підтверджених оплат: {relatedPayments.length}
                      </p>
                    )}
                    <Link
                      to="/control/commissions"
                      className="inline-block pt-1 font-semibold text-[#0F4C45] hover:underline"
                    >
                      Відкрити взаєморозрахунки →
                    </Link>
                  </>
                ) : (
                  <>
                    <p className="font-medium text-slate-700">Комісію ще не нараховано</p>
                    <p className="text-slate-500">
                      Розрахункова ставка: {selectedBooking.commissionPct ?? app.settings.commissionPct}% (
                      {money(selectedBooking.commission)}) · нараховується одноразово після
                      взаємного підтвердження фактичного проживання.
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Manual Dispute / Resolution Panel */}
            {resolvingId === selectedBooking.id && (
              <div
                data-testid={`admin-resolve-panel-${selectedBooking.id}`}
                className="grid gap-3 rounded-2xl border border-[#0F4C45]/25 bg-emerald-50/40 p-4 sm:grid-cols-2 lg:grid-cols-4"
              >
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-slate-700">Фінальний статус</span>
                  <select
                    value={resOutcome}
                    onChange={(e) =>
                      setResOutcome(
                        e.target.value as "completed" | "early_checkout" | "cancelled" | "no_show",
                      )
                    }
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
                  >
                    <option value="completed">Проживання завершено</option>
                    <option value="early_checkout">Достроковий виїзд (за фактичні ночі)</option>
                    <option value="cancelled">Скасовано</option>
                    <option value="no_show">Незаїзд гостя</option>
                  </select>
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-slate-700">Фактична сума (UAH)</span>
                  <Input
                    type="number"
                    min={0}
                    value={resTotal}
                    onChange={(e) => setResTotal(e.target.value)}
                    className="h-9 rounded-lg bg-white tabular-nums"
                  />
                </label>
                <label className="space-y-1 text-xs sm:col-span-2">
                  <span className="font-medium text-slate-700">
                    Обґрунтування рішення (обов&apos;язково, мін. 5 символів)
                  </span>
                  <Input
                    value={resNote}
                    onChange={(e) => setResNote(e.target.value)}
                    placeholder="Опишіть підставу рішення за спором…"
                    className="h-9 rounded-lg bg-white"
                  />
                </label>
                <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2 lg:col-span-4">
                  {(resOutcome === "completed" || resOutcome === "early_checkout") && (
                    <label className="flex items-center gap-2 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={resAccrue}
                        onChange={(e) => setResAccrue(e.target.checked)}
                        className="size-4 accent-[#0F4C45]"
                      />
                      Нарахувати комісію платформи (
                      {selectedBooking.commissionPct ?? app.settings.commissionPct}%)
                    </label>
                  )}
                  <div className="ml-auto flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleSubmitDisputeResolution(selectedBooking.id)}
                      className="h-9 rounded-lg bg-[#0F4C45] px-4 text-white"
                    >
                      Зберегти рішення
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setResolvingId(null)}
                      className="h-9 rounded-lg"
                    >
                      Скасувати
                    </Button>
                  </div>
                </div>
              </div>
            )}

            <div className="grid gap-4 lg:grid-cols-2">
              <BookingLifecycleTimeline booking={selectedBooking} defaultOpen />

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs">
                <p className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <ShieldCheck className="size-3.5 text-[#0F4C45]" /> Журнал дій адміністратора (
                  {selectedAuditLogs.length})
                </p>
                {selectedAuditLogs.length === 0 ? (
                  <p className="mt-2 text-slate-500">
                    За цим бронюванням ручних дій адміністратора ще не було.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {selectedAuditLogs.map((a) => (
                      <li
                        key={a.id}
                        className="rounded-lg border border-slate-200/70 bg-white px-2.5 py-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">{a.actor}</span>
                          <span className="text-[11px] text-slate-400 tabular-nums">
                            {fmtDateTimeShort(a.at)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-slate-700">{a.action}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>
        );
      })()}

      {/* Unified Responsive Table (Desktop) + Cards (Mobile) */}
      <div className="overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">Бронювань не знайдено.</div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Бронювання / Дати</th>
                    <th className="px-4 py-3">Об&apos;єкт</th>
                    <th className="px-4 py-3">Власник / Гість</th>
                    <th className="px-4 py-3">Статус</th>
                    <th className="px-4 py-3">Заселення</th>
                    <th className="px-4 py-3">Проживання</th>
                    <th className="px-4 py-3">Комісія (UAH)</th>
                    <th className="px-4 py-3 text-right">Дії</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 tabular-nums">
                  {filtered.map((b) => {
                    const listing = app.listings.find((l) => l.id === b.listingId);
                    const guest = app.users.find(
                      (u) => u.id === b.travelerId || (b.travelerUid && u.uid === b.travelerUid),
                    );
                    const host = app.users.find(
                      (u) => u.id === b.hostId || (b.hostUid && u.uid === b.hostUid),
                    );
                    const comm = commissionByBooking.get(b.id);
                    const hostCiMark = shortSideMark(b.hostCheckInStatus);
                    const guestCiMark = shortSideMark(b.travelerCheckInStatus);
                    const hostStayMark = shortSideMark(b.hostStayConfirmation);
                    const guestStayMark = shortSideMark(b.travelerStayConfirmation);
                    const isSelected = selectedId === b.id;
                    const needsReview =
                      b.status === "needs_review" || b.hostPaymentStatus === "disputed";

                    return (
                      <tr
                        key={b.id}
                        data-testid={`admin-booking-row-${b.id}`}
                        className={cn(
                          "cursor-pointer transition-colors hover:bg-slate-50/80",
                          isSelected && "bg-[#0F4C45]/[0.05]",
                        )}
                        onClick={() => setSelectedId(isSelected ? null : b.id)}
                      >
                        <td className="px-4 py-3 align-top">
                          <p className="font-mono font-semibold text-slate-950">{b.id}</p>
                          <p className="mt-0.5 text-slate-600">{fmtRange(b.from, b.to)}</p>
                          <p className="text-[11px] font-semibold text-slate-900">
                            {money(b.actualTotal ?? b.actualTotalAmount ?? b.total)} · {b.nights} ноч.
                          </p>
                        </td>
                        <td className="max-w-[200px] px-4 py-3 align-top">
                          <p className="truncate font-semibold text-slate-950">
                            {listing?.title ?? "Об'єкт"}
                          </p>
                          <p className="truncate text-slate-500">{listing?.city ?? "—"}</p>
                        </td>
                        <td className="max-w-[190px] px-4 py-3 align-top">
                          <p className="truncate text-slate-900">
                            <span className="text-slate-500">Вл:</span> {host?.name ?? "Власник"}
                          </p>
                          <p className="truncate text-slate-900">
                            <span className="text-slate-500">Гість:</span> {guest?.name ?? "Гість"}
                          </p>
                        </td>
                        <td className="px-4 py-3 align-top">
                          <BookingStatusLabel status={b.status} />
                          {b.disputeReason && (
                            <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-red-700">
                              <AlertTriangle className="size-3 shrink-0" /> Спір
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 align-top space-y-0.5">
                          <p>
                            Вл: <span className={hostCiMark.cls}>{hostCiMark.label}</span>
                          </p>
                          <p>
                            Гість: <span className={guestCiMark.cls}>{guestCiMark.label}</span>
                          </p>
                        </td>
                        <td className="px-4 py-3 align-top space-y-0.5">
                          <p>
                            Вл: <span className={hostStayMark.cls}>{hostStayMark.label}</span>
                          </p>
                          <p>
                            Гість: <span className={guestStayMark.cls}>{guestStayMark.label}</span>
                          </p>
                        </td>
                        <td className="px-4 py-3 align-top space-y-0.5">
                          {comm ? (
                            <>
                              <p className="font-semibold text-slate-950">
                                {money(comm.commissionAmount)} ({comm.commissionPct}%)
                              </p>
                              <CommissionStatusLabel status={comm.status} />
                            </>
                          ) : (
                            <>
                              <p className="text-slate-500">
                                Не нараховано ({b.commissionPct ?? app.settings.commissionPct}%)
                              </p>
                              <p className="text-[11px] text-slate-400">
                                Орієнт. {money(b.commission)}
                              </p>
                            </>
                          )}
                        </td>
                        <td
                          className="px-4 py-3 text-right align-top"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-end gap-1">
                            {needsReview && (
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => openResolvePanel(b)}
                                className="h-8 rounded-lg bg-[#0F4C45] px-2.5 text-xs text-white"
                              >
                                <Scale className="size-3.5" /> Спір
                              </Button>
                            )}
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setSelectedId(isSelected ? null : b.id)}
                              className="h-8 rounded-lg bg-white px-2.5 text-xs"
                            >
                              Деталі <ChevronRight className="size-3.5" />
                            </Button>
                            {confirmDeleteId === b.id ? (
                              <>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => void handleDelete(b.id)}
                                  className="h-8 rounded-lg px-2 text-xs"
                                >
                                  Так
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="h-8 rounded-lg px-2 text-xs"
                                >
                                  Ні
                                </Button>
                              </>
                            ) : (
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => setConfirmDeleteId(b.id)}
                                className="h-8 rounded-lg px-2 text-red-700 hover:bg-red-50"
                                aria-label="Видалити бронювання"
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="divide-y divide-slate-200/70 lg:hidden">
              {filtered.map((b) => {
                const listing = app.listings.find((l) => l.id === b.listingId);
                const guest = app.users.find(
                  (u) => u.id === b.travelerId || (b.travelerUid && u.uid === b.travelerUid),
                );
                const host = app.users.find(
                  (u) => u.id === b.hostId || (b.hostUid && u.uid === b.hostUid),
                );
                const comm = commissionByBooking.get(b.id);
                const needsReview =
                  b.status === "needs_review" || b.hostPaymentStatus === "disputed";

                return (
                  <div
                    key={b.id}
                    className={cn(
                      "space-y-2.5 p-4",
                      selectedId === b.id && "bg-[#0F4C45]/[0.05]",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                          <BookingStatusLabel status={b.status} />
                          <span>·</span>
                          <span className="font-mono">{b.id}</span>
                        </div>
                        <p className="mt-0.5 truncate font-display text-sm font-semibold text-slate-950">
                          {listing?.title ?? "Об'єкт"}
                        </p>
                      </div>
                      <span className="shrink-0 font-display text-sm font-bold text-slate-950 tabular-nums">
                        {money(b.actualTotal ?? b.actualTotalAmount ?? b.total)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 tabular-nums">
                      Вл: {host?.name ?? "Власник"} · Гість: {guest?.name ?? "Гість"} ·{" "}
                      {fmtRange(b.from, b.to)}
                    </p>
                    <BookingCheckInAndStayBadges booking={b} viewerRole="admin" />
                    <BookingStayPaymentSummary booking={b} viewerRole="admin" />
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                      {comm ? (
                        <span className="font-medium text-slate-800 tabular-nums">
                          Комісія: {money(comm.commissionAmount)} ({comm.commissionPct}%) ·{" "}
                          <CommissionStatusLabel status={comm.status} />
                        </span>
                      ) : (
                        <span className="text-slate-500">Комісія: не нараховано</span>
                      )}
                      <div className="flex items-center gap-1.5">
                        {needsReview && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => openResolvePanel(b)}
                            className="h-9 rounded-xl bg-[#0F4C45] text-white"
                          >
                            <Scale className="size-3.5" /> Врегулювати
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedId(selectedId === b.id ? null : b.id)}
                          className="h-9 rounded-xl bg-white"
                        >
                          Деталі
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
