import { Link, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Calendar,
  CalendarCheck,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Compass,
  CreditCard,
  ExternalLink,
  Heart,
  KeyRound,
  Lock,
  LogOut,
  MailCheck,
  MapPin,
  MessageSquare,
  Send,
  Shield,
  ShieldCheck,
  Star,
  Ticket as TicketIcon,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PHOTO_ACCEPT_ATTR, uploadUserAvatar } from "@/lib/storage";
import {
  isSupabaseConfigured,
  sendPasswordReset,
  updateUserPassword,
} from "@/lib/supabase";
import { cn } from "@/lib/utils";
import {
  CATEGORIES,
  CATEGORY_MAP,
  DIRECT_PAYMENT_METHOD_LABELS,
  HOST_PAYMENT_STATUS_LABELS,
} from "../shared/catalog";
import { fmtDate, fmtDateTime, money, toISODate } from "../shared/format";
import { calcRefundQuote } from "../shared/pricing";
import { isListingDeleted, isVisibleToTravelers } from "../shared/rules";
import {
  addReview,
  cancelBookingWithPolicyRefund,
  createTicket,
  currentUser,
  isTravelerOfRecord,
  logoutAccount,
  markAppNotificationsRead,
  markSingleNotificationRead,
  markThreadRead,
  openBookingDispute,
  replyUserTicket,
  sendTravelerMessage,
  submitStayConfirmation,
  toggleFavorite,
  updateMarketingConsent,
  updateProfile,
  useApp,
  useAuthSession,
} from "../shared/store";
import type { Booking, BookingDisputeType, BookingStatus, Listing, User } from "../shared/types";
import {
  Avatar,
  BookingStatusPill,
  Empty,
  Field,
  inputClass,
  KV,
  PageHeader,
  Panel,
  Pill,
  StatCard,
} from "../shared/ui/primitives";

const UPCOMING_STATUSES = new Set<BookingStatus>([
  "pending",
  "confirmed",
  "checked_in",
  "awaiting_stay_confirmation",
  "awaiting_payment",
]);

function getTodayIso(): string {
  return toISODate(new Date());
}

