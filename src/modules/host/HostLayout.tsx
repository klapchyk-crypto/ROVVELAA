import { Link, Outlet, useLocation } from "@tanstack/react-router";
import {
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  LifeBuoy,
  MessageSquare,
  PlusCircle,
  Settings,
  Star,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { isListingDeleted } from "../shared/rules";
import {
  currentUser,
  isHostOfRecord,
  isOwnerOfListing,
  startNewDraft,
  useApp,
} from "../shared/store";
import { DashboardShell, type NavItem } from "../shared/ui/dashboard-shell";

const SECTION_TITLES: Record<string, string> = {
  "/host": "Головна панель",
  "/host/listings": "Мої об'єкти",
  "/host/add": "Додати об'єкт",
  "/host/calendar": "Календар і ціни",
  "/host/bookings": "Бронювання",
  "/host/messages": "Повідомлення",
  "/host/notifications": "Сповіщення",
  "/host/income": "Фінанси та виплати",
  "/host/analytics": "Аналітика",
  "/host/reviews": "Відгуки",
  "/host/settings": "Профіль і документи",
  "/host/support": "Служба підтримки",
};

export function HostLayout() {
  const app = useApp();
  const { pathname } = useLocation();
  const me = currentUser(app);

  const myListings = app.listings.filter((l) => !isListingDeleted(l) && isOwnerOfListing(l, me));
  const myIds = new Set(myListings.map((l) => l.id));
  const pendingBookings = app.bookings.filter(
    (b) =>
      myIds.has(b.listingId) &&
      (b.status === "pending" || b.status === "awaiting_stay_confirmation"),
  ).length;
  const unreadThreads = app.threads.filter((t) => myIds.has(t.listingId) && t.unread).length;

  const hostNotices = app.notices.filter(
    (n) =>
      n.hostId === me?.id ||
      (me && (n.hostUid === me.uid || n.hostUid === me.id)),
  );
  const hostAppNotifs = app.notifications.filter(
    (n) =>
      (n.role === "host" || n.link?.startsWith("/host")) &&
      (n.userId === me?.id || (me && (n.userUid === me.uid || n.userUid === me.id))),
  );
  const unreadNoticeIds = new Set<string>();
  for (const n of hostNotices) {
    if (!n.read) unreadNoticeIds.add(n.id);
  }
  for (const n of hostAppNotifs) {
    if (!n.read) unreadNoticeIds.add(n.id);
  }
  const unreadNotices = unreadNoticeIds.size;

  const unpaidCommissions = (app.commissionEntries ?? []).filter(
    (c) =>
      isHostOfRecord(c, me) &&
      (c.status === "unpaid" ||
        c.status === "accrued" ||
        c.status === "overdue" ||
        c.status === "partial"),
  ).length;

  const openHostTickets = app.tickets.filter(
    (t) =>
      me &&
      t.status !== "resolved" &&
      (t.userId === me.id || (me.uid && t.userUid === me.uid)),
  ).length;

  const nav: NavItem[] = [
    { to: "/host", label: "Головна панель", icon: LayoutDashboard, group: "Об'єкти" },
    { to: "/host/listings", label: "Мої об'єкти", icon: Building2 },
    { to: "/host/add", label: "Додати об'єкт", icon: PlusCircle },
    { to: "/host/calendar", label: "Календар і ціни", icon: CalendarDays, group: "Операції" },
    { to: "/host/bookings", label: "Бронювання", icon: ClipboardList, badge: pendingBookings },
    { to: "/host/messages", label: "Повідомлення", icon: MessageSquare, badge: unreadThreads, group: "Комунікація" },
    { to: "/host/notifications", label: "Сповіщення", icon: Bell, badge: unreadNotices },
    { to: "/host/reviews", label: "Відгуки", icon: Star },
    {
      to: "/host/income",
      label: "Фінанси та виплати",
      icon: Wallet,
      badge: unpaidCommissions,
      group: "Фінанси та ріст",
    },
    { to: "/host/analytics", label: "Аналітика", icon: BarChart3 },
    { to: "/host/settings", label: "Профіль і документи", icon: Settings, group: "Акаунт" },
    { to: "/host/support", label: "Служба підтримки", icon: LifeBuoy, badge: openHostTickets },
  ];

  // Mobile-first bottom tab bar (4 core sections + "Ще" drawer)
  const mobileBottomNav: NavItem[] = [
    { to: "/host", label: "Огляд", icon: LayoutDashboard },
    { to: "/host/listings", label: "Об'єкти", icon: Building2 },
    { to: "/host/calendar", label: "Календар", icon: CalendarDays },
    { to: "/host/bookings", label: "Бронювання", icon: ClipboardList, badge: pendingBookings },
  ];

  const moreNav: NavItem[] = [
    { to: "/host/messages", label: "Повідомлення", icon: MessageSquare, badge: unreadThreads },
    { to: "/host/notifications", label: "Сповіщення", icon: Bell, badge: unreadNotices },
    { to: "/host/add", label: "Додати об'єкт", icon: PlusCircle },
    { to: "/host/income", label: "Фінанси та виплати", icon: Wallet, badge: unpaidCommissions },
    { to: "/host/analytics", label: "Аналітика", icon: BarChart3 },
    { to: "/host/reviews", label: "Відгуки", icon: Star },
    { to: "/host/settings", label: "Профіль і документи", icon: Settings },
    { to: "/host/support", label: "Служба підтримки", icon: LifeBuoy, badge: openHostTickets },
  ];

  const normalizedPath =
    pathname.endsWith("/") && pathname.length > 1 ? pathname.slice(0, -1) : pathname;
  const sectionTitle = SECTION_TITLES[normalizedPath] ?? "Кабінет власника";

  return (
    <DashboardShell
      product="HOST"
      home="/host"
      role="host"
      nav={nav}
      mobileBottomNav={mobileBottomNav}
      moreNav={moreNav}
      moreTitle="Меню власника"
      topbar={
        <>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground lg:hidden">
              {sectionTitle}
            </p>
            <p className="hidden truncate text-xs text-muted-foreground lg:block">
              ROVVELA HOST · {sectionTitle}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            asChild
            className="relative size-9 shrink-0"
            aria-label="Сповіщення"
          >
            <Link to="/host/notifications">
              <Bell className="size-4" />
              {unreadNotices > 0 && (
                <span className="tabular absolute right-1 top-1 grid min-w-4 place-items-center rounded bg-primary px-1 text-[10px] font-semibold leading-4 text-primary-foreground">
                  {unreadNotices > 99 ? "99+" : unreadNotices}
                </span>
              )}
            </Link>
          </Button>
          <Button
            size="sm"
            asChild
            className="h-9 shrink-0 px-2.5 sm:px-3.5"
            onClick={() => startNewDraft()}
          >
            <Link to="/host/add">
              <PlusCircle className="size-4" />
              <span className="hidden sm:inline">Додати об&apos;єкт</span>
              <span className="sr-only sm:hidden">Додати об&apos;єкт</span>
            </Link>
          </Button>
        </>
      }
    >
      <Outlet />
    </DashboardShell>
  );
}
