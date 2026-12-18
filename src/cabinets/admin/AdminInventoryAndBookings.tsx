import { Link } from "@tanstack/react-router";
import {
  Ban,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  FileCheck2,
  PauseCircle,
  Percent,
  RotateCcw,
  ShieldAlert,
  Trash2,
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
  StatusLabel,
  fieldInputClass,
  fieldSelectClass,
  fieldTextareaClass,
  fmtRange,
  type ConfirmRequest,
} from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { AMENITY_LABELS, CATEGORIES, CATEGORY_MAP } from "@/modules/shared/catalog";
import { fmtDate, money } from "@/modules/shared/format";
import { resolveEffectiveCommissionPct } from "@/modules/shared/pricing";
import { isListingDeleted } from "@/modules/shared/rules";
import {
  adminDeleteBooking,
  adminIssueRefund,
  adminUpdateListing,
  deleteListing,
  moderate,
  resolveBookingDispute,
  setBookingStatus,
  updateListingCommissionOverride,
  useApp,
} from "@/modules/shared/store";
import type { Booking, CategoryId, Listing, User } from "@/modules/shared/types";

function ListingPreviewDialog({
  listing,
  host,
  regionName,
  effectivePct,
  onClose,
  footer,
}: {
  listing: Listing | null;
  host?: User | undefined;
  regionName: string;
  effectivePct: number;
  onClose: () => void;
  footer?: React.ReactNode | undefined;
}) {
  return (
    <Dialog open={Boolean(listing)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        {listing && (
          <>
            <DialogTitle className="flex flex-wrap items-center gap-2 pr-6">
              <span>{listing.title}</span>
              <ListingStatusLabel status={listing.status} />
            </DialogTitle>
            <DialogDescription>
              {CATEGORY_MAP[listing.category]?.label ?? listing.category} · {listing.city}
              {regionName ? `, ${regionName}` : ""} · ID: {listing.id}
            </DialogDescription>

            {listing.photos.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {listing.photos.slice(0, 6).map((src, i) => (
                  <PhotoBox
                    key={`${listing.id}-ph-${i}`}
                    src={src}
                    alt={`${listing.title} ${i + 1}`}
                    className="h-28 w-full rounded-lg"
                  />
                ))}
              </div>
            )}

            <div className="mt-4 grid gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 text-xs sm:grid-cols-2">
              <div>
                <p className="text-neutral-500">Власник</p>
                <p className="font-semibold text-neutral-950">{host?.name ?? listing.hostId}</p>
                {host?.email && <p className="text-neutral-600">{host.email}</p>}
                {host?.phone && <p className="text-neutral-600">{host.phone}</p>}
              </div>
              <div>
                <p className="text-neutral-500">Умови та ціна</p>
                <p className="font-semibold text-neutral-950 tabular-nums">
                  {money(listing.price, listing.currency)} / ніч · Комісія: {effectivePct}%
                </p>
                <p className="text-neutral-600">
                  До {listing.guests} гостей · {listing.bedrooms} спальн. · {listing.beds} ліжок · мін.{" "}
                  {listing.minNights} ноч.
                </p>
                {listing.address && <p className="text-neutral-600">Адреса: {listing.address}</p>}
              </div>
            </div>

            {listing.description && (
              <div className="mt-3">
                <p className="text-xs font-semibold text-neutral-500">Опис об'єкта</p>
                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-neutral-800">
                  {listing.description}
                </p>
              </div>
            )}

            {listing.amenities.length > 0 && (
              <div className="mt-3">
                <p className="text-xs font-semibold text-neutral-500">Зручності</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {listing.amenities.map((a) => (
                    <span
                      key={a}
                      className="rounded-md border border-neutral-200 bg-white px-2 py-0.5 text-xs text-neutral-700"
                    >
                      {AMENITY_LABELS[a] ?? a}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {listing.moderationNote && (
              <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                <strong>Нотатка модерації:</strong> {listing.moderationNote}
              </div>
            )}

            {listing.history.length > 0 && (
              <div className="mt-3">
                <p className="text-xs font-semibold text-neutral-500">Історія дій</p>
                <div className="mt-1 max-h-32 space-y-1 overflow-y-auto text-xs text-neutral-600">
                  {listing.history
                    .slice(-6)
                    .reverse()
                    .map((h, idx) => (
                      <p key={idx}>
                        <span className="tabular-nums text-neutral-400">{fmtDate(h.at)}</span> ·{" "}
                        <strong className="text-neutral-800">{h.actor}</strong>: {h.action}
                        {h.note ? ` (${h.note})` : ""}
                      </p>
                    ))}
                </div>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 pt-4">
              <Link
                to="/listing/$id"
                params={{ id: listing.id }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:underline"
              >
                <ExternalLink className="size-3.5" /> Відкрити публічну сторінку
              </Link>
              <div className="flex flex-wrap gap-2">
                {footer}
                <Button variant="outline" size="sm" onClick={onClose}>
                  Закрити
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

type AdminListingFilter = "all" | "published" | "moderation" | "paused" | "blocked";

export function AdminListingsPage() {
  const app = useApp();
  const [filter, setFilter] = useState<AdminListingFilter>("all");
  const [query, setQuery] = useState("");
  const [confirmReq, setConfirmReq] = useState<ConfirmRequest | null>(null);
  const [previewListing, setPreviewListing] = useState<Listing | null>(null);
  const [editListing, setEditListing] = useState<Listing | null>(null);
  const [editForm, setEditForm] = useState({
    title: "",
    category: "cabin" as CategoryId,
    region: "",
    city: "",
    address: "",
    price: "",
    guests: "",
    minNights: "",
    description: "",
  });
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

  const usersById = useMemo(
    () =>
      new Map(
        app.users.flatMap((u) => [[u.id, u] as const, ...(u.uid ? [[u.uid, u] as const] : [])]),
      ),
    [app.users],
  );
  const regionsById = useMemo(() => new Map(app.regions.map((r) => [r.id, r.name])), [app.regions]);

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
        const host = usersById.get(l.hostId) ?? (l.hostUid ? usersById.get(l.hostUid) : undefined);
        const hay = `${l.title} ${l.city} ${host?.name ?? ""} ${l.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [liveListings, filter, query, usersById]);

  const openEditModal = (l: Listing) => {
    setEditListing(l);
    setEditForm({
      title: l.title,
      category: l.category,
      region: l.region,
      city: l.city,
      address: l.address,
      price: String(l.price),
      guests: String(l.guests),
      minNights: String(l.minNights),
      description: l.description,
    });
  };

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Об'єкти розміщення"
        subtitle="Повне керування об'єктами: перегляд, редагування, публікація, пауза, комісія та безпечне видалення."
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
                (l) =>
                  l.status === "pending" ||
                  l.status === "moderation" ||
                  l.status === "needs_fixes",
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
              count: liveListings.filter((l) => l.status === "blocked" || l.status === "rejected")
                .length,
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
            title={
              liveListings.length === 0
                ? "Поки що немає об'єктів"
                : "Об'єктів за фільтром не знайдено"
            }
            description={
              liveListings.length === 0
                ? "Нові оголошення власників з'являться тут автоматично після публікації."
                : "Спробуйте змінити фільтр або пошуковий запит."
            }
          />
        ) : (
          <div className="divide-y divide-neutral-100">
            {filtered.map((l) => {
              const host =
                usersById.get(l.hostId) ?? (l.hostUid ? usersById.get(l.hostUid) : undefined);
              const pct = resolveEffectiveCommissionPct(app.settings, l, host);
              const activeBookingsCount = app.bookings.filter(
                (b) =>
                  b.listingId === l.id &&
                  !b.isTest &&
                  ["pending", "confirmed", "checked_in", "awaiting_stay_confirmation"].includes(
                    b.status,
                  ),
              ).length;
              return (
                <div
                  key={l.id}
                  className="flex flex-col gap-4 px-5 py-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <PhotoBox
                      src={l.photos[0]}
                      alt={l.title}
                      className="h-16 w-24 shrink-0 rounded-lg"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <button
                          type="button"
                          onClick={() => setPreviewListing(l)}
                          className="truncate text-left font-semibold text-neutral-950 hover:underline"
                        >
                          {l.title}
                        </button>
                        <ListingStatusLabel status={l.status} />
                      </div>
                      <p className="mt-0.5 text-xs text-neutral-500">
                        {CATEGORY_MAP[l.category]?.label ?? l.category} · {l.city} · Власник:{" "}
                        {host?.name ?? l.hostId}
                      </p>
                      <p className="mt-1 text-xs font-medium text-neutral-800 tabular-nums">
                        {money(l.price, l.currency)}/ніч · Комісія: {pct}%
                        {activeBookingsCount > 0 ? ` · Активних броней: ${activeBookingsCount}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setPreviewListing(l)}
                      title="Переглянути деталі об'єкта"
                    >
                      <Eye className="size-3.5" /> Деталі
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEditModal(l)}
                      title="Редагувати об'єкт"
                    >
                      <Edit3 className="size-3.5" /> Редагувати
                    </Button>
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
                    {l.status !== "blocked" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setConfirmReq({
                            title: "Заблокувати об'єкт?",
                            description: `«${l.title}» буде заблоковано та приховано з платформи.`,
                            confirmLabel: "Заблокувати",
                            destructive: true,
                            reasonLabel: "Причина блокування",
                            reasonRequired: true,
                            onConfirm: (note) => {
                              moderate(l.id, "block", note);
                              toast.success("Об'єкт заблоковано");
                            },
                          })
                        }
                        title="Заблокувати об'єкт"
                      >
                        <Ban className="size-3.5" />
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setCommListing(l);
                        setCommPct(
                          l.commissionOverridePct != null ? String(l.commissionOverridePct) : "",
                        );
                        setCommReason("");
                      }}
                    >
                      <Percent className="size-3.5" /> Комісія
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-red-700 hover:bg-red-50"
                      title="Видалити об'єкт"
                      onClick={() =>
                        setConfirmReq({
                          title: "Видалити об'єкт назавжди?",
                          description:
                            activeBookingsCount > 0
                              ? `У «${l.title}» є активні бронювання (${activeBookingsCount} шт.). Спочатку скасуйте або завершіть їх.`
                              : `Об'єкт «${l.title}» буде видалено з бази даних разом із фото та календарем.`,
                          confirmLabel: "Видалити об'єкт",
                          destructive: true,
                          onConfirm: () => {
                            void deleteListing(l.id)
                              .then(() => {
                                toast.success("Об'єкт видалено");
                                if (previewListing?.id === l.id) setPreviewListing(null);
                              })
                              .catch((err) => {
                                toast.error(
                                  err instanceof Error ? err.message : "Не вдалося видалити об'єкт",
                                );
                              });
                          },
                        })
                      }
                    >
                      <Trash2 className="size-3.5" />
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

      {/* Preview listing dialog */}
      <ListingPreviewDialog
        listing={previewListing}
        host={
          previewListing
            ? usersById.get(previewListing.hostId) ??
              (previewListing.hostUid ? usersById.get(previewListing.hostUid) : undefined)
            : undefined
        }
        regionName={previewListing ? (regionsById.get(previewListing.region) ?? "") : ""}
        effectivePct={
          previewListing
            ? resolveEffectiveCommissionPct(
                app.settings,
                previewListing,
                usersById.get(previewListing.hostId),
              )
            : app.settings.commissionPct
        }
        onClose={() => setPreviewListing(null)}
        footer={
          previewListing && (
            <Button
              size="sm"
              className="bg-slate-900 text-white hover:bg-slate-800"
              onClick={() => {
                const target = previewListing;
                setPreviewListing(null);
                openEditModal(target);
              }}
            >
              <Edit3 className="size-3.5" /> Редагувати
            </Button>
          )
        }
      />

      {/* Admin edit listing dialog */}
      <Dialog open={Boolean(editListing)} onOpenChange={(o) => !o && setEditListing(null)}>
        <DialogContent className="max-h-[85vh] max-w-xl overflow-y-auto">
          <DialogTitle>Редагування об'єкта (адміністратор)</DialogTitle>
          <DialogDescription>
            Зміни одразу зберігаються у базі даних та фіксуються в журналі дій.
          </DialogDescription>
          <div className="mt-3 space-y-3">
            <Field label="Назва об'єкта">
              <input
                value={editForm.title}
                onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                className={fieldInputClass}
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Категорія">
                <select
                  value={editForm.category}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, category: e.target.value as CategoryId }))
                  }
                  className={fieldSelectClass}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Регіон">
                <select
                  value={editForm.region}
                  onChange={(e) => setEditForm((f) => ({ ...f, region: e.target.value }))}
                  className={fieldSelectClass}
                >
                  {app.regions.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Населений пункт">
                <input
                  value={editForm.city}
                  onChange={(e) => setEditForm((f) => ({ ...f, city: e.target.value }))}
                  className={fieldInputClass}
                />
              </Field>
              <Field label="Адреса">
                <input
                  value={editForm.address}
                  onChange={(e) => setEditForm((f) => ({ ...f, address: e.target.value }))}
                  className={fieldInputClass}
                />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Ціна за ніч">
                <input
                  type="number"
                  min={1}
                  value={editForm.price}
                  onChange={(e) => setEditForm((f) => ({ ...f, price: e.target.value }))}
                  className={fieldInputClass}
                />
              </Field>
              <Field label="Макс. гостей">
                <input
                  type="number"
                  min={1}
                  value={editForm.guests}
                  onChange={(e) => setEditForm((f) => ({ ...f, guests: e.target.value }))}
                  className={fieldInputClass}
                />
              </Field>
              <Field label="Мін. ночей">
                <input
                  type="number"
                  min={1}
                  value={editForm.minNights}
                  onChange={(e) => setEditForm((f) => ({ ...f, minNights: e.target.value }))}
                  className={fieldInputClass}
                />
              </Field>
            </div>
            <Field label="Опис">
              <textarea
                rows={4}
                value={editForm.description}
                onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                className={fieldTextareaClass}
              />
            </Field>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditListing(null)}>
              Скасувати
            </Button>
            <Button
              className="bg-slate-900 text-white hover:bg-slate-800"
              onClick={() => {
                if (!editListing) return;
                try {
                  adminUpdateListing(editListing.id, {
                    title: editForm.title,
                    category: editForm.category,
                    region: editForm.region,
                    city: editForm.city,
                    address: editForm.address,
                    price: Number(editForm.price),
                    guests: Number(editForm.guests),
                    minNights: Math.max(1, Number(editForm.minNights) || 1),
                    description: editForm.description,
                  });
                  toast.success("Дані об'єкта оновлено");
                  setEditListing(null);
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Помилка збереження");
                }
              }}
            >
              Зберегти зміни
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Commission override dialog */}
      <Dialog open={Boolean(commListing)} onOpenChange={(o) => !o && setCommListing(null)}>
        <DialogContent className="max-w-md">
          <DialogTitle>Індивідуальна комісія об'єкта</DialogTitle>
          <DialogDescription>
            {commListing?.title}. Залиште порожнім, щоб використовувати ставку власника / категорії
            (зараз глобальна: {app.settings.commissionPct}%).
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

type ModerationTab = "pending" | "needs_fixes" | "rejected";

export function AdminModerationPage() {
  const app = useApp();
  const [tab, setTab] = useState<ModerationTab>("pending");
  const [query, setQuery] = useState("");
  const [previewListing, setPreviewListing] = useState<Listing | null>(null);
  const [confirmReq, setConfirmReq] = useState<ConfirmRequest | null>(null);

  const nonDeleted = useMemo(
    () => app.listings.filter((l) => !l.isDemo && !isListingDeleted(l)),
    [app.listings],
  );

  const usersById = useMemo(
    () =>
      new Map(
        app.users.flatMap((u) => [[u.id, u] as const, ...(u.uid ? [[u.uid, u] as const] : [])]),
      ),
    [app.users],
  );
  const regionsById = useMemo(() => new Map(app.regions.map((r) => [r.id, r.name])), [app.regions]);

  const counts = useMemo(
    () => ({
      pending: nonDeleted.filter((l) => l.status === "pending" || l.status === "moderation").length,
      needs_fixes: nonDeleted.filter((l) => l.status === "needs_fixes").length,
      rejected: nonDeleted.filter((l) => l.status === "rejected" || l.status === "blocked").length,
    }),
    [nonDeleted],
  );

  const queue = useMemo(() => {
    const q = query.trim().toLowerCase();
    return nonDeleted
      .filter((l) => {
        if (tab === "pending") return l.status === "pending" || l.status === "moderation";
        if (tab === "needs_fixes") return l.status === "needs_fixes";
        return l.status === "rejected" || l.status === "blocked";
      })
      .filter((l) => {
        if (!q) return true;
        const host = usersById.get(l.hostId);
        return `${l.title} ${l.city} ${host?.name ?? ""} ${l.id}`.toLowerCase().includes(q);
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [nonDeleted, tab, query, usersById]);

  const handleApprove = (l: Listing) => {
    try {
      moderate(l.id, "approve", "Схвалено модератором");
      toast.success("Оголошення схвалено та опубліковано");
      if (previewListing?.id === l.id) setPreviewListing(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Помилка");
    }
  };

  const askFixes = (l: Listing) => {
    setConfirmReq({
      title: "Повернути на доопрацювання?",
      description: `Власник отримає ваше зауваження щодо «${l.title}» і зможе виправити дані.`,
      confirmLabel: "Надіслати зауваження",
      reasonLabel: "Що потрібно виправити (мін. 5 символів)",
      reasonRequired: true,
      onConfirm: (note) => {
        moderate(l.id, "fixes", note);
        toast.success("Повернуто власнику на доопрацювання");
        if (previewListing?.id === l.id) setPreviewListing(null);
      },
    });
  };

  const askReject = (l: Listing) => {
    setConfirmReq({
      title: "Відхилити оголошення?",
      description: `Вкажіть обов'язкову причину відхилення «${l.title}».`,
      confirmLabel: "Відхилити",
      destructive: true,
      reasonLabel: "Причина відхилення (мін. 5 символів)",
      reasonRequired: true,
      onConfirm: (note) => {
        moderate(l.id, "reject", note);
        toast.success("Оголошення відхилено");
        if (previewListing?.id === l.id) setPreviewListing(null);
      },
    });
  };

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Модерація об'єктів"
        subtitle="Перевіряйте нові заявки власників, переглядайте повну картку, схвалюйте або відхиляйте із зазначенням причини."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterTabs<ModerationTab>
          value={tab}
          onChange={setTab}
          options={[
            { value: "pending", label: "На перевірці", count: counts.pending },
            { value: "needs_fixes", label: "На правках", count: counts.needs_fixes },
            { value: "rejected", label: "Відхилені / Заблоковані", count: counts.rejected },
          ]}
        />
        <SearchBox
          value={query}
          onChange={setQuery}
          placeholder="Пошук об'єкта або власника…"
          className="sm:w-64"
        />
      </div>

      <Panel noPadding>
        {queue.length === 0 ? (
          <EmptyState
            icon={FileCheck2}
            title={
              tab === "pending"
                ? "Черга модерації порожня"
                : tab === "needs_fixes"
                  ? "Немає об'єктів на доопрацюванні"
                  : "Відхилених об'єктів немає"
            }
            description="Усі заявки в цьому розділі опрацьовано."
          />
        ) : (
          <div className="divide-y divide-neutral-100">
            {queue.map((l) => {
              const host =
                usersById.get(l.hostId) ?? (l.hostUid ? usersById.get(l.hostUid) : undefined);
              return (
                <div key={l.id} className="space-y-3 px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex min-w-0 items-start gap-4">
                      <PhotoBox
                        src={l.photos[0]}
                        alt={l.title}
                        className="h-20 w-28 shrink-0 rounded-lg"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewListing(l)}
                            className="text-left font-semibold text-neutral-950 hover:underline"
                          >
                            {l.title}
                          </button>
                          <ListingStatusLabel status={l.status} />
                        </div>
                        <p className="mt-0.5 text-xs text-neutral-500">
                          {CATEGORY_MAP[l.category]?.label ?? l.category} · {l.city} ·{" "}
                          {money(l.price, l.currency)}/ніч · Фото: {l.photos.length} · Власник:{" "}
                          {host?.name ?? l.hostId}
                        </p>
                        {l.moderationNote && (
                          <p className="mt-1 text-xs text-amber-800">
                            Попереднє зауваження: {l.moderationNote}
                          </p>
                        )}
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-neutral-700">
                          {l.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" onClick={() => setPreviewListing(l)}>
                        <Eye className="size-3.5" /> Переглянути
                      </Button>
                      <Button
                        size="sm"
                        className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                        onClick={() => handleApprove(l)}
                      >
                        <CheckCircle2 className="size-3.5" /> Схвалити
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => askFixes(l)}>
                        На правки
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-700 hover:bg-red-50"
                        onClick={() => askReject(l)}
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

      <ListingPreviewDialog
        listing={previewListing}
        host={
          previewListing
            ? usersById.get(previewListing.hostId) ??
              (previewListing.hostUid ? usersById.get(previewListing.hostUid) : undefined)
            : undefined
        }
        regionName={previewListing ? (regionsById.get(previewListing.region) ?? "") : ""}
        effectivePct={
          previewListing
            ? resolveEffectiveCommissionPct(
                app.settings,
                previewListing,
                usersById.get(previewListing.hostId),
              )
            : app.settings.commissionPct
        }
        onClose={() => setPreviewListing(null)}
        footer={
          previewListing && (
            <>
              <Button
                size="sm"
                className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                onClick={() => handleApprove(previewListing)}
              >
                <CheckCircle2 className="size-3.5" /> Схвалити
              </Button>
              <Button size="sm" variant="outline" onClick={() => askFixes(previewListing)}>
                На правки
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="text-red-700 hover:bg-red-50"
                onClick={() => askReject(previewListing)}
              >
                <XCircle className="size-3.5" /> Відхилити
              </Button>
            </>
          )
        }
      />

      <ConfirmModal request={confirmReq} onClose={() => setConfirmReq(null)} />
    </div>
  );
}

type AdminBookingTab = "all" | "active" | "disputed" | "completed" | "cancelled" | "test";

export function AdminBookingsPage() {
  const app = useApp();
  const [tab, setTab] = useState<AdminBookingTab>("all");
  const [query, setQuery] = useState("");
  const [detailBooking, setDetailBooking] = useState<Booking | null>(null);
  const [confirmReq, setConfirmReq] = useState<ConfirmRequest | null>(null);

  const [resolveTarget, setResolveTarget] = useState<Booking | null>(null);
  const [resolveStatus, setResolveStatus] = useState<"completed" | "cancelled" | "no_show">(
    "completed",
  );
  const [resolveNote, setResolveNote] = useState("");
  const [resolveTotal, setResolveTotal] = useState("");

  const [refundTarget, setRefundTarget] = useState<Booking | null>(null);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");

  const realBookings = useMemo(
    () =>
      app.bookings
        .filter((b) => !b.isTest)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [app.bookings],
  );
  const testBookings = useMemo(
    () =>
      app.bookings
        .filter((b) => Boolean(b.isTest))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [app.bookings],
  );

  const listingsById = useMemo(() => new Map(app.listings.map((l) => [l.id, l])), [app.listings]);
  const usersById = useMemo(
    () =>
      new Map(
        app.users.flatMap((u) => [[u.id, u] as const, ...(u.uid ? [[u.uid, u] as const] : [])]),
      ),
    [app.users],
  );
  const onlinePaidBookings = useMemo(
    () =>
      new Set(
        app.payments
          .filter((p) => !p.isTest && p.type === "payment" && p.status === "success")
          .map((p) => p.bookingId),
      ),
    [app.payments],
  );
  const commissionByBookingId = useMemo(
    () => new Map((app.commissionEntries ?? []).map((c) => [c.bookingId, c])),
    [app.commissionEntries],
  );

  const canSafelyDeleteBooking = (b: Booking): boolean => {
    if (b.isTest) return true;
    if (
      b.status === "completed" ||
      b.status === "early_checkout" ||
      b.status === "confirmed" ||
      b.status === "checked_in" ||
      b.status === "awaiting_stay_confirmation"
    ) {
      return false;
    }
    if (onlinePaidBookings.has(b.id)) return false;
    const comm = commissionByBookingId.get(b.id);
    if (comm && !comm.isTest && (comm.paidAmount > 0 || comm.commissionAmount > 0)) return false;
    return true;
  };

  const canCancelBooking = (b: Booking): boolean =>
    b.status === "pending" ||
    b.status === "awaiting_payment" ||
    b.status === "confirmed" ||
    b.status === "checked_in" ||
    b.status === "awaiting_stay_confirmation";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const source = tab === "test" ? testBookings : realBookings;
    return source.filter((b) => {
      if (
        tab === "active" &&
        b.status !== "pending" &&
        b.status !== "awaiting_payment" &&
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
        const hay =
          `${listing?.title ?? ""} ${host?.name ?? ""} ${host?.email ?? ""} ${guest?.name ?? ""} ${guest?.email ?? ""} ${b.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [realBookings, testBookings, tab, query, listingsById, usersById]);

  const askCancel = (b: Booking) => {
    const listingTitle = listingsById.get(b.listingId)?.title ?? "Об'єкт";
    setConfirmReq({
      title: "Скасувати бронювання?",
      description: `Бронювання #${b.id} («${listingTitle}», ${fmtRange(b.from, b.to)}) буде скасовано, дати звільняться в календарі, а сторони отримають сповіщення.`,
      confirmLabel: "Скасувати бронювання",
      destructive: true,
      reasonLabel: "Причина скасування",
      onConfirm: (reason) => {
        try {
          setBookingStatus(b.id, "cancelled", {
            reason: reason || "Скасовано адміністратором",
          });
          toast.success("Бронювання скасовано");
          if (detailBooking?.id === b.id) setDetailBooking(null);
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Не вдалося скасувати бронювання");
        }
      },
    });
  };

  const askDelete = (b: Booking) => {
    const listingTitle = listingsById.get(b.listingId)?.title ?? "Об'єкт";
    setConfirmReq({
      title: b.isTest ? "Видалити тестове бронювання?" : "Видалити помилкове бронювання?",
      description: `Запис #${b.id} («${listingTitle}») буде остаточно видалено. Реальні завершені бронювання та фінансові операції захищені від видалення.`,
      confirmLabel: "Видалити запис",
      destructive: true,
      reasonLabel: "Підстава видалення",
      onConfirm: (reason) => {
        void adminDeleteBooking(b.id, reason || "Видалено адміністратором як помилкове/тестове")
          .then(() => {
            toast.success("Запис бронювання видалено");
            if (detailBooking?.id === b.id) setDetailBooking(null);
          })
          .catch((err) => {
            toast.error(err instanceof Error ? err.message : "Не вдалося видалити бронювання");
          });
      },
    });
  };

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Усі бронювання"
        subtitle="Перегляд деталей, пошук, фільтрація, скасування активних бронювань, вирішення спорів і безпечне очищення помилкових/тестових записів."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterTabs<AdminBookingTab>
          value={tab}
          onChange={setTab}
          options={[
            { value: "all", label: "Усі", count: realBookings.length },
            {
              value: "active",
              label: "Активні",
              count: realBookings.filter(canCancelBooking).length,
            },
            {
              value: "disputed",
              label: "Спірні",
              count: realBookings.filter(
                (b) => b.status === "needs_review" || b.hostPaymentStatus === "disputed",
              ).length,
            },
            {
              value: "completed",
              label: "Завершені",
              count: realBookings.filter(
                (b) => b.status === "completed" || b.status === "early_checkout",
              ).length,
            },
            {
              value: "cancelled",
              label: "Скасовані",
              count: realBookings.filter(
                (b) =>
                  b.status === "cancelled" || b.status === "rejected" || b.status === "no_show",
              ).length,
            },
            ...(testBookings.length > 0
              ? [{ value: "test" as const, label: "Тестові", count: testBookings.length }]
              : []),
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
            <table className="w-full min-w-[900px] text-left text-sm">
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
                  const host =
                    usersById.get(b.hostId) ?? (b.hostUid ? usersById.get(b.hostUid) : undefined);
                  const guest =
                    usersById.get(b.travelerId) ??
                    (b.travelerUid ? usersById.get(b.travelerUid) : undefined);
                  const hasOnlinePay = onlinePaidBookings.has(b.id);
                  const deletable = canSafelyDeleteBooking(b);
                  return (
                    <tr key={b.id} className="hover:bg-neutral-50/60">
                      <td className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => setDetailBooking(b)}
                          className="text-left font-semibold text-neutral-950 hover:underline"
                        >
                          {listing?.title ?? "Об'єкт"}{" "}
                          <span className="font-mono text-xs font-normal text-neutral-500">
                            #{b.id.slice(0, 10)}
                          </span>
                          {b.isTest && (
                            <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                              TEST
                            </span>
                          )}
                        </button>
                        <p className="text-xs text-neutral-500">
                          Гість: {guest?.name ?? b.travelerId} · Власник: {host?.name ?? b.hostId}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs tabular-nums text-neutral-700">
                        <div>{fmtRange(b.from, b.to)}</div>
                        <div className="text-neutral-500">
                          {b.nights} ночей · {b.guests} гост.
                        </div>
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
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setDetailBooking(b)}
                            title="Деталі бронювання"
                          >
                            <Eye className="size-3.5" /> Деталі
                          </Button>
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
                          {canCancelBooking(b) && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-amber-800 hover:bg-amber-50"
                              onClick={() => askCancel(b)}
                            >
                              <XCircle className="size-3.5" /> Скасувати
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
                          {deletable && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-700 hover:bg-red-50"
                              title="Видалити помилкове або тестове бронювання"
                              onClick={() => askDelete(b)}
                            >
                              <Trash2 className="size-3.5" />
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

      {/* Booking details dialog */}
      <Dialog open={Boolean(detailBooking)} onOpenChange={(o) => !o && setDetailBooking(null)}>
        <DialogContent className="max-h-[85vh] max-w-xl overflow-y-auto">
          {detailBooking && (() => {
            const listing = listingsById.get(detailBooking.listingId);
            const host =
              usersById.get(detailBooking.hostId) ??
              (detailBooking.hostUid ? usersById.get(detailBooking.hostUid) : undefined);
            const guest =
              usersById.get(detailBooking.travelerId) ??
              (detailBooking.travelerUid ? usersById.get(detailBooking.travelerUid) : undefined);
            const comm = commissionByBookingId.get(detailBooking.id);
            const ratePct = detailBooking.commissionPct ?? app.settings.commissionPct;
            const deletable = canSafelyDeleteBooking(detailBooking);
            return (
              <>
                <DialogTitle className="flex flex-wrap items-center gap-2 pr-6">
                  <span>Бронювання #{detailBooking.id}</span>
                  <BookingStatusLabel status={detailBooking.status} />
                  {detailBooking.isTest && <StatusLabel tone="warning" label="TEST" />}
                </DialogTitle>
                <DialogDescription>
                  Створено {fmtDate(detailBooking.createdAt)} ·{" "}
                  {listing?.title ?? detailBooking.listingId}
                </DialogDescription>

                <div className="mt-3 grid gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 text-xs sm:grid-cols-2">
                  <div>
                    <p className="text-neutral-500">Гість</p>
                    <p className="font-semibold text-neutral-950">
                      {guest?.name ?? detailBooking.travelerId}
                    </p>
                    {guest?.email && <p className="text-neutral-600">{guest.email}</p>}
                    {guest?.phone && <p className="text-neutral-600">{guest.phone}</p>}
                  </div>
                  <div>
                    <p className="text-neutral-500">Власник</p>
                    <p className="font-semibold text-neutral-950">
                      {host?.name ?? detailBooking.hostId}
                    </p>
                    {host?.email && <p className="text-neutral-600">{host.email}</p>}
                    {host?.phone && <p className="text-neutral-600">{host.phone}</p>}
                  </div>
                  <div>
                    <p className="text-neutral-500">Дати та гості</p>
                    <p className="font-semibold text-neutral-950">
                      {fmtRange(detailBooking.from, detailBooking.to)} ({detailBooking.nights} ноч.)
                    </p>
                    <p className="text-neutral-600">Гостей: {detailBooking.guests}</p>
                  </div>
                  <div>
                    <p className="text-neutral-500">Фінанси та комісія</p>
                    <p className="font-semibold text-neutral-950 tabular-nums">
                      Сума:{" "}
                      {money(
                        detailBooking.actualTotalAmount ?? detailBooking.total,
                        detailBooking.currency ?? "UAH",
                      )}
                    </p>
                    <p className="text-neutral-600 tabular-nums">
                      Ставка комісії: {ratePct}% (
                      {money(
                        comm?.commissionAmount ?? detailBooking.commission,
                        detailBooking.currency ?? "UAH",
                      )}
                      )
                    </p>
                    <p className="text-neutral-600">
                      Оплата: {detailBooking.paymentMethod ?? "direct"} ·{" "}
                      {detailBooking.hostPaymentStatus ?? detailBooking.paymentStatus}
                    </p>
                  </div>
                </div>

                <div className="mt-3 space-y-1.5 text-xs text-neutral-700">
                  <p>
                    <strong>Підтвердження власника:</strong>{" "}
                    {detailBooking.hostStayConfirmation ?? "pending"}
                  </p>
                  <p>
                    <strong>Підтвердження гостя:</strong>{" "}
                    {detailBooking.travelerStayConfirmation ?? "pending"}
                  </p>
                  {detailBooking.disputeReason && (
                    <p className="text-amber-800">
                      <strong>Причина спору:</strong> {detailBooking.disputeReason}
                    </p>
                  )}
                  {detailBooking.refundReason && (
                    <p className="text-neutral-600">
                      <strong>Коментар скасування / повернення:</strong>{" "}
                      {detailBooking.refundReason}
                    </p>
                  )}
                  {!deletable && (
                    <p className="rounded-lg bg-slate-100 px-3 py-2 text-[11px] text-slate-600">
                      Реальні активні, завершені або оплачені бронювання захищені від видалення для
                      збереження фінансової історії.
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 pt-4">
                  {listing ? (
                    <Link
                      to="/listing/$id"
                      params={{ id: listing.id }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:underline"
                    >
                      <ExternalLink className="size-3.5" /> Сторінка об'єкта
                    </Link>
                  ) : (
                    <span />
                  )}
                  <div className="flex flex-wrap gap-2">
                    {canCancelBooking(detailBooking) && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-amber-800 hover:bg-amber-50"
                        onClick={() => askCancel(detailBooking)}
                      >
                        <XCircle className="size-3.5" /> Скасувати
                      </Button>
                    )}
                    {deletable && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-700 hover:bg-red-50"
                        onClick={() => askDelete(detailBooking)}
                      >
                        <Trash2 className="size-3.5" /> Видалити
                      </Button>
                    )}
                    <Button size="sm" variant="outline" onClick={() => setDetailBooking(null)}>
                      Закрити
                    </Button>
                  </div>
                </div>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Admin dispute resolution dialog */}
      <Dialog open={Boolean(resolveTarget)} onOpenChange={(o) => !o && setResolveTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogTitle>Рішення адміністратора по бронюванню</DialogTitle>
          <DialogDescription>
            Зафіксуйте підсумковий статус проживання. Комісія{" "}
            {resolveTarget?.commissionPct ?? app.settings.commissionPct}% нарахується лише при
            статусі «Проживання завершено».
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

      <ConfirmModal request={confirmReq} onClose={() => setConfirmReq(null)} />
    </div>
  );
}
