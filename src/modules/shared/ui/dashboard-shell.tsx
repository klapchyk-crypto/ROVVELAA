import { Link, useHydrated, useLocation, useNavigate, type LinkProps } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Compass,
  Database,
  FileText,
  KeyRound,
  LogOut,
  Menu,
  MoreHorizontal,
  ShieldAlert,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { verifyServerAdminAccess } from "@/lib/commercial-client";
import {
  fetchAuthProviderAvailability,
  type AuthProviderAvailability,
} from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { ROLE_LABELS } from "../catalog";
import { CURRENT_HOST_LEGAL_VERSION } from "../legal-defaults";
import {
  acceptHostLegalAgreement,
  currentUser,
  loginWithGoogle,
  logoutAccount,
  seedDatabase,
  setRole,
  useApp,
  useAuthSession,
} from "../store";
import type { Role } from "../types";
import { EmailVerificationCard } from "./email-verification-card";
import { Avatar, Logo } from "./primitives";
import { RoleMenu } from "./role-menu";

export interface NavItem {
  to: NonNullable<LinkProps["to"]>;
  label: string;
  icon: LucideIcon;
  badge?: number;
  group?: string;
  aliases?: string[];
}

export type DashboardProduct = "TRAVELER" | "HOST" | "CONTROL";

interface Props {
  product: DashboardProduct;
  home: "/account" | "/host" | "/control";
  role: Role;
  nav: NavItem[];
  mobileBottomNav?: NavItem[];
  moreNav?: NavItem[];
  moreTitle?: string;
  topbar?: ReactNode;
  children: ReactNode;
}

function isNavItemActive(item: NavItem, home: string, pathname: string): boolean {
  const clean = pathname.endsWith("/") && pathname.length > 1 ? pathname.slice(0, -1) : pathname;
  const target = String(item.to);
  if (item.aliases?.some((a) => clean === a || clean.startsWith(`${a}/`))) {
    return true;
  }
  if (target === home) {
    return clean === home;
  }
  return clean === target || clean.startsWith(`${target}/`);
}

function NavList({
  nav,
  home,
  pathname,
  lightSidebar,
  onNavigate,
}: {
  nav: NavItem[];
  home: string;
  pathname: string;
  lightSidebar: boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex flex-col gap-0.5" aria-label="Навігація кабінету">
      {nav.map((item, i) => {
        const active = isNavItemActive(item, home, pathname);
        const Icon = item.icon;
        return (
          <div key={String(item.to)}>
            {item.group && (
              <div
                className={cn(
                  "px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em]",
                  lightSidebar ? "text-muted-foreground/80" : "text-ink-muted/70",
                  i > 0 && "pt-4",
                )}
              >
                {item.group}
              </div>
            )}
            <Link
              to={item.to}
              {...(onNavigate ? { onClick: onNavigate } : {})}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex h-9 items-center gap-2.5 rounded-md px-3 text-[13.5px] transition-colors",
                lightSidebar
                  ? active
                    ? "bg-primary/10 font-semibold text-primary"
                    : "text-foreground/75 hover:bg-muted/70 hover:text-foreground"
                  : active
                    ? "bg-ink-foreground/12 font-medium text-ink-foreground"
                    : "text-ink-muted hover:bg-ink-foreground/6 hover:text-ink-foreground",
              )}
            >
              {active && (
                <span
                  className={cn(
                    "absolute inset-y-1.5 left-0 w-0.5 rounded-r",
                    lightSidebar ? "bg-primary" : "bg-ember",
                  )}
                />
              )}
              <Icon
                className={cn(
                  "size-4 shrink-0",
                  lightSidebar
                    ? active
                      ? "text-primary"
                      : "text-muted-foreground group-hover:text-foreground"
                    : active
                      ? "text-ember"
                      : "text-ink-muted group-hover:text-ink-foreground",
                )}
              />
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              {item.badge ? (
                <span
                  className={cn(
                    "tabular rounded px-1.5 py-px text-[11px] font-semibold leading-4",
                    lightSidebar
                      ? "bg-primary text-primary-foreground"
                      : "bg-ember text-ember-foreground",
                  )}
                >
                  {item.badge > 99 ? "99+" : item.badge}
                </span>
              ) : null}
            </Link>
          </div>
        );
      })}
    </nav>
  );
}

