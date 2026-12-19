import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  Building2,
  Calendar,
  CalendarCheck,
  Compass,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Settings,
  Shield,
  Star,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { AuthRoleGate } from "@/cabinets/shared/AuthRoleGate";
import { UserAvatar } from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  currentUser,
  isHostOfRecord,
  logoutAccount,
  setRole,
  startNewDraft,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";
import { RoleMenu } from "@/modules/shared/ui/role-menu";

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
  aliases?: string[];
  badge?: number | undefined;
}

function isRouteActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.to || pathname === `${item.to}/`;
  if (pathname === item.to || pathname.startsWith(`${item.to}/`)) return true;
  if (item.aliases?.some((a) => pathname === a || pathname.startsWith(`${a}/`))) return true;
  return false;
}

/**
 * HutsHub-inspired Host Cabinet Layout with unified translucent Glassmorphism:
 * Translucent deep-alpine desktop sidebar, frosted top app bar, ambient canvas,
 * and unified 5-tab fixed mobile bottom nav (Огляд · Календар · Бронювання · Об'єкти · Профіль).
 */
export function HostLayout({ children }: { children?: ReactNode }) {
  const app = useApp();
  const session = useAuthSession();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [drawerOpen, setDrawerOpen] = useState(false);

  const me = currentUser(app);

  const badges = useMemo(() => {
    const uid = me?.uid ?? me?.id ?? session.uid ?? "";
    const myBookings = app.bookings.filter((b) => !b.isTest && isHostOfRecord(b, me));
    const pendingRequests = myBookings.filter((b) => b.status === "pending").length;
    const unreadThreads = app.threads.filter(
      (t) => (t.hostId === me?.id || (uid && t.hostUid === uid)) && t.unread,
    ).length;
    const unreadNotifs =
      app.notifications.filter(
        (n) => !n.read && n.role === "host" && (n.userId === me?.id || (uid && n.userUid === uid)),
      ).length +
      app.notices.filter((n) => !n.read && (n.hostId === me?.id || (uid && n.hostUid === uid)))
        .length;
    const unpaidComm = (app.commissionEntries ?? []).filter(
      (c) =>
        !c.isTest &&
        (c.hostId === me?.id || (uid && c.hostUid === uid)) &&
        c.status !== "paid" &&
        c.status !== "waived" &&
        c.commissionAmount - c.paidAmount > 0,
    ).length;

    return { pendingRequests, unreadThreads, unreadNotifs, unpaidComm };
  }, [app.bookings, app.threads, app.notifications, app.notices, app.commissionEntries, me, session]);

  const navItems: NavItem[] = [
    { to: "/host", label: "Огляд", icon: LayoutDashboard, exact: true },
    { to: "/host/calendar", label: "Календар", icon: Calendar, aliases: ["/host/pricing"] },
    {
      to: "/host/bookings",
      label: "Бронювання",
      icon: CalendarCheck,
      aliases: ["/host/requests", "/host/guests"],
      badge: badges.pendingRequests || undefined,
    },
    { to: "/host/listings", label: "Мої об'єкти", icon: Building2, aliases: ["/host/add"] },
    {
      to: "/host/commissions",
      label: "Фінанси",
      icon: Wallet,
      aliases: ["/host/income", "/host/commission-payments", "/host/analytics"],
      badge: badges.unpaidComm || undefined,
    },
    {
      to: "/host/messages",
      label: "Повідомлення",
      icon: MessageSquare,
      badge: badges.unreadThreads || undefined,
    },
    { to: "/host/reviews", label: "Відгуки", icon: Star },
    {
      to: "/host/notifications",
      label: "Сповіщення",
      icon: Bell,
      badge: badges.unreadNotifs || undefined,
    },
    {
      to: "/host/settings",
      label: "Профіль",
      icon: Settings,
      aliases: ["/host/documents", "/host/support"],
    },
  ];

  const activeItem = navItems.find((i) => isRouteActive(pathname, i)) ?? navItems[0];

  const handleAddProperty = () => {
    startNewDraft();
    setDrawerOpen(false);
    void navigate({ to: "/host/add" });
  };

  const sidebarContent = (
    <div className="glass-ink flex h-full flex-col border-0 border-r border-white/15 bg-[#0D211E]/92 text-white">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Link to="/host" onClick={() => setDrawerOpen(false)} className="flex items-center gap-2.5">
          <span className="font-display text-lg font-bold tracking-tight text-white">ROVVELA</span>
          <span className="text-[11px] font-semibold tracking-wider text-emerald-300/95 uppercase">
            HOST
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="grid size-9 place-items-center rounded-xl text-white/75 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Закрити меню"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="px-4 pt-4 pb-2">
        <Button
          type="button"
          onClick={handleAddProperty}
          className="h-11 w-full justify-center rounded-xl bg-emerald-400 font-semibold text-neutral-950 shadow-sm hover:bg-emerald-300"
        >
          <Plus className="size-4" /> Додати об&apos;єкт
        </Button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3" aria-label="Навігація власника">
        {navItems.map((item) => {
          const active = isRouteActive(pathname, item);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setDrawerOpen(false)}
              className={cn(
                "flex min-h-[42px] items-center justify-between gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-all",
                active
                  ? "bg-white/16 text-white shadow-xs"
                  : "text-white/75 hover:bg-white/8 hover:text-white",
              )}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon className="size-4 shrink-0 opacity-90" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="tabular-nums text-xs font-semibold text-emerald-300">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-2 border-t border-white/10 p-4">
        <div className="flex items-center gap-2.5 px-1 pb-1">
          <UserAvatar name={me?.name ?? session.displayName ?? "Власник"} avatarUrl={me?.avatarUrl} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">
              {me?.name ?? session.displayName ?? "Власник"}
            </p>
            <p className="truncate text-[11px] text-white/60">{me?.email ?? session.email}</p>
          </div>
        </div>
        <div className="grid gap-1 text-xs">
          <Link
            to="/account/bookings"
            onClick={() => setDrawerOpen(false)}
            className="flex min-h-[38px] items-center gap-2 rounded-xl px-3 py-1.5 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <CalendarCheck className="size-3.5" /> Мої бронювання
          </Link>
          <Link
            to="/account/profile"
            onClick={() => setDrawerOpen(false)}
            className="flex min-h-[38px] items-center gap-2 rounded-xl px-3 py-1.5 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <UserRound className="size-3.5" /> Мій профіль
          </Link>
          {session.isAdmin && (
            <Link
              to="/control"
              onClick={() => {
                setRole("admin");
                setDrawerOpen(false);
              }}
              className="flex min-h-[38px] items-center gap-2 rounded-xl px-3 py-1.5 text-white/80 hover:bg-white/10 hover:text-white"
            >
              <Shield className="size-3.5" /> Адмін-панель
            </Link>
          )}
          <Link
            to="/"
            search={{}}
            onClick={() => setDrawerOpen(false)}
            className="flex min-h-[38px] items-center gap-2 rounded-xl px-3 py-1.5 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <ExternalLink className="size-3.5" /> Пошук та карта житла
          </Link>
          <button
            type="button"
            onClick={() => {
              void logoutAccount().then(() => navigate({ to: "/", search: {} }));
            }}
            className="flex min-h-[38px] items-center gap-2 rounded-xl px-3 py-1.5 text-left text-white/70 hover:bg-white/10 hover:text-white"
          >
            <LogOut className="size-3.5" /> Вийти
          </button>
        </div>
      </div>
    </div>
  );

  // Unified 5-tab mobile navigation: Огляд · Календар · Бронювання · Об'єкти · Профіль
  const mobileTabs: NavItem[] = [
    { to: "/host", label: "Огляд", icon: LayoutDashboard, exact: true },
    { to: "/host/calendar", label: "Календар", icon: Calendar, aliases: ["/host/pricing"] },
    {
      to: "/host/bookings",
      label: "Бронювання",
      icon: CalendarCheck,
      aliases: ["/host/requests", "/host/guests"],
      badge: badges.pendingRequests || undefined,
    },
    { to: "/host/listings", label: "Об'єкти", icon: Building2, aliases: ["/host/add"] },
    {
      to: "/host/settings",
      label: "Профіль",
      icon: UserRound,
      aliases: [
        "/host/commissions",
        "/host/income",
        "/host/commission-payments",
        "/host/analytics",
        "/host/messages",
        "/host/reviews",
        "/host/notifications",
        "/host/documents",
        "/host/support",
      ],
      badge: badges.unpaidComm + badges.unreadThreads || undefined,
    },
  ];

  return (
    <AuthRoleGate requiredRole="host" productLabel="ROVVELA HOST">
      <div className="rovvela-canvas flex min-h-screen text-neutral-950">
        {/* Desktop fixed translucent sidebar */}
        <aside className="sticky top-0 hidden h-screen w-[256px] shrink-0 lg:block">
          {sidebarContent}
        </aside>

        {/* Mobile drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-neutral-950/40 backdrop-blur-xs"
              onClick={() => setDrawerOpen(false)}
            />
            <div className="relative z-10 h-full w-72 max-w-[85vw]">{sidebarContent}</div>
          </div>
        )}

        {/* Main operational viewport */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="glass-nav sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b px-4 sm:h-16 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="glass-soft grid size-10 place-items-center rounded-xl text-neutral-800 hover:bg-white/85 lg:hidden"
                aria-label="Відкрити меню"
              >
                <Menu className="size-4" />
              </button>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold tracking-wider text-[#0F4C45] uppercase">
                  ROVVELA HOST
                </p>
                <p className="truncate font-display text-sm font-semibold text-neutral-950">
                  {activeItem?.label ?? "Огляд"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                to="/host/commissions"
                className="glass-soft hidden min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:bg-white/85 sm:inline-flex lg:hidden"
              >
                <Wallet className="size-3.5 text-[#0F4C45]" /> Фінанси
              </Link>
              <Link
                to="/host/notifications"
                className="glass-soft relative grid size-10 place-items-center rounded-xl text-neutral-700 transition-colors hover:bg-white/85 hover:text-neutral-950"
                aria-label="Сповіщення"
              >
                <Bell className="size-4" />
                {badges.unreadNotifs > 0 && (
                  <span className="absolute -top-1 -right-1 grid min-w-4 place-items-center rounded-full bg-[#0F4C45] px-1 text-[10px] font-semibold text-white tabular-nums">
                    {badges.unreadNotifs > 9 ? "9+" : badges.unreadNotifs}
                  </span>
                )}
              </Link>
              <Link
                to="/"
                search={{}}
                className="glass-soft hidden min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:bg-white/85 md:inline-flex"
              >
                <Compass className="size-3.5 text-[#0F4C45]" /> Карта житла
              </Link>
              <Button
                type="button"
                size="sm"
                onClick={handleAddProperty}
                className="hidden h-10 rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35] sm:inline-flex"
              >
                <Plus className="size-4" /> Додати об&apos;єкт
              </Button>
              <RoleMenu compact />
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-10">
            {children ?? <Outlet />}
          </main>
        </div>

        {/* Unified Fixed Mobile Bottom Navigation (5 Tabs) */}
        <nav
          data-testid="host-mobile-bottom-nav"
          aria-label="Швидка навігація власника"
          className="glass-nav pb-safe fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 border-t lg:hidden"
        >
          {mobileTabs.map((tab) => {
            const active = isRouteActive(pathname, tab);
            const Icon = tab.icon;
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
