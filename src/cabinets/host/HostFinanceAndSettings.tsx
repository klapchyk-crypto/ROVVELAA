import { Link } from "@tanstack/react-router";
import {
  Building,
  Download,
  FileText,
  Landmark,
  Settings,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { NotificationsView } from "@/cabinets/shared/NotificationsView";
import { CommissionStatusLabel } from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { money, toISODate } from "@/modules/shared/format";
import {
  buildFinancialReportCsv,
  calcHostCommissionSummary,
} from "@/modules/shared/pricing";
import {
  createTicket,
  currentUser,
  isHostOfRecord,
  saveHostPayoutSettings,
  updateProfile,
  useApp,
} from "@/modules/shared/store";
import { HostHomePage } from "./HostDashboardAndListings";

function downloadCsvFile(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function HostFinanceHub({ initialTab }: { initialTab: "finance" | "settings" }) {
  const app = useApp();
  const me = currentUser(app);
  const [tab, setTab] = useState<"finance" | "settings">(initialTab);

  // Profile fields
  const [name, setName] = useState(me?.name ?? "");
  const [phone, setPhone] = useState(me?.phone ?? "");
  const [city, setCity] = useState(me?.city ?? "");

  // Payout / settlement requisites
  const [payoutMethod, setPayoutMethod] = useState<"iban" | "card">(
    me?.payoutSettings?.method ?? "iban",
  );
  const [payoutDest, setPayoutDest] = useState(me?.payoutSettings?.destination ?? "");
  const [payoutOkpo, setPayoutOkpo] = useState(me?.payoutSettings?.okpo ?? "");
  const [payoutRecipient, setPayoutRecipient] = useState(
    me?.payoutSettings?.recipientName ?? me?.name ?? "",
  );

  // Support ticket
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
    if (me.payoutSettings) {
      setPayoutMethod(me.payoutSettings.method);
      setPayoutDest(me.payoutSettings.destination);
      setPayoutOkpo(me.payoutSettings.okpo ?? "");
      setPayoutRecipient(me.payoutSettings.recipientName);
    }
  }, [me]);

  const myBookings = useMemo(
    () => app.bookings.filter((b) => !b.isTest && isHostOfRecord(b, me)),
    [app.bookings, me],
  );

  const myCommissions = useMemo(
    () =>
      (app.commissionEntries ?? [])
        .filter(
          (c) =>
            !c.isTest &&
            me &&
            (c.hostId === me.id || (me.uid && c.hostUid === me.uid)),
        )
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")),
    [app.commissionEntries, me],
  );

  const myPayments = useMemo(
    () =>
      (app.commissionPayments ?? [])
        .filter((p) => me && (p.hostId === me.id || (me.uid && p.hostUid === me.uid)))
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")),
    [app.commissionPayments, me],
  );

  const summary = useMemo(
    () => calcHostCommissionSummary(myBookings, myCommissions),
    [myBookings, myCommissions],
  );

  const activeRate =
    typeof me?.commissionOverridePct === "number"
      ? me.commissionOverridePct
      : app.settings.commissionPct;

  const handleExportCsv = () => {
    const headers = [
      "ID нарахування",
      "Бронювання",
      "Об'єкт",
      "Сума проживання (UAH)",
      "Ставка (%)",
      "Комісія (UAH)",
      "Сплачено (UAH)",
      "Залишок (UAH)",
      "Термін сплати",
      "Статус",
    ];
    const rows = myCommissions.map((c) => {
      const listing = app.listings.find((l) => l.id === c.listingId);
      return [
        c.id,
        c.bookingId,
        listing?.title ?? c.listingId,
        c.bookingTotal,
        c.commissionPct,
        c.commissionAmount,
        c.paidAmount,
        Math.max(0, c.commissionAmount - c.paidAmount),
        c.dueAt.slice(0, 10),
        c.status,
      ];
    });
    downloadCsvFile(
      `rovvela-host-commissions-${toISODate(new Date())}.csv`,
      buildFinancialReportCsv(headers, rows),
    );
    toast.success("Звіт по комісіях CSV завантажено");
  };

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

  const handleSavePayout = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      saveHostPayoutSettings({
        method: payoutMethod,
        destination: payoutDest.trim(),
        recipientName: payoutRecipient.trim(),
        ...(payoutOkpo.trim() ? { okpo: payoutOkpo.trim() } : {}),
      });
      toast.success("Платіжні реквізити збережено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Перевірте формат реквізитів");
    }
  };

  const handleSupport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportSubject.trim() || !supportText.trim()) {
      toast.error("Заповніть тему та текст звернення");
      return;
    }
    try {
      createTicket("host", supportSubject.trim(), supportText.trim());
      setSupportSubject("");
      setSupportText("");
      toast.success("Звернення надіслано підтримці ROVVELA");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося надіслати звернення");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
            {tab === "finance" ? "Фінанси та комісії" : "Налаштування власника"}
          </h1>
          <p className="mt-1 text-sm text-neutral-600 tabular-nums">
            Ваша ставка комісії: <strong className="text-neutral-950">{activeRate}%</strong>
            {typeof me?.commissionOverridePct === "number"
              ? " (індивідуальна умова)"
              : " (базова ставка платформи)"}{" "}
            · Термін сплати: {app.settings.commissionDueDays ?? 14} дн. після завершення проживання.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-neutral-200/80 bg-white/75 p-1">
          <button
            type="button"
            onClick={() => setTab("finance")}
            className={cn(
              "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 text-sm font-medium transition-all",
              tab === "finance"
                ? "bg-neutral-950 text-white"
                : "text-neutral-600 hover:text-neutral-950",
            )}
          >
            <Wallet className="size-4" /> Комісії
          </button>
          <button
            type="button"
            onClick={() => setTab("settings")}
            className={cn(
              "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 text-sm font-medium transition-all",
              tab === "settings"
                ? "bg-neutral-950 text-white"
                : "text-neutral-600 hover:text-neutral-950",
            )}
          >
            <Settings className="size-4" /> Налаштування
          </button>
        </div>
      </div>

      {tab === "finance" ? (
        <div className="space-y-6">
          {/* 4 Live Financial KPIs */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs">
              <p className="text-xs font-medium text-neutral-500">Завершений оборот</p>
              <p className="mt-2 font-display text-2xl font-bold text-neutral-950 tabular-nums">
                {money(summary.completedStayTurnover)}
              </p>
              <p className="mt-1 text-xs text-neutral-500 tabular-nums">
                Поїздок: {summary.completedCount}
              </p>
            </div>
            <div className="rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs">
              <p className="text-xs font-medium text-neutral-500">Нараховано комісії</p>
              <p className="mt-2 font-display text-2xl font-bold text-neutral-950 tabular-nums">
                {money(summary.totalAccrued)}
              </p>
              <p className="mt-1 text-xs text-neutral-500 tabular-nums">
                Нарахувань: {myCommissions.length}
              </p>
            </div>
            <div className="rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs">
              <p className="text-xs font-medium text-neutral-500">Сплачено</p>
              <p className="mt-2 font-display text-2xl font-bold text-emerald-700 tabular-nums">
                {money(summary.totalPaid)}
              </p>
              <p className="mt-1 text-xs text-neutral-500 tabular-nums">
                Підтверджених оплат: {myPayments.length}
              </p>
            </div>
            <div className="rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs">
              <p className="text-xs font-medium text-neutral-500">До сплати</p>
              <p
                className={cn(
                  "mt-2 font-display text-2xl font-bold tabular-nums",
                  summary.overdueDebt > 0
                    ? "text-red-700"
                    : summary.currentDebt > 0
                      ? "text-amber-700"
                      : "text-emerald-700",
                )}
              >
                {money(summary.currentDebt)}
              </p>
              <p className="mt-1 text-xs text-neutral-500 tabular-nums">
                {summary.overdueDebt > 0
                  ? `Прострочено: ${money(summary.overdueDebt)}`
                  : summary.nextDueAt
                    ? `Сплатити до ${summary.nextDueAt.slice(0, 10)}`
                    : "Усе врегульовано"}
              </p>
            </div>
          </div>

          {/* Operator Settlement Details (if configured by Admin) */}
          {(app.settings.operatorLegalName || app.settings.operatorContactEmail) && (
            <div className="flex flex-col gap-3 rounded-3xl border border-emerald-200/70 bg-emerald-50/60 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3 text-sm text-neutral-800">
                <Building className="mt-0.5 size-5 shrink-0 text-[#0F4C45]" />
                <div>
                  <p className="font-semibold text-neutral-950">
                    Оператор платформи ROVVELA для сплати комісії
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-600">
                    {app.settings.operatorLegalName || "ROVVELA"}
                    {app.settings.operatorEdrpou ? ` · ЄДРПОУ/РНОКПП: ${app.settings.operatorEdrpou}` : ""}
                    {app.settings.operatorContactEmail
                      ? ` · Email: ${app.settings.operatorContactEmail}`
                      : ""}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    У призначенні платежу вказуйте ID бронювання — адміністратор підтвердить
                    зарахування.
                  </p>
                </div>
              </div>
              {myCommissions.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleExportCsv}
                  className="h-9 shrink-0 rounded-xl bg-white"
                >
                  <Download className="size-3.5" /> Експорт CSV
                </Button>
              )}
            </div>
          )}

          {/* Commission Accruals Table */}
          {myCommissions.length === 0 ? (
            <div className="glass-sheet rounded-3xl p-10 text-center">
              <Wallet className="mx-auto size-10 text-[#0F4C45]" />
              <h2 className="mt-4 font-display text-lg font-semibold text-neutral-950">
                Нарахувань комісії поки немає
              </h2>
              <p className="mt-1 text-sm text-neutral-600">
                Комісія нараховується лише після взаємного підтвердження завершеного проживання.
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
                    <th className="px-5 py-3.5 font-medium">Комісія / Залишок</th>
                    <th className="px-5 py-3.5 font-medium">Термін</th>
                    <th className="px-5 py-3.5 font-medium">Статус</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200/70 tabular-nums">
                  {myCommissions.map((c) => {
                    const listing = app.listings.find((l) => l.id === c.listingId);
                    const remaining = Math.max(0, c.commissionAmount - c.paidAmount);
                    return (
                      <tr key={c.id} className="hover:bg-neutral-50/70">
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-neutral-950">
                            {listing?.title ?? "Об'єкт"}
                          </p>
                          <p className="font-mono text-xs text-neutral-500">{c.bookingId}</p>
                        </td>
                        <td className="px-5 py-3.5">{money(c.bookingTotal)}</td>
                        <td className="px-5 py-3.5">{c.commissionPct}%</td>
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-neutral-950">
                            {money(c.commissionAmount)}
                          </p>
                          {remaining > 0 && c.status !== "waived" && (
                            <p className="text-xs text-amber-700">Залишок: {money(remaining)}</p>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-neutral-600">
                          {c.dueAt.slice(0, 10)}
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

          {/* Confirmed Payments History */}
          {myPayments.length > 0 && (
            <section className="space-y-3 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs">
              <h2 className="font-display text-base font-semibold text-neutral-950">
                Історія підтверджених оплат комісії ({myPayments.length})
              </h2>
              <div className="divide-y divide-neutral-200/70">
                {myPayments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <div>
                      <p className="font-medium text-neutral-950">
                        Бронювання <span className="font-mono text-xs">{p.bookingId}</span> ·
                        Референс <span className="font-mono text-xs">{p.reference}</span>
                      </p>
                      <p className="text-xs text-neutral-500">
                        Дата: {p.paymentDate}
                        {p.note ? ` · ${p.note}` : ""}
                      </p>
                    </div>
                    <p className="font-display font-bold text-emerald-700 tabular-nums">
                      {money(p.amount)}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Host Contact & Legal */}
          <form
            onSubmit={handleSaveHostProfile}
            className="space-y-4 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs"
          >
            <h2 className="font-display text-base font-semibold text-neutral-950">
              Контактні дані власника
            </h2>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-neutral-700">Ім&apos;я</span>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11 rounded-xl bg-white"
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-neutral-700">Телефон для гостей</span>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-11 rounded-xl bg-white"
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-neutral-700">Місто</span>
              <Input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-11 rounded-xl bg-white"
              />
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

          {/* Host Settlement Requisites + Support */}
          <div className="space-y-6">
            <form
              onSubmit={handleSavePayout}
              className="space-y-4 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs"
            >
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-neutral-950">
                <Landmark className="size-4 text-[#0F4C45]" /> Реквізити власника
              </h2>
              <div className="inline-flex rounded-xl border border-neutral-200 bg-neutral-50 p-1">
                {(["iban", "card"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPayoutMethod(m)}
                    className={cn(
                      "rounded-lg px-3.5 py-1.5 text-xs font-medium",
                      payoutMethod === m
                        ? "bg-neutral-950 text-white"
                        : "text-neutral-600 hover:text-neutral-950",
                    )}
                  >
                    {m === "iban" ? "IBAN (UA...)" : "Картка (16 цифр)"}
                  </button>
                ))}
              </div>
              <Input
                value={payoutRecipient}
                onChange={(e) => setPayoutRecipient(e.target.value)}
                placeholder="ПІБ або назва ФОП отримувача"
                className="h-11 rounded-xl bg-white"
              />
              <Input
                value={payoutDest}
                onChange={(e) => setPayoutDest(e.target.value)}
                placeholder={
                  payoutMethod === "iban"
                    ? "UA000000000000000000000000000"
                    : "5375 4112 0000 0000"
                }
                className="h-11 rounded-xl bg-white font-mono"
              />
              {payoutMethod === "iban" && (
                <Input
                  value={payoutOkpo}
                  onChange={(e) => setPayoutOkpo(e.target.value)}
                  placeholder="ЄДРПОУ / РНОКПП (8 або 10 цифр, необов'язково)"
                  className="h-11 rounded-xl bg-white font-mono"
                />
              )}
              <Button type="submit" variant="outline" className="h-10 rounded-xl bg-white">
                Зберегти реквізити
              </Button>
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
                rows={3}
                placeholder="Опишіть питання щодо бронювань, об'єкта або комісій…"
                className="rounded-xl bg-white"
              />
              <Button type="submit" className="h-10 rounded-xl bg-neutral-950 px-5 text-white">
                Надіслати звернення
              </Button>
            </form>
          </div>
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
