import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  Building2,
  Check,
  ExternalLink,
  EyeOff,
  Percent,
  RotateCcw,
  Scale,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { BookingStatusLabel, fmtRange, ListingStatusLabel } from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { HOST_PAYMENT_STATUS_LABELS } from "@/modules/shared/catalog";
import { money } from "@/modules/shared/format";
import { resolveEffectiveCommissionPct } from "@/modules/shared/pricing";
import { isListingDeleted } from "@/modules/shared/rules";
import {
  adminDeleteBooking,
  deleteListing,
  moderate,
  resolveBookingDispute,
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

export function AdminBookingsPage() {
  const app = useApp();
  const [filter, setFilter] = useState<"all" | "active" | "completed" | "dispute" | "cancelled">(
    "all",
  );
  const [query, setQuery] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Admin dispute resolution state
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [resOutcome, setResOutcome] = useState<"completed" | "cancelled" | "no_show">("completed");
  const [resTotal, setResTotal] = useState("");
  const [resAccrue, setResAccrue] = useState(true);
  const [resNote, setResNote] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...app.bookings]
      .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
      .filter((b) => {
        if (
          filter === "active" &&
          !["pending", "confirmed", "checked_in", "awaiting_stay_confirmation"].includes(b.status)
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
        if (q) {
          const listing = app.listings.find((l) => l.id === b.listingId);
          const guest = app.users.find(
            (u) => u.id === b.travelerId || (b.travelerUid && u.uid === b.travelerUid),
          );
          const host = app.users.find(
            (u) => u.id === b.hostId || (b.hostUid && u.uid === b.hostUid),
          );
          const hay = `${b.id} ${listing?.title ?? ""} ${guest?.name ?? ""} ${host?.name ?? ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [app.bookings, app.listings, app.users, filter, query]);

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
        accrueCommission: resOutcome === "completed" ? resAccrue : false,
        ...(parsedTotal !== undefined ? { adjustedTotal: parsedTotal } : {}),
      });
      setResolvingId(null);
      setResNote("");
      toast.success("Спір врегульовано адміністратором");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося врегулювати спір");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminDeleteBooking(id, "Видалення помилкового запису адміністратором");
      setConfirmDeleteId(null);
      toast.success("Запис бронювання видалено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося видалити запис");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
          Усі бронювання
        </h1>
        <p className="mt-1 text-sm text-slate-600 tabular-nums">
          Усього записів: {app.bookings.length} · Потребують перевірки:{" "}
          {app.bookings.filter((b) => b.status === "needs_review").length}
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex flex-wrap rounded-xl border border-slate-200/80 bg-white/80 p-1">
          {(
            [
              { id: "all", label: "Усі" },
              { id: "active", label: "Активні" },
              { id: "completed", label: "Завершені" },
              { id: "dispute", label: "Спори" },
              { id: "cancelled", label: "Скасовані" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={cn(
                "min-h-[36px] rounded-lg px-3.5 text-sm font-medium transition-colors",
                filter === t.id ? "bg-slate-950 text-white" : "text-slate-600 hover:text-slate-950",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Пошук за ID, об'єктом, гостем або власником…"
          className="h-10 rounded-xl bg-white sm:w-72"
        />
      </div>

      <div className="divide-y divide-slate-200/70 overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">Бронювань не знайдено.</div>
        ) : (
          filtered.map((b) => {
            const listing = app.listings.find((l) => l.id === b.listingId);
            const guest = app.users.find(
              (u) => u.id === b.travelerId || (b.travelerUid && u.uid === b.travelerUid),
            );
            const host = app.users.find(
              (u) => u.id === b.hostId || (b.hostUid && u.uid === b.hostUid),
            );
            const canCancel = ["pending", "awaiting_payment", "confirmed", "checked_in"].includes(
              b.status,
            );
            const needsReview = b.status === "needs_review" || b.hostPaymentStatus === "disputed";

            return (
              <div key={b.id} className="space-y-3 p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <BookingStatusLabel status={b.status} />
                      <span>·</span>
                      <span className="font-mono tabular-nums">{b.id}</span>
                      <span>·</span>
                      <span className="tabular-nums">
                        Комісія: {money(b.commission)} ({b.commissionPct ?? app.settings.commissionPct}%)
                      </span>
                    </div>
                    <p className="truncate font-display text-base font-semibold text-slate-950">
                      {listing?.title ?? "Об'єкт"}
                    </p>
                    <p className="text-sm text-slate-600 tabular-nums">
                      Гість: {guest?.name ?? "Гість"} · Власник: {host?.name ?? "Власник"} ·{" "}
                      {fmtRange(b.from, b.to)} · {b.guests} гост. ·{" "}
                      <span className="font-semibold text-slate-950">
                        {money(b.actualTotalAmount ?? b.total)}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500">
                      Підтвердження проживання — Гість:{" "}
                      <strong>{b.travelerStayConfirmation ?? "pending"}</strong> · Власник:{" "}
                      <strong>{b.hostStayConfirmation ?? "pending"}</strong>
                      {b.hostPaymentStatus && (
                        <>
                          {" "}
                          · Оплата на місці:{" "}
                          <strong>{HOST_PAYMENT_STATUS_LABELS[b.hostPaymentStatus]}</strong>
                        </>
                      )}
                    </p>
                    {b.disputeReason && (
                      <p className="flex items-center gap-1.5 text-xs font-medium text-red-700">
                        <AlertTriangle className="size-3.5 shrink-0" /> Спір: {b.disputeReason}
                      </p>
                    )}
                    {b.disputeResolution && (
                      <p className="text-xs text-emerald-700">
                        Рішення адміністратора: {b.disputeResolution}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                    {needsReview && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          if (resolvingId === b.id) {
                            setResolvingId(null);
                          } else {
                            setResolvingId(b.id);
                            setResOutcome("completed");
                            setResTotal(String(b.actualTotalAmount ?? b.total));
                            setResAccrue(true);
                            setResNote("");
                          }
                        }}
                        className="h-9 rounded-xl bg-[#0F4C45] text-white"
                      >
                        <Scale className="size-3.5" /> Врегулювати спір
                      </Button>
                    )}

                    {canCancel && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleCancel(b.id)}
                        className="h-9 rounded-xl bg-white"
                      >
                        Скасувати
                      </Button>
                    )}

                    {confirmDeleteId === b.id ? (
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => void handleDelete(b.id)}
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
                        onClick={() => setConfirmDeleteId(b.id)}
                        className="h-9 rounded-xl text-red-700 hover:bg-red-50"
                        aria-label="Видалити бронювання"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Admin Dispute Resolution Panel */}
                {resolvingId === b.id && (
                  <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/90 p-4 sm:grid-cols-2 lg:grid-cols-4">
                    <label className="space-y-1 text-xs">
                      <span className="font-medium text-slate-700">Фінальний статус</span>
                      <select
                        value={resOutcome}
                        onChange={(e) =>
                          setResOutcome(e.target.value as "completed" | "cancelled" | "no_show")
                        }
                        className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
                      >
                        <option value="completed">Проживання завершено</option>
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
                        Обґрунтування рішення (мін. 5 символів)
                      </span>
                      <Input
                        value={resNote}
                        onChange={(e) => setResNote(e.target.value)}
                        placeholder="Опишіть підставу рішення за спором…"
                        className="h-9 rounded-lg bg-white"
                      />
                    </label>
                    <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2 lg:col-span-4">
                      {resOutcome === "completed" && (
                        <label className="flex items-center gap-2 text-xs text-slate-700">
                          <input
                            type="checkbox"
                            checked={resAccrue}
                            onChange={(e) => setResAccrue(e.target.checked)}
                            className="size-4 accent-[#0F4C45]"
                          />
                          Нарахувати комісію платформи ({b.commissionPct ?? app.settings.commissionPct}%)
                        </label>
                      )}
                      <div className="ml-auto flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleSubmitDisputeResolution(b.id)}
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
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
