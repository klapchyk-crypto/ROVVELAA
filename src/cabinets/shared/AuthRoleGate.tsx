import { Link, useHydrated, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { verifyServerAdminAccess } from "@/lib/commercial-client";
import {
  acceptHostLegalAgreement,
  activateHostCapability,
  currentUser,
  getCurrentHostAgreementVersion,
  hasAcceptedCurrentHostAgreement,
  setRole,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";
import type { Role } from "@/modules/shared/types";
import { EmailVerificationCard } from "@/modules/shared/ui/email-verification-card";

interface AuthRoleGateProps {
  requiredRole: Role;
  productLabel: string;
  children: ReactNode;
}

/**
 * Headless access, email-verification, host-agreement, and server-verified admin guard.
 * Automatically synchronizes active cabinet role for authenticated users without extra role pickers.
 */
export function AuthRoleGate({ requiredRole, productLabel, children }: AuthRoleGateProps) {
  const app = useApp();
  const session = useAuthSession();
  const hydrated = useHydrated();
  const navigate = useNavigate();
  const [hostAgreedChecked, setHostAgreedChecked] = useState(false);
  const [serverAdminStatus, setServerAdminStatus] = useState<"idle" | "checking" | "ok" | "denied">(
    requiredRole === "admin" ? "checking" : "ok",
  );

  const me = currentUser(app);
  const hostAgreementVersion = getCurrentHostAgreementVersion(app);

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
    // Never overwrite a host or admin's primary role when they open standard user pages (/account/*)
    if (requiredRole === "traveler") {
      if (!app.role) {
        setRole(session.isAdmin ? "admin" : session.accountRole === "host" ? "host" : "traveler");
      }
      return;
    }
    if (app.role !== requiredRole) {
      setRole(requiredRole);
    }
  }, [canAutoEnterWorkspace, app.role, requiredRole, session.isAdmin, session.accountRole]);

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

  if (!hydrated || !session.authReady || (session.syncing && !session.accountRole && session.uid)) {
    return (
      <div className="rovvela-canvas flex min-h-screen items-center justify-center p-6">
        <div className="glass-sheet flex flex-col items-center gap-3 rounded-3xl px-8 py-6 text-center">
          <div className="size-7 animate-spin rounded-full border-2 border-neutral-300 border-t-[#0F4C45]" />
          <p className="text-sm text-neutral-600">Завантаження кабінету…</p>
        </div>
      </div>
    );
  }

  if (!session.uid) {
    const title =
      requiredRole === "admin"
        ? "Панель ROVVELA CONTROL"
        : requiredRole === "host"
          ? "Кабінет власника (HOST)"
          : "Увійдіть у свій акаунт ROVVELA";
    return (
      <div className="rovvela-canvas flex min-h-screen items-center justify-center p-6">
        <div className="glass-sheet w-full max-w-md rounded-3xl p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0F4C45]">
            {productLabel}
          </p>
          <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-neutral-950">
            {title}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-neutral-600">
            Увійдіть до свого облікового запису ROVVELA, щоб керувати поїздками, житлом і
            бронюваннями.
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Button
              className="h-11 rounded-xl bg-[#0F4C45] px-5 text-white hover:bg-[#0B3B35]"
              onClick={() => void navigate({ to: "/login" })}
            >
              Увійти або зареєструватися
            </Button>
            <Button
              variant="outline"
              className="h-11 rounded-xl bg-white/60"
              onClick={() => void navigate({ to: "/", search: {} })}
            >
              До каталогу
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!session.emailVerified) {
    return (
      <div className="rovvela-canvas flex min-h-screen items-center justify-center p-6">
        <div className="w-full max-w-lg">
          <EmailVerificationCard />
        </div>
      </div>
    );
  }

  if (requiredRole === "admin") {
    if (serverAdminStatus === "checking") {
      return (
        <div className="rovvela-canvas flex min-h-screen items-center justify-center p-6">
          <div className="glass-sheet flex flex-col items-center gap-3 rounded-3xl px-8 py-6">
            <div className="size-7 animate-spin rounded-full border-2 border-neutral-300 border-t-slate-900" />
            <p className="text-sm text-neutral-600">Перевірка прав адміністратора…</p>
          </div>
        </div>
      );
    }
    if (!session.isAdmin || serverAdminStatus === "denied") {
      return (
        <div className="rovvela-canvas flex min-h-screen items-center justify-center p-6">
          <div className="glass-sheet w-full max-w-md rounded-3xl p-8">
            <div className="mb-4 grid size-10 place-items-center rounded-xl bg-red-500/10 text-red-700">
              <ShieldAlert className="size-5" />
            </div>
            <h1 className="font-display text-xl font-semibold text-neutral-950">
              Доступ обмежено
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600">
              Панель ROVVELA CONTROL доступна лише підтвердженим адміністраторам платформи.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Button variant="outline" className="bg-white/60" onClick={() => void navigate({ to: "/account/profile" })}>
                Мій профіль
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

  if (requiredRole === "host") {
    const canBeHost = Boolean(
      session.isAdmin || session.canHost || session.accountRole === "host" || me?.role === "host",
    );
    const hasAgreement = me ? hasAcceptedCurrentHostAgreement(me, app.legalDocs) : false;

    if (!canBeHost || !hasAgreement) {
      return (
        <div className="rovvela-canvas flex min-h-screen items-center justify-center p-6">
          <div className="glass-sheet w-full max-w-xl rounded-3xl p-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0F4C45]">
              ROVVELA HOST
            </p>
            <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-neutral-950">
              Стати власником на ROVVELA
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600">
              Підключіть розділ власника до вашого поточного акаунта без створення нового профілю:
              публікуйте житло по всій Україні, керуйте календарем, приймайте прямі оплати та
              відстежуйте комісію ROVVELA {app.settings.commissionPct}% за фактично завершені проживання.
            </p>
            <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-2xl border border-white/70 bg-white/60 p-4 text-xs leading-relaxed text-neutral-700">
              <input
                type="checkbox"
                checked={hostAgreedChecked}
                onChange={(e) => setHostAgreedChecked(e.target.checked)}
                className="mt-0.5 size-4 rounded border-neutral-300 accent-[#0F4C45]"
              />
              <span>
                Я приймаю{" "}
                <Link
                  to="/legal/$slug"
                  params={{ slug: "host-terms" }}
                  className="font-semibold text-neutral-950 underline"
                >
                  Умови співпраці власника з ROVVELA (v{hostAgreementVersion})
                </Link>
                , правила прямих розрахунків із гостями та порядок сплати комісії{" "}
                {app.settings.commissionPct}% після двостороннього підтвердження проживання.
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
                    toast.success("Кабінет власника підключено до вашого акаунта");
                  } catch (err) {
                    toast.error(
                      err instanceof Error ? err.message : "Не вдалося підключити кабінет власника",
                    );
                  }
                }}
              >
                <CheckCircle2 className="size-4" /> Стати власником
              </Button>
              <Button variant="outline" onClick={() => void navigate({ to: "/", search: {} })}>
                Повернутися на головну
              </Button>
            </div>
          </div>
        </div>
      );
    }
  }

  return <>{children}</>;
}
