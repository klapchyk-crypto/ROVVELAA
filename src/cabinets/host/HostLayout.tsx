import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Building2,
  Calendar,
  CalendarCheck,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Shield,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { AuthRoleGate } from "@/cabinets/shared/AuthRoleGate";
import { UserAvatar } from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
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
  shortLabel: string;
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
 * Clean 5-Screen HutsHub-inspired Host Cabinet Shell.
 * Exactly 5 nav sections: Огляд · Об'єкти · Календар · Бронювання · Фінанси.
 */
export function HostLayout({ children }: { children?: ReactNode }) {
  const app = useApp();
  const { t } = useI18n();
  const session = useAuthSession();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [drawerOpen, setDrawerOpen] = useState(false);

  const me = currentUser(app);

  const badges = useMemo(() => {
    const uid = me?.uid ?? me?.id ?? session.uid ?? "";
    const myBookings = app.bookings.filter((b) => !b.isTest && isHostOfRecord(b, me));
    const pendingRequests = myBookings.filter((b) => b.status === "pending").length;
    const unreadInbox =
      app.threads.filter((t) => (t.hostId === me?.id || (uid && t.hostUid === uid)) && t.unread)
        .length +
      app.notifications.filter(
        (n) => !n.read && n.role === "host" && (n.userId === me?.id || (uid && n.userUid === uid)),
      ).length;
    const unpaidComm = (app.commissionEntries ?? []).filter(
      (c) =>
        !c.isTest &&
        (c.hostId === me?.id || (uid && c.hostUid === uid)) &&
        c.status !== "paid" &&
        c.status !== "waived" &&
        c.commissionAmount - c.paidAmount > 0,
    ).length;

    return { pendingRequests, unreadInbox, unpaidComm };
  }, [app.bookings, app.threads, app.notifications, app.commissionEntries, me, session]);

  const navItems: NavItem[] = [
    {
      to: "/host",
      label: t("host.nav.overview"),
      shortLabel: t("host.nav.overview"),
      icon: LayoutDashboard,
      exact: true,
      aliases: ["/host/analytics"],
    },
    {
      to: "/host/listings",
      label: t("host.nav.listings"),
      shortLabel: t("host.nav.listings"),
      icon: Building2,
      aliases: ["/host/add"],
    },
    {
      to: "/host/calendar",
      label: t("host.nav.calendar"),
      shortLabel: t("host.nav.calendar"),
      icon: Calendar,
      aliases: ["/host/pricing"],
    },
    {
      to: "/host/bookings",
      label: t("host.nav.bookings"),
      shortLabel: t("host.nav.bookingsShort"),
      icon: CalendarCheck,
      aliases: ["/host/requests", "/host/guests", "/host/messages", "/host/notifications", "/host/reviews"],
      badge: badges.pendingRequests + badges.unreadInbox || undefined,
    },
    {
      to: "/host/commissions",
      label: t("host.nav.settlements"),
      shortLabel: t("host.nav.settlementsShort"),
      icon: Wallet,
      aliases: ["/host/income", "/host/commission-payments", "/host/settings", "/host/documents", "/host/support"],
      badge: badges.unpaidComm || undefined,
    },
  ];

  const activeItem = navItems.find((i) => isRouteActive(pathname, i)) ?? navItems[0];

  const handleAddProperty = () => {
    startNewDraft();
    setDrawerOpen(false);
    void navigate({ to: "/host/add" });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0C2320] text-white">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Link to="/host" onClick={() => setDrawerOpen(false)} className="flex items-center gap-2">
          <span className="font-display text-lg font-bold tracking-tight text-white">ROVVELA</span>
          <span className="text-[11px] font-semibold tracking-wider text-emerald-300 uppercase">
            HOST
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="grid size-10 place-items-center rounded-xl text-white/75 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label={t("common.closeMenu")}
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="px-4 pt-4 pb-2">
        <Button
          type="button"
          onClick={handleAddProperty}
          className="h-11 w-full justify-center rounded-xl bg-emerald-400 font-semibold text-neutral-950 hover:bg-emerald-300"
        >
          <Plus className="size-4" /> {t("host.addListing")}
        </Button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-3" aria-label="Навігація власника">
        {navItems.map((item) => {
          const active = isRouteActive(pathname, item);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setDrawerOpen(false)}
              className={cn(
                "flex min-h-[46px] items-center justify-between gap-2.5 rounded-xl px-3.5 py-2 text-[15px] font-medium transition-colors lg:min-h-[44px] lg:text-sm",
                active ? "bg-white/14 text-white" : "text-white/75 hover:bg-white/8 hover:text-white",
              )}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon className="size-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="tabular-nums text-[13px] font-semibold text-emerald-300 lg:text-xs">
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
            <p className="truncate text-sm font-semibold text-white lg:text-xs">
              {me?.name ?? session.displayName ?? "Власник"}
            </p>
            <p className="truncate text-[13px] text-white/65 lg:text-xs">{me?.email ?? session.email}</p>
          </div>
        </div>
        <div className="grid gap-1 text-sm lg:text-xs">
          <Link
            to="/"
            search={{}}
            onClick={() => setDrawerOpen(false)}
            className="flex min-h-[40px] items-center gap-2 rounded-xl px-3 py-1.5 text-white/80 hover:bg-white/10 hover:text-white lg:min-h-[38px]"
          >
            <ExternalLink className="size-4 lg:size-3.5" /> {t("nav.toMap")}
          </Link>
          <Link
            to="/host/documents"
            onClick={() => setDrawerOpen(false)}
            className="flex min-h-[40px] items-center gap-2 rounded-xl px-3 py-1.5 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <FileText className="size-4 lg:size-3.5" /> Юридичні документи
          </Link>
          <Link
            to="/account/profile"
            onClick={() => setDrawerOpen(false)}
            className="flex min-h-[40px] items-center gap-2 rounded-xl px-3 py-1.5 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <UserRound className="size-4 lg:size-3.5" /> {t("roleMenu.profile")}
          </Link>
          {session.isAdmin && (
            <Link
              to="/control"
              onClick={() => {
                setRole("admin");
                setDrawerOpen(false);
              }}
              className="flex min-h-[40px] items-center gap-2 rounded-xl px-3 py-1.5 text-white/80 hover:bg-white/10 hover:text-white lg:min-h-[38px]"
            >
              <Shield className="size-4 lg:size-3.5" /> {t("nav.adminPanel")}
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              void logoutAccount().then(() => navigate({ to: "/", search: {} }));
            }}
            className="flex min-h-[40px] items-center gap-2 rounded-xl px-3 py-1.5 text-left text-white/70 hover:bg-white/10 hover:text-white lg:min-h-[38px]"
          >
            <LogOut className="size-4 lg:size-3.5" /> {t("nav.logout")}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <AuthRoleGate requiredRole="host" productLabel="ROVVELA HOST">
      <div className="rovvela-canvas flex min-h-screen w-full overflow-x-clip text-neutral-950">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block xl:w-72">
          {sidebarContent}
        </aside>

        {drawerOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-neutral-950/45 backdrop-blur-xs"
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
                  className="glass-soft grid size-10 place-items-center rounded-xl text-neutral-800 hover:bg-white/85 lg:hidden"
                  aria-label={t("common.openMenu")}
                >
                  <Menu className="size-4" />
                </button>
                <p className="truncate font-display text-[18px] font-semibold text-neutral-950 sm:text-base">
                  {activeItem?.label ?? t("host.nav.overview")}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAddProperty}
                  className="hidden h-10 rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35] sm:inline-flex"
                >
                  <Plus className="size-4" /> {t("host.addListing")}
                </Button>
                <RoleMenu compact />
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 pb-24 sm:px-6 lg:px-8 lg:pb-12">
            {children ?? <Outlet />}
          </main>
        </div>

        <nav
          data-testid="host-mobile-bottom-nav"
          aria-label="Швидка навігація власника"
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
                  "flex min-h-[44px] flex-col items-center justify-center gap-1 px-0.5 text-[12px] leading-tight font-medium transition-colors",
                  active ? "font-semibold text-[#0F4C45]" : "text-neutral-500",
                )}
              >
                <span className="relative">
                  <Icon className="size-5" />
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 grid min-w-4 place-items-center rounded-full bg-[#0F4C45] px-1 text-[10px] font-bold text-white tabular-nums">
                      {tab.badge > 9 ? "9+" : tab.badge}
                    </span>
                  )}
                </span>
                <span className="max-w-full truncate">{tab.shortLabel}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </AuthRoleGate>
  );
}
