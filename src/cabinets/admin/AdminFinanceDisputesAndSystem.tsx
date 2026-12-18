import { Link } from "@tanstack/react-router";
import {
  CheckCircle2,
  Download,
  Edit3,
  Percent,
  RefreshCw,
  ScrollText,
  ShieldAlert,
  Star,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { NotificationsView } from "@/cabinets/shared/NotificationsView";
import {
  CabinetHeader,
  CommissionStatusLabel,
  EmptyState,
  Field,
  FilterTabs,
  KpiRow,
  Panel,
  SearchBox,
  StatusLabel,
  fieldInputClass,
  fieldSelectClass,
  fieldTextareaClass,
} from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { CATEGORIES } from "@/modules/shared/catalog";
import { fmtDate, money, toISODate } from "@/modules/shared/format";
import {
  buildFinancialReportCsv,
  calcControlCommissionMetrics,
} from "@/modules/shared/pricing";
import {
  addCity,
  addRegion,
  adjustCommissionEntry,
  moderateReview,
  processPayoutRequest,
  recordCommissionPayment,
  removeCity,
  replyTicket,
  resolveBookingDispute,
  runStayAndCommissionAutomation,
  setTicketStatus,
  toggleCategory,
  toggleRegion,
  updateLegalDocument,
  updateSettings,
  useApp,
} from "@/modules/shared/store";
import type { CategoryId, CommissionEntry, LegalDocSlug } from "@/modules/shared/types";

type CommSectionTab = "ledger" | "rates" | "reports";
type CommFilter = "all" | "open" | "overdue" | "paid";

export function AdminCommissionsPage({
  initialSection = "ledger",
}: {
  initialSection?: CommSectionTab;
}) {
  const app = useApp();
  const [section, setSection] = useState<CommSectionTab>(initialSection);
  const [filter, setFilter] = useState<CommFilter>("all");
  const [query, setQuery] = useState("");
  const [transferRefs, setTransferRefs] = useState<Record<string, string>>({});

  // Synchronized global commission rate editor (single source of truth: app.settings.commissionPct)
  const [globalRateInput, setGlobalRateInput] = useState(String(app.settings.commissionPct));
  const [globalRateReason, setGlobalRateReason] = useState("");
  const [catRateDrafts, setCatRateDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    setGlobalRateInput(String(app.settings.commissionPct));
  }, [app.settings.commissionPct]);

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const c of CATEGORIES) {
      const val = app.settings.categoryCommissions?.[c.id];
      next[c.id] = typeof val === "number" ? String(val) : "";
    }
    setCatRateDrafts(next);
  }, [app.settings.categoryCommissions]);

  const [payTarget, setPayTarget] = useState<CommissionEntry | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(() => toISODate(new Date()));
  const [payRef, setPayRef] = useState("");
  const [payNote, setPayNote] = useState("");

  const [adjTarget, setAdjTarget] = useState<CommissionEntry | null>(null);
  const [adjAmount, setAdjAmount] = useState("");
  const [adjReason, setAdjReason] = useState("");

  const entries = useMemo(
    () =>
      (app.commissionEntries ?? [])
        .filter((e) => !e.isTest)
        .sort((a, b) => b.accruedAt.localeCompare(a.accruedAt)),
    [app.commissionEntries],
  );

  const metrics = useMemo(
    () =>
      calcControlCommissionMetrics(
        app.bookings.filter((b) => !b.isTest),
        entries,
        app.commissionPayments ?? [],
      ),
    [app.bookings, entries, app.commissionPayments],
  );

  const usersById = useMemo(
    () =>
      new Map(
        app.users.flatMap((u) => [[u.id, u] as const, ...(u.uid ? [[u.uid, u] as const] : [])]),
      ),
    [app.users],
  );
  const listingsById = useMemo(() => new Map(app.listings.map((l) => [l.id, l])), [app.listings]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      const rem = Math.max(0, e.commissionAmount - e.paidAmount);
      if (filter === "open" && !(e.status !== "paid" && e.status !== "waived" && rem > 0)) return false;
      if (filter === "overdue" && !(e.status === "overdue" && rem > 0)) return false;
      if (filter === "paid" && e.status !== "paid" && e.status !== "waived") return false;
      if (q) {
        const host = usersById.get(e.hostId) ?? (e.hostUid ? usersById.get(e.hostUid) : undefined);
        const listing = listingsById.get(e.listingId);
        const hay = `${host?.name ?? ""} ${host?.email ?? ""} ${listing?.title ?? ""} ${e.bookingId}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [entries, filter, query, usersById, listingsById]);

  const exportCsv = () => {
    const csv = buildFinancialReportCsv(
      ["ID", "Бронювання", "Власник", "Сума проживання", "Ставка %", "Комісія", "Сплачено", "Статус", "Термін"],
      entries.map((e) => {
        const host = usersById.get(e.hostId) ?? (e.hostUid ? usersById.get(e.hostUid) : undefined);
        return [
          e.id,
          e.bookingId,
          host?.name ?? e.hostId,
          e.bookingTotal,
          e.commissionPct,
          e.commissionAmount,
          e.paidAmount,
          e.status,
          e.dueAt,
        ];
      }),
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rovvela-finance-${toISODate(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Фінансовий звіт CSV завантажено");
  };

  const hostsWithOverrides = useMemo(
    () => app.users.filter((u) => typeof u.commissionOverridePct === "number"),
    [app.users],
  );
  const listingsWithOverrides = useMemo(
    () => app.listings.filter((l) => !l.isDemo && typeof l.commissionOverridePct === "number"),
    [app.listings],
  );

  return (
    <div className="space-y-6">
      <CabinetHeader
        title={`Фінанси та комісії (${app.settings.commissionPct}%)`}
        subtitle="Єдиний центр управління ставками комісії, реєстром нарахувань після підтверджених проживань, надходженнями та звітністю."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={exportCsv}>
              <Download className="size-3.5" /> Експорт CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                try {
                  const res = runStayAndCommissionAutomation();
                  toast.success(
                    `Перевірку виконано: прострочено ${res.markedOverdue}, запитів підтвердження ${res.stayConfirmationRequested}`,
                  );
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Помилка");
                }
              }}
            >
              <RefreshCw className="size-3.5" /> Перевірити терміни
            </Button>
          </div>
        }
      />

      <KpiRow
        items={[
          {
            label: "Завершені проживання (GMV)",
            value: money(metrics.completedStaysTurnover, "UAH"),
            note: `Глобальна ставка: ${app.settings.commissionPct}%`,
          },
          {
            label: "Нараховано комісії",
            value: money(metrics.totalAccrued, "UAH"),
            note: `Отримано: ${money(metrics.totalReceived, "UAH")}`,
            tone: "positive",
          },
          {
            label: "Заборгованість власників",
            value: money(metrics.totalDebt, "UAH"),
            note: `Власників із боргом: ${metrics.hostsWithDebtCount}`,
            tone: metrics.totalDebt > 0 ? "warning" : "default",
          },
          {
            label: "Прострочена сума",
            value: money(metrics.totalOverdue, "UAH"),
            note: `Записів: ${metrics.overdueEntriesCount}`,
            tone: metrics.totalOverdue > 0 ? "danger" : "default",
          },
        ]}
      />

      <FilterTabs<CommSectionTab>
        value={section}
        onChange={setSection}
        options={[
          { value: "ledger", label: "Реєстр нарахувань", count: entries.length },
          { value: "rates", label: "Ставки та правила" },
          {
            value: "reports",
            label: "Надходження та звіти",
            count: (app.commissionPayments ?? []).length,
          },
        ]}
      />

      {section === "ledger" && (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <FilterTabs<CommFilter>
              value={filter}
              onChange={setFilter}
              options={[
                { value: "all", label: "Усі", count: entries.length },
                {
                  value: "open",
                  label: "До сплати",
                  count: entries.filter(
                    (e) =>
                      e.status !== "paid" &&
                      e.status !== "waived" &&
                      e.commissionAmount - e.paidAmount > 0,
                  ).length,
                },
                {
                  value: "overdue",
                  label: "Прострочені",
                  count: entries.filter(
                    (e) => e.status === "overdue" && e.commissionAmount - e.paidAmount > 0,
                  ).length,
                },
                {
                  value: "paid",
                  label: "Оплачені",
                  count: entries.filter((e) => e.status === "paid" || e.status === "waived").length,
                },
              ]}
            />
            <SearchBox
              value={query}
              onChange={setQuery}
              placeholder="Власник, об'єкт або бронювання…"
              className="sm:w-64"
            />
          </div>

          <Panel noPadding>
            {filtered.length === 0 ? (
              <EmptyState
                icon={Percent}
                title="Нарахувань комісії поки немає"
                description={`Комісія (${app.settings.commissionPct}% або індивідуальна ставка) нараховується автоматично після двостороннього підтвердження проживання.`}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-sm">
                  <thead className="border-b border-neutral-200 bg-neutral-50/80 text-xs font-medium text-neutral-500">
                    <tr>
                      <th className="px-5 py-3">Власник і об'єкт</th>
                      <th className="px-4 py-3 text-right">Комісія</th>
                      <th className="px-4 py-3 text-right">Сплачено</th>
                      <th className="px-4 py-3 text-right">Залишок</th>
                      <th className="px-4 py-3">Термін</th>
                      <th className="px-4 py-3">Статус</th>
                      <th className="px-5 py-3 text-right">Дії</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {filtered.map((e) => {
                      const host =
                        usersById.get(e.hostId) ??
                        (e.hostUid ? usersById.get(e.hostUid) : undefined);
                      const listing = listingsById.get(e.listingId);
                      const remaining = Math.max(0, e.commissionAmount - e.paidAmount);
                      return (
                        <tr key={e.id} className="hover:bg-neutral-50/60">
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-neutral-950">
                              {host?.name ?? e.hostId}
                            </p>
                            <p className="text-xs text-neutral-500">
                              {listing?.title ?? "Об'єкт"} · #{e.bookingId.slice(0, 8)} ({e.commissionPct}%)
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-right font-semibold tabular-nums">
                            {money(e.commissionAmount, e.currency)}
                          </td>
                          <td className="px-4 py-3.5 text-right text-emerald-700 tabular-nums">
                            {money(e.paidAmount, e.currency)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-semibold tabular-nums">
                            {money(remaining, e.currency)}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-neutral-600 tabular-nums">
                            до {fmtDate(e.dueAt)}
                          </td>
                          <td className="px-4 py-3.5">
                            <CommissionStatusLabel status={e.status} />
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="inline-flex gap-1.5">
                              {remaining > 0 && e.status !== "waived" && (
                                <Button
                                  size="sm"
                                  className="bg-slate-900 text-white hover:bg-slate-800"
                                  onClick={() => {
                                    setPayTarget(e);
                                    setPayAmount(String(remaining));
                                    setPayRef("");
                                    setPayNote("");
                                  }}
                                >
                                  Зарахувати оплату
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="outline"
                                title="Скоригувати суму комісії"
                                onClick={() => {
                                  setAdjTarget(e);
                                  setAdjAmount(String(e.commissionAmount));
                                  setAdjReason("");
                                }}
                              >
                                <Edit3 className="size-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      )}

      {section === "rates" && (
        <div className="space-y-6">
          <Panel
            title="Глобальна ставка комісії платформи"
            description="Єдине джерело стандартної комісії ROVVELA. Зміна застосовується лише до майбутніх бронювань і синхронізується з розділом «Налаштування»."
          >
            <div className="flex flex-wrap items-end gap-4">
              <div className="w-44">
                <Field label="Ставка платформи (%)">
                  <input
                    type="number"
                    min={0}
                    max={50}
                    step={0.5}
                    value={globalRateInput}
                    onChange={(e) => setGlobalRateInput(e.target.value)}
                    className={fieldInputClass}
                  />
                </Field>
              </div>
              <div className="min-w-[220px] flex-1">
                <Field label="Підстава зміни (для журналу ставок)">
                  <input
                    value={globalRateReason}
                    onChange={(e) => setGlobalRateReason(e.target.value)}
                    placeholder="Наприклад: оновлення тарифної політики"
                    className={fieldInputClass}
                  />
                </Field>
              </div>
              <Button
                className="bg-slate-900 text-white hover:bg-slate-800"
                onClick={() => {
                  try {
                    const pct = Number(globalRateInput);
                    updateSettings(
                      { commissionPct: pct },
                      globalRateReason.trim() ||
                        `Оновлено глобальну ставку комісії до ${pct}%`,
                    );
                    setGlobalRateReason("");
                    toast.success(`Глобальну комісію оновлено: ${pct}%`);
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Помилка");
                  }
                }}
              >
                Застосувати ставку
              </Button>
            </div>
            <p className="mt-3 text-xs text-neutral-500">
              Чинна ставка зараз: <strong className="text-neutral-900">{app.settings.commissionPct}%</strong>.
              Пріоритет розрахунку: індивідуальна ставка об'єкта → ставка власника → ставка категорії → глобальна ставка ({app.settings.commissionPct}%).
            </p>
          </Panel>

          <Panel
            title="Ставки за категоріями"
            description="Залиште поле порожнім, щоб категорія автоматично використовувала глобальну ставку платформи."
            noPadding
          >
            <div className="divide-y divide-neutral-100">
              {CATEGORIES.map((c) => {
                const currentOverride = app.settings.categoryCommissions?.[c.id];
                const effective = typeof currentOverride === "number" ? currentOverride : app.settings.commissionPct;
                return (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-neutral-950">{c.label}</p>
                      <p className="text-xs text-neutral-500">
                        Діюча ставка: {effective}%{" "}
                        {typeof currentOverride === "number" ? "(перевизначено)" : "(глобальна)"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        max={50}
                        step={0.5}
                        value={catRateDrafts[c.id] ?? ""}
                        onChange={(e) =>
                          setCatRateDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                        }
                        placeholder={`${app.settings.commissionPct}%`}
                        className="h-9 w-24 rounded-lg border border-neutral-200 px-2.5 text-sm tabular-nums"
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          try {
                            const raw = (catRateDrafts[c.id] ?? "").trim();
                            const nextMap: Partial<Record<CategoryId, number>> = {
                              ...(app.settings.categoryCommissions ?? {}),
                            };
                            if (raw === "") {
                              delete nextMap[c.id];
                            } else {
                              const num = Number(raw);
                              if (!Number.isFinite(num) || num < 0 || num > 50) {
                                toast.error("Ставка категорії повинна бути від 0% до 50%");
                                return;
                              }
                              nextMap[c.id] = Math.round(num * 100) / 100;
                            }
                            updateSettings(
                              { categoryCommissions: nextMap },
                              `Оновлено комісію категорії «${c.label}»`,
                            );
                            toast.success(`Ставку для категорії «${c.label}» збережено`);
                          } catch (err) {
                            toast.error(err instanceof Error ? err.message : "Помилка");
                          }
                        }}
                      >
                        Зберегти
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>

          <div className="grid gap-6 md:grid-cols-2">
            <Panel
              title="Індивідуальні ставки власників"
              action={
                <Link to="/control/hosts" className="text-xs font-semibold text-slate-700 hover:underline">
                  Керувати власниками
                </Link>
              }
            >
              {hostsWithOverrides.length === 0 ? (
                <p className="text-xs text-neutral-500">
                  Усі власники працюють за стандартною ставкою ({app.settings.commissionPct}%).
                </p>
              ) : (
                <div className="divide-y divide-neutral-100 text-xs">
                  {hostsWithOverrides.map((h) => (
                    <div key={h.id} className="flex items-center justify-between py-2">
                      <span className="font-medium text-neutral-900">{h.name}</span>
                      <span className="font-semibold tabular-nums">{h.commissionOverridePct}%</span>
                    </div>
                  ))}
                </div>
              )}
            </Panel>

            <Panel
              title="Індивідуальні ставки об'єктів"
              action={
                <Link to="/control/listings" className="text-xs font-semibold text-slate-700 hover:underline">
                  Керувати об'єктами
                </Link>
              }
            >
              {listingsWithOverrides.length === 0 ? (
                <p className="text-xs text-neutral-500">
                  Окремих перевизначень на рівні об'єктів поки немає.
                </p>
              ) : (
                <div className="divide-y divide-neutral-100 text-xs">
                  {listingsWithOverrides.map((l) => (
                    <div key={l.id} className="flex items-center justify-between py-2">
                      <span className="truncate font-medium text-neutral-900">{l.title}</span>
                      <span className="font-semibold tabular-nums">{l.commissionOverridePct}%</span>
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          </div>

          <Panel title="Історія змін ставок комісії" noPadding>
            {(app.commissionRateHistory ?? []).length === 0 ? (
              <EmptyState icon={Percent} title="Історія змін ставок порожня" />
            ) : (
              <div className="divide-y divide-neutral-100 text-xs">
                {(app.commissionRateHistory ?? []).slice(0, 20).map((h) => (
                  <div
                    key={h.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-5 py-3"
                  >
                    <div>
                      <span className="font-semibold text-neutral-950">{h.targetLabel}</span> ·{" "}
                      <span>
                        {h.oldPct ?? h.previousPct ?? "—"}% →{" "}
                        {h.newPct != null ? `${h.newPct}%` : "стандарт"}
                      </span>
                      {h.reason && <span className="text-neutral-500"> · {h.reason}</span>}
                    </div>
                    <span className="text-neutral-500 tabular-nums">
                      {h.changedBy} · {fmtDate(h.changedAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>
      )}

      {section === "reports" && (
        <div className="space-y-6">
          <Panel title="Підтверджені надходження комісії" noPadding>
            {(app.commissionPayments ?? []).length === 0 ? (
              <EmptyState icon={Wallet} title="Надходжень поки немає" />
            ) : (
              <div className="divide-y divide-neutral-100">
                {(app.commissionPayments ?? []).map((p) => (
                  <div key={p.id} className="flex items-center justify-between px-5 py-3.5 text-sm">
                    <div>
                      <p className="font-semibold text-neutral-950">{p.reference}</p>
                      <p className="text-xs text-neutral-500">
                        Бронювання #{p.bookingId.slice(0, 8)} · {fmtDate(p.paymentDate)} ·{" "}
                        {p.confirmedBy}
                      </p>
                    </div>
                    <p className="font-semibold text-emerald-700 tabular-nums">
                      +{money(p.amount, p.currency)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          {app.payoutRequests.length > 0 && (
            <Panel title="Запити на виплату (архів онлайн-моделі)" noPadding>
              <div className="divide-y divide-neutral-100">
                {app.payoutRequests.map((req) => (
                  <div
                    key={req.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-neutral-950">
                        {req.hostName} · {money(req.amount, req.currency)}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {req.method.toUpperCase()} {req.destination} · {req.status}
                      </p>
                    </div>
                    {req.status === "requested" && (
                      <div className="flex items-center gap-2">
                        <input
                          value={transferRefs[req.id] ?? ""}
                          onChange={(e) =>
                            setTransferRefs((prev) => ({ ...prev, [req.id]: e.target.value }))
                          }
                          placeholder="Номер переказу…"
                          className="h-9 rounded-lg border border-neutral-200 px-2.5 text-xs"
                        />
                        <Button
                          size="sm"
                          onClick={() => {
                            try {
                              processPayoutRequest(req.id, "paid", {
                                transferRef: transferRefs[req.id] ?? "",
                              });
                              toast.success("Виплату підтверджено");
                            } catch (err) {
                              toast.error(err instanceof Error ? err.message : "Помилка");
                            }
                          }}
                        >
                          Виплачено
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Panel>
          )}
        </div>
      )}

      {/* Record payment dialog */}
      <Dialog open={Boolean(payTarget)} onOpenChange={(o) => !o && setPayTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogTitle>Підтвердити отримання комісії</DialogTitle>
          <DialogDescription>
            Вкажіть фактичну суму та банківський референс отриманого переказу від власника.
          </DialogDescription>
          <div className="mt-3 space-y-3">
            <Field label="Сума (UAH)">
              <input
                type="number"
                min={1}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className={fieldInputClass}
              />
            </Field>
            <Field label="Дата переказу">
              <input
                type="date"
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
                className={fieldInputClass}
              />
            </Field>
            <Field label="Номер платіжного доручення / референс">
              <input
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                placeholder="IBAN-2026-0419"
                className={fieldInputClass}
              />
            </Field>
            <Field label="Примітка (опційно)">
              <input
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
                className={fieldInputClass}
              />
            </Field>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPayTarget(null)}>
              Скасувати
            </Button>
            <Button
              className="bg-slate-900 text-white hover:bg-slate-800"
              onClick={() => {
                if (!payTarget) return;
                try {
                  recordCommissionPayment(payTarget.id, {
                    amount: Number(payAmount),
                    paymentDate: payDate,
                    reference: payRef,
                    note: payNote,
                  });
                  toast.success("Оплату комісії зафіксовано");
                  setPayTarget(null);
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Помилка");
                }
              }}
            >
              Зарахувати
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Adjust commission dialog */}
      <Dialog open={Boolean(adjTarget)} onOpenChange={(o) => !o && setAdjTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogTitle>Коригування суми комісії</DialogTitle>
          <DialogDescription>
            Вкажіть нову суму комісії (0 для списання) та обов'язкову причину коригування.
          </DialogDescription>
          <div className="mt-3 space-y-3">
            <Field label="Нова сума комісії (UAH)">
              <input
                type="number"
                min={0}
                value={adjAmount}
                onChange={(e) => setAdjAmount(e.target.value)}
                className={fieldInputClass}
              />
            </Field>
            <Field label="Причина коригування">
              <textarea
                rows={3}
                value={adjReason}
                onChange={(e) => setAdjReason(e.target.value)}
                placeholder="Вкажіть підставу (мін. 5 символів)…"
                className={fieldTextareaClass}
              />
            </Field>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAdjTarget(null)}>
              Скасувати
            </Button>
            <Button
              className="bg-slate-900 text-white hover:bg-slate-800"
              onClick={() => {
                if (!adjTarget) return;
                try {
                  adjustCommissionEntry(adjTarget.id, Number(adjAmount), adjReason);
                  toast.success("Нарахування скориговано");
                  setAdjTarget(null);
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Помилка");
                }
              }}
            >
              Зберегти
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function AdminFinancePage() {
  return <AdminCommissionsPage initialSection="reports" />;
}

export function AdminPayoutsPage() {
  return <AdminCommissionsPage initialSection="reports" />;
}

type DisputeTab = "disputes" | "tickets" | "reviews";

export function AdminDisputesPage({ initialTab = "disputes" }: { initialTab?: DisputeTab }) {
  const app = useApp();
  const [tab, setTab] = useState<DisputeTab>(initialTab);
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});

  const disputedBookings = useMemo(
    () =>
      app.bookings.filter(
        (b) => !b.isTest && (b.status === "needs_review" || b.hostPaymentStatus === "disputed"),
      ),
    [app.bookings],
  );
  const flaggedReviews = useMemo(
    () => app.reviews.filter((r) => r.status === "flagged"),
    [app.reviews],
  );
  const listingsById = useMemo(() => new Map(app.listings.map((l) => [l.id, l])), [app.listings]);

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Спори, підтримка та відгуки"
        subtitle="Єдиний центр вирішення конфліктних бронювань, звернень користувачів і скарг на відгуки."
      />

      <FilterTabs<DisputeTab>
        value={tab}
        onChange={setTab}
        options={[
          { value: "disputes", label: "Спірні бронювання", count: disputedBookings.length },
          {
            value: "tickets",
            label: "Тікети підтримки",
            count: app.tickets.filter((t) => t.status !== "resolved").length,
          },
          { value: "reviews", label: "Скарги на відгуки", count: flaggedReviews.length },
        ]}
      />

      {tab === "disputes" && (
        <Panel noPadding>
          {disputedBookings.length === 0 ? (
            <EmptyState icon={ShieldAlert} title="Спірних бронювань немає" />
          ) : (
            <div className="divide-y divide-neutral-100">
              {disputedBookings.map((b) => {
                const ratePct = b.commissionPct ?? app.settings.commissionPct;
                return (
                  <div key={b.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                    <div>
                      <p className="font-semibold text-neutral-950">
                        {listingsById.get(b.listingId)?.title ?? "Об'єкт"} · #{b.id.slice(0, 8)}
                      </p>
                      <p className="mt-0.5 text-xs text-neutral-600">
                        {b.disputeReason || "Потребує перевірки адміністратора"}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        className="bg-slate-900 text-white hover:bg-slate-800"
                        onClick={() => {
                          resolveBookingDispute(b.id, "completed", "Підтверджено адміністратором", {
                            accrueCommission: true,
                          });
                          toast.success("Проживання підтверджено, комісію нараховано");
                        }}
                      >
                        <CheckCircle2 className="size-3.5" /> Завершити + {ratePct}%
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          resolveBookingDispute(b.id, "cancelled", "Скасовано адміністратором без комісії", {
                            accrueCommission: false,
                          });
                          toast.success("Бронювання скасовано без комісії");
                        }}
                      >
                        Скасувати без комісії
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      )}

      {tab === "tickets" && (
        <Panel noPadding>
          {app.tickets.length === 0 ? (
            <EmptyState icon={ShieldAlert} title="Звернень до підтримки немає" />
          ) : (
            <div className="divide-y divide-neutral-100">
              {app.tickets.map((t) => (
                <div key={t.id} className="space-y-3 px-5 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-neutral-950">{t.subject}</p>
                      <p className="text-xs text-neutral-500">
                        Від: {t.from === "host" ? "Власник" : "Мандрівник"} · {fmtDate(t.updatedAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusLabel
                        tone={t.status === "resolved" ? "positive" : "warning"}
                        label={
                          t.status === "resolved"
                            ? "Вирішено"
                            : t.status === "in_progress"
                              ? "В роботі"
                              : "Відкрито"
                        }
                      />
                      {t.status !== "resolved" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setTicketStatus(t.id, "resolved");
                            toast.success("Тікет закрито");
                          }}
                        >
                          Закрити
                        </Button>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {t.messages.map((m, i) => (
                      <div key={i} className="rounded-lg bg-neutral-50 px-3 py-2 text-neutral-700">
                        <strong className="text-neutral-950">
                          {m.from === "support" ? "Підтримка: " : "Користувач: "}
                        </strong>
                        {m.text}
                      </div>
                    ))}
                  </div>
                  {t.status !== "resolved" && (
                    <div className="flex gap-2">
                      <input
                        value={ticketReplies[t.id] ?? ""}
                        onChange={(e) =>
                          setTicketReplies((prev) => ({ ...prev, [t.id]: e.target.value }))
                        }
                        placeholder="Відповідь підтримки…"
                        className={fieldInputClass}
                      />
                      <Button
                        size="sm"
                        className="bg-slate-900 text-white hover:bg-slate-800"
                        onClick={() => {
                          const txt = (ticketReplies[t.id] ?? "").trim();
                          if (!txt) return;
                          replyTicket(t.id, txt);
                          setTicketReplies((prev) => ({ ...prev, [t.id]: "" }));
                          toast.success("Відповідь надіслано");
                        }}
                      >
                        Відповісти
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Panel>
      )}

      {tab === "reviews" && (
        <Panel noPadding>
          {flaggedReviews.length === 0 ? (
            <EmptyState icon={Star} title="Скарг на відгуки немає" />
          ) : (
            <div className="divide-y divide-neutral-100">
              {flaggedReviews.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                  <div className="max-w-xl">
                    <p className="text-sm font-semibold text-neutral-950">
                      {listingsById.get(r.listingId)?.title ?? "Об'єкт"} · Оцінка {r.rating}/5
                    </p>
                    <p className="mt-1 text-sm text-neutral-700">{r.text}</p>
                    {r.complaint && (
                      <p className="mt-1 text-xs text-amber-700">Скарга: {r.complaint}</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        moderateReview(r.id, "dismiss", "Скаргу відхилено");
                        toast.success("Відгук залишено опублікованим");
                      }}
                    >
                      Залишити
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => {
                        moderateReview(r.id, "hide", "Порушення правил платформи");
                        toast.success("Відгук приховано");
                      }}
                    >
                      Приховати
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}

export function AdminSupportPage() {
  return <AdminDisputesPage initialTab="tickets" />;
}
export function AdminReviewsPage() {
  return <AdminDisputesPage initialTab="reviews" />;
}

export function AdminAuditPage() {
  const app = useApp();
  const [query, setQuery] = useState("");

  const entries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return app.audit.filter(
      (a) => !q || `${a.actor} ${a.action} ${a.target}`.toLowerCase().includes(q),
    );
  }, [app.audit, query]);

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Журнал дій"
        subtitle="Незмінна історія адміністративних, фінансових і системних подій."
        actions={
          <SearchBox
            value={query}
            onChange={setQuery}
            placeholder="Пошук за дією чи автором…"
            className="w-64"
          />
        }
      />

      <Panel noPadding>
        {entries.length === 0 ? (
          <EmptyState icon={ScrollText} title="Записів у журналі поки немає" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50/80 text-xs font-medium text-neutral-500">
                <tr>
                  <th className="px-5 py-3">Дата</th>
                  <th className="px-4 py-3">Актор</th>
                  <th className="px-4 py-3">Дія</th>
                  <th className="px-4 py-3">Об'єкт</th>
                  <th className="px-5 py-3 text-right">Результат</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {entries.map((a) => (
                  <tr key={a.id}>
                    <td className="px-5 py-3 text-xs text-neutral-500 tabular-nums">
                      {fmtDate(a.at)}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-neutral-900">{a.actor}</td>
                    <td className="px-4 py-3 text-xs text-neutral-800">{a.action}</td>
                    <td className="px-4 py-3 text-xs text-neutral-600">{a.target}</td>
                    <td className="px-5 py-3 text-right">
                      <StatusLabel
                        tone={a.result === "success" ? "positive" : "danger"}
                        label={a.result === "success" ? "Успішно" : "Відхилено"}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

export function AdminNotificationsPage() {
  return <NotificationsView role="admin" />;
}

type SettingsTab = "general" | "categories" | "regions" | "legal";

export function AdminSettingsPage({ initialTab = "general" }: { initialTab?: SettingsTab }) {
  const app = useApp();
  const [tab, setTab] = useState<SettingsTab>(initialTab);

  const [commissionPct, setCommissionPct] = useState(String(app.settings.commissionPct));
  const [dueDays, setDueDays] = useState(String(app.settings.commissionDueDays ?? 14));
  const [overdueDays, setOverdueDays] = useState(String(app.settings.overdueRestrictionDays ?? 14));
  const [supportEmail, setSupportEmail] = useState(app.settings.supportEmail);
  const [premoderation, setPremoderation] = useState(app.settings.premoderation);
  const [operatorLegalName, setOperatorLegalName] = useState(app.settings.operatorLegalName ?? "ROVVELA");
  const [operatorStatus, setOperatorStatus] = useState(app.settings.operatorStatus ?? "");
  const [operatorEdrpou, setOperatorEdrpou] = useState(app.settings.operatorEdrpou ?? "");
  const [operatorAddress, setOperatorAddress] = useState(app.settings.operatorAddress ?? "");
  const [operatorContactEmail, setOperatorContactEmail] = useState(
    app.settings.operatorContactEmail ?? app.settings.supportEmail,
  );

  // Keep local form synchronized whenever settings finish loading or update from Supabase
  useEffect(() => {
    setCommissionPct(String(app.settings.commissionPct));
    setDueDays(String(app.settings.commissionDueDays ?? 14));
    setOverdueDays(String(app.settings.overdueRestrictionDays ?? 14));
    setSupportEmail(app.settings.supportEmail);
    setPremoderation(app.settings.premoderation);
    setOperatorLegalName(app.settings.operatorLegalName ?? "ROVVELA");
    setOperatorStatus(app.settings.operatorStatus ?? "");
    setOperatorEdrpou(app.settings.operatorEdrpou ?? "");
    setOperatorAddress(app.settings.operatorAddress ?? "");
    setOperatorContactEmail(app.settings.operatorContactEmail ?? app.settings.supportEmail);
  }, [
    app.settings.commissionPct,
    app.settings.commissionDueDays,
    app.settings.overdueRestrictionDays,
    app.settings.supportEmail,
    app.settings.premoderation,
    app.settings.operatorLegalName,
    app.settings.operatorStatus,
    app.settings.operatorEdrpou,
    app.settings.operatorAddress,
    app.settings.operatorContactEmail,
  ]);

  const [newRegionName, setNewRegionName] = useState("");
  const [cityInputs, setCityInputs] = useState<Record<string, string>>({});

  const [selectedDocSlug, setSelectedDocSlug] = useState<LegalDocSlug>(
    app.legalDocs[0]?.slug ?? "terms",
  );
  const activeDoc = app.legalDocs.find((d) => d.slug === selectedDocSlug) ?? app.legalDocs[0];
  const [docTitle, setDocTitle] = useState(activeDoc?.title ?? "");
  const [docVersion, setDocVersion] = useState(activeDoc?.version ?? "1.0");
  const [docSummary, setDocSummary] = useState(activeDoc?.summary ?? "");
  const [docContent, setDocContent] = useState(activeDoc?.content ?? "");

  useEffect(() => {
    if (!activeDoc) return;
    setDocTitle(activeDoc.title);
    setDocVersion(activeDoc.version);
    setDocSummary(activeDoc.summary);
    setDocContent(activeDoc.content);
  }, [activeDoc]);

  const selectDoc = (slug: LegalDocSlug) => {
    setSelectedDocSlug(slug);
  };

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Налаштування платформи"
        subtitle={`Глобальна комісія (зараз ${app.settings.commissionPct}%), модерація, категорії, регіони та юридичні документи.`}
      />

      <FilterTabs<SettingsTab>
        value={tab}
        onChange={setTab}
        options={[
          { value: "general", label: "Загальні та комісія" },
          { value: "categories", label: "Категорії" },
          { value: "regions", label: "Регіони" },
          { value: "legal", label: "Документи" },
        ]}
      />

      {tab === "general" && (
        <Panel
          title="Параметри комісії та публікації"
          action={
            <Link
              to="/control/commissions"
              className="text-xs font-semibold text-slate-700 hover:underline"
            >
              Реєстр комісій та індивідуальні ставки
            </Link>
          }
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 px-4 py-3 text-sm">
            <div>
              <p className="font-semibold text-neutral-950">
                Чинна глобальна комісія платформи: {app.settings.commissionPct}%
              </p>
              <p className="text-xs text-neutral-600">
                Застосовується автоматично для всіх нових бронювань, якщо не задано індивідуальної ставки категорії, власника або об'єкта.
              </p>
            </div>
            <StatusLabel tone="positive" label={`${app.settings.commissionPct}% активна`} />
          </div>

          <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
            <Field label="Глобальна ставка комісії (%)">
              <input
                type="number"
                min={0}
                max={50}
                step={0.5}
                value={commissionPct}
                onChange={(e) => setCommissionPct(e.target.value)}
                className={fieldInputClass}
              />
            </Field>
            <Field label="Email підтримки">
              <input
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                className={fieldInputClass}
              />
            </Field>
            <Field label="Термін сплати комісії (днів)">
              <input
                type="number"
                min={1}
                max={60}
                value={dueDays}
                onChange={(e) => setDueDays(e.target.value)}
                className={fieldInputClass}
              />
            </Field>
            <Field label="Обмеження нових бронювань після прострочення (днів)">
              <input
                type="number"
                min={1}
                max={90}
                value={overdueDays}
                onChange={(e) => setOverdueDays(e.target.value)}
                className={fieldInputClass}
              />
            </Field>
          </div>
          <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-sm text-neutral-700">
            <input
              type="checkbox"
              checked={premoderation}
              onChange={(e) => setPremoderation(e.target.checked)}
              className="size-4 accent-slate-900"
            />
            <span>Премодерація нових об'єктів перед публікацією</span>
          </label>
          <div className="mt-6 border-t border-neutral-200/70 pt-5">
            <p className="text-sm font-semibold text-neutral-950">
              Реквізити оператора платформи (для юридичних документів)
            </p>
            <p className="mt-0.5 text-xs text-neutral-500">
              Автоматично підставляються в угоду користувача, публічну оферту та договір власника.
            </p>
            <div className="mt-4 grid max-w-2xl gap-4 sm:grid-cols-2">
              <Field label="Найменування оператора">
                <input
                  value={operatorLegalName}
                  onChange={(e) => setOperatorLegalName(e.target.value)}
                  className={fieldInputClass}
                />
              </Field>
              <Field label="Організаційно-правова форма">
                <input
                  value={operatorStatus}
                  onChange={(e) => setOperatorStatus(e.target.value)}
                  className={fieldInputClass}
                />
              </Field>
              <Field label="Код ЄДРПОУ / ІПН">
                <input
                  value={operatorEdrpou}
                  onChange={(e) => setOperatorEdrpou(e.target.value)}
                  placeholder="Зазначається оператором"
                  className={fieldInputClass}
                />
              </Field>
              <Field label="Контактний email для документів">
                <input
                  value={operatorContactEmail}
                  onChange={(e) => setOperatorContactEmail(e.target.value)}
                  className={fieldInputClass}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Юридична адреса">
                  <input
                    value={operatorAddress}
                    onChange={(e) => setOperatorAddress(e.target.value)}
                    className={fieldInputClass}
                  />
                </Field>
              </div>
            </div>
          </div>

          <div className="mt-5">
            <Button
              className="bg-slate-900 text-white hover:bg-slate-800"
              onClick={() => {
                try {
                  const pct = Number(commissionPct);
                  updateSettings(
                    {
                      commissionPct: pct,
                      commissionDueDays: Number(dueDays),
                      overdueRestrictionDays: Number(overdueDays),
                      supportEmail: supportEmail.trim(),
                      premoderation,
                      operatorLegalName: operatorLegalName.trim(),
                      operatorStatus: operatorStatus.trim(),
                      operatorEdrpou: operatorEdrpou.trim(),
                      operatorAddress: operatorAddress.trim(),
                      operatorContactEmail: operatorContactEmail.trim(),
                    },
                    "Оновлення системних налаштувань і реквізитів оператора у ROVVELA CONTROL",
                  );
                  toast.success(`Налаштування збережено (комісія ${pct}%)`);
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Помилка");
                }
              }}
            >
              Зберегти налаштування
            </Button>
          </div>
        </Panel>
      )}

      {tab === "categories" && (
        <Panel title="Категорії об'єктів" noPadding>
          <div className="divide-y divide-neutral-100">
            {CATEGORIES.map((c) => {
              const enabled = !app.disabledCategories.includes(c.id);
              return (
                <div key={c.id} className="flex items-center justify-between px-5 py-3.5 text-sm">
                  <div>
                    <p className="font-semibold text-neutral-950">{c.label}</p>
                    <p className="text-xs text-neutral-500">{c.hint}</p>
                  </div>
                  <Button
                    size="sm"
                    variant={enabled ? "outline" : "default"}
                    onClick={() => {
                      toggleCategory(c.id, c.label);
                      toast.success(enabled ? "Категорію вимкнено" : "Категорію увімкнено");
                    }}
                  >
                    {enabled ? "Активна" : "Увімкнути"}
                  </Button>
                </div>
              );
            })}
          </div>
        </Panel>
      )}

      {tab === "regions" && (
        <div className="space-y-4">
          <Panel title="Додати регіон">
            <div className="flex max-w-md gap-2">
              <input
                value={newRegionName}
                onChange={(e) => setNewRegionName(e.target.value)}
                placeholder="Назва області або регіону…"
                className={fieldInputClass}
              />
              <Button
                className="bg-slate-900 text-white hover:bg-slate-800"
                onClick={() => {
                  if (!newRegionName.trim()) return;
                  addRegion(newRegionName.trim());
                  setNewRegionName("");
                  toast.success("Регіон додано");
                }}
              >
                Додати
              </Button>
            </div>
          </Panel>

          <Panel title="Регіони України" noPadding>
            <div className="divide-y divide-neutral-100">
              {app.regions.map((r) => (
                <div key={r.id} className="space-y-2.5 px-5 py-3.5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-neutral-950">{r.name}</p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleRegion(r.id)}
                    >
                      {r.enabled ? "Увімкнено" : "Вимкнено"}
                    </Button>
                  </div>
                  {r.cities.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 text-xs">
                      {r.cities.map((city) => (
                        <button
                          key={city}
                          type="button"
                          onClick={() => removeCity(r.id, city)}
                          className="rounded border border-neutral-200 px-2 py-0.5 text-neutral-700 hover:border-red-300 hover:text-red-700"
                          title="Натисніть, щоб прибрати"
                        >
                          {city} ×
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex max-w-sm gap-2">
                    <input
                      value={cityInputs[r.id] ?? ""}
                      onChange={(e) =>
                        setCityInputs((prev) => ({ ...prev, [r.id]: e.target.value }))
                      }
                      placeholder="Додати місто…"
                      className="h-8 flex-1 rounded-md border border-neutral-200 px-2.5 text-xs"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const c = (cityInputs[r.id] ?? "").trim();
                        if (!c) return;
                        addCity(r.id, c);
                        setCityInputs((prev) => ({ ...prev, [r.id]: "" }));
                      }}
                    >
                      Додати
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      )}

      {tab === "legal" && activeDoc && (
        <Panel title="Редактор юридичних документів">
          <div className="space-y-4">
            <Field label="Документ">
              <select
                value={selectedDocSlug}
                onChange={(e) => selectDoc(e.target.value as LegalDocSlug)}
                className={fieldSelectClass}
              >
                {app.legalDocs.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.title} (v{d.version})
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Назва">
                <input value={docTitle} onChange={(e) => setDocTitle(e.target.value)} className={fieldInputClass} />
              </Field>
              <Field label="Версія">
                <input value={docVersion} onChange={(e) => setDocVersion(e.target.value)} className={fieldInputClass} />
              </Field>
            </div>
            <Field label="Короткий опис">
              <input value={docSummary} onChange={(e) => setDocSummary(e.target.value)} className={fieldInputClass} />
            </Field>
            <Field label="Текст документа">
              <textarea
                rows={10}
                value={docContent}
                onChange={(e) => setDocContent(e.target.value)}
                className={fieldTextareaClass}
              />
            </Field>
            <Button
              className="bg-slate-900 text-white hover:bg-slate-800"
              onClick={() => {
                try {
                  updateLegalDocument(selectedDocSlug, {
                    title: docTitle,
                    version: docVersion,
                    summary: docSummary,
                    content: docContent,
                  });
                  toast.success("Документ оновлено");
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Помилка");
                }
              }}
            >
              Опублікувати версію
            </Button>
          </div>
        </Panel>
      )}
    </div>
  );
}

export function AdminCategoriesPage() {
  return <AdminSettingsPage initialTab="categories" />;
}
export function AdminRegionsPage() {
  return <AdminSettingsPage initialTab="regions" />;
}
export function AdminLegalPage() {
  return <AdminSettingsPage initialTab="legal" />;
}
