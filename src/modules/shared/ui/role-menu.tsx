import { useNavigate } from "@tanstack/react-router";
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
import { cn } from "@/lib/utils";
import {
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
 * Never displays an artificial "Кабінет мандрівника" switcher and never mutates the user's primary role when opening personal pages.
 */
export function RoleMenu({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const app = useApp();
  const session = useAuthSession();
  const navigate = useNavigate();
  const user = currentUser(app);
  const [busy, setBusy] = useState(false);

  const isHost = Boolean(
    session.canHost || session.accountRole === "host" || user?.canHost || user?.role === "host",
  );

  const activeBookingsCount = user
    ? app.bookings.filter(
        (b) =>
          !b.isTest &&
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
    setBusy(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося увійти через Google");
      setBusy(false);
    }
  };

  const handleSignOut = () => {
    void logoutAccount().then(() => {
      toast.success("Ви вийшли з облікового запису");
      void navigate({ to: "/", search: {} });
    });
  };

  const roleSubtitle = !session.uid
    ? "Увійдіть, щоб бронювати житло"
    : !session.emailVerified
      ? `${session.email ?? ""} · очікує підтвердження`
      : session.isAdmin
        ? `${session.email ?? ""} · Адміністратор`
        : isHost
          ? `${session.email ?? ""} · Власник житла`
          : session.email ?? "";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-testid="profile-menu-trigger"
        aria-label="Меню профілю"
        className={cn(
          "glass-soft relative flex min-h-[40px] min-w-[44px] items-center gap-2 rounded-full pl-2.5 pr-1.5 text-sm font-medium text-neutral-900 outline-hidden transition-all hover:bg-white/85 focus-visible:ring-2 focus-visible:ring-[#0F4C45]/40",
          className,
        )}
      >
        <Menu className="size-4 text-neutral-700" aria-hidden="true" />
        {!compact && (
          <span className="hidden max-w-28 truncate text-xs font-semibold sm:block">
            {user ? user.name.split(/\s+/)[0] : "Увійти"}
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
        className="glass-sheet z-[70] w-72 rounded-2xl border-white/80 p-1.5 shadow-xl"
      >
        <DropdownMenuLabel className="px-2.5 py-2 font-normal">
          <div className="truncate text-sm font-semibold text-neutral-950">
            {user ? user.name : "Гість ROVVELA"}
          </div>
          <div className="truncate text-xs text-neutral-600">{roleSubtitle}</div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {!session.uid ? (
          <>
            <DropdownMenuItem
              className="min-h-[44px] rounded-xl px-2.5"
              onSelect={() => void navigate({ to: "/login" })}
            >
              <UserRound className="size-4 text-[#0F4C45]" />
              <span className="flex-1 font-medium">
                Увійти або зареєструватися
                <span className="block text-[11px] font-normal text-neutral-600">
                  Google, Apple або Email
                </span>
              </span>
            </DropdownMenuItem>
            <DropdownMenuItem
              className="min-h-[44px] rounded-xl px-2.5"
              disabled={busy}
              onSelect={() => void handleGoogleSignIn()}
            >
              <LogIn className="size-4 text-[#0F4C45]" />
              <span className="flex-1">
                Продовжити з Google
                <span className="block text-[11px] text-neutral-600">
                  Швидкий вхід в один клік
                </span>
              </span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="min-h-[44px] rounded-xl px-2.5"
              onSelect={() =>
                void navigate({
                  to: "/login",
                  search: { mode: "register", role: "host" } as never,
                })
              }
            >
              <Home className="size-4 text-[#0F4C45]" />
              <span className="flex-1">
                Стати власником / Здавати житло
                <span className="block text-[11px] text-neutral-600">
                  Опублікуйте своє житло на ROVVELA
                </span>
              </span>
            </DropdownMenuItem>
          </>
        ) : !session.emailVerified ? (
          <>
            <DropdownMenuItem
              className="min-h-[44px] rounded-xl px-2.5"
              onSelect={() => void navigate({ to: "/login" })}
            >
              <MailCheck className="size-4 text-ember" />
              <span className="flex-1">
                Підтвердити електронну пошту
                <span className="block text-[11px] text-neutral-600">
                  Потрібно для бронювань і профілю
                </span>
              </span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="min-h-[44px] rounded-xl px-2.5 text-destructive focus:text-destructive"
              onSelect={handleSignOut}
            >
              <LogOut className="size-4" />
              Вийти
            </DropdownMenuItem>
          </>
        ) : (
          <>
            {/* Personal user items — identical for travelers, hosts, and admins */}
            <DropdownMenuItem
              className="min-h-[44px] rounded-xl px-2.5"
              onSelect={() => void navigate({ to: "/account/bookings" })}
            >
              <CalendarCheck className="size-4 text-[#0F4C45]" />
              <span className="flex-1 font-medium">Мої бронювання</span>
              {activeBookingsCount > 0 && (
                <span className="tabular-nums text-xs font-semibold text-[#0F4C45]">
                  {activeBookingsCount}
                </span>
              )}
            </DropdownMenuItem>

            <DropdownMenuItem
              className="min-h-[44px] rounded-xl px-2.5"
              onSelect={() => void navigate({ to: "/account/profile" })}
            >
              <UserRound className="size-4 text-[#0F4C45]" />
              <span className="flex-1 font-medium">Мій профіль</span>
            </DropdownMenuItem>

            <DropdownMenuItem
              className="min-h-[44px] rounded-xl px-2.5"
              onSelect={() => void navigate({ to: "/account/messages" })}
            >
              <MessageSquare className="size-4 text-[#0F4C45]" />
              <span className="flex-1">Повідомлення</span>
              {unreadMessagesCount > 0 && (
                <span className="tabular-nums text-xs font-semibold text-[#0F4C45]">
                  {unreadMessagesCount}
                </span>
              )}
            </DropdownMenuItem>

            <DropdownMenuItem
              className="min-h-[44px] rounded-xl px-2.5"
              onSelect={() => void navigate({ to: "/account/favorites" })}
            >
              <Heart className="size-4 text-[#0F4C45]" />
              <span className="flex-1">Обране</span>
              {app.favorites.length > 0 && (
                <span className="tabular-nums text-xs text-neutral-500">
                  {app.favorites.length}
                </span>
              )}
            </DropdownMenuItem>

            <DropdownMenuItem
              className="min-h-[44px] rounded-xl px-2.5"
              onSelect={() => void navigate({ to: "/account/notifications" })}
            >
              <Bell className="size-4 text-[#0F4C45]" />
              <span className="flex-1">Сповіщення</span>
              {unreadNotifsCount > 0 && (
                <span className="tabular-nums text-xs font-semibold text-[#0F4C45]">
                  {unreadNotifsCount}
                </span>
              )}
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            {/* Hosting section: either Become a Host (same account) or open Host Cabinet */}
            {isHost || session.isAdmin ? (
              <DropdownMenuItem
                className="min-h-[44px] rounded-xl px-2.5"
                onSelect={() => {
                  if (!session.isAdmin) setRole("host");
                  void navigate({ to: "/host" });
                }}
              >
                <KeyRound className="size-4 text-[#0F4C45]" />
                <span className="flex-1 font-medium">
                  Кабінет власника
                  <span className="block text-[11px] font-normal text-neutral-600">
                    Об&apos;єкти, календар, бронювання та фінанси
                  </span>
                </span>
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                className="min-h-[44px] rounded-xl px-2.5"
                onSelect={() => void navigate({ to: "/host" })}
              >
                <Home className="size-4 text-[#0F4C45]" />
                <span className="flex-1 font-medium">
                  Стати власником / Здавати житло
                  <span className="block text-[11px] font-normal text-neutral-600">
                    Підключіть житло без нового акаунта
                  </span>
                </span>
              </DropdownMenuItem>
            )}

            {session.isAdmin && (
              <DropdownMenuItem
                className="min-h-[44px] rounded-xl px-2.5"
                onSelect={() => {
                  setRole("admin");
                  void navigate({ to: "/control" });
                }}
              >
                <ShieldCheck className="size-4 text-slate-900" />
                <span className="flex-1 font-medium">
                  Адмін-панель
                  <span className="block text-[11px] font-normal text-neutral-600">
                    ROVVELA CONTROL
                  </span>
                </span>
              </DropdownMenuItem>
            )}

            <DropdownMenuSeparator />

            <DropdownMenuItem
              className="min-h-[44px] rounded-xl px-2.5 text-destructive focus:text-destructive"
              onSelect={handleSignOut}
            >
              <LogOut className="size-4" />
              Вийти
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
