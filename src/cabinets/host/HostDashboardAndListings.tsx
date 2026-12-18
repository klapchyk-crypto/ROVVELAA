import { Link, useNavigate, useParams } from "@tanstack/react-router";
import {
  Archive,
  ArrowRight,
  Building2,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Edit3,
  ExternalLink,
  PauseCircle,
  PlayCircle,
  Plus,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  BookingStatusLabel,
  CabinetHeader,
  ConfirmModal,
  EmptyState,
  FilterTabs,
  KpiRow,
  ListingStatusLabel,
  Panel,
  PhotoBox,
  SearchBox,
  fmtRange,
  type ConfirmRequest,
} from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { CATEGORY_MAP } from "@/modules/shared/catalog";
import { money, toISODate } from "@/modules/shared/format";
import { calcHostCommissionSummary } from "@/modules/shared/pricing";
import { isListingDeleted } from "@/modules/shared/rules";
import {
  archiveListing,
  currentUser,
  deleteListing,
  editListingAsDraft,
  hostPause,
  isHostOfRecord,
  isOwnerOfListing,
  startNewDraft,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";
import { ListingWizard } from "./ListingWizard";

export function HostHomePage() {
  const app = useApp();
  const session = useAuthSession();
  const navigate = useNavigate();
  const me = currentUser(app);

  const myListings = useMemo(
    () => app.listings.filter((l) => !l.isDemo && !isListingDeleted(l) && isOwnerOfListing(l, me)),
    [app.listings, me],
  );

  const myBookings = useMemo(
    () =>
      app.bookings
        .filter((b) => !b.isTest && isHostOfRecord(b, me))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [app.bookings, me],
  );

  const myEntries = useMemo(() => {
    const uid = me?.uid ?? me?.id ?? session.uid ?? "";
    return (app.commissionEntries ?? []).filter(
      (c) => !c.isTest && (c.hostId === me?.id || (uid && c.hostUid === uid)),
    );
  }, [app.commissionEntries, me, session.uid]);

  const commSummary = useMemo(
    () => calcHostCommissionSummary(myBookings, myEntries),
    [myBookings, myEntries],
  );

  const today = toISODate(new Date());
  const publishedCount = myListings.filter((l) => l.status === "published").length;
  const pendingBookings = myBookings.filter((b) => b.status === "pending");
  const awaitingConfirmation = myBookings.filter((b) => b.status === "awaiting_stay_confirmation");
  const upcomingCheckIns = myBookings
    .filter((b) => (b.status === "confirmed" || b.status === "checked_in") && b.to >= today)
    .sort((a, b) => a.from.localeCompare(b.from))
    .slice(0, 6);

  const listingsById = useMemo(() => new Map(app.listings.map((l) => [l.id, l])), [app.listings]);
  const usersById = useMemo(
    () => new Map(app.users.flatMap((u) => [[u.id, u] as const, ...(u.uid ? [[u.uid, u] as const] : [])])),
    [app.users],
  );

  const handleAdd = () => {
    startNewDraft();
    void navigate({ to: "/host/add" });
  };

  return (
    <div className="space-y-6">
      <CabinetHeader
        title={`Вітаємо, ${me?.name ?? session.displayName ?? "Власнику"}`}
        subtitle={`Операційний огляд ваших об'єктів, заїздів гостей, підтверджень проживання та комісії ROVVELA ${app.settings.commissionPct}%.`}
        actions={
          <Button className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]" onClick={handleAdd}>
            <Plus className="size-4" /> Додати об'єкт
          </Button>
        }
      />

      {me?.newBookingsRestricted && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-900">
          <p className="font-semibold">Нові бронювання тимчасово обмежені</p>
          <p className="mt-1 text-xs leading-relaxed text-red-800">
            {me.restrictionReason ||
              "Через прострочену заборгованість по комісії ROVVELA прийом нових бронювань призупинено. Сплатіть комісію у розділі «Фінанси та комісії»."}
          </p>
        </div>
      )}

      <KpiRow
        items={[
          {
            label: "Активні об'єкти",
            value: publishedCount,
            note: `Усього в кабінеті: ${myListings.length}`,
          },
          {
            label: "Майбутні та активні",
            value: commSummary.upcomingCount + commSummary.activeStaysCount,
            note: pendingBookings.length > 0 ? `${pendingBookings.length} очікують підтвердження` : "Усі запити оброблені",
            tone: pendingBookings.length > 0 ? "warning" : "default",
          },
          {
            label: "Прямий дохід власника",
            value: money(commSummary.completedStayTurnover, "UAH"),
            note: `Завершених проживань: ${commSummary.completedCount}`,
            tone: "positive",
          },
          {
            label: "Комісія ROVVELA до сплати",
            value: money(commSummary.currentDebt, "UAH"),
            note:
              commSummary.overdueCount > 0
                ? `Прострочено: ${commSummary.overdueCount}`
                : `${app.settings.commissionPct}% після підтвердженого проживання`,
            tone: commSummary.overdueDebt > 0 ? "danger" : commSummary.currentDebt > 0 ? "warning" : "default",
          },
        ]}
      />

      {/* HutsHub One-Hand Quick Operational Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link
          to="/host/calendar"
          className="glass-card flex min-h-[64px] items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold text-neutral-950 transition-all hover:bg-white/85"
        >
          <span>Календар</span>
          <Calendar className="size-4 text-[#0F4C45]" />
        </Link>
        <Link
          to="/host/bookings"
          className="glass-card flex min-h-[64px] items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold text-neutral-950 transition-all hover:bg-white/85"
        >
          <span>Бронювання</span>
          <CalendarCheck className="size-4 text-[#0F4C45]" />
        </Link>
        <Link
          to="/host/listings"
          className="glass-card flex min-h-[64px] items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold text-neutral-950 transition-all hover:bg-white/85"
        >
          <span>Об&apos;єкти</span>
          <Building2 className="size-4 text-[#0F4C45]" />
        </Link>
        <Link
          to="/host/commissions"
          className="glass-card flex min-h-[64px] items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold text-neutral-950 transition-all hover:bg-white/85"
        >
          <span>Фінанси {app.settings.commissionPct}%</span>
          <ArrowRight className="size-4 text-[#0F4C45]" />
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Panel
            title="Найближчі заїзди та активні проживання"
            description="Підтверджені бронювання за датою заїзду"
            action={
              <Link
                to="/host/bookings"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C45] hover:underline"
              >
                Усі бронювання <ArrowRight className="size-3.5" />
              </Link>
            }
            noPadding
          >
            {upcomingCheckIns.length === 0 ? (
              <EmptyState
                icon={CalendarCheck}
                title="Найближчих заїздів поки немає"
                description="Щойно гості забронюють ваші об'єкти, графік заїздів та виїздів з'явиться тут."
                action={
                  myListings.length === 0 ? (
                    <Button className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]" onClick={handleAdd}>
                      <Plus className="size-4" /> Додати перший об'єкт
                    </Button>
                  ) : (
                    <Button variant="outline" onClick={() => void navigate({ to: "/host/calendar" })}>
                      Відкрити календар
                    </Button>
                  )
                }
              />
            ) : (
              <div className="divide-y divide-neutral-100">
                {upcomingCheckIns.map((b) => {
                  const listing = listingsById.get(b.listingId);
                  const guest = usersById.get(b.travelerId) ?? (b.travelerUid ? usersById.get(b.travelerUid) : undefined);
                  return (
                    <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-neutral-950">
                          {listing?.title ?? "Об'єкт"}
                        </p>
                        <p className="mt-0.5 text-xs text-neutral-500">
                          {guest?.name ?? "Гість"} · {fmtRange(b.from, b.to)} · {b.guests} гостей
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-sm font-semibold text-neutral-950 tabular-nums">
                            {money(b.total, b.currency ?? "UAH")}
                          </p>
                          <BookingStatusLabel status={b.status} />
                        </div>
                        <Link
                          to="/host/bookings"
                          className="text-xs font-semibold text-[#0F4C45] hover:underline"
                        >
                          Відкрити
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>

          <Panel
            title="Ваші об'єкти"
            action={
              <Link
                to="/host/listings"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C45] hover:underline"
              >
                Керувати об'єктами <ArrowRight className="size-3.5" />
              </Link>
            }
            noPadding
          >
            {myListings.length === 0 ? (
              <EmptyState
                icon={Building2}
                title="Поки що немає об'єктів"
                description="Створіть перше оголошення за 9 простих кроків — із фотографіями, календарем та цінами."
                action={
                  <Button className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]" onClick={handleAdd}>
                    <Plus className="size-4" /> Додати об'єкт
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-neutral-100">
                {myListings.slice(0, 5).map((l) => (
                  <div key={l.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                    <div className="flex min-w-0 items-center gap-3.5">
                      <PhotoBox
                        src={l.photos[0]}
                        alt={l.title}
                        className="size-12 shrink-0 rounded-lg"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-neutral-950">{l.title}</p>
                        <p className="mt-0.5 text-xs text-neutral-500">
                          {CATEGORY_MAP[l.category]?.label ?? l.category} · {l.city} ·{" "}
                          <span className="tabular-nums">{money(l.price, l.currency)}/ніч</span>
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <ListingStatusLabel status={l.status} />
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          editListingAsDraft(l.id, 1);
                          void navigate({ to: "/host/listings/$id/edit", params: { id: l.id } });
                        }}
                      >
                        Редагувати
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <Panel title="Потребує уваги" description="Пріоритетні дії власника">
            <div className="space-y-2.5 text-sm">
              <Link
                to="/host/requests"
                className="flex min-h-[48px] items-center justify-between rounded-xl border border-neutral-900/10 bg-white/65 px-3.5 py-3 transition-colors hover:bg-white"
              >
                <span>Запити на бронювання</span>
                <span className="font-semibold text-neutral-950 tabular-nums">
                  {pendingBookings.length}
                </span>
              </Link>
              <Link
                to="/host/bookings"
                className="flex min-h-[48px] items-center justify-between rounded-xl border border-neutral-900/10 bg-white/65 px-3.5 py-3 transition-colors hover:bg-white"
              >
                <span>Очікують підтвердження проживання</span>
                <span className="font-semibold text-neutral-950 tabular-nums">
                  {awaitingConfirmation.length}
                </span>
              </Link>
              <Link
                to="/host/commissions"
                className="flex min-h-[48px] items-center justify-between rounded-xl border border-neutral-900/10 bg-white/65 px-3.5 py-3 transition-colors hover:bg-white"
              >
                <span>Баланс комісії ROVVELA</span>
                <span className="font-semibold text-neutral-950 tabular-nums">
                  {money(commSummary.currentDebt, "UAH")}
                </span>
              </Link>
            </div>
          </Panel>

          <Panel title="Модель розрахунків ROVVELA">
            <ul className="space-y-2.5 text-xs leading-relaxed text-neutral-600">
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-[#0F4C45]" />
                <span>Гість сплачує за проживання напряму власнику на місці або на картку.</span>
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-[#0F4C45]" />
                <span>
                  Комісія {app.settings.commissionPct}% нараховується лише після двостороннього підтвердження фактичного
                  проживання та оплати.
                </span>
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-[#0F4C45]" />
                <span>За скасовані бронювання або незаїзд комісія не нараховується.</span>
              </li>
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}

type ListingFilter = "all" | "published" | "paused" | "moderation" | "archived";

export function HostListingsPage() {
  const app = useApp();
  const session = useAuthSession();
  const navigate = useNavigate();
  const me = currentUser(app);

  const [filter, setFilter] = useState<ListingFilter>("all");
  const [query, setQuery] = useState("");
  const [confirmReq, setConfirmReq] = useState<ConfirmRequest | null>(null);

  const myListings = useMemo(
    () =>
      app.listings
        .filter((l) => !l.isDemo && !isListingDeleted(l) && isOwnerOfListing(l, me))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [app.listings, me],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return myListings.filter((l) => {
      if (filter === "published" && l.status !== "published") return false;
      if (filter === "paused" && l.status !== "paused") return false;
      if (
        filter === "moderation" &&
        l.status !== "pending" &&
        l.status !== "moderation" &&
        l.status !== "needs_fixes" &&
        l.status !== "draft"
      )
        return false;
      if (filter === "archived" && l.status !== "archived") return false;
      if (q) {
        const hay = `${l.title} ${l.city} ${l.address} ${CATEGORY_MAP[l.category]?.label ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [myListings, filter, query]);

  const handleAdd = () => {
    startNewDraft();
    void navigate({ to: "/host/add" });
  };

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Мої об'єкти"
        subtitle="Керуйте оголошеннями, статусами публікації, цінами та доступністю."
        actions={
          <Button className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]" onClick={handleAdd}>
            <Plus className="size-4" /> Додати об'єкт
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterTabs<ListingFilter>
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "Усі", count: myListings.length },
            {
              value: "published",
              label: "Опубліковані",
              count: myListings.filter((l) => l.status === "published").length,
            },
            {
              value: "paused",
              label: "На паузі",
              count: myListings.filter((l) => l.status === "paused").length,
            },
            {
              value: "moderation",
              label: "На перевірці",
              count: myListings.filter(
                (l) =>
                  l.status === "pending" ||
                  l.status === "moderation" ||
                  l.status === "needs_fixes" ||
                  l.status === "draft",
              ).length,
            },
            {
              value: "archived",
              label: "Архів",
              count: myListings.filter((l) => l.status === "archived").length,
            },
          ]}
        />
        <SearchBox
          value={query}
          onChange={setQuery}
          placeholder="Пошук за назвою або містом…"
          className="sm:w-64"
        />
      </div>

      <Panel noPadding>
        {filtered.length === 0 ? (
          <EmptyState
            icon={Building2}
            title={myListings.length === 0 ? "Поки що немає об'єктів" : "Об'єктів за фільтром не знайдено"}
            description={
              myListings.length === 0
                ? "Додайте свій перший об'єкт, щоб почати приймати прямі бронювання на ROVVELA."
                : "Спробуйте змінити фільтр або очистити пошуковий запит."
            }
            action={
              <Button className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]" onClick={handleAdd}>
                <Plus className="size-4" /> Додати об'єкт
              </Button>
            }
          />
        ) : (
          <div className="divide-y divide-neutral-100">
            {filtered.map((l) => {
              const cat = CATEGORY_MAP[l.category]?.label ?? l.category;
              return (
                <div
                  key={l.id}
                  className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-4">
                    <PhotoBox
                      src={l.photos[0]}
                      alt={l.title}
                      className="h-20 w-28 shrink-0 rounded-lg"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <h3 className="truncate font-display text-base font-semibold text-neutral-950">
                          {l.title}
                        </h3>
                        <ListingStatusLabel status={l.status} />
                      </div>
                      <p className="mt-1 text-xs text-neutral-500">
                        {cat} · {l.city}
                        {l.address ? `, ${l.address}` : ""} · до {l.guests} гостей
                      </p>
                      <p className="mt-1.5 text-sm font-semibold text-neutral-950 tabular-nums">
                        {money(l.price, l.currency)}{" "}
                        <span className="text-xs font-normal text-neutral-500">/ ніч</span>
                      </p>
                      {l.moderationNote && (
                        <p className="mt-1.5 text-xs text-amber-700">
                          Коментар модератора: {l.moderationNote}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        editListingAsDraft(l.id, 1);
                        void navigate({ to: "/host/listings/$id/edit", params: { id: l.id } });
                      }}
                    >
                      <Edit3 className="size-3.5" /> Редагувати
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void navigate({ to: "/host/calendar" })}
                    >
                      <Calendar className="size-3.5" /> Календар
                    </Button>
                    {l.status === "published" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          try {
                            hostPause(l.id, true);
                            toast.success("Оголошення поставлено на паузу");
                          } catch (err) {
                            toast.error(err instanceof Error ? err.message : "Помилка");
                          }
                        }}
                      >
                        <PauseCircle className="size-3.5" /> Пауза
                      </Button>
                    )}
                    {l.status === "paused" && l.pausedBy !== "admin" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          try {
                            hostPause(l.id, false);
                            toast.success("Оголошення повернуто в публікацію");
                          } catch (err) {
                            toast.error(err instanceof Error ? err.message : "Помилка");
                          }
                        }}
                      >
                        <PlayCircle className="size-3.5" /> Відновити
                      </Button>
                    )}
                    {l.status !== "archived" ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setConfirmReq({
                            title: "Перемістити в архів?",
                            description: `Об'єкт «${l.title}» буде знято з публічного пошуку, але дані збережуться.`,
                            confirmLabel: "В архів",
                            onConfirm: () => {
                              void archiveListing(l.id, true)
                                .then(() => toast.success("Переміщено в архів"))
                                .catch((err) =>
                                  toast.error(err instanceof Error ? err.message : "Помилка архівування"),
                                );
                            },
                          })
                        }
                      >
                        <Archive className="size-3.5" /> Архів
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          void archiveListing(l.id, false)
                            .then(() => toast.success("Об'єкт відновлено з архіву"))
                            .catch((err) =>
                              toast.error(err instanceof Error ? err.message : "Помилка відновлення"),
                            );
                        }}
                      >
                        Відновити
                      </Button>
                    )}
                    {l.status === "published" && (
                      <Link
                        to="/listing/$id"
                        params={{ id: l.id }}
                        className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-neutral-600 hover:text-neutral-950"
                        title="Переглянути в каталозі"
                      >
                        <ExternalLink className="size-3.5" />
                      </Link>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-700 hover:bg-red-50 hover:text-red-800"
                      onClick={() =>
                        setConfirmReq({
                          title: "Видалити об'єкт?",
                          description: `Видалити «${l.title}»? Якщо є активні бронювання, спочатку завершіть або скасуйте їх.`,
                          confirmLabel: "Видалити",
                          destructive: true,
                          onConfirm: () => {
                            void deleteListing(l.id)
                              .then(() => toast.success("Об'єкт видалено"))
                              .catch((err) =>
                                toast.error(err instanceof Error ? err.message : "Помилка видалення"),
                              );
                          },
                        })
                      }
                      aria-label="Видалити об'єкт"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      <ConfirmModal request={confirmReq} onClose={() => setConfirmReq(null)} />
    </div>
  );
}

export function HostEditListingPage({ listingId }: { listingId?: string } = {}) {
  const params = useParams({ strict: false }) as { id?: string };
  const targetId = listingId ?? params.id;
  const app = useApp();
  const session = useAuthSession();
  const targetListing = useMemo(
    () => (targetId ? app.listings.find((l) => l.id === targetId && l.status !== "deleted") : undefined),
    [app.listings, targetId],
  );

  useEffect(() => {
    if (targetId && targetListing && app.draft?.listingId !== targetId) {
      editListingAsDraft(targetId, 1);
    }
  }, [targetId, targetListing, app.draft?.listingId]);

  if (targetId && !targetListing && !session.syncing) {
    return (
      <Panel>
        <EmptyState
          icon={Building2}
          title="Об'єкт не знайдено"
          description="Можливо, його було видалено або у вас немає прав для редагування цього оголошення."
          action={
            <Button asChild variant="outline">
              <Link to="/host/listings">Повернутися до моїх об'єктів</Link>
            </Button>
          }
        />
      </Panel>
    );
  }

  return <ListingWizard key={targetId || "edit"} />;
}
