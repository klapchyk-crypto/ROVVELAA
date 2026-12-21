import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  CalendarCheck,
  Heart,
  MessageSquare,
  Search,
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
import { LanguageSwitcher } from "@/modules/shared/ui/language-switcher";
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
 * Clean 4-Screen Airbnb-style Personal Account Shell.
 * 4 clean desktop links: Бронювання · Обране · Повідомлення · Профіль.
 * 5-tab mobile bottom bar: Пошук · Обране · Бронювання · Чати · Профіль.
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
        (t) => (t.travelerId === me.id || (me.uid && t.travelerUid === me.uid)) && t.unread,
      ).length +
      app.notifications.filter(
        (n) =>
          (n.userId === me.id || (me.uid && n.userUid === me.uid)) &&
          (!n.role || n.role === "traveler") &&
          !n.read,
      ).length
    : 0;

  const navItems: NavItem[] = [
    {
      to: "/account/bookings",
      label: t("traveler.nav.bookings"),
      icon: CalendarCheck,
      badge: activeCount,
      aliases: ["/account", "/account/trips", "/account/history", "/account/payments", "/trips"],
    },
    {
      to: "/account/favorites",
      label: t("traveler.nav.favorites"),
      icon: Heart,
      badge: app.favorites.length,
      aliases: ["/favorites"],
    },
    {
      to: "/account/messages",
      label: t("traveler.nav.messages"),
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

  const mobileTabs: NavItem[] = [
    { to: "/", label: t("traveler.nav.search"), icon: Search, exact: true },
    navItems[1]!,
    navItems[0]!,
    { ...navItems[2]!, label: t("traveler.nav.chatsShort") },
    navItems[3]!,
  ];

  return (
    <AuthRoleGate requiredRole="traveler" productLabel="ROVVELA">
      <div className="rovvela-canvas flex min-h-screen flex-col text-neutral-950">
        {/* Clean 3-Zone Top Bar: Brand — 4 Single-Line Links — Language + Profile Menu */}
        <header className="glass-nav sticky top-0 z-30 border-b">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8 2xl:max-w-7xl">
            <Link
              to="/"
              search={{}}
              className="font-display text-lg font-bold tracking-tight text-neutral-950 whitespace-nowrap shrink-0 transition-opacity hover:opacity-80"
            >
              ROVVELA
            </Link>

            <nav aria-label="Особиста навігація" className="hidden items-center gap-7 md:flex">
              {navItems.map((item) => {
                const active =
                  item.to === "/account/bookings"
                    ? pathname === "/account" ||
                      pathname === "/account/" ||
                      pathname.startsWith("/account/bookings") ||
                      pathname.startsWith("/account/trips") ||
                      pathname.startsWith("/account/history") ||
                      pathname.startsWith("/account/payments")
                    : isMatch(pathname, item);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={cn(
                      "relative inline-flex h-16 items-center gap-1.5 text-sm whitespace-nowrap shrink-0 transition-colors",
                      active
                        ? "font-semibold text-neutral-950 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[#0F4C45]"
                        : "font-medium text-neutral-600 hover:text-neutral-950",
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

            <div className="flex shrink-0 items-center gap-2">
              <LanguageSwitcher compact />
              <RoleMenu compact />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-24 sm:px-6 lg:px-8 md:pb-14 2xl:max-w-7xl">
          {children ?? <Outlet />}
        </main>

        <nav
          data-testid="traveler-mobile-bottom-nav"
          aria-label="Швидка навігація"
          className="glass-nav pb-safe fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 border-t md:hidden"
        >
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active =
              tab.to === "/account/bookings"
                ? pathname === "/account" ||
                  pathname === "/account/" ||
                  pathname.startsWith("/account/bookings") ||
                  pathname.startsWith("/account/trips") ||
                  pathname.startsWith("/account/history") ||
                  pathname.startsWith("/account/payments")
                : isMatch(pathname, tab);
            return (
              <Link
                key={tab.to}
                to={tab.to}
                {...(tab.to === "/" ? { search: {} } : {})}
                className={cn(
                  "flex min-h-[44px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                  active ? "font-semibold text-[#0F4C45]" : "text-neutral-500",
                )}
              >
                <span className="relative">
                  <Icon className="size-5" />
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 grid min-w-4 place-items-center rounded-full bg-[#0F4C45] px-1 text-[9px] font-bold text-white tabular-nums">
                      {tab.badge > 9 ? "9+" : tab.badge}
                    </span>
                  )}
                </span>
                <span className="truncate">{tab.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </AuthRoleGate>
  );
}
