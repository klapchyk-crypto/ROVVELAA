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
      if (pathname === p || pathname === `${p}/`) return true;
    } else if (pathname === p || pathname.startsWith(`${p}/`)) {
      return true;
    }
  }
  return false;
}

/**
 * Airbnb-inspired Traveler Cabinet Layout with unified translucent Glassmorphism:
 * Airy frosted top bar, ambient canvas, and 5-tab fixed mobile bottom navigation
 * (Головна · Обране · Поїздки · Повідомлення · Профіль).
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
    ? app.threads.filter((t) => (t.travelerId === me.id || (me.uid && t.travelerUid === me.uid)) && t.unread)
        .length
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
      to: "/account/favorites",
      label: "Обране",
      icon: Heart,
      badge: app.favorites.length,
      aliases: ["/favorites"],
    },
    {
      to: "/account/bookings",
      label: "Мої бронювання",
      icon: CalendarCheck,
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
      to: "/account/notifications",
      label: "Сповіщення",
      icon: Bell,
      badge: unreadNotifs,
    },
    {
      to: "/account/profile",
      label: "Профіль",
      icon: UserRound,
      aliases: ["/profile", "/account/security", "/account/support", "/account/payments"],
    },
  ];

  // Unified 5-tab mobile navigation: Головна · Обране · Поїздки · Повідомлення · Профіль
  const mobileTabs: NavLinkItem[] = [
    { to: "/account", label: "Головна", icon: Home, exact: true },
    {
      to: "/account/favorites",
      label: "Обране",
      icon: Heart,
      badge: app.favorites.length,
      aliases: ["/favorites"],
    },
    {
      to: "/account/bookings",
      label: "Поїздки",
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
      aliases: ["/profile", "/account/security", "/account/support", "/account/payments", "/account/notifications"],
    },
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
      <div className="rovvela-canvas flex min-h-screen flex-col text-neutral-950">
        {/* Frosted Translucent Top App Bar */}
        <header className="glass-nav sticky top-0 z-30 border-b">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6 lg:px-8">
            <div className="flex shrink-0 items-center gap-2.5">
              <button
                type="button"
                aria-label="Відкрити меню кабінету"
                onClick={() => setDrawerOpen(true)}
                className="glass-soft grid size-10 place-items-center rounded-xl text-neutral-800 transition-colors hover:bg-white/80 lg:hidden"
              >
                <Menu className="size-4" />
              </button>
              <Link
                to="/account"
                className="font-display text-lg font-bold tracking-tight text-neutral-950 whitespace-nowrap"
              >
                ROVVELA
              </Link>
            </div>

            {/* Desktop Horizontal Navigation */}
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

            {/* Right Actions */}
            <div className="flex shrink-0 items-center gap-2">
              <Link
                to="/"
                search={{}}
                className="glass-soft inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-neutral-800 whitespace-nowrap transition-all hover:bg-white/85"
              >
                <Compass className="size-3.5 text-[#0F4C45]" />
                <span>Карта житла</span>
              </Link>
              <Link
                to="/account/notifications"
                aria-label="Сповіщення"
                className="glass-soft relative grid size-10 place-items-center rounded-xl text-neutral-700 transition-colors hover:bg-white/85 hover:text-neutral-950 lg:hidden"
              >
                <Bell className="size-4" />
                {unreadNotifs > 0 && (
                  <span className="absolute -top-1 -right-1 grid min-w-4 place-items-center rounded-full bg-[#0F4C45] px-1 text-[10px] font-bold text-white tabular-nums">
                    {unreadNotifs > 9 ? "9+" : unreadNotifs}
                  </span>
                )}
              </Link>
              {(session.accountRole === "host" || session.isAdmin) && (
                <button
                  type="button"
                  onClick={() => {
                    setRole("host");
                    void navigate({ to: "/host" });
                  }}
                  className="hidden min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-neutral-700 whitespace-nowrap transition-colors hover:bg-white/60 hover:text-neutral-950 md:inline-flex"
                >
                  <KeyRound className="size-3.5" /> Власникам
                </button>
              )}
              {session.isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setRole("admin");
                    void navigate({ to: "/control" });
                  }}
                  className="hidden min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-neutral-700 whitespace-nowrap transition-colors hover:bg-white/60 hover:text-neutral-950 xl:inline-flex"
                >
                  <ShieldCheck className="size-3.5" /> Адмін
                </button>
              )}
              <button
                type="button"
                title="Вийти"
                aria-label="Вийти з облікового запису"
                onClick={handleSignOut}
                className="hidden size-10 place-items-center rounded-xl text-neutral-600 transition-colors hover:bg-white/65 hover:text-neutral-950 sm:grid"
              >
                <LogOut className="size-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Translucent Drawer */}
        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetContent side="left" className="glass-sheet w-[290px] border-r border-white/70 p-0">
            <SheetTitle className="sr-only">Меню кабінету мандрівника</SheetTitle>
            <div className="flex h-full flex-col">
              <div className="flex items-center gap-3 border-b border-neutral-900/10 px-5 py-4">
                <UserAvatar
                  name={me?.name ?? session.displayName ?? "Мандрівник"}
                  avatarUrl={me?.avatarUrl ?? session.photoURL ?? undefined}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-neutral-950">
                    {me?.name ?? session.displayName ?? "Мандрівник"}
                  </p>
                  <p className="truncate text-xs text-neutral-600">{me?.email ?? session.email}</p>
                </div>
              </div>

              <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = isLinkActive(pathname, item);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setDrawerOpen(false)}
                      className={cn(
                        "flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-all",
                        active
                          ? "bg-[#0F4C45]/12 font-semibold text-[#0F4C45]"
                          : "text-neutral-800 hover:bg-white/65",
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

              <div className="space-y-1 border-t border-neutral-900/10 p-3">
                <Link
                  to="/"
                  search={{}}
                  onClick={() => setDrawerOpen(false)}
                  className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-medium text-neutral-800 hover:bg-white/65"
                >
                  <Compass className="size-4 text-[#0F4C45]" /> Пошук та карта житла
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    setRole("host");
                    void navigate({ to: "/host" });
                  }}
                  className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-medium text-neutral-800 hover:bg-white/65"
                >
                  <KeyRound className="size-4 text-[#0F4C45]" /> Кабінет власника
                </button>
                {session.isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      setRole("admin");
                      void navigate({ to: "/control" });
                    }}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-medium text-neutral-800 hover:bg-white/65"
                  >
                    <ShieldCheck className="size-4 text-[#0F4C45]" /> ROVVELA CONTROL
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50/80"
                >
                  <LogOut className="size-4" /> Вийти з акаунта
                </button>
              </div>
            </div>
          </SheetContent>
        </Sheet>

        {/* Main Content Canvas */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 sm:px-6 lg:px-8 lg:pb-12">
          {children ?? <Outlet />}
        </main>

        {/* Unified Fixed Mobile Bottom Navigation (5 Tabs) */}
        <nav
          data-testid="traveler-mobile-bottom-nav"
          aria-label="Швидка навігація мандрівника"
          className="glass-nav pb-safe fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 border-t lg:hidden"
        >
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active = isLinkActive(pathname, tab);
            return (
              <Link
                key={tab.to}
                to={tab.to}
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
