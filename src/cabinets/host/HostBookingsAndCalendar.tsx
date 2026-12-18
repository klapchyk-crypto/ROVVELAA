import {
  Calendar,
  CalendarCheck,
  CheckCircle2,
  MessageSquare,
  Send,
  ShieldAlert,
  Trash2,
  Users,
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
  Panel,
  SearchBox,
  UserAvatar,
  fieldInputClass,
  fieldSelectClass,
  fieldTextareaClass,
  fmtRange,
  type ConfirmRequest,
} from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { expandInclusiveDates, getBookedDatesForListing } from "@/modules/shared/booking-rules";
import { HOST_PAYMENT_STATUS_LABELS } from "@/modules/shared/catalog";
import { fmtDate, money, toISODate } from "@/modules/shared/format";
import { priceForDate } from "@/modules/shared/pricing";
import { isListingDeleted } from "@/modules/shared/rules";
import {
  cancelBookingWithPolicyRefund,
  currentUser,
  isHostOfRecord,
  isOwnerOfListing,
  markBookingCheckedIn,
  markThreadRead,
  openBookingDispute,
  rejectBooking,
  sendThreadMessage,
  setBasePrice,
  setBlockedDatesBatch,
  setBookingStatus,
  setMinNights,
  setSeasonal,
  submitStayConfirmation,
  toggleBlockedDate,
  updateHostPaymentStatus,
  upsertSeasonalPrice,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";
import type { Booking, BookingDisputeType, HostPaymentStatus } from "@/modules/shared/types";
import { DateGrid } from "@/modules/shared/ui/date-grid";

type BookingTab = "all" | "pending" | "active" | "awaiting" | "completed" | "cancelled";

export function HostBookingsPage({ initialTab = "all" }: { initialTab?: BookingTab }) {
  const app = useApp();
  const session = useAuthSession();
  const me = currentUser(app);

  const [tab, setTab] = useState<BookingTab>(initialTab);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmReq, setConfirmReq] = useState<ConfirmRequest | null>(null);
  const [disputeBooking, setDisputeBooking] = useState<Booking | null>(null);
  const [disputeType, setDisputeType] = useState<BookingDisputeType>("payment");
  const [disputeReason, setDisputeReason] = useState("");

  const myBookings = useMemo(
    () =>
      app.bookings
        .filter((b) => !b.isTest && isHostOfRecord(b, me))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [app.bookings, me],
  );

  const listingsById = useMemo(() => new Map(app.listings.map((l) => [l.id, l])), [app.listings]);
  const usersById = useMemo(
    () =>
      new Map(
        app.users.flatMap((u) => [[u.id, u] as const, ...(u.uid ? [[u.uid, u] as const] : [])]),
      ),
    [app.users],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return myBookings.filter((b) => {
      if (tab === "pending" && b.status !== "pending") return false;
      if (tab === "active" && b.status !== "confirmed" && b.status !== "checked_in") return false;
      if (tab === "awaiting" && b.status !== "awaiting_stay_confirmation" && b.status !== "needs_review")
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
        const guest = usersById.get(b.travelerId);
        const hay = `${listing?.title ?? ""} ${guest?.name ?? ""} ${guest?.email ?? ""} ${b.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [myBookings, tab, query, listingsById, usersById]);

  const selectedBooking = selectedId ? myBookings.find((b) => b.id === selectedId) ?? null : null;

  const handleStayConfirm = (bookingId: string, outcome: "confirmed" | "no_show") => {
    try {
      const res = submitStayConfirmation(bookingId, "host", outcome);
      toast.success(
        res.commissionAccrued
          ? `Обидві сторони підтвердили проживання. Комісію ${app.settings.commissionPct}% нараховано.`
          : outcome === "no_show"
            ? "Зафіксовано незаїзд гостя"
            : "Ваше підтвердження збережено. Очікується підтвердження гостя.",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Помилка підтвердження");
    }
  };

  const handlePaymentMark = (bookingId: string, status: HostPaymentStatus) => {
    try {
      updateHostPaymentStatus(bookingId, status);
      toast.success("Статус прямої оплати оновлено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Помилка оновлення оплати");
    }
  };

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Бронювання"
        subtitle="Підтверджуйте запити, відмічайте заселення та пряму оплату від гостей."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterTabs<BookingTab>
          value={tab}
          onChange={setTab}
          options={[
            { value: "all", label: "Усі", count: myBookings.length },
            {
              value: "pending",
              label: "Запити",
              count: myBookings.filter((b) => b.status === "pending").length,
            },
            {
              value: "active",
              label: "Підтверджені",
              count: myBookings.filter((b) => b.status === "confirmed" || b.status === "checked_in").length,
            },
            {
              value: "awaiting",
              label: "Підтвердження",
              count: myBookings.filter(
                (b) => b.status === "awaiting_stay_confirmation" || b.status === "needs_review",
              ).length,
            },
            {
              value: "completed",
              label: "Завершені",
              count: myBookings.filter((b) => b.status === "completed" || b.status === "early_checkout").length,
            },
            {
              value: "cancelled",
              label: "Скасовані",
              count: myBookings.filter(
                (b) => b.status === "cancelled" || b.status === "rejected" || b.status === "no_show",
              ).length,
            },
          ]}
        />
        <SearchBox
          value={query}
          onChange={setQuery}
          placeholder="Гість, об'єкт або ID…"
          className="sm:w-64"
        />
      </div>

      <Panel noPadding>
        {filtered.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title="Бронювань поки немає"
            description="Нові запити та підтверджені проживання гостей з'являться у цьому списку."
          />
        ) : (
          <>
            {/* Mobile HutsHub Card List */}
            <div className="divide-y divide-neutral-900/[0.08] md:hidden">
              {filtered.map((b) => {
                const listing = listingsById.get(b.listingId);
                const guest =
                  usersById.get(b.travelerId) ??
                  (b.travelerUid ? usersById.get(b.travelerUid) : undefined);
                const canConfirmStay =
                  (b.status === "confirmed" ||
                    b.status === "checked_in" ||
                    b.status === "awaiting_stay_confirmation") &&
                  b.hostStayConfirmation !== "confirmed";

                return (
                  <div key={b.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-semibold text-neutral-950">
                          {listing?.title ?? "Об'єкт"}
                        </p>
                        <p className="mt-0.5 text-xs text-neutral-600">
                          {guest?.name ?? "Гість"} · {b.guests} гостей · #{b.id.slice(0, 8)}
                        </p>
                      </div>
                      <p className="shrink-0 font-display text-sm font-semibold text-neutral-950 tabular-nums">
                        {money(b.total, b.currency ?? "UAH")}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-700 tabular-nums">
                      <span>
                        {fmtRange(b.from, b.to)} · {b.nights} ночей
                      </span>
                      <BookingStatusLabel status={b.status} />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {b.status === "pending" && (
                        <>
                          <Button
                            size="sm"
                            className="h-10 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                            onClick={() => {
                              try {
                                setBookingStatus(b.id, "confirmed");
                                toast.success("Бронювання підтверджено");
                              } catch (err) {
                                toast.error(err instanceof Error ? err.message : "Помилка");
                              }
                            }}
                          >
                            Підтвердити
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-10 rounded-xl bg-white/80"
                            onClick={() =>
                              setConfirmReq({
                                title: "Відхилити запит?",
                                description: "Вкажіть причину відхилення для гостя.",
                                confirmLabel: "Відхилити",
                                destructive: true,
                                reasonLabel: "Причина відхилення",
                                onConfirm: (reason) => {
                                  try {
                                    rejectBooking(b.id, reason);
                                    toast.success("Запит відхилено");
                                  } catch (err) {
                                    toast.error(err instanceof Error ? err.message : "Помилка");
                                  }
                                },
                              })
                            }
                          >
                            Відхилити
                          </Button>
                        </>
                      )}
                      {canConfirmStay && (
                        <Button
                          size="sm"
                          className="h-10 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                          onClick={() => handleStayConfirm(b.id, "confirmed")}
                        >
                          Підтвердити проживання та оплату
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-10 rounded-xl bg-white/80"
                        onClick={() => setSelectedId(b.id)}
                      >
                        Деталі
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Operational Table */}
            <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead className="border-b border-neutral-900/[0.08] bg-white/50 text-xs font-medium text-neutral-600">
                <tr>
                  <th className="px-5 py-3">Об'єкт і гість</th>
                  <th className="px-4 py-3">Дати</th>
                  <th className="px-4 py-3">Статус</th>
                  <th className="px-4 py-3 text-right">Сума</th>
                  <th className="px-5 py-3 text-right">Дії</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filtered.map((b) => {
                  const listing = listingsById.get(b.listingId);
                  const guest = usersById.get(b.travelerId) ?? (b.travelerUid ? usersById.get(b.travelerUid) : undefined);
                  const canConfirmStay =
                    (b.status === "confirmed" ||
                      b.status === "checked_in" ||
                      b.status === "awaiting_stay_confirmation") &&
                    b.hostStayConfirmation !== "confirmed";

                  return (
                    <tr key={b.id} className="hover:bg-neutral-50/60">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-neutral-950">
                          {listing?.title ?? "Об'єкт"}
                        </p>
                        <p className="mt-0.5 text-xs text-neutral-500">
                          {guest?.name ?? "Гість"} · {b.guests} гостей · #{b.id.slice(0, 8)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-neutral-700 tabular-nums">
                        <div>{fmtRange(b.from, b.to)}</div>
                        <div className="text-neutral-500">{b.nights} ночей</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <BookingStatusLabel status={b.status} />
                        {b.hostPaymentStatus && (
                          <p className="mt-0.5 text-[11px] text-neutral-500">
                            {HOST_PAYMENT_STATUS_LABELS[b.hostPaymentStatus]}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-neutral-950 tabular-nums">
                        {money(b.total, b.currency ?? "UAH")}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {b.status === "pending" && (
                            <>
                              <Button
                                size="sm"
                                className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                                onClick={() => {
                                  try {
                                    setBookingStatus(b.id, "confirmed");
                                    toast.success("Бронювання підтверджено");
                                  } catch (err) {
                                    toast.error(err instanceof Error ? err.message : "Помилка");
                                  }
                                }}
                              >
                                Підтвердити
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  setConfirmReq({
                                    title: "Відхилити запит?",
                                    description: "Вкажіть причину відхилення для гостя.",
                                    confirmLabel: "Відхилити",
                                    destructive: true,
                                    reasonLabel: "Причина відхилення",
                                    onConfirm: (reason) => {
                                      try {
                                        rejectBooking(b.id, reason);
                                        toast.success("Запит відхилено");
                                      } catch (err) {
                                        toast.error(err instanceof Error ? err.message : "Помилка");
                                      }
                                    },
                                  })
                                }
                              >
                                Відхилити
                              </Button>
                            </>
                          )}
                          {canConfirmStay && (
                            <Button
                              size="sm"
                              className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                              onClick={() => handleStayConfirm(b.id, "confirmed")}
                            >
                              Підтвердити проживання та оплату
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedId(b.id)}
                          >
                            Деталі
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </Panel>

      {/* Booking detail modal */}
      <Dialog open={Boolean(selectedBooking)} onOpenChange={(o) => !o && setSelectedId(null)}>
        <DialogContent className="glass-sheet max-w-lg rounded-3xl border-white/75">
          {selectedBooking && (() => {
            const listing = listingsById.get(selectedBooking.listingId);
            const guest = usersById.get(selectedBooking.travelerId);
            const isDualConfirmed =
              selectedBooking.hostStayConfirmation === "confirmed" &&
              selectedBooking.travelerStayConfirmation === "confirmed";

            return (
              <div className="space-y-4">
                <div>
                  <DialogTitle>{listing?.title ?? "Бронювання"}</DialogTitle>
                  <DialogDescription>
                    #{selectedBooking.id} · {fmtRange(selectedBooking.from, selectedBooking.to)} ({selectedBooking.nights} ночей)
                  </DialogDescription>
                </div>

                <div className="grid gap-3 rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-xs sm:grid-cols-2">
                  <div>
                    <p className="text-neutral-500">Гість</p>
                    <p className="mt-0.5 font-semibold text-neutral-950">{guest?.name ?? "Гість"}</p>
                    {guest?.email && <p className="text-neutral-600">{guest.email}</p>}
                    {guest?.phone && <p className="text-neutral-600">{guest.phone}</p>}
                  </div>
                  <div>
                    <p className="text-neutral-500">Сума та статус</p>
                    <p className="mt-0.5 font-semibold text-neutral-950 tabular-nums">
                      {money(selectedBooking.total, selectedBooking.currency ?? "UAH")}
                    </p>
                    <div className="mt-1">
                      <BookingStatusLabel status={selectedBooking.status} />
                    </div>
                  </div>
                </div>

                <div className="space-y-2 rounded-lg border border-neutral-200 p-4 text-xs">
                  <p className="font-semibold text-neutral-950">Двостороннє підтвердження проживання</p>
                  <p className="text-neutral-600">
                    Власник:{" "}
                    <strong>
                      {selectedBooking.hostStayConfirmation === "confirmed"
                        ? "Підтверджено"
                        : selectedBooking.hostStayConfirmation ?? "Очікується"}
                    </strong>{" "}
                    · Гість:{" "}
                    <strong>
                      {selectedBooking.travelerStayConfirmation === "confirmed"
                        ? "Підтверджено"
                        : selectedBooking.travelerStayConfirmation ?? "Очікується"}
                    </strong>
                  </p>
                  {isDualConfirmed && (
                    <p className="font-medium text-emerald-700">
                      Обидві сторони підтвердили проживання та пряму оплату.
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {selectedBooking.status === "confirmed" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        try {
                          markBookingCheckedIn(selectedBooking.id);
                          toast.success("Заселення зафіксовано");
                        } catch (err) {
                          toast.error(err instanceof Error ? err.message : "Помилка");
                        }
                      }}
                    >
                      <CheckCircle2 className="size-3.5" /> Гість заселився
                    </Button>
                  )}
                  {(selectedBooking.status === "confirmed" ||
                    selectedBooking.status === "checked_in" ||
                    selectedBooking.status === "awaiting_stay_confirmation") && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handlePaymentMark(selectedBooking.id, "owner_confirmed")}
                      >
                        Оплату отримано напряму
                      </Button>
                      {selectedBooking.hostStayConfirmation !== "confirmed" && (
                        <Button
                          size="sm"
                          className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                          onClick={() => handleStayConfirm(selectedBooking.id, "confirmed")}
                        >
                          Підтвердити проживання та оплату
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleStayConfirm(selectedBooking.id, "no_show")}
                      >
                        <XCircle className="size-3.5" /> Незаїзд
                      </Button>
                    </>
                  )}
                  {selectedBooking.status !== "cancelled" &&
                    selectedBooking.status !== "rejected" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setDisputeBooking(selectedBooking);
                          setDisputeReason("");
                        }}
                      >
                        <ShieldAlert className="size-3.5" /> Відкрити спір
                      </Button>
                    )}
                  {(selectedBooking.status === "pending" ||
                    selectedBooking.status === "confirmed") && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-700 hover:bg-red-50"
                      onClick={() =>
                        setConfirmReq({
                          title: "Скасувати бронювання?",
                          description: "Бронювання буде скасовано, а дати розблокуються в календарі.",
                          confirmLabel: "Скасувати бронювання",
                          destructive: true,
                          reasonLabel: "Причина скасування",
                          onConfirm: (reason) => {
                            void cancelBookingWithPolicyRefund(selectedBooking.id, "host", reason)
                              .then(() => {
                                toast.success("Бронювання скасовано");
                                setSelectedId(null);
                              })
                              .catch((err) =>
                                toast.error(err instanceof Error ? err.message : "Помилка"),
                              );
                          },
                        })
                      }
                    >
                      Скасувати
                    </Button>
                  )}
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Dispute modal */}
      <Dialog open={Boolean(disputeBooking)} onOpenChange={(o) => !o && setDisputeBooking(null)}>
        <DialogContent className="max-w-md">
          <DialogTitle>Відкрити спір по бронюванню</DialogTitle>
          <DialogDescription>
            Адміністратор ROVVELA розгляне ситуацію та зафіксує коректний статус і комісію.
          </DialogDescription>
          <div className="mt-3 space-y-3">
            <Field label="Тип спору">
              <select
                value={disputeType}
                onChange={(e) => setDisputeType(e.target.value as BookingDisputeType)}
                className={fieldSelectClass}
              >
                <option value="payment">Пряма оплата на місці</option>
                <option value="stay">Факт проживання</option>
                <option value="early_checkout">Достроковий виїзд</option>
                <option value="no_response">Гість не відповідає</option>
                <option value="other">Інше</option>
              </select>
            </Field>
            <Field label="Опис ситуації">
              <textarea
                rows={4}
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                placeholder="Детально опишіть обставини…"
                className={fieldTextareaClass}
              />
            </Field>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDisputeBooking(null)}>
              Скасувати
            </Button>
            <Button
              className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
              onClick={() => {
                if (!disputeBooking) return;
                try {
                  openBookingDispute(disputeBooking.id, disputeType, disputeReason);
                  toast.success("Спір передано до ROVVELA CONTROL");
                  setDisputeBooking(null);
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Помилка");
                }
              }}
            >
              Надіслати спір
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmModal request={confirmReq} onClose={() => setConfirmReq(null)} />
    </div>
  );
}

export function HostRequestsPage() {
  return <HostBookingsPage initialTab="pending" />;
}

export function HostGuestsPage() {
  const app = useApp();
  const session = useAuthSession();
  const me = currentUser(app);

  const guests = useMemo(() => {
    const myBookings = app.bookings.filter((b) => !b.isTest && isHostOfRecord(b, me));
    const usersById = new Map(app.users.map((u) => [u.id, u]));
    const byGuest = new Map<
      string,
      { id: string; name: string; email: string; phone: string; stays: number; total: number; lastDate: string }
    >();

    for (const b of myBookings) {
      const u = usersById.get(b.travelerId);
      const key = u?.id ?? b.travelerId;
      const cur = byGuest.get(key) ?? {
        id: key,
        name: u?.name ?? "Гість",
        email: u?.email ?? "—",
        phone: u?.phone ?? "—",
        stays: 0,
        total: 0,
        lastDate: b.from,
      };
      cur.stays += 1;
      if (b.status !== "cancelled" && b.status !== "rejected") cur.total += b.total;
      if (b.from > cur.lastDate) cur.lastDate = b.from;
      byGuest.set(key, cur);
    }
    return Array.from(byGuest.values()).sort((a, b) => b.lastDate.localeCompare(a.lastDate));
  }, [app.bookings, app.users, me, session]);

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Гості"
        subtitle="Довідник мандрівників, які бронювали ваші об'єкти."
      />
      <Panel noPadding>
        {guests.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Гостей поки немає"
            description="Список гостей сформується автоматично після першого бронювання."
          />
        ) : (
          <div className="divide-y divide-neutral-100">
            {guests.map((g) => (
              <div key={g.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <UserAvatar name={g.name} size="sm" />
                  <div>
                    <p className="text-sm font-semibold text-neutral-950">{g.name}</p>
                    <p className="text-xs text-neutral-500">
                      {g.email} · {g.phone}
                    </p>
                  </div>
                </div>
                <div className="text-right text-xs tabular-nums">
                  <p className="font-semibold text-neutral-950">{money(g.total, "UAH")}</p>
                  <p className="text-neutral-500">
                    Бронювань: {g.stays} · останній заїзд {fmtDate(g.lastDate)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}

export function HostCalendarPage() {
  const app = useApp();
  const session = useAuthSession();
  const me = currentUser(app);

  const myListings = useMemo(
    () => app.listings.filter((l) => !l.isDemo && !isListingDeleted(l) && isOwnerOfListing(l, me)),
    [app.listings, me],
  );

  const [selectedListingId, setSelectedListingId] = useState<string>(() => myListings[0]?.id ?? "");
  const listing = myListings.find((l) => l.id === selectedListingId) ?? myListings[0] ?? null;

  const [rangeFrom, setRangeFrom] = useState("");
  const [rangeTo, setRangeTo] = useState("");
  const [blockReason, setBlockReason] = useState("");
  const [priceInput, setPriceInput] = useState<string>("");
  const [minNightsInput, setMinNightsInput] = useState<string>("");
  const [seasonFrom, setSeasonFrom] = useState("");
  const [seasonTo, setSeasonTo] = useState("");
  const [seasonPrice, setSeasonPrice] = useState("");
  const [seasonLabel, setSeasonLabel] = useState("");

  const calendarMeta = useMemo(() => {
    if (!listing) return { occupied: [] as string[], pending: [] as string[], prices: {} as Record<string, number> };
    const listingBookings = app.bookings.filter((b) => !b.isTest && b.listingId === listing.id);
    const occupied = Array.from(getBookedDatesForListing(listing.id, listingBookings).dates);
    const pendingDates: string[] = [];
    for (const b of listingBookings) {
      if (b.status === "pending") {
        pendingDates.push(...expandInclusiveDates(b.from, b.to));
      }
    }
    const prices: Record<string, number> = {};
    const today = new Date();
    for (let i = 0; i < 90; i++) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
      const iso = toISODate(d);
      prices[iso] = priceForDate(listing, iso);
    }
    return { occupied, pending: pendingDates, prices };
  }, [listing, app.bookings]);

  if (!listing) {
    return (
      <div className="space-y-6">
        <CabinetHeader title="Календар і ціни" subtitle="Керуйте зайнятістю та сезонною вартістю." />
        <Panel>
          <EmptyState
            icon={Calendar}
            title="Додайте об'єкт для керування календарем"
            description="Після створення об'єкта тут відкриється інтерактивний календар дат і тарифів."
          />
        </Panel>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Календар і ціни"
        subtitle="Клікайте по датах для блокування або налаштуйте діапазони та сезонні тарифи."
        actions={
          <select
            value={listing.id}
            onChange={(e) => {
              setSelectedListingId(e.target.value);
              setPriceInput("");
              setMinNightsInput("");
            }}
            className={cn(fieldSelectClass, "w-64")}
          >
            {myListings.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title}
              </option>
            ))}
          </select>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Panel
            title={listing.title}
            description={`Базова ціна: ${money(listing.price, listing.currency)}/ніч · Мін. ночей: ${listing.minNights}`}
          >
            {/* Crystal-clear HutsHub visual legend */}
            <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-neutral-900/[0.08] bg-white/60 px-3.5 py-2.5 text-xs text-neutral-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-3 rounded-sm border border-neutral-300 bg-white" />
                Вільно
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-3 rounded-sm bg-[#0F4C45]" />
                Заброньовано
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-3 rounded-sm bg-amber-400" />
                Очікує запит
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-3 rounded-sm bg-neutral-400" />
                Закрито власником
              </span>
            </div>
            <DateGrid
              mode="owner"
              blocked={listing.blockedDates}
              occupied={calendarMeta.occupied}
              pending={calendarMeta.pending}
              prices={calendarMeta.prices}
              currency={listing.currency}
              {...(listing.blockedReasons ? { blockedReasons: listing.blockedReasons } : {})}
              onToggle={(date) => {
                try {
                  toggleBlockedDate(listing.id, date);
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Не вдалося оновити дату");
                }
              }}
              onSelectBooked={(date) =>
                toast.info(`Дата ${fmtDate(date)} зайнята підтвердженим бронюванням`)
              }
            />
          </Panel>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <Panel title="Блокування періоду">
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Від">
                  <input
                    type="date"
                    value={rangeFrom}
                    onChange={(e) => setRangeFrom(e.target.value)}
                    className={fieldInputClass}
                  />
                </Field>
                <Field label="До">
                  <input
                    type="date"
                    value={rangeTo}
                    onChange={(e) => setRangeTo(e.target.value)}
                    className={fieldInputClass}
                  />
                </Field>
              </div>
              <Field label="Примітка (опційно)">
                <input
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  placeholder="Ремонт, власний відпочинок…"
                  className={fieldInputClass}
                />
              </Field>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                  disabled={!rangeFrom || !rangeTo}
                  onClick={() => {
                    try {
                      const dates = expandInclusiveDates(rangeFrom, rangeTo);
                      const res = setBlockedDatesBatch(listing.id, dates, "block", blockReason);
                      toast.success(`Закрито дат: ${res.changed.length}`);
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : "Помилка");
                    }
                  }}
                >
                  Закрити дати
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!rangeFrom || !rangeTo}
                  onClick={() => {
                    try {
                      const dates = expandInclusiveDates(rangeFrom, rangeTo);
                      const res = setBlockedDatesBatch(listing.id, dates, "unblock");
                      toast.success(`Відкрито дат: ${res.changed.length}`);
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : "Помилка");
                    }
                  }}
                >
                  Відкрити дати
                </Button>
              </div>
            </div>
          </Panel>

          <Panel title="Базова ціна та мінімум ночей">
            <div className="grid grid-cols-2 gap-3">
              <Field label={`Ціна / ніч (${listing.currency})`}>
                <input
                  type="number"
                  min={1}
                  value={priceInput || String(listing.price)}
                  onChange={(e) => setPriceInput(e.target.value)}
                  className={fieldInputClass}
                />
              </Field>
              <Field label="Мін. ночей">
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={minNightsInput || String(listing.minNights)}
                  onChange={(e) => setMinNightsInput(e.target.value)}
                  className={fieldInputClass}
                />
              </Field>
            </div>
            <div className="mt-3">
              <Button
                size="sm"
                className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                onClick={() => {
                  try {
                    const nextPrice = Number(priceInput || listing.price);
                    const nextMin = Number(minNightsInput || listing.minNights);
                    if (nextPrice > 0 && nextPrice !== listing.price) {
                      setBasePrice(listing.id, nextPrice);
                    }
                    if (nextMin >= 1 && nextMin !== listing.minNights) {
                      setMinNights(listing.id, nextMin);
                    }
                    toast.success("Тарифи оновлено");
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Помилка");
                  }
                }}
              >
                Зберегти базовий тариф
              </Button>
            </div>
          </Panel>

          <Panel title="Сезонні ціни">
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Початок">
                  <input
                    type="date"
                    value={seasonFrom}
                    onChange={(e) => setSeasonFrom(e.target.value)}
                    className={fieldInputClass}
                  />
                </Field>
                <Field label="Кінець">
                  <input
                    type="date"
                    value={seasonTo}
                    onChange={(e) => setSeasonTo(e.target.value)}
                    className={fieldInputClass}
                  />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Ціна / ніч">
                  <input
                    type="number"
                    min={1}
                    value={seasonPrice}
                    onChange={(e) => setSeasonPrice(e.target.value)}
                    placeholder="4500"
                    className={fieldInputClass}
                  />
                </Field>
                <Field label="Назва періоду">
                  <input
                    value={seasonLabel}
                    onChange={(e) => setSeasonLabel(e.target.value)}
                    placeholder="Високий сезон"
                    className={fieldInputClass}
                  />
                </Field>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={!seasonFrom || !seasonTo || !seasonPrice}
                onClick={() => {
                  try {
                    upsertSeasonalPrice(listing.id, {
                      from: seasonFrom,
                      to: seasonTo,
                      price: Number(seasonPrice),
                      ...(seasonLabel.trim() ? { label: seasonLabel.trim() } : {}),
                    });
                    setSeasonFrom("");
                    setSeasonTo("");
                    setSeasonPrice("");
                    setSeasonLabel("");
                    toast.success("Сезонний тариф додано");
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Помилка");
                  }
                }}
              >
                Додати сезонну ціну
              </Button>

              {listing.seasonal.length > 0 && (
                <div className="divide-y divide-neutral-100 border-t border-neutral-100 pt-2">
                  {listing.seasonal.map((s) => (
                    <div key={s.id} className="flex items-center justify-between py-2 text-xs">
                      <div>
                        <p className="font-semibold text-neutral-950">
                          {s.label || "Сезонний тариф"} ·{" "}
                          <span className="tabular-nums">
                            {money(s.price, listing.currency)}/ніч
                          </span>
                        </p>
                        <p className="text-neutral-500">{fmtRange(s.from, s.to)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setSeasonal(
                            listing.id,
                            listing.seasonal.filter((x) => x.id !== s.id),
                          )
                        }
                        className="text-red-700 hover:text-red-800"
                        aria-label="Видалити сезонний тариф"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

export function HostPricingPage() {
  return <HostCalendarPage />;
}

export function HostMessagesPage() {
  const app = useApp();
  const session = useAuthSession();
  const me = currentUser(app);
  const uid = me?.uid ?? me?.id ?? session.uid ?? "";

  const threads = useMemo(
    () =>
      app.threads.filter((t) => t.hostId === me?.id || (uid && t.hostUid === uid)),
    [app.threads, me?.id, uid],
  );

  const [activeId, setActiveId] = useState<string>(() => threads[0]?.id ?? "");
  const [replyText, setReplyText] = useState("");
  const activeThread = threads.find((t) => t.id === activeId) ?? threads[0] ?? null;

  const listingsById = useMemo(() => new Map(app.listings.map((l) => [l.id, l])), [app.listings]);
  const usersById = useMemo(() => new Map(app.users.map((u) => [u.id, u])), [app.users]);

  const handleSend = () => {
    if (!activeThread || !replyText.trim()) return;
    try {
      sendThreadMessage(activeThread.id, replyText.trim());
      setReplyText("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося надіслати");
    }
  };

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Повідомлення"
        subtitle="Пряме спілкування з гостями щодо заїзду, умов та оплати."
      />

      {threads.length === 0 ? (
        <Panel>
          <EmptyState
            icon={MessageSquare}
            title="Повідомлень поки немає"
            description="Коли мандрівник напише вам запитання щодо об'єкта, діалог з'явиться тут."
          />
        </Panel>
      ) : (
        <div className="grid overflow-hidden rounded-xl border border-neutral-200 bg-white lg:grid-cols-12">
          <div className="divide-y divide-neutral-100 border-b border-neutral-200 lg:col-span-4 lg:border-r lg:border-b-0">
            {threads.map((t) => {
              const listing = listingsById.get(t.listingId);
              const guest = usersById.get(t.travelerId);
              const lastMsg = t.messages[t.messages.length - 1];
              const selected = activeThread?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setActiveId(t.id);
                    if (t.unread) markThreadRead(t.id);
                  }}
                  className={cn(
                    "flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors",
                    selected ? "bg-[#0F4C45]/6" : "hover:bg-neutral-50",
                  )}
                >
                  <UserAvatar name={guest?.name ?? "Гість"} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-neutral-950">
                        {guest?.name ?? "Гість"}
                      </p>
                      {t.unread && (
                        <span className="text-[11px] font-semibold text-[#0F4C45]">Нове</span>
                      )}
                    </div>
                    <p className="truncate text-xs text-neutral-500">
                      {listing?.title ?? "Об'єкт"}
                    </p>
                    {lastMsg && (
                      <p className="mt-1 truncate text-xs text-neutral-600">{lastMsg.text}</p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex min-h-[420px] flex-col lg:col-span-8">
            {activeThread && (
              <>
                <div className="border-b border-neutral-100 px-5 py-3.5">
                  <p className="text-sm font-semibold text-neutral-950">
                    {usersById.get(activeThread.travelerId)?.name ?? "Гість"}
                  </p>
                  <p className="text-xs text-neutral-500">
                    {listingsById.get(activeThread.listingId)?.title ?? "Об'єкт"}
                  </p>
                </div>
                <div className="flex-1 space-y-3 overflow-y-auto p-5">
                  {activeThread.messages.map((m, i) => (
                    <div
                      key={i}
                      className={cn("flex", m.from === "host" ? "justify-end" : "justify-start")}
                    >
                      <div
                        className={cn(
                          "max-w-[78%] rounded-xl px-4 py-2.5 text-sm leading-relaxed",
                          m.from === "host"
                            ? "bg-[#0F4C45] text-white"
                            : "bg-neutral-100 text-neutral-900",
                        )}
                      >
                        <p>{m.text}</p>
                        <p
                          className={cn(
                            "mt-1 text-[11px]",
                            m.from === "host" ? "text-white/70" : "text-neutral-500",
                          )}
                        >
                          {fmtDate(m.at)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 border-t border-neutral-100 p-4">
                  <input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSend()}
                    placeholder="Напишіть відповідь гостю…"
                    className={fieldInputClass}
                  />
                  <Button
                    type="button"
                    className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                    onClick={handleSend}
                  >
                    <Send className="size-4" />
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
