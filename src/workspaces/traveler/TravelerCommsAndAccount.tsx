import { Link, useNavigate } from "@tanstack/react-router";
import {
  Camera,
  CreditCard,
  History,
  KeyRound,
  LifeBuoy,
  LogOut,
  MailCheck,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  Star,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { uploadUserAvatar } from "@/lib/storage";
import { sendPasswordReset, updateUserPassword } from "@/lib/supabase";
import { DIRECT_PAYMENT_METHOD_LABELS, HOST_PAYMENT_STATUS_LABELS } from "@/modules/shared/catalog";
import { fmtDate, fmtDateTime, money } from "@/modules/shared/format";
import {
  createTicket,
  currentUser,
  isTravelerOfRecord,
  logoutAccount,
  markThreadRead,
  replyUserTicket,
  sendThreadMessage,
  updateMarketingConsent,
  updateProfile,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";
import { NotificationCenter } from "../core/NotificationCenter";
import {
  BookingStatusText,
  EmptyView,
  FieldRow,
  MetricStrip,
  PageTitle,
  PhotoFrame,
  StatusText,
  Surface,
  TicketStatusText,
  UserAvatar,
  WorkspacePage,
  wsInput,
  wsTextarea,
} from "../core/ui";

/* ============================================================================
 * 5. ПОВІДОМЛЕННЯ — Master-Detail Traveler Messaging
 * ==========================================================================*/
export function TravelerMessagesPage() {
  const app = useApp();
  const me = currentUser(app);
  const myThreads = useMemo(
    () =>
      me
        ? app.threads.filter((t) => t.travelerId === me.id || (me.uid && t.travelerUid === me.uid))
        : [],
    [app.threads, me],
  );

  const [activeId, setActiveId] = useState<string>(myThreads[0]?.id ?? "");
  const [draft, setDraft] = useState("");
  const activeThread = myThreads.find((t) => t.id === activeId) ?? myThreads[0] ?? null;

  useEffect(() => {
    if (activeThread?.unread) {
      markThreadRead(activeThread.id);
    }
  }, [activeThread?.id, activeThread?.unread]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !draft.trim()) return;
    try {
      sendThreadMessage(activeThread.id, draft.trim());
      setDraft("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося надіслати повідомлення");
    }
  };

  return (
    <WorkspacePage>
      <PageTitle
        title="Повідомлення"
        subtitle="Пряме спілкування з власниками об'єктів щодо деталей заїзду, правил та зручностей."
      />

      {myThreads.length === 0 ? (
        <Surface>
          <EmptyView
            icon={MessageSquare}
            title="Поки немає діалогів"
            description="Напишіть власнику зі сторінки будь-якого об'єкта або вашого бронювання — листування збережеться тут."
            action={
              <Button className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]" asChild>
                <Link to="/">Перейти до каталогу</Link>
              </Button>
            }
          />
        </Surface>
      ) : (
        <div className="grid min-h-[540px] overflow-hidden rounded-xl border border-slate-200/80 bg-white lg:grid-cols-[320px_1fr]">
          {/* Thread list */}
          <div className="divide-y divide-slate-100 border-b border-slate-200/80 lg:border-r lg:border-b-0">
            {myThreads.map((t) => {
              const listing = app.listings.find((l) => l.id === t.listingId);
              const host = app.users.find(
                (u) => u.id === t.hostId || (t.hostUid && u.uid === t.hostUid),
              );
              const last = t.messages[t.messages.length - 1];
              const isSelected = activeThread?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveId(t.id)}
                  className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                    isSelected ? "bg-[#0F4C45]/[0.07]" : "hover:bg-slate-50"
                  }`}
                >
                  <PhotoFrame
                    src={listing?.photos[0]}
                    alt={listing?.title ?? "Об'єкт"}
                    className="size-11 shrink-0 rounded-lg"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {host?.name ?? "Власник"}
                      </p>
                      {t.unread && (
                        <span className="text-[11px] font-semibold text-[#0F4C45]">Нове</span>
                      )}
                    </div>
                    <p className="truncate text-xs text-slate-500">
                      {listing?.title ?? t.listingId}
                    </p>
                    {last && <p className="mt-1 truncate text-xs text-slate-600">{last.text}</p>}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active conversation */}
          {activeThread ? (
            <div className="flex flex-col">
              {(() => {
                const listing = app.listings.find((l) => l.id === activeThread.listingId);
                const host = app.users.find(
                  (u) =>
                    u.id === activeThread.hostId ||
                    (activeThread.hostUid && u.uid === activeThread.hostUid),
                );
                return (
                  <>
                    <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-950">
                          {host?.name ?? "Власник об'єкта"}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {listing?.title ?? activeThread.listingId}
                        </p>
                      </div>
                      {listing && (
                        <Button variant="outline" size="sm" asChild>
                          <Link to="/listing/$id" params={{ id: listing.id }}>
                            Об&apos;єкт
                          </Link>
                        </Button>
                      )}
                    </div>

                    <div className="flex-1 space-y-3 overflow-y-auto p-5">
                      {activeThread.messages.map((m, idx) => {
                        const mine = m.from === "guest";
                        return (
                          <div
                            key={`${m.at}-${idx}`}
                            className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                          >
                            <div
                              className={`max-w-[80%] rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                                mine
                                  ? "bg-[#0F4C45] text-white"
                                  : "border border-slate-200 bg-slate-50 text-slate-900"
                              }`}
                            >
                              {m.text}
                            </div>
                            <span className="mt-1 text-[11px] text-slate-400 tabular-nums">
                              {fmtDateTime(m.at)}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <form
                      onSubmit={handleSend}
                      className="flex items-center gap-2 border-t border-slate-100 p-4"
                    >
                      <input
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder="Напишіть повідомлення власнику…"
                        className={wsInput}
                      />
                      <Button
                        type="submit"
                        disabled={!draft.trim()}
                        className="shrink-0 bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                      >
                        <Send className="size-4" /> Надіслати
                      </Button>
                    </form>
                  </>
                );
              })()}
            </div>
          ) : null}
        </div>
      )}
    </WorkspacePage>
  );
}

/* ============================================================================
 * 6. СПОВІЩЕННЯ — Traveler Notification Center
 * ==========================================================================*/
export function TravelerNotificationsPage() {
  return (
    <NotificationCenter
      role="traveler"
      title="Сповіщення"
      subtitle="Зміни статусів бронювань, відповіді власників та сервісні повідомлення ROVVELA."
    />
  );
}

/* ============================================================================
 * 7. ПЛАТЕЖІ — Direct-to-Owner Settlement & Transaction Ledger
 * ==========================================================================*/
export function TravelerPaymentsPage() {
  const app = useApp();
  const me = currentUser(app);

  const myBookings = useMemo(
    () =>
      me
        ? app.bookings
            .filter((b) => isTravelerOfRecord(b, me))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [app.bookings, me],
  );

  const myPayments = useMemo(
    () =>
      me
        ? app.payments
            .filter(
              (p) =>
                (me.uid && p.travelerUid === me.uid) ||
                myBookings.some((b) => b.id === p.bookingId),
            )
            .sort((a, b) => b.at.localeCompare(a.at))
        : [],
    [app.payments, me, myBookings],
  );

  const totalConfirmed = myBookings
    .filter((b) => ["confirmed", "checked_in", "completed"].includes(b.status))
    .reduce((sum, b) => sum + b.total, 0);
  const totalRefunded = myPayments
    .filter((p) => p.type === "refund" && p.status === "success")
    .reduce((sum, p) => sum + p.amount, 0);
  const paidOnSite = myBookings.filter((b) => b.hostPaymentStatus === "owner_confirmed").length;

  return (
    <WorkspacePage>
      <PageTitle
        title="Платежі та розрахунки"
        subtitle="На ROVVELA розрахунки за проживання здійснюються напряму з власником при заїзді або за домовленістю. Нижче — повний облік сум і повернень."
      />

      <MetricStrip
        columns={3}
        items={[
          {
            label: "Сума підтверджених броней",
            value: money(totalConfirmed),
            hint: "Прямий розрахунок із власником",
          },
          {
            label: "Підтверджено оплат на місці",
            value: paidOnSite,
            tone: "positive",
            hint: `Із ${myBookings.length} бронювань`,
          },
          {
            label: "Повернення",
            value: money(totalRefunded),
            hint: "Зафіксовані повернення за скасуваннями",
          },
        ]}
      />

      <Surface title="Розрахунки за бронюваннями" noPadding>
        {myBookings.length === 0 ? (
          <EmptyView
            icon={CreditCard}
            title="Історія розрахунків порожня"
            description="Після оформлення бронювання деталі розрахунку з власником з'являться тут."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Бронювання</th>
                  <th className="px-4 py-3">Дати</th>
                  <th className="px-4 py-3">Спосіб оплати</th>
                  <th className="px-4 py-3">Статус розрахунку</th>
                  <th className="px-5 py-3 text-right">Сума</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {myBookings.map((b) => {
                  const listing = app.listings.find((l) => l.id === b.listingId);
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">
                          {listing?.title ?? b.listingId}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">#{b.id.slice(0, 8)}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {fmtDate(b.from, false)} – {fmtDate(b.to)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {b.paymentMethod
                          ? DIRECT_PAYMENT_METHOD_LABELS[b.paymentMethod]
                          : "На місці"}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <StatusText
                          tone={
                            b.hostPaymentStatus === "owner_confirmed"
                              ? "positive"
                              : b.hostPaymentStatus === "disputed"
                                ? "danger"
                                : "warning"
                          }
                          label={
                            HOST_PAYMENT_STATUS_LABELS[b.hostPaymentStatus ?? "awaiting_onsite"]
                          }
                        />
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-slate-950">
                        {money(b.total, b.currency ?? "UAH")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Surface>

      {myPayments.length > 0 && (
        <Surface title="Журнал зафіксованих транзакцій" noPadding>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Дата</th>
                  <th className="px-4 py-3">Тип</th>
                  <th className="px-4 py-3">Референс</th>
                  <th className="px-4 py-3">Статус</th>
                  <th className="px-5 py-3 text-right">Сума</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {myPayments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-5 py-3 text-xs text-slate-600 tabular-nums">
                      {fmtDateTime(p.at)}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-800">{p.type}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">
                      {p.transferRef || p.orderId || p.id}
                    </td>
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
                            ? "Підтверджено"
                            : p.status === "failed"
                              ? "Відхилено"
                              : "Очікує"
                        }
                      />
                    </td>
                    <td className="px-5 py-3 text-right font-semibold tabular-nums">
                      {money(p.amount, p.currency ?? "UAH")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Surface>
      )}
    </WorkspacePage>
  );
}

/* ============================================================================
 * 8. ІСТОРІЯ — Unified Travel & Review Activity Archive
 * ==========================================================================*/
export function TravelerHistoryPage() {
  const app = useApp();
  const me = currentUser(app);

  const myBookings = useMemo(
    () =>
      me
        ? app.bookings
            .filter((b) => isTravelerOfRecord(b, me))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [app.bookings, me],
  );

  const myReviews = useMemo(
    () =>
      me
        ? app.reviews
            .filter((r) => r.authorId === me.id || (me.uid && r.authorUid === me.uid))
            .sort((a, b) => b.at.localeCompare(a.at))
        : [],
    [app.reviews, me],
  );

  const activity = me?.activity ?? [];

  return (
    <WorkspacePage>
      <PageTitle
        title="Історія подорожей та активності"
        subtitle="Архів усіх завершених і минулих бронювань, опублікованих відгуків та дій вашого акаунта."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Surface title="Хронологія бронювань" noPadding>
          {myBookings.length === 0 ? (
            <EmptyView
              icon={History}
              title="Історія порожня"
              description="Усі ваші поїздки та статуси бронювань будуть зафіксовані тут."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {myBookings.map((b) => {
                const listing = app.listings.find((l) => l.id === b.listingId);
                return (
                  <div key={b.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {listing?.title ?? b.listingId}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                        {fmtDate(b.from)} — {fmtDate(b.to)} · {money(b.total, b.currency ?? "UAH")}
                      </p>
                    </div>
                    <BookingStatusText status={b.status} />
                  </div>
                );
              })}
            </div>
          )}
        </Surface>

        <Surface title="Мої відгуки" noPadding>
          {myReviews.length === 0 ? (
            <EmptyView
              icon={Star}
              title="Відгуків ще немає"
              description="Після завершення поїздки ви зможете оцінити житло в розділі «Бронювання»."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {myReviews.map((r) => {
                const listing = app.listings.find((l) => l.id === r.listingId);
                return (
                  <div key={r.id} className="space-y-1.5 px-5 py-4">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-900">
                        {listing?.title ?? r.listingId}
                      </span>
                      <span className="tabular-nums">
                        Оцінка {r.rating}/5 · {fmtDate(r.at)}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-slate-700">{r.text}</p>
                    {r.reply && (
                      <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                        <strong className="text-slate-800">Відповідь власника:</strong> {r.reply}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Surface>
      </div>

      {activity.length > 0 && (
        <Surface title="Журнал активності акаунта" noPadding>
          <div className="divide-y divide-slate-100">
            {activity.slice(0, 12).map((item, i) => (
              <div
                key={`${item.at}-${i}`}
                className="flex items-center justify-between gap-4 px-5 py-3 text-sm"
              >
                <span className="text-slate-700">{item.text}</span>
                <span className="shrink-0 text-xs text-slate-400 tabular-nums">
                  {fmtDateTime(item.at)}
                </span>
              </div>
            ))}
          </div>
        </Surface>
      )}
    </WorkspacePage>
  );
}

/* ============================================================================
 * 9. ПРОФІЛЬ І БЕЗПЕКА — Personal Info, Avatar, Password & Consents
 * ==========================================================================*/
export function TravelerProfilePage() {
  const app = useApp();
  const session = useAuthSession();
  const navigate = useNavigate();
  const me = currentUser(app);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(me?.name ?? session.displayName ?? "");
  const [phone, setPhone] = useState(me?.phone ?? "");
  const [city, setCity] = useState(me?.city ?? "");
  const [about, setAbout] = useState(me?.about ?? "");
  const [uploading, setUploading] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);

  useEffect(() => {
    if (!me) return;
    setName(me.name);
    setPhone(me.phone);
    setCity(me.city);
    setAbout(me.about);
  }, [me?.id]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!me) return;
    try {
      updateProfile(me.id, {
        name: name.trim(),
        phone: phone.trim(),
        city: city.trim(),
        about: about.trim(),
      });
      toast.success("Профіль успішно оновлено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося зберегти профіль");
    }
  };

  const handleAvatarUpload = async (file: File) => {
    if (!me) return;
    setUploading(true);
    try {
      const { url } = await uploadUserAvatar(file);
      updateProfile(me.id, { avatarUrl: url });
      toast.success("Фото профілю оновлено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося завантажити фото");
    } finally {
      setUploading(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error("Новий пароль має містити щонайменше 8 символів");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Паролі не співпадають");
      return;
    }
    setPwBusy(true);
    try {
      await updateUserPassword(newPassword);
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Пароль успішно змінено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося оновити пароль");
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <WorkspacePage>
      <PageTitle
        title="Профіль та безпека"
        subtitle="Керуйте особистими даними, фото профілю, згодами та налаштуваннями доступу."
      />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Surface title="Особисті дані">
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="flex items-center gap-4 pb-2">
              <UserAvatar
                name={me?.name ?? session.displayName ?? "U"}
                avatarUrl={me?.avatarUrl ?? session.photoURL ?? undefined}
                size="lg"
              />
              <div>
                <p className="text-sm font-semibold text-slate-950">
                  {me?.name ?? session.displayName}
                </p>
                <p className="text-xs text-slate-500">{session.email}</p>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleAvatarUpload(file);
                    e.target.value = "";
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploading}
                  className="mt-2"
                  onClick={() => fileRef.current?.click()}
                >
                  <Camera className="size-3.5" /> {uploading ? "Завантаження…" : "Змінити фото"}
                </Button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FieldRow label="Ім'я та прізвище">
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={wsInput}
                />
              </FieldRow>
              <FieldRow label="Телефон">
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+380…"
                  className={wsInput}
                />
              </FieldRow>
            </div>

            <FieldRow label="Місто">
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Київ, Львів, Івано-Франківськ…"
                className={wsInput}
              />
            </FieldRow>

            <FieldRow label="Про себе">
              <textarea
                rows={3}
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                placeholder="Коротка інформація для власників під час бронювання…"
                className={wsTextarea}
              />
            </FieldRow>

            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={Boolean(me?.marketingConsent)}
                  onChange={(e) => {
                    try {
                      updateMarketingConsent(e.target.checked);
                      toast.success("Налаштування розсилки оновлено");
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : "Помилка оновлення");
                    }
                  }}
                  className="size-4 rounded border-slate-300 accent-[#0F4C45]"
                />
                <span>Отримувати добірки та новини ROVVELA на email</span>
              </label>
              <Button type="submit" className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
                Зберегти зміни
              </Button>
            </div>
          </form>
        </Surface>

        <div className="space-y-6">
          <Surface title="Безпека та пароль">
            <div className="mb-4 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-xs">
              <div className="flex items-center gap-2.5">
                <MailCheck className="size-4 text-emerald-700" />
                <div>
                  <p className="font-medium text-slate-900">{session.email}</p>
                  <p className="text-slate-500">
                    {session.emailVerified
                      ? "Електронну пошту підтверджено"
                      : "Очікує підтвердження"}
                  </p>
                </div>
              </div>
              <ShieldCheck className="size-4 text-emerald-700" />
            </div>

            <form onSubmit={handlePasswordChange} className="space-y-3.5">
              <FieldRow label="Новий пароль (мін. 8 символів)">
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Введіть новий пароль"
                  className={wsInput}
                />
              </FieldRow>
              <FieldRow label="Підтвердження пароля">
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Повторіть пароль"
                  className={wsInput}
                />
              </FieldRow>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  type="submit"
                  disabled={pwBusy}
                  className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                >
                  <KeyRound className="size-4" /> {pwBusy ? "Оновлюємо…" : "Змінити пароль"}
                </Button>
                {session.email && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      void sendPasswordReset(session.email!)
                        .then(() => toast.success("Лист для скидання пароля надіслано на пошту"))
                        .catch((err) =>
                          toast.error(err instanceof Error ? err.message : "Помилка надсилання"),
                        );
                    }}
                  >
                    Скинути через email
                  </Button>
                )}
              </div>
            </form>
          </Surface>

          <Surface title="Сесія облікового запису">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs leading-relaxed text-slate-600">
                Завершіть поточну сесію на цьому пристрої, якщо працюєте зі спільного
                комп&apos;ютера.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  void logoutAccount().then(() => {
                    toast.success("Ви вийшли з акаунта");
                    void navigate({ to: "/" });
                  });
                }}
              >
                <LogOut className="size-4" /> Вийти
              </Button>
            </div>
          </Surface>
        </div>
      </div>
    </WorkspacePage>
  );
}

/* ============================================================================
 * 10. ПІДТРИМКА — Traveler Support Tickets & Live Replies
 * ==========================================================================*/
export function TravelerSupportPage() {
  const app = useApp();
  const me = currentUser(app);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  const myTickets = useMemo(
    () =>
      me
        ? app.tickets
            .filter(
              (t) =>
                t.from === "traveler" && (t.userId === me.id || (me.uid && t.userUid === me.uid)),
            )
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        : [],
    [app.tickets, me],
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    try {
      createTicket("traveler", subject.trim(), message.trim());
      setSubject("");
      setMessage("");
      toast.success("Звернення створено. Служба підтримки ROVVELA відповість найближчим часом.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося створити звернення");
    }
  };

  return (
    <WorkspacePage>
      <PageTitle
        title="Служба підтримки"
        subtitle="Допомога з бронюваннями, скасуваннями, суперечками та технічними питаннями."
      />

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <Surface title="Нове звернення">
          <form onSubmit={handleCreate} className="space-y-4">
            <FieldRow label="Тема звернення">
              <input
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Наприклад: Питання щодо бронювання"
                className={wsInput}
              />
            </FieldRow>
            <FieldRow label="Опис ситуації">
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Опишіть проблему якомога детальніше…"
                className={wsTextarea}
              />
            </FieldRow>
            <Button type="submit" className="w-full bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
              <Plus className="size-4" /> Надіслати звернення
            </Button>
          </form>
        </Surface>

        <Surface title="Мої звернення" noPadding>
          {myTickets.length === 0 ? (
            <EmptyView
              icon={LifeBuoy}
              title="Звернень поки немає"
              description="Створіть тікет ліворуч, якщо вам потрібна допомога команди ROVVELA."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {myTickets.map((t) => (
                <div key={t.id} className="space-y-3 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-950">{t.subject}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        #{t.id.slice(0, 8)} · Оновлено {fmtDateTime(t.updatedAt)}
                      </p>
                    </div>
                    <TicketStatusText status={t.status} />
                  </div>

                  <div className="space-y-2 rounded-lg bg-slate-50 p-3.5 text-sm">
                    {t.messages.map((m, idx) => (
                      <div key={`${m.at}-${idx}`} className="space-y-0.5">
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
                        value={replyText[t.id] ?? ""}
                        onChange={(e) =>
                          setReplyText((prev) => ({ ...prev, [t.id]: e.target.value }))
                        }
                        placeholder="Додати уточнення…"
                        className={wsInput}
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const text = (replyText[t.id] ?? "").trim();
                          if (!text) return;
                          try {
                            replyUserTicket(t.id, text);
                            setReplyText((prev) => ({ ...prev, [t.id]: "" }));
                            toast.success("Відповідь додано");
                          } catch (err) {
                            toast.error(err instanceof Error ? err.message : "Помилка");
                          }
                        }}
                      >
                        <Send className="size-3.5" /> Надіслати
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
