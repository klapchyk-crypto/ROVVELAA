import { createFileRoute, Link, useHydrated, useNavigate } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { setRole, useAuthSession } from "@/modules/shared/store";
import { EmailVerificationCard } from "@/modules/shared/ui/email-verification-card";
import { Logo } from "@/modules/shared/ui/primitives";

function AdminEntryPage() {
  const hydrated = useHydrated();
  const session = useAuthSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (!hydrated || !session.authReady) return;
    if (session.uid && session.emailVerified && session.isAdmin) {
      setRole("admin");
      void navigate({ to: "/control", replace: true });
    }
  }, [hydrated, session.authReady, session.uid, session.emailVerified, session.isAdmin, navigate]);

  if (!hydrated || !session.authReady || (session.syncing && !session.accountRole)) {
    return (
      <div className="rovvela-canvas grid min-h-screen place-items-center">
        <div className="size-8 animate-spin rounded-full border-2 border-neutral-300 border-t-[#0F4C45]" />
      </div>
    );
  }

  if (!session.uid) {
    return (
      <div className="rovvela-canvas grid min-h-screen place-items-center px-4">
        <div className="glass-sheet w-full max-w-md animate-rise rounded-3xl p-7">
          <Logo sub="CONTROL" />
          <h1 className="mt-6 text-xl font-semibold text-neutral-950">
            Вхід в адміністративну панель
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Авторизуйтеся через єдину сторінку входу ROVVELA. Після перевірки ролі адміністраторів
            автоматично спрямовує в панель керування.
          </p>
          <div className="mt-5 flex gap-2">
            <Button asChild className="h-11 flex-1 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
              <Link to="/login">Перейти до входу</Link>
            </Button>
            <Button variant="outline" asChild className="h-11 rounded-xl bg-white/60">
              <Link to="/">На головну</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!session.emailVerified) {
    return (
      <div className="rovvela-canvas grid min-h-screen place-items-center px-4">
        <div className="w-full max-w-lg animate-rise">
          <div className="mb-3 flex justify-center">
            <Logo sub="CONTROL" />
          </div>
          <EmailVerificationCard />
        </div>
      </div>
    );
  }

  if (!session.isAdmin) {
    return (
      <div className="rovvela-canvas grid min-h-screen place-items-center px-4">
        <div className="glass-sheet w-full max-w-md animate-rise rounded-3xl p-7">
          <Logo sub="CONTROL" />
          <div className="mt-6 flex items-center gap-2 text-destructive">
            <ShieldAlert className="size-5" />
            <h1 className="text-xl font-semibold">Доступ обмежено</h1>
          </div>
          <p className="mt-2 text-sm text-neutral-600">
            Розділ /admin доступний лише користувачам із підтвердженою роллю адміністратора.
          </p>
          <div className="mt-5 flex gap-2">
            <Button asChild className="h-11 flex-1 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
              <Link to="/" search={{}}>
                На головну карту
              </Link>
            </Button>
            <Button variant="outline" asChild className="h-11 rounded-xl bg-white/60">
              <Link to="/account/bookings">Мої бронювання</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rovvela-canvas grid min-h-screen place-items-center">
      <div className="size-8 animate-spin rounded-full border-2 border-neutral-300 border-t-[#0F4C45]" />
    </div>
  );
}

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "ROVVELA — Адміністративна панель" },
      { name: "description", content: "Захищена адміністративна панель платформи ROVVELA." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminEntryPage,
});
