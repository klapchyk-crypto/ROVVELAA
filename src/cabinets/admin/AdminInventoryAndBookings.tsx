import { Link } from "@tanstack/react-router";
import {
  Building2,
  CalendarCheck,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  PauseCircle,
  Percent,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  BookingStatusLabel,
  CabinetHeader,
  ConfirmModal,
  EmptyState,
  Field,
  FilterTabs,
  ListingStatusLabel,
  Panel,
  PhotoBox,
  SearchBox,
  fieldInputClass,
  fieldSelectClass,
  fieldTextareaClass,
  fmtRange,
  type ConfirmRequest,
} from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { CATEGORY_MAP } from "@/modules/shared/catalog";
import { money } from "@/modules/shared/format";
import { resolveEffectiveCommissionPct } from "@/modules/shared/pricing";
import { isListingDeleted } from "@/modules/shared/rules";
import {
  adminIssueRefund,
  moderate,
  resolveBookingDispute,
  updateListingCommissionOverride,
  useApp,
} from "@/modules/shared/store";
import type { Booking, Listing } from "@/modules/shared/types";

type AdminListingFilter = "all" | "published" | "moderation" | "paused" | "blocked";

export function AdminListingsPage() {
  const app = useApp();
  const [filter, setFilter] = useState<AdminListingFilter>("all");
  const [query, setQuery] = useState("");
  const [confirmReq, setConfirmReq] = useState<ConfirmRequest | null>(null);
  const [commListing, setCommListing] = useState<Listing | null>(null);
  const [commPct, setCommPct] = useState("");
  const [commReason, setCommReason] = useState("");

  const liveListings = useMemo(
    () =>
      app.listings
        .filter((l) => !l.isDemo && !isListingDeleted(l))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [app.listings],
  );

  const usersById = useMemo(() => new Map(app.users.map((u) => [u.id, u])), [app.users]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return liveListings.filter((l) => {
      if (filter === "published" && l.status !== "published") return false;
      if (
        filter === "moderation" &&
        l.status !== "pending" &&
        l.status !== "moderation" &&
        l.status !== "needs_fixes"
      )
        return false;
      if (filter === "paused" && l.status !== "paused") return false;
      if (filter === "blocked" && l.status !== "blocked" && l.status !== "rejected") return false;
      if (q) {
        const host = usersById.get(l.hostId);
        const hay = `${l.title} ${l.city} ${host?.name ?? ""} ${l.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [liveListings, filter, query, usersById]);

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Об'єкти розміщення"
        subtitle="Усі реальні об'єкти власників із керуванням статусами та індивідуальною комісією."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterTabs<AdminListingFilter>
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "Усі", count: liveListings.length },
            {
              value: "published",
              label: "Опубліковані",
              count: liveListings.filter((l) => l.status === "published").length,
            },
            {
              value: "moderation",
              label: "На перевірці",
              count: liveListings.filter(
                (l) => l.status === "pending" || l.status === "moderation" || l.status === "needs_fixes",
              ).length,
            },
            {
              value: "paused",
              label: "На паузі",
              count: liveListings.filter((l) => l.status === "paused").length,
            },
            {
              value: "blocked",
              label: "Заблоковані",
              count: liveListings.filter((l) => l.status === "blocked" || l.status === "rejected").length,
            },
          ]}
        />
        <SearchBox
          value={query}
          onChange={setQuery}
          placeholder="Назва, місто або власник…"
          className="sm:w-64"
        />
      </div>

      <Panel noPadding>
        {filtered.length === 0 ? (
          <EmptyState
            icon={Building2}
            title={liveListings.length === 0 ? "Поки що немає об'єктів" : "Об'єктів за фільтром не знайдено"}
            description={
              liveListings.length === 0
                ? "Нові оголошення власників з'являться тут автоматично після публікації."
                : "Спробуйте змінити фільтр або пошуковий запит."
            }
          />
        ) : (
          <div className="divide-y divide-neutral-100">
            {filtered.map((l) => {
              const host = usersById.get(l.hostId);
              const pct = resolveEffectiveCommissionPct(app.settings, l, host);
              return (
                <div
                  key={l.id}
                  className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <PhotoBox src={l.photos[0]} alt={l.title} className="h-16 w-24 shrink-0 rounded-lg" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <p className="truncate font-semibold text-neutral-950">{l.title}</p>
                        <ListingStatusLabel status={l.status} />
                      </div>
                      <p className="mt-0.5 text-xs text-neutral-500">
                        {CATEGORY_MAP[l.category]?.label ?? l.category} · {l.city} · Власник:{" "}
                        {host?.name ?? l.hostId}
                      </p>
                      <p className="mt-1 text-xs font-medium text-neutral-800 tabular-nums">
                        {money(l.price, l.currency)}/ніч · Комісія: {pct}%
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {l.status !== "published" && (
                      <Button
                        size="sm"
                        className="bg-slate-900 text-white hover:bg-slate-800"
                        onClick={() => {
                          try {
                            moderate(l.id, "approve", "Опубліковано адміністратором");
                            toast.success("Об'єкт опубліковано");
                          } catch (err) {
                            toast.error(err instanceof Error ? err.message : "Помилка");
                          }
                        }}
                      >
                        <CheckCircle2 className="size-3.5" /> Опублікувати
                      </Button>
                    )}
                    {l.status === "published" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setConfirmReq({
                            title: "Призупинити об'єкт?",
                            description: `«${l.title}» буде тимчасово знято з публічного каталогу.`,
                            confirmLabel: "Призупинити",
                            reasonLabel: "Причина",
                            onConfirm: (note) => {
                              moderate(l.id, "pause", note || "Призупинено адміністратором");
                              toast.success("Об'єкт призупинено");
                            },
                          })
                        }
                      >
                        <PauseCircle className="size-3.5" /> Пауза
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setCommListing(l);
                        setCommPct(l.commissionOverridePct != null ? String(l.commissionOverridePct) : "");
                        setCommReason("");
                      }}
                    >
                      <Percent className="size-3.5" /> Комісія
                    </Button>
                    <Link
                      to="/listing/$id"
                      params={{ id: l.id }}
                      className="inline-flex items-center p-2 text-neutral-500 hover:text-neutral-950"
                      title="Відкрити сторінку об'єкта"
                    >
                      <ExternalLink className="size-4" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      <Dialog open={Boolean(commListing)} onOpenChange={(o) => !o && setCommListing(null)}>
        <DialogContent className="max-w-md">
          <DialogTitle>Індивідуальна комісія об'єкта</DialogTitle>
          <DialogDescription>
            {commListing?.title}. Залиште порожнім, щоб використовувати ставку власника / категорії.
          </DialogDescription>
          <div className="mt-3 space-y-3">
            <Field label="Ставка (%)">
              <input
                type="number"
                min={0}
                max={50}
                step={0.5}
                value={commPct}
                onChange={(e) => setCommPct(e.target.value)}
                placeholder={String(app.settings.commissionPct)}
                className={fieldInputClass}
              />
            </Field>
            <Field label="Причина">
              <input
                value={commReason}
                onChange={(e) => setCommReason(e.target.value)}
                placeholder="Індивідуальні умови об'єкта"
                className={fieldInputClass}
              />
            </Field>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCommListing(null)}>
              Скасувати
            </Button>
            <Button
              className="bg-slate-900 text-white hover:bg-slate-800"
              onClick={() => {
                if (!commListing) return;
                try {
                  const pct = commPct.trim() === "" ? null : Number(commPct);
                  updateListingCommissionOverride(commListing.id, pct, commReason);
                  toast.success("Комісію об'єкта оновлено");
                  setCommListing(null);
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

      <ConfirmModal request={confirmReq} onClose={() => setConfirmReq(null)} />
    </div>
  );
}

export function AdminModerationPage() {
  const app = useApp();
  const [confirmReq, setConfirmReq] = useState<ConfirmRequest | null>(null);

  const queue = useMemo(
    () =>
      app.listings.filter(
        (l) =>
          !l.isDemo &&
          !isListingDeleted(l) &&
          (l.status === "pending" || l.status === "moderation" || l.status === "needs_fixes"),
      ),
    [app.listings],
  );

  const usersById = useMemo(() => new Map(app.users.map((u) => [u.id, u])), [app.users]);

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Модерація об'єктів"
        subtitle="Перевіряйте нові оголошення власників перед публікацією в каталозі."
      />
      <Panel noPadding>
        {queue.length === 0 ? (
          <EmptyState
            icon={FileCheck2}
            title="Черга модерації порожня"
            description="Усі об'єкти перевірені."
          />
        ) : (
          <div className="divide-y divide-neutral-100">
            {queue.map((l) => {
              const host = usersById.get(l.hostId);
              return (
                <div key={l.id} className="space-y-3 px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex min-w-0 items-start gap-4">
                      <PhotoBox src={l.photos[0]} alt={l.title} className="h-20 w-28 shrink-0 rounded-lg" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-neutral-950">{l.title}</h3>
                          <ListingStatusLabel status={l.status} />
                        </div>
                        <p className="mt-0.5 text-xs text-neutral-500">
                          {l.city} · {money(l.price, l.currency)}/ніч · Фото: {l.photos.length} · Власник:{" "}
                          {host?.name ?? l.hostId}
                        </p>
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-neutral-700">
                          {l.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                        onClick={() => {
                          moderate(l.id, "approve", "Схвалено модератором");
                          toast.success("Оголошення схвалено та опубліковано");
                        }}
                      >
                        <CheckCircle2 className="size-3.5" /> Схвалити
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setConfirmReq({
                            title: "Повернути на доопрацювання?",
                            description: "Власник отримає ваш коментар і зможе оновити об'єкт.",
                            confirmLabel: "Надіслати зауваження",
                            reasonLabel: "Що потрібно виправити",
                            reasonRequired: true,
                            onConfirm: (note) => {
                              moderate(l.id, "fixes", note);
                              toast.success("Повернуто власнику на доопрацювання");
                            },
                          })
                        }
                      >
                        На правки
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-700 hover:bg-red-50"
                        onClick={() =>
                          setConfirmReq({
                            title: "Відхилити оголошення?",
                            description: `Вкажіть причину відхилення «${l.title}».`,
                            confirmLabel: "Відхилити",
                            destructive: true,
                            reasonLabel: "Причина відхилення",
                            reasonRequired: true,
                            onConfirm: (note) => {
                              moderate(l.id, "reject", note);
                              toast.success("Оголошення відхилено");
                            },
                          })
                        }
                      >
                        <XCircle className="size-3.5" /> Відхилити
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Panel>
      <ConfirmModal request={confirmReq} onClose={() => setConfirmReq(null)} />
    </div>
  );
}

type AdminBookingTab = "all" | "active" | "disputed" | "completed" | "cancelled";

export function AdminBookingsPage() {
  const app = useApp();
  const [tab, setTab] = useState<AdminBookingTab>("all");
  const [query, setQuery] = useState("");
  const [resolveTarget, setResolveTarget] = useState<Booking | null>(null);
  const [resolveStatus, setResolveStatus] = useState<"completed" | "cancelled" | "no_show">("completed");
  const [resolveNote, setResolveNote] = useState("");
  const [resolveTotal, setResolveTotal] = useState("");

  const [refundTarget, setRefundTarget] = useState<Booking | null>(null);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");

  const bookings = useMemo(
    () =>
      app.bookings
        .filter((b) => !b.isTest)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [app.bookings],
  );

  const listingsById = useMemo(() => new Map(app.listings.map((l) => [l.id, l])), [app.listings]);
  const usersById = useMemo(() => new Map(app.users.map((u) => [u.id, u])), [app.users]);
  const onlinePaidBookings = useMemo(
    () =>
      new Set(
        app.payments
          .filter((p) => !p.isTest && p.type === "payment" && p.status === "success")
          .map((p) => p.bookingId),
      ),
    [app.payments],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookings.filter((b) => {
      if (
        tab === "active" &&
        b.status !== "pending" &&
        b.status !== "confirmed" &&
        b.status !== "checked_in" &&
        b.status !== "awaiting_stay_confirmation"
      )
        return false;
      if (tab === "disputed" && b.status !== "needs_review" && b.hostPaymentStatus !== "disputed")
        return false;
      if (tab === "completed" && b.status !== "completed" && b.status !== "early_checkout")
        return false;
      if (
        tab === "cancelled" &&
        b.status !== "cancelled" &&
        b.status !== "rejected" &&
        b.status !== "no_show"
      )
        return false;
      if (q) {
        const listing = listingsById.get(b.listingId);
        const host = usersById.get(b.hostId);
        const guest = usersById.get(b.travelerId);
        const hay = `${listing?.title ?? ""} ${host?.name ?? ""} ${guest?.name ?? ""} ${b.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, tab, query, listingsById, usersById]);

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Усі бронювання"
        subtitle="Контроль статусів, двосторонніх підтверджень проживання та спорів."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterTabs<AdminBookingTab>
          value={tab}
          onChange={setTab}
          options={[
            { value: "all", label: "Усі", count: bookings.length },
            {
              value: "active",
              label: "Активні",
              count: bookings.filter(
                (b) =>
                  b.status === "pending" ||
                  b.status === "confirmed" ||
                  b.status === "checked_in" ||
                  b.status === "awaiting_stay_confirmation",
              ).length,
            },
            {
              value: "disputed",
              label: "Спірні",
              count: bookings.filter(
                (b) => b.status === "needs_review" || b.hostPaymentStatus === "disputed",
              ).length,
            },
            {
              value: "completed",
              label: "Завершені",
              count: bookings.filter((b) => b.status === "completed" || b.status === "early_checkout").length,
            },
            {
              value: "cancelled",
              label: "Скасовані",
              count: bookings.filter(
                (b) => b.status === "cancelled" || b.status === "rejected" || b.status === "no_show",
              ).length,
            },
          ]}
        />
        <SearchBox
          value={query}
          onChange={setQuery}
          placeholder="ID, об'єкт, гість або власник…"
          className="sm:w-64"
        />
      </div>

      <Panel noPadding>
        {filtered.length === 0 ? (
          <EmptyState icon={CalendarCheck} title="Бронювань не знайдено" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50/80 text-xs font-medium text-neutral-500">
                <tr>
                  <th className="px-5 py-3">Об'єкт / Сторони</th>
                  <th className="px-4 py-3">Період</th>
                  <th className="px-4 py-3">Підтвердження</th>
                  <th className="px-4 py-3">Статус</th>
                  <th className="px-4 py-3 text-right">Сума</th>
                  <th className="px-5 py-3 text-right">Дії</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filtered.map((b) => {
                  const listing = listingsById.get(b.listingId);
                  const host = usersById.get(b.hostId);
                  const guest = usersById.get(b.travelerId);
                  const hasOnlinePay = onlinePaidBookings.has(b.id);
                  return (
                    <tr key={b.id} className="hover:bg-neutral-50/60">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-neutral-950">
                          {listing?.title ?? "Об'єкт"}
                        </p>
                        <p className="text-xs text-neutral-500">
                          Гість: {guest?.name ?? b.travelerId} · Власник: {host?.name ?? b.hostId}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs tabular-nums text-neutral-700">
                        <div>{fmtRange(b.from, b.to)}</div>
                        <div className="text-neutral-500">{b.nights} ночей</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-neutral-600">
                        <div>Власник: {b.hostStayConfirmation ?? "pending"}</div>
                        <div>Гість: {b.travelerStayConfirmation ?? "pending"}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <BookingStatusLabel status={b.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold tabular-nums">
                        {money(b.actualTotalAmount ?? b.total, b.currency ?? "UAH")}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex gap-1.5">
                          {(b.status === "needs_review" ||
                            b.status === "awaiting_stay_confirmation" ||
                            b.hostPaymentStatus === "disputed") && (
                            <Button
                              size="sm"
                              className="bg-slate-900 text-white hover:bg-slate-800"
                              onClick={() => {
                                setResolveTarget(b);
                                setResolveStatus("completed");
                                setResolveTotal(String(b.actualTotalAmount ?? b.total));
                                setResolveNote("");
                              }}
                            >
                              <ShieldAlert className="size-3.5" /> Вирішити
                            </Button>
                          )}
                          {hasOnlinePay && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setRefundTarget(b);
                                setRefundAmount(String(b.total));
                                setRefundReason("");
                              }}
                            >
                              <RotateCcw className="size-3.5" /> Повернення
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
      </Panel>

      {/* Admin dispute resolution dialog */}
      <Dialog open={Boolean(resolveTarget)} onOpenChange={(o) => !o && setResolveTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogTitle>Рішення адміністратора по бронюванню</DialogTitle>
          <DialogDescription>
            Зафіксуйте підсумковий статус проживання. Комісія 10% нарахується лише при статусі
            «Проживання завершено».
          </DialogDescription>
          <div className="mt-3 space-y-3">
            <Field label="Підсумковий статус">
              <select
                value={resolveStatus}
                onChange={(e) =>
                  setResolveStatus(e.target.value as "completed" | "cancelled" | "no_show")
                }
                className={fieldSelectClass}
              >
                <option value="completed">Проживання завершено (нарахувати комісію)</option>
                <option value="cancelled">Скасовано (без комісії)</option>
                <option value="no_show">Незаїзд (без комісії)</option>
              </select>
            </Field>
            {resolveStatus === "completed" && (
              <Field label="Фактична сума проживання (UAH)">
                <input
                  type="number"
                  min={0}
                  value={resolveTotal}
                  onChange={(e) => setResolveTotal(e.target.value)}
                  className={fieldInputClass}
                />
              </Field>
            )}
            <Field label="Обґрунтування рішення">
              <textarea
                rows={3}
                value={resolveNote}
                onChange={(e) => setResolveNote(e.target.value)}
                placeholder="Вкажіть підставу рішення (мін. 5 символів)…"
                className={fieldTextareaClass}
              />
            </Field>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setResolveTarget(null)}>
              Скасувати
            </Button>
            <Button
              className="bg-slate-900 text-white hover:bg-slate-800"
              onClick={() => {
                if (!resolveTarget) return;
                try {
                  resolveBookingDispute(resolveTarget.id, resolveStatus, resolveNote, {
                    accrueCommission: resolveStatus === "completed",
                    ...(resolveStatus === "completed" && Number(resolveTotal) > 0
                      ? { adjustedTotal: Number(resolveTotal) }
                      : {}),
                  });
                  toast.success("Рішення зафіксовано");
                  setResolveTarget(null);
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Помилка");
                }
              }}
            >
              Застосувати рішення
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Online-only refund dialog */}
      <Dialog open={Boolean(refundTarget)} onOpenChange={(o) => !o && setRefundTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogTitle>Повернення онлайн-оплати</DialogTitle>
          <DialogDescription>
            Доступно виключно для історичних бронювань із зафіксованою онлайн-оплатою.
          </DialogDescription>
          <div className="mt-3 space-y-3">
            <Field label="Сума повернення">
              <input
                type="number"
                min={1}
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                className={fieldInputClass}
              />
            </Field>
            <Field label="Причина">
              <input
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Коментар до повернення"
                className={fieldInputClass}
              />
            </Field>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRefundTarget(null)}>
              Скасувати
            </Button>
            <Button
              className="bg-slate-900 text-white hover:bg-slate-800"
              onClick={() => {
                if (!refundTarget) return;
                void adminIssueRefund(refundTarget.id, Number(refundAmount), refundReason)
                  .then(() => {
                    toast.success("Повернення оформлено");
                    setRefundTarget(null);
                  })
                  .catch((err) =>
                    toast.error(err instanceof Error ? err.message : "Помилка повернення"),
                  );
              }}
            >
              Оформити повернення
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
