import { Link } from "@tanstack/react-router";
import {
  Building2,
  CalendarRange,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Edit3,
  Eye,
  Percent,
  Play,
  Receipt,
  Scale,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { CATEGORY_MAP } from "@/modules/shared/catalog";
import { fmtDate, fmtDateTime, money, toISODate } from "@/modules/shared/format";
import {
  calcControlCommissionMetrics,
  resolveEffectiveCommissionPct,
} from "@/modules/shared/pricing";
import { evaluateListingSafety, type Decision } from "@/modules/shared/rules";
import {
  adjustCommissionEntry,
  adminIssueRefund,
  adminUpdateListing,
  moderate,
  processPayoutRequest,
  recordCommissionPayment,
  resolveBookingDispute,
  runStayAndCommissionAutomation,
  setPaymentStatus,
  updateListingCommissionOverride,
  useApp,
} from "@/modules/shared/store";
import type { Booking, CommissionEntry, Listing, PayoutRequest } from "@/modules/shared/types";
import { ConfirmDialog, type PendingAction } from "@/modules/shared/ui/confirm";
import {
  BookingStatusText,
  CommissionStatusText,
  EmptyView,
  FieldRow,
  ListingStatusText,
  MetricStrip,
  PageTitle,
  PhotoFrame,
  SearchField,
  SegmentedFilter,
  StatusText,
  Surface,
  WorkspacePage,
  wsInput,
  wsSelect,
  wsTextarea,
} from "../core/ui";

/* ============================================================================
 * 5. ОБ'ЄКТИ — Global Platform Inventory Table
 * ==========================================================================*/
export function ControlListingsPage() {
  const app = useApp();
  const [statusFilter, setStatusFilter] = useState<
    "all" | "published" | "moderation" | "paused" | "blocked"
  >("all");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Listing | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editComm, setEditComm] = useState("");
  const [confirmAction, setConfirmAction] = useState<PendingAction | null>(null);

  const listings = app.listings.filter((l) => l.status !== "deleted");
  const visible = listings.filter((l) => {
    if (statusFilter === "published" && l.status !== "published") return false;
    if (
      statusFilter === "moderation" &&
      !["pending", "moderation", "needs_fixes"].includes(l.status)
    )
      return false;
    if (statusFilter === "paused" && l.status !== "paused") return false;
    if (statusFilter === "blocked" && !["blocked", "rejected"].includes(l.status)) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      if (!`${l.title} ${l.city} ${l.id}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const openEdit = (l: Listing) => {
    setEditing(l);
    setEditTitle(l.title);
    setEditPrice(String(l.price));
    setEditComm(l.commissionOverridePct != null ? String(l.commissionOverridePct) : "");
  };

  const applyModDecision = (
    l: Listing,
    decision: Decision,
    label: string,
    needsReason: boolean,
  ) => {
    setConfirmAction({
      title: `${label}: ${l.title}`,
      description: "Статус об'єкта буде оновлено та записано в аудит.",
      confirmLabel: label,
      destructive: decision === "block" || decision === "reject",
      ...(needsReason ? { reasonLabel: "Коментар адміністратора (мін. 5 символів)" } : {}),
      onConfirm: (reason) => {
        moderate(l.id, decision, reason || label);
        toast.success("Статус об'єкта оновлено");
      },
    });
  };

  return (
    <WorkspacePage>
      <PageTitle
        title="Усі об'єкти платформи"
        subtitle="Керування каталогом ROVVELA, індивідуальними ставками комісій та статусами публікації."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedFilter
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: "all", label: "Усі", count: listings.length },
            {
              value: "published",
              label: "Активні",
              count: listings.filter((l) => l.status === "published").length,
            },
            {
              value: "moderation",
              label: "Модерація",
              count: listings.filter((l) =>
                ["pending", "moderation", "needs_fixes"].includes(l.status),
              ).length,
            },
            {
              value: "paused",
              label: "Пауза",
              count: listings.filter((l) => l.status === "paused").length,
            },
            {
              value: "blocked",
              label: "Заблоковані",
              count: listings.filter((l) => ["blocked", "rejected"].includes(l.status)).length,
            },
          ]}
        />
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Пошук об'єкта або міста…"
          className="sm:w-64"
        />
      </div>

      <Surface noPadding>
        {visible.length === 0 ? (
          <EmptyView
            icon={Building2}
            title={listings.length === 0 ? "Поки що немає об'єктів" : "Об'єктів не знайдено"}
            {...(listings.length === 0
              ? {
                  description:
                    "Щойно власники додадуть реальні об'єкти, вони з'являться у цьому списку.",
                }
              : {})}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Об&apos;єкт</th>
                  <th className="px-4 py-3">Власник</th>
                  <th className="px-4 py-3">Статус</th>
                  <th className="px-4 py-3 text-right">Ціна</th>
                  <th className="px-4 py-3 text-right">Комісія</th>
                  <th className="px-5 py-3 text-right">Дії</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((l) => {
                  const host = app.users.find((u) => u.id === l.hostId);
                  const effPct = resolveEffectiveCommissionPct(app.settings, l, host);
                  return (
                    <tr key={l.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <PhotoFrame
                            src={l.photos[0]}
                            alt={l.title}
                            className="size-10 shrink-0 rounded-md"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900">{l.title}</p>
                            <p className="text-xs text-slate-500">
                              {CATEGORY_MAP[l.category]?.label} · {l.city}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {host?.name ?? l.hostId}
                      </td>
                      <td className="px-4 py-3.5">
                        <ListingStatusText status={l.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums font-medium">
                        {money(l.price, l.currency)}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums text-xs text-slate-600">
                        {effPct}%
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="ghost" asChild>
                            <Link to="/listing/$id" params={{ id: l.id }}>
                              <Eye className="size-3.5" />
                            </Link>
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => openEdit(l)}>
                            <Edit3 className="size-3.5" />
                          </Button>
                          {l.status === "published" ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => applyModDecision(l, "pause", "Призупинити", true)}
                            >
                              Пауза
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-emerald-700"
                              onClick={() => applyModDecision(l, "restore", "Опублікувати", false)}
                            >
                              Опублікувати
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Surface>

      <Dialog open={Boolean(editing)} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogTitle>Редагування об&apos;єкта</DialogTitle>
          <DialogDescription>{editing?.id}</DialogDescription>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editing) return;
              try {
                adminUpdateListing(editing.id, {
                  title: editTitle.trim(),
                  price: Number(editPrice),
                });
                const commVal = editComm.trim() === "" ? null : Number(editComm);
                updateListingCommissionOverride(editing.id, commVal, "Оновлення адміном");
                toast.success("Параметри об'єкта збережено");
                setEditing(null);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : "Помилка збереження");
              }
            }}
            className="mt-3 space-y-4"
          >
            <FieldRow label="Назва об'єкта">
              <input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className={wsInput}
              />
            </FieldRow>
            <FieldRow label="Базова ціна за ніч">
              <input
                type="number"
                min={1}
                value={editPrice}
                onChange={(e) => setEditPrice(e.target.value)}
                className={wsInput}
              />
            </FieldRow>
            <FieldRow label="Індивідуальна комісія об'єкта (%) — порожньо = за правилом">
              <input
                type="number"
                step="0.5"
                min={0}
                max={50}
                value={editComm}
                onChange={(e) => setEditComm(e.target.value)}
                className={wsInput}
              />
            </FieldRow>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Скасувати
              </Button>
              <Button type="submit" className="bg-slate-900 text-white hover:bg-slate-800">
                Зберегти
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog action={confirmAction} onClose={() => setConfirmAction(null)} />
    </WorkspacePage>
  );
}

/* ============================================================================
 * 6. МОДЕРАЦІЯ — Listing Moderation Workbench
 * ==========================================================================*/
export function ControlModerationPage() {
  const app = useApp();
  const [confirmAction, setConfirmAction] = useState<PendingAction | null>(null);

  const queue = app.listings.filter((l) =>
    ["pending", "moderation", "needs_fixes"].includes(l.status),
  );

  const runDecision = (l: Listing, decision: Decision, label: string, needsReason: boolean) => {
    setConfirmAction({
      title: `${label}: ${l.title}`,
      description: "Власник отримає сповіщення з вашим рішенням.",
      confirmLabel: label,
      destructive: decision === "reject" || decision === "block",
      ...(needsReason ? { reasonLabel: "Коментар для власника (мін. 5 символів)" } : {}),
      onConfirm: (reason) => {
        moderate(l.id, decision, reason || "Схвалено модератором");
        toast.success(`Рішення «${label}» застосовано`);
      },
    });
  };

  return (
    <WorkspacePage>
      <PageTitle
        title="Модерація оголошень"
        subtitle="Перевіряйте нові та оновлені об'єкти перед публікацією в каталозі ROVVELA."
      />

      {queue.length === 0 ? (
        <Surface>
          <EmptyView
            icon={ClipboardCheck}
            title="Черга модерації порожня"
            description="Усі об'єкти на даний момент перевірені."
          />
        </Surface>
      ) : (
        <div className="space-y-4">
          {queue.map((l) => {
            const safety = evaluateListingSafety(l, app.settings, {
              existingListings: app.listings,
              editingListingId: l.id,
            });
            const host = app.users.find((u) => u.id === l.hostId);
            return (
              <Surface key={l.id}>
                <div className="grid gap-5 lg:grid-cols-[240px_1fr]">
                  <div className="space-y-2">
                    <PhotoFrame
                      src={l.photos[0]}
                      alt={l.title}
                      className="aspect-[4/3] w-full rounded-lg"
                    />
                    <p className="text-xs text-slate-500 tabular-nums">
                      Фото: {l.photos.length} · Зручностей: {l.amenities.length}
                    </p>
                  </div>
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <ListingStatusText status={l.status} />
                          <span>·</span>
                          <span>{CATEGORY_MAP[l.category]?.label}</span>
                          <span>·</span>
                          <span>{l.city}</span>
                        </div>
                        <h3 className="mt-1 font-display text-lg font-semibold text-slate-950">
                          {l.title}
                        </h3>
                      </div>
                      <span className="font-display text-lg font-semibold tabular-nums text-slate-950">
                        {money(l.price, l.currency)}/ніч
                      </span>
                    </div>

                    <p className="text-sm leading-relaxed text-slate-700">{l.description}</p>
                    <p className="text-xs text-slate-500">
                      Власник: <strong className="text-slate-800">{host?.name ?? l.hostId}</strong>{" "}
                      · Адреса: {l.address}
                    </p>

                    {safety.reasons.length > 0 && (
                      <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                        <p className="font-semibold">Автоматична перевірка виявила зауваження:</p>
                        <ul className="mt-1 list-disc pl-4 space-y-0.5">
                          {safety.reasons.map((r) => (
                            <li key={r}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                      <Button
                        size="sm"
                        className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                        onClick={() => runDecision(l, "approve", "Схвалити та опублікувати", false)}
                      >
                        <CheckCircle2 className="size-4" /> Схвалити
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => runDecision(l, "fixes", "Запросити виправлення", true)}
                      >
                        На доопрацювання
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-rose-700 hover:bg-rose-50"
                        onClick={() => runDecision(l, "reject", "Відхилити", true)}
                      >
                        Відхилити
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-rose-700 hover:bg-rose-50"
                        onClick={() => runDecision(l, "block", "Заблокувати", true)}
                      >
                        Заблокувати
                      </Button>
                    </div>
                  </div>
                </div>
              </Surface>
            );
          })}
        </div>
      )}

      <ConfirmDialog action={confirmAction} onClose={() => setConfirmAction(null)} />
    </WorkspacePage>
  );
}

/* ============================================================================
 * 7. БРОНЮВАННЯ — Global Bookings & Dispute Resolution
 * ==========================================================================*/
export function ControlBookingsPage() {
  const app = useApp();
  const [filter, setFilter] = useState<"all" | "active" | "disputed" | "completed" | "cancelled">(
    "all",
  );
  const [query, setQuery] = useState("");
  const [disputeTarget, setDisputeTarget] = useState<Booking | null>(null);
  const [finalStatus, setFinalStatus] = useState<"completed" | "cancelled" | "no_show">(
    "completed",
  );
  const [resolutionText, setResolutionText] = useState("");
  const [refundTarget, setRefundTarget] = useState<Booking | null>(null);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");

  const live = app.bookings
    .filter((b) => !b.isTest)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const activeBookingStatuses = [
    "pending",
    "awaiting_payment",
    "confirmed",
    "checked_in",
    "awaiting_stay_confirmation",
  ];
  const visible = live.filter((b) => {
    if (filter === "active" && !activeBookingStatuses.includes(b.status)) return false;
    if (filter === "disputed" && b.status !== "needs_review" && !b.disputeOpenedAt) return false;
    if (filter === "completed" && b.status !== "completed") return false;
    if (filter === "cancelled" && !["cancelled", "rejected", "no_show"].includes(b.status))
      return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      const l = app.listings.find((x) => x.id === b.listingId);
      if (!`${b.id} ${l?.title ?? ""}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  return (
    <WorkspacePage>
      <PageTitle
        title="Усі бронювання"
        subtitle="Моніторинг бронювань, розв'язання спорів між гостями й власниками та оформлення повернень."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedFilter
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "Усі", count: live.length },
            {
              value: "active",
              label: "Активні",
              count: live.filter((b) => activeBookingStatuses.includes(b.status)).length,
            },
            {
              value: "disputed",
              label: "Спірні",
              count: live.filter((b) => b.status === "needs_review" || Boolean(b.disputeOpenedAt))
                .length,
            },
            {
              value: "completed",
              label: "Завершені",
              count: live.filter((b) => b.status === "completed").length,
            },
            {
              value: "cancelled",
              label: "Скасовані",
              count: live.filter((b) => ["cancelled", "rejected", "no_show"].includes(b.status))
                .length,
            },
          ]}
        />
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Пошук бронювання…"
          className="sm:w-64"
        />
      </div>

      <Surface noPadding>
        {visible.length === 0 ? (
          <EmptyView icon={CalendarRange} title="Бронювань не знайдено" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Об&apos;єкт / ID</th>
                  <th className="px-4 py-3">Дати</th>
                  <th className="px-4 py-3">Статус</th>
                  <th className="px-4 py-3 text-right">Сума</th>
                  <th className="px-4 py-3 text-right">Комісія</th>
                  <th className="px-5 py-3 text-right">Дії</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((b) => {
                  const l = app.listings.find((x) => x.id === b.listingId);
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{l?.title ?? b.listingId}</p>
                        <p className="text-xs text-slate-500 tabular-nums">#{b.id.slice(0, 8)}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs tabular-nums text-slate-600 whitespace-nowrap">
                        {fmtDate(b.from, false)} – {fmtDate(b.to)}
                      </td>
                      <td className="px-4 py-3.5">
                        <BookingStatusText status={b.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums font-semibold">
                        {money(b.total, b.currency ?? "UAH")}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums text-xs text-slate-600">
                        {money(b.commission, b.currency ?? "UAH")}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setDisputeTarget(b);
                              setResolutionText("");
                            }}
                          >
                            <Scale className="size-3.5" /> Рішення
                          </Button>
                          {b.paymentStatus === "paid" &&
                            app.payments.some(
                              (p) =>
                                p.bookingId === b.id &&
                                p.type === "payment" &&
                                p.status === "success",
                            ) && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setRefundTarget(b);
                                  setRefundAmount(String(b.total));
                                  setRefundReason("");
                                }}
                              >
                                Повернення
                              </Button>
                            )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Surface>

      {/* Dispute Resolution Modal */}
      <Dialog open={Boolean(disputeTarget)} onOpenChange={(o) => !o && setDisputeTarget(null)}>
        <DialogContent>
          <DialogTitle>Рішення адміністратора — #{disputeTarget?.id.slice(0, 8)}</DialogTitle>
          <DialogDescription>
            {disputeTarget?.disputeReason
              ? `Причина спору: ${disputeTarget.disputeReason}`
              : "Фінальне рішення оновлює статус бронювання та комісійні нарахування."}
          </DialogDescription>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!disputeTarget) return;
              try {
                resolveBookingDispute(disputeTarget.id, finalStatus, resolutionText);
                toast.success("Рішення зафіксовано");
                setDisputeTarget(null);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : "Помилка");
              }
            }}
            className="mt-3 space-y-4"
          >
            <FieldRow label="Підсумковий статус">
              <select
                value={finalStatus}
                onChange={(e) =>
                  setFinalStatus(e.target.value as "completed" | "cancelled" | "no_show")
                }
                className={wsSelect}
              >
                <option value="completed">Завершено (проживання відбулось)</option>
                <option value="cancelled">Скасовано</option>
                <option value="no_show">Незаїзд гостя (no-show)</option>
              </select>
            </FieldRow>
            <FieldRow label="Обґрунтування (мін. 5 символів)">
              <textarea
                required
                minLength={5}
                rows={3}
                value={resolutionText}
                onChange={(e) => setResolutionText(e.target.value)}
                className={wsTextarea}
              />
            </FieldRow>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDisputeTarget(null)}>
                Скасувати
              </Button>
              <Button type="submit" className="bg-slate-900 text-white hover:bg-slate-800">
                Застосувати рішення
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Refund Modal */}
      <Dialog open={Boolean(refundTarget)} onOpenChange={(o) => !o && setRefundTarget(null)}>
        <DialogContent>
          <DialogTitle>Оформити повернення коштів</DialogTitle>
          <DialogDescription>Бронювання #{refundTarget?.id.slice(0, 8)}</DialogDescription>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!refundTarget) return;
              void adminIssueRefund(refundTarget.id, Number(refundAmount), refundReason)
                .then(() => {
                  toast.success("Повернення зафіксовано");
                  setRefundTarget(null);
                })
                .catch((err) =>
                  toast.error(err instanceof Error ? err.message : "Помилка повернення"),
                );
            }}
            className="mt-3 space-y-4"
          >
            <FieldRow label="Сума повернення (UAH)">
              <input
                type="number"
                required
                min={1}
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                className={wsInput}
              />
            </FieldRow>
            <FieldRow label="Причина повернення">
              <input
                required
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                className={wsInput}
              />
            </FieldRow>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setRefundTarget(null)}>
                Скасувати
              </Button>
              <Button type="submit" variant="destructive">
                Підтвердити повернення
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </WorkspacePage>
  );
}

