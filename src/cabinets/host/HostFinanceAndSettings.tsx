import { Link, useNavigate } from "@tanstack/react-router";
import {
  Bell,
  FileText,
  Flag,
  HelpCircle,
  LogOut,
  MessageSquare,
  Send,
  Star,
  Wallet,
} from "lucide-react";
import { useMemo, useState } from "react";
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
  fieldInputClass,
  fieldSelectClass,
  fieldTextareaClass,
} from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { fmtDate, money } from "@/modules/shared/format";
import {
  calcHostCommissionSummary,
  resolveEffectiveCommissionPct,
  validatePayoutRequisites,
} from "@/modules/shared/pricing";
import {
  createTicket,
  currentUser,
  flagReview,
  getCurrentHostAgreementVersion,
  isHostOfRecord,
  isOwnerOfListing,
  logoutAccount,
  replyReview,
  replyUserTicket,
  saveHostPayoutSettings,
  updateProfile,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";

type CommTab = "all" | "open" | "overdue" | "paid";

export function HostCommissionsPage() {
  const app = useApp();
  const session = useAuthSession();
  const me = currentUser(app);
  const uid = me?.uid ?? me?.id ?? session.uid ?? "";

  const [tab, setTab] = useState<CommTab>("all");
  const [transferRef, setTransferRef] = useState("");
  const [transferNote, setTransferNote] = useState("");

  const myBookings = useMemo(
    () => app.bookings.filter((b) => !b.isTest && isHostOfRecord(b, me)),
    [app.bookings, me],
  );

  const myEntries = useMemo(
    () =>
      (app.commissionEntries ?? [])
        .filter((e) => !e.isTest && (e.hostId === me?.id || (uid && e.hostUid === uid)))
        .sort((a, b) => b.accruedAt.localeCompare(a.accruedAt)),
    [app.commissionEntries, me?.id, uid],
  );

  const myPayments = useMemo(
    () =>
      (app.commissionPayments ?? [])
        .filter((p) => p.hostId === me?.id || (uid && p.hostUid === uid))
        .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate)),
    [app.commissionPayments, me?.id, uid],
  );

  const summary = useMemo(
    () => calcHostCommissionSummary(myBookings, myEntries),
    [myBookings, myEntries],
  );

  const listingsById = useMemo(() => new Map(app.listings.map((l) => [l.id, l])), [app.listings]);

  const effectiveRate = me?.commissionOverridePct ?? app.settings.commissionPct;

  const filtered = useMemo(() => {
    return myEntries.filter((e) => {
      const rem = Math.max(0, e.commissionAmount - e.paidAmount);
      if (tab === "open") return e.status !== "paid" && e.status !== "waived" && rem > 0;
      if (tab === "overdue") return e.status === "overdue" && rem > 0;
      if (tab === "paid") return e.status === "paid" || e.status === "waived";
      return true;
    });
  }, [myEntries, tab]);

  const handleReportTransfer = () => {
    if (transferRef.trim().length < 3) {
      toast.error("Вкажіть номер або дату банківського переказу");
      return;
    }
    try {
      createTicket(
        "host",
        `Підтвердження переказу комісії ROVVELA (${transferRef.trim()})`,
        `Поточний залишок до сплати: ${money(summary.currentDebt, "UAH")}.\nРеференс переказу: ${transferRef.trim()}.\n${transferNote.trim()}`,
      );
      setTransferRef("");
      setTransferNote("");
      toast.success("Повідомлення про переказ надіслано адміністратору");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Помилка відправки");
    }
  };

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Фінанси та комісії"
        subtitle={`Прозорий облік прямого доходу та комісії ROVVELA (${effectiveRate}% від підтверджених проживань).`}
      />

      <KpiRow
        items={[
          {
            label: "Прямий оборот власника",
            value: money(summary.completedStayTurnover, "UAH"),
            note: `Завершених проживань: ${summary.completedCount}`,
          },
          {
            label: "Нараховано комісії",
            value: money(summary.totalAccrued, "UAH"),
            note: `Ставка: ${effectiveRate}%`,
          },
          {
            label: "Сплачено комісії",
            value: money(summary.totalPaid, "UAH"),
            tone: "positive",
          },
          {
            label: "Залишок до сплати",
            value: money(summary.currentDebt, "UAH"),
            note: summary.overdueCount > 0 ? `Прострочено: ${summary.overdueCount}` : "Без прострочень",
            tone: summary.overdueDebt > 0 ? "danger" : summary.currentDebt > 0 ? "warning" : "default",
          },
        ]}
      />

      <FilterTabs<CommTab>
        value={tab}
        onChange={setTab}
        options={[
          { value: "all", label: "Усі нарахування", count: myEntries.length },
          {
            value: "open",
            label: "До сплати",
            count: myEntries.filter(
              (e) => e.status !== "paid" && e.status !== "waived" && e.commissionAmount - e.paidAmount > 0,
            ).length,
          },
          {
            value: "overdue",
            label: "Прострочені",
            count: myEntries.filter((e) => e.status === "overdue" && e.commissionAmount - e.paidAmount > 0).length,
          },
          {
            value: "paid",
            label: "Оплачені",
            count: myEntries.filter((e) => e.status === "paid" || e.status === "waived").length,
          },
        ]}
      />

      <Panel title="Реєстр нарахувань комісії" noPadding>
        {filtered.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="Нарахувань комісії поки немає"
            description="Комісія нараховується лише після того, як ви і гість підтвердите завершене проживання."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50/80 text-xs font-medium text-neutral-500">
                <tr>
                  <th className="px-5 py-3">Об'єкт / Бронювання</th>
                  <th className="px-4 py-3 text-right">Сума проживання</th>
                  <th className="px-4 py-3 text-right">Ставка</th>
                  <th className="px-4 py-3 text-right">Комісія</th>
                  <th className="px-4 py-3 text-right">Залишок</th>
                  <th className="px-4 py-3">Термін</th>
                  <th className="px-5 py-3 text-right">Статус</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filtered.map((entry) => {
                  const listing = listingsById.get(entry.listingId);
                  const remaining = Math.max(0, entry.commissionAmount - entry.paidAmount);
                  const pct =
                    entry.commissionPct ??
                    (listing ? resolveEffectiveCommissionPct(app.settings, listing, me ?? undefined) : app.settings.commissionPct);
                  return (
                    <tr key={entry.id}>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-neutral-950">
                          {listing?.title ?? "Об'єкт"}
                        </p>
                        <p className="text-xs text-neutral-500">
                          Бронювання #{entry.bookingId.slice(0, 8)} · {fmtDate(entry.accruedAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums">
                        {money(entry.bookingTotal, entry.currency)}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums text-neutral-600">
                        {pct}%
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold tabular-nums">
                        {money(entry.commissionAmount, entry.currency)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold tabular-nums">
                        {money(remaining, entry.currency)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-neutral-600 tabular-nums">
                        до {fmtDate(entry.dueAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <CommissionStatusLabel status={entry.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="Повідомити про переказ комісії"
          description="Після оплати за реквізитами ROVVELA надішліть референс для зарахування адміністратором."
        >
          <div className="space-y-3">
            <Field label="Номер платіжного доручення / референс">
              <input
                value={transferRef}
                onChange={(e) => setTransferRef(e.target.value)}
                placeholder="Наприклад: IBAN-2026-0419"
                className={fieldInputClass}
              />
            </Field>
            <Field label="Коментар (опційно)">
              <textarea
                rows={3}
                value={transferNote}
                onChange={(e) => setTransferNote(e.target.value)}
                placeholder="Вкажіть дату переказу або ID бронювань…"
                className={fieldTextareaClass}
              />
            </Field>
            <Button
              type="button"
              className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
              onClick={handleReportTransfer}
            >
              <Send className="size-4" /> Надіслати підтвердження переказу
            </Button>
          </div>
        </Panel>

        <Panel title="Історія підтверджених оплат комісії" noPadding>
          {myPayments.length === 0 ? (
            <div className="p-5 text-sm text-neutral-500">
              Підтверджених оплат комісії поки немає.
            </div>
          ) : (
            <div className="divide-y divide-neutral-100">
              {myPayments.map((p) => (
                <div key={p.id} className="flex items-center justify-between px-5 py-3.5 text-sm">
                  <div>
                    <p className="font-semibold text-neutral-950">{p.reference}</p>
                    <p className="text-xs text-neutral-500">
                      {fmtDate(p.paymentDate)} {p.note ? `· ${p.note}` : ""}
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
      </div>
    </div>
  );
}

export function HostIncomePage() {
  return <HostCommissionsPage />;
}
export function HostCommissionPaymentsPage() {
  return <HostCommissionsPage />;
}
export function HostAnalyticsPage() {
  return <HostCommissionsPage />;
}

export function HostReviewsPage() {
  const app = useApp();
  const session = useAuthSession();
  const me = currentUser(app);

  const myListingIds = useMemo(
    () =>
      new Set(
        app.listings
          .filter((l) => !l.isDemo && isOwnerOfListing(l, me))
          .map((l) => l.id),
      ),
    [app.listings, me],
  );

  const reviews = useMemo(
    () =>
      app.reviews
        .filter((r) => myListingIds.has(r.listingId) && r.status !== "hidden")
        .sort((a, b) => b.at.localeCompare(a.at)),
    [app.reviews, myListingIds],
  );

  const listingsById = useMemo(() => new Map(app.listings.map((l) => [l.id, l])), [app.listings]);
  const usersById = useMemo(() => new Map(app.users.map((u) => [u.id, u])), [app.users]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Відгуки гостей"
        subtitle="Відповідайте на відгуки та підтримуйте високу репутацію ваших об'єктів."
      />
      <Panel noPadding>
        {reviews.length === 0 ? (
          <EmptyState
            icon={Star}
            title="Відгуків поки немає"
            description="Після завершених проживань гості зможуть залишити оцінку та відгук."
          />
        ) : (
          <div className="divide-y divide-neutral-100">
            {reviews.map((r) => {
              const listing = listingsById.get(r.listingId);
              const author = usersById.get(r.authorId);
              return (
                <div key={r.id} className="space-y-3 px-5 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-neutral-950">
                        {listing?.title ?? "Об'єкт"}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {author?.name ?? "Гість"} · {fmtDate(r.at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1 text-sm font-semibold text-neutral-950 tabular-nums">
                        <Star className="size-4 fill-amber-400 text-amber-400" /> {r.rating}.0
                      </span>
                      {r.status !== "flagged" && (
                        <button
                          type="button"
                          onClick={() => {
                            try {
                              flagReview(r.id, "Скарга власника на недостовірний відгук");
                              toast.success("Відгук передано модератору");
                            } catch (err) {
                              toast.error(err instanceof Error ? err.message : "Помилка");
                            }
                          }}
                          className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-red-700"
                        >
                          <Flag className="size-3.5" /> Поскаржитись
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-neutral-700">{r.text}</p>
                  {r.reply ? (
                    <div className="rounded-lg bg-neutral-50 px-4 py-3 text-xs text-neutral-700">
                      <span className="font-semibold text-neutral-950">Ваша відповідь: </span>
                      {r.reply}
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        value={replyDrafts[r.id] ?? ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))
                        }
                        placeholder="Написати публічну відповідь власнику…"
                        className={fieldInputClass}
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const txt = (replyDrafts[r.id] ?? "").trim();
                          if (txt.length < 2) return;
                          try {
                            replyReview(r.id, txt);
                            toast.success("Відповідь опубліковано");
                          } catch (err) {
                            toast.error(err instanceof Error ? err.message : "Помилка");
                          }
                        }}
                      >
                        Відповісти
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Panel>
    </div>
  );
}

export function HostNotificationsPage() {
  return <NotificationsView role="host" />;
}

export function HostSettingsPage() {
  const app = useApp();
  const navigate = useNavigate();
  const me = currentUser(app);
  const agreementVersion = getCurrentHostAgreementVersion(app);

  const [name, setName] = useState(me?.name ?? "");
  const [phone, setPhone] = useState(me?.phone ?? "");
  const [city, setCity] = useState(me?.city ?? "");
  const [about, setAbout] = useState(me?.about ?? "");

  const [method, setMethod] = useState<"iban" | "card">(me?.payoutSettings?.method ?? "iban");
  const [destination, setDestination] = useState(me?.payoutSettings?.destination ?? "");
  const [recipientName, setRecipientName] = useState(me?.payoutSettings?.recipientName ?? me?.name ?? "");
  const [okpo, setOkpo] = useState(me?.payoutSettings?.okpo ?? "");

  const handleSaveProfile = () => {
    if (!me) return;
    try {
      updateProfile(me.id, {
        name: name.trim(),
        phone: phone.trim(),
        city: city.trim(),
        about: about.trim(),
      });
      toast.success("Профіль власника збережено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Помилка збереження");
    }
  };

  const handleSaveRequisites = () => {
    const errMsg = validatePayoutRequisites({
      method,
      destination,
      recipientName,
    });
    if (errMsg) {
      toast.error(errMsg);
      return;
    }
    try {
      saveHostPayoutSettings({
        method,
        destination: destination.trim(),
        recipientName: recipientName.trim(),
        ...(okpo.trim() ? { okpo: okpo.trim() } : {}),
      });
      toast.success("Реквізити збережено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Помилка збереження реквізитів");
    }
  };

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Профіль та налаштування власника"
        subtitle="Контактні дані, реквізити, фінанси та юридичний договір співпраці."
      />

      {/* Quick Host Hub Links (especially handy from mobile Profile tab) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link
          to="/host/commissions"
          className="glass-card flex min-h-[68px] items-center gap-3 rounded-2xl p-3.5 text-sm font-semibold text-neutral-950 transition-all hover:bg-white/85"
        >
          <Wallet className="size-4 shrink-0 text-[#0F4C45]" />
          <span>Фінанси</span>
        </Link>
        <Link
          to="/host/messages"
          className="glass-card flex min-h-[68px] items-center gap-3 rounded-2xl p-3.5 text-sm font-semibold text-neutral-950 transition-all hover:bg-white/85"
        >
          <MessageSquare className="size-4 shrink-0 text-[#0F4C45]" />
          <span>Повідомлення</span>
        </Link>
        <Link
          to="/host/reviews"
          className="glass-card flex min-h-[68px] items-center gap-3 rounded-2xl p-3.5 text-sm font-semibold text-neutral-950 transition-all hover:bg-white/85"
        >
          <Star className="size-4 shrink-0 text-[#0F4C45]" />
          <span>Відгуки</span>
        </Link>
        <Link
          to="/host/notifications"
          className="glass-card flex min-h-[68px] items-center gap-3 rounded-2xl p-3.5 text-sm font-semibold text-neutral-950 transition-all hover:bg-white/85"
        >
          <Bell className="size-4 shrink-0 text-[#0F4C45]" />
          <span>Сповіщення</span>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Профіль власника">
          <div className="space-y-4">
            <Field label="Ім'я або назва садиби">
              <input value={name} onChange={(e) => setName(e.target.value)} className={fieldInputClass} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Телефон">
                <input value={phone} onChange={(e) => setPhone(e.target.value)} className={fieldInputClass} />
              </Field>
              <Field label="Місто">
                <input value={city} onChange={(e) => setCity(e.target.value)} className={fieldInputClass} />
              </Field>
            </div>
            <Field label="Про вас">
              <textarea rows={3} value={about} onChange={(e) => setAbout(e.target.value)} className={fieldTextareaClass} />
            </Field>
            <Button className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]" onClick={handleSaveProfile}>
              Зберегти профіль
            </Button>
          </div>
        </Panel>

        <Panel title="Реквізити власника">
          <div className="space-y-4">
            <Field label="Тип рахунку">
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as "iban" | "card")}
                className={fieldSelectClass}
              >
                <option value="iban">IBAN (UA…)</option>
                <option value="card">Банківська картка</option>
              </select>
            </Field>
            <Field label={method === "iban" ? "IBAN" : "Номер картки"}>
              <input
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder={method === "iban" ? "UA213223130000026007233566001" : "4149 4991 0000 0000"}
                className={fieldInputClass}
              />
            </Field>
            <Field label="ПІБ отримувача або ФОП">
              <input
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                className={fieldInputClass}
              />
            </Field>
            <Field label="ЄДРПОУ / ІПН (опційно)">
              <input value={okpo} onChange={(e) => setOkpo(e.target.value)} className={fieldInputClass} />
            </Field>
            <Button variant="outline" onClick={handleSaveRequisites}>
              Зберегти реквізити
            </Button>
          </div>
        </Panel>
      </div>

      <Panel title="Документи та договір співпраці">
        <div className="flex flex-wrap items-center justify-between gap-4 text-sm">
          <div>
            <p className="font-semibold text-neutral-950">
              Умови співпраці власника з ROVVELA (версія {agreementVersion})
            </p>
            <p className="mt-0.5 text-xs text-neutral-500">
              {me?.hostTermsAcceptedAt
                ? `Прийнято: ${fmtDate(me.hostTermsAcceptedAt)}`
                : "Договір активний"}
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              to="/legal/$slug"
              params={{ slug: "host-terms" }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3.5 py-2 text-xs font-semibold text-neutral-800 hover:bg-neutral-50"
            >
              <FileText className="size-3.5" /> Читати договір
            </Link>
            <Link
              to="/host/support"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-neutral-900/12 bg-white/75 px-3.5 py-2 text-xs font-semibold text-neutral-800 hover:bg-white"
            >
              <HelpCircle className="size-3.5" /> Підтримка
            </Link>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-10 rounded-xl text-red-700 hover:bg-red-50/80 hover:text-red-800"
              onClick={() => {
                void logoutAccount().then(() => {
                  toast.success("Ви вийшли з облікового запису");
                  void navigate({ to: "/", search: {} });
                });
              }}
            >
              <LogOut className="size-3.5" /> Вийти
            </Button>
          </div>
        </div>
      </Panel>
    </div>
  );
}

export function HostDocumentsPage() {
  return <HostSettingsPage />;
}

export function HostSupportPage() {
  const app = useApp();
  const session = useAuthSession();
  const me = currentUser(app);
  const uid = me?.uid ?? me?.id ?? session.uid ?? "";

  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [replies, setReplies] = useState<Record<string, string>>({});

  const myTickets = useMemo(
    () =>
      app.tickets
        .filter((t) => t.from === "host" && (t.userId === me?.id || (uid && t.userUid === uid)))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [app.tickets, me?.id, uid],
  );

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Підтримка власників"
        subtitle="Зверніться до команди ROVVELA щодо об'єктів, бронювань чи комісії."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Panel title="Нове звернення">
            <div className="space-y-4">
              <Field label="Тема">
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Наприклад: Питання щодо підтвердження переказу"
                  className={fieldInputClass}
                />
              </Field>
              <Field label="Повідомлення">
                <textarea
                  rows={4}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Опишіть запит…"
                  className={fieldTextareaClass}
                />
              </Field>
              <Button
                className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                onClick={() => {
                  if (!subject.trim() || !body.trim()) {
                    toast.error("Заповніть тему та повідомлення");
                    return;
                  }
                  try {
                    createTicket("host", subject.trim(), body.trim());
                    setSubject("");
                    setBody("");
                    toast.success("Звернення створено");
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Помилка");
                  }
                }}
              >
                Надіслати
              </Button>
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-7">
          <Panel title="Ваші звернення" noPadding>
            {myTickets.length === 0 ? (
              <EmptyState icon={MessageSquare} title="Звернень поки немає" />
            ) : (
              <div className="divide-y divide-neutral-100">
                {myTickets.map((t) => (
                  <div key={t.id} className="space-y-3 px-5 py-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-neutral-950">{t.subject}</p>
                      <span className="text-xs font-medium text-neutral-500">
                        {t.status === "resolved"
                          ? "Вирішено"
                          : t.status === "in_progress"
                            ? "В роботі"
                            : "Відкрито"}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {t.messages.map((m, i) => (
                        <div
                          key={i}
                          className="rounded-lg bg-neutral-50 px-3.5 py-2 text-xs text-neutral-700"
                        >
                          <span className="font-semibold text-neutral-950">
                            {m.from === "support" ? "Підтримка ROVVELA: " : "Ви: "}
                          </span>
                          {m.text}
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
                          placeholder="Додати повідомлення…"
                          className={fieldInputClass}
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
          </Panel>
        </div>
      </div>
    </div>
  );
}
