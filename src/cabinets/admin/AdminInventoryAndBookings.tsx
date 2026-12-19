import { Link } from "@tanstack/react-router";
import {
  Building2,
  Check,
  ExternalLink,
  EyeOff,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { BookingStatusLabel, fmtRange, ListingStatusLabel } from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { money } from "@/modules/shared/format";
import { isListingDeleted } from "@/modules/shared/rules";
import {
  adminDeleteBooking,
  deleteListing,
  moderate,
  resolveBookingDispute,
  setBookingStatus,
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
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const allListings = useMemo(
    () => app.listings.filter((l) => !isListingDeleted(l)),
    [app.listings],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allListings.filter((l) => {
      if (tab === "pending" && l.status !== "pending") return false;
      if (tab === "published" && l.status !== "published") return false;
      if (tab === "hidden" && l.status !== "paused") return false;
      if (tab === "rejected" && l.status !== "rejected" && l.status !== "needs_fixes") return false;
      if (q && !`${l.title} ${l.city} ${l.id}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allListings, tab, query]);

  const handleModerate = (id: string, decision: "approve" | "reject" | "pause", note: string) => {
    try {
      moderate(id, decision, note);
      setRejectingId(null);
      setRejectNote("");
      toast.success(
        decision === "approve"
          ? "Об'єкт схвалено та опубліковано"
          : decision === "pause"
            ? "Об'єкт приховано"
            : "Об'єкт відхилено",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося виконати дію");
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
          {allListings.filter((l) => l.status === "pending").length}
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
              { id: "rejected", label: "Відхилені" },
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
          <p className="mt-1 text-sm text-slate-600">
            У цьому фільтрі зараз порожньо.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200/70 overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs">
          {filtered.map((l) => {
            const host = app.users.find((u) => u.id === l.hostId || (l.hostUid && u.uid === l.hostUid));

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
                        {money(l.price)} / ніч · до {l.guests} гост.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                    {l.status !== "published" && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleModerate(l.id, "approve", "Схвалено адміністратором")}
                        className="h-9 rounded-xl bg-[#0F4C45] px-3.5 text-white hover:bg-[#0B3B35]"
                      >
                        <Check className="size-4" /> Схвалити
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

                    {l.status !== "rejected" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setRejectingId(l.id)}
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

                {rejectingId === l.id && (
                  <div className="flex flex-col gap-2 rounded-2xl bg-red-50/70 p-3 sm:flex-row">
                    <Input
                      value={rejectNote}
                      onChange={(e) => setRejectNote(e.target.value)}
                      placeholder="Причина відхилення"
                      className="h-10 rounded-xl bg-white"
                    />
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        onClick={() =>
                          handleModerate(
                            l.id,
                            "reject",
                            rejectNote.trim() || "Не відповідає правилам платформи",
                          )
                        }
                        className="h-10 rounded-xl"
                      >
                        Відхилити
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setRejectingId(null)}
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
  const [filter, setFilter] = useState<"all" | "active" | "completed" | "dispute" | "cancelled">("all");
  const [query, setQuery] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...app.bookings]
      .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
      .filter((b) => {
        if (filter === "active" && !["pending", "confirmed", "checked_in", "awaiting_stay_confirmation"].includes(b.status))
          return false;
        if (filter === "completed" && b.status !== "completed") return false;
        if (filter === "dispute" && b.status !== "needs_review") return false;
        if (filter === "cancelled" && !["cancelled", "rejected", "no_show"].includes(b.status))
          return false;
        if (q) {
          const listing = app.listings.find((l) => l.id === b.listingId);
          const guest = app.users.find((u) => u.id === b.travelerId);
          const hay = `${b.id} ${listing?.title ?? ""} ${guest?.name ?? ""}`.toLowerCase();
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

  const handleResolveComplete = (id: string) => {
    try {
      resolveBookingDispute(id, "completed", "Підтверджено адміністратором");
      toast.success("Спір закрито на користь завершеного проживання");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося вирішити спір");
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
          Усього записів: {app.bookings.length}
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
          placeholder="Пошук за ID, об'єктом або гостем…"
          className="h-10 rounded-xl bg-white sm:w-64"
        />
      </div>

      <div className="divide-y divide-slate-200/70 overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">Бронювань не знайдено.</div>
        ) : (
          filtered.map((b) => {
            const listing = app.listings.find((l) => l.id === b.listingId);
            const guest = app.users.find((u) => u.id === b.travelerId);
            const canCancel = ["pending", "awaiting_payment", "confirmed", "checked_in"].includes(
              b.status,
            );

            return (
              <div
                key={b.id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-xs text-slate-500">
                    <BookingStatusLabel status={b.status} /> ·{" "}
                    <span className="font-mono tabular-nums">{b.id}</span>
                  </p>
                  <p className="truncate font-display text-base font-semibold text-slate-950">
                    {listing?.title ?? "Об'єкт"}
                  </p>
                  <p className="text-sm text-slate-600 tabular-nums">
                    {guest?.name ?? "Гість"} · {fmtRange(b.from, b.to)} · {b.guests} гост. ·{" "}
                    <span className="font-semibold text-slate-950">{money(b.total)}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  {b.status === "needs_review" && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleResolveComplete(b.id)}
                      className="h-9 rounded-xl bg-[#0F4C45] text-white"
                    >
                      Завершити проживання
                    </Button>
                  )}

                  {canCancel && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleCancel(b.id)}
                      className="h-9 rounded-xl border-amber-200 text-amber-800 hover:bg-amber-50"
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
                      aria-label="Видалити запис"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