/* ============================================================================
 * 8. КОМІСІЇ — Platform Commission Ledger, Reconciliation & Adjustments
 * ==========================================================================*/
export function ControlCommissionsPage() {
  const app = useApp();
  const [statusFilter, setStatusFilter] = useState<"all" | "unpaid" | "overdue" | "paid">("all");
  const [payEntry, setPayEntry] = useState<CommissionEntry | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payRef, setPayRef] = useState("");
  const [payNote, setPayNote] = useState("");
  const [adjEntry, setAdjEntry] = useState<CommissionEntry | null>(null);
  const [adjAmount, setAdjAmount] = useState("");
  const [adjReason, setAdjReason] = useState("");

  const entries = (app.commissionEntries ?? [])
    .filter((c) => !c.isTest)
    .sort((a, b) => b.accruedAt.localeCompare(a.accruedAt));
  const metrics = calcControlCommissionMetrics(
    app.bookings.filter((b) => !b.isTest),
    entries,
    app.commissionPayments ?? [],
  );

  const visible = entries.filter((c) => {
    const remaining = Math.max(0, c.commissionAmount - c.paidAmount);
    if (statusFilter === "unpaid")
      return (
        ["unpaid", "partial", "accrued", "partially_paid", "adjusted"].includes(c.status) &&
        remaining > 0
      );
    if (statusFilter === "overdue") return c.status === "overdue";
    if (statusFilter === "paid") return ["paid", "waived"].includes(c.status) || remaining === 0;
    return true;
  });

  return (
    <WorkspacePage>
      <PageTitle
        title="Комісії ROVVELA"
        subtitle="Нарахування за фактично завершеними проживаннями, звірка переказів власників та історія змін ставок."
        actions={
          <Button
            size="sm"
            className="bg-slate-900 text-white hover:bg-slate-800"
            onClick={() => {
              const res = runStayAndCommissionAutomation();
              toast.success(
                `Перевірено: прострочень ${res.markedOverdue}, нагадувань ${res.commissionReminders}`,
              );
            }}
          >
            <Play className="size-3.5" /> Запустити перевірку прострочень
          </Button>
        }
      />

      <MetricStrip
        columns={4}
        items={[
          { label: "Усього нараховано", value: money(metrics.totalAccrued) },
          { label: "Отримано оплат", value: money(metrics.totalReceived), tone: "positive" },
          { label: "Загальний баланс до сплати", value: money(metrics.totalDebt), tone: "warning" },
          {
            label: "Прострочена заборгованість",
            value: money(metrics.totalOverdue),
            tone: metrics.totalOverdue > 0 ? "danger" : "default",
          },
        ]}
      />

      <SegmentedFilter
        value={statusFilter}
        onChange={setStatusFilter}
        options={[
          { value: "all", label: "Усі", count: entries.length },
          {
            value: "unpaid",
            label: "Очікують оплати",
            count: entries.filter(
              (c) =>
                ["unpaid", "partial", "accrued", "partially_paid", "adjusted"].includes(c.status) &&
                c.commissionAmount > c.paidAmount,
            ).length,
          },
          {
            value: "overdue",
            label: "Прострочені",
            count: entries.filter((c) => c.status === "overdue").length,
          },
          {
            value: "paid",
            label: "Сплачені",
            count: entries.filter((c) => ["paid", "waived"].includes(c.status)).length,
          },
        ]}
      />

      <Surface noPadding>
        {visible.length === 0 ? (
          <EmptyView icon={Percent} title="Записів комісій немає" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Власник / Бронювання</th>
                  <th className="px-4 py-3">Термін</th>
                  <th className="px-4 py-3">Статус</th>
                  <th className="px-4 py-3 text-right">Нараховано</th>
                  <th className="px-4 py-3 text-right">Залишок</th>
                  <th className="px-5 py-3 text-right">Дії</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((c) => {
                  const host = app.users.find((u) => u.id === c.hostId);
                  const remaining = Math.max(0, c.commissionAmount - c.paidAmount);
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{host?.name ?? c.hostId}</p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          #{c.bookingId.slice(0, 8)} · ставка {c.commissionPct}%
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs tabular-nums text-slate-600">
                        до {fmtDate(c.dueAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <CommissionStatusText status={c.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums">
                        {money(c.commissionAmount, c.currency)}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums font-semibold">
                        {money(remaining, c.currency)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex justify-end gap-1.5">
                          {remaining > 0 && (
                            <Button
                              size="sm"
                              className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                              onClick={() => {
                                setPayEntry(c);
                                setPayAmount(String(remaining));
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
                              setAdjEntry(c);
                              setAdjAmount(String(c.commissionAmount));
                              setAdjReason("");
                            }}
                          >
                            Коригувати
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
      </Surface>

      {/* Record Commission Payment */}
      <Dialog open={Boolean(payEntry)} onOpenChange={(o) => !o && setPayEntry(null)}>
        <DialogContent>
          <DialogTitle>Підтвердити отримання комісії</DialogTitle>
          <DialogDescription>Бронювання #{payEntry?.bookingId.slice(0, 8)}</DialogDescription>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!payEntry) return;
              try {
                recordCommissionPayment(payEntry.id, {
                  amount: Number(payAmount),
                  paymentDate: toISODate(new Date()),
                  reference: payRef,
                  note: payNote,
                });
                toast.success("Оплату комісії зафіксовано");
                setPayEntry(null);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : "Помилка фіксації");
              }
            }}
            className="mt-3 space-y-4"
          >
            <FieldRow label="Сума переказу (UAH)">
              <input
                type="number"
                required
                min={1}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className={wsInput}
              />
            </FieldRow>
            <FieldRow label="Банківський референс / номер квитанції">
              <input
                required
                minLength={3}
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                placeholder="PB-2026-001294"
                className={wsInput}
              />
            </FieldRow>
            <FieldRow label="Примітка">
              <input
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
                className={wsInput}
              />
            </FieldRow>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setPayEntry(null)}>
                Скасувати
              </Button>
              <Button type="submit" className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
                Підтвердити оплату
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Adjust Commission Entry */}
      <Dialog open={Boolean(adjEntry)} onOpenChange={(o) => !o && setAdjEntry(null)}>
        <DialogContent>
          <DialogTitle>Ручне коригування комісії</DialogTitle>
          <DialogDescription>
            Усі коригування обов&apos;язково фіксуються з причиною в аудиті.
          </DialogDescription>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!adjEntry) return;
              try {
                adjustCommissionEntry(adjEntry.id, Number(adjAmount), adjReason);
                toast.success("Суму комісії скориговано");
                setAdjEntry(null);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : "Помилка коригування");
              }
            }}
            className="mt-3 space-y-4"
          >
            <FieldRow label="Нова сума комісії (UAH, 0 = списати)">
              <input
                type="number"
                required
                min={0}
                value={adjAmount}
                onChange={(e) => setAdjAmount(e.target.value)}
                className={wsInput}
              />
            </FieldRow>
            <FieldRow label="Обов'язкова причина коригування">
              <textarea
                required
                minLength={5}
                rows={3}
                value={adjReason}
                onChange={(e) => setAdjReason(e.target.value)}
                className={wsTextarea}
              />
            </FieldRow>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setAdjEntry(null)}>
                Скасувати
              </Button>
              <Button type="submit" className="bg-slate-900 text-white hover:bg-slate-800">
                Зберегти коригування
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </WorkspacePage>
  );
}

