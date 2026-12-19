import { useNavigate } from "@tanstack/react-router";
import { KeyRound, LifeBuoy, LogOut, Mail, MessageSquare, Send, Shield, UserRound } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { fmtDate } from "@/modules/shared/format";
import {
  createTicket,
  currentUser,
  logoutAccount,
  markThreadRead,
  replyUserTicket,
  sendResetPasswordEmail,
  sendThreadMessage,
  setRole,
  updateProfile,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";
import { NotificationsView } from "../shared/NotificationsView";
import {
  CabinetHeader,
  EmptyState,
  Field,
  fieldInputClass,
  fieldTextareaClass,
  Panel,
  StatusLabel,
  UserAvatar,
} from "../shared/primitives";

/* ============================================================================
 * 1. ПОВІДОМЛЕННЯ — Two-Pane Traveler Messaging Inbox
 * ==========================================================================*/
export function TravelerMessagesPage() {
  const app = useApp();
  const me = currentUser(app);
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState("");

  const threads = useMemo(() => {
    if (!me) return [];
    return app.threads
      .filter((t) => t.travelerId === me.id || (me.uid && t.travelerUid === me.uid))
      .sort((a, b) => {
        const lastA = a.messages[a.messages.length - 1]?.at ?? "";
        const lastB = b.messages[b.messages.length - 1]?.at ?? "";
        return lastB.localeCompare(lastA);
      });
  }, [app.threads, me]);

  const active = threads.find((t) => t.id === selectedId) ?? threads[0] ?? null;

  useEffect(() => {
    if (active && active.unread) {
      markThreadRead(active.id);
    }
  }, [active]);

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    if (!active || !draft.trim()) return;
    try {
      sendThreadMessage(active.id, draft.trim(), "guest");
      setDraft("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося надіслати");
    }
  };

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Повідомлення"
        subtitle="Прямий чат із власниками об'єктів щодо заїзду, умов проживання та оплати на місці."
      />

      {threads.length === 0 ? (
        <Panel>
          <EmptyState
            icon={MessageSquare}
            title="Переписок поки немає"
            description="Напишіть власнику зі сторінки об'єкта або з картки вашого бронювання."
          />
        </Panel>
      ) : (
        <div className="glass-card grid min-h-[480px] overflow-hidden rounded-3xl lg:grid-cols-[300px_1fr]">
          <div className="divide-y divide-neutral-900/[0.07] border-b border-neutral-900/[0.08] lg:border-r lg:border-b-0">
            {threads.map((t) => {
              const listing = app.listings.find((l) => l.id === t.listingId);
              const host = app.users.find((u) => u.id === t.hostId);
              const last = t.messages[t.messages.length - 1];
              const isSelected = active?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`flex min-h-[68px] w-full items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                    isSelected ? "bg-[#0F4C45]/[0.09]" : "hover:bg-white/60"
                  }`}
                >
                  <UserAvatar name={host?.name ?? "Власник"} avatarUrl={host?.avatarUrl} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-neutral-950">
                        {host?.name ?? "Власник"}
                      </p>
                      {t.unread && (
                        <span className="text-xs font-bold text-[#0F4C45]">
                          Нове
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-neutral-500">
                      {listing?.title ?? t.listingId}
                    </p>
                    {last && (
                      <p className="mt-1 truncate text-xs text-neutral-600">{last.text}</p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {active && (
            <div className="flex flex-col">
              <div className="border-b border-neutral-100 px-5 py-3.5">
                <p className="text-sm font-semibold text-neutral-950">
                  {app.users.find((u) => u.id === active.hostId)?.name ?? "Власник"}
                </p>
                <p className="text-xs text-neutral-500">
                  {app.listings.find((l) => l.id === active.listingId)?.title ?? active.listingId}
                </p>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto p-5">
                {active.messages.map((m, idx) => {
                  const mine = m.from === "guest";
                  return (
                    <div key={`${m.at}-${idx}`} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[80%] rounded-xl px-4 py-2.5 text-sm ${
                          mine
                            ? "bg-[#0F4C45] text-white"
                            : "border border-neutral-200 bg-neutral-50 text-neutral-900"
                        }`}
                      >
                        <p className="whitespace-pre-line">{m.text}</p>
                        <p
                          className={`mt-1 text-[11px] tabular-nums ${
                            mine ? "text-emerald-100/80" : "text-neutral-400"
                          }`}
                        >
                          {fmtDate(m.at)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
              <form
                onSubmit={handleSend}
                className="flex gap-2 border-t border-neutral-100 p-4"
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Напишіть повідомлення власнику…"
                  className={fieldInputClass}
                />
                <Button
                  type="submit"
                  disabled={!draft.trim()}
                  className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                >
                  <Send className="size-4" />
                </Button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. СПОВІЩЕННЯ
 * ==========================================================================*/
export function TravelerNotificationsPage() {
  return <NotificationsView role="traveler" />;
}

/* ============================================================================
 * 3. ПРОФІЛЬ — Personal Details, Security & Support
 * ==========================================================================*/
export function TravelerProfilePage() {
  const app = useApp();
  const session = useAuthSession();
  const navigate = useNavigate();
  const me = currentUser(app);

  const [name, setName] = useState(me?.name ?? session.displayName ?? "");
  const [phone, setPhone] = useState(me?.phone ?? "");
  const [city, setCity] = useState(me?.city ?? "");
  const [about, setAbout] = useState(me?.about ?? "");

  useEffect(() => {
    if (!me) return;
    setName(me.name);
    setPhone(me.phone);
    setCity(me.city);
    setAbout(me.about);
  }, [me]);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!me) return;
    if (name.trim().length < 2) {
      toast.error("Вкажіть ім'я (мінімум 2 символи)");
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
      toast.error(err instanceof Error ? err.message : "Не вдалося оновити профіль");
    }
  };

  const isHost = Boolean(
    session.canHost || session.accountRole === "host" || me?.canHost || me?.role === "host",
  );

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Мій профіль"
        subtitle="Ваші особисті та контактні дані для бронювань і спілкування на платформі ROVVELA."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Panel title="Особисті дані">
          <form onSubmit={handleSave} className="space-y-4">
            <div className="flex items-center gap-4 pb-2">
              <UserAvatar
                name={name || "Мандрівник"}
                avatarUrl={me?.avatarUrl ?? session.photoURL ?? undefined}
                size="lg"
              />
              <div>
                <p className="font-display text-base font-semibold text-neutral-950">
                  {name || "Мандрівник"}
                </p>
                <p className="text-xs text-neutral-500">{me?.email ?? session.email}</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Ім'я та прізвище">
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={fieldInputClass}
                />
              </Field>
              <Field label="Телефон">
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+380 67 000 00 00"
                  className={fieldInputClass}
                />
              </Field>
            </div>

            <Field label="Місто">
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Київ"
                className={fieldInputClass}
              />
            </Field>

            <Field label="Про себе">
              <textarea
                rows={3}
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                placeholder="Коротко про ваші подорожі або побажання…"
                className={fieldTextareaClass}
              />
            </Field>

            <Button type="submit" className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
              Зберегти зміни
            </Button>
          </form>
        </Panel>

        <div className="space-y-5">
          {isHost || session.isAdmin ? (
            <Panel title="Кабінет власника">
              <p className="text-sm leading-relaxed text-neutral-600">
                Керуйте вашими об&apos;єктами, календарем доступності, бронюваннями гостей та
                фінансами в одному розділі.
              </p>
              <Button
                className="mt-4 w-full bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                onClick={() => {
                  setRole("host");
                  void navigate({ to: "/host" });
                }}
              >
                <KeyRound className="size-4" /> Кабінет власника
              </Button>
            </Panel>
          ) : (
            <Panel title="Здаєте житло?">
              <p className="text-sm leading-relaxed text-neutral-600">
                Підключіть кабінет власника до вашого поточного акаунта без створення нового
                профілю — публікуйте житло та приймайте бронювання напряму.
              </p>
              <Button
                variant="outline"
                className="mt-4 w-full"
                onClick={() => void navigate({ to: "/host" })}
              >
                <KeyRound className="size-4" /> Стати власником / Здавати житло
              </Button>
            </Panel>
          )}

          {session.isAdmin && (
            <Panel title="Адміністрування">
              <p className="text-sm leading-relaxed text-neutral-600">
                Перейдіть до панелі ROVVELA CONTROL для керування платформою.
              </p>
              <Button
                variant="outline"
                className="mt-4 w-full"
                onClick={() => {
                  setRole("admin");
                  void navigate({ to: "/control" });
                }}
              >
                <Shield className="size-4" /> Відкрити ROVVELA CONTROL
              </Button>
            </Panel>
          )}

          <Panel title="Безпека та підтримка">
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center gap-2 text-neutral-700">
                <Mail className="size-4 text-neutral-400" />
                <span className="truncate">{me?.email ?? session.email}</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
                onClick={() => {
                  const targetEmail = me?.email ?? session.email;
                  if (!targetEmail) return;
                  void sendResetPasswordEmail(targetEmail)
                    .then(() => toast.success("Лист для зміни пароля надіслано"))
                    .catch((err) =>
                      toast.error(err instanceof Error ? err.message : "Помилка відправки"),
                    );
                }}
              >
                <Shield className="size-4" /> Надіслати лист для зміни пароля
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-10 w-full justify-start rounded-xl"
                onClick={() => void navigate({ to: "/account/support" })}
              >
                <LifeBuoy className="size-4" /> Звернутися до підтримки
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-10 w-full justify-start rounded-xl text-red-700 hover:bg-red-50/80 hover:text-red-800"
                onClick={() => {
                  void logoutAccount().then(() => {
                    toast.success("Ви вийшли з облікового запису");
                    void navigate({ to: "/", search: {} });
                  });
                }}
              >
                <LogOut className="size-4" /> Вийти з акаунта
              </Button>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. ПІДТРИМКА — Traveler Support Tickets
 * ==========================================================================*/
export function TravelerSupportPage() {
  const app = useApp();
  const me = currentUser(app);
  const [subject, setSubject] = useState("");
  const [text, setText] = useState("");
  const [replyById, setReplyById] = useState<Record<string, string>>({});

  const myTickets = useMemo(
    () =>
      me
        ? app.tickets
            .filter((t) => t.userId === me.id || (me.uid && t.userUid === me.uid))
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        : [],
    [app.tickets, me],
  );

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (subject.trim().length < 3 || text.trim().length < 5) {
      toast.error("Вкажіть тему та детальний опис звернення");
      return;
    }
    try {
      createTicket("traveler", subject.trim(), text.trim());
      setSubject("");
      setText("");
      toast.success("Звернення створено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Помилка створення звернення");
    }
  };

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Підтримка ROVVELA"
        subtitle="Напишіть команді підтримки, якщо виникли питання щодо бронювання чи проживання."
      />

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <Panel title="Нове звернення">
          <form onSubmit={handleCreate} className="space-y-4">
            <Field label="Тема">
              <input
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Питання щодо заселення"
                className={fieldInputClass}
              />
            </Field>
            <Field label="Опис">
              <textarea
                required
                rows={4}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Опишіть ситуацію детально…"
                className={fieldTextareaClass}
              />
            </Field>
            <Button type="submit" className="w-full bg-[#0F4C45] text-white hover:bg-[#0B3B35]">
              Надіслати звернення
            </Button>
          </form>
        </Panel>

        <Panel title="Мої звернення" noPadding>
          {myTickets.length === 0 ? (
            <EmptyState
              icon={LifeBuoy}
              title="Звернень немає"
              description="Тут відображатиметься історія вашого спілкування зі службою підтримки."
            />
          ) : (
            <div className="divide-y divide-neutral-100">
              {myTickets.map((t) => (
                <div key={t.id} className="space-y-3 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-neutral-950">{t.subject}</p>
                    <StatusLabel
                      tone={
                        t.status === "resolved"
                          ? "neutral"
                          : t.status === "in_progress"
                            ? "info"
                            : "warning"
                      }
                      label={
                        t.status === "resolved"
                          ? "Вирішено"
                          : t.status === "in_progress"
                            ? "У роботі"
                            : "Відкрито"
                      }
                    />
                  </div>
                  <div className="space-y-2 text-sm">
                    {t.messages.map((m, idx) => (
                      <div key={`${m.at}-${idx}`} className="rounded-lg bg-neutral-50 px-3.5 py-2.5">
                        <p className="text-xs font-medium text-neutral-500">
                          {m.from === "support" ? "Підтримка ROVVELA" : "Ви"} · {fmtDate(m.at)}
                        </p>
                        <p className="mt-0.5 text-neutral-800">{m.text}</p>
                      </div>
                    ))}
                  </div>
                  {t.status !== "resolved" && (
                    <div className="flex gap-2">
                      <input
                        value={replyById[t.id] ?? ""}
                        onChange={(e) =>
                          setReplyById((prev) => ({ ...prev, [t.id]: e.target.value }))
                        }
                        placeholder="Додати уточнення…"
                        className={fieldInputClass}
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const msg = (replyById[t.id] ?? "").trim();
                          if (!msg) return;
                          replyUserTicket(t.id, msg);
                          setReplyById((prev) => ({ ...prev, [t.id]: "" }));
                          toast.success("Відповідь додано");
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
        </Panel>
      </div>
    </div>
  );
}

export function TravelerSecurityPage() {
  return <TravelerProfilePage />;
}

export function TravelerPaymentsPage() {
  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Умови оплати проживання"
        subtitle="На ROVVELA оплата проживання здійснюється напряму власнику під час заселення."
      />
      <Panel title="Як працює пряма оплата власнику">
        <div className="space-y-3 text-sm leading-relaxed text-neutral-700">
          <p>
            ROVVELA не приймає онлайн-оплату за проживання та не зберігає реквізити ваших банківських
            карток.
          </p>
          <p>
            Ви розраховуєтеся безпосередньо з власником об&apos;єкта (готівкою або переказом на
            картку власника) згідно зі способом оплати, обраним під час бронювання.
          </p>
          <p>
            Після завершення поїздки підтвердіть проживання та оплату у розділі «Бронювання» — після
            підтвердження обома сторонами бронювання отримує статус завершеного.
          </p>
        </div>
      </Panel>
    </div>
  );
}

export function TravelerHistoryPage() {
  return <TravelerProfilePage />;
}

export const TravelerAccountIcons = { UserRound };
