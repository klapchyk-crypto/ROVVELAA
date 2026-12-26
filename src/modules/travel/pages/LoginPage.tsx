import { Link, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  Home,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  fetchAuthProviderAvailability,
  isSupabaseConfigured,
  type AuthProviderAvailability,
} from "@/lib/supabase";
import { cn } from "@/lib/utils";
import {
  completePasswordReset,
  currentUser,
  getCurrentHostAgreementVersion,
  loginWithEmailAccount,
  loginWithGoogle,
  logoutAccount,
  registerWithEmailAccount,
  sendResetPasswordEmail,
  setPasswordRecoveryMode,
  setRole,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";
import { EmailVerificationCard } from "@/modules/shared/ui/email-verification-card";
import { fieldInputClass } from "@/cabinets/shared/primitives";
import { useI18n } from "@/lib/i18n";

type AuthMode = "login" | "register" | "reset";

function GoogleBrandIcon({ className = "size-5 shrink-0" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function normalizeEmailInput(email: string): string {
  return email.trim().toLowerCase();
}

function isValidEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function LoginPage() {
  const app = useApp();
  const { t } = useI18n();
  const session = useAuthSession();
  const navigate = useNavigate();
  const me = currentUser(app);
  const supabaseReady = isSupabaseConfigured();
  const hostAgreementVersion = getCurrentHostAgreementVersion(app);

  const [mode, setMode] = useState<AuthMode>(() => {
    if (typeof window === "undefined") return "login";
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "register") return "register";
    if (params.get("mode") === "reset") return "reset";
    return "login";
  });

  const [registerRole, setRegisterRole] = useState<"traveler" | "host">(() => {
    if (typeof window === "undefined") return "traveler";
    const params = new URLSearchParams(window.location.search);
    return params.get("role") === "host" ? "host" : "traveler";
  });

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [acceptedUserTerms, setAcceptedUserTerms] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [acceptedHostTerms, setAcceptedHostTerms] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [hostTermsError, setHostTermsError] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [oauthBusy, setOauthBusy] = useState<"google" | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [resetSentTo, setResetSentTo] = useState<string | null>(null);
  const [recoveryPassword, setRecoveryPassword] = useState("");
  const [recoveryConfirm, setRecoveryConfirm] = useState("");
  const [providers, setProviders] = useState<AuthProviderAvailability | null>(null);
  const [checkingProviders, setCheckingProviders] = useState(false);

  const refreshProviders = useCallback(async (force = false) => {
    setCheckingProviders(true);
    try {
      const result = await fetchAuthProviderAvailability(force);
      setProviders(result);
    } finally {
      setCheckingProviders(false);
    }
  }, []);

  useEffect(() => {
    if (!supabaseReady) return;
    void refreshProviders(true);
  }, [supabaseReady, refreshProviders]);

  // Automatic strict redirect by verified role so travelers and hosts never land in the wrong cabinet
  useEffect(() => {
    if (!session.uid || !session.emailVerified || session.syncing || session.passwordRecovery) return;

    if (session.isAdmin) {
      setRole("admin");
      void navigate({ to: "/control", replace: true });
      return;
    }

    if (session.accountRole === "host") {
      setRole("host");
      void navigate({ to: "/host", replace: true });
      return;
    }

    if (session.accountRole === "traveler") {
      setRole("traveler");
      void navigate({ to: "/account", replace: true });
    }
  }, [
    session.uid,
    session.emailVerified,
    session.syncing,
    session.passwordRecovery,
    session.isAdmin,
    session.accountRole,
    navigate,
  ]);

  const handleCompleteRecovery = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (recoveryPassword.length < 8) {
      setFormError("Новий пароль має містити щонайменше 8 символів.");
      return;
    }
    if (recoveryPassword !== recoveryConfirm) {
      setFormError("Паролі не збігаються. Перевірте введені дані.");
      return;
    }
    setBusy(true);
    try {
      await completePasswordReset(recoveryPassword);
      setRecoveryPassword("");
      setRecoveryConfirm("");
      toast.success("Пароль успішно оновлено");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Не вдалося оновити пароль";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    setFormError(null);
    setHostTermsError(null);

    if (mode === "register" && registerRole === "host" && !acceptedHostTerms) {
      const msg = `Щоб зареєструватися як власник житла, прийміть Умови для власників житла та Політику комісії (v${hostAgreementVersion}).`;
      setHostTermsError(msg);
      toast.error(msg);
      return;
    }

    setOauthBusy("google");
    try {
      const opts = mode === "register" ? { requestedRole: registerRole } : undefined;
      await loginWithGoogle(opts);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Не вдалося продовжити через Google";
      setFormError(msg);
      toast.error(msg);
      setOauthBusy(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setHostTermsError(null);
    setResetSentTo(null);

    const normalizedEmail = normalizeEmailInput(email);
    if (!isValidEmailFormat(normalizedEmail)) {
      setFormError("Введіть коректну електронну адресу (наприклад, name@example.com).");
      return;
    }

    if (mode === "reset") {
      setBusy(true);
      try {
        await sendResetPasswordEmail(normalizedEmail);
        setResetSentTo(normalizedEmail);
        toast.success("Інструкцію для відновлення пароля надіслано на пошту");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Не вдалося надіслати лист для відновлення";
        setFormError(msg);
        toast.error(msg);
      } finally {
        setBusy(false);
      }
      return;
    }

    if (password.length < 6) {
      setFormError("Пароль має містити щонайменше 6 символів.");
      return;
    }

    if (mode === "register") {
      if (name.trim().length < 2) {
        setFormError("Вкажіть ваше ім'я (мінімум 2 символи).");
        return;
      }
      if (password !== confirmPassword) {
        setFormError("Паролі не збігаються. Перевірте введені дані.");
        return;
      }
      if (!acceptedUserTerms || !acceptedPrivacy) {
        setFormError("Підтвердіть згоду з Умовами використання та Політикою конфіденційності.");
        return;
      }
      if (registerRole === "host" && !acceptedHostTerms) {
        setHostTermsError(
          `Для реєстрації власника необхідно прийняти Умови для власників житла та Політику комісії (v${hostAgreementVersion}).`,
        );
        return;
      }

      setBusy(true);
      try {
        const result = await registerWithEmailAccount(name.trim(), normalizedEmail, password, {
          requestedRole: registerRole,
          marketingConsent,
        });
        if (result.verificationSent) {
          toast.success("Акаунт створено! Перевірте вашу пошту, щоб підтвердити email.");
        } else {
          toast.success("Вітаємо в ROVVELA!");
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Не вдалося завершити реєстрацію";
        setFormError(msg);
        toast.error(msg);
      } finally {
        setBusy(false);
      }
      return;
    }

    setBusy(true);
    try {
      await loginWithEmailAccount(normalizedEmail, password);
      toast.success("Вхід виконано успішно");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Невірний email або пароль";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  const googleAvailable = providers?.loaded ? providers.google : true;

  return (
    <div className="rovvela-canvas relative flex min-h-screen flex-col">
      {/* Top translucent bar */}
      <header className="glass-nav pt-safe sticky top-0 z-20 border-b">
        <div className="mx-auto flex h-15 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            to="/"
            search={{}}
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-neutral-700 transition-colors hover:text-neutral-950"
          >
            <ArrowLeft className="size-4" />
            <span>{t("nav.map")}</span>
          </Link>

          <Link
            to="/"
            search={{}}
            className="font-display text-lg font-bold tracking-tight text-neutral-950"
          >
            ROVVELA
          </Link>

          <div className="w-16" aria-hidden="true" />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-8 sm:px-6 lg:py-12">
        <div className="grid w-full items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left brand welcome column (desktop + concise header on mobile) */}
          <div className="space-y-6 lg:col-span-6">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0F4C45]">
                Платформа подорожей Україною
              </p>
              <h1 className="font-display text-3xl font-semibold tracking-tight text-neutral-950 text-balance sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
                {mode === "register"
                  ? "Створіть акаунт і відкрийте найкраще житло"
                  : mode === "reset"
                    ? "Відновлення доступу до ROVVELA"
                    : "Повертайтеся до подорожей та ваших об'єктів"}
              </h1>
              <p className="max-w-lg text-sm leading-relaxed text-neutral-600 sm:text-base">
                Будинки в Карпатах, глемпінги, апартаменти та котеджі напряму від власників.
                Оплата проживання безпосередньо власнику при заселенні — без прихованих доплат для
                мандрівника.
              </p>
            </div>

            <div className="hidden gap-3 sm:grid sm:grid-cols-2">
              <div className="glass-card rounded-2xl p-4">
                <div className="grid size-10 place-items-center rounded-xl bg-[#0F4C45]/10 text-[#0F4C45]">
                  <Compass className="size-5" />
                </div>
                <p className="mt-3 font-display text-sm font-semibold text-neutral-950">
                  Для мандрівників
                </p>
                <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                  Інтерактивна карта, обране житло, зручний календар поїздок і прямий чат із
                  власником.
                </p>
              </div>
              <div className="glass-card rounded-2xl p-4">
                <div className="grid size-10 place-items-center rounded-xl bg-[#0F4C45]/10 text-[#0F4C45]">
                  <Building2 className="size-5" />
                </div>
                <p className="mt-3 font-display text-sm font-semibold text-neutral-950">
                  Для власників житла
                </p>
                <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                  Професійний мобільний кабінет, гнучкий календар дат і чесна комісія{" "}
                  {app.settings.commissionPct}% лише після підтвердженого проживання.
                </p>
              </div>
            </div>
          </div>

          {/* Right translucent Glassmorphism auth card */}
          <div className="lg:col-span-6">
            <div className="glass-sheet mx-auto w-full max-w-[460px] rounded-3xl p-6 sm:p-8">
              {/* Password recovery completion state */}
              {session.passwordRecovery ? (
                <form onSubmit={(e) => void handleCompleteRecovery(e)} className="space-y-4">
                  <div className="space-y-1.5">
                    <h2 className="font-display text-xl font-semibold text-neutral-950">
                      Встановіть новий пароль
                    </h2>
                    <p className="text-sm text-neutral-600">
                      Введіть новий пароль для вашого облікового запису ROVVELA (мінімум 8 символів).
                    </p>
                  </div>

                  {formError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50/90 p-3 text-xs text-red-800"
                    >
                      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                      <span>{formError}</span>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label
                      htmlFor="recovery-new-password"
                      className="block text-xs font-medium text-neutral-700"
                    >
                      Новий пароль
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-neutral-500" />
                      <input
                        id="recovery-new-password"
                        type={showPassword ? "text" : "password"}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={recoveryPassword}
                        onChange={(e) => setRecoveryPassword(e.target.value)}
                        placeholder="Мінімум 8 символів"
                        className={cn(fieldInputClass, "pr-11 pl-10")}
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? "Сховати пароль" : "Показати пароль"}
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-neutral-500 hover:text-neutral-900"
                      >
                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="recovery-confirm-password"
                      className="block text-xs font-medium text-neutral-700"
                    >
                      Підтвердіть новий пароль
                    </label>
                    <input
                      id="recovery-confirm-password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={recoveryConfirm}
                      onChange={(e) => setRecoveryConfirm(e.target.value)}
                      placeholder="Повторіть новий пароль"
                      className={fieldInputClass}
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={busy}
                    className="h-12 w-full rounded-xl bg-[#0F4C45] text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#0B3B35]"
                  >
                    {busy ? "Збереження…" : "Зберегти новий пароль"}
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    className="h-10 w-full rounded-xl text-neutral-600"
                    onClick={() => {
                      setPasswordRecoveryMode(false);
                      setFormError(null);
                    }}
                  >
                    Скасувати
                  </Button>
                </form>
              ) : session.uid && !session.emailVerified ? (
                <div className="space-y-4">
                  <EmailVerificationCard />
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 w-full rounded-xl"
                    onClick={() => {
                      void logoutAccount().then(() => toast.success("Ви вийшли з акаунта"));
                    }}
                  >
                    Вийти та змінити акаунт
                  </Button>
                </div>
              ) : session.uid && session.emailVerified ? (
                /* Authenticated & verified: quick transition card */
                <div className="space-y-5 text-center">
                  <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#0F4C45]/10 text-[#0F4C45]">
                    <CheckCircle2 className="size-7" />
                  </div>
                  <div>
                    <h2 className="font-display text-xl font-semibold text-neutral-950">
                      Ви вже увійшли як {me?.name ?? session.displayName ?? session.email}
                    </h2>
                    <p className="mt-1 text-sm text-neutral-600">
                      {session.syncing
                        ? "Синхронізуємо ваш профіль та роль…"
                        : "Переходимо до вашого особистого кабінету."}
                    </p>
                  </div>
                  <div className="grid gap-2.5">
                    {session.isAdmin && (
                      <Button
                        type="button"
                        className="h-12 w-full rounded-xl bg-neutral-950 text-white hover:bg-neutral-800"
                        onClick={() => {
                          setRole("admin");
                          void navigate({ to: "/control" });
                        }}
                      >
                        <ShieldCheck className="size-4" /> Відкрити ROVVELA CONTROL
                      </Button>
                    )}
                    {session.accountRole === "host" || session.isAdmin ? (
                      <Button
                        type="button"
                        className="h-12 w-full rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                        onClick={() => {
                          setRole("host");
                          void navigate({ to: "/host" });
                        }}
                      >
                        <Home className="size-4" /> Кабінет власника
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      variant={
                        session.accountRole !== "host" && !session.isAdmin ? "default" : "outline"
                      }
                      className={cn(
                        "h-12 w-full rounded-xl",
                        session.accountRole !== "host" &&
                          !session.isAdmin &&
                          "bg-[#0F4C45] text-white hover:bg-[#0B3B35]",
                      )}
                      onClick={() => void navigate({ to: "/account" })}
                    >
                      <UserRound className="size-4" /> Мої бронювання та профіль
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 w-full rounded-xl bg-white/70"
                      onClick={() => void navigate({ to: "/", search: {} })}
                    >
                      <Compass className="size-4" /> Пошук та карта житла
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-11 w-full rounded-xl text-neutral-600"
                      onClick={() => {
                        void logoutAccount().then(() => {
                          toast.success("Ви вийшли з облікового запису");
                        });
                      }}
                    >
                      Вийти з акаунта
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Mode Switcher */}
                  <div className="glass-soft grid grid-cols-2 gap-1 rounded-2xl p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMode("login");
                        setFormError(null);
                        setHostTermsError(null);
                      }}
                      className={cn(
                        "min-h-[42px] rounded-xl text-sm font-semibold transition-all",
                        mode === "login"
                          ? "bg-white/95 text-neutral-950 shadow-xs"
                          : "text-neutral-600 hover:text-neutral-950",
                      )}
                    >
                      Вхід
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("register");
                        setFormError(null);
                        setHostTermsError(null);
                      }}
                      className={cn(
                        "min-h-[42px] rounded-xl text-sm font-semibold transition-all",
                        mode === "register"
                          ? "bg-white/95 text-neutral-950 shadow-xs"
                          : "text-neutral-600 hover:text-neutral-950",
                      )}
                    >
                      Реєстрація
                    </button>
                  </div>

                  {/* Role selector for Registration */}
                  {mode === "register" && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-neutral-700">Оберіть вашу роль</p>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setRegisterRole("traveler");
                            setHostTermsError(null);
                          }}
                          className={cn(
                            "flex min-h-[76px] flex-col items-start justify-between rounded-2xl border p-3.5 text-left transition-all",
                            registerRole === "traveler"
                              ? "border-[#0F4C45] bg-[#0F4C45]/[0.08] shadow-xs"
                              : "border-neutral-900/10 bg-white/55 hover:bg-white/80",
                          )}
                        >
                          <UserRound
                            className={cn(
                              "size-5",
                              registerRole === "traveler" ? "text-[#0F4C45]" : "text-neutral-500",
                            )}
                          />
                          <span className="mt-2 block text-sm font-semibold text-neutral-950">
                            Я мандрівник
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setRegisterRole("host")}
                          className={cn(
                            "flex min-h-[76px] flex-col items-start justify-between rounded-2xl border p-3.5 text-left transition-all",
                            registerRole === "host"
                              ? "border-[#0F4C45] bg-[#0F4C45]/[0.08] shadow-xs"
                              : "border-neutral-900/10 bg-white/55 hover:bg-white/80",
                          )}
                        >
                          <KeyRound
                            className={cn(
                              "size-5",
                              registerRole === "host" ? "text-[#0F4C45]" : "text-neutral-500",
                            )}
                          />
                          <span className="mt-2 block text-sm font-semibold text-neutral-950">
                            Я власник житла
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Official Social Auth: Google */}
                  {mode !== "reset" && (
                    <div className="space-y-2.5">
                      <button
                        type="button"
                        disabled={busy || oauthBusy !== null || !supabaseReady}
                        onClick={() => void handleGoogleLogin()}
                        className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-neutral-900/12 bg-white/90 px-4 text-sm font-semibold text-neutral-950 shadow-xs transition-all hover:bg-white active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55"
                      >
                        <GoogleBrandIcon />
                        <span>
                          {oauthBusy === "google" ? "Підключення Google…" : "Продовжити з Google"}
                        </span>
                      </button>

                      {providers?.loaded && !googleAvailable && (
                        <div className="flex items-start justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-50/75 px-3 py-2 text-[11px] text-amber-900">
                          <span>Вхід через Google ще не активовано в налаштуваннях проєкту.</span>
                          <button
                            type="button"
                            onClick={() => void refreshProviders(true)}
                            disabled={checkingProviders}
                            className="shrink-0 font-semibold underline"
                          >
                            <RefreshCw className={cn("size-3.5", checkingProviders && "animate-spin")} />
                          </button>
                        </div>
                      )}

                      <div className="relative py-1">
                        <div className="absolute inset-0 flex items-center">
                          <span className="w-full border-t border-neutral-900/10" />
                        </div>
                        <div className="relative flex justify-center text-xs">
                          <span className="rounded-full bg-white/80 px-3 py-0.5 text-neutral-500 backdrop-blur-sm">
                            або через електронну пошту
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {!supabaseReady && (
                    <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-50/80 p-3 text-xs text-amber-900">
                      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                      <span>
                        Сервіс авторизації ще не налаштовано в середовищі. Перевірте конфігурацію
                        підключення.
                      </span>
                    </div>
                  )}

                  {formError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50/90 p-3 text-xs text-red-800"
                    >
                      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                      <span>{formError}</span>
                    </div>
                  )}

                  {resetSentTo && (
                    <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/90 p-3 text-xs text-emerald-900">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                      <span>
                        Лист для скидання пароля надіслано на <strong>{resetSentTo}</strong>.
                        Перевірте папку «Вхідні» або «Спам».
                      </span>
                    </div>
                  )}

                  {/* Email + Password Form */}
                  <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
                    {mode === "register" && (
                      <>
                        <div className="space-y-1.5">
                          <label htmlFor="auth-name" className="block text-xs font-medium text-neutral-700">
                            Ім&apos;я та прізвище
                          </label>
                          <input
                            id="auth-name"
                            type="text"
                            required
                            autoComplete="name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Олександр Коваленко"
                            className={fieldInputClass}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label htmlFor="auth-phone" className="block text-xs font-medium text-neutral-700">
                            Телефон (опційно)
                          </label>
                          <input
                            id="auth-phone"
                            type="tel"
                            autoComplete="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+380 67 000 00 00"
                            className={fieldInputClass}
                          />
                        </div>
                      </>
                    )}

                    <div className="space-y-1.5">
                      <label htmlFor="auth-email" className="block text-xs font-medium text-neutral-700">
                        Електронна пошта
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-neutral-500" />
                        <input
                          id="auth-email"
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@example.com"
                          className={cn(fieldInputClass, "pl-10")}
                        />
                      </div>
                    </div>

                    {mode !== "reset" && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label
                            htmlFor="auth-password"
                            className="block text-xs font-medium text-neutral-700"
                          >
                            Пароль
                          </label>
                          {mode === "login" && (
                            <button
                              type="button"
                              onClick={() => {
                                setMode("reset");
                                setFormError(null);
                              }}
                              className="text-xs font-semibold text-[#0F4C45] hover:underline"
                            >
                              Забули пароль?
                            </button>
                          )}
                        </div>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-neutral-500" />
                          <input
                            id="auth-password"
                            type={showPassword ? "text" : "password"}
                            required
                            minLength={6}
                            autoComplete={mode === "register" ? "new-password" : "current-password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Мінімум 6 символів"
                            className={cn(fieldInputClass, "pr-11 pl-10")}
                          />
                          <button
                            type="button"
                            aria-label={showPassword ? "Сховати пароль" : "Показати пароль"}
                            onClick={() => setShowPassword((v) => !v)}
                            className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-neutral-500 hover:text-neutral-900"
                          >
                            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                          </button>
                        </div>
                      </div>
                    )}

                    {mode === "register" && (
                      <>
                        <div className="space-y-1.5">
                          <label
                            htmlFor="auth-password-confirm"
                            className="block text-xs font-medium text-neutral-700"
                          >
                            Підтвердіть пароль
                          </label>
                          <input
                            id="auth-password-confirm"
                            type={showPassword ? "text" : "password"}
                            required
                            minLength={6}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Повторіть пароль"
                            className={fieldInputClass}
                          />
                        </div>

                        <div className="space-y-2.5 rounded-2xl border border-neutral-900/10 bg-white/55 p-3.5 text-xs leading-relaxed text-neutral-700">
                          <label className="flex cursor-pointer items-start gap-2.5">
                            <input
                              type="checkbox"
                              checked={acceptedUserTerms}
                              onChange={(e) => setAcceptedUserTerms(e.target.checked)}
                              className="mt-0.5 size-4 shrink-0 rounded border-neutral-300 accent-[#0F4C45]"
                            />
                            <span>
                              Приймаю{" "}
                              <Link
                                to="/legal/$slug"
                                params={{ slug: "terms" }}
                                className="font-semibold text-[#0F4C45] underline"
                              >
                                Умови використання платформи ROVVELA
                              </Link>{" "}
                              та{" "}
                              <Link
                                to="/legal/$slug"
                                params={{ slug: "booking-rules" }}
                                className="font-semibold text-[#0F4C45] underline"
                              >
                                Правила бронювання, скасування та проживання
                              </Link>
                              .
                            </span>
                          </label>

                          <label className="flex cursor-pointer items-start gap-2.5">
                            <input
                              type="checkbox"
                              checked={acceptedPrivacy}
                              onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                              className="mt-0.5 size-4 shrink-0 rounded border-neutral-300 accent-[#0F4C45]"
                            />
                            <span>
                              Ознайомлений(а) та погоджуюся з{" "}
                              <Link
                                to="/legal/$slug"
                                params={{ slug: "privacy" }}
                                className="font-semibold text-[#0F4C45] underline"
                              >
                                Політикою конфіденційності
                              </Link>
                              .
                            </span>
                          </label>

                          {registerRole === "host" && (
                            <label className="flex cursor-pointer items-start gap-2.5 border-t border-neutral-900/10 pt-2.5">
                              <input
                                type="checkbox"
                                checked={acceptedHostTerms}
                                onChange={(e) => {
                                  setAcceptedHostTerms(e.target.checked);
                                  if (e.target.checked) setHostTermsError(null);
                                }}
                                className="mt-0.5 size-4 shrink-0 rounded border-neutral-300 accent-[#0F4C45]"
                              />
                              <span>
                                Приймаю{" "}
                                <Link
                                  to="/legal/$slug"
                                  params={{ slug: "host-terms" }}
                                  className="font-semibold text-[#0F4C45] underline"
                                >
                                  Умови для власників житла
                                </Link>{" "}
                                та{" "}
                                <Link
                                  to="/legal/$slug"
                                  params={{ slug: "commission-rules" }}
                                  className="font-semibold text-[#0F4C45] underline"
                                >
                                  Політику комісії та взаєморозрахунків (v{hostAgreementVersion})
                                </Link>{" "}
                                щодо комісії {app.settings.commissionPct}% лише після фактичного
                                підтвердженого проживання.
                              </span>
                            </label>
                          )}

                          <label className="flex cursor-pointer items-start gap-2.5 border-t border-neutral-900/10 pt-2.5 text-neutral-600">
                            <input
                              type="checkbox"
                              checked={marketingConsent}
                              onChange={(e) => setMarketingConsent(e.target.checked)}
                              className="mt-0.5 size-4 shrink-0 rounded border-neutral-300 accent-[#0F4C45]"
                            />
                            <span>
                              Бажаю отримувати новини сервісу та промоційні пропозиції ROVVELA
                              (необов&apos;язково; можна відкликати в профілі).
                            </span>
                          </label>

                          {hostTermsError && (
                            <p className="font-medium text-red-700">{hostTermsError}</p>
                          )}
                        </div>
                      </>
                    )}

                    <Button
                      type="submit"
                      disabled={busy || oauthBusy !== null || !supabaseReady}
                      className="h-12 w-full rounded-xl bg-[#0F4C45] text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#0B3B35] active:scale-[0.99]"
                    >
                      {busy ? (
                        "Зачекайте…"
                      ) : mode === "login" ? (
                        <>
                          Увійти <ArrowRight className="size-4" />
                        </>
                      ) : mode === "register" ? (
                        <>
                          Створити акаунт <ArrowRight className="size-4" />
                        </>
                      ) : (
                        "Надіслати лист для відновлення"
                      )}
                    </Button>

                    {mode === "reset" && (
                      <Button
                        type="button"
                        variant="ghost"
                        className="h-11 w-full rounded-xl text-neutral-700"
                        onClick={() => {
                          setMode("login");
                          setFormError(null);
                          setResetSentTo(null);
                        }}
                      >
                        Повернутися до входу
                      </Button>
                    )}
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
