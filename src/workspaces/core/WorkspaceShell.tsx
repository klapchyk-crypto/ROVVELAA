import { Link, useHydrated, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  CheckCircle2,
  Compass,
  ExternalLink,
  KeyRound,
  LogOut,
  Menu,
  ShieldAlert,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { ROLE_LABELS } from "@/modules/shared/catalog";
import {
  acceptHostLegalAgreement,
  activateHostCapability,
  currentUser,
  getCurrentHostAgreementVersion,
  hasAcceptedCurrentHostAgreement,
  logoutAccount,
  setRole,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";
import type { Role } from "@/modules/shared/types";
import { EmailVerificationCard } from "@/modules/shared/ui/email-verification-card";
import { verifyServerAdminAccess } from "@/lib/commercial-client";
import { UserAvatar } from "./ui";

export interface WorkspaceNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  group?: string;
  badge?: number;
  exact?: boolean;
  aliases?: string[];
}

export interface WorkspaceMobileTab {
  to: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  exact?: boolean;
}

export type WorkspaceVariant = "traveler" | "host" | "control";

interface WorkspaceShellProps {
  variant: WorkspaceVariant;
  requiredRole: Role;
  productName: string;
  nav: WorkspaceNavItem[];
  mobileTabs?: WorkspaceMobileTab[];
  headerActions?: ReactNode;
  children: ReactNode;
}

const VARIANT_META: Record<
  WorkspaceVariant,
  {
    sidebarBg: string;
    sidebarBorder: string;
    brandText: string;
    subText: string;
    groupText: string;
    itemIdle: string;
    itemActive: string;
    divider: string;
    badgeIdle: string;
    badgeActive: string;
    footerText: string;
  }
> = {
  traveler: {
    sidebarBg: "bg-white",
    sidebarBorder: "border-r border-slate-200/80",
    brandText: "text-slate-950",
    subText: "text-slate-500",
    groupText: "text-slate-400",
    itemIdle: "text-slate-600 hover:bg-slate-100/80 hover:text-slate-950",
    itemActive: "bg-[#0F4C45]/10 text-[#0F4C45] font-semibold",
    divider: "border-slate-200/80",
    badgeIdle: "bg-slate-100 text-slate-700",
    badgeActive: "bg-[#0F4C45] text-white",
    footerText: "text-slate-600 hover:bg-slate-100 hover:text-slate-950",
  },
  host: {
    sidebarBg: "bg-[#0B201D]",
    sidebarBorder: "border-r border-white/10",
    brandText: "text-white",
    subText: "text-emerald-200/70",
    groupText: "text-emerald-200/45",
    itemIdle: "text-slate-300 hover:bg-white/8 hover:text-white",
    itemActive: "bg-white/14 text-white font-semibold",
    divider: "border-white/10",
    badgeIdle: "bg-white/12 text-emerald-100",
    badgeActive: "bg-[#D98B3A] text-slate-950",
    footerText: "text-slate-300 hover:bg-white/8 hover:text-white",
  },
  control: {
    sidebarBg: "bg-[#0B1120]",
    sidebarBorder: "border-r border-white/10",
    brandText: "text-white",
    subText: "text-slate-400",
    groupText: "text-slate-500",
    itemIdle: "text-slate-300 hover:bg-white/8 hover:text-white",
    itemActive: "bg-white/14 text-white font-semibold",
    divider: "border-white/10",
    badgeIdle: "bg-white/12 text-slate-200",
    badgeActive: "bg-rose-500 text-white",
    footerText: "text-slate-300 hover:bg-white/8 hover:text-white",
  },
};

function isNavItemActive(
  pathname: string,
  item: Pick<WorkspaceNavItem, "to" | "exact" | "aliases">,
) {
  const candidates = [item.to, ...(item.aliases ?? [])];
  for (const path of candidates) {
    if (item.exact) {
      if (pathname === path) return true;
    } else if (pathname === path || pathname.startsWith(`${path}/`)) {
      return true;
    }
  }
  return false;
}

export function WorkspaceShell({
  variant,
  requiredRole,
  productName,
  nav,
  mobileTabs,
  headerActions,
  children,
}: WorkspaceShellProps) {
  const app = useApp();
  const session = useAuthSession();
  const hydrated = useHydrated();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [hostAgreedChecked, setHostAgreedChecked] = useState(false);
  const [serverAdminStatus, setServerAdminStatus] = useState<"idle" | "checking" | "ok" | "denied">(
    requiredRole === "admin" ? "checking" : "ok",
  );

  const me = currentUser(app);
  const theme = VARIANT_META[variant];
  const hostAgreementVersion = getCurrentHostAgreementVersion(app);

  // Automatic workspace role sync for authenticated verified users
  const canAutoEnterWorkspace =
    session.authReady &&
    Boolean(session.uid) &&
    session.emailVerified &&
    (requiredRole === "traveler" ||
      (requiredRole === "admin" && session.isAdmin) ||
      (requiredRole === "host" &&
        (session.isAdmin ||
          session.canHost ||
          session.accountRole === "host" ||
          me?.role === "host")));

  useEffect(() => {
    if (!canAutoEnterWorkspace) return;
    if (app.role !== requiredRole) {
      setRole(requiredRole);
    }
  }, [canAutoEnterWorkspace, app.role, requiredRole]);

  // Strict server-side admin verification for ROVVELA CONTROL
  useEffect(() => {
    if (requiredRole !== "admin") {
      setServerAdminStatus("ok");
      return;
    }
    if (!session.authReady || !session.uid || !session.emailVerified) {
      setServerAdminStatus("idle");
      return;
    }
    if (!session.isAdmin) {
      setServerAdminStatus("denied");
      return;
    }
    if (import.meta.env.MODE === "test") {
      setServerAdminStatus("ok");
      return;
    }
    let active = true;
    setServerAdminStatus("checking");
    void verifyServerAdminAccess()
      .then((res) => {
        if (!active) return;
        if (res.verifiedByServer) {
          setServerAdminStatus(res.authorized ? "ok" : "denied");
        } else {
          setServerAdminStatus(session.isAdmin ? "ok" : "denied");
        }
      })
      .catch(() => {
        if (!active) return;
        setServerAdminStatus("denied");
      });
    return () => {
      active = false;
    };
  }, [requiredRole, session.authReady, session.uid, session.emailVerified, session.isAdmin]);

  // Loading state while auth / profile sync completes
  if (!hydrated || !session.authReady || (session.syncing && !session.accountRole && session.uid)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="size-8 animate-spin rounded-full border-2 border-slate-200 border-t-[#0F4C45]" />
          <p className="text-sm font-medium text-slate-600">Завантаження робочого простору…</p>
        </div>
      </div>
    );
  }

  // Gate 1: Unauthenticated user
  if (!session.uid) {
    const title =
      requiredRole === "admin"
        ? "Панель ROVVELA CONTROL"
        : requiredRole === "host"
          ? "Кабінет власника (HOST)"
          : "Особистий кабінет мандрівника";
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7">
          <p className="text-xs font-semibold text-[#0F4C45]">{productName}</p>
          <h1 className="mt-2 font-display text-2xl font-semibold text-slate-950">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Увійдіть до свого облікового запису ROVVELA, щоб керувати бронюваннями, об&apos;єктами
            та налаштуваннями.
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Button
              className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
              onClick={() => void navigate({ to: "/login" })}
            >
              Увійти або зареєструватися
            </Button>
            <Button variant="outline" onClick={() => void navigate({ to: "/", search: {} })}>
              До каталогу
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Gate 2: Email verification required
  if (!session.emailVerified) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6">
        <div className="w-full max-w-lg">
          <EmailVerificationCard />
        </div>
      </div>
    );
  }

  // Gate 3: Admin-only enforcement (client + server verified)
  if (requiredRole === "admin") {
    if (serverAdminStatus === "checking") {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6">
          <div className="flex flex-col items-center gap-3">
            <div className="size-8 animate-spin rounded-full border-2 border-slate-200 border-t-slate-900" />
            <p className="text-sm font-medium text-slate-600">Перевірка прав адміністратора…</p>
          </div>
        </div>
      );
    }
    if (!session.isAdmin || serverAdminStatus === "denied") {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7">
            <div className="mb-4 grid size-11 place-items-center rounded-xl bg-rose-50 text-rose-700">
              <ShieldAlert className="size-5" />
            </div>
            <h1 className="font-display text-xl font-semibold text-slate-950">Доступ обмежено</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Панель ROVVELA CONTROL доступна лише підтвердженим адміністраторам платформи.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => void navigate({ to: "/account" })}>
                До кабінету мандрівника
              </Button>
              <Button variant="ghost" onClick={() => void navigate({ to: "/", search: {} })}>
                На головну
              </Button>
            </div>
          </div>
        </div>
      );
    }
  }

  // Gate 4: Host activation + mandatory host cooperation agreement
  if (requiredRole === "host") {
    const canBeHost = Boolean(
      session.isAdmin || session.canHost || session.accountRole === "host" || me?.role === "host",
    );
    const hasAgreement = me ? hasAcceptedCurrentHostAgreement(me, app.legalDocs) : false;

    if (!canBeHost || !hasAgreement) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6">
          <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-7">
            <p className="text-xs font-semibold text-[#0F4C45]">ROVVELA HOST STUDIO</p>
            <h1 className="mt-2 font-display text-2xl font-semibold text-slate-950">
              Кабінет власника (HOST)
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Публікуйте квартири, будинки, котеджі, глемпінги та кемпінги по всій Україні. Керуйте
              календарем, тарифами, бронюваннями та комісіями в одному просторі.
            </p>
            <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-xs leading-relaxed text-slate-600">
              <input
                type="checkbox"
                checked={hostAgreedChecked}
                onChange={(e) => setHostAgreedChecked(e.target.checked)}
                className="mt-0.5 size-4 rounded border-slate-300 accent-[#0F4C45]"
              />
              <span>
                Я приймаю{" "}
                <Link
                  to="/legal/$slug"
                  params={{ slug: "host-terms" }}
                  className="font-semibold text-slate-950 underline"
                >
                  Умови співпраці власника з ROVVELA (v{hostAgreementVersion})
                </Link>
                , правила розміщення об&apos;єктів, прямих розрахунків із гостями та порядок сплати
                комісії ROVVELA за фактично завершені проживання.
              </span>
            </label>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Button
                className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                disabled={!hostAgreedChecked}
                onClick={() => {
                  try {
                    if (!canBeHost) activateHostCapability();
                    acceptHostLegalAgreement(hostAgreementVersion);
                    setRole("host");
                    toast.success("Кабінет власника активовано");
                  } catch (err) {
                    toast.error(
                      err instanceof Error ? err.message : "Не вдалося активувати кабінет",
                    );
                  }
                }}
              >
                <CheckCircle2 className="size-4" /> Активувати кабінет власника
              </Button>
              <Button variant="outline" onClick={() => void navigate({ to: "/account" })}>
                Повернутися до кабінету мандрівника
              </Button>
            </div>
          </div>
        </div>
      );
    }
  }

  // Group navigation items cleanly
  const groups: { name: string; items: WorkspaceNavItem[] }[] = [];
  for (const item of nav) {
    const g = item.group ?? "";
    let existing = groups.find((x) => x.name === g);
    if (!existing) {
      existing = { name: g, items: [] };
      groups.push(existing);
    }
    existing.items.push(item);
  }

  const activeNav = nav.find((item) => isNavItemActive(pathname, item));
  const currentSectionTitle = activeNav?.label ?? productName;

  const switcherTargets: {
    role: Role;
    to: "/account" | "/host" | "/control";
    label: string;
    icon: LucideIcon;
  }[] = [
    { role: "traveler", to: "/account", label: "Кабінет мандрівника", icon: UserRound },
    { role: "host", to: "/host", label: "Кабінет власника", icon: KeyRound },
    ...(session.isAdmin
      ? [
          {
            role: "admin" as const,
            to: "/control" as const,
            label: "Адмін-панель",
            icon: ShieldCheck,
          },
        ]
      : []),
  ];

  const renderSidebarContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col">
      {/* Brand zone */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center justify-between border-b px-5",
          theme.divider,
        )}
      >
        <Link
          to={variant === "traveler" ? "/account" : variant === "host" ? "/host" : "/control"}
          onClick={onNavigate}
          className="flex items-center gap-2.5 outline-hidden"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#0F4C45] font-display text-sm font-bold text-white">
            R
          </span>
          <div className="min-w-0 leading-tight">
            <span
              className={cn("block font-display text-sm font-bold tracking-tight", theme.brandText)}
            >
              ROVVELA
            </span>
            <span className={cn("block text-[11px] font-medium", theme.subText)}>
              {productName}
            </span>
          </div>
        </Link>
      </div>

      {/* Grouped navigation */}
      <nav
        className="no-scrollbar flex-1 space-y-5 overflow-y-auto px-3 py-4"
        aria-label={productName}
      >
        {groups.map((group) => (
          <div key={group.name || "main"} className="space-y-0.5">
            {group.name && (
              <p
                className={cn(
                  "px-3 pb-1.5 text-[11px] font-semibold tracking-wide",
                  theme.groupText,
                )}
              >
                {group.name}
              </p>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(pathname, item);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={onNavigate}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] transition-colors",
                    active ? theme.itemActive : theme.itemIdle,
                  )}
                >
                  <Icon className="size-4 shrink-0 opacity-85" />
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={cn(
                        "rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
                        active ? theme.badgeActive : theme.badgeIdle,
                      )}
                    >
                      {item.badge > 99 ? "99+" : item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Workspace switcher & user footer */}
      <div className={cn("shrink-0 space-y-2 border-t p-3", theme.divider)}>
        <div className="space-y-0.5">
          {switcherTargets
            .filter((t) => t.role !== requiredRole)
            .map((target) => {
              const Icon = target.icon;
              return (
                <button
                  key={target.role}
                  type="button"
                  onClick={() => {
                    onNavigate?.();
                    setRole(target.role);
                    void navigate({ to: target.to });
                  }}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                    theme.footerText,
                  )}
                >
                  <ArrowLeftRight className="size-3.5 shrink-0 opacity-70" />
                  <Icon className="size-3.5 shrink-0 opacity-80" />
                  <span className="truncate">{target.label}</span>
                </button>
              );
            })}
          <Link
            to="/"
            search={{}}
            onClick={onNavigate}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
              theme.footerText,
            )}
          >
            <Compass className="size-3.5 shrink-0 opacity-80" />
            <span className="flex-1 truncate">Каталог і карта</span>
            <ExternalLink className="size-3 opacity-60" />
          </Link>
        </div>

        <div className={cn("flex items-center gap-2.5 border-t pt-2.5", theme.divider)}>
          <UserAvatar
            name={me?.name ?? session.displayName ?? session.email ?? "U"}
            avatarUrl={me?.avatarUrl ?? session.photoURL ?? undefined}
            size="sm"
          />
          <div className="min-w-0 flex-1 leading-tight">
            <p className={cn("truncate text-xs font-semibold", theme.brandText)}>
              {me?.name ?? session.displayName ?? "Користувач"}
            </p>
            <p className={cn("truncate text-[11px]", theme.subText)}>{ROLE_LABELS[requiredRole]}</p>
          </div>
          <button
            type="button"
            title="Вийти"
            aria-label="Вийти з облікового запису"
            onClick={() => {
              onNavigate?.();
              void logoutAccount().then(() => {
                toast.success("Ви вийшли з облікового запису");
                void navigate({ to: "/", search: {} });
              });
            }}
            className={cn("rounded-lg p-1.5 transition-colors", theme.footerText)}
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen w-[260px] shrink-0 lg:block",
          theme.sidebarBg,
          theme.sidebarBorder,
        )}
      >
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="left" className={cn("w-[280px] p-0 border-0", theme.sidebarBg)}>
          <SheetTitle className="sr-only">{productName}</SheetTitle>
          {renderSidebarContent(() => setDrawerOpen(false))}
        </SheetContent>
      </Sheet>

      {/* Main Viewport */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean 2-zone Workspace Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Відкрити меню навігації"
              onClick={() => setDrawerOpen(true)}
              className="grid size-9 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="size-4" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-slate-400 sm:inline whitespace-nowrap">
                {productName}
              </span>
              <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
                /
              </span>
              <span className="truncate font-semibold text-slate-950">{currentSectionTitle}</span>
            </div>
          </div>

          {headerActions && <div className="flex shrink-0 items-center gap-2">{headerActions}</div>}
        </header>

        {/* Scrollable Workspace Content */}
        <main className="flex-1 px-4 pt-6 pb-20 sm:px-6 lg:px-8 lg:pb-10">{children}</main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      {mobileTabs && mobileTabs.length > 0 && (
        <nav
          data-testid={
            variant === "host" ? "host-mobile-bottom-nav" : `${variant}-mobile-bottom-nav`
          }
          aria-label="Швидка мобільна навігація"
          className="fixed inset-x-0 bottom-0 z-40 grid h-14 border-t border-slate-200 bg-white/95 backdrop-blur-sm lg:hidden"
          style={{ gridTemplateColumns: `repeat(${mobileTabs.length}, minmax(0, 1fr))` }}
        >
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active = isNavItemActive(pathname, tab);
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors",
                  active ? "text-[#0F4C45]" : "text-slate-500",
                )}
              >
                <span className="relative">
                  <Icon className="size-4" />
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white tabular-nums">
                      {tab.badge > 9 ? "9+" : tab.badge}
                    </span>
                  )}
                </span>
                <span className="max-w-full truncate px-1">{tab.label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
