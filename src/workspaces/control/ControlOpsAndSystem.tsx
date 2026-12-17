import { Activity, Download, Flag, Plus, Send, Star, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CATEGORIES, CATEGORY_MAP } from "@/modules/shared/catalog";
import { fmtDate, fmtDateTime, money, toISODate } from "@/modules/shared/format";
import { buildFinancialReportCsv, calcControlFinancialMetrics } from "@/modules/shared/pricing";
import {
  addCity,
  addRegion,
  emitCommercialNotification,
  moderateReview,
  removeCity,
  replyTicket,
  setTicketStatus,
  toggleCategory,
  toggleRegion,
  updateLegalDocument,
  updateSettings,
  useApp,
} from "@/modules/shared/store";
import type { LegalDocSlug, Role, TicketStatus } from "@/modules/shared/types";
import { NotificationCenter } from "../core/NotificationCenter";
import {
  AreaTrendChart,
  CategoryBarChart,
  EmptyView,
  FieldRow,
  MetricStrip,
  PageTitle,
  SearchField,
  SegmentedFilter,
  StatusText,
  Surface,
  TicketStatusText,
  WorkspacePage,
  wsInput,
  wsSelect,
  wsTextarea,
} from "../core/ui";

/* ============================================================================
 * 10. СКАРГИ, ПІДТРИМКА ТА ВІДГУКИ — Trust & Safety Hub
 * ==========================================================================*/
