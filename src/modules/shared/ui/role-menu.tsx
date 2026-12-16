import { useNavigate } from "@tanstack/react-router";
import {
  Check,
  ChevronDown,
  Compass,
  Database,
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
  seedDatabase,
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

  const visibleRoles = ROLES.filter((r) => (r.role === "admin" ? session.isAdmin : true));

  const handleGoogleSignIn = async () => {
    setBusy(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося увійти через Google");
      setBusy(false);
    }
  };

  const handleSeed = async () => {
    setBusy(true);
    try {
      await seedDatabase();
      toast.success("Демо-дані успішно перенесено у Supabase");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося імпортувати демо-дані");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Профіль і ролі"
        className={cn(
          "flex h-9 items-center gap-2 rounded-md border bg-card pl-1 pr-2.5 text-sm font-medium outline-hidden transition-colors hover:bg-accent",
          className,
        )}
      >
        {user ? (
          <Avatar name={user.name} className="size-7" />
        ) : (
          <span className="grid size-7 place-items-center rounded-md bg-muted">
            <Compass className="size-4" />
          </span>
        )}
        {!compact && (
          <span className="hidden max-w-32 truncate sm:block">{user ? user.name : "Увійти"}</span>
        )}
        <ChevronDown className="size-3.5 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel className="font-normal">
          <div className="truncate text-sm font-semibold">{user ? user.name : "Гість"}</div>
          <div className="truncate text-xs text-muted-foreground">
            {session.uid
              ? session.emailVerified
                ? `${session.email}${app.role ? ` · ${ROLE_LABELS[app.role]}` : ""}`
                : `${session.email ?? ""} · очікує підтвердження`
              : "Увійдіть через Email, Google, Apple або Facebook"}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {!session.uid ? (
          <>
            <DropdownMenuItem onSelect={() => void navigate({ to: "/login" })}>
              <Compass className="size-4" />
              <span className="flex-1">
                Вхід або реєстрація
                <span className="block text-[11px] text-muted-foreground">
                  Email, Google, Apple, Facebook
                </span>
              </span>
            </DropdownMenuItem>
            <DropdownMenuItem disabled={busy} onSelect={() => void handleGoogleSignIn()}>
              <LogIn className="size-4" />
              <span className="flex-1">
                Увійти через Google
                <span className="block text-[11px] text-muted-foreground">
                  Швидкий вхід в один клік
                </span>
              </span>
            </DropdownMenuItem>
          </>
        ) : !session.emailVerified ? (
          <>
            <DropdownMenuItem onSelect={() => void navigate({ to: "/login" })}>
              <MailCheck className="size-4 text-ember" />
              <span className="flex-1">
                Підтвердити електронну пошту
                <span className="block text-[11px] text-muted-foreground">
                  Потрібно для бронювань і кабінету
                </span>
              </span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => {
                void logoutAccount().then(() => {
                  toast.success("Ви вийшли з облікового запису");
                  void navigate({ to: "/" });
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
                onSelect={() => {
                  setRole(role);
                  void navigate({ to });
                }}
              >
                <Icon className="size-4" />
                <span className="flex-1">
                  {label}
                  <span className="block text-[11px] text-muted-foreground">{hint}</span>
                </span>
                {app.role === role && <Check className="size-4 text-success" />}
              </DropdownMenuItem>
            ))}

            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => void navigate({ to: "/" })}>
              <MapPin className="size-4" />
              <span className="flex-1">
                Пошук та карта житла
                <span className="block text-[11px] text-muted-foreground">
                  Головний каталог ROVVELA
                </span>
              </span>
            </DropdownMenuItem>

            {session.isAdmin && session.dbSeeded === false && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem disabled={busy} onSelect={() => void handleSeed()}>
                  <Database className="size-4 text-ember" />
                  <span className="flex-1">
                    Імпортувати демо-дані в Supabase
                    <span className="block text-[11px] text-muted-foreground">
                      Первинне наповнення бази
                    </span>
                  </span>
                </DropdownMenuItem>
              </>
            )}

            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => {
                void logoutAccount().then(() => {
                  toast.success("Ви вийшли з облікового запису");
                  void navigate({ to: "/" });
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
