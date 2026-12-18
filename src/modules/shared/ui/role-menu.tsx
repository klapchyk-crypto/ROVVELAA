import { useNavigate } from "@tanstack/react-router";
import {
  Check,
  ChevronDown,
  Compass,
  KeyRound,
  LogIn,
  LogOut,
  MailCheck,
  MapPin,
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
import { ROLE_LABELS } from "../catalog";
import {
  currentUser,
  loginWithGoogle,
  logoutAccount,
  setRole,
  useApp,
  useAuthSession,
} from "../store";
import type { Role } from "../types";
import { Avatar } from "./primitives";

const ROLES: {
  role: Role;
  to: "/account" | "/host" | "/control";
  icon: typeof Compass;
  label: string;
  hint: string;
}[] = [
  {
    role: "traveler",
    to: "/account",
    icon: UserRound,
    label: "Кабінет мандрівника",
    hint: "Бронювання, поїздки, обране, профіль",
  },
  {
    role: "host",
    to: "/host",
    icon: KeyRound,
    label: "Кабінет власника",
    hint: "ROVVELA HOST · об'єкти та календар",
  },
  {
    role: "admin",
    to: "/control",
    icon: ShieldCheck,
    label: "Адмін-панель",
    hint: "ROVVELA CONTROL · управління платформою",
  },
];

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

  const primaryRole: Role = session.isAdmin
    ? "admin"
    : session.accountRole === "host"
      ? "host"
      : "traveler";

  const visibleRoles = ROLES.filter((r) => (r.role === "admin" ? session.isAdmin : true)).sort(
    (a, b) => (a.role === primaryRole ? -1 : b.role === primaryRole ? 1 : 0),
  );

  const handleGoogleSignIn = async () => {
    setBusy(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося увійти через Google");
      setBusy(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-testid="profile-menu-trigger"
        aria-label="Профіль і ролі"
        className={cn(
          "glass-soft flex h-9 items-center gap-2 rounded-full pl-1 pr-2.5 text-sm font-medium text-neutral-900 outline-hidden transition-all hover:bg-white/75",
          className,
        )}
      >
        {user ? (
          <Avatar name={user.name} className="size-7" />
        ) : (
          <span className="grid size-7 place-items-center rounded-full bg-[#0F4C45]/12 text-[#0F4C45]">
            <UserRound className="size-4" />
          </span>
        )}
        {!compact && (
          <span className="hidden max-w-32 truncate sm:block">{user ? user.name : "Увійти"}</span>
        )}
        <ChevronDown className="size-3.5 text-neutral-600" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="glass-sheet z-[70] w-72 rounded-2xl border-white/75 p-1.5"
      >
        <DropdownMenuLabel className="font-normal">
          <div className="truncate text-sm font-semibold text-neutral-950">
            {user ? user.name : "Гість ROVVELA"}
          </div>
          <div className="truncate text-xs text-neutral-600">
            {session.uid
              ? session.emailVerified
                ? `${session.email}${app.role ? ` · ${ROLE_LABELS[app.role]}` : ""}`
                : `${session.email ?? ""} · очікує підтвердження`
              : "Увійдіть через Google, Apple або Email"}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {!session.uid ? (
          <>
            <DropdownMenuItem
              className="min-h-[44px] rounded-xl"
              onSelect={() => void navigate({ to: "/login" })}
            >
              <UserRound className="size-4 text-[#0F4C45]" />
              <span className="flex-1">
                Вхід або реєстрація
                <span className="block text-[11px] text-neutral-600">
                  Google, Apple або Email
                </span>
              </span>
            </DropdownMenuItem>
            <DropdownMenuItem
              className="min-h-[44px] rounded-xl"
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
          </>
        ) : !session.emailVerified ? (
          <>
            <DropdownMenuItem
              className="min-h-[44px] rounded-xl"
              onSelect={() => void navigate({ to: "/login" })}
            >
              <MailCheck className="size-4 text-ember" />
              <span className="flex-1">
                Підтвердити електронну пошту
                <span className="block text-[11px] text-neutral-600">
                  Потрібно для бронювань і кабінету
                </span>
              </span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="min-h-[44px] rounded-xl"
              onSelect={() => {
                void logoutAccount().then(() => {
                  toast.success("Ви вийшли з облікового запису");
                  void navigate({ to: "/", search: {} });
                });
              }}
            >
              <LogOut className="size-4" />
              Вийти
            </DropdownMenuItem>
          </>
        ) : (
          <>
            {visibleRoles.map(({ role, to, icon: Icon, label, hint }) => (
              <DropdownMenuItem
                key={role}
                className="min-h-[44px] rounded-xl"
                onSelect={() => {
                  setRole(role);
                  void navigate({ to });
                }}
              >
                <Icon className="size-4 text-[#0F4C45]" />
                <span className="flex-1">
                  {label}
                  <span className="block text-[11px] text-neutral-600">{hint}</span>
                </span>
                {app.role === role && <Check className="size-4 text-success" />}
              </DropdownMenuItem>
            ))}

            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="min-h-[44px] rounded-xl"
              onSelect={() => void navigate({ to: "/account/profile" })}
            >
              <UserRound className="size-4 text-[#0F4C45]" />
              <span className="flex-1">
                Мій профіль
                <span className="block text-[11px] text-neutral-600">
                  Особисті дані та налаштування акаунта
                </span>
              </span>
            </DropdownMenuItem>
            <DropdownMenuItem
              className="min-h-[44px] rounded-xl"
              onSelect={() => void navigate({ to: "/", search: {} })}
            >
              <MapPin className="size-4 text-[#0F4C45]" />
              <span className="flex-1">
                Пошук та карта житла
                <span className="block text-[11px] text-neutral-600">
                  Головний каталог ROVVELA
                </span>
              </span>
            </DropdownMenuItem>

            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="min-h-[44px] rounded-xl text-destructive focus:text-destructive"
              onSelect={() => {
                void logoutAccount().then(() => {
                  toast.success("Ви вийшли з облікового запису");
                  void navigate({ to: "/", search: {} });
                });
              }}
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