const PRODUCT_TITLE: Record<DashboardProduct, string> = {
  TRAVELER: "Кабінет мандрівника",
  HOST: "Кабінет власника",
  CONTROL: "Панель керування ROVVELA CONTROL",
};

const PRODUCT_SUB: Record<DashboardProduct, string> = {
  TRAVELER: "TRAVELER",
  HOST: "HOST",
  CONTROL: "CONTROL",
};

export function DashboardShell({
  product,
  home,
  role,
  nav,
  mobileBottomNav,
  moreNav,
  moreTitle,
  topbar,
  children,
}: Props) {
  const hydrated = useHydrated();
  const app = useApp();
  const session = useAuthSession();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hostAgreed, setHostAgreed] = useState(false);
  const [providers, setProviders] = useState<AuthProviderAvailability | null>(null);
  const [serverAdminDenied, setServerAdminDenied] = useState(false);
  const [serverAdminReason, setServerAdminReason] = useState("");

  useEffect(() => {
    setOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (session.uid || import.meta.env.MODE === "test") return;
    let active = true;
    void fetchAuthProviderAvailability().then((res) => {
      if (active) setProviders(res);
    });
    return () => {
      active = false;
    };
  }, [session.uid]);

  useEffect(() => {
    if (
      role !== "admin" ||
      !session.uid ||
      !session.emailVerified ||
      !session.isAdmin ||
      import.meta.env.MODE === "test"
    ) {
      setServerAdminDenied(false);
      setServerAdminReason("");
      return;
    }
    let active = true;
    void verifyServerAdminAccess().then((res) => {
      if (!active) return;
      if (res.verifiedByServer && !res.authorized) {
        setServerAdminDenied(true);
        setServerAdminReason(
          res.error ?? "Серверна перевірка прав адміністратора не пройдена.",
        );
      } else {
        setServerAdminDenied(false);
        setServerAdminReason("");
      }
    });
    return () => {
      active = false;
    };
  }, [role, session.uid, session.emailVerified, session.isAdmin]);

  const me = currentUser(app);
  const canAutoEnterWorkspace =
    Boolean(session.authReady && session.uid && session.emailVerified) &&
    (role === "traveler" ||
      (role === "admin" && session.isAdmin && !serverAdminDenied) ||
      (role === "host" &&
        Boolean(session.isAdmin || session.canHost || me?.role === "host" || me?.canHost)));

  useEffect(() => {
    if (canAutoEnterWorkspace && app.role !== role) {
      setRole(role);
    }
  }, [canAutoEnterWorkspace, app.role, role]);

  if (!hydrated || !session.authReady || (session.syncing && !session.accountRole)) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <div className="size-8 animate-spin rounded-full border-2 border-border border-t-primary" />
      </div>
    );
  }

  if (!session.uid) {
    const googleEnabled = providers?.google === true;
    return (
      <div className="grid min-h-screen place-items-center bg-background px-4">
        <div className="w-full max-w-md animate-rise rounded-lg border bg-card p-6">
          <Logo sub={PRODUCT_SUB[product]} />
          <h1 className="mt-6 text-xl font-semibold">Увійдіть для доступу: {PRODUCT_TITLE[product]}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Авторизуйтеся через Email, Google, Apple або Facebook, щоб переглядати бронювання,
            повідомлення, об&apos;єкти та налаштування.
          </p>
          <div className="mt-5 flex flex-col gap-2">
            <Button asChild className="w-full">
              <Link to="/login">Перейти до входу</Link>
            </Button>
            {googleEnabled && (
              <Button
                variant="outline"
                disabled={busy}
                className="w-full"
                onClick={() => {
                  setBusy(true);
                  void loginWithGoogle().catch((err) => {
                    toast.error(err instanceof Error ? err.message : "Помилка авторизації");
                    setBusy(false);
                  });
                }}
              >
                Увійти через Google
              </Button>
            )}
            <Button variant="outline" asChild className="w-full">
              <Link to="/">На головну ROVVELA</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!session.emailVerified) {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-4">
        <div className="w-full max-w-lg animate-rise">
          <div className="mb-3 flex justify-center">
            <Logo sub={PRODUCT_SUB[product]} />
          </div>
          <EmailVerificationCard />
        </div>
      </div>
    );
  }

  if (role === "admin" && (!session.isAdmin || serverAdminDenied)) {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-4">
        <div className="w-full max-w-md animate-rise rounded-lg border bg-card p-6">
          <Logo sub={PRODUCT_SUB[product]} />
          <div className="mt-6 flex items-center gap-2 text-destructive">
            <ShieldAlert className="size-5" />
            <h1 className="text-xl font-semibold">Доступ обмежено</h1>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {serverAdminReason ||
              `Панель ROVVELA CONTROL доступна лише обліковому запису адміністратора (${session.email}).`}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button asChild className="flex-1">
              <Link to="/account">Кабінет мандрівника</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/">На головну</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const needsHostAgreement =
    role === "host" &&
    import.meta.env.MODE !== "test" &&
    !session.isAdmin &&
    me &&
    !me.hostTermsAcceptedAt &&
    !app.listings.some((l) => l.hostUid === (me.uid ?? me.id) || l.hostId === me.id);

  if (needsHostAgreement) {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-4">
        <div className="w-full max-w-lg animate-rise rounded-lg border bg-card p-6">
          <Logo sub={PRODUCT_SUB[product]} />
          <h1 className="mt-6 text-xl font-semibold">Угода власника об&apos;єкта ROVVELA</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Перед початком розміщення об&apos;єктів та приймання бронювань ознайомтеся з правилами
            для власників, комісією платформи та порядком розрахунків.
          </p>
          <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-md border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
            <input
              type="checkbox"
              checked={hostAgreed}
              onChange={(e) => setHostAgreed(e.target.checked)}
              className="mt-0.5 size-4 rounded border-input accent-primary"
            />
            <span>
              Я приймаю{" "}
              <Link
                to="/legal/$slug"
                params={{ slug: "host-terms" }}
                className="font-medium text-foreground underline"
              >
                Угоду для власників об&apos;єктів
              </Link>
              ,{" "}
              <Link
                to="/legal/$slug"
                params={{ slug: "listing-rules" }}
                className="font-medium text-foreground underline"
              >
                Правила розміщення об&apos;єктів
              </Link>{" "}
              та{" "}
              <Link
                to="/legal/$slug"
                params={{ slug: "commission-rules" }}
                className="font-medium text-foreground underline"
              >
                Умови комісії та виплат
              </Link>{" "}
              ROVVELA (версія {CURRENT_HOST_LEGAL_VERSION}).
            </span>
          </label>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <Button
              disabled={!hostAgreed}
              className="flex-1"
              onClick={() => {
                try {
                  acceptHostLegalAgreement(CURRENT_HOST_LEGAL_VERSION);
                  setRole("host");
                  toast.success("Угоду власника прийнято");
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Не вдалося зберегти згоду");
                }
              }}
            >
              Прийняти та відкрити кабінет власника
            </Button>
            <Button variant="outline" asChild>
              <Link to="/">На головну</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (role !== "traveler" && app.role !== role) {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-4">
        <div className="w-full max-w-md animate-rise rounded-lg border bg-card p-6">
          <Logo sub={PRODUCT_SUB[product]} />
          <h1 className="mt-6 text-xl font-semibold">
            Перемкнутися на роль «{ROLE_LABELS[role]}»
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Ви авторизовані як {session.email}. Оберіть робочий простір «{ROLE_LABELS[role]}», щоб
            продовжити.
          </p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <Button onClick={() => setRole(role)} className="flex-1">
              Перейти в {PRODUCT_SUB[product]}
            </Button>
            <Button variant="outline" asChild>
              <Link to="/">На головну</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const lightSidebar = product === "TRAVELER";
  const sidebarSurface =
    product === "CONTROL"
      ? "bg-ink text-ink-foreground"
      : product === "HOST"
        ? "bg-forest-deep text-ink-foreground"
        : "bg-card text-foreground border-r border-border";

  const footerLinkCls = lightSidebar
    ? "flex h-9 items-center gap-2 rounded-md px-3 text-[13px] text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground"
    : "flex h-9 items-center gap-2 rounded-md px-3 text-[13px] text-ink-muted transition-colors hover:bg-ink-foreground/6 hover:text-ink-foreground";

  const accentLinkCls = lightSidebar
    ? "flex h-9 items-center gap-2 rounded-md px-3 text-[13px] font-medium text-primary transition-colors hover:bg-primary/10"
    : "flex h-9 items-center gap-2 rounded-md px-3 text-[13px] font-medium text-ember transition-colors hover:bg-ink-foreground/6 hover:text-ink-foreground";

  const handleSignOut = () => {
    void logoutAccount().then(() => {
      toast.success("Ви вийшли з облікового запису");
      void navigate({ to: "/" });
    });
  };

  const sidebar = (onNavigate?: () => void) => (
    <div className={cn("flex h-full flex-col", sidebarSurface)}>
      <div
        className={cn(
          "flex h-14 shrink-0 items-center px-4",
          lightSidebar ? "border-b border-border" : "border-b border-ink-foreground/10",
        )}
      >
        <Logo sub={PRODUCT_SUB[product]} light={!lightSidebar} to={home} />
      </div>

      <div className="no-scrollbar flex-1 overflow-y-auto px-2.5 py-3">
        <NavList
          nav={nav}
          home={home}
          pathname={pathname}
          lightSidebar={lightSidebar}
          {...(onNavigate ? { onNavigate } : {})}
        />
      </div>

      <div
        className={cn(
          "shrink-0 space-y-0.5 border-t p-2.5",
          lightSidebar ? "border-border" : "border-ink-foreground/10",
        )}
      >
        {product !== "TRAVELER" && (
          <Link
            to="/account"
            onClick={() => {
              setRole("traveler");
              onNavigate?.();
            }}
            className={footerLinkCls}
          >
            <Compass className="size-4 shrink-0" />
            <span className="truncate">Кабінет мандрівника</span>
          </Link>
        )}
        {product !== "HOST" && (
          <Link
            to="/host"
            onClick={() => {
              setRole("host");
              onNavigate?.();
            }}
            className={accentLinkCls}
          >
            <KeyRound className="size-4 shrink-0" />
            <span className="truncate">Кабінет власника (HOST)</span>
          </Link>
        )}
        {product !== "CONTROL" && session.isAdmin && (
          <Link
            to="/control"
            onClick={() => {
              setRole("admin");
              onNavigate?.();
            }}
            className={accentLinkCls}
          >
            <ShieldCheck className="size-4 shrink-0" />
            <span className="truncate">Панель ROVVELA CONTROL</span>
          </Link>
        )}
        <Link
          to="/legal"
          {...(onNavigate ? { onClick: onNavigate } : {})}
          className={footerLinkCls}
        >
          <FileText className="size-4 shrink-0" />
          <span className="truncate">Юридичні документи</span>
        </Link>
        <Link to="/" className={footerLinkCls}>
          <ArrowUpRight className="size-4 shrink-0" />
          <span className="truncate">Відкрити сайт ROVVELA</span>
        </Link>

        {/* Compact user footer with quick sign out */}
        {me && (
          <div
            className={cn(
              "mt-2 flex items-center gap-2.5 rounded-md border px-2.5 py-2",
              lightSidebar
                ? "border-border bg-muted/35"
                : "border-ink-foreground/10 bg-ink-foreground/5",
            )}
          >
            <Avatar name={me.name} className="size-8 shrink-0" />
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "truncate text-xs font-semibold",
                  lightSidebar ? "text-foreground" : "text-ink-foreground",
                )}
              >
                {me.name}
              </p>
              <p
                className={cn(
                  "truncate text-[11px]",
                  lightSidebar ? "text-muted-foreground" : "text-ink-muted",
                )}
              >
                {me.email}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Вийти з акаунта"
              title="Вийти з акаунта"
              className={cn(
                "grid size-7 shrink-0 place-items-center rounded-md transition-colors",
                lightSidebar
                  ? "text-muted-foreground hover:bg-muted hover:text-foreground"
                  : "text-ink-muted hover:bg-ink-foreground/10 hover:text-ink-foreground",
              )}
            >
              <LogOut className="size-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  const hasBottomNav = Boolean(mobileBottomNav && mobileBottomNav.length > 0);
  const moreBadgeTotal = (moreNav ?? []).reduce((sum, item) => sum + (item.badge ?? 0), 0);
  const isMoreActive = (moreNav ?? []).some((item) => isNavItemActive(item, home, pathname));
  const bottomNavTestId =
    product === "HOST"
      ? "host-mobile-bottom-nav"
      : product === "TRAVELER"
        ? "traveler-mobile-bottom-nav"
        : "control-mobile-bottom-nav";

  return (
    <div className="min-h-screen overflow-x-clip bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar()}</aside>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="left"
          className={cn(
            "w-72 border-0 p-0",
            !lightSidebar && "[&>button]:text-ink-foreground",
          )}
        >
          <SheetTitle className="sr-only">Навігація</SheetTitle>
          {sidebar(() => setOpen(false))}
        </SheetContent>
      </Sheet>

      {hasBottomNav && (
        <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
          <SheetContent
            side="bottom"
            className="max-h-[82vh] overflow-y-auto rounded-t-xl border-t bg-card px-4 pb-8 pt-4 lg:hidden"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border" aria-hidden />
            <SheetTitle className="mb-3 text-base font-semibold">
              {moreTitle ?? PRODUCT_TITLE[product]}
            </SheetTitle>
            <nav className="divide-y divide-border/70">
              {(moreNav ?? []).map((item) => {
                const Icon = item.icon;
                const active = isNavItemActive(item, home, pathname);
                return (
                  <Link
                    key={String(item.to)}
                    to={item.to}
                    onClick={() => setMoreOpen(false)}
                    className={cn(
                      "flex min-h-12 items-center gap-3 px-2 py-2.5 text-sm transition-colors",
                      active ? "font-semibold text-primary" : "text-foreground",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-4.5 shrink-0",
                        active ? "text-primary" : "text-muted-foreground",
                      )}
                    />
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {item.badge ? (
                      <span className="tabular rounded bg-primary px-1.5 py-0.5 text-xs font-semibold text-primary-foreground">
                        {item.badge}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
              {product !== "HOST" && (
                <Link
                  to="/host"
                  onClick={() => {
                    setRole("host");
                    setMoreOpen(false);
                  }}
                  className="flex min-h-12 items-center gap-3 px-2 py-2.5 text-sm font-medium text-primary"
                >
                  <KeyRound className="size-4.5 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">Кабінет власника (HOST)</span>
                </Link>
              )}
              {product !== "CONTROL" && session.isAdmin && (
                <Link
                  to="/control"
                  onClick={() => {
                    setRole("admin");
                    setMoreOpen(false);
                  }}
                  className="flex min-h-12 items-center gap-3 px-2 py-2.5 text-sm font-medium text-ember-foreground"
                >
                  <ShieldCheck className="size-4.5 shrink-0 text-ember-foreground" />
                  <span className="min-w-0 flex-1 truncate">Панель ROVVELA CONTROL</span>
                </Link>
              )}
              <Link
                to="/"
                onClick={() => setMoreOpen(false)}
                className="flex min-h-12 items-center gap-3 px-2 py-2.5 text-sm text-muted-foreground"
              >
                <ArrowUpRight className="size-4.5 shrink-0" />
                <span className="min-w-0 flex-1 truncate">Відкрити сайт ROVVELA</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  handleSignOut();
                }}
                className="flex min-h-12 w-full items-center gap-3 px-2 py-2.5 text-left text-sm text-destructive"
              >
                <LogOut className="size-4.5 shrink-0" />
                <span className="min-w-0 flex-1 truncate">Вийти з акаунта</span>
              </button>
            </nav>
          </SheetContent>
        </Sheet>
      )}

      <div className="lg:pl-64">
        <header
          className={cn(
            "sticky top-0 z-20 flex items-center gap-2 border-b bg-background/95 px-3 backdrop-blur-md sm:px-6",
            hasBottomNav ? "h-13 sm:h-14" : "h-14",
          )}
        >
          <Button
            variant="ghost"
            size="icon"
            className="size-9 shrink-0 lg:hidden"
            aria-label="Відкрити меню"
            onClick={() => setOpen(true)}
          >
            <Menu className="size-5" />
          </Button>
          <div className="flex min-w-0 flex-1 items-center gap-2">{topbar}</div>
          <RoleMenu compact />
        </header>

        <main
          className={cn(
            "mx-auto w-full max-w-[1440px] animate-fade px-3 py-5 sm:px-6 sm:py-6",
            hasBottomNav && "pb-24 lg:pb-8",
          )}
        >
          {session.isAdmin && session.dbSeeded === false && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-ember/50 bg-ember/10 p-4 text-sm">
              <div>
                <p className="font-semibold">База даних ще порожня</p>
                <p className="text-xs text-muted-foreground">
                  Зараз відображаються локальні демо-дані. Натисніть кнопку або запустіть SQL-міграцію,
                  щоб перенести демонстраційні об&apos;єкти у базу даних.
                </p>
              </div>
              <Button
                size="sm"
                disabled={busy || session.syncing}
                onClick={() => {
                  setBusy(true);
                  void seedDatabase()
                    .then(() => toast.success("Демо-дані перенесено у Supabase"))
                    .catch((err) =>
                      toast.error(err instanceof Error ? err.message : "Помилка імпорту"),
                    )
                    .finally(() => setBusy(false));
                }}
              >
                <Database className="size-4" />
                {busy || session.syncing ? "Імпортуємо…" : "Імпортувати демо-дані в Supabase"}
              </Button>
            </div>
          )}
          {children}
        </main>
      </div>

      {hasBottomNav && mobileBottomNav && (
        <nav
          aria-label={`Мобільна навігація: ${PRODUCT_TITLE[product]}`}
          data-testid={bottomNavTestId}
          className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 backdrop-blur-md lg:hidden"
          style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        >
          <div
            className="mx-auto grid h-15 max-w-lg items-stretch"
            style={{
              gridTemplateColumns: `repeat(${mobileBottomNav.length + (moreNav?.length ? 1 : 0)}, minmax(0, 1fr))`,
            }}
          >
            {mobileBottomNav.map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(item, home, pathname);
              return (
                <Link
                  key={String(item.to)}
                  to={item.to}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex min-h-12 flex-col items-center justify-center gap-0.5 px-1 text-[11px] transition-colors",
                    active
                      ? "font-semibold text-primary"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {active && (
                    <span className="absolute inset-x-3 top-0 h-0.5 rounded-full bg-primary" />
                  )}
                  <span className="relative">
                    <Icon className="size-4.5" />
                    {item.badge ? (
                      <span className="tabular absolute -right-2.5 -top-1.5 grid min-w-4 place-items-center rounded bg-primary px-1 text-[10px] font-semibold leading-4 text-primary-foreground">
                        {item.badge > 99 ? "99+" : item.badge}
                      </span>
                    ) : null}
                  </span>
                  <span className="max-w-full truncate leading-tight">{item.label}</span>
                </Link>
              );
            })}
            {moreNav && moreNav.length > 0 && (
              <button
                type="button"
                aria-label="Ще розділи"
                aria-expanded={moreOpen}
                onClick={() => setMoreOpen(true)}
                className={cn(
                  "relative flex min-h-12 flex-col items-center justify-center gap-0.5 px-1 text-[11px] transition-colors",
                  isMoreActive || moreOpen
                    ? "font-semibold text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {isMoreActive && (
                  <span className="absolute inset-x-3 top-0 h-0.5 rounded-full bg-primary" />
                )}
                <span className="relative">
                  <MoreHorizontal className="size-4.5" />
                  {moreBadgeTotal > 0 && (
                    <span className="tabular absolute -right-2.5 -top-1.5 grid min-w-4 place-items-center rounded bg-primary px-1 text-[10px] font-semibold leading-4 text-primary-foreground">
                      {moreBadgeTotal > 99 ? "99+" : moreBadgeTotal}
                    </span>
                  )}
                </span>
                <span className="max-w-full truncate leading-tight">Ще</span>
              </button>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
