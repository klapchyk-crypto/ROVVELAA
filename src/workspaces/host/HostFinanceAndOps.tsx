import {
  Camera,
  Download,
  FileText,
  Flag,
  LifeBuoy,
  Percent,
  Plus,
  Receipt,
  Send,
  Star,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { uploadUserAvatar } from "@/lib/storage";
import { addDays, fmtDate, fmtDateTime, money, toISODate } from "@/modules/shared/format";
import {
  buildFinancialReportCsv,
  calcHostBalances,
  calcHostCommissionSummary,
  resolveEffectiveCommissionPct,
} from "@/modules/shared/pricing";
import {
  createTicket,
  currentUser,
  flagReview,
  isHostOfRecord,
  isOwnerOfListing,
  replyReview,
  replyUserTicket,
  requestHostPayout,
  saveHostPayoutSettings,
  updateProfile,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";
import type { LegalDocument } from "@/modules/shared/types";
import { NotificationCenter } from "../core/NotificationCenter";
import {
  AreaTrendChart,
  CategoryBarChart,
  CommissionStatusText,
  EmptyView,
  FieldRow,
  MetricStrip,
  PageTitle,
  SegmentedFilter,
  StatusText,
  Surface,
  TicketStatusText,
  UserAvatar,
  WorkspacePage,
  wsInput,
  wsSelect,
  wsTextarea,
} from "../core/ui";

/* ============================================================================
 * 11. ДОХОДИ — Host Revenue, Per-Listing Breakdown & Payout Requests
 * ==========================================================================*/
export function HostIncomePage() {
  const app = useApp();
  const me = currentUser(app);
  const [payoutAmount, setPayoutAmount] = useState("");
  const [payoutNote, setPayoutNote] = useState("");

  const myListings = useMemo(
    () => (me ? app.listings.filter((l) => isOwnerOfListing(l, me) && l.status !== "deleted") : []),
    [app.listings, me],
  );
  const myBookings = useMemo(
    () => (me ? app.bookings.filter((b) => isHostOfRecord(b, me) && !b.isTest) : []),
    [app.bookings, me],
  );
  const myPayouts = useMemo(
    () =>
      me
        ? app.payoutRequests
            .filter((p) => p.hostId === me.id || (me.uid && p.hostUid === me.uid))
            .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
        : [],
    [app.payoutRequests, me],
  );

  const balances = calcHostBalances(myBookings, app.payments, myPayouts);

  const perListing = useMemo(
    () =>
      myListings.map((l) => {
        const listBookings = myBookings.filter(
          (b) =>
            b.listingId === l.id &&
            ["confirmed", "checked_in", "awaiting_stay_confirmation", "completed"].includes(
              b.status,
            ),
        );
        const gross = listBookings.reduce((s, b) => s + b.total, 0);
        const commission = listBookings.reduce((s, b) => s + b.commission, 0);
        return {
          listing: l,
          count: listBookings.length,
          nights: listBookings.reduce((s, b) => s + b.nights, 0),
          gross,
          commission,
          net: gross - commission,
        };
      }),
    [myListings, myBookings],
  );

  const handleExportCsv = () => {
    const headers = [
      "ID бронювання",
      "Об'єкт",
      "Заїзд",
      "Виїзд",
      "Ночей",
      "Статус",
      "Сума",
      "Комісія ROVVELA",
      "Чистий дохід",
    ];
    const rows = myBookings.map((b) => {
      const listing = app.listings.find((l) => l.id === b.listingId);
      return [
        b.id,
        listing?.title ?? b.listingId,
        b.from,
        b.to,
        b.nights,
        b.status,
        b.total,
        b.commission,
        Math.max(0, b.total - b.commission),
      ];
    });
    const csv = buildFinancialReportCsv(headers, rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rovvela-host-income-${toISODate(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Фінансовий звіт CSV завантажено");
  };

  const handleRequestPayout = (e: React.FormEvent) => {
    e.preventDefault();
    const ps = me?.payoutSettings;
    if (!ps?.destination || !ps?.recipientName) {
      toast.error("Спочатку заповніть банківські реквізити у розділі «Налаштування»");
      return;
    }
    try {
      const trimmedNote = payoutNote.trim();
      requestHostPayout({
        amount: Number(payoutAmount),
        method: ps.method,
        destination: ps.destination,
        recipientName: ps.recipientName,
        ...(ps.okpo ? { okpo: ps.okpo } : {}),
        ...(trimmedNote ? { note: trimmedNote } : {}),
      });
      setPayoutAmount("");
      setPayoutNote("");
      toast.success("Заявку на виплату створено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося створити заявку");
    }
  };

  return (
    <WorkspacePage>
      <PageTitle
        title="Доходи"
        subtitle="Зведена фінансова звітність за об'єктами, чистий дохід після комісій ROVVELA та облік виплат."
        actions={
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="size-4" /> Експорт CSV
          </Button>
        }
      />

      <MetricStrip
        columns={4}
        items={[
          { label: "Валовий оборот", value: money(balances.grossTurnover) },
          { label: "Комісія платформи", value: money(balances.platformCommission) },
          {
            label: "Чистий дохід власника",
            value: money(balances.hostNetEarned),
            tone: "positive",
          },
          {
            label: "Доступно до виплати",
            value: money(balances.availableBalance),
            hint: `Виплачено: ${money(balances.paidOutTotal)}`,
          },
        ]}
      />

      <Surface title="Дохідність по кожному об'єкту" noPadding>
        {perListing.length === 0 ? (
          <EmptyView
            icon={Wallet}
            title="Даних про доходи ще немає"
            description="Додайте об'єкт і прийміть перше бронювання, щоб бачити фінансову статистику."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Об&apos;єкт</th>
                  <th className="px-4 py-3 text-right">Броней</th>
                  <th className="px-4 py-3 text-right">Ночей</th>
                  <th className="px-4 py-3 text-right">Валовий дохід</th>
                  <th className="px-4 py-3 text-right">Комісія</th>
                  <th className="px-5 py-3 text-right">Чистий дохід</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {perListing.map((row) => (
                  <tr key={row.listing.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{row.listing.title}</p>
                      <p className="text-xs text-slate-500">{row.listing.city}</p>
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums">{row.count}</td>
                    <td className="px-4 py-3.5 text-right tabular-nums">{row.nights}</td>
                    <td className="px-4 py-3.5 text-right tabular-nums">{money(row.gross)}</td>
                    <td className="px-4 py-3.5 text-right tabular-nums text-slate-500">
                      {money(row.commission)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-emerald-700">
                      {money(row.net)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Surface>

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <Surface title="Запит на виплату">
          <form onSubmit={handleRequestPayout} className="space-y-4">
            <p className="text-xs leading-relaxed text-slate-500">
              Доступний баланс до виведення:{" "}
              <strong className="text-slate-900 tabular-nums">
                {money(balances.availableBalance)}
              </strong>
              . Виплати обробляються банківським переказом на реквізити з налаштувань.
            </p>
            <FieldRow label="Сума виплати (UAH)">
              <input
                type="number"
                min={1}
                required
                value={payoutAmount}
                onChange={(e) => setPayoutAmount(e.target.value)}
                placeholder="Введіть суму"
                className={wsInput}
              />
            </FieldRow>
            <FieldRow label="Коментар (необов'язково)">
              <input
                value={payoutNote}
                onChange={(e) => setPayoutNote(e.target.value)}
                placeholder="Призначення або примітка"
                className={wsInput}
              />
            </FieldRow>
            <Button
              type="submit"
              disabled={balances.availableBalance <= 0}
              className="w-full bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
            >
              Створити заявку на виплату
            </Button>
          </form>
        </Surface>

        <Surface title="Історія заявок на виплати" noPadding>
          {myPayouts.length === 0 ? (
            <EmptyView
              icon={Receipt}
              title="Заявок на виплату ще немає"
              description="Усі створені та проведені виплати відображатимуться тут із референсом переказу."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Дата</th>
                    <th className="px-4 py-3">Реквізити</th>
                    <th className="px-4 py-3">Статус</th>
                    <th className="px-4 py-3">Референс</th>
                    <th className="px-5 py-3 text-right">Сума</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {myPayouts.map((p) => (
                    <tr key={p.id}>
                      <td className="px-5 py-3 text-xs tabular-nums text-slate-600">
                        {fmtDate(p.requestedAt)}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        {p.recipientName} · {p.destination.slice(-6)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusText
                          tone={
                            p.status === "paid"
                              ? "positive"
                              : p.status === "rejected"
                                ? "danger"
                                : "warning"
                          }
                          label={
                            p.status === "paid"
                              ? "Виплачено"
                              : p.status === "rejected"
                                ? "Відхилено"
                                : p.status === "approved"
                                  ? "Схвалено"
                                  : "Очікує"
                          }
                        />
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">
                        {p.transferRef || "—"}
                      </td>
                      <td className="px-5 py-3 text-right font-semibold tabular-nums">
                        {money(p.amount, p.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Surface>
      </div>
    </WorkspacePage>
  );
}

/* ============================================================================
 * 12. КОМІСІЇ ROVVELA — Accrued Commissions Ledger
 * ==========================================================================*/
export function HostCommissionsPage() {
  const app = useApp();
  const me = currentUser(app);
  const [statusFilter, setStatusFilter] = useState<"all" | "unpaid" | "overdue" | "paid">("all");

  const myBookings = useMemo(
    () => (me ? app.bookings.filter((b) => isHostOfRecord(b, me) && !b.isTest) : []),
    [app.bookings, me],
  );
  const myEntries = useMemo(
    () =>
      me
        ? (app.commissionEntries ?? [])
            .filter((c) => (c.hostId === me.id || (me.uid && c.hostUid === me.uid)) && !c.isTest)
            .sort((a, b) => b.accruedAt.localeCompare(a.accruedAt))
        : [],
    [app.commissionEntries, me],
  );

  const summary = calcHostCommissionSummary(myBookings, myEntries);
  const effectiveRate = me
    ? resolveEffectiveCommissionPct(app.settings, undefined, me)
    : app.settings.commissionPct;

  const visible = myEntries.filter((e) => {
    const remaining = Math.max(0, e.commissionAmount - e.paidAmount);
    if (statusFilter === "unpaid")
      return (
        ["unpaid", "partial", "accrued", "partially_paid", "adjusted"].includes(e.status) &&
        remaining > 0
      );
    if (statusFilter === "overdue") return e.status === "overdue";
    if (statusFilter === "paid") return ["paid", "waived"].includes(e.status) || remaining === 0;
    return true;
  });

  return (
    <WorkspacePage>
      <PageTitle
        title="Комісії ROVVELA"
        subtitle={`Комісія нараховується лише за фактично завершеними проживаннями. Ваша поточна ставка: ${effectiveRate}% (строк сплати: ${app.settings.commissionDueDays ?? 14} днів).`}
      />

      <MetricStrip
        columns={4}
        items={[
          { label: "Усього нараховано", value: money(summary.totalAccrued) },
          { label: "Сплачено", value: money(summary.totalPaid), tone: "positive" },
          {
            label: "Поточний баланс до сплати",
            value: money(summary.currentDebt),
            tone: summary.currentDebt > 0 ? "warning" : "default",
          },
          {
            label: "Прострочено",
            value: money(summary.overdueDebt),
            tone: summary.overdueDebt > 0 ? "danger" : "default",
          },
        ]}
      />

      <SegmentedFilter
        value={statusFilter}
        onChange={setStatusFilter}
        options={[
          { value: "all", label: "Усі нарахування", count: myEntries.length },
          {
            value: "unpaid",
            label: "До сплати",
            count: myEntries.filter(
              (e) =>
                ["unpaid", "partial", "accrued", "partially_paid", "adjusted"].includes(e.status) &&
                e.commissionAmount > e.paidAmount,
            ).length,
          },
          {
            value: "overdue",
            label: "Прострочені",
            count: myEntries.filter((e) => e.status === "overdue").length,
          },
          {
            value: "paid",
            label: "Сплачені",
            count: myEntries.filter((e) => ["paid", "waived"].includes(e.status)).length,
          },
        ]}
      />

      <Surface noPadding>
        {visible.length === 0 ? (
          <EmptyView
            icon={Percent}
            title="Нарахувань комісій немає"
            description="Комісія автоматично формується після завершення та підтвердження проживання гостя."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Об&apos;єкт / Бронювання</th>
                  <th className="px-4 py-3">Ставка</th>
                  <th className="px-4 py-3">Сплатити до</th>
                  <th className="px-4 py-3">Статус</th>
                  <th className="px-4 py-3 text-right">Нараховано</th>
                  <th className="px-5 py-3 text-right">Залишок</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((c) => {
                  const listing = app.listings.find((l) => l.id === c.listingId);
                  const remaining = Math.max(0, c.commissionAmount - c.paidAmount);
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {listing?.title ?? c.listingId}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          Бронь #{c.bookingId.slice(0, 8)} · від {fmtDate(c.accruedAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs tabular-nums text-slate-600">
                        {c.commissionPct}%
                      </td>
                      <td className="px-4 py-3.5 text-xs tabular-nums text-slate-600">
                        {fmtDate(c.dueAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <CommissionStatusText status={c.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums">
                        {money(c.commissionAmount, c.currency)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-slate-950">
                        {money(remaining, c.currency)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Surface>
    </WorkspacePage>
  );
}

/* ============================================================================
 * 13. ПЛАТЕЖІ КОМІСІЙ — Host Commission Payment Submissions & Ledger
 * ==========================================================================*/
export function HostCommissionPaymentsPage() {
  const app = useApp();
  const me = currentUser(app);
  const [entryId, setEntryId] = useState("");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");

  const unpaidEntries = useMemo(
    () =>
      me
        ? (app.commissionEntries ?? []).filter(
            (c) =>
              (c.hostId === me.id || (me.uid && c.hostUid === me.uid)) &&
              !c.isTest &&
              ["unpaid", "partial", "overdue", "accrued", "partially_paid", "adjusted"].includes(
                c.status,
              ) &&
              c.commissionAmount > c.paidAmount,
          )
        : [],
    [app.commissionEntries, me],
  );

  const myCommissionPayments = useMemo(
    () =>
      me
        ? (app.commissionPayments ?? [])
            .filter((p) => p.hostId === me.id || (me.uid && p.hostUid === me.uid))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [app.commissionPayments, me],
  );

  const handleSubmitTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reference.trim() || !amount.trim()) {
      toast.error("Вкажіть суму та номер квитанції / референс переказу");
      return;
    }
    try {
      createTicket(
        "host",
        `Підтвердження сплати комісії (${reference.trim()})`,
        `Нарахування: ${entryId || "загальний баланс"}\nСума: ${amount} UAH\nРеференс переказу: ${reference.trim()}\nКоментар: ${note.trim() || "—"}`,
      );
      setAmount("");
      setReference("");
      setNote("");
      toast.success("Дані переказу надіслано на звірку адміністратору ROVVELA");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося надіслати підтвердження");
    }
  };

  return (
    <WorkspacePage>
      <PageTitle
        title="Платежі комісій"
        subtitle="Переглядайте підтверджені оплати комісій ROVVELA та надсилайте референс банківського переказу на звірку."
      />

      <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
        <Surface title="Повідомити про переказ комісії">
          <form onSubmit={handleSubmitTransfer} className="space-y-4">
            <p className="text-xs leading-relaxed text-slate-600">
              Онлайн-списання комісій зараз вимкнено. Після банківського переказу вкажіть референс
              квитанції — адміністратор звірить оплату та оновить ваш баланс.
            </p>
            <FieldRow label="Нарахування комісії">
              <select
                value={entryId}
                onChange={(e) => setEntryId(e.target.value)}
                className={wsSelect}
              >
                <option value="">Загальний баланс заборгованості</option>
                {unpaidEntries.map((c) => (
                  <option key={c.id} value={c.id}>
                    #{c.bookingId.slice(0, 8)} — залишок{" "}
                    {money(Math.max(0, c.commissionAmount - c.paidAmount), c.currency)}
                  </option>
                ))}
              </select>
            </FieldRow>
            <FieldRow label="Сума переказу (UAH)">
              <input
                type="number"
                required
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Наприклад: 850"
                className={wsInput}
              />
            </FieldRow>
            <FieldRow label="Номер квитанції / референс банку">
              <input
                required
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="Наприклад: PB-2026-849201"
                className={wsInput}
              />
            </FieldRow>
            <FieldRow label="Примітка">
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Дата платежу або платник"
                className={wsInput}
              />
            </FieldRow>
            <Button type="submit" className="w-full bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
              <Send className="size-4" /> Надіслати на звірку
            </Button>
          </form>
        </Surface>

        <Surface title="Підтверджені платежі комісій" noPadding>
          {myCommissionPayments.length === 0 ? (
            <EmptyView
              icon={Receipt}
              title="Підтверджених платежів комісій поки немає"
              description="Після звірки вашого переказу адміністратором запис з'явиться в цьому реєстрі."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Дата платежу</th>
                    <th className="px-4 py-3">Бронювання</th>
                    <th className="px-4 py-3">Референс</th>
                    <th className="px-4 py-3">Примітка</th>
                    <th className="px-5 py-3 text-right">Сума</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {myCommissionPayments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-5 py-3 text-xs tabular-nums text-slate-600">
                        {fmtDate(p.paymentDate)}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">
                        #{p.bookingId.slice(0, 8)}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-medium text-slate-900">
                        {p.reference}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{p.note || "—"}</td>
                      <td className="px-5 py-3 text-right font-semibold tabular-nums text-emerald-700">
                        {money(p.amount, p.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Surface>
      </div>
    </WorkspacePage>
  );
}

/* ============================================================================
 * 14. АНАЛІТИКА — Host Performance Analytics & Charts
 * ==========================================================================*/
export function HostAnalyticsPage() {
  const app = useApp();
  const me = currentUser(app);
  const [days, setDays] = useState<"30" | "90" | "365">("90");

  const todayIso = toISODate(new Date());
  const cutoffIso = addDays(todayIso, -Number(days));

  const myListings = useMemo(
    () => (me ? app.listings.filter((l) => isOwnerOfListing(l, me) && l.status !== "deleted") : []),
    [app.listings, me],
  );
  const myBookings = useMemo(
    () =>
      me
        ? app.bookings.filter(
            (b) => isHostOfRecord(b, me) && !b.isTest && b.createdAt.slice(0, 10) >= cutoffIso,
          )
        : [],
    [app.bookings, me, cutoffIso],
  );

  const validBookings = myBookings.filter((b) =>
    ["confirmed", "checked_in", "awaiting_stay_confirmation", "completed"].includes(b.status),
  );
  const totalRevenue = validBookings.reduce((s, b) => s + b.total, 0);
  const totalNights = validBookings.reduce((s, b) => s + b.nights, 0);
  const adr = totalNights > 0 ? Math.round(totalRevenue / totalNights) : 0;
  const totalViews = myListings.reduce((s, l) => s + l.views, 0);
  const conversionPct =
    totalViews > 0 ? ((validBookings.length / totalViews) * 100).toFixed(1) : "0.0";
  const occupancyPct =
    myListings.length > 0
      ? Math.min(100, Math.round((totalNights / (myListings.length * Number(days))) * 100))
      : 0;

  const monthlyRevenue = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of validBookings) {
      const m = b.from.slice(0, 7);
      map.set(m, (map.get(m) ?? 0) + b.total);
    }
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([label, value]) => ({ label, value }));
  }, [validBookings]);

  const bookingsByListing = useMemo(
    () =>
      myListings.map((l) => ({
        label: l.title.length > 16 ? `${l.title.slice(0, 15)}…` : l.title,
        value: validBookings.filter((b) => b.listingId === l.id).length,
      })),
    [myListings, validBookings],
  );

  return (
    <WorkspacePage>
      <PageTitle
        title="Аналітика об'єктів"
        subtitle="Середній чек за ніч (ADR), заповнюваність, конверсія переглядів і порівняння об'єктів."
        actions={
          <SegmentedFilter
            value={days}
            onChange={setDays}
            options={[
              { value: "30", label: "30 днів" },
              { value: "90", label: "90 днів" },
              { value: "365", label: "365 днів" },
            ]}
          />
        }
      />

      <MetricStrip
        columns={4}
        items={[
          { label: "Оборот за період", value: money(totalRevenue), tone: "positive" },
          { label: "Середня ціна ночі (ADR)", value: money(adr), hint: `${totalNights} ночей` },
          {
            label: "Заповнюваність",
            value: `${occupancyPct}%`,
            hint: `${myListings.length} об'єктів`,
          },
          {
            label: "Конверсія переглядів",
            value: `${conversionPct}%`,
            hint: `${totalViews} переглядів`,
          },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Surface title="Виручка по місяцях">
          <AreaTrendChart data={monthlyRevenue} height={250} />
        </Surface>
        <Surface title="Бронювання за об'єктами">
          <CategoryBarChart data={bookingsByListing} height={250} />
        </Surface>
      </div>
    </WorkspacePage>
  );
}

/* ============================================================================
 * 15. ДОКУМЕНТИ — Host Legal Documents & Consent History
 * ==========================================================================*/
export function HostDocumentsPage() {
  const app = useApp();
  const me = currentUser(app);
  const [selectedDoc, setSelectedDoc] = useState<LegalDocument | null>(null);

  const hostDocs = app.legalDocs.filter(
    (d) => d.audience === "host" || d.audience === "all" || d.category === "finance",
  );
  const myConsents = (app.legalConsents ?? []).filter(
    (c) => me && (c.userId === me.id || (me.uid && c.userUid === me.uid)),
  );

  return (
    <WorkspacePage>
      <PageTitle
        title="Документи та угоди"
        subtitle="Актуальні правила співпраці власників із ROVVELA, умови комісій та історія ваших прийнятих згод."
      />

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Surface title="Правові документи ROVVELA" noPadding>
          <div className="divide-y divide-slate-100">
            {hostDocs.map((doc) => (
              <div
                key={doc.slug}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50/60"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-950">{doc.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Версія v{doc.version} · Оновлено {fmtDate(doc.updatedAt)}
                  </p>
                  <p className="mt-1 line-clamp-1 text-xs text-slate-600">{doc.summary}</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => setSelectedDoc(doc)}>
                  <FileText className="size-3.5" /> Читати
                </Button>
              </div>
            ))}
          </div>
        </Surface>

        <Surface title="Зафіксовані згоди" noPadding>
          {myConsents.length === 0 ? (
            <EmptyView
              icon={FileText}
              title="Записів згод поки немає"
              description="Усі прийняті версії оферти та угоди власника фіксуються тут автоматично."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {myConsents.map((c) => (
                <div key={c.id} className="px-5 py-3.5 text-sm">
                  <p className="font-medium text-slate-900">{c.documentTitle}</p>
                  <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                    Версія v{c.documentVersion} · {fmtDateTime(c.acceptedAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Surface>
      </div>

      <Dialog open={Boolean(selectedDoc)} onOpenChange={(o) => !o && setSelectedDoc(null)}>
        <DialogContent className="max-h-[82vh] max-w-2xl overflow-y-auto">
          <DialogTitle>{selectedDoc?.title}</DialogTitle>
          <DialogDescription>
            {selectedDoc
              ? `Версія v${selectedDoc.version} · Оновлено ${fmtDate(selectedDoc.updatedAt)}`
              : ""}
          </DialogDescription>
          {selectedDoc && (
            <div className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {selectedDoc.content}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </WorkspacePage>
  );
}

/* ============================================================================
 * 16. НАЛАШТУВАННЯ — Host Profile, Requisites & Notifications
 * ==========================================================================*/
export function HostSettingsPage() {
  const app = useApp();
  const session = useAuthSession();
  const me = currentUser(app);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(me?.name ?? "");
  const [phone, setPhone] = useState(me?.phone ?? "");
  const [city, setCity] = useState(me?.city ?? "");
  const [about, setAbout] = useState(me?.about ?? "");
  const [uploading, setUploading] = useState(false);

  const [method, setMethod] = useState<"iban" | "card">(me?.payoutSettings?.method ?? "iban");
  const [destination, setDestination] = useState(me?.payoutSettings?.destination ?? "");
  const [recipientName, setRecipientName] = useState(
    me?.payoutSettings?.recipientName ?? me?.name ?? "",
  );
  const [okpo, setOkpo] = useState(me?.payoutSettings?.okpo ?? "");

  useEffect(() => {
    if (!me) return;
    setName(me.name);
    setPhone(me.phone);
    setCity(me.city);
    setAbout(me.about);
    if (me.payoutSettings) {
      setMethod(me.payoutSettings.method);
      setDestination(me.payoutSettings.destination);
      setRecipientName(me.payoutSettings.recipientName);
      setOkpo(me.payoutSettings.okpo ?? "");
    }
  }, [me?.id]);

  const prefs = me?.notificationPrefs ?? {
    newBookings: true,
    bookingChanges: true,
    checkInReminders: true,
    messages: true,
  };

  const togglePref = (key: keyof typeof prefs) => {
    if (!me) return;
    updateProfile(me.id, {
      notificationPrefs: { ...prefs, [key]: !prefs[key] },
    });
    toast.success("Налаштування сповіщень збережено");
  };

  return (
    <WorkspacePage>
      <PageTitle
        title="Налаштування кабінету власника"
        subtitle="Профіль власника, банківські реквізити для розрахунків та параметри сповіщень."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Surface title="Профіль власника">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!me) return;
              updateProfile(me.id, {
                name: name.trim(),
                phone: phone.trim(),
                city: city.trim(),
                about: about.trim(),
              });
              toast.success("Профіль власника оновлено");
            }}
            className="space-y-4"
          >
            <div className="flex items-center gap-4">
              <UserAvatar name={me?.name ?? "H"} avatarUrl={me?.avatarUrl} size="lg" />
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file || !me) return;
                    setUploading(true);
                    try {
                      const { url } = await uploadUserAvatar(file);
                      updateProfile(me.id, { avatarUrl: url });
                      toast.success("Аватар оновлено");
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : "Помилка завантаження");
                    } finally {
                      setUploading(false);
                      e.target.value = "";
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                >
                  <Camera className="size-3.5" /> {uploading ? "Завантаження…" : "Оновити фото"}
                </Button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FieldRow label="Ім'я або назва компанії">
                <input value={name} onChange={(e) => setName(e.target.value)} className={wsInput} />
              </FieldRow>
              <FieldRow label="Контактний телефон">
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={wsInput}
                />
              </FieldRow>
            </div>
            <FieldRow label="Місто">
              <input value={city} onChange={(e) => setCity(e.target.value)} className={wsInput} />
            </FieldRow>
            <FieldRow label="Про вас як власника">
              <textarea
                rows={3}
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                className={wsTextarea}
              />
            </FieldRow>
            <Button type="submit" className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
              Зберегти профіль
            </Button>
          </form>
        </Surface>

        <div className="space-y-6">
          <Surface title="Реквізити виплат">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                try {
                  const trimmedOkpo = okpo.trim();
                  saveHostPayoutSettings({
                    method,
                    destination: destination.trim(),
                    recipientName: recipientName.trim(),
                    ...(trimmedOkpo ? { okpo: trimmedOkpo } : {}),
                  });
                  toast.success("Реквізити виплат збережено");
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Некоректні реквізити");
                }
              }}
              className="space-y-4"
            >
              <FieldRow label="Спосіб отримання">
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value as "iban" | "card")}
                  className={wsSelect}
                >
                  <option value="iban">IBAN (UA…)</option>
                  <option value="card">Банківська картка (16 цифр)</option>
                </select>
              </FieldRow>
              <FieldRow label={method === "iban" ? "Рахунок IBAN" : "Номер картки"}>
                <input
                  required
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder={
                    method === "iban" ? "UA213223130000026007233566001" : "4149 4999 0000 0000"
                  }
                  className={wsInput}
                />
              </FieldRow>
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldRow label="Отримувач (ПІБ / ФОП)">
                  <input
                    required
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    className={wsInput}
                  />
                </FieldRow>
                <FieldRow label="РНОКПП / ЄДРПОУ">
                  <input
                    value={okpo}
                    onChange={(e) => setOkpo(e.target.value)}
                    className={wsInput}
                  />
                </FieldRow>
              </div>
              <Button type="submit" className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
                Зберегти реквізити
              </Button>
            </form>
          </Surface>

          <Surface title="Параметри сповіщень">
            <div className="space-y-3 text-sm">
              {(
                [
                  ["newBookings", "Нові бронювання та запити"],
                  ["bookingChanges", "Зміни статусів та скасування"],
                  ["checkInReminders", "Нагадування про заїзди гостей"],
                  ["messages", "Нові повідомлення у чаті"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex cursor-pointer items-center justify-between gap-3">
                  <span className="text-slate-700">{label}</span>
                  <input
                    type="checkbox"
                    checked={prefs[key]}
                    onChange={() => togglePref(key)}
                    className="size-4 rounded border-slate-300 accent-[#0F4C45]"
                  />
                </label>
              ))}
            </div>
          </Surface>
        </div>
      </div>
    </WorkspacePage>
  );
}

/* ============================================================================
 * SUPPORTING HOST TOOLS: Notifications, Reviews, Support
 * ==========================================================================*/
export function HostNotificationsPage() {
  return (
    <NotificationCenter
      role="host"
      title="Сповіщення власника"
      subtitle="Нові заявки, підтвердження проживання, статуси модерації та нагадування про комісії."
    />
  );
}

export function HostReviewsPage() {
  const app = useApp();
  const me = currentUser(app);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const myListingIds = useMemo(
    () => new Set(me ? app.listings.filter((l) => isOwnerOfListing(l, me)).map((l) => l.id) : []),
    [app.listings, me],
  );
  const reviews = app.reviews
    .filter((r) => myListingIds.has(r.listingId))
    .sort((a, b) => b.at.localeCompare(a.at));

  return (
    <WorkspacePage>
      <PageTitle
        title="Відгуки гостей"
        subtitle="Відповідайте на відгуки та повідомляйте модерацію у разі порушень правил."
      />
      <Surface noPadding>
        {reviews.length === 0 ? (
          <EmptyView
            icon={Star}
            title="Відгуків ще немає"
            description="Після завершених поїздок гості зможуть залишити оцінку та відгук."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {reviews.map((r) => {
              const listing = app.listings.find((l) => l.id === r.listingId);
              const author = app.users.find((u) => u.id === r.authorId);
              return (
                <div key={r.id} className="space-y-3 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      <strong className="text-slate-950">{author?.name ?? "Гість"}</strong> ·{" "}
                      {listing?.title ?? r.listingId}
                    </span>
                    <span className="tabular-nums font-semibold text-slate-900">
                      Оцінка {r.rating}/5 · {fmtDate(r.at)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700">{r.text}</p>
                  {r.reply ? (
                    <p className="rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                      <strong className="text-slate-900">Ваша відповідь:</strong> {r.reply}
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <input
                        value={replyDrafts[r.id] ?? ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))
                        }
                        placeholder="Напишіть публічну відповідь…"
                        className={`${wsInput} flex-1`}
                      />
                      <Button
                        size="sm"
                        className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                        onClick={() => {
                          const text = (replyDrafts[r.id] ?? "").trim();
                          if (!text) return;
                          replyReview(r.id, text);
                          setReplyDrafts((prev) => ({ ...prev, [r.id]: "" }));
                          toast.success("Відповідь опубліковано");
                        }}
                      >
                        Відповісти
                      </Button>
                      {r.status === "published" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            flagReview(r.id, "Скарга власника на зміст відгуку");
                            toast.success("Скаргу передано модераторам");
                          }}
                        >
                          <Flag className="size-3.5" /> Поскаржитися
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Surface>
    </WorkspacePage>
  );
}

export function HostSupportPage() {
  const app = useApp();
  const me = currentUser(app);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [replies, setReplies] = useState<Record<string, string>>({});

  const tickets = useMemo(
    () =>
      me
        ? app.tickets
            .filter(
              (t) => t.from === "host" && (t.userId === me.id || (me.uid && t.userUid === me.uid)),
            )
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        : [],
    [app.tickets, me],
  );

  return (
    <WorkspacePage>
      <PageTitle
        title="Підтримка власників"
        subtitle="Питання щодо модерації, комісій, спірних бронювань та налаштувань об'єктів."
      />
      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <Surface title="Створити звернення">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!subject.trim() || !message.trim()) return;
              createTicket("host", subject.trim(), message.trim());
              setSubject("");
              setMessage("");
              toast.success("Звернення надіслано");
            }}
            className="space-y-4"
          >
            <FieldRow label="Тема">
              <input
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Наприклад: Звірка комісії або модерація"
                className={wsInput}
              />
            </FieldRow>
            <FieldRow label="Повідомлення">
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className={wsTextarea}
              />
            </FieldRow>
            <Button type="submit" className="w-full bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
              <Plus className="size-4" /> Надіслати
            </Button>
          </form>
        </Surface>

        <Surface title="Історія звернень" noPadding>
          {tickets.length === 0 ? (
            <EmptyView
              icon={LifeBuoy}
              title="Звернень ще немає"
              description="Створіть тікет ліворуч — команда підтримки ROVVELA допоможе."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {tickets.map((t) => (
                <div key={t.id} className="space-y-3 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-950">{t.subject}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        #{t.id.slice(0, 8)} · {fmtDateTime(t.updatedAt)}
                      </p>
                    </div>
                    <TicketStatusText status={t.status} />
                  </div>
                  <div className="space-y-2 rounded-lg bg-slate-50 p-3.5 text-sm">
                    {t.messages.map((m, i) => (
                      <div key={`${m.at}-${i}`}>
                        <p className="text-[11px] font-semibold text-slate-500">
                          {m.from === "support" ? "Підтримка ROVVELA" : "Ви"} · {fmtDateTime(m.at)}
                        </p>
                        <p className="text-slate-800">{m.text}</p>
                      </div>
                    ))}
                  </div>
                  {t.status !== "resolved" && (
                    <div className="flex gap-2">
                      <input
                        value={replies[t.id] ?? ""}
                        onChange={(e) =>
                          setReplies((prev) => ({ ...prev, [t.id]: e.target.value }))
                        }
                        placeholder="Відповісти…"
                        className={wsInput}
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const txt = (replies[t.id] ?? "").trim();
                          if (!txt) return;
                          replyUserTicket(t.id, txt);
                          setReplies((prev) => ({ ...prev, [t.id]: "" }));
                        }}
                      >
                        Надіслати
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Surface>
      </div>
    </WorkspacePage>
  );
}
