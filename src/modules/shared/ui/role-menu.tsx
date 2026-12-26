import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  CalendarCheck,
  Heart,
  Home,
  KeyRound,
  LogIn,
  LogOut,
  MailCheck,
  Menu,
  MessageSquare,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  canUseTestMode,
  currentUser,
  isTravelerOfRecord,
  loginWithGoogle,
  logoutAccount,
  setRole,
  useApp,
  useAuthSession,
} from "../store";
import { Avatar } from "./primitives";

/**
 * Unified Airbnb-style Profile Menu.
 * Single account model:
 * - Regular user: Мої бронювання · Мій профіль · Повідомлення · Обране · Стати власником / Здавати житло · Вийти
 * - Host: Мої бронювання · Мій профіль · Повідомлення · Обране · Кабінет власника · Вийти
 * - Admin: same + Адмін-панель
 * Uses real <Link> elements via DropdownMenuItem asChild so desktop & mobile touch navigation always resolves cleanly.
 */
export function RoleMenu({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const app = useApp();
  const { t } = useI18n();
  const session = useAuthSession();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isInsideHostCabinet = pathname === "/host" || pathname.startsWith("/host/");
  const user = currentUser(app);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const isHost = Boolean(
    session.canHost || session.accountRole === "host" || user?.canHost || user?.role === "host",
  );
  const includeTest = canUseTestMode(app, session);

  const activeBookingsCount = user
    ? app.bookings.filter(
        (b) =>
          (includeTest || !b.isTest) &&
          isTravelerOfRecord(b, user) &&
          ["pending", "awaiting_payment", "confirmed", "checked_in", "awaiting_stay_confirmation"].includes(
            b.status,
          ),
      ).length
    : 0;

  const unreadMessagesCount = user
    ? app.threads.filter(
        (t) =>
          (t.travelerId === user.id || (user.uid && t.travelerUid === user.uid)) && t.unread,
      ).length
    : 0;

  const unreadNotifsCount = user
    ? app.notifications.filter(
        (n) =>
          (n.userId === user.id || (user.uid && n.userUid === user.uid)) &&
          (!n.role || n.role === "traveler") &&
          !n.read,
      ).length
    : 0;

  const hasUnreadBadge = unreadMessagesCount + unreadNotifsCount > 0;

  const handleGoogleSignIn = async () => {
    setOpen(false);
    setBusy(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося увійти через Google");
      setBusy(false);
    }
  };

  const handleSignOut = () => {
    setOpen(false);
    void logoutAccount().then(() => {
      toast.success("Ви вийшли з облікового запису");
      void navigate({ to: "/", search: {} });
    });
  };

  const roleSubtitle = !session.uid
    ? t("auth.loginPrompt")
    : !session.emailVerified
      ? `${session.email ?? ""}`
      : session.isAdmin
        ? `${session.email ?? ""} · ${t("roleMenu.roleAdmin")}`
        : isHost
          ? `${session.email ?? ""} · ${t("roleMenu.roleHost")}`
          : session.email ?? "";

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        data-testid="profile-menu-trigger"
        aria-label={t("roleMenu.account")}
        className={cn(
          "glass-soft relative flex min-h-[40px] min-w-[44px] items-center gap-2 rounded-full pl-2.5 pr-1.5 text-sm font-medium text-neutral-900 outline-hidden transition-all hover:bg-white/85 focus-visible:ring-2 focus-visible:ring-[#0F4C45]/40",
          className,
        )}
      >
        <Menu className="size-4 text-neutral-700" aria-hidden="true" />
        {!compact && (
          <span className="hidden max-w-28 truncate text-xs font-semibold sm:block">
            {user ? user.name.split(/\s+/)[0] : t("nav.login")}
          </span>
        )}
        <span className="relative">
          {user ? (
            <Avatar name={user.name} className="size-7" />
          ) : (
            <span className="grid size-7 place-items-center rounded-full bg-[#0F4C45]/12 text-[#0F4C45]">
              <UserRound className="size-4" />
            </span>
          )}
          {hasUnreadBadge && session.uid && session.emailVerified && (
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-[#0F4C45] ring-2 ring-white"
            />
          )}
        </span>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="glass-sheet z-[70] w-[min(calc(100vw-1.5rem),19.5rem)] rounded-2xl border-white/80 p-1.5 shadow-xl md:w-72"
      >
        <DropdownMenuLabel className="px-2.5 py-2 font-normal">
          <div className="truncate text-base font-semibold text-neutral-950 md:text-sm">
            {user ? user.name : t("roleMenu.guestTitle")}
          </div>
          <div className="truncate text-[13.5px] text-neutral-600 md:text-xs">{roleSubtitle}</div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {!session.uid ? (
          <>
            <DropdownMenuItem asChild className="min-h-[46px] cursor-pointer rounded-xl px-2.5 md:min-h-[44px]">
              <Link to="/login" onClick={() => setOpen(false)}>
                <UserRound className="size-4 text-[#0F4C45]" />
                <span className="flex-1 font-medium">
                  {t("roleMenu.loginOrRegister")}
                  <span className="block text-[13px] font-normal text-neutral-600 md:text-[11px]">
                    {t("roleMenu.loginSubtitle")}
                  </span>
                </span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem
              className="min-h-[46px] cursor-pointer rounded-xl px-2.5 md:min-h-[44px]"
              disabled={busy}
              onSelect={() => void handleGoogleSignIn()}
            >
              <LogIn className="size-4 text-[#0F4C45]" />
              <span className="flex-1">
                {t("roleMenu.continueGoogle")}
                <span className="block text-[13px] text-neutral-600 md:text-[11px]">
                  {t("roleMenu.continueGoogleSub")}
                </span>
              </span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="min-h-[46px] cursor-pointer rounded-xl px-2.5 md:min-h-[44px]">
              <Link
                to="/login"
                search={{ mode: "register", role: "host" } as never}
                onClick={() => setOpen(false)}
              >
                <Home className="size-4 text-[#0F4C45]" />
                <span className="flex-1">
                  {t("roleMenu.becomeHostFull")}
                  <span className="block text-[13px] text-neutral-600 md:text-[11px]">
                    {t("roleMenu.becomeHostSub")}
                  </span>
                </span>
              </Link>
            </DropdownMenuItem>
          </>
        ) : !session.emailVerified ? (
          <>
            <DropdownMenuItem asChild className="min-h-[46px] cursor-pointer rounded-xl px-2.5 md:min-h-[44px]">
              <Link to="/login" onClick={() => setOpen(false)}>
                <MailCheck className="size-4 text-ember" />
                <span className="flex-1">
                  {t("roleMenu.verifyEmail")}
                  <span className="block text-[13px] text-neutral-600 md:text-[11px]">
                    {t("roleMenu.verifyEmailSub")}
                  </span>
                </span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="min-h-[44px] cursor-pointer rounded-xl px-2.5 text-destructive focus:text-destructive"
              onSelect={handleSignOut}
            >
              <LogOut className="size-4" />
              {t("nav.logout")}
            </DropdownMenuItem>
          </>
        ) : (
          <>
            {/* Personal user items — identical for travelers, hosts, and admins */}
            <DropdownMenuItem asChild className="min-h-[44px] cursor-pointer rounded-xl px-2.5">
              <Link to="/account/bookings" onClick={() => setOpen(false)}>
                <CalendarCheck className="size-4 text-[#0F4C45]" />
                <span className="flex-1 font-medium">{t("roleMenu.myBookings")}</span>
                {activeBookingsCount > 0 && (
                  <span className="tabular-nums text-[13.5px] font-semibold text-[#0F4C45] md:text-xs">
                    {activeBookingsCount}
                  </span>
                )}
              </Link>
            </DropdownMenuItem>

            <DropdownMenuItem asChild className="min-h-[46px] cursor-pointer rounded-xl px-2.5 md:min-h-[44px]">
              <Link to="/account/profile" onClick={() => setOpen(false)}>
                <UserRound className="size-4 text-[#0F4C45]" />
                <span className="flex-1 font-medium">{t("roleMenu.profile")}</span>
              </Link>
            </DropdownMenuItem>

            <DropdownMenuItem asChild className="min-h-[46px] cursor-pointer rounded-xl px-2.5 md:min-h-[44px]">
              <Link to="/account/messages" onClick={() => setOpen(false)}>
                <MessageSquare className="size-4 text-[#0F4C45]" />
                <span className="flex-1">{t("roleMenu.messages")}</span>
                {unreadMessagesCount > 0 && (
                  <span className="tabular-nums text-[13.5px] font-semibold text-[#0F4C45] md:text-xs">
                    {unreadMessagesCount}
                  </span>
                )}
              </Link>
            </DropdownMenuItem>

            <DropdownMenuItem asChild className="min-h-[46px] cursor-pointer rounded-xl px-2.5 md:min-h-[44px]">
              <Link to="/account/favorites" onClick={() => setOpen(false)}>
                <Heart className="size-4 text-[#0F4C45]" />
                <span className="flex-1">{t("roleMenu.favorites")}</span>
                {app.favorites.length > 0 && (
                  <span className="tabular-nums text-[13.5px] text-neutral-500 md:text-xs">
                    {app.favorites.length}
                  </span>
                )}
              </Link>
            </DropdownMenuItem>

            <DropdownMenuItem asChild className="min-h-[46px] cursor-pointer rounded-xl px-2.5 md:min-h-[44px]">
              <Link to="/account/notifications" onClick={() => setOpen(false)}>
                <Bell className="size-4 text-[#0F4C45]" />
                <span className="flex-1">{t("roleMenu.notifications")}</span>
                {unreadNotifsCount > 0 && (
                  <span className="tabular-nums text-[13.5px] font-semibold text-[#0F4C45] md:text-xs">
                    {unreadNotifsCount}
                  </span>
                )}
              </Link>
            </DropdownMenuItem>

            {!isInsideHostCabinet && <DropdownMenuSeparator />}

            {/* Hosting section: either Become a Host (same account) or open Host Cabinet (hidden when already in /host/*) */}
            {!isInsideHostCabinet &&
              (isHost || session.isAdmin ? (
                <DropdownMenuItem
                  asChild
                  data-testid="role-menu-host-cabinet"
                  className="min-h-[46px] cursor-pointer rounded-xl px-2.5 md:min-h-[44px]"
                >
                  <Link
                    to="/host"
                    onClick={() => {
                      if (!session.isAdmin) setRole("host");
                      setOpen(false);
                    }}
                  >
                    <KeyRound className="size-4 text-[#0F4C45]" />
                    <span className="flex-1 font-medium">
                      {t("roleMenu.hostTitle")}
                      <span className="block text-[13px] font-normal text-neutral-600 md:text-[11px]">
                        {t("roleMenu.hostSettlements")}
                      </span>
                    </span>
                  </Link>
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem asChild className="min-h-[46px] cursor-pointer rounded-xl px-2.5 md:min-h-[44px]">
                  <Link to="/host" onClick={() => setOpen(false)}>
                    <Home className="size-4 text-[#0F4C45]" />
                    <span className="flex-1 font-medium">{t("roleMenu.becomeHostFull")}</span>
                  </Link>
                </DropdownMenuItem>
              ))}

            {session.isAdmin && (
              <DropdownMenuItem asChild className="min-h-[46px] cursor-pointer rounded-xl px-2.5 md:min-h-[44px]">
                <Link
                  to="/control"
                  onClick={() => {
                    setRole("admin");
                    setOpen(false);
                  }}
                >
                  <ShieldCheck className="size-4 text-slate-900" />
                  <span className="flex-1 font-medium">
                    {t("roleMenu.adminTitle")}
                    <span className="block text-[13px] font-normal text-neutral-600 md:text-[11px]">
                      ROVVELA CONTROL
                    </span>
                  </span>
                </Link>
              </DropdownMenuItem>
            )}

            <DropdownMenuSeparator />

            <DropdownMenuItem
              className="min-h-[44px] cursor-pointer rounded-xl px-2.5 text-destructive focus:text-destructive"
              onSelect={handleSignOut}
            >
              <LogOut className="size-4" />
              {t("nav.logout")}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
