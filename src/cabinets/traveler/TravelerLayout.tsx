import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  CalendarCheck,
  Compass,
  Heart,
  Home,
  KeyRound,
  LogOut,
  Luggage,
  Menu,
  MessageSquare,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import {
  currentUser,
  isTravelerOfRecord,
  logoutAccount,
  setRole,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";
import { AuthRoleGate } from "../shared/AuthRoleGate";
import { UserAvatar } from "../shared/primitives";

interface NavLinkItem {
  to: string;
  label: string;
  icon: typeof Home;
  exact?: boolean;
  aliases?: string[];
  badge?: number;
}

function isLinkActive(pathname: string, item: Pick<NavLinkItem, "to" | "exact" | "aliases">) {
  const paths = [item.to, ...(item.aliases ?? [])];
  for (const p of paths) {
    if (item.exact) {
      if (pathname === p) return true;
    } else if (pathname === p || pathname.startsWith(`${p}/`)) {
      return true;
    }
  }
  return false;
}

/**
 * Airbnb-inspired Traveler Cabinet Layout:
 * Clean crisp horizontal top bar, warm neutral content canvas, and thumb-friendly mobile bottom nav.
 */
export function TravelerLayout({ children }: { children?: ReactNode }) {
  const app = useApp();
  const session = useAuthSession();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [drawerOpen, setDrawerOpen] = useState(false);

  const me = currentUser(app);
  const myBookings = me ? app.bookings.filter((b) => isTravelerOfRecord(b, me) && !b.isTest) : [];
  const activeCount = myBookings.filter((b) =>
    ["pending", "awaiting_payment", "confirmed", "checked_in", "awaiting_stay_confirmation"].includes(
      b.status,
    ),
  ).length;
  const unreadMessages = me
    ? app.threads.filter((t) => t.travelerId === me.id && t.unread).length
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
    { to: "/account", label: "Головна", icon: Home, exact: true },
    {
      to: "/account/bookings",
      label: "Бронювання",
      icon: CalendarCheck,
      badge: activeCount,
      aliases: ["/trips"],
    },
    { to: "/account/trips", label: "Поїздки", icon: Luggage, aliases: ["/account/history"] },
    {
      to: "/account/favorites",
      label: "Обране",
      icon: Heart,
      badge: app.favorites.length,
      aliases: ["/favorites"],
    },
    { to: "/account/messages", label: "Повідомлення", icon: MessageSquare, badge: unreadMessages },
    { to: "/account/notifications", label: "Сповіщення", icon: Bell, badge: unreadNotifs },
    {
      to: "/account/profile",
      label: "Профіль",
      icon: UserRound,
      aliases: ["/profile", "/account/security", "/account/support", "/account/payments"],
    },
  ];

  const mobileTabs = [
    { to: "/account", label: "Головна", icon: Home, exact: true },
    {
      to: "/account/bookings",
      label: "Бронювання",
      icon: CalendarCheck,
      badge: activeCount,
      aliases: ["/trips"],
    },
    { to: "/account/trips", label: "Поїздки", icon: Luggage },
    { to: "/account/favorites", label: "Обране", icon: Heart, aliases: ["/favorites"] },
    { to: "/account/profile", label: "Профіль", icon: UserRound, aliases: ["/profile"] },
  ];

  const handleSignOut = () => {
    setDrawerOpen(false);
    void logoutAccount().then(() => {
      toast.success("Ви вийшли з облікового запису");
      void navigate({ to: "/", search: {} });
    });
  };

  return (
    <AuthRoleGate requiredRole="traveler" productLabel="Кабінет мандрівника">
      <div className="flex min-h-screen flex-col bg-[#FAFAFA] text-neutral-900">
        {/* Clean 3-Zone Top Navigation Bar */}
        <header className="sticky top-0 z-30 border-b border-neutral-200/80 bg-white/95 backdrop-blur-sm">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
            {/* Zone 1: Wordmark */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                aria-label="Відкрити меню кабінету"
                onClick={() => setDrawerOpen(true)}
                className="grid size-9 place-items-center rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50 lg:hidden"
              >
                <Menu className="size-4" />
              </button>
              <Link
                to="/account"
                className="font-display text-lg font-bold tracking-tight text-neutral-950 whitespace-nowrap shrink-0"
              >
                ROVVELA
              </Link>
            </div>

            {/* Zone 2: Horizontal Clean Typography Navigation */}
            <nav
              aria-label="Навігація кабінету мандрівника"
              className="hidden items-center gap-1 lg:flex"
            >
              {navItems.map((item) => {
                const active = isLinkActive(pathname, item);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm whitespace-nowrap shrink-0 transition-colors",
                      active
                        ? "bg-neutral-100 font-semibold text-neutral-950"
                        : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950",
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

            {/* Zone 3: Quick Actions & Account */}
            <div className="flex items-center gap-2 shrink-0">
              <Link
                to="/"
                search={{}}
                className="hidden items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 whitespace-nowrap transition-colors hover:bg-neutral-50 sm:inline-flex"
              >
                <Compass className="size-3.5 text-[#0F4C45]" /> Каталог
              </Link>
              <button
                type="button"
                onClick={() => {
                  setRole("host");
                  void navigate({ to: "/host" });
                }}
                className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-neutral-600 whitespace-nowrap transition-colors hover:bg-neutral-100 hover:text-neutral-950 md:inline-flex"
              >
                <KeyRound className="size-3.5" /> Власникам
              </button>
              {session.isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setRole("admin");
                    void navigate({ to: "/control" });
                  }}
                  className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-neutral-600 whitespace-nowrap transition-colors hover:bg-neutral-100 hover:text-neutral-950 xl:inline-flex"
                >
                  <ShieldCheck className="size-3.5" /> Адмін
                </button>
              )}
              <button
                type="button"
                title="Вийти"
                aria-label="Вийти з облікового запису"
                onClick={handleSignOut}
                className="grid size-9 place-items-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-950"
              >
                <LogOut className="size-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Navigation Drawer */}
        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetContent side="left" className="w-[280px] bg-white p-0">
            <SheetTitle className="sr-only">Меню кабінету мандрівника</SheetTitle>
            <div className="flex h-full flex-col">
              <div className="flex items-center gap-3 border-b border-neutral-200 px-5 py-4">
                <UserAvatar
                  name={me?.name ?? session.displayName ?? "Мандрівник"}
                  avatarUrl={me?.avatarUrl ?? session.photoURL ?? undefined}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-neutral-950">
                    {me?.name ?? session.displayName ?? "Мандрівник"}
                  </p>
                  <p className="truncate text-xs text-neutral-500">{me?.email ?? session.email}</p>
                </div>
              </div>

              <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = isLinkActive(pathname, item);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setDrawerOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                        active
                          ? "bg-[#0F4C45]/10 font-semibold text-[#0F4C45]"
                          : "text-neutral-700 hover:bg-neutral-100",
                      )}
                    >
                      <Icon className="size-4 shrink-0" />
                      <span className="flex-1">{item.label}</span>
                      {item.badge !== undefined && item.badge > 0 && (
                        <span className="tabular-nums text-xs font-semibold text-[#0F4C45]">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>

              <div className="space-y-1 border-t border-neutral-200 p-3">
                <Link
                  to="/"
                  search={{}}
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
                >
                  <Compass className="size-4" /> Каталог житла
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    setRole("host");
                    void navigate({ to: "/host" });
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
                >
                  <KeyRound className="size-4" /> Кабінет власника
                </button>
                {session.isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      setRole("admin");
                      void navigate({ to: "/control" });
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
                  >
                    <ShieldCheck className="size-4" /> Панель адміністратора
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  <LogOut className="size-4" /> Вийти
                </button>
              </div>
            </div>
          </SheetContent>
        </Sheet>

        {/* Main Content Canvas */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-7 pb-20 sm:px-6 lg:px-8 lg:pb-12">
          {children ?? <Outlet />}
        </main>

        {/* Mobile Bottom Tab Bar */}
        <nav
          data-testid="traveler-mobile-bottom-nav"
          aria-label="Швидка навігація мандрівника"
          className="fixed inset-x-0 bottom-0 z-40 grid h-14 grid-cols-5 border-t border-neutral-200 bg-white/95 backdrop-blur-sm lg:hidden"
        >
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active = isLinkActive(pathname, tab);
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium",
                  active ? "text-[#0F4C45]" : "text-neutral-500",
                )}
              >
                <span className="relative">
                  <Icon className="size-4" />
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 rounded-full bg-[#0F4C45] px-1 text-[9px] font-bold text-white tabular-nums">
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
