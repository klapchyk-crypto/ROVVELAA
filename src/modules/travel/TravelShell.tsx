import { Link } from "@tanstack/react-router";
import { Bell, CalendarCheck, Heart, Home, KeyRound, Map as MapIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useI18n } from "@/lib/i18n";
import { SITE_EMAILS } from "@/lib/site-config";
import { fmtDateTime } from "@/modules/shared/format";
import {
  currentUser,
  markAppNotificationsRead,
  setRole,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";
import { openCookiePreferencesModal } from "@/modules/shared/cookie-consent";
import { Logo } from "@/modules/shared/ui/primitives";
import { PWAInstallButton } from "@/modules/shared/ui/pwa-controls";
import { RoleMenu } from "@/modules/shared/ui/role-menu";

function emailBadge(status: string) {
  if (status === "sent") return "Надіслано на email";
  return "У кабінеті";
}

export function TravelNavLinks() {
  const app = useApp();
  const { t } = useI18n();
  const session = useAuthSession();
  const me = currentUser(app);
  const isSignedIn = Boolean(session.uid && session.emailVerified);
  const isHost = Boolean(
    session.canHost || session.accountRole === "host" || me?.canHost || me?.role === "host",
  );

  const linkClass =
    "flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground data-[status=active]:bg-accent data-[status=active]:font-medium data-[status=active]:text-foreground sm:px-3";

  return (
    <>
      <Link to="/" search={{}} activeOptions={{ exact: true }} className={linkClass}>
        <MapIcon className="size-4" />
        <span className="hidden md:inline">{t("nav.map")}</span>
        <span className="sr-only md:hidden">{t("nav.map")}</span>
      </Link>

      {isSignedIn && (
        <>
          <Link to="/account/favorites" className={linkClass}>
            <Heart className="size-4" />
            <span className="hidden md:inline">{t("traveler.nav.favorites")}</span>
            <span className="sr-only md:hidden">{t("traveler.nav.favorites")}</span>
          </Link>
          <Link to="/account/bookings" className={linkClass}>
            <CalendarCheck className="size-4" />
            <span className="hidden md:inline">{t("traveler.nav.bookings")}</span>
            <span className="sr-only md:hidden">{t("traveler.nav.bookings")}</span>
          </Link>
        </>
      )}

      {isSignedIn && (isHost || session.isAdmin) ? (
        <Link
          to="/host"
          onClick={() => {
            if (!session.isAdmin) setRole("host");
          }}
          className={linkClass}
          data-testid="travel-nav-host-link"
        >
          <KeyRound className="size-4" />
          <span className="hidden xl:inline">{t("nav.hostCabinet")}</span>
          <span className="hidden md:inline xl:hidden">{t("roleMenu.roleHost")}</span>
        </Link>
      ) : isSignedIn ? (
        <Link to="/host" className={linkClass} data-testid="travel-nav-become-host-link">
          <Home className="size-4" />
          <span className="hidden md:inline">{t("roleMenu.becomeHost")}</span>
        </Link>
      ) : (
        <Link
          to="/login"
          search={{ mode: "register", role: "host" } as never}
          className={linkClass}
          data-testid="travel-nav-become-host-link"
        >
          <Home className="size-4" />
          <span className="hidden md:inline">{t("roleMenu.becomeHost")}</span>
        </Link>
      )}
    </>
  );
}

export function TravelShell({
  children,
  wide = false,
  stickyBottomOffset = false,
}: {
  children: ReactNode;
  wide?: boolean;
  stickyBottomOffset?: boolean;
}) {
  const app = useApp();
  const session = useAuthSession();
  const me = currentUser(app);
  const myNotifications =
    me && session.uid && session.emailVerified
      ? app.notifications.filter((n) => n.userUid === (me.uid ?? me.id) || n.userId === me.id)
      : [];
  const hasUnread = myNotifications.some((n) => !n.read);

  return (
    <div className="rovvela-canvas min-h-screen">
      <header className="glass-nav pt-safe sticky top-0 z-30 border-b">
        <div className="mx-auto flex h-15 max-w-7xl items-center gap-1.5 px-2.5 sm:gap-2 sm:px-5">
          <Logo sub="TRAVEL" />
          <Link
            to="/about"
            className="ml-2 flex h-9 shrink-0 items-center whitespace-nowrap rounded-full px-3 text-sm font-medium text-neutral-700 transition-colors hover:bg-white/60 hover:text-neutral-950 data-[status=active]:bg-white/80 data-[status=active]:text-neutral-950 sm:ml-4"
          >
            Про нас
          </Link>
          <nav className="ml-auto flex items-center gap-0.5">
            <TravelNavLinks />
          </nav>
          {me && session.uid && session.emailVerified && (
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="relative size-9 shrink-0 rounded-full"
                  aria-label="Сповіщення"
                >
                  <Bell className="size-4" />
                  {hasUnread && (
                    <span className="absolute right-2 top-2 size-1.5 rounded-full bg-ember" />
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-[min(92vw,23rem)]">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-base font-semibold sm:text-sm">Сповіщення</h3>
                  {hasUnread && (
                    <Button
                      variant="link"
                      size="sm"
                      onClick={() => markAppNotificationsRead(me.id)}
                    >
                      Прочитати всі
                    </Button>
                  )}
                </div>
                {myNotifications.length === 0 ? (
                  <p className="py-3 text-[15px] text-muted-foreground sm:text-sm">Поки що сповіщень немає</p>
                ) : (
                  <div className="max-h-80 divide-y overflow-y-auto">
                    {myNotifications.slice(0, 10).map((n) => (
                      <div key={n.id} className="py-3 text-[15px] sm:py-2.5 sm:text-sm">
                        <p className={!n.read ? "font-medium" : "text-muted-foreground"}>
                          {n.title}
                        </p>
                        <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground sm:text-xs">{n.body}</p>
                        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[13px] text-muted-foreground sm:mt-1 sm:text-[11px]">
                          <span>{fmtDateTime(n.createdAt)}</span>
                          <span className="rounded bg-muted px-1.5 py-0.5">
                            {emailBadge(n.emailStatus)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </PopoverContent>
            </Popover>
          )}
          <RoleMenu compact />
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-6xl justify-end px-3 pt-2.5 empty:hidden md:hidden">
        <PWAInstallButton compact className="h-9 rounded-full px-2.5 shadow-xs" />
      </div>
      <main
        className={`mx-auto w-full animate-fade px-3 py-6 sm:px-6 ${wide ? "max-w-7xl" : "max-w-6xl"}`}
      >
        {children}
      </main>
      <footer
        className={`mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 border-t px-3 pt-5 text-[13.5px] text-muted-foreground sm:px-5 sm:text-xs ${
          stickyBottomOffset ? "pb-28 lg:pb-8" : "pb-8"
        }`}
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>© {new Date().getFullYear()} ROVVELA · Україна</span>
          <a
            href={`mailto:${SITE_EMAILS.support}`}
            className="transition-colors hover:text-foreground"
          >
            {SITE_EMAILS.support}
          </a>
        </div>
        <nav
          aria-label="Юридичні документи"
          className="flex flex-wrap items-center gap-x-4 gap-y-2"
        >
          <Link to="/about" className="hover:text-foreground">
            Про нас
          </Link>
          <Link to="/contacts" className="hover:text-foreground">
            Контакти
          </Link>
          <Link to="/legal/$slug" params={{ slug: "terms" }} className="hover:text-foreground">
            Умови використання
          </Link>
          <Link to="/legal/$slug" params={{ slug: "privacy" }} className="hover:text-foreground">
            Конфіденційність
          </Link>
          <Link to="/legal/$slug" params={{ slug: "cookies" }} className="hover:text-foreground">
            Cookies
          </Link>
          <Link
            to="/legal/$slug"
            params={{ slug: "booking-rules" }}
            className="hover:text-foreground"
          >
            Правила бронювання
          </Link>
          <button
            type="button"
            onClick={() => openCookiePreferencesModal()}
            className="cursor-pointer transition-colors hover:text-foreground"
          >
            Налаштування Cookie
          </button>
          <Link to="/legal" className="font-medium text-foreground hover:underline">
            Усі документи
          </Link>
        </nav>
      </footer>
    </div>
  );
}