export function ControlComplaintsPage({
  defaultTab = "tickets",
}: {
  defaultTab?: "tickets" | "reviews";
}) {
  const app = useApp();
  const [tab, setTab] = useState<"tickets" | "reviews">(defaultTab);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [reviewFilter, setReviewFilter] = useState<"flagged" | "all">("flagged");

  const tickets = useMemo(
    () => [...app.tickets].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [app.tickets],
  );
  const reviews = useMemo(
    () =>
      app.reviews
        .filter((r) => (reviewFilter === "flagged" ? r.status === "flagged" : true))
        .sort((a, b) => b.at.localeCompare(a.at)),
    [app.reviews, reviewFilter],
  );

  return (
    <WorkspacePage>
      <PageTitle
        title="Скарги, підтримка та відгуки"
        subtitle="Опрацьовуйте звернення мандрівників і власників та модеруйте відгуки зі скаргами."
      />

      <SegmentedFilter
        value={tab}
        onChange={setTab}
        options={[
          {
            value: "tickets",
            label: "Звернення та тікети",
            count: tickets.filter((t) => t.status !== "resolved").length,
          },
          {
            value: "reviews",
            label: "Скарги на відгуки",
            count: app.reviews.filter((r) => r.status === "flagged").length,
          },
        ]}
      />

      {tab === "tickets" ? (
        <Surface noPadding>
          {tickets.length === 0 ? (
            <EmptyView icon={Flag} title="Звернень немає" />
          ) : (
            <div className="divide-y divide-slate-100">
              {tickets.map((t) => {
                const author = app.users.find((u) => u.id === t.userId);
                return (
                  <div key={t.id} className="space-y-3 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-950">{t.subject}</p>
                        <p className="text-xs text-slate-500">
                          {author?.name ?? t.userId} ({t.from === "host" ? "Власник" : "Мандрівник"}
                          ) · {fmtDateTime(t.updatedAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <TicketStatusText status={t.status} />
                        <select
                          value={t.status}
                          onChange={(e) => {
                            setTicketStatus(t.id, e.target.value as TicketStatus);
                            toast.success("Статус тікета оновлено");
                          }}
                          className={`${wsSelect} h-8 w-36 text-xs`}
                        >
                          <option value="open">Відкрито</option>
                          <option value="in_progress">У роботі</option>
                          <option value="resolved">Вирішено</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-2 rounded-lg bg-slate-50 p-3.5 text-sm">
                      {t.messages.map((m, i) => (
                        <div key={`${m.at}-${i}`}>
                          <p className="text-[11px] font-semibold text-slate-500">
                            {m.from === "support"
                              ? "Адміністратор ROVVELA"
                              : (author?.name ?? "Користувач")}{" "}
                            · {fmtDateTime(m.at)}
                          </p>
                          <p className="whitespace-pre-wrap text-slate-800">{m.text}</p>
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      <input
                        value={replyDrafts[t.id] ?? ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                        }
                        placeholder="Офіційна відповідь підтримки…"
                        className={wsInput}
                      />
                      <Button
                        size="sm"
                        className="bg-slate-900 text-white hover:bg-slate-800"
                        onClick={() => {
                          const txt = (replyDrafts[t.id] ?? "").trim();
                          if (!txt) return;
                          replyTicket(t.id, txt);
                          setReplyDrafts((prev) => ({ ...prev, [t.id]: "" }));
                          toast.success("Відповідь надіслано");
                        }}
                      >
                        <Send className="size-3.5" /> Відповісти
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Surface>
      ) : (
        <div className="space-y-4">
          <SegmentedFilter
            value={reviewFilter}
            onChange={setReviewFilter}
            options={[
              {
                value: "flagged",
                label: "Зі скаргами",
                count: app.reviews.filter((r) => r.status === "flagged").length,
              },
              { value: "all", label: "Усі відгуки", count: app.reviews.length },
            ]}
          />
          <Surface noPadding>
            {reviews.length === 0 ? (
              <EmptyView icon={Star} title="Відгуків за цим фільтром немає" />
            ) : (
              <div className="divide-y divide-slate-100">
                {reviews.map((r) => {
                  const listing = app.listings.find((l) => l.id === r.listingId);
                  return (
                    <div key={r.id} className="space-y-2.5 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span>
                          <strong className="text-slate-950">
                            {listing?.title ?? r.listingId}
                          </strong>{" "}
                          · Оцінка {r.rating}/5 · {fmtDate(r.at)}
                        </span>
                        <StatusText
                          tone={
                            r.status === "published"
                              ? "positive"
                              : r.status === "flagged"
                                ? "warning"
                                : "danger"
                          }
                          label={
                            r.status === "published"
                              ? "Опубліковано"
                              : r.status === "flagged"
                                ? "Є скарга"
                                : "Приховано"
                          }
                        />
                      </div>
                      <p className="text-sm text-slate-800">{r.text}</p>
                      {r.complaint && (
                        <p className="text-xs text-amber-800">Скарга: {r.complaint}</p>
                      )}
                      <div className="flex flex-wrap gap-2 pt-1">
                        {r.status !== "hidden" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-rose-700"
                            onClick={() => {
                              moderateReview(r.id, "hide", "Порушення правил публікації відгуків");
                              toast.success("Відгук приховано");
                            }}
                          >
                            Приховати
                          </Button>
                        )}
                        {r.status === "flagged" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              moderateReview(r.id, "dismiss", "Скаргу відхилено");
                              toast.success("Скаргу відхилено, відгук залишено");
                            }}
                          >
                            Відхилити скаргу
                          </Button>
                        )}
                        {r.status === "hidden" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              moderateReview(r.id, "restore", "Відновлено адміністратором");
                              toast.success("Відгук відновлено");
                            }}
                          >
                            Відновити
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Surface>
        </div>
      )}
    </WorkspacePage>
  );
}

/* ============================================================================
 * 11. СПОВІЩЕННЯ — Admin Alerts & Direct System Broadcast
 * ==========================================================================*/
export function ControlNotificationsPage() {
  const app = useApp();
  const [targetUserId, setTargetUserId] = useState(app.users[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const handleBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    const u = app.users.find((x) => x.id === targetUserId);
    if (!u || !title.trim() || !body.trim()) return;
    void emitCommercialNotification({
      userId: u.id,
      userUid: u.uid ?? u.id,
      role: u.role as Role,
      event: "admin_notice",
      title: title.trim(),
      body: body.trim(),
    })
      .then(() => {
        setTitle("");
        setBody("");
        toast.success(`Сповіщення надіслано користувачу ${u.name}`);
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : "Помилка надсилання"));
  };

  return (
    <div className="space-y-6">
      <WorkspacePage className="pb-0">
        <Surface title="Надіслати сервісне сповіщення користувачу">
          <form onSubmit={handleBroadcast} className="grid gap-4 md:grid-cols-3">
            <FieldRow label="Отримувач">
              <select
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                className={wsSelect}
              >
                {app.users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </FieldRow>
            <FieldRow label="Заголовок">
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Оновлення правил або запит документів"
                className={wsInput}
              />
            </FieldRow>
            <FieldRow label="Текст повідомлення">
              <div className="flex gap-2">
                <input
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Короткий зміст…"
                  className={wsInput}
                />
                <Button
                  type="submit"
                  className="shrink-0 bg-slate-900 text-white hover:bg-slate-800"
                >
                  <Send className="size-4" />
                </Button>
              </div>
            </FieldRow>
          </form>
        </Surface>
      </WorkspacePage>

      <NotificationCenter
        role="admin"
        title="Системні сповіщення ROVVELA CONTROL"
        subtitle="Внутрішні події платформи, нові об'єкти, спори та фінансові алерти."
      />
    </div>
  );
}

/* ============================================================================
 * 12. КАТЕГОРІЇ ТА РЕГІОНИ — Taxonomy & Geography Control
 * ==========================================================================*/
export function ControlCategoriesPage({
  defaultTab = "categories",
}: {
  defaultTab?: "categories" | "regions";
}) {
  const app = useApp();
  const [tab, setTab] = useState<"categories" | "regions">(defaultTab);
  const [newRegionName, setNewRegionName] = useState("");
  const [cityInputs, setCityInputs] = useState<Record<string, string>>({});

  return (
    <WorkspacePage>
      <PageTitle
        title="Категорії та регіони"
        subtitle="Управління типами розміщення, ставками комісії за категоріями та географією України."
      />

      <SegmentedFilter
        value={tab}
        onChange={setTab}
        options={[
          { value: "categories", label: "Категорії розміщення", count: CATEGORIES.length },
          { value: "regions", label: "Області та міста", count: app.regions.length },
        ]}
      />

      {tab === "categories" ? (
        <Surface noPadding>
          <div className="divide-y divide-slate-100">
            {CATEGORIES.map((c) => {
              const disabled = app.disabledCategories.includes(c.id);
              const overridePct = app.settings.categoryCommissions?.[c.id];
              const count = app.listings.filter(
                (l) => l.category === c.id && l.status !== "deleted",
              ).length;
              return (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                >
                  <div>
                    <p className="font-semibold text-slate-950">{c.label}</p>
                    <p className="text-xs text-slate-500">
                      {c.hint} · Об&apos;єктів: {count}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="text-slate-500">Комісія %:</span>
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        max={50}
                        defaultValue={overridePct ?? ""}
                        placeholder={String(app.settings.commissionPct)}
                        onBlur={(e) => {
                          const raw = e.target.value.trim();
                          const nextMap = { ...(app.settings.categoryCommissions ?? {}) };
                          if (raw === "") {
                            delete nextMap[c.id];
                          } else {
                            nextMap[c.id] = Number(raw);
                          }
                          updateSettings(
                            { categoryCommissions: nextMap },
                            `Оновлення комісії категорії ${c.label}`,
                          );
                          toast.success(`Ставку для «${c.label}» збережено`);
                        }}
                        className={`${wsInput} h-8 w-20 text-center tabular-nums`}
                      />
                    </div>
                    <Button
                      size="sm"
                      variant={disabled ? "default" : "outline"}
                      onClick={() => {
                        toggleCategory(c.id, c.label);
                        toast.success(disabled ? "Категорію увімкнено" : "Категорію вимкнено");
                      }}
                    >
                      {disabled ? "Увімкнути" : "Вимкнути"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Surface>
      ) : (
        <div className="space-y-4">
          <Surface title="Додати регіон">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newRegionName.trim()) return;
                addRegion(newRegionName.trim());
                setNewRegionName("");
                toast.success("Регіон додано");
              }}
              className="flex gap-2"
            >
              <input
                value={newRegionName}
                onChange={(e) => setNewRegionName(e.target.value)}
                placeholder="Назва області…"
                className={wsInput}
              />
              <Button type="submit" className="bg-slate-900 text-white hover:bg-slate-800">
                <Plus className="size-4" /> Додати
              </Button>
            </form>
          </Surface>

          <Surface noPadding>
            <div className="divide-y divide-slate-100">
              {app.regions.map((r) => (
                <div key={r.id} className="space-y-3 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-950">{r.name}</p>
                      <p className="text-xs text-slate-500">Міст у довіднику: {r.cities.length}</p>
                    </div>
                    <Button
                      size="sm"
                      variant={r.enabled ? "outline" : "default"}
                      onClick={() => {
                        toggleRegion(r.id);
                        toast.success("Статус регіону оновлено");
                      }}
                    >
                      {r.enabled ? "Активний (вимкнути)" : "Вимкнено (увімкнути)"}
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-xs text-slate-600">
                    {r.cities.map((city) => (
                      <span
                        key={city}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1"
                      >
                        {city}
                        <button
                          type="button"
                          aria-label={`Видалити ${city}`}
                          onClick={() => removeCity(r.id, city)}
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex max-w-sm gap-2">
                    <input
                      value={cityInputs[r.id] ?? ""}
                      onChange={(e) =>
                        setCityInputs((prev) => ({ ...prev, [r.id]: e.target.value }))
                      }
                      placeholder="Додати місто…"
                      className={`${wsInput} h-8 text-xs`}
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
          </Surface>
        </div>
      )}
    </WorkspacePage>
  );
}

/* ============================================================================
 * 13. ЮРИДИЧНІ ДОКУМЕНТИ — Versioned Legal Editor
 * ==========================================================================*/
export function ControlLegalPage() {
  const app = useApp();
  const [selectedSlug, setSelectedSlug] = useState<LegalDocSlug>(app.legalDocs[0]?.slug ?? "terms");
  const activeDoc = app.legalDocs.find((d) => d.slug === selectedSlug) ?? app.legalDocs[0];

  const [title, setTitle] = useState(activeDoc?.title ?? "");
  const [version, setVersion] = useState(activeDoc?.version ?? "1.0");
  const [effectiveDate, setEffectiveDate] = useState(
    activeDoc?.effectiveDate ?? toISODate(new Date()),
  );
  const [summary, setSummary] = useState(activeDoc?.summary ?? "");
  const [content, setContent] = useState(activeDoc?.content ?? "");

  useEffect(() => {
    if (!activeDoc) return;
    setTitle(activeDoc.title);
    setVersion(activeDoc.version);
    setEffectiveDate(activeDoc.effectiveDate ?? toISODate(new Date()));
    setSummary(activeDoc.summary);
    setContent(activeDoc.content);
  }, [activeDoc?.slug]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDoc) return;
    try {
      updateLegalDocument(activeDoc.slug, {
        title: title.trim(),
        version: version.trim(),
        effectiveDate,
        summary: summary.trim(),
        content,
      });
      toast.success(`Документ «${title.trim()}» (v${version}) збережено`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Помилка збереження документа");
    }
  };

  return (
    <WorkspacePage>
      <PageTitle
        title="Юридичні документи"
        subtitle="Редагуйте оферти, політику конфіденційності та умови співпраці власників із фіксацією версій."
      />

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <Surface title="Документи" noPadding>
          <div className="divide-y divide-slate-100">
            {app.legalDocs.map((doc) => (
              <button
                key={doc.slug}
                type="button"
                onClick={() => setSelectedSlug(doc.slug)}
                className={`block w-full px-4 py-3 text-left transition-colors ${
                  doc.slug === activeDoc?.slug
                    ? "bg-slate-900 text-white"
                    : "hover:bg-slate-50 text-slate-800"
                }`}
              >
                <p className="text-sm font-semibold">{doc.title}</p>
                <p
                  className={`mt-0.5 text-xs ${
                    doc.slug === activeDoc?.slug ? "text-slate-300" : "text-slate-500"
                  }`}
                >
                  v{doc.version} · {doc.slug}
                </p>
              </button>
            ))}
          </div>
        </Surface>

        <Surface title={activeDoc?.title ?? "Редактор документа"}>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <FieldRow label="Назва документа">
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={wsInput}
                />
              </FieldRow>
              <FieldRow label="Версія">
                <input
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  className={wsInput}
                />
              </FieldRow>
              <FieldRow label="Дата набрання чинності">
                <input
                  type="date"
                  value={effectiveDate}
                  onChange={(e) => setEffectiveDate(e.target.value)}
                  className={wsInput}
                />
              </FieldRow>
            </div>
            <FieldRow label="Короткий опис змін">
              <input
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className={wsInput}
              />
            </FieldRow>
            <FieldRow label="Повний текст документа">
              <textarea
                rows={12}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className={`${wsTextarea} font-mono text-xs leading-relaxed`}
              />
            </FieldRow>
            <Button type="submit" className="bg-slate-900 text-white hover:bg-slate-800">
              Опублікувати нову версію
            </Button>
          </form>
        </Surface>
      </div>
    </WorkspacePage>
  );
}

/* ============================================================================
 * 14. НАЛАШТУВАННЯ ПЛАТФОРМИ — Global Platform Configuration
 * ==========================================================================*/
export function ControlSettingsPage() {
  const app = useApp();
  const s = app.settings;

  const [platformName, setPlatformName] = useState(s.platformName);
  const [supportEmail, setSupportEmail] = useState(s.supportEmail);
  const [commissionPct, setCommissionPct] = useState(String(s.commissionPct));
  const [commissionDueDays, setCommissionDueDays] = useState(String(s.commissionDueDays ?? 14));
  const [overdueRestrictionDays, setOverdueRestrictionDays] = useState(
    String(s.overdueRestrictionDays ?? 14),
  );
  const [minPhotos, setMinPhotos] = useState(String(s.minPhotos));
  const [minDescription, setMinDescription] = useState(String(s.minDescription));
  const [premoderation, setPremoderation] = useState(s.premoderation);
  const [showDemoListings, setShowDemoListings] = useState(Boolean(s.showDemoListings));
  const [testModeEnabled, setTestModeEnabled] = useState(Boolean(s.testModeEnabled));
  const [operatorLegalName, setOperatorLegalName] = useState(s.operatorLegalName ?? "");
  const [operatorEdrpou, setOperatorEdrpou] = useState(s.operatorEdrpou ?? "");
  const [operatorAddress, setOperatorAddress] = useState(s.operatorAddress ?? "");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      updateSettings(
        {
          platformName: platformName.trim(),
          supportEmail: supportEmail.trim(),
          commissionPct: Number(commissionPct),
          commissionDueDays: Number(commissionDueDays),
          overdueRestrictionDays: Number(overdueRestrictionDays),
          minPhotos: Number(minPhotos),
          minDescription: Number(minDescription),
          premoderation,
          showDemoListings,
          testModeEnabled,
          operatorLegalName: operatorLegalName.trim(),
          operatorEdrpou: operatorEdrpou.trim(),
          operatorAddress: operatorAddress.trim(),
        },
        "Оновлення налаштувань платформи",
      );
      toast.success("Налаштування платформи збережено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Помилка збереження");
    }
  };

  return (
    <WorkspacePage>
      <PageTitle
        title="Налаштування платформи"
        subtitle="Глобальна комісія, правила модерації, вікна оплат, режим демонстраційних об'єктів і реквізити оператора."
      />

      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <Surface title="Основні та фінансові параметри">
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldRow label="Назва платформи">
                  <input
                    value={platformName}
                    onChange={(e) => setPlatformName(e.target.value)}
                    className={wsInput}
                  />
                </FieldRow>
                <FieldRow label="Email служби підтримки">
                  <input
                    type="email"
                    value={supportEmail}
                    onChange={(e) => setSupportEmail(e.target.value)}
                    className={wsInput}
                  />
                </FieldRow>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <FieldRow label="Базова комісія (%)">
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={50}
                    value={commissionPct}
                    onChange={(e) => setCommissionPct(e.target.value)}
                    className={wsInput}
                  />
                </FieldRow>
                <FieldRow label="Днів на сплату комісії">
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={commissionDueDays}
                    onChange={(e) => setCommissionDueDays(e.target.value)}
                    className={wsInput}
                  />
                </FieldRow>
                <FieldRow label="Днів до обмеження">
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={overdueRestrictionDays}
                    onChange={(e) => setOverdueRestrictionDays(e.target.value)}
                    className={wsInput}
                  />
                </FieldRow>
              </div>
            </div>
          </Surface>

          <Surface title="Модерація та режими роботи">
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldRow label="Мінімум фото в оголошенні">
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={minPhotos}
                    onChange={(e) => setMinPhotos(e.target.value)}
                    className={wsInput}
                  />
                </FieldRow>
                <FieldRow label="Мінімум символів в описі">
                  <input
                    type="number"
                    min={20}
                    max={2000}
                    value={minDescription}
                    onChange={(e) => setMinDescription(e.target.value)}
                    className={wsInput}
                  />
                </FieldRow>
              </div>
              <div className="space-y-2.5 pt-1 text-sm">
                <label className="flex cursor-pointer items-center justify-between">
                  <span className="text-slate-700">
                    Обов&apos;язкова премодерація нових об&apos;єктів
                  </span>
                  <input
                    type="checkbox"
                    checked={premoderation}
                    onChange={(e) => setPremoderation(e.target.checked)}
                    className="size-4 accent-[#0F4C45]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between">
                  <span className="text-slate-700">Показувати демо-об&apos;єкти в каталозі</span>
                  <input
                    type="checkbox"
                    checked={showDemoListings}
                    onChange={(e) => setShowDemoListings(e.target.checked)}
                    className="size-4 accent-[#0F4C45]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between">
                  <span className="text-slate-700">Ізольований Test Mode для тестерів</span>
                  <input
                    type="checkbox"
                    checked={testModeEnabled}
                    onChange={(e) => setTestModeEnabled(e.target.checked)}
                    className="size-4 accent-[#0F4C45]"
                  />
                </label>
              </div>
            </div>
          </Surface>
        </div>

        <Surface title="Реквізити оператора платформи">
          <div className="grid gap-4 sm:grid-cols-3">
            <FieldRow label="Юридична назва">
              <input
                value={operatorLegalName}
                onChange={(e) => setOperatorLegalName(e.target.value)}
                className={wsInput}
              />
            </FieldRow>
            <FieldRow label="ЄДРПОУ / РНОКПП">
              <input
                value={operatorEdrpou}
                onChange={(e) => setOperatorEdrpou(e.target.value)}
                className={wsInput}
              />
            </FieldRow>
            <FieldRow label="Юридична адреса">
              <input
                value={operatorAddress}
                onChange={(e) => setOperatorAddress(e.target.value)}
                className={wsInput}
              />
            </FieldRow>
          </div>
        </Surface>

        <div className="flex justify-end">
          <Button type="submit" className="bg-slate-900 text-white hover:bg-slate-800">
            Зберегти налаштування платформи
          </Button>
        </div>
      </form>
    </WorkspacePage>
  );
}

/* ============================================================================
 * 15. ЖУРНАЛ ДІЙ — Immutable Platform Audit Log
 * ==========================================================================*/
export function ControlAuditPage() {
  const app = useApp();
  const [query, setQuery] = useState("");
  const [resultFilter, setResultFilter] = useState<"all" | "success" | "denied">("all");

  const rows = app.audit.filter((a) => {
    if (resultFilter !== "all" && a.result !== resultFilter) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      if (!`${a.actor} ${a.action} ${a.target}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  return (
    <WorkspacePage>
      <PageTitle
        title="Журнал дій (Аудит)"
        subtitle="Повна історія модерацій, фінансових коригувань, змін ставок та рішень адміністрації."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedFilter
          value={resultFilter}
          onChange={setResultFilter}
          options={[
            { value: "all", label: "Усі записи", count: app.audit.length },
            {
              value: "success",
              label: "Успішно",
              count: app.audit.filter((a) => a.result === "success").length,
            },
            {
              value: "denied",
              label: "Відхилено",
              count: app.audit.filter((a) => a.result === "denied").length,
            },
          ]}
        />
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Пошук у журналі…"
          className="sm:w-64"
        />
      </div>

      <Surface noPadding>
        {rows.length === 0 ? (
          <EmptyView icon={Activity} title="Записів у журналі немає" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Час</th>
                  <th className="px-4 py-3">Виконавець</th>
                  <th className="px-4 py-3">Дія</th>
                  <th className="px-4 py-3">Об&apos;єкт / Ціль</th>
                  <th className="px-5 py-3 text-right">Результат</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 text-xs tabular-nums text-slate-500 whitespace-nowrap">
                      {fmtDateTime(a.at)}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-800">{a.actor}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-slate-900">{a.action}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{a.target}</td>
                    <td className="px-5 py-3 text-right">
                      <StatusText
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
      </Surface>
    </WorkspacePage>
  );
}

/* ============================================================================
 * 16. АНАЛІТИКА — Executive Platform Analytics & CSV Export
 * ==========================================================================*/
export function ControlAnalyticsPage() {
  const app = useApp();
  const liveBookings = app.bookings.filter((b) => !b.isTest);
  const fin = calcControlFinancialMetrics(liveBookings, app.payments, app.payoutRequests);

  const revenueByMonth = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of liveBookings) {
      if (!["confirmed", "checked_in", "completed"].includes(b.status)) continue;
      const m = b.from.slice(0, 7);
      map.set(m, (map.get(m) ?? 0) + b.total);
    }
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([label, value]) => ({ label, value }));
  }, [liveBookings]);

  const listingsByCategory = useMemo(
    () =>
      CATEGORIES.map((c) => ({
        label: c.label.slice(0, 10),
        value: app.listings.filter((l) => l.category === c.id && l.status === "published").length,
      })).filter((x) => x.value > 0),
    [app.listings],
  );

  const topListings = useMemo(() => {
    return app.listings
      .filter((l) => l.status !== "deleted")
      .map((l) => {
        const bs = liveBookings.filter(
          (b) =>
            b.listingId === l.id && ["confirmed", "checked_in", "completed"].includes(b.status),
        );
        return {
          listing: l,
          bookings: bs.length,
          revenue: bs.reduce((s, b) => s + b.total, 0),
          commission: bs.reduce((s, b) => s + b.commission, 0),
        };
      })
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8);
  }, [app.listings, liveBookings]);

  const exportCsv = () => {
    const headers = [
      "ID бронювання",
      "Об'єкт",
      "Заїзд",
      "Виїзд",
      "Ночей",
      "Статус",
      "Сума",
      "Комісія ROVVELA",
    ];
    const rows = liveBookings.map((b) => {
      const listing = app.listings.find((l) => l.id === b.listingId);
      return [
        b.id,
        listing?.title ?? b.listingId,
        b.from,
        b.to,
        b.nights,
        b.status,
        b.total,
        b.commission,
      ];
    });
    const csv = buildFinancialReportCsv(headers, rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rovvela-control-report-${toISODate(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Аналітичний звіт CSV завантажено");
  };

  return (
    <WorkspacePage>
      <PageTitle
        title="Аналітика платформи"
        subtitle="Зведена статистика обороту, комісій, популярних категорій та найефективніших об'єктів ROVVELA."
        actions={
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="size-4" /> Завантажити звіт CSV
          </Button>
        }
      />

      <MetricStrip
        columns={4}
        items={[
          { label: "Загальний GMV", value: money(fin.totalPaymentsGross), tone: "positive" },
          { label: "Валова комісія платформи", value: money(fin.platformCommission) },
          {
            label: "Чистий дохід платформи",
            value: money(fin.netPlatformResult),
            tone: "positive",
          },
          { label: "Усього повернень", value: money(fin.refundsTotal) },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Surface title="Оборот платформи по місяцях">
          <AreaTrendChart data={revenueByMonth} height={250} />
        </Surface>
        <Surface title="Опубліковані об'єкти за категоріями">
          <CategoryBarChart data={listingsByCategory} height={250} />
        </Surface>
      </div>

      <Surface title="Топ об'єктів за оборотом" noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Об&apos;єкт</th>
                <th className="px-4 py-3">Категорія</th>
                <th className="px-4 py-3 text-right">Бронювань</th>
                <th className="px-4 py-3 text-right">Оборот</th>
                <th className="px-5 py-3 text-right">Комісія ROVVELA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {topListings.map((r) => (
                <tr key={r.listing.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900">{r.listing.title}</p>
                    <p className="text-xs text-slate-500">{r.listing.city}</p>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-600">
                    {CATEGORY_MAP[r.listing.category]?.label}
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums">{r.bookings}</td>
                  <td className="px-4 py-3.5 text-right tabular-nums font-semibold">
                    {money(r.revenue)}
                  </td>
                  <td className="px-5 py-3.5 text-right tabular-nums text-emerald-700">
                    {money(r.commission)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Surface>
    </WorkspacePage>
  );
}