function daysBetween(fromIso: string, toIso: string): number {
  const a = Date.parse(`${fromIso}T00:00:00Z`);
  const b = Date.parse(`${toIso}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.round((b - a) / 86_400_000);
}

function getTravelerBookings(bookings: Booking[], me: User | null): Booking[] {
  return bookings
    .filter((b) => isTravelerOfRecord(b, me))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// ---------------------------------------------------------------------------
// 1. TRAVELER OVERVIEW (Головна)
// ---------------------------------------------------------------------------
export function TravelerOverview() {
  const app = useApp();
  const me = currentUser(app);
  const today = useMemo(() => getTodayIso(), []);
  const bookings = useMemo(() => getTravelerBookings(app.bookings, me), [app.bookings, me]);

  const upcoming = useMemo(
    () =>
      bookings
        .filter((b) => UPCOMING_STATUSES.has(b.status) && b.to >= today)
        .sort((a, b) => a.from.localeCompare(b.from)),
    [bookings, today],
  );
  const completed = useMemo(
    () => bookings.filter((b) => b.status === "completed"),
    [bookings],
  );
  const nearestTrip = upcoming[0] ?? null;
  const nearestListing = nearestTrip
    ? app.listings.find((l) => l.id === nearestTrip.listingId)
    : undefined;
  const nearestHost = nearestTrip
    ? app.users.find(
        (u) =>
          u.id === nearestTrip.hostId ||
          (nearestTrip.hostUid && u.uid === nearestTrip.hostUid),
      )
    : undefined;

  const disabledRegions = useMemo(
    () => app.regions.filter((r) => !r.enabled).map((r) => r.id),
    [app.regions],
  );
  const savedListings = useMemo(
    () =>
      app.listings.filter(
        (l) =>
          app.favorites.includes(l.id) &&
          !isListingDeleted(l) &&
          isVisibleToTravelers(l, app.disabledCategories, disabledRegions),
      ),
    [app.listings, app.favorites, app.disabledCategories, disabledRegions],
  );

  const recentNotifications = useMemo(
    () =>
      app.notifications
        .filter(
          (n) =>
            me &&
            (n.role === "traveler" || !n.link?.startsWith("/host")) &&
            (n.userId === me.id || (me.uid && n.userUid === me.uid)),
        )
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 4),
    [app.notifications, me],
  );

  const myThreads = useMemo(
    () =>
      app.threads.filter(
        (t) => me && (t.travelerId === me.id || (me.uid && t.travelerUid === me.uid)),
      ),
    [app.threads, me],
  );

  const firstName = me?.name?.trim().split(/\s+/)[0] || "Мандрівнику";
  const daysToNearest = nearestTrip ? daysBetween(today, nearestTrip.from) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Вітаємо, ${firstName}`}
        description="Ваші майбутні поїздки, актуальні бронювання, обрані об'єкти та переписка з власниками."
        actions={
          <Button asChild>
            <Link to="/">
              <MapPin className="size-4" />
              Знайти житло
            </Link>
          </Button>
        }
      />

      {/* Real KPI strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Актуальні бронювання"
          value={upcoming.length}
          icon={<CalendarCheck />}
          hint={nearestTrip ? `Найближче: ${fmtDate(nearestTrip.from)}` : "Запланованих немає"}
        />
        <StatCard
          label="Завершені поїздки"
          value={completed.length}
          icon={<Compass />}
          hint={`Усього бронювань: ${bookings.length}`}
        />
        <StatCard
          label="Обрані об'єкти"
          value={savedListings.length}
          icon={<Heart />}
          hint="Збережені для поїздок"
        />
        <StatCard
          label="Діалоги з власниками"
          value={myThreads.length}
          icon={<MessageSquare />}
          hint={`Сповіщень: ${recentNotifications.filter((n) => !n.read).length} нових`}
        />
      </div>

      {/* Nearest trip spotlight */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Panel
          title="Найближча поїздка"
          action={
            <Link
              to="/account/bookings"
              className="text-xs font-medium text-primary hover:underline"
            >
              Усі бронювання
            </Link>
          }
        >
          {nearestTrip && nearestListing ? (
            <div className="flex flex-col gap-4 sm:flex-row">
              <Link
                to="/listing/$id"
                params={{ id: nearestListing.id }}
                className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-md bg-muted sm:w-48"
              >
                {nearestListing.photos[0] ? (
                  <img
                    src={nearestListing.photos[0]}
                    alt={nearestListing.title}
                    className="size-full object-cover"
                  />
                ) : (
                  <div className="grid size-full place-items-center text-muted-foreground">
                    <Compass className="size-6" />
                  </div>
                )}
              </Link>
              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <BookingStatusPill status={nearestTrip.status} />
                  {daysToNearest !== null && daysToNearest >= 0 && (
                    <span className="tabular text-xs font-medium text-primary">
                      {daysToNearest === 0
                        ? "Заїзд сьогодні"
                        : `До заїзду ${daysToNearest} дн.`}
                    </span>
                  )}
                </div>
                <div>
                  <Link
                    to="/listing/$id"
                    params={{ id: nearestListing.id }}
                    className="text-base font-semibold text-foreground hover:underline"
                  >
                    {nearestListing.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {nearestListing.city}
                    {nearestListing.address ? ` · ${nearestListing.address}` : ""}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 rounded-md border bg-muted/30 p-3 text-xs">
                  <div>
                    <span className="text-muted-foreground">Дати</span>
                    <p className="tabular mt-0.5 font-medium text-foreground">
                      {fmtDate(nearestTrip.from)} — {fmtDate(nearestTrip.to)}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">До сплати при заселенні</span>
                    <p className="tabular mt-0.5 font-medium text-foreground">
                      {money(nearestTrip.total, nearestTrip.currency)} · {nearestTrip.nights} ночей
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button size="sm" asChild>
                    <Link to="/account/bookings">Керувати бронюванням</Link>
                  </Button>
                  <Button size="sm" variant="outline" asChild>
                    <Link to="/account/messages">
                      <MessageSquare className="size-3.5" />
                      Написати власнику{nearestHost ? ` (${nearestHost.name.split(" ")[0]})` : ""}
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <Empty
              title="Немає запланованих поїздок"
              text="Оберіть житло в каталозі ROVVELA — ваше бронювання одразу з'явиться на головній панелі."
              action={
                <Button asChild size="sm">
                  <Link to="/">Переглянути каталог</Link>
                </Button>
              }
            />
          )}
        </Panel>

        {/* Recent notifications */}
        <Panel
          title="Останні сповіщення"
          action={
            <Link
              to="/account/notifications"
              className="text-xs font-medium text-primary hover:underline"
            >
              Усі сповіщення
            </Link>
          }
          bodyClass="p-0"
        >
          {recentNotifications.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              Нових сповіщень поки немає. Тут відображатимуться зміни статусів бронювань і
              повідомлення від власників.
            </p>
          ) : (
            <div className="divide-y">
              {recentNotifications.map((n) => (
                <Link
                  key={n.id}
                  to="/account/notifications"
                  onClick={() => {
                    if (!n.read) markSingleNotificationRead(n.id);
                  }}
                  className={cn(
                    "flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/35",
                    !n.read && "bg-primary/5",
                  )}
                >
                  <Bell
                    className={cn(
                      "mt-0.5 size-4 shrink-0",
                      !n.read ? "text-primary" : "text-muted-foreground",
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p className={cn("truncate text-sm", !n.read ? "font-semibold" : "font-medium")}>
                      {n.title}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{n.body}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {fmtDateTime(n.createdAt)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {/* Active bookings list & Quick Links */}
      {upcoming.length > 1 && (
        <Panel
          title="Інші активні бронювання"
          action={
            <Link
              to="/account/bookings"
              className="text-xs font-medium text-primary hover:underline"
            >
              Відкрити всі ({upcoming.length})
            </Link>
          }
          bodyClass="p-0"
        >
          <div className="divide-y">
            {upcoming.slice(1, 5).map((b) => {
              const listing = app.listings.find((l) => l.id === b.listingId);
              return (
                <Link
                  key={b.id}
                  to="/account/bookings"
                  className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/35"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{listing?.title ?? "Об'єкт"}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {fmtDate(b.from)} — {fmtDate(b.to)} · {b.guests} гостей ·{" "}
                      {listing?.city ?? ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <BookingStatusPill status={b.status} />
                    <span className="tabular text-xs font-semibold">
                      {money(b.total, b.currency)}
                    </span>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </div>
                </Link>
              );
            })}
          </div>
        </Panel>
      )}

      {/* Useful travel shortcuts */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link
          to="/account/trips"
          className="flex items-center gap-2.5 rounded-lg border bg-card px-3.5 py-3 text-sm font-medium transition-colors hover:border-primary/40"
        >
          <Compass className="size-4 shrink-0 text-primary" />
          <span className="truncate">Історія поїздок</span>
        </Link>
        <Link
          to="/account/favorites"
          className="flex items-center gap-2.5 rounded-lg border bg-card px-3.5 py-3 text-sm font-medium transition-colors hover:border-primary/40"
        >
          <Heart className="size-4 shrink-0 text-primary" />
          <span className="truncate">Обране ({savedListings.length})</span>
        </Link>
        <Link
          to="/account/payments"
          className="flex items-center gap-2.5 rounded-lg border bg-card px-3.5 py-3 text-sm font-medium transition-colors hover:border-primary/40"
        >
          <CreditCard className="size-4 shrink-0 text-primary" />
          <span className="truncate">Історія оплат</span>
        </Link>
        <Link
          to="/account/security"
          className="flex items-center gap-2.5 rounded-lg border bg-card px-3.5 py-3 text-sm font-medium transition-colors hover:border-primary/40"
        >
          <Shield className="size-4 shrink-0 text-primary" />
          <span className="truncate">Безпека акаунта</span>
        </Link>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. TRAVELER BOOKINGS (Мої бронювання)
// ---------------------------------------------------------------------------
type TravelerBookingTab = "all" | "upcoming" | "completed" | "cancelled";

export function TravelerBookings() {
  const app = useApp();
  const me = currentUser(app);
  const navigate = useNavigate();
  const bookings = useMemo(() => getTravelerBookings(app.bookings, me), [app.bookings, me]);
  const [tab, setTab] = useState<TravelerBookingTab>("all");

  // Cancel dialog
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelBusy, setCancelBusy] = useState(false);

  // Review dialog
  const [reviewBooking, setReviewBooking] = useState<Booking | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");

  // Dispute dialog
  const [disputeBooking, setDisputeBooking] = useState<Booking | null>(null);
  const [disputeType, setDisputeType] = useState<BookingDisputeType>("stay");
  const [disputeComment, setDisputeComment] = useState("");

  const counts = useMemo(
    () => ({
      all: bookings.length,
      upcoming: bookings.filter((b) => UPCOMING_STATUSES.has(b.status)).length,
      completed: bookings.filter((b) => b.status === "completed").length,
      cancelled: bookings.filter(
        (b) => b.status === "cancelled" || b.status === "rejected" || b.status === "no_show",
      ).length,
    }),
    [bookings],
  );

  const visible = useMemo(() => {
    if (tab === "upcoming") return bookings.filter((b) => UPCOMING_STATUSES.has(b.status));
    if (tab === "completed") return bookings.filter((b) => b.status === "completed");
    if (tab === "cancelled") {
      return bookings.filter(
        (b) => b.status === "cancelled" || b.status === "rejected" || b.status === "no_show",
      );
    }
    return bookings;
  }, [bookings, tab]);

  const cancelListing = cancelTarget
    ? app.listings.find((l) => l.id === cancelTarget.listingId)
    : undefined;
  const cancelQuote = cancelTarget
    ? calcRefundQuote(
        cancelTarget.total,
        cancelListing?.cancellation ?? "moderate",
        cancelTarget.from,
      )
    : null;

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelBusy(true);
    try {
      await cancelBookingWithPolicyRefund(
        cancelTarget.id,
        "traveler",
        cancelReason.trim() || "Скасовано мандрівником",
      );
      toast.success("Бронювання скасовано");
      setCancelTarget(null);
      setCancelReason("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося скасувати бронювання");
    } finally {
      setCancelBusy(false);
    }
  };

  const handleStayDecision = (
    b: Booking,
    outcome: "confirmed" | "no_show" | "early_checkout" | "issue",
  ) => {
    try {
      submitStayConfirmation(b.id, "traveler", outcome);
      toast.success("Статус проживання оновлено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося оновити статус");
    }
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewBooking) return;
    if (reviewText.trim().length < 10) {
      toast.error("Напишіть щонайменше 10 символів у відгуку");
      return;
    }
    try {
      addReview(reviewBooking.listingId, rating, reviewText.trim());
      toast.success("Дякуємо! Відгук опубліковано");
      setReviewBooking(null);
      setReviewText("");
      setRating(5);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося зберегти відгук");
    }
  };

  const handleSubmitDispute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!disputeBooking) return;
    try {
      openBookingDispute(disputeBooking.id, disputeType, disputeComment.trim());
      toast.success("Звернення передано адміністратору на розгляд");
      setDisputeBooking(null);
      setDisputeComment("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося відкрити спір");
    }
  };

  const tabs: { id: TravelerBookingTab; label: string; count: number }[] = [
    { id: "all", label: "Усі", count: counts.all },
    { id: "upcoming", label: "Предстоячі", count: counts.upcoming },
    { id: "completed", label: "Завершені", count: counts.completed },
    { id: "cancelled", label: "Скасовані", count: counts.cancelled },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Мої бронювання"
        description="Керуйте активними заявками, підтвердженням проживання, відгуками та скасуваннями."
        actions={
          <Button asChild size="sm">
            <Link to="/">Забронювати житло</Link>
          </Button>
        }
      />

      <div
        role="tablist"
        aria-label="Фільтр бронювань"
        className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1"
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border px-3 text-sm font-medium transition-colors",
              tab === t.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-muted/60",
            )}
          >
            <span>{t.label}</span>
            <span
              className={cn(
                "tabular text-xs",
                tab === t.id ? "text-primary-foreground/85" : "text-muted-foreground",
              )}
            >
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <Empty
          title="Бронювань у цьому розділі немає"
          text="Після оформлення бронювання на сторінці об'єкта воно з'явиться тут."
          action={
            <Button asChild size="sm">
              <Link to="/">Відкрити каталог</Link>
            </Button>
          }
        />
      ) : (
        <div className="divide-y overflow-hidden rounded-lg border bg-card">
          {visible.map((b) => {
            const listing = app.listings.find((l) => l.id === b.listingId);
            const host = app.users.find(
              (u) => u.id === b.hostId || (b.hostUid && u.uid === b.hostUid),
            );
            const alreadyReviewed = app.reviews.some(
              (r) =>
                r.listingId === b.listingId &&
                me &&
                (r.authorId === me.id || (me.uid && r.authorUid === me.uid)),
            );
            const canCancel =
              b.status === "pending" ||
              b.status === "confirmed" ||
              b.status === "awaiting_payment";
            const needsStayConfirm =
              b.status === "awaiting_stay_confirmation" && !b.travelerStayConfirmation;

            return (
              <article
                key={b.id}
                className="flex flex-col gap-4 p-4 transition-colors hover:bg-muted/20 lg:flex-row lg:items-start lg:justify-between"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3.5">
                  <div className="aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-md bg-muted sm:w-32">
                    {listing?.photos[0] ? (
                      <img
                        src={listing.photos[0]}
                        alt={listing.title}
                        className="size-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="grid size-full place-items-center text-muted-foreground">
                        <Calendar className="size-5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <BookingStatusPill status={b.status} />
                      <span className="font-mono text-[11px] text-muted-foreground">{b.id}</span>
                    </div>
                    <h3 className="truncate text-sm font-semibold text-foreground sm:text-base">
                      {listing ? (
                        <Link
                          to="/listing/$id"
                          params={{ id: listing.id }}
                          className="hover:underline"
                        >
                          {listing.title}
                        </Link>
                      ) : (
                        "Об'єкт розміщення"
                      )}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {fmtDate(b.from)} — {fmtDate(b.to)} · {b.nights} ночей · {b.guests} гостей
                      {listing?.city ? ` · ${listing.city}` : ""}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Власник: <strong className="font-medium text-foreground">{host?.name ?? "Власник"}</strong>{" "}
                      · Оплата:{" "}
                      {DIRECT_PAYMENT_METHOD_LABELS[b.paymentMethod ?? "cash"]} (
                      {HOST_PAYMENT_STATUS_LABELS[b.hostPaymentStatus ?? "awaiting_onsite"]})
                    </p>
                    {(b.refundReason || b.rejectionReason) && (
                      <p className="text-xs text-muted-foreground">
                        Причина: {b.refundReason || b.rejectionReason}
                      </p>
                    )}
                    {b.disputeReason && (
                      <p className="rounded bg-destructive/10 px-2.5 py-1 text-xs text-destructive">
                        Спір: {b.disputeReason}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-stretch gap-2 border-t pt-3 lg:w-64 lg:shrink-0 lg:items-end lg:border-t-0 lg:pt-0">
                  <div className="flex items-baseline justify-between lg:flex-col lg:items-end">
                    <span className="text-xs text-muted-foreground">Сума проживання</span>
                    <span className="tabular text-base font-semibold text-foreground">
                      {money(b.total, b.currency)}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 lg:justify-end">
                    {needsStayConfirm && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => handleStayDecision(b, "confirmed")}
                        >
                          <CheckCircle2 className="size-3.5" />
                          Проживання відбулося
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setDisputeBooking(b)}
                        >
                          Є проблема
                        </Button>
                      </>
                    )}

                    {b.status === "completed" && !alreadyReviewed && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setReviewBooking(b);
                          setRating(5);
                          setReviewText("");
                        }}
                      >
                        <Star className="size-3.5" />
                        Залишити відгук
                      </Button>
                    )}

                    {listing && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          void navigate({ to: "/account/messages" });
                        }}
                      >
                        <MessageSquare className="size-3.5" />
                        Чат
                      </Button>
                    )}

                    {canCancel && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => {
                          setCancelTarget(b);
                          setCancelReason("");
                        }}
                      >
                        <XCircle className="size-3.5" />
                        Скасувати
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Cancel dialog */}
      <Dialog open={Boolean(cancelTarget)} onOpenChange={(o) => !o && setCancelTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Скасувати бронювання?</DialogTitle>
            <DialogDescription>
              {cancelListing?.title} ({cancelTarget ? `${fmtDate(cancelTarget.from)} — ${fmtDate(cancelTarget.to)}` : ""})
            </DialogDescription>
          </DialogHeader>
          {cancelQuote && (
            <div className="rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
              <p className="font-medium text-foreground">Умови скасування</p>
              <p className="mt-1">{cancelQuote.reason}</p>
            </div>
          )}
          <Field label="Причина скасування (необов'язково)">
            <input
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Наприклад: змінилися плани поїздки"
              className={inputClass}
            />
          </Field>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelTarget(null)}>
              Залишити бронювання
            </Button>
            <Button
              variant="destructive"
              disabled={cancelBusy}
              onClick={() => void handleConfirmCancel()}
            >
              {cancelBusy ? "Скасування…" : "Підтвердити скасування"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Review dialog */}
      <Dialog open={Boolean(reviewBooking)} onOpenChange={(o) => !o && setReviewBooking(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Відгук про проживання</DialogTitle>
            <DialogDescription>
              Поділіться враженнями — чесний відгук допомагає іншим мандрівникам.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitReview} className="space-y-3">
            <Field label="Оцінка">
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className={cn(
                      "flex h-9 w-11 items-center justify-center rounded-md border text-sm font-medium transition-colors",
                      star <= rating
                        ? "border-ember bg-ember/15 text-ember-foreground"
                        : "border-border bg-card text-muted-foreground",
                    )}
                  >
                    {star} ★
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Ваш коментар">
              <textarea
                required
                minLength={10}
                rows={4}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Що сподобалося, як пройшло заселення та чи відповідає житло опису?"
                className={`${inputClass} h-auto py-2`}
              />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setReviewBooking(null)}>
                Скасувати
              </Button>
              <Button type="submit">Опублікувати відгук</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dispute dialog */}
      <Dialog open={Boolean(disputeBooking)} onOpenChange={(o) => !o && setDisputeBooking(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Повідомити про проблему з проживанням</DialogTitle>
            <DialogDescription>
              Опишіть ситуацію — адміністратор ROVVELA розгляне звернення.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitDispute} className="space-y-3">
            <Field label="Тип ситуації">
              <select
                value={disputeType}
                onChange={(e) => setDisputeType(e.target.value as BookingDisputeType)}
                className={inputClass}
              >
                <option value="stay">Проблема з умовами проживання</option>
                <option value="no_show">Заселення не відбулося</option>
                <option value="early_checkout">Достроковий виїзд</option>
                <option value="other">Інше питання</option>
              </select>
            </Field>
            <Field label="Опис ситуації">
              <textarea
                required
                minLength={5}
                rows={3}
                value={disputeComment}
                onChange={(e) => setDisputeComment(e.target.value)}
                placeholder="Опишіть деталі для команди підтримки..."
                className={`${inputClass} h-auto py-2`}
              />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDisputeBooking(null)}>
                Скасувати
              </Button>
              <Button type="submit">Надіслати</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. TRAVELER TRIPS (Мої поїздки — Історія та подробиці подорожей)
// ---------------------------------------------------------------------------
export function TravelerTrips() {
  const app = useApp();
  const me = currentUser(app);
  const bookings = useMemo(() => getTravelerBookings(app.bookings, me), [app.bookings, me]);
  const [selectedTrip, setSelectedTrip] = useState<Booking | null>(null);

  const realTrips = useMemo(
    () => bookings.filter((b) => b.status !== "rejected" && b.status !== "cancelled"),
    [bookings],
  );
  const completedNights = useMemo(
    () => realTrips.filter((b) => b.status === "completed").reduce((s, b) => s + b.nights, 0),
    [realTrips],
  );
  const visitedCities = useMemo(() => {
    const cities = new Set<string>();
    for (const b of realTrips) {
      const l = app.listings.find((x) => x.id === b.listingId);
      if (l?.city) cities.add(l.city);
    }
    return cities.size;
  }, [realTrips, app.listings]);

  const selectedListing = selectedTrip
    ? app.listings.find((l) => l.id === selectedTrip.listingId)
    : undefined;
  const selectedHost = selectedTrip
    ? app.users.find(
        (u) =>
          u.id === selectedTrip.hostId ||
          (selectedTrip.hostUid && u.uid === selectedTrip.hostUid),
      )
    : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Мої поїздки"
        description="Хронологія ваших подорожей, адреси заселення, контакти власників та деталі перебування."
      />

      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Усього поїздок" value={realTrips.length} />
        <StatCard label="Проведено ночей" value={completedNights} />
        <StatCard label="Міст відвідано" value={visitedCities} />
      </div>

      {realTrips.length === 0 ? (
        <Empty
          title="Історія поїздок поки порожня"
          text="Тут збиратимуться всі ваші майбутні та завершені подорожі з контактами та інструкціями заселення."
          action={
            <Button asChild size="sm">
              <Link to="/">Спланувати першу поїздку</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {realTrips.map((b) => {
            const listing = app.listings.find((l) => l.id === b.listingId);
            const host = app.users.find(
              (u) => u.id === b.hostId || (b.hostUid && u.uid === b.hostUid),
            );
            return (
              <div
                key={b.id}
                className="flex flex-col overflow-hidden rounded-lg border bg-card"
              >
                <div className="flex gap-3.5 p-4">
                  <div className="aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-md bg-muted">
                    {listing?.photos[0] ? (
                      <img
                        src={listing.photos[0]}
                        alt={listing.title}
                        className="size-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="grid size-full place-items-center text-muted-foreground">
                        <Compass className="size-5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <BookingStatusPill status={b.status} />
                    <h3 className="truncate text-sm font-semibold">
                      {listing?.title ?? "Поїздка ROVVELA"}
                    </h3>
                    <p className="truncate text-xs text-muted-foreground">
                      {listing?.city ?? ""}
                      {listing?.address ? ` · ${listing.address}` : ""}
                    </p>
                    <p className="tabular text-xs font-medium text-foreground">
                      {fmtDate(b.from)} — {fmtDate(b.to)} ({b.nights} ночей)
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 border-t bg-muted/25 px-4 py-2.5 text-xs">
                  <span className="truncate text-muted-foreground">
                    Власник: {host?.name ?? "—"} · {money(b.total, b.currency)}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8"
                    onClick={() => setSelectedTrip(b)}
                  >
                    Деталі поїздки
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={Boolean(selectedTrip)} onOpenChange={(o) => !o && setSelectedTrip(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{selectedListing?.title ?? "Деталі поїздки"}</DialogTitle>
            <DialogDescription>
              Повна інформація про бронювання {selectedTrip?.id}
            </DialogDescription>
          </DialogHeader>
          {selectedTrip && (
            <div>
              <KV k="Статус">
                <BookingStatusPill status={selectedTrip.status} />
              </KV>
              <KV k="Заїзд / Виїзд">
                {fmtDate(selectedTrip.from)} — {fmtDate(selectedTrip.to)} ({selectedTrip.nights} ночей)
              </KV>
              <KV k="Години заселення">
                Заїзд з {selectedListing?.checkIn ?? "14:00"} · Виїзд до{" "}
                {selectedListing?.checkOut ?? "12:00"}
              </KV>
              <KV k="Адреса">
                {[selectedListing?.city, selectedListing?.address].filter(Boolean).join(", ") || "—"}
              </KV>
              <KV k="Кількість гостей">{selectedTrip.guests}</KV>
              <KV k="Власник">
                {selectedHost?.name ?? "—"}
                {selectedHost?.phone ? ` · ${selectedHost.phone}` : ""}
              </KV>
              <KV k="Вартість та оплата">
                {money(selectedTrip.total, selectedTrip.currency)} ·{" "}
                {DIRECT_PAYMENT_METHOD_LABELS[selectedTrip.paymentMethod ?? "cash"]}
              </KV>
              {selectedListing && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button asChild size="sm">
                    <Link to="/listing/$id" params={{ id: selectedListing.id }}>
                      <ExternalLink className="size-3.5" />
                      Сторінка об&apos;єкта
                    </Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link to="/account/messages">
                      <MessageSquare className="size-3.5" />
                      Написати власнику
                    </Link>
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. TRAVELER FAVORITES (Обране)
// ---------------------------------------------------------------------------
export function TravelerFavorites() {
  const app = useApp();
  const [catFilter, setCatFilter] = useState<string>("all");

  const disabledRegions = useMemo(
    () => app.regions.filter((r) => !r.enabled).map((r) => r.id),
    [app.regions],
  );
  const saved = useMemo(
    () =>
      app.listings.filter(
        (l) =>
          app.favorites.includes(l.id) &&
          !isListingDeleted(l) &&
          isVisibleToTravelers(l, app.disabledCategories, disabledRegions),
      ),
    [app.listings, app.favorites, app.disabledCategories, disabledRegions],
  );

  const visible = useMemo(
    () => (catFilter === "all" ? saved : saved.filter((l) => l.category === catFilter)),
    [saved, catFilter],
  );

  const usedCategories = useMemo(() => {
    const ids = new Set(saved.map((l) => l.category));
    return CATEGORIES.filter((c) => ids.has(c.id));
  }, [saved]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Обране"
        description="Збережені об'єкти розміщення, до яких зручно повернутися під час планування поїздки."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/">До каталогу</Link>
          </Button>
        }
      />

      {usedCategories.length > 1 && (
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCatFilter("all")}
            className={cn(
              "h-8 shrink-0 rounded-md border px-3 text-xs font-medium transition-colors",
              catFilter === "all"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-muted/60",
            )}
          >
            Усі ({saved.length})
          </button>
          {usedCategories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCatFilter(c.id)}
              className={cn(
                "h-8 shrink-0 rounded-md border px-3 text-xs font-medium transition-colors",
                catFilter === c.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:bg-muted/60",
              )}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <Empty
          title="Список обраного порожній"
          text="Натискайте на серце на картках житла в каталозі, щоб зберегти цікаві варіанти тут."
          action={
            <Button asChild size="sm">
              <Link to="/">Перейти до пошуку</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((l: Listing) => {
            const cat = CATEGORY_MAP[l.category];
            return (
              <article
                key={l.id}
                className="flex flex-col overflow-hidden rounded-lg border bg-card transition-colors hover:border-primary/40"
              >
                <div className="relative aspect-[16/10] bg-muted">
                  <Link to="/listing/$id" params={{ id: l.id }} className="block size-full">
                    {l.photos[0] ? (
                      <img
                        src={l.photos[0]}
                        alt={l.title}
                        className="size-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="grid size-full place-items-center text-muted-foreground">
                        <Compass className="size-6" />
                      </div>
                    )}
                  </Link>
                  <button
                    type="button"
                    aria-label="Прибрати з обраного"
                    onClick={() => {
                      toggleFavorite(l.id);
                      toast.success("Прибрано з обраного");
                    }}
                    className="absolute right-2.5 top-2.5 grid size-8 place-items-center rounded-md border bg-background/90 text-destructive backdrop-blur-sm transition-colors hover:bg-background"
                  >
                    <Heart className="size-4 fill-current" />
                  </button>
                </div>
                <div className="flex flex-1 flex-col p-3.5">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    {cat?.label ?? l.category} · {l.city}
                  </p>
                  <Link
                    to="/listing/$id"
                    params={{ id: l.id }}
                    className="mt-1 line-clamp-1 text-sm font-semibold text-foreground hover:underline"
                  >
                    {l.title}
                  </Link>
                  <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                    <span className="tabular text-sm font-semibold text-foreground">
                      {money(l.price, l.currency)}
                      <span className="text-xs font-normal text-muted-foreground">
                        {" "}
                        {cat?.unit ?? "/ ніч"}
                      </span>
                    </span>
                    <Button size="sm" variant="outline" className="h-8" asChild>
                      <Link to="/listing/$id" params={{ id: l.id }}>
                        Відкрити
                      </Link>
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. TRAVELER MESSAGES (Повідомлення)
// ---------------------------------------------------------------------------
export function TravelerMessages() {
  const app = useApp();
  const me = currentUser(app);

  const threads = useMemo(
    () =>
      app.threads
        .filter(
          (t) => me && (t.travelerId === me.id || (me.uid && t.travelerUid === me.uid)),
        )
        .sort((a, b) => (b.messages.at(-1)?.at ?? "").localeCompare(a.messages.at(-1)?.at ?? "")),
    [app.threads, me],
  );

  const [activeId, setActiveId] = useState<string>(threads[0]?.id ?? "");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [text, setText] = useState("");
  const active = threads.find((t) => t.id === activeId) ?? threads[0];

  const openThread = (id: string) => {
    setActiveId(id);
    setMobileOpen(true);
    markThreadRead(id);
  };

  const handleSend = () => {
    if (!active || !text.trim()) return;
    try {
      sendTravelerMessage(active.listingId, text.trim());
      setText("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося надіслати повідомлення");
    }
  };

  if (threads.length === 0) {
    return (
      <div className="space-y-5">
        <PageHeader
          title="Повідомлення"
          description="Пряма переписка з власниками об'єктів щодо умов проживання та заселення."
        />
        <Empty
          title="Діалогів поки немає"
          text="Ви можете написати власнику на сторінці будь-якого об'єкта розміщення."
          action={
            <Button asChild size="sm">
              <Link to="/">Переглянути об&apos;єкти</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const activeListing = active ? app.listings.find((l) => l.id === active.listingId) : undefined;
  const activeHost = activeListing
    ? app.users.find(
        (u) =>
          u.id === activeListing.hostId ||
          (activeListing.hostUid && u.uid === activeListing.hostUid),
      )
    : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Повідомлення"
        description="Спілкування з власниками щодо бронювань, заїзду та деталей житла."
      />

      <div className="overflow-hidden rounded-lg border bg-card md:grid md:min-h-[32rem] md:grid-cols-[18rem_minmax(0,1fr)]">
        <aside className={cn("divide-y border-r", mobileOpen ? "hidden md:block" : "block")}>
          {threads.map((t) => {
            const listing = app.listings.find((l) => l.id === t.listingId);
            const host = listing
              ? app.users.find(
                  (u) => u.id === listing.hostId || (listing.hostUid && u.uid === listing.hostUid),
                )
              : undefined;
            const last = t.messages.at(-1);
            const isSelected = active?.id === t.id;
            const hasUnread = t.unread && last?.from === "host";
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => openThread(t.id)}
                className={cn(
                  "flex min-h-16 w-full items-start gap-3 px-3.5 py-3 text-left transition-colors hover:bg-muted/40",
                  isSelected && "bg-primary/8",
                )}
              >
                <Avatar name={host?.name ?? listing?.title ?? "В"} className="size-9" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className={cn("truncate text-sm", hasUnread ? "font-semibold" : "font-medium")}>
                      {host?.name ?? "Власник"}
                    </p>
                    {hasUnread && <span className="size-2 shrink-0 rounded-full bg-primary" />}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {listing?.title ?? "Об'єкт"}
                  </p>
                  {last && (
                    <p className="mt-1 truncate text-xs text-muted-foreground">{last.text}</p>
                  )}
                </div>
              </button>
            );
          })}
        </aside>

        <div className={cn("flex min-h-[26rem] flex-col", !mobileOpen ? "hidden md:flex" : "flex")}>
          {active && (
            <>
              <header className="flex items-center gap-2.5 border-b px-4 py-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8 shrink-0 md:hidden"
                  aria-label="До списку діалогів"
                  onClick={() => setMobileOpen(false)}
                >
                  <ArrowLeft className="size-4" />
                </Button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{activeHost?.name ?? "Власник"}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {activeListing?.title ?? "Об'єкт"}
                    {activeListing?.city ? ` · ${activeListing.city}` : ""}
                  </p>
                </div>
                {activeListing && (
                  <Button size="sm" variant="outline" className="h-8" asChild>
                    <Link to="/listing/$id" params={{ id: activeListing.id }}>
                      Об&apos;єкт
                    </Link>
                  </Button>
                )}
              </header>

              <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
                {active.messages.map((m, idx) => {
                  const isMine = m.from === "guest";
                  return (
                    <div
                      key={`${m.at}-${idx}`}
                      className={cn("flex flex-col", isMine ? "items-end" : "items-start")}
                    >
                      <div
                        className={cn(
                          "max-w-[85%] rounded-lg px-3.5 py-2 text-sm leading-relaxed",
                          isMine
                            ? "bg-primary text-primary-foreground"
                            : "border bg-muted/50 text-foreground",
                        )}
                      >
                        {m.text}
                      </div>
                      <span className="mt-1 px-1 text-[10px] text-muted-foreground">
                        {fmtDateTime(m.at)}
                      </span>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend();
                }}
                className="flex items-center gap-2 border-t bg-background p-3"
              >
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Напишіть повідомлення власнику..."
                  className={`${inputClass} flex-1`}
                />
                <Button type="submit" size="icon" className="size-10 shrink-0" aria-label="Надіслати">
                  <Send className="size-4" />
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. TRAVELER NOTIFICATIONS (Сповіщення)
// ---------------------------------------------------------------------------
type NotifFilter = "all" | "unread" | "bookings" | "messages";

export function TravelerNotifications() {
  const app = useApp();
  const me = currentUser(app);
  const [filter, setFilter] = useState<NotifFilter>("all");

  const items = useMemo(
    () =>
      app.notifications
        .filter(
          (n) =>
            me &&
            (n.role === "traveler" || !n.link?.startsWith("/host")) &&
            (n.userId === me.id || (me.uid && n.userUid === me.uid)),
        )
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [app.notifications, me],
  );

  const unreadCount = items.filter((i) => !i.read).length;

  const visible = useMemo(() => {
    if (filter === "unread") return items.filter((i) => !i.read);
    if (filter === "bookings") return items.filter((i) => i.event.includes("booking") || i.event.includes("stay"));
    if (filter === "messages") return items.filter((i) => i.event.includes("message") || i.event.includes("ticket"));
    return items;
  }, [items, filter]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Сповіщення"
        description="Зміни статусів бронювань, відповіді власників та системні повідомлення."
        actions={
          unreadCount > 0 && me ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                markAppNotificationsRead(me.id);
                toast.success("Усі сповіщення позначено як прочитані");
              }}
            >
              <Check className="size-4" />
              Прочитати всі ({unreadCount})
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ["all", `Усі (${items.length})`],
            ["unread", `Непрочитані (${unreadCount})`],
            ["bookings", "Бронювання"],
            ["messages", "Повідомлення"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={cn(
              "h-9 rounded-md border px-3 text-sm font-medium transition-colors",
              filter === id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-muted/60",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <Empty
          title="Сповіщень немає"
          text="Усі оновлення по ваших поїздках і зверненнях з'являтимуться тут автоматично."
        />
      ) : (
        <div className="divide-y overflow-hidden rounded-lg border bg-card">
          {visible.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => {
                if (!n.read) markSingleNotificationRead(n.id);
              }}
              className={cn(
                "flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/35",
                !n.read && "bg-primary/5",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 grid size-8 shrink-0 place-items-center rounded-md",
                  !n.read ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground",
                )}
              >
                <Bell className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className={cn("truncate text-sm", !n.read ? "font-semibold" : "font-medium")}>
                    {n.title}
                  </p>
                  <span className="tabular shrink-0 text-[11px] text-muted-foreground">
                    {fmtDateTime(n.createdAt)}
                  </span>
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{n.body}</p>
              </div>
              {!n.read && <span className="mt-2 size-2 shrink-0 rounded-full bg-primary" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 7. TRAVELER PAYMENTS (Платежі та розрахунки)
// ---------------------------------------------------------------------------
export function TravelerPayments() {
  const app = useApp();
  const me = currentUser(app);
  const bookings = useMemo(() => getTravelerBookings(app.bookings, me), [app.bookings, me]);
  const myBookingIds = useMemo(() => new Set(bookings.map((b) => b.id)), [bookings]);

  const myPayments = useMemo(
    () =>
      app.payments
        .filter((p) => myBookingIds.has(p.bookingId))
        .sort((a, b) => b.at.localeCompare(a.at)),
    [app.payments, myBookingIds],
  );

  const totalBookedValue = useMemo(
    () =>
      bookings
        .filter((b) => b.status !== "cancelled" && b.status !== "rejected")
        .reduce((s, b) => s + b.total, 0),
    [bookings],
  );
  const totalRefunded = useMemo(
    () =>
      myPayments
        .filter((p) => p.type === "refund" && p.status === "success")
        .reduce((s, p) => s + p.amount, 0),
    [myPayments],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Платежі та розрахунки"
        description="Історія транзакцій, повернень та статус розрахунків за вашими бронюваннями."
      />

      <div className="rounded-lg border bg-muted/35 p-4 text-xs leading-relaxed text-muted-foreground">
        <p className="font-semibold text-foreground">Модель розрахунків ROVVELA</p>
        <p className="mt-1">
          Оплата проживання здійснюється безпосередньо власнику при заселенні або за взаємною
          домовленістю (онлайн-списання картки платформою зараз не активне). У цьому розділі
          відображаються ваші реальні розрахунки за бронюваннями та зафіксовані повернення.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Сума активних і завершених бронювань" value={money(totalBookedValue)} />
        <StatCard label="Зафіксовані транзакції" value={myPayments.length} />
        <StatCard label="Повернення" value={money(totalRefunded)} />
      </div>

      <Panel title="Розрахунки за бронюваннями" bodyClass="p-0">
        {bookings.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            Поки немає бронювань для відображення розрахунків.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/30 text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Бронювання</th>
                  <th className="px-4 py-2.5 font-medium">Спосіб оплати</th>
                  <th className="px-4 py-2.5 font-medium">Статус розрахунку</th>
                  <th className="px-4 py-2.5 text-right font-medium">Сума</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {bookings.map((b) => {
                  const listing = app.listings.find((l) => l.id === b.listingId);
                  return (
                    <tr key={b.id} className="hover:bg-muted/20">
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">
                          {listing?.title ?? b.listingId}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {b.id} · {fmtDate(b.from)} — {fmtDate(b.to)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {DIRECT_PAYMENT_METHOD_LABELS[b.paymentMethod ?? "cash"]}
                      </td>
                      <td className="px-4 py-3">
                        <Pill
                          tone={
                            b.hostPaymentStatus === "owner_confirmed"
                              ? "success"
                              : b.status === "cancelled"
                                ? "neutral"
                                : "info"
                          }
                        >
                          {HOST_PAYMENT_STATUS_LABELS[b.hostPaymentStatus ?? "awaiting_onsite"]}
                        </Pill>
                      </td>
                      <td className="tabular px-4 py-3 text-right font-semibold">
                        {money(b.total, b.currency)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {myPayments.length > 0 && (
        <Panel title="Журнал платіжних операцій і повернень" bodyClass="p-0">
          <div className="divide-y">
            {myPayments.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-medium">
                    {p.type === "refund" ? "Повернення коштів" : "Оплата бронювання"} ·{" "}
                    <span className="font-mono text-xs text-muted-foreground">{p.bookingId}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {fmtDateTime(p.at)}
                    {p.provider ? ` · ${p.provider}` : ""}
                    {p.transferRef ? ` · № ${p.transferRef}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Pill tone={p.status === "success" ? "success" : p.status === "failed" ? "danger" : "warning"}>
                    {p.status}
                  </Pill>
                  <span className="tabular font-semibold">{money(p.amount, p.currency)}</span>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 8. TRAVELER PROFILE (Мій профіль + Підтримка)
// ---------------------------------------------------------------------------
export function TravelerProfile() {
  const app = useApp();
  const me = currentUser(app);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(me?.name ?? "");
  const [phone, setPhone] = useState(me?.phone ?? "");
  const [city, setCity] = useState(me?.city ?? "");
  const [about, setAbout] = useState(me?.about ?? "");
  const [uploading, setUploading] = useState(false);

  // Support tickets
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketText, setTicketText] = useState("");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!me) return;
    setName(me.name ?? "");
    setPhone(me.phone ?? "");
    setCity(me.city ?? "");
    setAbout(me.about ?? "");
  }, [me?.id, me?.name, me?.phone, me?.city, me?.about]);

  const myTickets = useMemo(
    () =>
      app.tickets
        .filter((t) => me && (t.userId === me.id || (me.uid && t.userUid === me.uid)))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [app.tickets, me],
  );

  if (!me) return null;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Вкажіть ім'я (щонайменше 2 символи)");
      return;
    }
    try {
      updateProfile(me.id, {
        name: name.trim(),
        phone: phone.trim(),
        city: city.trim(),
        about: about.trim(),
      });
      toast.success("Профіль збережено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося оновити профіль");
    }
  };

  const handleAvatarChange = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadUserAvatar(file);
      updateProfile(me.id, { avatarUrl: uploaded.url });
      toast.success("Фото профілю оновлено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося завантажити фото");
    } finally {
      setUploading(false);
    }
  };

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject.trim() || !ticketText.trim()) return;
    try {
      createTicket("traveler", ticketSubject.trim(), ticketText.trim());
      setTicketSubject("");
      setTicketText("");
      toast.success("Звернення надіслано до служби підтримки");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося створити звернення");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Мій профіль"
        description="Особисті дані, контактна інформація для власників, розсилки та звернення до підтримки."
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)]">
        <Panel title="Особисті дані">
          <div className="mb-5 flex items-center gap-4 border-b pb-4">
            {me.avatarUrl ? (
              <img
                src={me.avatarUrl}
                alt={me.name}
                className="size-14 rounded-lg border object-cover"
              />
            ) : (
              <Avatar name={me.name} className="size-14 text-base" />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{me.name}</p>
              <p className="truncate text-xs text-muted-foreground">{me.email}</p>
              <input
                ref={fileRef}
                type="file"
                accept={PHOTO_ACCEPT_ATTR}
                className="hidden"
                onChange={(e) => void handleAvatarChange(e.target.files?.[0])}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2 h-8"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
              >
                <Camera className="size-3.5" />
                {uploading ? "Завантаження…" : "Змінити фото"}
              </Button>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="grid gap-3.5 sm:grid-cols-2">
            <Field label="Ім'я та прізвище">
              <input
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Телефон">
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+380..."
                className={inputClass}
              />
            </Field>
            <Field label="Місто" className="sm:col-span-2">
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Київ, Львів, Одеса..."
                className={inputClass}
              />
            </Field>
            <Field label="Про себе" className="sm:col-span-2">
              <textarea
                rows={3}
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                placeholder="Коротко про ваші вподобання у подорожах"
                className={`${inputClass} h-auto py-2`}
              />
            </Field>
            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={Boolean(me.marketingConsent)}
                  onChange={(e) => {
                    updateMarketingConsent(e.target.checked);
                    toast.success("Налаштування розсилки оновлено");
                  }}
                  className="size-4 accent-primary"
                />
                Отримувати добірки нових об&apos;єктів і пропозицій ROVVELA
              </label>
              <Button type="submit">Зберегти зміни</Button>
            </div>
          </form>
        </Panel>

        {/* Support Panel */}
        <Panel title="Служба підтримки">
          <form onSubmit={handleCreateTicket} className="space-y-3">
            <Field label="Тема звернення">
              <input
                required
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
                placeholder="Питання щодо бронювання або профілю"
                className={inputClass}
              />
            </Field>
            <Field label="Повідомлення">
              <textarea
                required
                rows={3}
                value={ticketText}
                onChange={(e) => setTicketText(e.target.value)}
                placeholder="Опишіть, чим ми можемо допомогти..."
                className={`${inputClass} h-auto py-2`}
              />
            </Field>
            <Button type="submit" size="sm" className="w-full">
              <TicketIcon className="size-3.5" />
              Надіслати звернення
            </Button>
          </form>

          {myTickets.length > 0 && (
            <div className="mt-5 space-y-3 border-t pt-4">
              <p className="text-xs font-semibold text-muted-foreground">
                Мої звернення ({myTickets.length})
              </p>
              {myTickets.map((t) => (
                <div key={t.id} className="rounded-md border p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-semibold text-foreground">{t.subject}</p>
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
                  <div className="mt-2 space-y-1.5">
                    {t.messages.map((m, idx) => (
                      <div key={idx} className="rounded bg-muted/50 px-2.5 py-1.5">
                        <span className="font-medium text-foreground">
                          {m.from === "support" ? "Підтримка" : "Ви"}:
                        </span>{" "}
                        <span className="text-muted-foreground">{m.text}</span>
                      </div>
                    ))}
                  </div>
                  {t.status !== "resolved" && (
                    <div className="mt-2 flex gap-1.5">
                      <input
                        value={replyDrafts[t.id] ?? ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                        }
                        placeholder="Додати уточнення..."
                        className={`${inputClass} h-8 text-xs`}
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8"
                        onClick={() => {
                          const msg = (replyDrafts[t.id] ?? "").trim();
                          if (!msg) return;
                          replyUserTicket(t.id, msg);
                          setReplyDrafts((prev) => ({ ...prev, [t.id]: "" }));
                          toast.success("Повідомлення надіслано");
                        }}
                      >
                        Надіслати
                      </Button>
                    </div>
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

// ---------------------------------------------------------------------------
// 9. TRAVELER SECURITY (Безпека)
// ---------------------------------------------------------------------------
export function TravelerSecurity() {
  const app = useApp();
  const session = useAuthSession();
  const me = currentUser(app);
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error("Новий пароль має містити щонайменше 8 символів");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Паролі не співпадають");
      return;
    }
    setBusy(true);
    try {
      await updateUserPassword(newPassword);
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Пароль успішно оновлено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося змінити пароль");
    } finally {
      setBusy(false);
    }
  };

  const handleSendResetEmail = async () => {
    const email = session.email ?? me?.email ?? "";
    if (!email) return;
    setResetBusy(true);
    try {
      await sendPasswordReset(email);
      toast.success(`Лист для відновлення пароля надіслано на ${email}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося надіслати лист");
    } finally {
      setResetBusy(false);
    }
  };

  const handleSignOut = () => {
    void logoutAccount().then(() => {
      toast.success("Ви вийшли з облікового запису");
      void navigate({ to: "/" });
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Безпека та авторизація"
        description="Зміна пароля, статус підтвердження електронної пошти та керування сесією."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Зміна пароля">
          {!isSupabaseConfigured() ? (
            <div className="flex items-start gap-2.5 rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />
              <p>
                Зміна пароля виконується через Supabase Auth. Підключіть змінні середовища Supabase
                для активної сесії.
              </p>
            </div>
          ) : (
            <form onSubmit={(e) => void handlePasswordChange(e)} className="space-y-3.5">
              <Field label="Новий пароль" hint="Мінімум 8 символів">
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="Підтвердження нового пароля">
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={inputClass}
                />
              </Field>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button type="submit" disabled={busy}>
                  <Lock className="size-4" />
                  {busy ? "Оновлення…" : "Оновити пароль"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={resetBusy}
                  onClick={() => void handleSendResetEmail()}
                >
                  <KeyRound className="size-4" />
                  {resetBusy ? "Надсилання…" : "Надіслати лист скидання"}
                </Button>
              </div>
            </form>
          )}
        </Panel>

        <Panel title="Стан облікового запису та сесія">
          <KV k="Електронна пошта">{session.email ?? me?.email ?? "—"}</KV>
          <KV k="Підтвердження пошти">
            {session.emailVerified ? (
              <span className="inline-flex items-center gap-1.5 text-success">
                <MailCheck className="size-4" />
                Підтверджено
              </span>
            ) : (
              <span className="text-warning">Очікує підтвердження</span>
            )}
          </KV>
          <KV k="Роль доступу">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-4 text-primary" />
              {session.isAdmin
                ? "Адміністратор + Власник + Мандрівник"
                : session.canHost
                  ? "Власник + Мандрівник"
                  : "Мандрівник"}
            </span>
          </KV>
          <KV k="ID облікового запису">
            <span className="font-mono text-xs">{session.uid ?? me?.id ?? "—"}</span>
          </KV>

          <div className="mt-5 flex flex-wrap gap-2 border-t pt-4">
            <Button variant="outline" asChild size="sm">
              <Link to="/legal">Юридичні документи та конфіденційність</Link>
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleSignOut}
            >
              <LogOut className="size-4" />
              Вийти з облікового запису
            </Button>
          </div>
        </Panel>
      </div>
    </div>
  );
}
