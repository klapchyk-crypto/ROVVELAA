import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  CalendarCheck,
  Compass,
  Heart,
  Luggage,
  MessageSquare,
  Search,
  UserRound,
} from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
  currentUser,
  isTravelerOfRecord,
  useApp,
} from "@/modules/shared/store";
import { RoleMenu } from "@/modules/shared/ui/role-menu";
import { AuthRoleGate } from "../shared/AuthRoleGate";

interface NavLinkItem {
  to: string;
  label: string;
  icon: typeof Compass;
  exact?: boolean;
  aliases?: string[];
  badge?: number;
}

function isLinkActive(pathname: string, item: Pick<NavLinkItem, "to" | "exact" | "aliases">) {
  const paths = [item.to, ...(item.aliases ?? [])];
  for (const p of paths) {
    if (item.exact) {
      if (pathname === p || pathname === `${p}/`) return true;
    } else if (pathname === p || pathname.startsWith(`${p}/`)) {
      return true;
    }
  }
  return false;
}

/**
 * Unified Airbnb-style Personal User Shell.
 * No separate bloated "Traveler Cabinet" — clean single-row top navigation + unified RoleMenu
 * and 5-tab mobile bottom bar (Пошук · Обране · Бронювання · Повідомлення · Профіль).
 */
export function TravelerLayout({ children }: { children?: ReactNode }) {
  const app = useApp();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const me = currentUser(app);
  const myBookings = me ? app.bookings.filter((b) => isTravelerOfRecord(b, me) && !b.isTest) : [];
  const activeCount = myBookings.filter((b) =>
    ["pending", "awaiting_payment", "confirmed", "checked_in", "awaiting_stay_confirmation"].includes(
      b.status,
    ),
  ).length;
  const unreadMessages = me
    ? app.threads.filter(
        (t) => (t.travelerId === me.id || (me.uid && t.travelerUid === me.uid)) && t.unread,
      ).length
    : 0;
  const unreadNotifs = me
    ? app.notifications.filter(
        (n) =>
          (n.userId === me.id || (me.uid && n.userUid === me.uid)) &&
          (!n.role || n.role === "traveler") &&
          !n.read,
      ).length
    : 0;

  const navItems: NavLinkItem[] = [
    {
      to: "/account/bookings",
      label: "Мої бронювання",
      icon: CalendarCheck,
      badge: activeCount,
      aliases: ["/trips", "/account/trips", "/account/history", "/account"],
      exact: false,
    },
    {
      to: "/account/favorites",
      label: "Обране",
      icon: Heart,
      badge: app.favorites.length,
      aliases: ["/favorites"],
    },
    {
      to: "/account/messages",
      label: "Повідомлення",
      icon: MessageSquare,
      badge: unreadMessages,
    },
    {
      to: "/account/notifications",
      label: "Сповіщення",
      icon: Bell,
      badge: unreadNotifs,
    },
    {
      to: "/account/profile",
      label: "Мій профіль",
      icon: UserRound,
      aliases: ["/profile", "/account/security", "/account/support", "/account/payments"],
    },
  ];

  // Airbnb-style 5-tab mobile bottom navigation: Пошук · Обране · Бронювання · Повідомлення · Профіль
  const mobileTabs: NavLinkItem[] = [
    { to: "/", label: "Пошук", icon: Search, exact: true },
    {
      to: "/account/favorites",
      label: "Обране",
      icon: Heart,
      badge: app.favorites.length,
      aliases: ["/favorites"],
    },
    {
      to: "/account/bookings",
      label: "Бронювання",
      icon: Luggage,
      badge: activeCount,
      aliases: ["/trips", "/account/trips", "/account/history"],
    },
    {
      to: "/account/messages",
      label: "Повідомлення",
      icon: MessageSquare,
      badge: unreadMessages,
    },
    {
      to: "/account/profile",
      label: "Профіль",
      icon: UserRound,
      aliases: [
        "/profile",
        "/account",
        "/account/security",
        "/account/support",
        "/account/payments",
        "/account/notifications",
      ],
    },
  ];

  return (
    <AuthRoleGate requiredRole="traveler" productLabel="ROVVELA">
      <div className="rovvela-canvas flex min-h-screen flex-col text-neutral-950">
        {/* Clean 3-Zone Top Navigation Bar */}
        <header className="glass-nav sticky top-0 z-30 border-b">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6 lg:px-8">
            <Link
              to="/"
              search={{}}
              className="font-display text-lg font-bold tracking-tight text-neutral-950 whitespace-nowrap shrink-0 transition-opacity hover:opacity-80"
            >
              ROVVELA
            </Link>

            {/* Desktop Horizontal Navigation */}
            <nav
              aria-label="Особиста навігація"
              className="hidden items-center gap-1 lg:flex"
            >
              {navItems.map((item) => {
                const active =
                  item.to === "/account/bookings"
                    ? pathname === "/account/bookings" ||
                      pathname.startsWith("/account/bookings/") ||
                      pathname === "/account/trips" ||
                      pathname === "/trips"
                    : isLinkActive(pathname, item);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={cn(
                      "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm whitespace-nowrap shrink-0 transition-all",
                      active
                        ? "bg-white/90 font-semibold text-neutral-950 shadow-xs"
                        : "text-neutral-700 hover:bg-white/55 hover:text-neutral-950",
                    )}
                  >
                    <span>{item.label}</span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="tabular-nums text-xs font-semibold text-[#0F4C45]">
                        {item.badge > 99 ? "99+" : item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Right Actions: Map shortcut + single unified Airbnb Profile Menu */}
            <div className="flex shrink-0 items-center gap-2">
              <Link
                to="/"
                search={{}}
                className="glass-soft hidden min-h-[40px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-neutral-800 whitespace-nowrap transition-all hover:bg-white/85 sm:inline-flex"
              >
                <Compass className="size-3.5 text-[#0F4C45]" />
                <span>Карта житла</span>
              </Link>
              <RoleMenu compact />
            </div>
          </div>
        </header>

        {/* Main Content Canvas */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 sm:px-6 lg:px-8 lg:pb-12">
          {children ?? <Outlet />}
        </main>

        {/* Unified Fixed Mobile Bottom Navigation (5 Airbnb-style Tabs) */}
        <nav
          data-testid="traveler-mobile-bottom-nav"
          aria-label="Швидка навігація"
          className="glass-nav pb-safe fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 border-t lg:hidden"
        >
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active =
              tab.to === "/account/profile"
                ? pathname === "/account" ||
                  pathname === "/account/" ||
                  pathname.startsWith("/account/profile") ||
                  pathname.startsWith("/account/security") ||
                  pathname.startsWith("/account/support") ||
                  pathname.startsWith("/account/notifications")
                : isLinkActive(pathname, tab);
            return (
              <Link
                key={tab.to}
                to={tab.to}
                {...(tab.to === "/" ? { search: {} } : {})}
                className={cn(
                  "flex min-h-[44px] flex-col items-center justify-center gap-1 text-[10px] font-medium tracking-tight transition-colors",
                  active ? "font-semibold text-[#0F4C45]" : "text-neutral-600",
                )}
              >
                <span className="relative">
                  <Icon className={cn("size-5 transition-transform", active && "scale-105")} />
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 grid min-w-4 place-items-center rounded-full bg-[#0F4C45] px-1 text-[9px] font-bold text-white tabular-nums">
                      {tab.badge > 9 ? "9+" : tab.badge}
                    </span>
                  )}
                </span>
                <span className="max-w-full truncate px-1">{tab.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </AuthRoleGate>
  );
}
