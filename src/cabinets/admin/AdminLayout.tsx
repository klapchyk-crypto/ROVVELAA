import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  BarChart3,
  Building2,
  CalendarCheck,
  ExternalLink,
  Home,
  KeyRound,
  LogOut,
  Menu,
  Sliders,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { AuthRoleGate } from "@/cabinets/shared/AuthRoleGate";
import { UserAvatar } from "@/cabinets/shared/primitives";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { isListingDeleted } from "@/modules/shared/rules";
import {
  currentUser,
  getCommissionSettlementClaims,
  isCurrentUserPrimaryAdmin,
  logoutAccount,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";
import { RoleMenu } from "@/modules/shared/ui/role-menu";

interface AdminNavItem {
  to: string;
  label: string;
  shortLabel: string;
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

/**
 * Clean 5-Section Executive Admin Shell (ROVVELA CONTROL).
 * Exactly 5 nav sections: Огляд · Об'єкти · Бронювання · Користувачі · Фінанси і система.
 */
export function AdminLayout({ children }: { children?: ReactNode }) {
  const app = useApp();
  const { t } = useI18n();
  const session = useAuthSession();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [drawerOpen, setDrawerOpen] = useState(false);

  const me = currentUser(app);
  const isPrimaryAdmin = isCurrentUserPrimaryAdmin(app, session);

  const badges = useMemo(() => {
    const pendingModeration = app.listings.filter(
      (l) => !isListingDeleted(l) && l.status === "pending",
    ).length;
    const awaitingOwnerConfirm = app.bookings.filter(
      (b) => !b.isTest && b.status === "awaiting_stay_confirmation",
    ).length;
    const unpaidComm = (app.commissionEntries ?? []).filter(
      (c) => !c.isTest && c.status !== "paid" && c.status !== "waived",
    ).length;
    const pendingClaims = getCommissionSettlementClaims(app).filter(
      (cl) => cl.status === "pending_review",
    ).length;
    return { pendingModeration, awaitingOwnerConfirm, unpaidComm: unpaidComm + pendingClaims };
  }, [app]);

  const navItems: AdminNavItem[] = [
    {
      to: "/control",
      label: t("admin.nav.overview"),
      shortLabel: t("admin.nav.overview"),
      icon: BarChart3,
      exact: true,
      aliases: ["/control/analytics"],
    },
    {
      to: "/control/listings",
      label: t("admin.nav.listings"),
      shortLabel: t("admin.nav.listings"),
      icon: Building2,
      aliases: ["/control/moderation"],
      badge: badges.pendingModeration || undefined,
    },
    {
      to: "/control/bookings",
      label: t("admin.nav.bookings"),
      shortLabel: t("admin.nav.bookingsShort"),
      icon: CalendarCheck,
      badge: badges.awaitingOwnerConfirm || undefined,
    },
    {
      to: "/control/users",
      label: t("admin.nav.users"),
      shortLabel: t("admin.nav.usersShort"),
      icon: Users,
      aliases: ["/control/hosts", "/control/travelers"],
    },
    {
      to: "/control/commissions",
      label: t("admin.nav.system"),
      shortLabel: t("admin.nav.systemShort"),
      icon: Sliders,
      aliases: [
        "/control/payments",
        "/control/payouts",
        "/control/settings",
        "/control/regions",
        "/control/categories",
        "/control/legal",
        "/control/complaints",
        "/control/support",
        "/control/reviews",
        "/control/audit",
        "/control/notifications",
      ],
      badge: badges.unpaidComm || undefined,
    },
  ];

  const activeItem = navItems.find((i) => isRouteActive(pathname, i)) ?? navItems[0];

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-950 text-slate-100">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Link to="/control" onClick={() => setDrawerOpen(false)} className="flex items-center gap-2">
          <span className="font-display text-lg font-bold tracking-tight text-white">ROVVELA</span>
          <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            CONTROL
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="grid size-10 place-items-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Закрити меню"
        >
          <X className="size-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Навігація адміністратора">
        {navItems.map((item) => {
          const active = isRouteActive(pathname, item);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setDrawerOpen(false)}
              className={cn(
                "flex min-h-[44px] items-center justify-between gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors",
                active ? "bg-white/14 text-white" : "text-slate-300 hover:bg-white/8 hover:text-white",
              )}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon className="size-4 shrink-0" />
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
        <div className="flex items-center gap-2.5 px-1 pb-1">
          <UserAvatar name={me?.name ?? session.displayName ?? "Адмін"} avatarUrl={me?.avatarUrl} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">
              {me?.name ?? session.displayName ?? "Адміністратор"}
            </p>
            <p className="truncate text-[11px] font-medium text-amber-300/90">
              {isPrimaryAdmin ? "Головний адміністратор" : "Адміністратор"}
            </p>
            <p className="truncate text-xs text-slate-400">{me?.email ?? session.email}</p>
          </div>
        </div>
        <div className="grid gap-1 text-xs">
          <Link
            to="/"
            search={{}}
            onClick={() => setDrawerOpen(false)}
            className="flex min-h-[38px] items-center gap-2 rounded-xl px-3 py-1.5 text-slate-300 hover:bg-white/8 hover:text-white"
          >
            <ExternalLink className="size-3.5" /> {t("nav.toMap")}
          </Link>
          <Link
            to="/host"
            onClick={() => setDrawerOpen(false)}
            className="flex min-h-[38px] items-center gap-2 rounded-xl px-3 py-1.5 text-slate-300 hover:bg-white/8 hover:text-white"
          >
            <Home className="size-3.5" /> {t("nav.hostCabinet")}
          </Link>
          <Link
            to="/control/settings"
            onClick={() => setDrawerOpen(false)}
            className="flex min-h-[38px] items-center gap-2 rounded-xl px-3 py-1.5 text-slate-300 hover:bg-white/8 hover:text-white"
          >
            <KeyRound className="size-3.5" /> Безпека та пароль
          </Link>
          <Link
            to="/account/profile"
            onClick={() => setDrawerOpen(false)}
            className="flex min-h-[38px] items-center gap-2 rounded-xl px-3 py-1.5 text-slate-300 hover:bg-white/8 hover:text-white"
          >
            <UserRound className="size-3.5" /> {t("roleMenu.profile")}
          </Link>
          <button
            type="button"
            onClick={() => {
              void logoutAccount().then(() => navigate({ to: "/", search: {} }));
            }}
            className="flex min-h-[38px] items-center gap-2 rounded-xl px-3 py-1.5 text-left text-slate-400 hover:bg-white/8 hover:text-white"
          >
            <LogOut className="size-3.5" /> {t("nav.logout")}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <AuthRoleGate requiredRole="admin" productLabel="ROVVELA CONTROL">
      <div className="rovvela-canvas flex min-h-screen text-neutral-950">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block xl:w-72">
          {sidebarContent}
        </aside>

        {drawerOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
              onClick={() => setDrawerOpen(false)}
            />
            <div className="relative z-10 h-full w-72 max-w-[85vw]">{sidebarContent}</div>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="glass-nav pt-safe sticky top-0 z-30 border-b">
            <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="grid size-10 place-items-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
                  aria-label={t("common.openMenu")}
                >
                  <Menu className="size-4" />
                </button>
                <p className="truncate font-display text-base font-semibold text-slate-950">
                  {activeItem?.label ?? t("admin.nav.overview")}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Link
                  to="/control/commissions"
                  className="hidden h-10 items-center rounded-xl border border-slate-200 bg-white/80 px-3 text-xs font-semibold text-slate-700 hover:bg-white sm:inline-flex tabular-nums"
                >
                  {t("admin.commissionBadge", { pct: app.settings.commissionPct })}
                </Link>
                <RoleMenu compact />
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 pb-24 sm:px-6 lg:px-8 lg:pb-12">
            {children ?? <Outlet />}
          </main>
        </div>

        <nav
          data-testid="control-mobile-bottom-nav"
          aria-label="Швидка навігація адміністратора"
          className="glass-nav pb-safe fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 border-t lg:hidden"
        >
          {navItems.map((tab) => {
            const active = isRouteActive(pathname, tab);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={cn(
                  "flex min-h-[44px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                  active ? "font-semibold text-slate-950" : "text-slate-500",
                )}
              >
                <span className="relative">
                  <Icon className="size-5" />
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 grid min-w-4 place-items-center rounded-full bg-slate-950 px-1 text-[9px] font-bold text-white tabular-nums">
                      {tab.badge > 9 ? "9+" : tab.badge}
                    </span>
                  )}
                </span>
                <span className="truncate">{tab.shortLabel}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </AuthRoleGate>
  );
}
