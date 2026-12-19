import { Link, useNavigate } from "@tanstack/react-router";
import {
  Building2,
  Calendar,
  Check,
  ExternalLink,
  Pause,
  Pencil,
  Play,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { fmtRange, ListingStatusLabel } from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { money } from "@/modules/shared/format";
import { isListingDeleted } from "@/modules/shared/rules";
import {
  currentUser,
  deleteListing,
  editListingAsDraft,
  hostPause,
  isHostOfRecord,
  isOwnerOfListing,
  rejectBooking,
  setBookingStatus,
  startNewDraft,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";
import { HostAddListingPage } from "./ListingWizard";

export function HostHomePage() {
  const app = useApp();
  const session = useAuthSession();
  const navigate = useNavigate();
  const me = currentUser(app);

  const myListings = useMemo(
    () =>
      app.listings.filter(
        (l) => !isListingDeleted(l) && isOwnerOfListing(l, me),
      ),
    [app.listings, me],
  );

  const myBookings = useMemo(
    () => app.bookings.filter((b) => !b.isTest && isHostOfRecord(b, me)),
    [app.bookings, me],
  );

  const pendingRequests = useMemo(
    () => myBookings.filter((b) => b.status === "pending"),
    [myBookings],
  );

  const confirmedBookings = useMemo(
    () => myBookings.filter((b) => ["confirmed", "checked_in"].includes(b.status)),
    [myBookings],
  );

  const unpaidCommission = useMemo(() => {
    const uid = me?.uid ?? me?.id ?? session.uid ?? "";
    return (app.commissionEntries ?? [])
      .filter(
        (c) =>
          !c.isTest &&
          (c.hostId === me?.id || (uid && c.hostUid === uid)) &&
          c.status !== "paid" &&
          c.status !== "waived",
      )
      .reduce((sum, c) => sum + Math.max(0, c.commissionAmount - c.paidAmount), 0);
  }, [app.commissionEntries, me, session.uid]);

  const activeListingsCount = myListings.filter((l) => l.status === "published").length;

  const handleAdd = () => {
    startNewDraft();
    void navigate({ to: "/host/add" });
  };

  const handleConfirmBooking = (id: string) => {
    try {
      setBookingStatus(id, "confirmed");
      toast.success("Бронювання підтверджено, дати заблоковано в календарі");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося підтвердити");
    }
  };

  const handleRejectBooking = (id: string) => {
    try {
      rejectBooking(id, "Відхилено власником");
      toast.success("Запит відхилено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося відхилити");
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
            Кабінет власника
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Управління житлом, запитами гостей, календарем та комісією ROVVELA {app.settings.commissionPct}%.
          </p>
        </div>
        <Button
          type="button"
          onClick={handleAdd}
          className="h-11 rounded-xl bg-[#0F4C45] px-5 font-semibold text-white hover:bg-[#0B3B35]"
        >
          <Plus className="size-4" /> Додати об&apos;єкт
        </Button>
      </div>

      {/* 4 Crisp Tabular KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <Link
          to="/host/listings"
          className="rounded-2xl border border-white/80 bg-white/85 p-5 shadow-xs backdrop-blur-sm transition-colors hover:bg-white"
        >
          <p className="text-xs font-medium text-neutral-500">Опубліковано</p>
          <p className="mt-2 font-display text-2xl font-bold text-neutral-950 tabular-nums">
            {activeListingsCount}
          </p>
          <p className="mt-1 text-xs text-neutral-500 tabular-nums">
            Усього об&apos;єктів: {myListings.length}
          </p>
        </Link>

        <Link
          to="/host/bookings"
          className="rounded-2xl border border-white/80 bg-white/85 p-5 shadow-xs backdrop-blur-sm transition-colors hover:bg-white"
        >
          <p className="text-xs font-medium text-neutral-500">Нові запити</p>
          <p
            className={cn(
              "mt-2 font-display text-2xl font-bold tabular-nums",
              pendingRequests.length > 0 ? "text-amber-700" : "text-neutral-950",
            )}
          >
            {pendingRequests.length}
          </p>
          <p className="mt-1 text-xs text-neutral-500">Очікують рішення</p>
        </Link>

        <Link
          to="/host/calendar"
          className="rounded-2xl border border-white/80 bg-white/85 p-5 shadow-xs backdrop-blur-sm transition-colors hover:bg-white"
        >
          <p className="text-xs font-medium text-neutral-500">Підтверджені</p>
          <p className="mt-2 font-display text-2xl font-bold text-neutral-950 tabular-nums">
            {confirmedBookings.length}
          </p>
          <p className="mt-1 text-xs text-neutral-500">Активні заїзди</p>
        </Link>

        <Link
          to="/host/commissions"
          className="rounded-2xl border border-white/80 bg-white/85 p-5 shadow-xs backdrop-blur-sm transition-colors hover:bg-white"
        >
          <p className="text-xs font-medium text-neutral-500">Комісія до сплати</p>
          <p className="mt-2 font-display text-2xl font-bold text-neutral-950 tabular-nums">
            {money(unpaidCommission)}
          </p>
          <p className="mt-1 text-xs text-neutral-500">Ставка {app.settings.commissionPct}%</p>
        </Link>
      </div>

      {/* Pending Booking Requests — Actionable right on Overview */}
      {pendingRequests.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-neutral-950">
              Запити, що очікують підтвердження
            </h2>
            <Link to="/host/bookings" className="text-sm font-medium text-[#0F4C45] hover:underline">
              Усі бронювання
            </Link>
          </div>
          <div className="divide-y divide-neutral-200/80 overflow-hidden rounded-3xl border border-amber-200/80 bg-white/90 shadow-xs">
            {pendingRequests.map((b) => {
              const listing = myListings.find((l) => l.id === b.listingId);
              const guest = app.users.find(
                (u) => u.id === b.travelerId || (b.travelerUid && u.uid === b.travelerUid),
              );
              return (
                <div
                  key={b.id}
                  className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="font-display text-base font-semibold text-neutral-950">
                      {listing?.title ?? "Об'єкт"}
                    </p>
                    <p className="text-sm text-neutral-600 tabular-nums">
                      {guest?.name ?? "Гість"} · {fmtRange(b.from, b.to)} · {b.guests} гост. ·{" "}
                      <span className="font-semibold text-neutral-950">{money(b.total)}</span>
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleConfirmBooking(b.id)}
                      className="h-10 rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35]"
                    >
                      <Check className="size-4" /> Підтвердити
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleRejectBooking(b.id)}
                      className="h-10 rounded-xl border-red-200 text-red-700 hover:bg-red-50"
                    >
                      <X className="size-4" /> Відхилити
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Listings Preview or Clean Empty State */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-neutral-950">Мої об&apos;єкти</h2>
          {myListings.length > 0 && (
            <Link to="/host/listings" className="text-sm font-medium text-[#0F4C45] hover:underline">
              Керувати усіма ({myListings.length})
            </Link>
          )}
        </div>

        {myListings.length === 0 ? (
          <div className="glass-sheet rounded-3xl p-10 text-center">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#0F4C45]/10 text-[#0F4C45]">
              <Building2 className="size-6" />
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold text-neutral-950">
              Поки що немає об&apos;єктів
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-neutral-600">
              Додайте перше житло — воно з&apos;явиться на інтерактивній карті України та в пошуку.
            </p>
            <Button
              type="button"
              onClick={handleAdd}
              className="mt-6 h-11 rounded-xl bg-[#0F4C45] px-6 text-white hover:bg-[#0B3B35]"
            >
              <Plus className="size-4" /> Додати об&apos;єкт
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {myListings.slice(0, 6).map((l) => (
              <div
                key={l.id}
                className="overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs backdrop-blur-sm"
              >
                <div className="aspect-[16/10] bg-neutral-200">
                  {l.photos?.[0] && (
                    <img
                      src={l.photos[0]}
                      alt={l.title}
                      referrerPolicy="no-referrer"
                      className="size-full object-cover"
                    />
                  )}
                </div>
                <div className="space-y-3 p-4">
                  <div>
                    <p className="text-xs text-neutral-500">
                      <ListingStatusLabel status={l.status} /> · {l.city}
                    </p>
                      <h3 className="mt-0.5 truncate font-display text-base font-semibold text-neutral-950">
                        {l.title}
                      </h3>
                      <p className="mt-1 text-sm font-semibold text-neutral-950 tabular-nums">
                        {money(l.price)} <span className="font-normal text-neutral-500">/ ніч</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          editListingAsDraft(l.id);
                          void navigate({ to: "/host/listings/$id/edit", params: { id: l.id } });
                        }}
                        className="h-9 flex-1 rounded-xl bg-white"
                      >
                        <Pencil className="size-3.5" /> Редагувати
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void navigate({ to: "/host/calendar" })}
                        className="h-9 rounded-xl bg-white"
                      >
                        <Calendar className="size-3.5" />
                      </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function HostListingsPage() {
  const app = useApp();
  const session = useAuthSession();
  const navigate = useNavigate();
  const me = currentUser(app);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "published" | "pending" | "paused">("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const myListings = useMemo(
    () =>
      app.listings.filter(
        (l) => !isListingDeleted(l) && isOwnerOfListing(l, me),
      ),
    [app.listings, me],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return myListings.filter((l) => {
      if (filter === "published" && l.status !== "published") return false;
      if (filter === "pending" && l.status !== "pending") return false;
      if (filter === "paused" && l.status !== "paused") return false;
      if (q && !`${l.title} ${l.city}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [myListings, filter, query]);

  const handleAdd = () => {
    startNewDraft();
    void navigate({ to: "/host/add" });
  };

  const handleTogglePause = (id: string, currentlyPaused: boolean) => {
    try {
      hostPause(id, !currentlyPaused);
      toast.success(currentlyPaused ? "Об'єкт знову активний" : "Об'єкт поставлено на паузу");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося змінити статус");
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
            Мої об&apos;єкти
          </h1>
          <p className="mt-1 text-sm text-neutral-600 tabular-nums">
            Усього: {myListings.length}
          </p>
        </div>
        <Button
          type="button"
          onClick={handleAdd}
          className="h-11 rounded-xl bg-[#0F4C45] px-5 font-semibold text-white hover:bg-[#0B3B35]"
        >
          <Plus className="size-4" /> Додати об&apos;єкт
        </Button>
      </div>

      {myListings.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex flex-wrap rounded-xl border border-neutral-200/80 bg-white/75 p-1">
            {(
              [
                { id: "all", label: "Усі" },
                { id: "published", label: "Опубліковані" },
                { id: "pending", label: "На модерації" },
                { id: "paused", label: "На паузі" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={cn(
                  "min-h-[36px] rounded-lg px-3.5 text-sm font-medium transition-colors",
                  filter === t.id ? "bg-neutral-950 text-white" : "text-neutral-600 hover:text-neutral-950",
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
      )}

      {filtered.length === 0 ? (
        <div className="glass-sheet rounded-3xl p-10 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#0F4C45]/10 text-[#0F4C45]">
            <Building2 className="size-6" />
          </div>
          <h2 className="mt-4 font-display text-lg font-semibold text-neutral-950">
            Поки що немає об&apos;єктів
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-neutral-600">
            Створіть оголошення з фото, ціною та координатами на карті України.
          </p>
          <Button
            type="button"
            onClick={handleAdd}
            className="mt-6 h-11 rounded-xl bg-[#0F4C45] px-6 text-white hover:bg-[#0B3B35]"
          >
            <Plus className="size-4" /> Додати об&apos;єкт
          </Button>
        </div>
      ) : (
        <div className="divide-y divide-neutral-200/80 overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs backdrop-blur-md">
          {filtered.map((l) => {
            const isPaused = l.status === "paused";
            return (
              <div
                key={l.id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 gap-4">
                  <div className="h-20 w-24 shrink-0 overflow-hidden rounded-2xl bg-neutral-200">
                    {l.photos?.[0] && (
                      <img
                        src={l.photos[0]}
                        alt={l.title}
                        referrerPolicy="no-referrer"
                        className="size-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs text-neutral-500">
                      <ListingStatusLabel status={l.status} /> · {l.city} · до {l.guests} гост.
                    </p>
                    <h3 className="truncate font-display text-base font-semibold text-neutral-950">
                      {l.title}
                    </h3>
                    <p className="text-sm font-semibold text-neutral-950 tabular-nums">
                      {money(l.price)} <span className="font-normal text-neutral-500">/ ніч</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      editListingAsDraft(l.id);
                      void navigate({ to: "/host/listings/$id/edit", params: { id: l.id } });
                    }}
                    className="h-10 rounded-xl bg-white"
                  >
                    <Pencil className="size-4" /> Редагувати
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void navigate({ to: "/host/calendar" })}
                    className="h-10 rounded-xl bg-white"
                  >
                    <Calendar className="size-4" /> Календар
                  </Button>

                  {(l.status === "published" || isPaused) && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleTogglePause(l.id, isPaused)}
                      className="h-10 rounded-xl bg-white"
                    >
                      {isPaused ? <Play className="size-4" /> : <Pause className="size-4" />}
                      {isPaused ? "Активувати" : "Пауза"}
                    </Button>
                  )}

                  <Button asChild size="sm" variant="ghost" className="h-10 rounded-xl">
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
                        className="h-10 rounded-xl"
                      >
                        Видалити
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setConfirmDeleteId(null)}
                        className="h-10 rounded-xl"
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
                      className="h-10 rounded-xl text-red-700 hover:bg-red-50"
                      aria-label="Видалити об'єкт"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function HostEditListingPage({ listingId }: { listingId: string }) {
  const app = useApp();
  const exists = app.listings.some((l) => l.id === listingId && !isListingDeleted(l));

  useEffect(() => {
    if (exists && app.draft?.listingId !== listingId) {
      editListingAsDraft(listingId);
    }
  }, [exists, listingId, app.draft?.listingId]);

  if (!exists) {
    return (
      <div className="glass-sheet rounded-3xl p-8 text-center">
        <h2 className="font-display text-lg font-semibold text-neutral-950">Об&apos;єкт не знайдено</h2>
        <Button asChild className="mt-4 h-10 rounded-xl bg-[#0F4C45] text-white">
          <Link to="/host/listings">Повернутися до моїх об&apos;єктів</Link>
        </Button>
      </div>
    );
  }

  return <HostAddListingPage />;
}
