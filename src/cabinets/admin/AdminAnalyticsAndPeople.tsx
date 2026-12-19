import { Link } from "@tanstack/react-router";
import { Ban, CheckCircle2, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { BookingStatusLabel, fmtRange } from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { money } from "@/modules/shared/format";
import { isListingDeleted } from "@/modules/shared/rules";
import {
  adminDeleteUser,
  currentUser,
  setUserStatus,
  useApp,
} from "@/modules/shared/store";

export function AdminAnalyticsPage() {
  const app = useApp();

  const listings = useMemo(
    () => app.listings.filter((l) => !isListingDeleted(l)),
    [app.listings],
  );
  const publishedCount = listings.filter((l) => l.status === "published").length;
  const pendingModerationCount = listings.filter((l) => l.status === "pending").length;
  const activeBookingsCount = app.bookings.filter((b) =>
    ["pending", "confirmed", "checked_in", "awaiting_stay_confirmation"].includes(b.status),
  ).length;
  const totalCommission = (app.commissionEntries ?? [])
    .filter((c) => !c.isTest)
    .reduce((sum, c) => sum + c.commissionAmount, 0);

  const recentBookings = useMemo(
    () =>
      [...app.bookings]
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
        .slice(0, 6),
    [app.bookings],
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
          Аналітика платформи
        </h1>
        <p className="mt-1 text-sm text-slate-600 tabular-nums">
          Актуальна комісія ROVVELA: {app.settings.commissionPct}% · Користувачів: {app.users.length}
        </p>
      </div>

      {/* 4 Clean Tabular KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <Link
          to="/control/listings"
          className="rounded-2xl border border-white/80 bg-white/85 p-5 shadow-xs transition-colors hover:bg-white"
        >
          <p className="text-xs font-medium text-slate-500">Опубліковано</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-950 tabular-nums">
            {publishedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">Усього: {listings.length}</p>
        </Link>

        <Link
          to="/control/moderation"
          className="rounded-2xl border border-white/80 bg-white/85 p-5 shadow-xs transition-colors hover:bg-white"
        >
          <p className="text-xs font-medium text-slate-500">На модерації</p>
          <p
            className={cn(
              "mt-2 font-display text-2xl font-bold tabular-nums",
              pendingModerationCount > 0 ? "text-amber-700" : "text-slate-950",
            )}
          >
            {pendingModerationCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Очікують перевірки</p>
        </Link>

        <Link
          to="/control/bookings"
          className="rounded-2xl border border-white/80 bg-white/85 p-5 shadow-xs transition-colors hover:bg-white"
        >
          <p className="text-xs font-medium text-slate-500">Активні броні</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-950 tabular-nums">
            {activeBookingsCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">Усього: {app.bookings.length}</p>
        </Link>

        <Link
          to="/control/commissions"
          className="rounded-2xl border border-white/80 bg-white/85 p-5 shadow-xs transition-colors hover:bg-white"
        >
          <p className="text-xs font-medium text-slate-500">Нараховано комісії</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-950 tabular-nums">
            {money(totalCommission)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Ставка {app.settings.commissionPct}%
          </p>
        </Link>
      </div>

      {/* Recent Bookings */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-slate-950">Останні бронювання</h2>
          <Link to="/control/bookings" className="text-sm font-medium text-slate-700 hover:underline">
            Усі бронювання
          </Link>
        </div>
        {recentBookings.length === 0 ? (
          <div className="glass-sheet rounded-3xl p-8 text-center text-sm text-slate-600">
            Бронювань поки немає.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-3xl border border-white/80 bg-white/85 shadow-xs">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200/80 text-xs text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">ID</th>
                  <th className="px-5 py-3 font-medium">Об&apos;єкт</th>
                  <th className="px-5 py-3 font-medium">Дати</th>
                  <th className="px-5 py-3 font-medium">Сума</th>
                  <th className="px-5 py-3 font-medium">Статус</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 tabular-nums">
                {recentBookings.map((b) => {
                  const listing = app.listings.find((l) => l.id === b.listingId);
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-mono text-xs text-slate-600">{b.id}</td>
                      <td className="px-5 py-3 font-medium text-slate-950">
                        {listing?.title ?? "Об'єкт"}
                      </td>
                      <td className="px-5 py-3 text-slate-600">{fmtRange(b.from, b.to)}</td>
                      <td className="px-5 py-3 font-semibold text-slate-950">{money(b.total)}</td>
                      <td className="px-5 py-3">
                        <BookingStatusLabel status={b.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

type UserFilter = "all" | "host" | "traveler" | "admin" | "blocked";

function AdminUsersDirectory({ initialFilter = "all" }: { initialFilter?: UserFilter }) {
  const app = useApp();
  const me = currentUser(app);
  const [filter, setFilter] = useState<UserFilter>(initialFilter);
  const [query, setQuery] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return app.users.filter((u) => {
      if (filter === "host" && u.role !== "host" && !u.canHost) return false;
      if (filter === "traveler" && u.role !== "traveler") return false;
      if (filter === "admin" && u.role !== "admin") return false;
      if (filter === "blocked" && u.status !== "blocked") return false;
      if (q && !`${u.name} ${u.email} ${u.phone ?? ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [app.users, filter, query]);

  const handleToggleBlock = (id: string, isBlocked: boolean) => {
    try {
      setUserStatus(
        id,
        isBlocked ? "active" : "blocked",
        isBlocked ? "Розблоковано адміністратором" : "Заблоковано адміністратором",
      );
      toast.success(isBlocked ? "Користувача розблоковано" : "Користувача заблоковано");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося змінити статус");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminDeleteUser(id, "Видалено адміністратором");
      setConfirmDeleteId(null);
      toast.success("Профіль користувача видалено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося видалити профіль");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
          Користувачі
        </h1>
        <p className="mt-1 text-sm text-slate-600 tabular-nums">
          Усього профілів: {app.users.length}
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex flex-wrap rounded-xl border border-slate-200/80 bg-white/80 p-1">
          {(
            [
              { id: "all", label: "Усі" },
              { id: "host", label: "Власники" },
              { id: "traveler", label: "Мандрівники" },
              { id: "admin", label: "Адміни" },
              { id: "blocked", label: "Заблоковані" },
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
          placeholder="Пошук за ім'ям або email…"
          className="h-10 rounded-xl bg-white sm:w-64"
        />
      </div>

      <div className="divide-y divide-slate-200/70 overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">Користувачів не знайдено.</div>
        ) : (
          filtered.map((u) => {
            const isSelf = me?.id === u.id || (me?.uid && u.uid === me.uid);
            const isBlocked = u.status === "blocked";
            const roleLabel =
              u.role === "admin"
                ? "Адміністратор"
                : u.role === "host" || u.canHost
                  ? "Власник"
                  : "Мандрівник";

            return (
              <div
                key={u.id}
                className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-slate-800">{roleLabel}</span>
                    <span>·</span>
                    <span className={isBlocked ? "font-semibold text-red-700" : "text-emerald-700"}>
                      {isBlocked ? "Заблоковано" : "Активний"}
                    </span>
                    {u.city && (
                      <>
                        <span>·</span>
                        <span>{u.city}</span>
                      </>
                    )}
                  </div>
                  <p className="truncate font-display text-base font-semibold text-slate-950">
                    {u.name}
                  </p>
                  <p className="truncate text-sm text-slate-600">
                    {u.email}
                    {u.phone ? ` · ${u.phone}` : ""}
                  </p>
                </div>

                {!isSelf && u.role !== "admin" && (
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleToggleBlock(u.id, isBlocked)}
                      className="h-9 rounded-xl bg-white"
                    >
                      {isBlocked ? (
                        <>
                          <CheckCircle2 className="size-4 text-emerald-700" /> Розблокувати
                        </>
                      ) : (
                        <>
                          <Ban className="size-4 text-amber-700" /> Заблокувати
                        </>
                      )}
                    </Button>

                    {confirmDeleteId === u.id ? (
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => void handleDelete(u.id)}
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
                        onClick={() => setConfirmDeleteId(u.id)}
                        className="h-9 rounded-xl text-red-700 hover:bg-red-50"
                        aria-label="Видалити користувача"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    )}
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

export function AdminUsersPage() {
  return <AdminUsersDirectory initialFilter="all" />;
}
export function AdminHostsPage() {
  return <AdminUsersDirectory initialFilter="host" />;
}
export function AdminTravelersPage() {
  return <AdminUsersDirectory initialFilter="traveler" />;
}
