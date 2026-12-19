import { Link } from "@tanstack/react-router";
import { FileText, Settings, Wallet } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { NotificationsView } from "@/cabinets/shared/NotificationsView";
import { CommissionStatusLabel } from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { money } from "@/modules/shared/format";
import {
  createTicket,
  currentUser,
  isHostOfRecord,
  updateProfile,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";
import { HostHomePage } from "./HostDashboardAndListings";

function HostFinanceHub({ initialTab = "finance" }: { initialTab?: "finance" | "settings" }) {
  const app = useApp();
  const session = useAuthSession();
  const me = currentUser(app);
  const [tab, setTab] = useState<"finance" | "settings">(initialTab);

  const [name, setName] = useState(me?.name ?? session.displayName ?? "");
  const [phone, setPhone] = useState(me?.phone ?? "");
  const [city, setCity] = useState(me?.city ?? "");
  const [supportSubject, setSupportSubject] = useState("");
  const [supportText, setSupportText] = useState("");

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!me) return;
    setName(me.name ?? "");
    setPhone(me.phone ?? "");
    setCity(me.city ?? "");
  }, [me?.id, me?.name, me?.phone, me?.city]);

  const uid = me?.uid ?? me?.id ?? session.uid ?? "";

  const myCommissions = useMemo(
    () =>
      (app.commissionEntries ?? [])
        .filter((c) => !c.isTest && (c.hostId === me?.id || (uid && c.hostUid === uid)))
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")),
    [app.commissionEntries, me?.id, uid],
  );

  const completedRevenue = useMemo(
    () =>
      app.bookings
        .filter((b) => !b.isTest && isHostOfRecord(b, me) && b.status === "completed")
        .reduce((sum, b) => sum + b.total, 0),
    [app.bookings, me],
  );

  const totalDue = myCommissions
    .filter((c) => c.status !== "paid" && c.status !== "waived")
    .reduce((sum, c) => sum + Math.max(0, c.commissionAmount - c.paidAmount), 0);

  const totalPaid = myCommissions.reduce((sum, c) => sum + c.paidAmount, 0);

  const handleSaveHostProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!me) return;
    try {
      updateProfile(me.id, { name: name.trim(), phone: phone.trim(), city: city.trim() });
      toast.success("Дані власника збережено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося зберегти");
    }
  };

  const handleSupport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportSubject.trim() || !supportText.trim()) {
      toast.error("Вкажіть тему та повідомлення");
      return;
    }
    try {
      createTicket("host", supportSubject.trim(), supportText.trim());
      setSupportSubject("");
      setSupportText("");
      toast.success("Звернення надіслано до підтримки");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося надіслати");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
            Фінанси та комісії
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Гості оплачують проживання напряму власнику. Комісія ROVVELA ({app.settings.commissionPct}%)
            нараховується лише після підтвердженого проживання.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-neutral-200/80 bg-white/75 p-1">
          <button
            type="button"
            onClick={() => setTab("finance")}
            className={cn(
              "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 text-sm font-medium transition-colors",
              tab === "finance" ? "bg-neutral-950 text-white" : "text-neutral-600 hover:text-neutral-950",
            )}
          >
            <Wallet className="size-4" /> Комісії
          </button>
          <button
            type="button"
            onClick={() => setTab("settings")}
            className={cn(
              "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 text-sm font-medium transition-colors",
              tab === "settings" ? "bg-neutral-950 text-white" : "text-neutral-600 hover:text-neutral-950",
            )}
          >
            <Settings className="size-4" /> Налаштування
          </button>
        </div>
      </div>

      {tab === "finance" ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/80 bg-white/85 p-5 shadow-xs">
              <p className="text-xs font-medium text-neutral-500">Завершені проживання</p>
              <p className="mt-2 font-display text-2xl font-bold text-neutral-950 tabular-nums">
                {money(completedRevenue)}
              </p>
              <p className="mt-1 text-xs text-neutral-500">Прямі розрахунки від гостей</p>
            </div>
            <div className="rounded-2xl border border-white/80 bg-white/85 p-5 shadow-xs">
              <p className="text-xs font-medium text-neutral-500">Комісія до сплати</p>
              <p className="mt-2 font-display text-2xl font-bold text-amber-700 tabular-nums">
                {money(totalDue)}
              </p>
              <p className="mt-1 text-xs text-neutral-500">Ставка {app.settings.commissionPct}%</p>
            </div>
            <div className="rounded-2xl border border-white/80 bg-white/85 p-5 shadow-xs">
              <p className="text-xs font-medium text-neutral-500">Сплачено платформі</p>
              <p className="mt-2 font-display text-2xl font-bold text-emerald-700 tabular-nums">
                {money(totalPaid)}
              </p>
              <p className="mt-1 text-xs text-neutral-500">Записів: {myCommissions.length}</p>
            </div>
          </div>

          {myCommissions.length === 0 ? (
            <div className="glass-sheet rounded-3xl p-10 text-center">
              <p className="text-sm text-neutral-600">
                Нарахувань комісії поки немає. Вони з&apos;являються автоматично після двостороннього
                підтвердження завершеного проживання.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-3xl border border-white/80 bg-white/85 shadow-xs">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-neutral-200/80 text-xs text-neutral-500">
                  <tr>
                    <th className="px-5 py-3.5 font-medium">Об&apos;єкт і бронювання</th>
                    <th className="px-5 py-3.5 font-medium">Сума проживання</th>
                    <th className="px-5 py-3.5 font-medium">Ставка</th>
                    <th className="px-5 py-3.5 font-medium">Комісія</th>
                    <th className="px-5 py-3.5 font-medium">Статус</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200/70 tabular-nums">
                  {myCommissions.map((c) => {
                    const listing = app.listings.find((l) => l.id === c.listingId);
                    return (
                      <tr key={c.id} className="hover:bg-neutral-50/70">
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-neutral-950">{listing?.title ?? "Об'єкт"}</p>
                          <p className="font-mono text-xs text-neutral-500">{c.bookingId}</p>
                        </td>
                        <td className="px-5 py-3.5">{money(c.bookingTotal)}</td>
                        <td className="px-5 py-3.5">{c.commissionPct}%</td>
                        <td className="px-5 py-3.5 font-semibold text-neutral-950">
                          {money(c.commissionAmount)}
                        </td>
                        <td className="px-5 py-3.5">
                          <CommissionStatusLabel status={c.status} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleSaveHostProfile}
            className="space-y-4 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs"
          >
            <h2 className="font-display text-base font-semibold text-neutral-950">
              Контактні дані власника
            </h2>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-neutral-700">Ім&apos;я</span>
              <Input value={name} onChange={(e) => setName(e.target.value)} className="h-11 rounded-xl bg-white" />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-neutral-700">Телефон для гостей</span>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} className="h-11 rounded-xl bg-white" />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-neutral-700">Місто</span>
              <Input value={city} onChange={(e) => setCity(e.target.value)} className="h-11 rounded-xl bg-white" />
            </label>
            <Button type="submit" className="h-10 rounded-xl bg-[#0F4C45] px-5 text-white">
              Зберегти
            </Button>

            <div className="border-t border-neutral-200/70 pt-4">
              <Link
                to="/legal/$slug"
                params={{ slug: "host-terms" }}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F4C45] hover:underline"
              >
                <FileText className="size-4" /> Умови співпраці власника з ROVVELA
              </Link>
            </div>
          </form>

          <form
            onSubmit={handleSupport}
            className="space-y-4 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs"
          >
            <h2 className="font-display text-base font-semibold text-neutral-950">
              Підтримка власників
            </h2>
            <Input
              value={supportSubject}
              onChange={(e) => setSupportSubject(e.target.value)}
              placeholder="Тема звернення"
              className="h-11 rounded-xl bg-white"
            />
            <Textarea
              value={supportText}
              onChange={(e) => setSupportText(e.target.value)}
              rows={4}
              placeholder="Опишіть питання щодо бронювань, об'єкта або комісій…"
              className="rounded-xl bg-white"
            />
            <Button type="submit" className="h-10 rounded-xl bg-neutral-950 px-5 text-white">
              Надіслати звернення
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}

export function HostCommissionsPage() {
  return <HostFinanceHub initialTab="finance" />;
}
export function HostIncomePage() {
  return <HostFinanceHub initialTab="finance" />;
}
export function HostCommissionPaymentsPage() {
  return <HostFinanceHub initialTab="finance" />;
}
export function HostSettingsPage() {
  return <HostFinanceHub initialTab="settings" />;
}
export function HostDocumentsPage() {
  return <HostFinanceHub initialTab="settings" />;
}
export function HostSupportPage() {
  return <HostFinanceHub initialTab="settings" />;
}
export function HostAnalyticsPage() {
  return <HostHomePage />;
}
export function HostReviewsPage() {
  return <HostHomePage />;
}
export function HostNotificationsPage() {
  return <NotificationsView role="host" />;
}