/* ============================================================================
 * 9. ПЛАТЕЖІ ТА ВИПЛАТИ — Payments Ledger & Host Payout Processing
 * ==========================================================================*/
export function ControlPaymentsPage({
  defaultTab = "payments",
}: {
  defaultTab?: "payments" | "payouts";
}) {
  const app = useApp();
  const [tab, setTab] = useState<"payments" | "payouts">(defaultTab);
  const [payoutTarget, setPayoutTarget] = useState<PayoutRequest | null>(null);
  const [transferRef, setTransferRef] = useState("");
  const [payoutNote, setPayoutNote] = useState("");

  const payments = useMemo(
    () => app.payments.filter((p) => !p.isTest).sort((a, b) => b.at.localeCompare(a.at)),
    [app.payments],
  );
  const payouts = useMemo(
    () => [...app.payoutRequests].sort((a, b) => b.requestedAt.localeCompare(a.requestedAt)),
    [app.payoutRequests],
  );

  return (
    <WorkspacePage>
      <PageTitle
        title="Платежі та виплати"
        subtitle="Єдиний журнал платіжних операцій платформи та обробка заявок на виплати власникам."
      />

      <SegmentedFilter
        value={tab}
        onChange={setTab}
        options={[
          { value: "payments", label: "Усі платежі", count: payments.length },
          { value: "payouts", label: "Заявки на виплати", count: payouts.length },
        ]}
      />

      {tab === "payments" ? (
        <Surface noPadding>
          {payments.length === 0 ? (
            <EmptyView icon={CreditCard} title="Платежів поки немає" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Дата</th>
                    <th className="px-4 py-3">Сторона / Бронь</th>
                    <th className="px-4 py-3">Тип</th>
                    <th className="px-4 py-3">Статус</th>
                    <th className="px-4 py-3 text-right">Сума</th>
                    <th className="px-5 py-3 text-right">Дія</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3 text-xs tabular-nums text-slate-600">
                        {fmtDateTime(p.at)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{p.party}</p>
                        <p className="font-mono text-xs text-slate-500">
                          #{p.bookingId.slice(0, 8)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">{p.type}</td>
                      <td className="px-4 py-3">
                        <StatusText
                          tone={
                            p.status === "success"
                              ? "positive"
                              : p.status === "failed"
                                ? "danger"
                                : "warning"
                          }
                          label={
                            p.status === "success"
                              ? "Успішно"
                              : p.status === "failed"
                                ? "Помилка"
                                : "Очікує"
                          }
                        />
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold">
                        {money(p.amount, p.currency ?? "UAH")}
                      </td>
                      <td className="px-5 py-3 text-right">
                        {p.status === "pending" && (
                          <div className="flex justify-end gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setPaymentStatus(p.id, "success");
                                toast.success("Платіж підтверджено");
                              }}
                            >
                              Підтвердити
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-rose-700"
                              onClick={() => {
                                setPaymentStatus(p.id, "failed");
                                toast.success("Позначено як відхилений");
                              }}
                            >
                              Відхилити
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Surface>
      ) : (
        <Surface noPadding>
          {payouts.length === 0 ? (
            <EmptyView icon={Receipt} title="Заявок на виплати немає" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Власник / Реквізити</th>
                    <th className="px-4 py-3">Дата запиту</th>
                    <th className="px-4 py-3">Статус</th>
                    <th className="px-4 py-3">Референс</th>
                    <th className="px-4 py-3 text-right">Сума</th>
                    <th className="px-5 py-3 text-right">Обробка</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payouts.map((req) => (
                    <tr key={req.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{req.hostName}</p>
                        <p className="font-mono text-xs text-slate-500">
                          {req.recipientName} · {req.destination}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs tabular-nums text-slate-600">
                        {fmtDate(req.requestedAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusText
                          tone={
                            req.status === "paid"
                              ? "positive"
                              : req.status === "rejected"
                                ? "danger"
                                : "warning"
                          }
                          label={req.status}
                        />
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-500">
                        {req.transferRef || "—"}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums font-semibold">
                        {money(req.amount, req.currency)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {req.status !== "paid" && req.status !== "rejected" && (
                          <div className="flex justify-end gap-1.5">
                            <Button
                              size="sm"
                              className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                              onClick={() => {
                                setPayoutTarget(req);
                                setTransferRef("");
                                setPayoutNote("");
                              }}
                            >
                              Позначити виплаченою
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-rose-700"
                              onClick={() => {
                                try {
                                  processPayoutRequest(req.id, "rejected", {
                                    note: "Відхилено адміністратором",
                                  });
                                  toast.success("Заявку відхилено");
                                } catch (err) {
                                  toast.error(err instanceof Error ? err.message : "Помилка");
                                }
                              }}
                            >
                              Відхилити
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Surface>
      )}

      <Dialog open={Boolean(payoutTarget)} onOpenChange={(o) => !o && setPayoutTarget(null)}>
        <DialogContent>
          <DialogTitle>Підтвердити проведення виплати</DialogTitle>
          <DialogDescription>
            {payoutTarget
              ? `${payoutTarget.hostName} · ${money(payoutTarget.amount, payoutTarget.currency)}`
              : ""}
          </DialogDescription>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!payoutTarget) return;
              try {
                processPayoutRequest(payoutTarget.id, "paid", {
                  transferRef,
                  note: payoutNote,
                });
                toast.success("Виплату позначено як виконану");
                setPayoutTarget(null);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : "Помилка");
              }
            }}
            className="mt-3 space-y-4"
          >
            <FieldRow label="Реальний номер банківського переказу (мін. 4 символи)">
              <input
                required
                minLength={4}
                value={transferRef}
                onChange={(e) => setTransferRef(e.target.value)}
                placeholder="TR-2026-88412"
                className={wsInput}
              />
            </FieldRow>
            <FieldRow label="Примітка">
              <input
                value={payoutNote}
                onChange={(e) => setPayoutNote(e.target.value)}
                className={wsInput}
              />
            </FieldRow>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setPayoutTarget(null)}>
                Скасувати
              </Button>
              <Button type="submit" className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
                Підтвердити виплату
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </WorkspacePage>
  );
}
