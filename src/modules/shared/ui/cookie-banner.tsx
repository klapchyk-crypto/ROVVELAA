import { Link } from "@tanstack/react-router";
import { Check, Cookie, ShieldCheck, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useCookieConsent } from "../cookie-consent";

/**
 * Inline reusable panel rendered on /legal/cookies so users can inspect
 * active categories and withdraw or update optional cookie consent at any time.
 */
export function CookiePreferencesCard() {
  const { preferences, savePreferences, withdrawOptional } = useCookieConsent();
  const [functional, setFunctional] = useState(preferences.functional);
  const [analytics, setAnalytics] = useState(preferences.analytics);

  useEffect(() => {
    setFunctional(preferences.functional);
    setAnalytics(preferences.analytics);
  }, [preferences.functional, preferences.analytics]);

  return (
    <section
      aria-label="Керування налаштуваннями Cookie"
      className="rounded-2xl border border-neutral-200 bg-neutral-50/80 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-neutral-950">
            <Cookie className="size-4 shrink-0 text-[#0F4C45]" />
            Керування налаштуваннями Cookie
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-neutral-600">
            Ви можете будь-коли змінити вибір або відкликати згоду на опціональні налаштування.
          </p>
        </div>
        {preferences.decided && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-medium text-emerald-900">
            <Check className="size-3" /> Вибір збережено
          </span>
        )}
      </div>

      <div className="mt-4 space-y-2.5 text-xs">
        <div className="flex items-start justify-between gap-3 rounded-xl border border-neutral-200/80 bg-white p-3">
          <div className="min-w-0">
            <p className="font-semibold text-neutral-900">Строго необхідні технічні Cookie</p>
            <p className="mt-0.5 leading-relaxed text-neutral-600">
              Авторизація (Supabase Auth), безпека сесії, стан навігації (sidebar_state), мова
              інтерфейсу та базовий кеш PWA.
            </p>
          </div>
          <span className="shrink-0 rounded-md bg-neutral-100 px-2 py-1 text-[11px] font-medium text-neutral-700">
            Завжди активні
          </span>
        </div>

        <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-neutral-200/80 bg-white p-3">
          <div className="min-w-0">
            <p className="font-semibold text-neutral-900">Опціональні функціональні налаштування</p>
            <p className="mt-0.5 leading-relaxed text-neutral-600">
              Збереження списку нещодавно переглянутих об&apos;єктів і допоміжних налаштувань пошуку
              на пристрої.
            </p>
          </div>
          <input
            type="checkbox"
            checked={functional}
            onChange={(e) => setFunctional(e.target.checked)}
            className="mt-0.5 size-4 shrink-0 accent-[#0F4C45]"
            aria-label="Дозволити опціональні функціональні налаштування Cookie"
          />
        </label>

        <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-neutral-200/80 bg-white p-3">
          <div className="min-w-0">
            <p className="font-semibold text-neutral-900">Аналітика відвідуваності (опціонально)</p>
            <p className="mt-0.5 leading-relaxed text-neutral-600">
              Узагальнена статистика відвідуваності (Google Analytics 4 / Tag Manager у режимі
              Consent Mode v2) — активується лише за вашої згоди та за наявності підключеного
              лічильника.
            </p>
          </div>
          <input
            type="checkbox"
            checked={analytics}
            onChange={(e) => setAnalytics(e.target.checked)}
            className="mt-0.5 size-4 shrink-0 accent-[#0F4C45]"
            aria-label="Дозволити аналітичні Cookie"
          />
        </label>

        <div className="flex items-start justify-between gap-3 rounded-xl border border-neutral-200/80 bg-white/70 p-3">
          <div className="min-w-0">
            <p className="font-semibold text-neutral-900">Рекламні та маркетингові трекери</p>
            <p className="mt-0.5 leading-relaxed text-neutral-600">
              Не використовуються на ROVVELA. Сторонній ретаргетинг і рекламні пікселі відсутні.
            </p>
          </div>
          <span className="shrink-0 rounded-md bg-neutral-100 px-2 py-1 text-[11px] font-medium text-neutral-500">
            Вимкнено
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          className="min-h-[40px] bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
          onClick={() => {
            savePreferences({ functional, analytics });
            toast.success("Налаштування Cookie збережено");
          }}
        >
          Зберегти налаштування
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="min-h-[40px]"
          onClick={() => {
            setFunctional(false);
            setAnalytics(false);
            withdrawOptional();
            toast.success("Залишено лише обов'язкові технічні Cookie");
          }}
        >
          Лише обов&apos;язкові
        </Button>
      </div>
    </section>
  );
}

/**
 * Global non-intrusive Cookie banner + settings dialog mounted once in the root layout.
 */
