import { Link } from "@tanstack/react-router";
import {
  BarChart3,
  Building2,
  CalendarCheck,
  LifeBuoy,
  Send,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CATEGORY_MAP } from "../shared/catalog";
import { addDays, fmtDateTime, MONTHS_FULL, money, toISODate } from "../shared/format";
import { isListingDeleted } from "../shared/rules";
import {
  createTicket,
  currentUser,
  isOwnerOfListing,
  replyUserTicket,
  startNewDraft,
  useApp,
} from "../shared/store";
import type { BookingStatus } from "../shared/types";
import { TrendChart } from "../shared/ui/charts";
import {
  Empty,
  Field,
  inputClass,
  PageHeader,
  Panel,
  Pill,
  StatCard,
} from "../shared/ui/primitives";

type PeriodKey = "30d" | "90d" | "365d" | "all";

const REVENUE_STATUSES = new Set<BookingStatus>([
  "confirmed",
  "checked_in",
  "awaiting_stay_confirmation",
  "completed",
]);

// ---------------------------------------------------------------------------
// HOST ANALYTICS (Аналітика власника)
// ---------------------------------------------------------------------------
export function HostAnalytics() {
  const app = useApp();
  const me = currentUser(app);
  const [period, setPeriod] = useState<PeriodKey>("90d");

  const mine = useMemo(
    () => app.listings.filter((l) => !isListingDeleted(l) && isOwnerOfListing(l, me)),
    [app.listings, me],
  );
  const myIds = useMemo(() => new Set(mine.map((l) => l.id)), [mine]);
  const today = useMemo(() => toISODate(new Date()), []);

  const periodDays = period === "30d" ? 30 : period === "90d" ? 90 : period === "365d" ? 365 : 365;
  const cutoffIso =
    period === "all" ? "" : addDays(today, -periodDays);

  const periodBookings = useMemo(
    () =>
      app.bookings.filter(
        (b) =>
          myIds.has(b.listingId) &&
          (!cutoffIso || (b.createdAt || b.from).slice(0, 10) >= cutoffIso),
      ),
    [app.bookings, myIds, cutoffIso],
  );

  const realizedBookings = useMemo(
    () => periodBookings.filter((b) => REVENUE_STATUSES.has(b.status)),
    [periodBookings],
  );

  const grossRevenue = useMemo(
    () => realizedBookings.reduce((sum, b) => sum + b.total, 0),
    [realizedBookings],
  );
  const bookedNights = useMemo(
    () => realizedBookings.reduce((sum, b) => sum + Math.max(1, b.nights), 0),
    [realizedBookings],
  );
  const adr = bookedNights > 0 ? Math.round(grossRevenue / bookedNights) : 0;

  const activeListingsCount = mine.filter(
    (l) => l.status === "published" || l.status === "demo",
  ).length;
  const availableNights = Math.max(1, (activeListingsCount || mine.length) * periodDays);
  const occupancyPct =
    mine.length > 0 ? Math.min(100, Math.round((bookedNights / availableNights) * 100)) : 0;

  const totalViews = useMemo(() => mine.reduce((s, l) => s + l.views, 0), [mine]);
  const conversionPct =
    totalViews > 0 ? ((periodBookings.length / totalViews) * 100).toFixed(2) : "0.00";

  const chartData = useMemo(() => {
    const byMonth = new Map<string, { revenue: number; bookings: number }>();
    for (const b of realizedBookings) {
      const ym = (b.from || b.createdAt).slice(0, 7);
      const cur = byMonth.get(ym) ?? { revenue: 0, bookings: 0 };
      cur.revenue += b.total;
      cur.bookings += 1;
      byMonth.set(ym, cur);
    }
    if (byMonth.size === 0) {
      return [{ name: "Немає даних", value: 0, second: 0 }];
    }
    return Array.from(byMonth.keys())
      .sort()
      .map((ym) => {
        const [y, m] = ym.split("-");
        const row = byMonth.get(ym)!;
        return {
          name: `${(MONTHS_FULL[Number(m) - 1] ?? ym).slice(0, 3)} ${(y ?? "").slice(2)}`,
          value: row.revenue,
          second: row.bookings,
        };
      });
  }, [realizedBookings]);

  const listingRows = useMemo(
    () =>
      mine
        .map((l) => {
          const lb = realizedBookings.filter((b) => b.listingId === l.id);
          const rev = lb.reduce((s, b) => s + b.total, 0);
          const nts = lb.reduce((s, b) => s + Math.max(1, b.nights), 0);
          const occ = Math.min(100, Math.round((nts / periodDays) * 100));
          const revList = app.reviews.filter((r) => r.listingId === l.id && r.status !== "hidden");
          const avgRating =
            revList.length > 0
              ? (revList.reduce((s, r) => s + r.rating, 0) / revList.length).toFixed(1)
              : "—";
          return {
            listing: l,
            bookings: lb.length,
            nights: nts,
            revenue: rev,
            occupancy: occ,
            rating: avgRating,
          };
        })
        .sort((a, b) => b.revenue - a.revenue),
    [mine, realizedBookings, periodDays, app.reviews],
  );

  if (mine.length === 0) {
    return (
      <div className="space-y-5">
        <PageHeader
          title="Аналітика"
          description="Дохід, заповнюваність, середній чек та ефективність кожного об'єкта."
        />
        <Empty
          title="Ще немає даних для аналітики"
          text="Додайте перший об'єкт розміщення, щоб відстежувати перегляди, бронювання та дохід."
          action={
            <Button asChild onClick={() => startNewDraft()}>
              <Link to="/host/add">Додати об&apos;єкт</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Аналітика об'єктів"
        description="Показники формуються виключно з реальних бронювань, переглядів і відгуків ваших об'єктів."
        actions={
          <div className="flex items-center gap-1 rounded-md border bg-card p-1">
            {(
              [
                ["30d", "30 днів"],
                ["90d", "90 днів"],
                ["365d", "Рік"],
                ["all", "Увесь час"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPeriod(key)}
                className={cn(
                  "h-8 rounded px-2.5 text-xs font-medium transition-colors",
                  period === key
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Оборот за період"
          value={money(grossRevenue)}
          icon={<Wallet />}
          hint={`${realizedBookings.length} підтверджених/завершених`}
        />
        <StatCard
          label="Заповнюваність"
          value={`${occupancyPct}%`}
          icon={<BarChart3 />}
          hint={`${bookedNights} заброньованих ночей`}
        />
        <StatCard
          label="Середня ціна за ніч (ADR)"
          value={adr > 0 ? money(adr) : "—"}
          icon={<TrendingUp />}
          hint="Фактична середня ставка"
        />
        <StatCard
          label="Конверсія переглядів"
          value={`${conversionPct}%`}
          icon={<CalendarCheck />}
          hint={`${totalViews.toLocaleString("uk")} переглядів · ${periodBookings.length} заявок`}
        />
      </div>

      <Panel
        title="Динаміка доходу та кількості бронювань"
        description="За датою заїзду (реальні бронювання)"
      >
        <TrendChart data={chartData} bars={chartData.length <= 4} />
      </Panel>

      <Panel title="Ефективність по об'єктах" bodyClass="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-muted/30 text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-medium">Об&apos;єкт</th>
                <th className="px-4 py-2.5 text-right font-medium">Перегляди</th>
                <th className="px-4 py-2.5 text-right font-medium">Бронювання</th>
                <th className="px-4 py-2.5 text-right font-medium">Ночей</th>
                <th className="px-4 py-2.5 text-right font-medium">Заповн.</th>
                <th className="px-4 py-2.5 text-right font-medium">Рейтинг</th>
                <th className="px-4 py-2.5 text-right font-medium">Дохід</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {listingRows.map((row) => {
                const cat = CATEGORY_MAP[row.listing.category];
                return (
                  <tr key={row.listing.id} className="hover:bg-muted/20">
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{row.listing.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {row.listing.city} · {cat?.label ?? row.listing.category}
                      </p>
                    </td>
                    <td className="tabular px-4 py-3 text-right text-muted-foreground">
                      {row.listing.views.toLocaleString("uk")}
                    </td>
                    <td className="tabular px-4 py-3 text-right font-medium">{row.bookings}</td>
                    <td className="tabular px-4 py-3 text-right text-muted-foreground">
                      {row.nights}
                    </td>
                    <td className="tabular px-4 py-3 text-right font-medium">{row.occupancy}%</td>
                    <td className="tabular px-4 py-3 text-right text-muted-foreground">
                      {row.rating === "—" ? "—" : `★ ${row.rating}`}
                    </td>
                    <td className="tabular px-4 py-3 text-right font-semibold">
                      {money(row.revenue, row.listing.currency)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

// ---------------------------------------------------------------------------
// HOST SUPPORT (Служба підтримки власників)
// ---------------------------------------------------------------------------
const SUPPORT_TOPICS = [
  "Питання по бронюванню",
  "Календар та ціни",
  "Фінанси та комісія",
  "Модерація об'єкта",
  "Технічна підтримка",
];

export function HostSupport() {
  const app = useApp();
  const me = currentUser(app);
  const [topic, setTopic] = useState(SUPPORT_TOPICS[0]!);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const myTickets = useMemo(
    () =>
      app.tickets
        .filter((t) => me && (t.userId === me.id || (me.uid && t.userUid === me.uid)))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [app.tickets, me],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanBody = message.trim();
    const cleanSubject = subject.trim() ? `[${topic}] ${subject.trim()}` : topic;
    if (!cleanBody) {
      toast.error("Опишіть ваше питання");
      return;
    }
    try {
      createTicket("host", cleanSubject, cleanBody);
      setSubject("");
      setMessage("");
      toast.success("Звернення створено та передано команді підтримки ROVVELA");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося надіслати звернення");
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Служба підтримки власників"
        description="Оперативна допомога з об'єктами, календарем, спірними бронюваннями та комісією платформи."
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.25fr)]">
        <Panel title="Нове звернення">
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <Field label="Категорія питання">
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className={inputClass}
              >
                {SUPPORT_TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Коротка тема (необов'язково)">
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Наприклад: Уточнення комісії по бронюванню b-102"
                className={inputClass}
              />
            </Field>
            <Field label="Опис ситуації">
              <textarea
                required
                minLength={5}
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Детально опишіть питання, номер бронювання або назву об'єкта..."
                className={`${inputClass} h-auto py-2`}
              />
            </Field>
            <Button type="submit" className="w-full">
              <LifeBuoy className="size-4" />
              Надіслати звернення
            </Button>
          </form>
        </Panel>

        <Panel
          title={`Історія звернень (${myTickets.length})`}
          description="Відповіді адміністраторів оновлюються в реальному часі"
          bodyClass={myTickets.length === 0 ? "p-4" : "p-0"}
        >
          {myTickets.length === 0 ? (
            <Empty
              title="Звернень поки немає"
              text="Якщо виникнуть запитання щодо роботи кабінету власника, створіть звернення зліва."
            />
          ) : (
            <div className="divide-y">
              {myTickets.map((t) => (
                <div key={t.id} className="space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">{t.subject}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {t.id} · оновлено {fmtDateTime(t.updatedAt)}
                      </p>
                    </div>
                    <Pill
                      tone={
                        t.status === "resolved"
                          ? "success"
                          : t.status === "in_progress"
                            ? "info"
                            : "warning"
                      }
                    >
                      {t.status === "resolved"
                        ? "Вирішено"
                        : t.status === "in_progress"
                          ? "В роботі"
                          : "Відкрито"}
                    </Pill>
                  </div>

                  <div className="space-y-2">
                    {t.messages.map((m, idx) => (
                      <div
                        key={idx}
                        className={cn(
                          "rounded-md border px-3 py-2 text-xs leading-relaxed",
                          m.from === "support"
                            ? "border-primary/25 bg-primary/5"
                            : "bg-muted/35",
                        )}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-foreground">
                            {m.from === "support" ? "Підтримка ROVVELA" : "Ви"}
                          </span>
                          <span className="text-muted-foreground">{fmtDateTime(m.at)}</span>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-foreground/90">{m.text}</p>
                      </div>
                    ))}
                  </div>

                  {t.status !== "resolved" && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const text = (replyDrafts[t.id] ?? "").trim();
                        if (!text) return;
                        replyUserTicket(t.id, text);
                        setReplyDrafts((prev) => ({ ...prev, [t.id]: "" }));
                        toast.success("Відповідь надіслано");
                      }}
                      className="flex gap-2"
                    >
                      <input
                        value={replyDrafts[t.id] ?? ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                        }
                        placeholder="Додати коментар до звернення..."
                        className={`${inputClass} h-9 flex-1 text-xs`}
                      />
                      <Button type="submit" size="sm" variant="outline" className="h-9">
                        <Send className="size-3.5" />
                        Надіслати
                      </Button>
                    </form>
                  )}
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
