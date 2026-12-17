import { Link, useNavigate } from "@tanstack/react-router";
import {
  Compass,
  Database,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { hasAuthCallbackParams } from "@/lib/site-config";
import {
  consumeUrlAuthFeedback,
  fetchAuthProviderAvailability,
  type AuthProviderAvailability,
  type SelfRegistrableRole,
} from "@/lib/supabase";
import { ROLE_LABELS } from "@/modules/shared/catalog";
import { CURRENT_LEGAL_VERSION } from "@/modules/shared/legal-defaults";
import {
  acceptHostLegalAgreement,
  acceptLegalDocuments,
  completePasswordReset,
  getCurrentHostAgreementVersion,
  loginWithApple,
  loginWithEmailAccount,
  loginWithFacebook,
  loginWithGoogle,
  logoutAccount,
  registerWithEmailAccount,
  seedDatabase,
  sendResetPasswordEmail,
  setPasswordRecoveryMode,
  setRole,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";
import type { Role } from "@/modules/shared/types";
import { EmailVerificationCard } from "@/modules/shared/ui/email-verification-card";
import { Field, inputClass } from "@/modules/shared/ui/primitives";
import { TravelShell } from "../TravelShell";

function GoogleBrandIcon({ className = "size-4 shrink-0" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3a7.17 7.17 0 0 1-10.67-3.77H1.4v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.39 14.32a7.2 7.2 0 0 1 0-4.64V6.59H1.4a12 12 0 0 0 0 10.82l3.99-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.59 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.4 6.59l3.99 3.09A7.16 7.16 0 0 1 12 4.77Z"
      />
    </svg>
  );
}

function AppleBrandIcon({ className = "size-4 shrink-0" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" className={className}>
      <path d="M16.36 12.69c-.02-2.09 1.71-3.1 1.79-3.15-.98-1.43-2.5-1.62-3.04-1.64-1.29-.13-2.53.76-3.19.76-.66 0-1.67-.74-2.75-.72-1.41.02-2.72.82-3.45 2.09-1.48 2.56-.38 6.35 1.06 8.43.7 1.02 1.54 2.16 2.64 2.12 1.06-.04 1.46-.68 2.74-.68 1.28 0 1.64.68 2.75.66 1.14-.02 1.86-1.03 2.55-2.05.81-1.18 1.14-2.32 1.16-2.38-.03-.01-2.24-.86-2.26-3.44ZM14.27 6.52c.59-.71.98-1.7.87-2.69-.85.03-1.88.57-2.48 1.28-.54.63-1.02 1.64-.89 2.61.95.07 1.91-.48 2.5-1.2Z" />
    </svg>
  );
}

function FacebookBrandIcon({ className = "size-4 shrink-0" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="#1877F2"
        d="M24 12.07C24 5.41 18.63 0 12 0S0 5.41 0 12.07c0 6.02 4.39 11.01 10.13 11.93v-8.44H7.08v-3.49h3.05V9.41c0-3.03 1.79-4.7 4.54-4.7 1.31 0 2.69.24 2.69.24v2.97h-1.52c-1.49 0-1.96.93-1.96 1.89v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.08 24 18.09 24 12.07Z"
      />
    </svg>
  );
}

const ROLE_CARDS: {
  role: Role;
  to: "/account" | "/host" | "/control";
  icon: typeof Compass;
  product: string;
  text: string;
}[] = [
  {
    role: "traveler",
    to: "/account",
    icon: Compass,
    product: "ROVVELA TRAVELER",
    text: "Поїздки, бронювання, обране, повідомлення, платежі та профіль.",
  },
  {
    role: "host",
    to: "/host",
    icon: KeyRound,
    product: "ROVVELA HOST STUDIO",
    text: "Об'єкти, календар, тарифи, бронювання, доходи, комісії та аналітика.",
  },
  {
    role: "admin",
    to: "/control",
    icon: ShieldCheck,
    product: "ROVVELA CONTROL",
    text: "Адміністрування: модерація, користувачі, фінанси, комісії та аудит.",
  },
];

type AuthMode = "login" | "register" | "reset";

export function LoginPage() {
  const app = useApp();
  const session = useAuthSession();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [registerRole, setRegisterRole] = useState<SelfRegistrableRole>("traveler");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [legalAgreed, setLegalAgreed] = useState(false);
  const [hostCoopAgreed, setHostCoopAgreed] = useState(false);
  const [marketingAgreed, setMarketingAgreed] = useState(false);
  const [resetSentTo, setResetSentTo] = useState("");
  const [justSignedIn, setJustSignedIn] = useState(false);
  const [providers, setProviders] = useState<AuthProviderAvailability | null>(null);
  const hostAgreementVersion = getCurrentHostAgreementVersion(app);

  const visibleCards = ROLE_CARDS.filter((c) => (c.role === "admin" ? session.isAdmin : true));

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      hasAuthCallbackParams(window.location.search, window.location.hash)
    ) {
      const target = `/auth/callback${window.location.search}${window.location.hash}`;
      void navigate({ href: target, replace: true });
      return;
    }
    const feedback = consumeUrlAuthFeedback();
    if (feedback.errorMessage) {
      toast.error(feedback.errorMessage);
    }
    if (feedback.isRecovery) {
      setPasswordRecoveryMode(true);
    }
    if (import.meta.env.MODE === "test") return;
    let active = true;
    void fetchAuthProviderAvailability().then((res) => {
      if (active) setProviders(res);
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  useEffect(() => {
    if (!session.authReady || !session.uid || !session.emailVerified || session.passwordRecovery) {
      return;
    }
    if (session.isAdmin) {
      if (justSignedIn) setJustSignedIn(false);
      setRole("admin");
      void navigate({ to: "/control", replace: true });
      return;
    }
    if (!justSignedIn) return;
    setJustSignedIn(false);
    if (session.accountRole === "host") {
      setRole("host");
      void navigate({ to: "/host", replace: true });
    } else {
      setRole("traveler");
      void navigate({ to: "/account", replace: true });
    }
  }, [
    justSignedIn,
    session.authReady,
    session.uid,
    session.emailVerified,
    session.isAdmin,
    session.accountRole,
    session.passwordRecovery,
    navigate,
  ]);

  const handleOAuthLogin = (provider: "google" | "apple" | "facebook") => {
    setBusy(true);
    const roleOpts = mode === "register" ? { requestedRole: registerRole } : undefined;
    const label = provider === "google" ? "Google" : provider === "apple" ? "Apple" : "Facebook";
    const action =
      provider === "google"
        ? loginWithGoogle(roleOpts)
        : provider === "apple"
          ? loginWithApple(roleOpts)
          : loginWithFacebook(roleOpts);

    void action
      .then(() => {
        try {
          acceptLegalDocuments(CURRENT_LEGAL_VERSION);
        } catch {
          /* ignore if unverified or redirect in progress */
        }
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : `Не вдалося увійти через ${label}`);
        setBusy(false);
      });
  };

  const handleEmailLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    void loginWithEmailAccount(email, password)
      .then(() => {
        setPassword("");
        setJustSignedIn(true);
        toast.success("Вхід виконано успішно");
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : "Не вдалося увійти"))
      .finally(() => setBusy(false));
  };

  const handleEmailRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!legalAgreed) {
      toast.error("Погодьтеся з обов'язковими умовами ROVVELA перед реєстрацією");
      return;
    }
    if (registerRole === "host" && !hostCoopAgreed) {
      toast.error(
        `Для реєстрації власника необхідно прийняти «Умови співпраці власника з ROVVELA» (v${hostAgreementVersion})`,
      );
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Паролі не співпадають");
      return;
    }
    setBusy(true);
    void registerWithEmailAccount(name, email, password, {
      marketingConsent: marketingAgreed,
      requestedRole: registerRole,
    })
      .then(({ verificationSent }) => {
        if (registerRole === "host") {
          try {
            acceptHostLegalAgreement(hostAgreementVersion);
          } catch {
            // Persisted upon email verification
          }
        }
        setPassword("");
        setConfirmPassword("");
        setJustSignedIn(true);
        toast.success(
          verificationSent
            ? "Акаунт створено! Перевірте пошту для підтвердження."
            : "Акаунт створено та активовано!",
        );
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : "Помилка реєстрації"))
      .finally(() => setBusy(false));
  };

  const handlePasswordReset = (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    void sendResetPasswordEmail(email)
      .then(() => {
        setResetSentTo(email.trim());
        toast.success("Інструкцію для скидання пароля надіслано на пошту");
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : "Помилка відновлення"))
      .finally(() => setBusy(false));
  };

  const handleCompleteRecovery = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error("Пароль має містити щонайменше 8 символів");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast.error("Паролі не співпадають");
      return;
    }
    setBusy(true);
    void completePasswordReset(newPassword)
      .then(() => {
        setNewPassword("");
        setConfirmNewPassword("");
        toast.success("Новий пароль успішно збережено");
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : "Не вдалося оновити пароль"))
      .finally(() => setBusy(false));
  };

  const googleAvailable = providers?.google === true;
  const appleAvailable = providers?.apple === true;
  const facebookAvailable = providers?.facebook === true;

  return (
    <TravelShell>
      <div className="mx-auto max-w-3xl py-4">
        <h1 className="text-3xl font-semibold">
          {session.passwordRecovery
            ? "Встановлення нового пароля"
            : session.uid
              ? session.emailVerified
                ? "Робочий простір ROVVELA"
                : "Підтвердження електронної пошти"
              : mode === "register"
                ? "Реєстрація в ROVVELA"
                : mode === "reset"
                  ? "Відновлення пароля"
                  : "Увійдіть у ROVVELA"}
        </h1>
        <p className="mt-2 max-w-xl text-muted-foreground">
          {session.passwordRecovery
            ? "Введіть новий пароль для завершення відновлення доступу до вашого облікового запису."
            : session.uid
              ? session.emailVerified
                ? `Ви авторизовані як ${session.displayName ?? session.email}. Оберіть кабінет для роботи.`
                : `Акаунт ${session.email} створено. Завершіть підтвердження пошти для доступу до бронювань та кабінету.`
              : "Увійдіть за електронною поштою або доступним OAuth-провайдером. Після підтвердження ви зможете бронювати житло або керувати власними об'єктами."}
        </p>

        {session.passwordRecovery ? (
          <div className="mt-6 rounded-xl border bg-card p-5 sm:p-6">
            <form className="space-y-4" onSubmit={handleCompleteRecovery}>
              <Field label="Новий пароль (мін. 8 символів)">
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Введіть новий пароль"
                  className={inputClass}
                />
              </Field>
              <Field label="Підтвердження нового пароля">
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Повторіть новий пароль"
                  className={inputClass}
                />
              </Field>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={busy}>
                  <KeyRound /> {busy ? "Зберігаємо…" : "Зберегти новий пароль"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPasswordRecoveryMode(false)}
                >
                  Скасувати
                </Button>
              </div>
            </form>
          </div>
        ) : !session.uid ? (
          <div className="mt-6 rounded-xl border bg-card p-5 sm:p-6">
            <div className="mb-5 flex flex-wrap gap-2 border-b pb-4">
              <Button
                type="button"
                size="sm"
                variant={mode === "login" ? "default" : "outline"}
                onClick={() => {
                  setMode("login");
                  setResetSentTo("");
                }}
              >
                <LogIn /> Вхід
              </Button>
              <Button
                type="button"
                size="sm"
                variant={mode === "register" ? "default" : "outline"}
                onClick={() => {
                  setMode("register");
                  setResetSentTo("");
                }}
              >
                <UserPlus /> Реєстрація
              </Button>
              <Button
                type="button"
                size="sm"
                variant={mode === "reset" ? "default" : "outline"}
                onClick={() => {
                  setMode("reset");
                  setResetSentTo("");
                }}
              >
                <KeyRound /> Відновити пароль
              </Button>
            </div>

            {mode === "login" && (
              <form className="space-y-4" onSubmit={handleEmailLogin}>
                <Field label="Електронна пошта">
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className={inputClass}
                  />
                </Field>
                <Field label="Пароль">
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Ваш пароль"
                    className={inputClass}
                  />
                </Field>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Button type="submit" disabled={busy}>
                    <Mail /> {busy ? "Входимо…" : "Увійти за email"}
                  </Button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("reset");
                      setResetSentTo("");
                    }}
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    Забули пароль?
                  </button>
                </div>
              </form>
            )}

            {mode === "register" && (
              <form className="space-y-4" onSubmit={handleEmailRegister}>
                <Field label="Тип облікового запису">
                  <div
                    className="grid gap-2.5 sm:grid-cols-2"
                    role="radiogroup"
                    aria-label="Тип облікового запису"
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={registerRole === "traveler"}
                      onClick={() => setRegisterRole("traveler")}
                      className={`flex items-start gap-2.5 rounded-lg border p-3 text-left transition-colors ${
                        registerRole === "traveler"
                          ? "border-primary bg-primary/5"
                          : "bg-background hover:bg-accent/50"
                      }`}
                    >
                      <Compass className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-foreground">
                          Мандрівник
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          Пошук і бронювання житла в Україні
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={registerRole === "host"}
                      onClick={() => setRegisterRole("host")}
                      className={`flex items-start gap-2.5 rounded-lg border p-3 text-left transition-colors ${
                        registerRole === "host"
                          ? "border-primary bg-primary/5"
                          : "bg-background hover:bg-accent/50"
                      }`}
                    >
                      <KeyRound className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-foreground">Власник</span>
                        <span className="block text-xs text-muted-foreground">
                          Публікація об'єктів, календар і бронювання
                        </span>
                      </span>
                    </button>
                  </div>
                </Field>
                <Field label="Ім'я та прізвище">
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Олена Коваленко"
                    className={inputClass}
                  />
                </Field>
                <Field label="Електронна пошта">
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className={inputClass}
                  />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Пароль (мін. 8 символів)">
                    <input
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Щонайменше 8 символів"
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Підтвердження пароля">
                    <input
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Повторіть пароль"
                      className={inputClass}
                    />
                  </Field>
                </div>
                <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={legalAgreed}
                    onChange={(e) => setLegalAgreed(e.target.checked)}
                    className="mt-0.5 size-4 rounded border-input accent-primary"
                  />
                  <span>
                    <strong className="text-foreground">Обов'язково:</strong> я погоджуюся з{" "}
                    <Link
                      to="/legal/$slug"
                      params={{ slug: "terms" }}
                      className="font-medium text-foreground underline"
                    >
                      Угодою користувача
                    </Link>
                    ,{" "}
                    <Link
                      to="/legal/$slug"
                      params={{ slug: "public-offer" }}
                      className="font-medium text-foreground underline"
                    >
                      Публічною офертою
                    </Link>
                    ,{" "}
                    <Link
                      to="/legal/$slug"
                      params={{ slug: "privacy" }}
                      className="font-medium text-foreground underline"
                    >
                      Політикою конфіденційності
                    </Link>{" "}
                    та{" "}
                    <Link
                      to="/legal/$slug"
                      params={{ slug: "personal-data" }}
                      className="font-medium text-foreground underline"
                    >
                      Політикою обробки персональних даних
                    </Link>
                    {registerRole === "host" && (
                      <>
                        , а також{" "}
                        <Link
                          to="/legal/$slug"
                          params={{ slug: "host-terms" }}
                          className="font-medium text-foreground underline"
                        >
                          Угодою для власників об'єктів
                        </Link>{" "}
                        та{" "}
                        <Link
                          to="/legal/$slug"
                          params={{ slug: "listing-rules" }}
                          className="font-medium text-foreground underline"
                        >
                          Правилами розміщення об'єктів
                        </Link>
                      </>
                    )}{" "}
                    ROVVELA.
                  </span>
                </label>
                {registerRole === "host" && (
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs leading-relaxed text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={hostCoopAgreed}
                      onChange={(e) => setHostCoopAgreed(e.target.checked)}
                      className="mt-0.5 size-4 rounded border-input accent-primary"
                    />
                    <span>
                      <strong className="text-foreground">
                        Обов&apos;язково для власників (v{hostAgreementVersion}):
                      </strong>{" "}
                      я приймаю{" "}
                      <Link
                        to="/legal/$slug"
                        params={{ slug: "host-terms" }}
                        className="font-medium text-foreground underline"
                      >
                        Умови співпраці власника з ROVVELA
                      </Link>
                      , включаючи порядок розрахунків напряму з гостями, нарахування та сплати
                      комісії ROVVELA за фактично завершені проживання, перевірку статусу проживання
                      та правила обмеження нових бронювань при тривалій прострочці. Електронне
                      прийняття фіксується в обліковому записі (не є КЕП).
                    </span>
                  </label>
                )}
                <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border bg-muted/20 p-3 text-xs leading-relaxed text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={marketingAgreed}
                    onChange={(e) => setMarketingAgreed(e.target.checked)}
                    className="mt-0.5 size-4 rounded border-input accent-primary"
                  />
                  <span>
                    <strong>Необов'язково:</strong> я погоджуюся отримувати новини, оновлення та
                    акційні пропозиції ROVVELA електронною поштою.
                  </span>
                </label>
                <Button type="submit" disabled={busy}>
                  <UserPlus />{" "}
                  {busy
                    ? "Створюємо акаунт…"
                    : registerRole === "host"
                      ? "Зареєструватися як власник"
                      : "Зареєструватися як мандрівник"}
                </Button>
              </form>
            )}

            {mode === "reset" && (
              <form className="space-y-4" onSubmit={handlePasswordReset}>
                <Field label="Електронна пошта облікового запису">
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className={inputClass}
                  />
                </Field>
                {resetSentTo && (
                  <p className="rounded-lg border border-success/40 bg-success/10 px-3 py-2 text-sm">
                    Лист для скидання пароля надіслано на{" "}
                    <span className="font-medium">{resetSentTo}</span>. Перевірте поштову скриньку.
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" disabled={busy}>
                    <KeyRound /> {busy ? "Надсилаємо…" : "Надіслати лист для скидання"}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setMode("login")}>
                    Повернутися до входу
                  </Button>
                </div>
              </form>
            )}

            <div className="my-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-border" />
              <span className="text-xs text-muted-foreground">Швидкий вхід через OAuth</span>
              <span className="h-px flex-1 bg-border" />
            </div>

            <div className="grid gap-2.5 sm:grid-cols-3">
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={busy}
                className="h-auto min-h-10 w-full whitespace-normal px-3.5 py-2.5 text-center"
                onClick={() => handleOAuthLogin("google")}
              >
                <GoogleBrandIcon /> {busy ? "Авторизація…" : "Увійти через Google"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={busy}
                className="h-auto min-h-10 w-full whitespace-normal px-3.5 py-2.5 text-center"
                onClick={() => handleOAuthLogin("apple")}
              >
                <AppleBrandIcon /> {busy ? "Авторизація…" : "Увійти через Apple"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={busy}
                className="h-auto min-h-10 w-full whitespace-normal px-3.5 py-2.5 text-center"
                onClick={() => handleOAuthLogin("facebook")}
              >
                <FacebookBrandIcon /> {busy ? "Авторизація…" : "Увійти через Facebook"}
              </Button>
            </div>
            {providers?.loaded && (!googleAvailable || !appleAvailable || !facebookAvailable) && (
              <p className="mt-2.5 text-xs text-muted-foreground">
                Доступні способи входу:{" "}
                {[
                  googleAvailable ? "Google — активний" : null,
                  appleAvailable ? "Apple — активний" : null,
                  facebookAvailable ? "Facebook — активний" : null,
                ]
                  .filter(Boolean)
                  .join(", ") || "активний вхід за Email + пароль"}
                .
              </p>
            )}
          </div>
        ) : !session.emailVerified ? (
          <EmailVerificationCard />
        ) : (
          <>
            {session.isAdmin && session.dbSeeded === false && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ember/50 bg-ember/10 p-4 text-sm">
                <div>
                  <p className="font-semibold">Первинне наповнення бази даних</p>
                  <p className="text-xs text-muted-foreground">
                    Перенесіть 7 демонстраційних об'єктів у базу даних.
                  </p>
                </div>
                <Button
                  size="sm"
                  disabled={busy || session.syncing}
                  onClick={() => {
                    setBusy(true);
                    void seedDatabase()
                      .then(() => toast.success("Демо-дані імпортовано у Supabase"))
                      .catch((err) =>
                        toast.error(err instanceof Error ? err.message : "Помилка імпорту"),
                      )
                      .finally(() => setBusy(false));
                  }}
                >
                  <Database />{" "}
                  {busy || session.syncing ? "Імпортуємо…" : "Імпортувати демо-дані в Supabase"}
                </Button>
              </div>
            )}

            <div
              className={`mt-6 grid gap-3 ${visibleCards.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}
            >
              {visibleCards.map(({ role, to, icon: Icon, product, text }) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => {
                    setRole(role);
                    void navigate({ to });
                  }}
                  className={`group rounded-xl border bg-card p-5 text-left transition-all hover:border-primary/60 ${app.role === role ? "border-primary" : ""}`}
                >
                  <span className="grid size-10 place-items-center rounded-lg bg-forest-deep text-ember">
                    <Icon className="size-5" />
                  </span>
                  <p className="mt-4 text-xs font-medium text-muted-foreground">{product}</p>
                  <p className="mt-1 font-display text-lg font-semibold">{ROLE_LABELS[role]}</p>
                  <p className="mt-1.5 text-sm text-muted-foreground">{text}</p>
                  <span className="mt-4 inline-block text-sm font-medium text-primary group-hover:underline">
                    Відкрити →
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-5">
              <Button
                variant="outline"
                onClick={() =>
                  void logoutAccount().then(() => {
                    toast.success("Ви вийшли з акаунта");
                  })
                }
              >
                <LogOut /> Вийти з акаунта
              </Button>
            </div>
          </>
        )}
      </div>
    </TravelShell>
  );
}