export function CookieConsentManager() {
  const { preferences, isModalOpen, openModal, closeModal, savePreferences, withdrawOptional } =
    useCookieConsent();
  const [hydrated, setHydrated] = useState(false);
  const [functionalDraft, setFunctionalDraft] = useState(preferences.functional);
  const [analyticsDraft, setAnalyticsDraft] = useState(preferences.analytics);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    setFunctionalDraft(preferences.functional);
    setAnalyticsDraft(preferences.analytics);
  }, [preferences.functional, preferences.analytics, isModalOpen]);

  const showBanner =
    hydrated && !preferences.decided && !isModalOpen && import.meta.env.MODE !== "test";

  return (
    <>
      {showBanner && (
        <aside
          aria-label="Повідомлення про файли Cookie"
          className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-2xl rounded-2xl border border-neutral-200/90 bg-white/95 p-4 shadow-lg backdrop-blur-md sm:inset-x-6 sm:bottom-5 sm:p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <p className="flex items-center gap-2 text-sm font-semibold text-neutral-950">
                <ShieldCheck className="size-4 shrink-0 text-[#0F4C45]" />
                Файли Cookie та локальне сховище
              </p>
              <p className="text-xs leading-relaxed text-neutral-600">
                ROVVELA використовує обов&apos;язкові технічні Cookie для входу та безпеки, а також
                опціональні функціональні та аналітичні налаштування лише за вашою згодою (без
                рекламних трекерів).{" "}
                <Link
                  to="/legal/$slug"
                  params={{ slug: "cookies" }}
                  className="font-medium text-[#0F4C45] underline"
                >
                  Детальніше у Політиці Cookie
                </Link>
              </p>
            </div>
            <button
              type="button"
              aria-label="Залишити лише обов'язкові Cookie"
              onClick={() => withdrawOptional()}
              className="grid size-8 shrink-0 place-items-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
            >
              <X className="size-4" />
            </button>
          </div>
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              className="min-h-[40px] bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
              onClick={() => savePreferences({ functional: true, analytics: true })}
            >
              Прийняти всі
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="min-h-[40px]"
              onClick={() => withdrawOptional()}
            >
              Лише обов&apos;язкові
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="min-h-[40px] text-neutral-700"
              onClick={() => openModal()}
            >
              <SlidersHorizontal className="size-3.5" /> Налаштувати
            </Button>
          </div>
        </aside>
      )}

      <Dialog open={isModalOpen} onOpenChange={(open) => !open && closeModal()}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogTitle className="flex items-center gap-2 text-base">
            <Cookie className="size-4 text-[#0F4C45]" />
            Налаштування файлів Cookie
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            Керуйте категоріями файлів Cookie та локального сховища браузера. Детальний перелік
            описано у{" "}
            <Link
              to="/legal/$slug"
              params={{ slug: "cookies" }}
              onClick={() => closeModal()}
              className="font-medium text-[#0F4C45] underline"
            >
              Політиці використання файлів Cookie
            </Link>
            .
          </DialogDescription>

          <div className="mt-2 space-y-2.5 text-xs">
            <div className="flex items-start justify-between gap-3 rounded-xl border bg-muted/40 p-3">
              <div className="min-w-0">
                <p className="font-semibold text-foreground">Строго необхідні технічні Cookie</p>
                <p className="mt-0.5 leading-relaxed text-muted-foreground">
                  Сесія Supabase Auth, захист від підробки запитів, мова інтерфейсу, стан панелі та
                  PWA-кеш.
                </p>
              </div>
              <span className="shrink-0 rounded bg-background px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                Завжди активні
              </span>
            </div>

            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3">
              <div className="min-w-0">
                <p className="font-semibold text-foreground">
                  Опціональні функціональні налаштування
                </p>
                <p className="mt-0.5 leading-relaxed text-muted-foreground">
                  Історія нещодавно переглянутих об&apos;єктів і зручні локальні налаштування
                  фільтрів.
                </p>
              </div>
              <input
                type="checkbox"
                checked={functionalDraft}
                onChange={(e) => setFunctionalDraft(e.target.checked)}
                className="mt-0.5 size-4 shrink-0 accent-[#0F4C45]"
              />
            </label>

            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3">
              <div className="min-w-0">
                <p className="font-semibold text-foreground">Аналітика відвідуваності</p>
                <p className="mt-0.5 leading-relaxed text-muted-foreground">
                  Знеособлена статистика (GA4 / GTM у режимі Consent Mode v2) — за замовчуванням
                  вимкнена.
                </p>
              </div>
              <input
                type="checkbox"
                checked={analyticsDraft}
                onChange={(e) => setAnalyticsDraft(e.target.checked)}
                className="mt-0.5 size-4 shrink-0 accent-[#0F4C45]"
              />
            </label>

            <div className="flex items-start justify-between gap-3 rounded-xl border bg-muted/20 p-3">
              <div className="min-w-0">
                <p className="font-semibold text-foreground">Рекламні та маркетингові трекери</p>
                <p className="mt-0.5 leading-relaxed text-muted-foreground">
                  Наразі не використовуються на ROVVELA.
                </p>
              </div>
              <span className="shrink-0 rounded bg-background px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                Немає
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-[40px]"
              onClick={() => {
                withdrawOptional();
                toast.success("Залишено лише обов'язкові Cookie");
              }}
            >
              Лише обов&apos;язкові
            </Button>
            <Button
              type="button"
              size="sm"
              className="min-h-[40px] bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
              onClick={() => {
                savePreferences({ functional: functionalDraft, analytics: analyticsDraft });
                toast.success("Налаштування Cookie збережено");
              }}
            >
              Зберегти вибір
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
