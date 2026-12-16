import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  fetchIntegrationsStatus,
  type IntegrationStatusResponse,
} from "@/lib/commercial-client";
import { COMMISSION_STATUS_LABELS } from "../shared/catalog";
import { fmtDate, fmtDateTime, money, toISODate } from "../shared/format";
import {
  calcControlCommissionMetrics,
  calcHostCommissionSummary,
} from "../shared/pricing";
import { isListingDeleted } from "../shared/rules";
import * as store from "../shared/store";
import type { CommissionEntry, PayoutRequest, User } from "../shared/types";
import { ConfirmDialog, type PendingAction } from "../shared/ui/confirm";
import { DataTable } from "../shared/ui/data-table";
import {
  CommissionStatusPill,
  Empty,
  Field,
  inputClass,
  KV,
  PageHeader,
  Panel,
  Pill,
  StatCard,
} from "../shared/ui/primitives";

// ---------------------------------------------------------------------------
// 1. CONTROL HOSTS (Власники)
// ---------------------------------------------------------------------------
export function ControlHosts() {
  const app = store.useApp();
  const [selectedId, setSelectedId] = useState("");
  const [rateInput, setRateInput] = useState("");
  const [action, setAction] = useState<PendingAction | null>(null);

  const hosts = useMemo(
    () =>
      app.users.filter(
        (u) =>
          u.role === "host" ||
          Boolean(u.canHost) ||
          Boolean(u.hostTermsVersion) ||
          app.listings.some((l) => !isListingDeleted(l) && (l.hostId === u.id || (u.uid && l.hostUid === u.uid))),
      ),
    [app.users, app.listings],
  );

  const selectedHost = hosts.find((h) => h.id === selectedId);

  useEffect(() => {
    if (selectedHost) {
      setRateInput(
        typeof selectedHost.commissionOverridePct === "number"
          ? String(selectedHost.commissionOverridePct)
          : "",
      );
    }
  }, [selectedHost]);

  const getStats = (host: User) => {
    const listings = app.listings.filter(
      (l) => !isListingDeleted(l) && (l.hostId === host.id || (host.uid && l.hostUid === host.uid)),
    );
    const bookings = app.bookings.filter(
      (b) => b.hostId === host.id || (host.uid && b.hostUid === host.uid),
    );
    const entries = (app.commissionEntries ?? []).filter(
      (c) => c.hostId === host.id || (host.uid && c.hostUid === host.uid),
    );
    const summary = calcHostCommissionSummary(bookings, entries);
    const turnover = bookings
      .filter((b) => b.status === "completed" || b.status === "confirmed" || b.status === "checked_in")
      .reduce((s, b) => s + b.total, 0);
    return {
      listingsCount: listings.length,
      publishedCount: listings.filter((l) => l.status === "published").length,
      bookingsCount: bookings.length,
      turnover,
      summary,
    };
  };

  const restrictedCount = hosts.filter((h) => h.newBookingsRestricted).length;
  const withAgreementCount = hosts.filter((h) => Boolean(h.hostTermsVersion)).length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Власники об'єктів"
        description="Реєстр партнерів-власників, їхні об'єкти, оборот, індивідуальні ставки комісії та статус угод."
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to="/control/users">Усі користувачі</Link>
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Усього власників" value={hosts.length} />
        <StatCard label="Прийняли угоду власника" value={withAgreementCount} />
        <StatCard label="Обмежено нові бронювання" value={restrictedCount} />
      </div>

      <DataTable<User>
        rows={hosts}
        getId={(h) => h.id}
        search={(h) => `${h.name} ${h.email} ${h.city ?? ""}`}
        searchPlaceholder="Пошук власника за іменем, email або містом"
        filters={[
          {
            key: "status",
            label: "Доступ",
            get: (h) => h.status,
            options: [
              { value: "active", label: "Активний" },
              { value: "blocked", label: "Заблокований" },
            ],
          },
          {
            key: "restricted",
            label: "Бронювання",
            get: (h) => (h.newBookingsRestricted ? "restricted" : "open"),
            options: [
              { value: "open", label: "Приймає бронювання" },
              { value: "restricted", label: "Нові обмежено" },
            ],
          },
        ]}
        columns={[
          {
            key: "name",
            header: "Власник",
            sort: (h) => h.name,
            cell: (h) => (
              <div>
                <p className="font-medium text-foreground">{h.name}</p>
                <p className="text-xs text-muted-foreground">
                  {h.email}
                  {h.city ? ` · ${h.city}` : ""}
                </p>
              </div>
            ),
          },
          {
            key: "listings",
            header: "Об'єкти",
            sort: (h) => getStats(h).listingsCount,
            cell: (h) => {
              const s = getStats(h);
              return (
                <span className="tabular text-xs">
                  <strong>{s.publishedCount}</strong> / {s.listingsCount}
                </span>
              );
            },
          },
          {
            key: "turnover",
            header: "Оборот / Броні",
            sort: (h) => getStats(h).turnover,
            cell: (h) => {
              const s = getStats(h);
              return (
                <div className="tabular text-xs">
                  <p className="font-medium">{money(s.turnover)}</p>
                  <p className="text-muted-foreground">{s.bookingsCount} бронювань</p>
                </div>
              );
            },
          },
          {
            key: "commission",
            header: "Комісія / Борг",
            cell: (h) => {
              const s = getStats(h);
              return (
                <div className="tabular text-xs">
                  <p>
                    {typeof h.commissionOverridePct === "number"
                      ? `${h.commissionOverridePct}% (інд.)`
                      : `${app.settings.commissionPct}%`}
                  </p>
                  {s.summary.currentDebt > 0 && (
                    <p className={s.summary.overdueDebt > 0 ? "text-destructive" : "text-muted-foreground"}>
                      Борг: {money(s.summary.currentDebt)}
                    </p>
                  )}
                </div>
              );
            },
          },
          {
            key: "status",
            header: "Статус",
            cell: (h) => (
              <div className="flex flex-wrap gap-1">
                <Pill tone={h.status === "active" ? "success" : "danger"}>
                  {h.status === "active" ? "Активний" : "Заблокований"}
                </Pill>
                {h.newBookingsRestricted && <Pill tone="warning">Обмежено</Pill>}
              </div>
            ),
          },
          {
            key: "actions",
            header: "",
            cell: (h) => (
              <Button size="sm" variant="outline" onClick={() => setSelectedId(h.id)}>
                Керувати
              </Button>
            ),
          },
        ]}
      />

      <Dialog open={Boolean(selectedHost)} onOpenChange={(o) => !o && setSelectedId("")}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{selectedHost?.name}</DialogTitle>
            <DialogDescription>Картка власника об&apos;єктів ROVVELA</DialogDescription>
          </DialogHeader>
          {selectedHost && (() => {
            const st = getStats(selectedHost);
            return (
              <div className="space-y-4">
                <div>
                  <KV k="Email">{selectedHost.email}</KV>
                  <KV k="Телефон">{selectedHost.phone || "—"}</KV>
                  <KV k="Місто">{selectedHost.city || "—"}</KV>
                  <KV k="Об'єктів (опубліковано / всього)">
                    {st.publishedCount} / {st.listingsCount}
                  </KV>
                  <KV k="Угода власника">
                    {selectedHost.hostTermsVersion
                      ? `v${selectedHost.hostTermsVersion}${selectedHost.hostTermsAcceptedAt ? ` (${fmtDate(selectedHost.hostTermsAcceptedAt)})` : ""}`
                      : "Не прийнято"}
                  </KV>
                  <KV k="Поточний борг / Прострочено">
                    {money(st.summary.currentDebt)} / {money(st.summary.overdueDebt)}
                  </KV>
                </div>

                <form
                  className="flex flex-wrap items-end gap-2 rounded-md border bg-muted/35 p-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    try {
                      const val = rateInput.trim() === "" ? null : Number(rateInput);
                      store.setHostCommissionOverride(selectedHost.id, val);
                      toast.success(
                        val === null
                          ? "Індивідуальну ставку скинуто до базової"
                          : `Встановлено індивідуальну ставку ${val}%`,
                      );
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : "Помилка оновлення ставки");
                    }
                  }}
                >
                  <Field
                    label="Індивідуальна ставка комісії, %"
                    className="min-w-44 flex-1"
                  >
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      max={50}
                      value={rateInput}
                      onChange={(e) => setRateInput(e.target.value)}
                      placeholder={`Базова: ${app.settings.commissionPct}%`}
                      className={inputClass}
                    />
                  </Field>
                  <Button type="submit" size="sm" variant="outline">
                    Зберегти ставку
                  </Button>
                </form>

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant={selectedHost.newBookingsRestricted ? "default" : "outline"}
                    onClick={() =>
                      setAction({
                        title: selectedHost.newBookingsRestricted
                          ? "Відновити нові бронювання?"
                          : "Обмежити нові бронювання?",
                        description: selectedHost.name,
                        confirmLabel: selectedHost.newBookingsRestricted ? "Відновити" : "Обмежити",
                        ...(!selectedHost.newBookingsRestricted
                          ? { reasonLabel: "Причина обмеження" }
                          : {}),
                        onConfirm: (reason) => {
                          store.setHostBookingRestriction(
                            selectedHost.id,
                            !selectedHost.newBookingsRestricted,
                            reason || undefined,
                          );
                          toast.success("Статус прийому бронювань оновлено");
                        },
                      })
                    }
                  >
                    {selectedHost.newBookingsRestricted
                      ? "Зняти обмеження бронювань"
                      : "Обмежити нові бронювання"}
                  </Button>
                  <Button
                    size="sm"
                    variant={selectedHost.status === "active" ? "destructive" : "default"}
                    onClick={() =>
                      setAction({
                        title:
                          selectedHost.status === "active"
                            ? "Заблокувати власника?"
                            : "Відновити доступ власника?",
                        description: selectedHost.name,
                        confirmLabel: "Підтвердити",
                        ...(selectedHost.status === "active"
                          ? { reasonLabel: "Причина блокування" }
                          : {}),
                        onConfirm: (reason) => {
                          store.setUserStatus(
                            selectedHost.id,
                            selectedHost.status === "active" ? "blocked" : "active",
                            reason,
                          );
                          toast.success("Статус власника оновлено");
                        },
                      })
                    }
                  >
                    {selectedHost.status === "active" ? "Заблокувати" : "Відновити"}
                  </Button>
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      <ConfirmDialog action={action} onClose={() => setAction(null)} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. CONTROL TRAVELERS (Мандрівники)
// ---------------------------------------------------------------------------
export function ControlTravelers() {
  const app = store.useApp();
  const [selectedId, setSelectedId] = useState("");
  const [action, setAction] = useState<PendingAction | null>(null);

  const travelers = useMemo(
    () =>
      app.users.filter(
        (u) =>
          u.role === "traveler" ||
          app.bookings.some((b) => b.travelerId === u.id || (u.uid && b.travelerUid === u.uid)),
      ),
    [app.users, app.bookings],
  );

  const selected = travelers.find((t) => t.id === selectedId);

  const getStats = (u: User) => {
    const bookings = app.bookings.filter(
      (b) => b.travelerId === u.id || (u.uid && b.travelerUid === u.uid),
    );
    const completed = bookings.filter((b) => b.status === "completed");
    const spend = bookings
      .filter((b) => b.status !== "cancelled" && b.status !== "rejected")
      .reduce((s, b) => s + b.total, 0);
    const reviews = app.reviews.filter(
      (r) => r.authorId === u.id || (u.uid && r.authorUid === u.uid),
    ).length;
    const tickets = app.tickets.filter(
      (t) => t.userId === u.id || (u.uid && t.userUid === u.uid),
    ).length;
    return { total: bookings.length, completed: completed.length, spend, reviews, tickets };
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Мандрівники"
        description="База гостей платформи, історія бронювань, відгуки, звернення та статус доступу."
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to="/control/users">Усі користувачі</Link>
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Усього мандрівників" value={travelers.length} />
        <StatCard
          label="Активних"
          value={travelers.filter((t) => t.status === "active").length}
        />
        <StatCard
          label="Із бронюваннями"
          value={travelers.filter((t) => getStats(t).total > 0).length}
        />
      </div>

      <DataTable<User>
        rows={travelers}
        getId={(t) => t.id}
        search={(t) => `${t.name} ${t.email} ${t.city ?? ""}`}
        searchPlaceholder="Пошук мандрівника..."
        filters={[
          {
            key: "status",
            label: "Доступ",
            get: (t) => t.status,
            options: [
              { value: "active", label: "Активний" },
              { value: "blocked", label: "Заблокований" },
            ],
          },
        ]}
        columns={[
          {
            key: "name",
            header: "Мандрівник",
            sort: (t) => t.name,
            cell: (t) => (
              <div>
                <p className="font-medium text-foreground">{t.name}</p>
                <p className="text-xs text-muted-foreground">{t.email}</p>
              </div>
            ),
          },
          {
            key: "bookings",
            header: "Бронювання",
            sort: (t) => getStats(t).total,
            cell: (t) => {
              const s = getStats(t);
              return (
                <span className="tabular text-xs">
                  {s.total} (завершено: {s.completed})
                </span>
              );
            },
          },
          {
            key: "spend",
            header: "Сума бронювань",
            sort: (t) => getStats(t).spend,
            cell: (t) => <span className="tabular font-medium">{money(getStats(t).spend)}</span>,
          },
          {
            key: "reviews",
            header: "Відгуки / Тікети",
            cell: (t) => {
              const s = getStats(t);
              return (
                <span className="tabular text-xs text-muted-foreground">
                  {s.reviews} / {s.tickets}
                </span>
              );
            },
          },
          {
            key: "status",
            header: "Статус",
            cell: (t) => (
              <Pill tone={t.status === "active" ? "success" : "danger"}>
                {t.status === "active" ? "Активний" : "Заблокований"}
              </Pill>
            ),
          },
          {
            key: "actions",
            header: "",
            cell: (t) => (
              <Button size="sm" variant="outline" onClick={() => setSelectedId(t.id)}>
                Профіль
              </Button>
            ),
          },
        ]}
      />

      <Dialog open={Boolean(selected)} onOpenChange={(o) => !o && setSelectedId("")}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{selected?.name}</DialogTitle>
            <DialogDescription>Профіль мандрівника</DialogDescription>
          </DialogHeader>
          {selected && (() => {
            const st = getStats(selected);
            return (
              <div className="space-y-4">
                <div>
                  <KV k="Email">{selected.email}</KV>
                  <KV k="Телефон">{selected.phone || "—"}</KV>
                  <KV k="Місто">{selected.city || "—"}</KV>
                  <KV k="Реєстрація">{fmtDate(selected.joinedAt)}</KV>
                  <KV k="Бронювань / Завершено">
                    {st.total} / {st.completed}
                  </KV>
                  <KV k="Сума бронювань">{money(st.spend)}</KV>
                  <KV k="Відгуків / Звернень">
                    {st.reviews} / {st.tickets}
                  </KV>
                </div>
                <Button
                  size="sm"
                  variant={selected.status === "active" ? "destructive" : "default"}
                  onClick={() =>
                    setAction({
                      title:
                        selected.status === "active"
                          ? "Заблокувати мандрівника?"
                          : "Відновити доступ?",
                      description: selected.name,
                      confirmLabel: "Підтвердити",
                      ...(selected.status === "active"
                        ? { reasonLabel: "Причина блокування" }
                        : {}),
                      onConfirm: (reason) => {
                        store.setUserStatus(
                          selected.id,
                          selected.status === "active" ? "blocked" : "active",
                          reason,
                        );
                        toast.success("Статус користувача оновлено");
                      },
                    })
                  }
                >
                  {selected.status === "active" ? "Заблокувати доступ" : "Відновити доступ"}
                </Button>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      <ConfirmDialog action={action} onClose={() => setAction(null)} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. CONTROL COMMISSIONS (Комісії платформи)
// ---------------------------------------------------------------------------
export function ControlCommissions() {
  const app = store.useApp();
  const [globalPct, setGlobalPct] = useState(String(app.settings.commissionPct));
  const [payEntry, setPayEntry] = useState<CommissionEntry | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(toISODate(new Date()));
  const [payRef, setPayRef] = useState("");
  const [payNote, setPayNote] = useState("");

  const [adjustEntry, setAdjustEntry] = useState<CommissionEntry | null>(null);
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustReason, setAdjustReason] = useState("");

  useEffect(() => {
    setGlobalPct(String(app.settings.commissionPct));
  }, [app.settings.commissionPct]);

  const entries = app.commissionEntries ?? [];
  const commPayments = app.commissionPayments ?? [];
  const metrics = calcControlCommissionMetrics(app.bookings, entries, commPayments);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Комісії платформи"
        description="Управління ставками комісії ROVVELA, реєстр нарахувань за завершені проживання, фіксація оплат та коригування."
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to="/control/payments">Усі фінанси</Link>
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Нараховано комісій" value={money(metrics.totalAccrued)} />
        <StatCard label="Отримано" value={money(metrics.totalReceived)} />
        <StatCard label="Поточний борг" value={money(metrics.totalDebt)} />
        <StatCard
          label="Прострочено"
          value={money(metrics.totalOverdue)}
          hint={`Базова ставка: ${app.settings.commissionPct}%`}
        />
      </div>

      <Panel title="Базова ставка комісії платформи">
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const val = Number(globalPct);
            if (!Number.isFinite(val) || val < 0 || val > 50) {
              toast.error("Ставка має бути від 0% до 50%");
              return;
            }
            store.updateSettings({ commissionPct: val });
            toast.success(`Базову комісію оновлено до ${val}% (для майбутніх бронювань)`);
          }}
        >
          <Field label="Глобальна ставка, % (застосовується до майбутніх бронювань)">
            <input
              type="number"
              step="0.1"
              min={0}
              max={50}
              value={globalPct}
              onChange={(e) => setGlobalPct(e.target.value)}
              className={`${inputClass} w-44`}
            />
          </Field>
          <Button type="submit">Оновити ставку</Button>
        </form>
      </Panel>

      <DataTable<CommissionEntry>
        rows={entries}
        getId={(e) => e.id}
        search={(e) => {
          const host = app.users.find((u) => u.id === e.hostId || (e.hostUid && u.uid === e.hostUid));
          const listing = app.listings.find((l) => l.id === e.listingId);
          return `${e.id} ${e.bookingId} ${host?.name ?? ""} ${listing?.title ?? ""}`;
        }}
        searchPlaceholder="Пошук за бронюванням, власником або об'єктом..."
        filters={[
          {
            key: "status",
            label: "Статус",
            get: (e) => e.status,
            options: Object.entries(COMMISSION_STATUS_LABELS).map(([value, label]) => ({
              value,
              label,
            })),
          },
        ]}
        columns={[
          {
            key: "booking",
            header: "Бронювання / Власник",
            cell: (e) => {
              const host = app.users.find(
                (u) => u.id === e.hostId || (e.hostUid && u.uid === e.hostUid),
              );
              const listing = app.listings.find((l) => l.id === e.listingId);
              return (
                <div>
                  <p className="font-medium text-foreground">{listing?.title ?? e.listingId}</p>
                  <p className="text-xs text-muted-foreground">
                    {e.bookingId} · {host?.name ?? e.hostId}
                  </p>
                </div>
              );
            },
          },
          {
            key: "amount",
            header: "Нараховано / Ставка",
            sort: (e) => e.commissionAmount,
            cell: (e) => (
              <div className="tabular text-xs">
                <p className="font-semibold">{money(e.commissionAmount, e.currency)}</p>
                <p className="text-muted-foreground">
                  {e.commissionPct}% від {money(e.bookingTotal, e.currency)}
                </p>
              </div>
            ),
          },
          {
            key: "paid",
            header: "Сплачено / Залишок",
            cell: (e) => {
              const debt = Math.max(0, e.commissionAmount - e.paidAmount);
              return (
                <div className="tabular text-xs">
                  <p className="text-success">{money(e.paidAmount, e.currency)}</p>
                  <p className={debt > 0 ? "text-foreground" : "text-muted-foreground"}>
                    Залишок: {money(debt, e.currency)}
                  </p>
                </div>
              );
            },
          },
          {
            key: "dueAt",
            header: "Термін",
            sort: (e) => e.dueAt,
            cell: (e) => <span className="tabular text-xs">{fmtDate(e.dueAt)}</span>,
          },
          {
            key: "status",
            header: "Статус",
            cell: (e) => <CommissionStatusPill status={e.status} />,
          },
          {
            key: "actions",
            header: "Дії",
            cell: (e) => {
              const remaining = Math.max(0, e.commissionAmount - e.paidAmount);
              return (
                <div className="flex flex-wrap gap-1.5">
                  {remaining > 0 && e.status !== "cancelled" && e.status !== "waived" && (
                    <Button
                      size="sm"
                      onClick={() => {
                        setPayEntry(e);
                        setPayAmount(String(remaining));
                        setPayDate(toISODate(new Date()));
                        setPayRef("");
                        setPayNote("");
                      }}
                    >
                      Зафіксувати оплату
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setAdjustEntry(e);
                      setAdjustAmount(String(e.commissionAmount));
                      setAdjustReason("");
                    }}
                  >
                    Коригувати
                  </Button>
                </div>
              );
            },
          },
        ]}
      />

      {entries.length === 0 && (
        <Empty
          title="Нарахувань комісії поки немає"
          text="Комісія нараховується автоматично після підтвердження завершеного проживання."
        />
      )}

      {/* Pay dialog */}
      <Dialog open={Boolean(payEntry)} onOpenChange={(o) => !o && setPayEntry(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Підтвердити отримання комісії</DialogTitle>
            <DialogDescription>Бронювання {payEntry?.bookingId}</DialogDescription>
          </DialogHeader>
          {payEntry && (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                try {
                  store.recordCommissionPayment(payEntry.id, {
                    amount: Number(payAmount),
                    paymentDate: payDate,
                    reference: payRef,
                    note: payNote,
                  });
                  setPayEntry(null);
                  toast.success("Оплату комісії зафіксовано");
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Помилка фіксації оплати");
                }
              }}
            >
              <Field label={`Сума (${payEntry.currency})`}>
                <input
                  type="number"
                  required
                  min={1}
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="Дата отримання">
                <input
                  type="date"
                  required
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="Банківський референс">
                <input
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder="№ квитанції"
                  className={inputClass}
                />
              </Field>
              <Field label="Коментар">
                <input
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  className={inputClass}
                />
              </Field>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setPayEntry(null)}>
                  Скасувати
                </Button>
                <Button type="submit">Підтвердити</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Adjust dialog */}
      <Dialog open={Boolean(adjustEntry)} onOpenChange={(o) => !o && setAdjustEntry(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Скоригувати комісію</DialogTitle>
            <DialogDescription>Бронювання {adjustEntry?.bookingId}</DialogDescription>
          </DialogHeader>
          {adjustEntry && (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                try {
                  store.adjustCommissionEntry(adjustEntry.id, Number(adjustAmount), adjustReason);
                  setAdjustEntry(null);
                  toast.success("Комісію скориговано");
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Помилка коригування");
                }
              }}
            >
              <Field label={`Нова сума комісії (${adjustEntry.currency}, 0 — анулювати)`}>
                <input
                  type="number"
                  required
                  min={0}
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="Причина коригування">
                <textarea
                  required
                  minLength={3}
                  rows={3}
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className={`${inputClass} h-auto py-2`}
                />
              </Field>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setAdjustEntry(null)}>
                  Скасувати
                </Button>
                <Button type="submit">Зберегти</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. CONTROL PAYOUTS (Виплати власникам)
// ---------------------------------------------------------------------------
export function ControlPayouts() {
  const app = store.useApp();
  const [integrations, setIntegrations] = useState<IntegrationStatusResponse | null>(null);
  const [target, setTarget] = useState<PayoutRequest | null>(null);
  const [decision, setDecision] = useState<"paid" | "rejected">("paid");
  const [providerRef, setProviderRef] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    void fetchIntegrationsStatus()
      .then((res) => setIntegrations(res))
      .catch(() => {});
  }, []);

  const payouts = app.payoutRequests ?? [];
  const pendingSum = payouts
    .filter((p) => p.status === "requested" || p.status === "approved" || p.status === "processing")
    .reduce((s, p) => s + p.amount, 0);
  const paidSum = payouts
    .filter((p) => p.status === "paid")
    .reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Виплати власникам"
        description="Реєстр заявок на виплату, підтвердження банківських переказів із референсом квитанції та стан інтеграції API виплат."
      />

      <div className="rounded-lg border bg-muted/35 p-4 text-xs leading-relaxed text-muted-foreground">
        <p className="font-semibold text-foreground">
          Статус автоматичних виплат:{" "}
          {integrations?.automatedPayoutsAvailable
            ? "Підключено зовнішній API виплат"
            : "Автоматичний API виплат не активовано (ручне підтвердження переказу)"}
        </p>
        <p className="mt-1">
          {integrations?.notice ??
            "За поточною моделлю ROVVELA гості розраховуються за проживання напряму з власниками. Для історичних чи сервісних виплат доступний облік заявок і ручна фіксація банківського переказу з номером квитанції."}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Усього заявок" value={payouts.length} />
        <StatCard label="В очікуванні" value={money(pendingSum)} />
        <StatCard label="Виплачено" value={money(paidSum)} />
      </div>

      {payouts.length === 0 ? (
        <Empty
          title="Заявок на виплату немає"
          text="Усі створені власниками заявки на виплату відображатимуться тут із реквізитами IBAN/картки та історією обробки."
        />
      ) : (
        <DataTable<PayoutRequest>
          rows={payouts}
          getId={(r) => r.id}
          search={(r) => `${r.id} ${r.recipientName} ${r.destination}`}
          filters={[
            {
              key: "status",
              label: "Статус",
              get: (r) => r.status,
              options: [
                { value: "requested", label: "Очікує" },
                { value: "approved", label: "Схвалено" },
                { value: "processing", label: "В обробці" },
                { value: "paid", label: "Виплачено" },
                { value: "rejected", label: "Відхилено" },
              ],
            },
          ]}
          columns={[
            {
              key: "recipient",
              header: "Отримувач / Реквізити",
              cell: (r) => (
                <div>
                  <p className="font-medium text-foreground">{r.recipientName}</p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {r.method.toUpperCase()} · {r.destination}
                  </p>
                </div>
              ),
            },
            {
              key: "amount",
              header: "Сума",
              sort: (r) => r.amount,
              cell: (r) => <span className="tabular font-semibold">{money(r.amount, r.currency)}</span>,
            },
            {
              key: "requestedAt",
              header: "Створено",
              sort: (r) => r.requestedAt,
              cell: (r) => <span className="tabular text-xs">{fmtDateTime(r.requestedAt)}</span>,
            },
            {
              key: "status",
              header: "Статус",
              cell: (r) => (
                <Pill
                  tone={
                    r.status === "paid"
                      ? "success"
                      : r.status === "rejected"
                        ? "danger"
                        : "warning"
                  }
                >
                  {r.status}
                </Pill>
              ),
            },
            {
              key: "actions",
              header: "Дії",
              cell: (r) =>
                r.status === "requested" || r.status === "approved" ? (
                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      onClick={() => {
                        setTarget(r);
                        setDecision("paid");
                        setProviderRef("");
                        setNote("");
                      }}
                    >
                      Підтвердити переказ
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setTarget(r);
                        setDecision("rejected");
                        setProviderRef("");
                        setNote("");
                      }}
                    >
                      Відхилити
                    </Button>
                  </div>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    {r.transferRef || r.note || "Оброблено"}
                  </span>
                ),
            },
          ]}
        />
      )}

      <Dialog open={Boolean(target)} onOpenChange={(o) => !o && setTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {decision === "paid" ? "Підтвердити виплату" : "Відхилити заявку на виплату"}
            </DialogTitle>
            <DialogDescription>
              {target?.recipientName} · {target ? money(target.amount, target.currency) : ""}
            </DialogDescription>
          </DialogHeader>
          {target && (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                try {
                  store.processPayoutRequest(target.id, decision, {
                    ...(note.trim() ? { note: note.trim() } : {}),
                    ...(providerRef.trim() ? { transferRef: providerRef.trim() } : {}),
                  });
                  setTarget(null);
                  toast.success(
                    decision === "paid" ? "Виплату підтверджено" : "Заявку на виплату відхилено",
                  );
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Помилка обробки виплати");
                }
              }}
            >
              {decision === "paid" && (
                <Field label="Номер банківської квитанції / референс">
                  <input
                    required
                    value={providerRef}
                    onChange={(e) => setProviderRef(e.target.value)}
                    placeholder="Наприклад: BANK-2026-00142"
                    className={inputClass}
                  />
                </Field>
              )}
              <Field label={decision === "rejected" ? "Причина відхилення" : "Коментар"}>
                <input
                  required={decision === "rejected"}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Коментар для журналу аудиту"
                  className={inputClass}
                />
              </Field>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setTarget(null)}>
                  Скасувати
                </Button>
                <Button type="submit" variant={decision === "rejected" ? "destructive" : "default"}>
                  {decision === "paid" ? "Позначити виплаченою" : "Відхилити"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
