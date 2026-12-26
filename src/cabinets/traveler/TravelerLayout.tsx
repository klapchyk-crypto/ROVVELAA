import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  CalendarCheck,
  Heart,
  Home,
  MessageSquare,
  Mountain,
  Search,
  Settings,
  UserRound,
} from "lucide-react";
import type { ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  canUseTestMode,
  currentUser,
  isTravelerOfRecord,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";
import { RoleMenu } from "@/modules/shared/ui/role-menu";
import { AuthRoleGate } from "../shared/AuthRoleGate";

interface NavItem {
  to: string;
  label: string;
  icon: typeof CalendarCheck;
  exact?: boolean;
  aliases?: string[];
  badge?: number;
}

function isMatch(pathname: string, item: NavItem): boolean {
  const targets = [item.to, ...(item.aliases ?? [])];
  for (const t of targets) {
    if (item.exact) {
      if (pathname === t || pathname === `${t}/`) return true;
    } else if (pathname === t || pathname.startsWith(`${t}/`)) {
      return true;
    }
  }
  return false;
}

/**
 * Modern Airbnb-style Personal Account Shell with compact left sidebar on desktop
 * and 5-tab mobile bottom bar.
 */
export function TravelerLayout({ children }: { children?: ReactNode }) {
  const app = useApp();
  const { t } = useI18n();
  const session = useAuthSession();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const me = currentUser(app);
  const includeTest = canUseTestMode(app, session);
  const activeCount = me
    ? app.bookings.filter(
        (b) =>
          (includeTest || !b.isTest) &&
          isTravelerOfRecord(b, me) &&
          ["pending", "awaiting_payment", "confirmed", "checked_in", "awaiting_stay_confirmation"].includes(
            b.status,
          ),
      ).length
    : 0;

  const unreadInbox = me
    ? app.threads.filter(
        (tr) => (tr.travelerId === me.id || (me.uid && tr.travelerUid === me.uid)) && tr.unread,
      ).length +
      app.notifications.filter(
        (n) =>
          (n.userId === me.id || (me.uid && n.userUid === me.uid)) &&
          (!n.role || n.role === "traveler") &&
          !n.read,
      ).length
    : 0;

  const isBookingRoute = (path: string) =>
    path === "/account" ||
    path === "/account/" ||
    path.startsWith("/account/bookings") ||
    path.startsWith("/account/trips") ||
    path.startsWith("/account/history") ||
    path.startsWith("/account/payments");

  const sidebarItems: NavItem[] = [
    {
      to: "/account/profile",
      label: t("roleMenu.profile"),
      icon: UserRound,
      aliases: ["/profile"],
    },
    {
      to: "/account/bookings",
      label: t("roleMenu.myBookings"),
      icon: CalendarCheck,
      badge: activeCount,
      aliases: ["/account", "/account/trips", "/account/history", "/account/payments", "/trips"],
    },
    {
      to: "/account/favorites",
      label: t("roleMenu.favorites"),
      icon: Heart,
      badge: app.favorites.length,
      aliases: ["/favorites"],
    },
    {
      to: "/account/messages",
      label: t("roleMenu.messages"),
      icon: MessageSquare,
      badge: unreadInbox,
      aliases: ["/account/notifications"],
    },
    {
      to: "/account/security",
      label: t("bookingUi.settings"),
      icon: Settings,
      aliases: ["/account/support"],
    },
  ];

  const canOpenHost = Boolean(session.canHost || session.isAdmin || me?.canHost || me?.role === "host" || me?.role === "admin");

  const mobileTabs: NavItem[] = [
    { to: "/", label: t("traveler.nav.search"), icon: Search, exact: true },
    {
      to: "/account/favorites",
      label: t("traveler.nav.favorites"),
      icon: Heart,
      badge: app.favorites.length,
      aliases: ["/favorites"],
    },
    {
      to: "/account/bookings",
      label: t("traveler.nav.bookings"),
      icon: CalendarCheck,
      badge: activeCount,
      aliases: ["/account", "/account/trips"],
    },
    {
      to: "/account/messages",
      label: t("traveler.nav.chatsShort"),
      icon: MessageSquare,
      badge: unreadInbox,
      aliases: ["/account/notifications"],
    },
    {
      to: "/account/profile",
      label: t("traveler.nav.profile"),
      icon: UserRound,
      aliases: ["/profile", "/account/security", "/account/support"],
    },
  ];

  return (
    <AuthRoleGate requiredRole="traveler" productLabel="ROVVELA">
      <div className="flex min-h-screen flex-col bg-[#F4F7FB] text-slate-950">
        {/* Clean Top Navigation Bar */}
        <header className="pt-safe sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-6">
              <Link
                to="/"
                search={{}}
                className="inline-flex shrink-0 items-center gap-2 font-display text-lg font-extrabold tracking-tight text-slate-950 whitespace-nowrap transition-opacity hover:opacity-80"
              >
                <span className="grid size-8 place-items-center rounded-xl bg-[#1A6EF5]/10 text-[#1A6EF5]">
                  <Mountain className="size-4" />
                </span>
                <span>ROVVELA</span>
              </Link>

              <Link
                to="/about"
                className="hidden text-sm font-medium text-slate-600 transition-colors hover:text-slate-950 sm:inline-block"
              >
                {t("bookingUi.about")}
              </Link>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <RoleMenu compact />
            </div>
          </div>
        </header>

        {/* Body: Compact Left Sidebar (Desktop) + Main Workspace */}
        <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 pt-6 pb-24 sm:px-6 lg:px-8 md:pb-14">
          <aside
            aria-label="Навігація акаунта"
            className="hidden w-60 shrink-0 md:block"
          >
            <div className="sticky top-22 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-[0_8px_24px_-16px_rgba(15,23,42,0.12)]">
              <nav className="space-y-1">
                {sidebarItems.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.to === "/account/bookings"
                      ? isBookingRoute(pathname)
                      : isMatch(pathname, item);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={cn(
                        "flex min-h-[44px] items-center justify-between gap-2.5 rounded-xl px-3.5 py-2 text-sm transition-colors",
                        active
                          ? "bg-[#EFF6FF] font-semibold text-[#1A6EF5]"
                          : "font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-950",
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <Icon className={cn("size-4 shrink-0", active ? "text-[#1A6EF5]" : "text-slate-500")} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge !== undefined && item.badge > 0 && (
                        <span
                          className={cn(
                            "tabular-nums text-xs font-semibold",
                            active ? "text-[#1A6EF5]" : "text-slate-400",
                          )}
                        >
                          {item.badge > 99 ? "99+" : item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>

              <div className="my-3 border-t border-slate-100" />

              <Link
                to={canOpenHost ? "/host" : "/account/profile"}
                className="flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950"
              >
                <Home className="size-4 shrink-0 text-slate-500" />
                <span className="truncate">{t("bookingUi.forOwners")}</span>
              </Link>
            </div>
          </aside>

          <main className="min-w-0 flex-1">{children ?? <Outlet />}</main>
        </div>

        {/* Mobile Bottom Navigation */}
        <nav
          data-testid="traveler-mobile-bottom-nav"
          aria-label="Швидка навігація"
          className="pb-safe fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 border-t border-slate-200/90 bg-white/95 backdrop-blur-md md:hidden"
        >
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active =
              tab.to === "/account/bookings" ? isBookingRoute(pathname) : isMatch(pathname, tab);
            return (
              <Link
                key={tab.to}
                to={tab.to}
                {...(tab.to === "/" ? { search: {} } : {})}
                className={cn(
                  "flex min-h-[44px] flex-col items-center justify-center gap-1 px-0.5 text-[12px] leading-tight font-medium transition-colors",
                  active ? "font-semibold text-[#1A6EF5]" : "text-slate-500",
                )}
              >
                <span className="relative">
                  <Icon className="size-5" />
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 grid min-w-4 place-items-center rounded-full bg-[#1A6EF5] px-1 text-[10px] font-bold text-white tabular-nums">
                      {tab.badge > 9 ? "9+" : tab.badge}
                    </span>
                  )}
                </span>
                <span className="max-w-full truncate">{tab.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </AuthRoleGate>
  );
}
