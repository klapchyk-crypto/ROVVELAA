import { Link, useNavigate } from "@tanstack/react-router";
import {
  Bell,
  CheckCircle2,
  Cookie,
  FileText,
  Home,
  KeyRound,
  LogOut,
  Mail,
  MessageSquare,
  Send,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { NotificationsView } from "@/cabinets/shared/NotificationsView";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/lib/i18n";
import { resolvePublicSupportEmail } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import { openCookiePreferencesModal } from "@/modules/shared/cookie-consent";
import {
  activateHostCapability,
  createTicket,
  currentUser,
  isSettlementClaimTicket,
  logoutAccount,
  markThreadRead,
  replyUserTicket,
  sendThreadMessage,
  setRole,
  updateMarketingConsent,
  updateProfile,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";
import { PWAInstallButton, PushNotificationsCard } from "@/modules/shared/ui/pwa-controls";
import { TravelerBookingsPage } from "./TravelerBookingsPage";

function TravelerInboxView({ initialTab = "chats" }: { initialTab?: "chats" | "notifications" }) {
  const app = useApp();
  const [tab, setTab] = useState<"chats" | "notifications">(initialTab);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const me = currentUser(app);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const myThreads = useMemo(() => {
    if (!me) return [];
    return app.threads
      .filter((t) => t.travelerId === me.id || (me.uid && t.travelerUid === me.uid))
      .sort((a, b) => (b.messages.at(-1)?.at ?? "").localeCompare(a.messages.at(-1)?.at ?? ""));
  }, [app.threads, me]);

  const activeThread = myThreads.find((t) => t.id === selectedId) ?? myThreads[0] ?? null;

  const unreadNotifs = me
    ? app.notifications.filter(
        (n) =>
          (n.userId === me.id || (me.uid && n.userUid === me.uid)) &&
          (!n.role || n.role === "traveler") &&
          !n.read,
      ).length
    : 0;

  const handleSelectThread = (id: string) => {
    setSelectedId(id);
    markThreadRead(id);
  };

  const handleSend = () => {
    if (!activeThread || !draft.trim()) return;
    try {
      sendThreadMessage(activeThread.id, draft.trim(), "guest");
      setDraft("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося надіслати повідомлення");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
            Повідомлення та сповіщення
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Спілкування з власниками житла та оновлення щодо ваших бронювань.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-neutral-200/80 bg-white/75 p-1">
          <button
            type="button"
            onClick={() => setTab("chats")}
            className={cn(
              "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 text-sm font-medium transition-all",
              tab === "chats"
                ? "bg-neutral-950 text-white"
                : "text-neutral-600 hover:text-neutral-950",
            )}
          >
            <MessageSquare className="size-4" /> Чати ({myThreads.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("notifications")}
            className={cn(
              "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 text-sm font-medium transition-all",
              tab === "notifications"
                ? "bg-neutral-950 text-white"
                : "text-neutral-600 hover:text-neutral-950",
            )}
          >
            <Bell className="size-4" /> Сповіщення{unreadNotifs > 0 ? ` (${unreadNotifs})` : ""}
          </button>
        </div>
      </div>

      {tab === "notifications" ? (
        <NotificationsView role="traveler" />
      ) : myThreads.length === 0 ? (
        <div className="glass-sheet rounded-3xl p-10 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#0F4C45]/10 text-[#0F4C45]">
            <MessageSquare className="size-6" />
          </div>
          <h2 className="mt-4 font-display text-lg font-semibold text-neutral-950">
            Діалогів поки немає
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-neutral-600">
            Коли ви напишете власнику зі сторінки об&apos;єкта або бронювання, переписка з&apos;явиться тут.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs backdrop-blur-md md:grid-cols-[280px_1fr]">
          <aside className="divide-y divide-neutral-200/70 border-b border-neutral-200/70 md:border-r md:border-b-0">
            {myThreads.map((t) => {
              const listing = app.listings.find((l) => l.id === t.listingId);
              const last = t.messages.at(-1);
              const selected = activeThread?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectThread(t.id)}
                  className={cn(
                    "w-full p-4 text-left transition-colors",
                    selected ? "bg-[#0F4C45]/8" : "hover:bg-neutral-50",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-neutral-950">
                      {listing?.title ?? "Об'єкт"}
                    </p>
                    {t.unread && (
                      <span className="size-2 shrink-0 rounded-full bg-[#0F4C45]" aria-label="Нове" />
                    )}
                  </div>
                  <p className="mt-1 truncate text-xs text-neutral-500">
                    {last?.text ?? "Немає повідомлень"}
                  </p>
                </button>
              );
            })}
          </aside>

          {activeThread && (
            <div className="flex min-h-[380px] flex-col">
              <div className="border-b border-neutral-200/70 px-5 py-4">
                <p className="font-display text-sm font-semibold text-neutral-950">
                  {app.listings.find((l) => l.id === activeThread.listingId)?.title ?? "Діалог"}
                </p>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto p-5">
                {activeThread.messages.map((m, idx) => {
                  const mine = m.from === "guest";
                  return (
                    <div key={`${m.at}-${idx}`} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                      <div
                        className={cn(
                          "max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                          mine
                            ? "bg-[#0F4C45] text-white"
                            : "border border-neutral-200 bg-neutral-50 text-neutral-900",
                        )}
                      >
                        <p>{m.text}</p>
                        <p className={cn("mt-1 text-[10px]", mine ? "text-white/70" : "text-neutral-400")}>
                          {m.at?.slice(0, 16).replace("T", " ")}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex gap-2 border-t border-neutral-200/70 p-4">
                <Input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder="Напишіть повідомлення власнику…"
                  className="h-11 rounded-xl bg-white"
                />
                <Button
                  type="button"
                  onClick={handleSend}
                  disabled={!draft.trim()}
                  className="h-11 rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35]"
                >
                  <Send className="size-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function TravelerMessagesPage() {
  return <TravelerInboxView initialTab="chats" />;
}

export function TravelerNotificationsPage() {
  return <TravelerInboxView initialTab="notifications" />;
}

export function TravelerProfilePage() {
  const app = useApp();
  const session = useAuthSession();
  const navigate = useNavigate();
  const me = currentUser(app);

  const [name, setName] = useState(me?.name ?? session.displayName ?? "");
  const [phone, setPhone] = useState(me?.phone ?? "");
  const [city, setCity] = useState(me?.city ?? "");
  const [about, setAbout] = useState(me?.about ?? "");

  const [supportSubject, setSupportSubject] = useState("");
  const [supportMessage, setSupportMessage] = useState("");
  const [supportOpen, setSupportOpen] = useState(false);
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!me) return;
    setName(me.name ?? "");
    setPhone(me.phone ?? "");
    setCity(me.city ?? "");
    setAbout(me.about ?? "");
  }, [me?.id, me?.name, me?.phone, me?.city, me?.about]);

  const isHost = Boolean(
    session.canHost || session.accountRole === "host" || me?.canHost || me?.role === "host",
  );

  const myTickets = useMemo(() => {
    if (!me) return [];
    return app.tickets
      .filter(
        (t) =>
          !isSettlementClaimTicket(t) &&
          (t.userId === me.id || (me.uid && t.userUid === me.uid)),
      )
      .sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));
  }, [app.tickets, me]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!me) return;
    if (!name.trim()) {
      toast.error("Вкажіть ім'я");
      return;
    }
    try {
      updateProfile(me.id, {
        name: name.trim(),
        phone: phone.trim(),
        city: city.trim(),
        about: about.trim(),
      });
      toast.success("Профіль збережено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося зберегти профіль");
    }
  };

  const handleSendSupport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportSubject.trim() || !supportMessage.trim()) {
      toast.error("Заповніть тему та текст звернення");
      return;
    }
    try {
      createTicket("traveler", supportSubject.trim(), supportMessage.trim());
      setSupportSubject("");
      setSupportMessage("");
      setSupportOpen(false);
      toast.success("Звернення надіслано до підтримки ROVVELA");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося надіслати звернення");
    }
  };

  const { t } = useI18n();
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
            {t("traveler.profile.title")}
          </h1>
          <p className="mt-1 text-sm text-neutral-600">{t("traveler.profile.subtitle")}</p>
        </div>
        <PWAInstallButton compact />
      </div>

      <PushNotificationsCard allowTestNotification={session.isAdmin} />

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        {/* Personal Info Form */}
        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs backdrop-blur-md"
        >
          <div className="flex items-center justify-between gap-3 border-b border-neutral-200/70 pb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-neutral-950">
                Особисті дані
              </h2>
              <p className="text-xs text-neutral-500">{me?.email ?? session.email}</p>
            </div>
            {session.emailVerified && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="size-3.5" /> Email підтверджено
              </span>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm">
              <span className="font-medium text-neutral-800">Ім&apos;я та прізвище</span>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ваше ім'я"
                className="h-11 rounded-xl bg-white"
              />
            </label>
            <label className="space-y-1.5 text-sm">
              <span className="font-medium text-neutral-800">Телефон</span>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+380 ..."
                className="h-11 rounded-xl bg-white"
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-sm">
            <span className="font-medium text-neutral-800">Місто</span>
            <Input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Київ, Львів, Одеса…"
              className="h-11 rounded-xl bg-white"
            />
          </label>

          <label className="block space-y-1.5 text-sm">
            <span className="font-medium text-neutral-800">Про себе</span>
            <Textarea
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              rows={3}
              placeholder="Коротко про вас для власників житла"
              className="rounded-xl bg-white"
            />
          </label>

          <Button
            type="submit"
            className="h-11 rounded-xl bg-[#0F4C45] px-6 font-semibold text-white hover:bg-[#0B3B35]"
          >
            Зберегти зміни
          </Button>
        </form>

        {/* Account Access & Actions */}
        <div className="space-y-4">
          <div className="rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs backdrop-blur-md">
            <div className="flex items-start gap-3">
              <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#0F4C45]/10 text-[#0F4C45]">
                {isHost || session.isAdmin ? <KeyRound className="size-5" /> : <Home className="size-5" />}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-base font-semibold text-neutral-950">
                  {isHost || session.isAdmin ? "Кабінет власника" : "Здавати житло на ROVVELA"}
                </h2>
                <p className="mt-1 text-sm text-neutral-600">
                  {isHost || session.isAdmin
                    ? "Керуйте об'єктами, календарем доступності, запитами гостей та комісіями."
                    : "Підключіть кабінет власника до вашого поточного акаунта без створення нового профілю."}
                </p>
                <Button
                  type="button"
                  onClick={() => {
                    if (isHost || session.isAdmin) {
                      if (isHost && !session.isAdmin) setRole("host");
                      void navigate({ to: "/host" });
                      return;
                    }
                    try {
                      activateHostCapability();
                      toast.success("Кабінет власника підключено до вашого акаунта");
                      void navigate({ to: "/host" });
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : "Не вдалося підключити кабінет власника");
                    }
                  }}
                  className="mt-4 h-10 rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35]"
                >
                  {isHost || session.isAdmin ? "Відкрити кабінет власника" : "Стати власником"}
                </Button>
              </div>
            </div>
          </div>

          {session.isAdmin && (
            <div className="rounded-3xl border border-slate-200 bg-slate-900 p-6 text-white shadow-xs">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 size-5 shrink-0 text-emerald-400" />
                <div>
                  <h2 className="font-display text-base font-semibold">ROVVELA CONTROL</h2>
                  <p className="mt-1 text-sm text-slate-300">
                    Модерація об&apos;єктів, користувачі, бронювання, комісії та налаштування.
                  </p>
                  <Button
                    type="button"
                    onClick={() => {
                      setRole("admin");
                      void navigate({ to: "/control" });
                    }}
                    className="mt-4 h-10 rounded-xl bg-white px-4 font-semibold text-slate-950 hover:bg-slate-100"
                  >
                    Відкрити адмін-панель
                  </Button>
                </div>
              </div>
            </div>
          )}

          <div
            data-testid="traveler-legal-card"
            className="rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs backdrop-blur-md"
          >
            <div className="flex items-start gap-2.5">
              <FileText className="mt-0.5 size-4 shrink-0 text-[#0F4C45]" />
              <div className="min-w-0">
                <h2 className="font-display text-sm font-semibold text-neutral-950">
                  Юридичні документи та згоди
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                  Правила платформи, захист персональних даних і керування опціональними згодами.
                </p>
              </div>
            </div>

            <div className="mt-3.5 grid gap-1.5 text-xs">
              <Link
                to="/legal/$slug"
                params={{ slug: "terms" }}
                className="flex min-h-[38px] items-center justify-between rounded-xl border border-neutral-200/80 bg-neutral-50/80 px-3 py-2 font-medium text-neutral-800 transition-colors hover:bg-neutral-100"
              >
                <span>Умови використання платформи ROVVELA</span>
              </Link>
              <Link
                to="/legal/$slug"
                params={{ slug: "privacy" }}
                className="flex min-h-[38px] items-center justify-between rounded-xl border border-neutral-200/80 bg-neutral-50/80 px-3 py-2 font-medium text-neutral-800 transition-colors hover:bg-neutral-100"
              >
                <span>Політика конфіденційності</span>
              </Link>
              <Link
                to="/legal/$slug"
                params={{ slug: "booking-rules" }}
                className="flex min-h-[38px] items-center justify-between rounded-xl border border-neutral-200/80 bg-neutral-50/80 px-3 py-2 font-medium text-neutral-800 transition-colors hover:bg-neutral-100"
              >
                <span>Правила бронювання, скасування та проживання</span>
              </Link>
              <Link
                to="/legal/$slug"
                params={{ slug: "cookies" }}
                className="flex min-h-[38px] items-center justify-between rounded-xl border border-neutral-200/80 bg-neutral-50/80 px-3 py-2 font-medium text-neutral-800 transition-colors hover:bg-neutral-100"
              >
                <span>Політика використання файлів Cookie</span>
              </Link>
            </div>

            <div className="mt-3.5 space-y-2.5 border-t border-neutral-200/70 pt-3.5">
              <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-neutral-200/80 bg-white px-3 py-2.5 text-xs">
                <span className="min-w-0 leading-relaxed text-neutral-700">
                  <strong className="block font-semibold text-neutral-900">
                    Новини та пропозиції ROVVELA
                  </strong>
                  Опціональна маркетингова згода (можна будь-коли відкликати).
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(me?.marketingConsent)}
                  onChange={(e) => {
                    try {
                      updateMarketingConsent(e.target.checked);
                      toast.success(
                        e.target.checked
                          ? "Маркетингову згоду збережено"
                          : "Маркетингову згоду відкликано",
                      );
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : "Не вдалося оновити згоду");
                    }
                  }}
                  className="mt-0.5 size-4 shrink-0 accent-[#0F4C45]"
                />
              </label>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 w-full justify-start rounded-xl text-xs"
                onClick={() => openCookiePreferencesModal()}
              >
                <Cookie className="size-3.5 text-[#0F4C45]" />
                Налаштування файлів Cookie
              </Button>
            </div>
          </div>

          {!session.isAdmin ? (
            <div
              data-testid="traveler-support-card"
              className="rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs backdrop-blur-md"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-semibold text-neutral-950">
                  Підтримка {myTickets.length > 0 ? `(${myTickets.length})` : ""}
                </h2>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setSupportOpen((v) => !v)}
                >
                  {supportOpen ? "Сховати" : "Написати"}
                </Button>
              </div>
              <p className="mt-1 text-xs text-neutral-600">
                E-mail:{" "}
                <a
                  href={`mailto:${resolvePublicSupportEmail(app.settings.operatorContactEmail, app.settings.supportEmail)}`}
                  data-testid="traveler-support-email-link"
                  className="inline-flex items-center gap-1 font-medium text-[#0F4C45] hover:underline"
                >
                  <Mail className="size-3" />
                  {resolvePublicSupportEmail(
                    app.settings.operatorContactEmail,
                    app.settings.supportEmail,
                  )}
                </a>
              </p>

              {supportOpen && (
                <form onSubmit={handleSendSupport} className="mt-3 space-y-3">
                  <Input
                    value={supportSubject}
                    onChange={(e) => setSupportSubject(e.target.value)}
                    placeholder="Тема звернення"
                    className="h-10 rounded-xl bg-white"
                  />
                  <Textarea
                    value={supportMessage}
                    onChange={(e) => setSupportMessage(e.target.value)}
                    rows={3}
                    placeholder="Опишіть питання…"
                    className="rounded-xl bg-white"
                  />
                  <Button type="submit" size="sm" className="h-10 rounded-xl bg-neutral-950 text-white">
                    Надіслати
                  </Button>
                </form>
              )}

              {myTickets.length > 0 && (
                <div className="mt-4 space-y-3 border-t border-neutral-200/70 pt-4">
                  <p className="text-xs font-medium text-neutral-500">Мої звернення</p>
                  {myTickets.slice(0, 5).map((ticket) => {
                    const statusLabel =
                      ticket.status === "open"
                        ? "Відкрито"
                        : ticket.status === "in_progress"
                          ? "У роботі"
                          : "Вирішено";
                    const replyDraft = ticketReplies[ticket.id] ?? "";
                    return (
                      <div
                        key={ticket.id}
                        className="space-y-2 rounded-2xl border border-neutral-200/80 bg-neutral-50/70 p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs font-semibold text-neutral-900">
                            {ticket.subject}
                          </p>
                          <span
                            className={cn(
                              "shrink-0 text-[11px] font-medium",
                              ticket.status === "resolved"
                                ? "text-emerald-700"
                                : ticket.status === "in_progress"
                                  ? "text-amber-700"
                                  : "text-slate-600",
                            )}
                          >
                            {statusLabel}
                          </span>
                        </div>
                        <div className="space-y-1.5 text-xs">
                          {ticket.messages.slice(-3).map((m, idx) => (
                            <p
                              key={`${m.at}-${idx}`}
                              className={cn(
                                "rounded-xl px-2.5 py-1.5 leading-relaxed",
                                m.from === "support"
                                  ? "bg-[#0F4C45]/10 text-neutral-900"
                                  : "bg-white text-neutral-700",
                              )}
                            >
                              <span className="font-semibold">
                                {m.from === "support" ? "Підтримка: " : "Ви: "}
                              </span>
                              {m.text}
                            </p>
                          ))}
                        </div>
                        {ticket.status !== "resolved" && (
                          <div className="flex gap-1.5 pt-1">
                            <Input
                              value={replyDraft}
                              onChange={(e) =>
                                setTicketReplies((prev) => ({
                                  ...prev,
                                  [ticket.id]: e.target.value,
                                }))
                              }
                              placeholder="Додати відповідь…"
                              className="h-9 rounded-lg bg-white text-xs"
                            />
                            <Button
                              type="button"
                              size="sm"
                              disabled={!replyDraft.trim()}
                              onClick={() => {
                                try {
                                  replyUserTicket(ticket.id, replyDraft.trim());
                                  setTicketReplies((prev) => ({ ...prev, [ticket.id]: "" }));
                                  toast.success("Повідомлення додано до звернення");
                                } catch (err) {
                                  toast.error(
                                    err instanceof Error ? err.message : "Не вдалося надіслати відповідь",
                                  );
                                }
                              }}
                              className="h-9 rounded-lg bg-[#0F4C45] px-3 text-xs text-white hover:bg-[#0B3B35]"
                            >
                              <Send className="size-3.5" />
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-4 border-t border-neutral-200/70 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    void logoutAccount().then(() => {
                      toast.success("Ви вийшли з акаунта");
                      void navigate({ to: "/", search: {} });
                    });
                  }}
                  className="h-10 w-full justify-center rounded-xl border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800"
                >
                  <LogOut className="size-4" /> Вийти з акаунта
                </Button>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs backdrop-blur-md">
              <Button
                type="button"
                variant="outline"
                data-testid="admin-profile-logout-btn"
                onClick={() => {
                  void logoutAccount().then(() => {
                    toast.success("Ви вийшли з акаунта");
                    void navigate({ to: "/", search: {} });
                  });
                }}
                className="h-10 w-full justify-center rounded-xl border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800"
              >
                <LogOut className="size-4" /> Вийти з акаунта
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Clean legacy aliases — zero 404s, zero separate duplicate pages
export function TravelerHistoryPage() {
  return <TravelerBookingsPage />;
}
export function TravelerPaymentsPage() {
  return <TravelerBookingsPage />;
}
export function TravelerSecurityPage() {
  return <TravelerProfilePage />;
}
export function TravelerSupportPage() {
  return <TravelerProfilePage />;
}
