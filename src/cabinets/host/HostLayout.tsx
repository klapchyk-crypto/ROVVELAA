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
    { to: "/host", label: "Головна", icon: LayoutDashboard, exact: true },
    { to: "/host/listings", label: "Об'єкти", icon: Building2, aliases: ["/host/add"] },
    {
      to: "/host/bookings",
      label: "Бронювання",
      icon: CalendarCheck,
      aliases: ["/host/requests", "/host/guests"],
      badge: badges.pendingRequests || undefined,
    },
    { to: "/host/calendar", label: "Календар", icon: Calendar, aliases: ["/host/pricing"] },
    {
      to: "/host/messages",
      label: "Повідомлення",
      icon: MessageSquare,
      badge: badges.unreadThreads || undefined,
    },
    {
      to: "/host/commissions",
      label: "Фінанси та комісії",
      icon: Wallet,
      aliases: ["/host/income", "/host/commission-payments", "/host/analytics"],
      badge: badges.unpaidComm || undefined,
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
      label: "Налаштування",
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
    <div className="flex h-full flex-col bg-[#0D1F1C] text-white">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Link to="/host" onClick={() => setDrawerOpen(false)} className="flex items-center gap-2.5">
          <span className="font-display text-lg font-semibold tracking-tight text-white">
            ROVVELA
          </span>
          <span className="text-[11px] font-medium tracking-wider text-emerald-300/90 uppercase">
            HOST
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Закрити меню"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="px-4 pt-4 pb-2">
        <Button
          type="button"
          onClick={handleAddProperty}
          className="w-full justify-center bg-emerald-500 text-neutral-950 hover:bg-emerald-400"
        >
          <Plus className="size-4" /> Додати об'єкт
        </Button>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3" aria-label="Навігація власника">
        {navItems.map((item) => {
          const active = isRouteActive(pathname, item);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setDrawerOpen(false)}
              className={cn(
                "flex items-center justify-between gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-white/12 text-white"
                  : "text-white/70 hover:bg-white/6 hover:text-white",
              )}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon className="size-4 shrink-0 opacity-85" />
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
            <p className="truncate text-[11px] text-white/55">{me?.email ?? session.email}</p>
          </div>
        </div>
        <div className="grid gap-1 text-xs">
          <Link
            to="/account"
            onClick={() => {
              setRole("traveler");
              setDrawerOpen(false);
            }}
            className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-white/75 hover:bg-white/8 hover:text-white"
          >
            <Compass className="size-3.5" /> Кабінет мандрівника
          </Link>
          {session.isAdmin && (
            <Link
              to="/control"
              onClick={() => {
                setRole("admin");
                setDrawerOpen(false);
              }}
              className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-white/75 hover:bg-white/8 hover:text-white"
            >
              <Shield className="size-3.5" /> ROVVELA CONTROL
            </Link>
          )}
          <Link
            to="/"
            search={{}}
            className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-white/75 hover:bg-white/8 hover:text-white"
          >
            <ExternalLink className="size-3.5" /> Публічний каталог
          </Link>
          <button
            type="button"
            onClick={() => {
              void logoutAccount().then(() => navigate({ to: "/", search: {} }));
            }}
            className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-white/65 hover:bg-white/8 hover:text-white"
          >
            <LogOut className="size-3.5" /> Вийти
          </button>
        </div>
      </div>
    </div>
  );

  const mobileTabs = [
    { to: "/host", label: "Головна", icon: LayoutDashboard, exact: true },
    { to: "/host/listings", label: "Об'єкти", icon: Building2, aliases: ["/host/add"] },
    {
      to: "/host/bookings",
      label: "Броні",
      icon: CalendarCheck,
      aliases: ["/host/requests", "/host/guests"],
    },
    { to: "/host/calendar", label: "Календар", icon: Calendar, aliases: ["/host/pricing"] },
    {
      to: "/host/commissions",
      label: "Фінанси",
      icon: Wallet,
      aliases: ["/host/income", "/host/commission-payments", "/host/analytics"],
    },
  ];

  return (
    <AuthRoleGate requiredRole="host" productLabel="ROVVELA HOST">
      <div className="flex min-h-screen bg-[#F7F8FA] text-neutral-950">
        {/* Desktop fixed sidebar */}
        <aside className="sticky top-0 hidden h-screen w-[252px] shrink-0 lg:block">
          {sidebarContent}
        </aside>

        {/* Mobile drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-neutral-950/45"
              onClick={() => setDrawerOpen(false)}
            />
            <div className="relative z-10 h-full w-72 max-w-[85vw]">{sidebarContent}</div>
          </div>
        )}

        {/* Main operational viewport */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-neutral-200/80 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="rounded-lg border border-neutral-200 p-2 text-neutral-700 hover:bg-neutral-50 lg:hidden"
                aria-label="Відкрити меню"
              >
                <Menu className="size-4" />
              </button>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-neutral-500">Кабінет власника</p>
                <p className="truncate text-sm font-semibold text-neutral-950">
                  {activeItem?.label ?? "Головна"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                to="/host/notifications"
                className="relative grid size-9 place-items-center rounded-lg border border-neutral-200 text-neutral-600 transition-colors hover:bg-neutral-50 hover:text-neutral-950"
                aria-label="Сповіщення"
              >
                <Bell className="size-4" />
                {badges.unreadNotifs > 0 && (
                  <span className="absolute -top-1 -right-1 grid min-w-4 place-items-center rounded-full bg-[#0F4C45] px-1 text-[10px] font-semibold text-white tabular-nums">
                    {badges.unreadNotifs}
                  </span>
                )}
              </Link>
              <Button
                type="button"
                size="sm"
                onClick={handleAddProperty}
                className="hidden bg-[#0F4C45] text-white hover:bg-[#0B3B35] sm:inline-flex"
              >
                <Plus className="size-4" /> Додати об'єкт
              </Button>
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-10">
            {children ?? <Outlet />}
          </main>
        </div>

        {/* Mobile bottom navigation */}
        <nav
          data-testid="host-mobile-bottom-nav"
          aria-label="Швидка навігація власника"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-neutral-200 bg-white lg:hidden"
        >
          {mobileTabs.map((tab) => {
            const active = isRouteActive(pathname, tab);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors",
                  active ? "text-[#0F4C45]" : "text-neutral-500",
                )}
              >
                <Icon className="size-4" />
                <span className="truncate">{tab.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </AuthRoleGate>
  );
}
