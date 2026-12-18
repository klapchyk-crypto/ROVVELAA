import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  BarChart3,
  Bell,
  Building2,
  CalendarCheck,
  Compass,
  ExternalLink,
  FileCheck2,
  Home,
  LogOut,
  Menu,
  Percent,
  ScrollText,
  Settings,
  ShieldAlert,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { AuthRoleGate } from "@/cabinets/shared/AuthRoleGate";
import { UserAvatar } from "@/cabinets/shared/primitives";
import { cn } from "@/lib/utils";
import { isListingDeleted } from "@/modules/shared/rules";
import {
  currentUser,
  logoutAccount,
  setRole,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";

interface AdminNavItem {
  to: string;
  label: string;
  icon: typeof BarChart3;
  exact?: boolean;
  aliases?: string[];
  badge?: number | undefined;
}

function isRouteActive(pathname: string, item: AdminNavItem): boolean {
  if (item.exact) {
    if (pathname === item.to || pathname === `${item.to}/`) return true;
    if (item.aliases?.some((a) => pathname === a || pathname === `${a}/`)) return true;
    return false;
  }
  if (pathname === item.to || pathname.startsWith(`${item.to}/`)) return true;
  if (item.aliases?.some((a) => pathname === a || pathname.startsWith(`${a}/`))) return true;
  return false;
}

export function AdminLayout({ children }: { children?: ReactNode }) {
  const app = useApp();
  const session = useAuthSession();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [drawerOpen, setDrawerOpen] = useState(false);

  const me = currentUser(app);

  const badges = useMemo(() => {
    const moderationCount = app.listings.filter(
      (l) =>
        !l.isDemo &&
        !isListingDeleted(l) &&
        (l.status === "pending" || l.status === "moderation" || l.status === "needs_fixes"),
    ).length;
    const disputesCount =
      app.bookings.filter((b) => !b.isTest && b.status === "needs_review").length +
      app.tickets.filter((t) => t.status !== "resolved").length +
      app.reviews.filter((r) => r.status === "flagged").length;
    const overdueComm = (app.commissionEntries ?? []).filter(
      (e) => !e.isTest && e.status === "overdue" && e.commissionAmount - e.paidAmount > 0,
    ).length;
    const unreadNotifs = app.notifications.filter((n) => !n.read && n.role === "admin").length;
    return { moderationCount, disputesCount, overdueComm, unreadNotifs };
  }, [app.listings, app.bookings, app.tickets, app.reviews, app.commissionEntries, app.notifications]);

  // Clean, non-duplicative admin navigation (10 distinct sections; legacy URLs remain active via aliases)
  const navItems: AdminNavItem[] = [
    {
      to: "/control",
      label: "Аналітика",
      icon: BarChart3,
      exact: true,
      aliases: ["/control/analytics"],
    },
    {
      to: "/control/users",
      label: "Користувачі",
      icon: Users,
      aliases: ["/control/travelers"],
    },
    { to: "/control/hosts", label: "Власники", icon: Home },
    { to: "/control/listings", label: "Об'єкти", icon: Building2 },
    {
      to: "/control/moderation",
      label: "Модерація",
      icon: FileCheck2,
      badge: badges.moderationCount || undefined,
    },
    { to: "/control/bookings", label: "Бронювання", icon: CalendarCheck },
    {
      to: "/control/commissions",
      label: "Фінанси та комісії",
      icon: Percent,
      aliases: ["/control/payments", "/control/payouts"],
      badge: badges.overdueComm || undefined,
    },
    {
      to: "/control/complaints",
      label: "Спори та підтримка",
      icon: ShieldAlert,
      aliases: ["/control/support", "/control/reviews"],
      badge: badges.disputesCount || undefined,
    },
    {
      to: "/control/audit",
      label: "Журнал дій",
      icon: ScrollText,
      aliases: ["/control/notifications"],
    },
    {
      to: "/control/settings",
      label: "Налаштування",
      icon: Settings,
      aliases: ["/control/categories", "/control/regions", "/control/legal"],
    },
  ];

  const activeItem = navItems.find((i) => isRouteActive(pathname, i)) ?? navItems[0];

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0F172A] text-white">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Link to="/control" onClick={() => setDrawerOpen(false)} className="flex items-center gap-2">
          <span className="font-display text-lg font-semibold tracking-tight text-white">
            ROVVELA
          </span>
          <span className="text-[11px] font-medium tracking-wider text-sky-300 uppercase">
            CONTROL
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

      <nav
        className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3"
        aria-label="Навігація адміністратора"
      >
        {navItems.map((item) => {
          const active = isRouteActive(pathname, item);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setDrawerOpen(false)}
              className={cn(
                "flex items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-white/12 text-white"
                  : "text-slate-300 hover:bg-white/6 hover:text-white",
              )}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon className="size-4 shrink-0 opacity-85" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="tabular-nums text-xs font-semibold text-amber-300">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-2 border-t border-white/10 p-4">
        <Link
          to="/account/profile"
          onClick={() => setDrawerOpen(false)}
          className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-white/8"
          title="Відкрити особистий профіль адміністратора"
        >
          <UserAvatar
            name={me?.name ?? session.displayName ?? "Адмін"}
            avatarUrl={me?.avatarUrl}
            size="sm"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">
              {me?.name ?? session.displayName ?? "Адміністратор"}
            </p>
            <p className="truncate text-[11px] text-slate-400">{me?.email ?? session.email}</p>
          </div>
        </Link>
        <div className="grid gap-1 text-xs">
          <Link
            to="/account/profile"
            onClick={() => setDrawerOpen(false)}
            className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-slate-300 hover:bg-white/8 hover:text-white"
          >
            <UserRound className="size-3.5" /> Мій профіль
          </Link>
          <Link
            to="/host"
            onClick={() => {
              setRole("host");
              setDrawerOpen(false);
            }}
            className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-slate-300 hover:bg-white/8 hover:text-white"
          >
            <Home className="size-3.5" /> Кабінет власника
          </Link>
          <Link
            to="/account"
            onClick={() => {
              setRole("traveler");
              setDrawerOpen(false);
            }}
            className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-slate-300 hover:bg-white/8 hover:text-white"
          >
            <Compass className="size-3.5" /> Кабінет мандрівника
          </Link>
          <Link
            to="/"
            search={{}}
            className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-slate-300 hover:bg-white/8 hover:text-white"
          >
            <ExternalLink className="size-3.5" /> Публічний каталог
          </Link>
          <button
            type="button"
            onClick={() => {
              void logoutAccount().then(() => navigate({ to: "/", search: {} }));
            }}
            className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-slate-400 hover:bg-white/8 hover:text-white"
          >
            <LogOut className="size-3.5" /> Вийти
          </button>
        </div>
      </div>
    </div>
  );

  const mobileTabs = [
    { to: "/control", label: "Огляд", icon: BarChart3, exact: true, aliases: ["/control/analytics"] },
    { to: "/control/listings", label: "Об'єкти", icon: Building2, aliases: ["/control/moderation"] },
    { to: "/control/bookings", label: "Броні", icon: CalendarCheck },
    {
      to: "/control/commissions",
      label: "Комісії",
      icon: Percent,
      aliases: ["/control/payments", "/control/payouts"],
    },
    {
      to: "/control/settings",
      label: "Система",
      icon: Settings,
      aliases: [
        "/control/users",
        "/control/hosts",
        "/control/travelers",
        "/control/complaints",
        "/control/support",
        "/control/reviews",
        "/control/audit",
        "/control/notifications",
        "/control/categories",
        "/control/regions",
        "/control/legal",
      ],
    },
  ];

  return (
    <AuthRoleGate requiredRole="admin" productLabel="ROVVELA CONTROL">
      <div className="rovvela-canvas flex min-h-screen text-neutral-950">
        {/* Desktop fixed sidebar */}
        <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 lg:block">
          {sidebarContent}
        </aside>

        {/* Mobile drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
              onClick={() => setDrawerOpen(false)}
            />
            <div className="relative z-10 h-full w-72 max-w-[85vw]">{sidebarContent}</div>
          </div>
        )}

        {/* Main analytical workspace */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="glass-nav sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
                aria-label="Відкрити меню"
              >
                <Menu className="size-4" />
              </button>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500">ROVVELA CONTROL</p>
                <p className="truncate text-sm font-semibold text-slate-950">
                  {activeItem?.label ?? "Аналітика"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                to="/control/notifications"
                className="relative grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-950"
                aria-label="Сповіщення адміністратора"
              >
                <Bell className="size-4" />
                {badges.unreadNotifs > 0 && (
                  <span className="absolute -top-1 -right-1 grid min-w-4 place-items-center rounded-full bg-slate-900 px-1 text-[10px] font-semibold text-white tabular-nums">
                    {badges.unreadNotifs}
                  </span>
                )}
              </Link>
              <Link
                to="/control/commissions"
                className="hidden rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 sm:inline-flex"
              >
                Комісія {app.settings.commissionPct}%
              </Link>
              <Link
                to="/account/profile"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950"
                title="Особистий профіль адміністратора"
              >
                <UserRound className="size-3.5" />
                <span className="hidden md:inline">Профіль</span>
              </Link>
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-10">
            {children ?? <Outlet />}
          </main>
        </div>

        {/* Mobile bottom navigation */}
        <nav
          data-testid="control-mobile-bottom-nav"
          aria-label="Швидка навігація адміністратора"
          className="glass-nav pb-safe fixed inset-x-0 bottom-0 z-30 grid h-16 grid-cols-5 border-t lg:hidden"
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
                  active ? "text-slate-950" : "text-slate-500",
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
