import { Link, Outlet, useLocation } from "@tanstack/react-router";
import {
  Bell,
  CalendarCheck,
  Compass,
  CreditCard,
  Heart,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  Shield,
  UserRound,
} from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  currentUser,
  isTravelerOfRecord,
  useApp,
} from "../shared/store";
import { DashboardShell, type NavItem } from "../shared/ui/dashboard-shell";

const SECTION_TITLES: Record<string, string> = {
  "/account": "Головна",
  "/account/bookings": "Мої бронювання",
  "/trips": "Мої бронювання",
  "/account/trips": "Мої поїздки",
  "/account/favorites": "Обране",
  "/favorites": "Обране",
  "/account/messages": "Повідомлення",
  "/account/notifications": "Сповіщення",
  "/account/payments": "Платежі",
  "/account/profile": "Мій профіль",
  "/profile": "Мій профіль",
  "/account/security": "Безпека",
};

export function TravelerLayout({ children }: { children?: ReactNode }) {
  const app = useApp();
  const { pathname } = useLocation();
  const me = currentUser(app);

  const myBookings = app.bookings.filter((b) => isTravelerOfRecord(b, me));
  const activeBookingsCount = myBookings.filter(
    (b) =>
      b.status === "pending" ||
      b.status === "confirmed" ||
      b.status === "checked_in" ||
      b.status === "awaiting_stay_confirmation",
  ).length;

  const myThreads = app.threads.filter(
    (t) =>
      me &&
      (t.travelerId === me.id || (me.uid && t.travelerUid === me.uid)),
  );
  const unreadMessages = myThreads.filter((t) => {
    const last = t.messages.at(-1);
    return t.unread && last?.from === "host";
  }).length;

  const myNotifications = app.notifications.filter(
    (n) =>
      me &&
      (n.role === "traveler" || !n.link?.startsWith("/host")) &&
      (n.userId === me.id || (me.uid && n.userUid === me.uid)),
  );
  const unreadNotifications = myNotifications.filter((n) => !n.read).length;

  const nav: NavItem[] = [
    { to: "/account", label: "Головна", icon: LayoutDashboard, group: "Подорожі" },
    {
      to: "/account/bookings",
      label: "Мої бронювання",
      icon: CalendarCheck,
      badge: activeBookingsCount,
      aliases: ["/trips"],
    },
    { to: "/account/trips", label: "Мої поїздки", icon: Compass },
    {
      to: "/account/favorites",
      label: "Обране",
      icon: Heart,
      ...(app.favorites.length > 0 ? { badge: app.favorites.length } : {}),
      aliases: ["/favorites"],
    },
    {
      to: "/account/messages",
      label: "Повідомлення",
      icon: MessageSquare,
      badge: unreadMessages,
      group: "Комунікація",
    },
    {
      to: "/account/notifications",
      label: "Сповіщення",
      icon: Bell,
      badge: unreadNotifications,
    },
    { to: "/account/payments", label: "Платежі", icon: CreditCard, group: "Акаунт" },
    {
      to: "/account/profile",
      label: "Мій профіль",
      icon: UserRound,
      aliases: ["/profile"],
    },
    { to: "/account/security", label: "Безпека", icon: Shield },
  ];

  const mobileBottomNav: NavItem[] = [
    { to: "/account", label: "Головна", icon: LayoutDashboard },
    {
      to: "/account/bookings",
      label: "Бронювання",
      icon: CalendarCheck,
      badge: activeBookingsCount,
      aliases: ["/trips"],
    },
    { to: "/account/favorites", label: "Обране", icon: Heart, aliases: ["/favorites"] },
    { to: "/account/messages", label: "Чати", icon: MessageSquare, badge: unreadMessages },
  ];

  const moreNav: NavItem[] = [
    { to: "/account/trips", label: "Мої поїздки", icon: Compass },
    { to: "/account/notifications", label: "Сповіщення", icon: Bell, badge: unreadNotifications },
    { to: "/account/payments", label: "Платежі", icon: CreditCard },
    { to: "/account/profile", label: "Мій профіль", icon: UserRound, aliases: ["/profile"] },
    { to: "/account/security", label: "Безпека", icon: Shield },
  ];

  const normalizedPath =
    pathname.endsWith("/") && pathname.length > 1 ? pathname.slice(0, -1) : pathname;
  const sectionTitle = SECTION_TITLES[normalizedPath] ?? "Кабінет мандрівника";

  return (
    <DashboardShell
      product="TRAVELER"
      home="/account"
      role="traveler"
      nav={nav}
      mobileBottomNav={mobileBottomNav}
      moreNav={moreNav}
      moreTitle="Кабінет мандрівника"
      topbar={
        <>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground lg:hidden">
              {sectionTitle}
            </p>
            <p className="hidden truncate text-xs text-muted-foreground lg:block">
              Кабінет мандрівника · {sectionTitle}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            asChild
            className="relative size-9 shrink-0"
            aria-label="Сповіщення"
          >
            <Link to="/account/notifications">
              <Bell className="size-4" />
              {unreadNotifications > 0 && (
                <span className="tabular absolute right-1 top-1 grid min-w-4 place-items-center rounded bg-primary px-1 text-[10px] font-semibold leading-4 text-primary-foreground">
                  {unreadNotifications > 99 ? "99+" : unreadNotifications}
                </span>
              )}
            </Link>
          </Button>
          <Button size="sm" variant="outline" asChild className="h-9 shrink-0 px-2.5 sm:px-3">
            <Link to="/">
              <MapPin className="size-3.5" />
              <span className="hidden sm:inline">Знайти житло</span>
            </Link>
          </Button>
        </>
      }
    >
      {children ?? <Outlet />}
    </DashboardShell>
  );
}
