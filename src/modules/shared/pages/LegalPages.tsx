import { getRouteApi, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Cookie,
  FileText,
  History,
  Save,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TravelShell } from "@/modules/travel/TravelShell";
import { openCookiePreferencesModal } from "../cookie-consent";
import { fmtDate, fmtDateTime } from "../format";
import {
  getLegalDocList,
  HOST_LEGAL_SLUGS,
  PUBLIC_LEGAL_SLUGS,
  resolveLegalDocSlug,
} from "../legal-defaults";
import { currentUser, updateLegalDocument, useApp, useAuthSession } from "../store";
import type { LegalConsentType, LegalDocSlug, LegalDocument } from "../types";
import { LegalDocumentReader } from "../ui/legal-reader";
import { inputClass, PageHeader } from "../ui/primitives";

const docRoute = getRouteApi("/legal/$slug");

const CATEGORY_TITLES: Record<LegalDocument["category"], string> = {
  general: "Умови платформи",
  privacy: "Персональні дані та Cookie",
  bookings: "Бронювання та проживання",
  finance: "Умови для власників та комісія",
};

const CONSENT_TYPE_LABELS: Record<LegalConsentType, string> = {
  mandatory_registration: "Реєстрація (обов'язкова)",
  mandatory_host: "Умови власника (обов'язкова)",
  mandatory_update: "Оновлення редакції",
  optional_marketing: "Маркетинг (опціонально)",
  cookie_preferences: "Налаштування Cookie",
};

export function LegalIndexPage() {
  const app = useApp();
  const session = useAuthSession();
  const me = currentUser(app);
  const docs = useMemo(() => getLegalDocList(app.legalDocs), [app.legalDocs]);

  const isHostOrAdmin = Boolean(
    session.isAdmin || session.canHost || session.accountRole === "host" || me?.canHost || me?.role === "host",
  );
  const [showHostDocs, setShowHostDocs] = useState(isHostOrAdmin);

  useEffect(() => {
    if (isHostOrAdmin) setShowHostDocs(true);
  }, [isHostOrAdmin]);

  const publicDocs = useMemo(
    () => docs.filter((d) => PUBLIC_LEGAL_SLUGS.includes(d.slug)),
    [docs],
  );
  const hostDocs = useMemo(
    () => docs.filter((d) => HOST_LEGAL_SLUGS.includes(d.slug)),
    [docs],
  );

  return (
    <TravelShell>
      <div className="space-y-6">
        <PageHeader
          title="Юридичні документи ROVVELA"
          description="Актуальна договірна та інформаційна база платформи (Україна та принципи GDPR)."
          actions={
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-[40px]"
              onClick={() => openCookiePreferencesModal()}
            >
              <Cookie className="size-4 text-[#0F4C45]" />
              Налаштування Cookie
            </Button>
          }
        />

        <section className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Основні документи для користувачів ({publicDocs.length})
          </h2>
          <div className="grid gap-3.5 sm:grid-cols-2">
            {publicDocs.map((d) => (
              <Link
                key={d.slug}
                to="/legal/$slug"
                params={{ slug: d.slug }}
                className="group flex min-w-0 flex-col justify-between rounded-2xl border bg-card p-5 transition-colors hover:border-[#0F4C45]/50 hover:bg-card/80"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F4C45]">
                      <FileText className="size-3.5 shrink-0" />
                      {CATEGORY_TITLES[d.category]}
                    </span>
                    <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      v{d.version}
                    </span>
                  </div>
                  <h3 className="mt-2 break-words font-display text-base font-semibold leading-snug text-foreground group-hover:text-[#0F4C45]">
                    {d.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {d.summary}
                  </p>
                </div>
                <p className="mt-4 text-xs text-muted-foreground">
                  Чинна з {fmtDate(d.effectiveDate ?? d.updatedAt)} · Українська
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* Host-only legal documents: shown automatically to hosts/admins; hidden by default for pure travelers */}
        <section className="space-y-3 border-t pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Building2 className="size-3.5 text-[#0F4C45]" />
                Документи для власників житла ({hostDocs.length})
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Застосовуються виключно до користувачів, які розміщують об&apos;єкти житла на
                ROVVELA.
              </p>
            </div>
            {!isHostOrAdmin && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-[40px]"
                onClick={() => setShowHostDocs((v) => !v)}
              >
                {showHostDocs ? "Сховати розділ власників" : "Я планую здавати житло"}
              </Button>
            )}
          </div>

          {showHostDocs && (
            <div className="grid gap-3.5 sm:grid-cols-2">
              {hostDocs.map((d) => (
                <Link
                  key={d.slug}
                  to="/legal/$slug"
                  params={{ slug: d.slug }}
                  className="group flex min-w-0 flex-col justify-between rounded-2xl border bg-card p-5 transition-colors hover:border-[#0F4C45]/50"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F4C45]">
                        <Building2 className="size-3.5 shrink-0" />
                        Для власників житла
                      </span>
                      <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                        v{d.version}
                      </span>
                    </div>
                    <h3 className="mt-2 break-words font-display text-base font-semibold leading-snug text-foreground group-hover:text-[#0F4C45]">
                      {d.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {d.summary}
                    </p>
                  </div>
                  <p className="mt-4 text-xs text-muted-foreground">
                    Чинна з {fmtDate(d.effectiveDate ?? d.updatedAt)} · Обов&apos;язково для
                    власників
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </TravelShell>
  );
}

export function LegalDocPage() {
  const { slug } = docRoute.useParams();
  const app = useApp();
  const session = useAuthSession();
  const me = currentUser(app);
  const docs = useMemo(() => getLegalDocList(app.legalDocs), [app.legalDocs]);

  const resolvedSlug = resolveLegalDocSlug(slug);
  const doc = resolvedSlug ? docs.find((d) => d.slug === resolvedSlug) : undefined;
  const legacyRedirectedFrom =
    resolvedSlug && slug && slug.trim().toLowerCase() !== resolvedSlug ? slug : null;

  const isHostOrAdmin = Boolean(
    session.isAdmin || session.canHost || session.accountRole === "host" || me?.canHost || me?.role === "host",
  );

  // Show host-only docs in navigation only to hosts/admins or when directly reading a host doc
  const navDocs = useMemo(() => {
    const viewingHostDoc = doc ? HOST_LEGAL_SLUGS.includes(doc.slug) : false;
    if (isHostOrAdmin || viewingHostDoc) return docs;
    return docs.filter((d) => PUBLIC_LEGAL_SLUGS.includes(d.slug));
  }, [docs, doc, isHostOrAdmin]);

  if (!doc) {
    return (
      <TravelShell>
        <div className="mx-auto max-w-xl rounded-2xl border bg-card p-6 text-center">
          <h1 className="font-display text-xl font-semibold">Документ не знайдено</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Запитана сторінка відсутня або була об&apos;єднана в актуальний пакет документів
            ROVVELA.
          </p>
          <Button asChild className="mt-4 min-h-[44px]">
            <Link to="/legal">До списку документів</Link>
          </Button>
        </div>
      </TravelShell>
    );
  }

  return (
    <TravelShell>
      <div className="space-y-4">
        <nav aria-label="Хлібні крихти" className="text-xs text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link to="/" search={{}} className="hover:text-foreground">
                Головна
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link to="/legal" className="hover:text-foreground">
                Юридичні документи
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="font-medium text-foreground">{doc.shortTitle ?? doc.title}</li>
          </ol>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to="/legal"
            className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" /> Усі юридичні документи
          </Link>
          {isHostOrAdmin && HOST_LEGAL_SLUGS.includes(doc.slug) && (
            <Link
              to="/host/documents"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 text-xs font-medium text-[#0F4C45] hover:bg-neutral-50"
            >
              <Building2 className="size-3.5" /> Відкрити у кабінеті власника
            </Link>
          )}
        </div>

        {/* Mobile wrapped switcher (zero horizontal overflow, comfortable touch targets) */}
        <nav
          aria-label="Перемикач юридичних документів"
          className="flex flex-wrap gap-1.5 lg:hidden"
        >
          {navDocs.map((d) => {
            const active = d.slug === doc.slug;
            return (
              <Link
                key={d.slug}
                to="/legal/$slug"
                params={{ slug: d.slug }}
                className={`inline-flex min-h-[40px] items-center rounded-xl border px-3 py-1.5 text-xs font-medium leading-snug transition-colors ${
                  active
                    ? "border-[#0F4C45] bg-[#0F4C45] text-white"
                    : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
                }`}
              >
                {d.shortTitle ?? d.title}
              </Link>
            );
          })}
        </nav>

        <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start">
          {/* Desktop sticky sidebar */}
          <aside className="hidden lg:sticky lg:top-20 lg:block">
            <nav
              aria-label="Список юридичних документів"
              className="space-y-1 rounded-2xl border bg-card p-2.5"
            >
              {navDocs.map((d) => {
                const active = d.slug === doc.slug;
                return (
                  <Link
                    key={d.slug}
                    to="/legal/$slug"
                    params={{ slug: d.slug }}
                    className={`block rounded-xl px-3 py-2.5 text-sm transition-colors ${
                      active
                        ? "bg-[#0F4C45] font-medium text-white"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    <span className="block break-words leading-snug">{d.title}</span>
                    <span
                      className={`mt-0.5 block text-[11px] ${
                        active ? "text-white/80" : "text-muted-foreground/80"
                      }`}
                    >
                      v{d.version} · {d.audience === "host" ? "Для власників" : "Загальний"}
                    </span>
                  </Link>
                );
              })}
            </nav>
          </aside>

          <LegalDocumentReader
            doc={doc}
            settings={app.settings}
            legacyRedirectedFrom={legacyRedirectedFrom}
          />
        </div>
      </div>
    </TravelShell>
  );
}

export function ControlLegalPage() {
  const app = useApp();
  const docs = useMemo(() => getLegalDocList(app.legalDocs), [app.legalDocs]);
  const [activeTab, setActiveTab] = useState<"editor" | "versions" | "consents">("editor");
  const [selectedSlug, setSelectedSlug] = useState<LegalDocSlug>(docs[0]?.slug ?? "terms");
  const current = docs.find((d) => d.slug === selectedSlug) ?? docs[0];

  const [title, setTitle] = useState(current?.title ?? "");
  const [summary, setSummary] = useState(current?.summary ?? "");
  const [version, setVersion] = useState(current?.version ?? "3.0");
  const [effectiveDate, setEffectiveDate] = useState(
    current?.effectiveDate ?? new Date().toISOString().slice(0, 10),
  );
  const [isMandatory, setIsMandatory] = useState(current?.isMandatory !== false);
  const [requiresLawyerReview, setRequiresLawyerReview] = useState(
    current?.requiresLawyerReview ?? true,
  );
  const [notifyUsersOnUpdate, setNotifyUsersOnUpdate] = useState(false);
  const [content, setContent] = useState(current?.content ?? "");
  const [consentFilter, setConsentFilter] = useState("");

  useEffect(() => {
    if (!current) return;
    setTitle(current.title);
    setSummary(current.summary);
    setVersion(current.version);
    setEffectiveDate(current.effectiveDate ?? new Date().toISOString().slice(0, 10));
    setIsMandatory(current.isMandatory !== false);
    setRequiresLawyerReview(current.requiresLawyerReview);
    setNotifyUsersOnUpdate(false);
    setContent(current.content);
  }, [current]);

  const versions = app.legalDocVersions ?? [];
  const consents = useMemo(() => app.legalConsents ?? [], [app.legalConsents]);
  const filteredConsents = useMemo(() => {
    const q = consentFilter.trim().toLowerCase();
    if (!q) return consents.slice(0, 150);
    return consents
      .filter((c) =>
        `${c.userEmail ?? ""} ${c.userName ?? ""} ${c.documentSlug} ${c.documentTitle} ${c.documentVersion}`
          .toLowerCase()
          .includes(q),
      )
      .slice(0, 150);
  }, [consents, consentFilter]);

  const save = () => {
    if (!current) return;
    try {
      updateLegalDocument(current.slug, {
        title,
        summary,
        version,
        effectiveDate,
        isMandatory,
        requiresLawyerReview,
        notifyUsersOnUpdate,
        content,
      });
      toast.success(`Документ «${title}» (v${version}) збережено та додано до історії версій`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося зберегти документ");
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Юридичні документи та згоди"
        description="Єдиний пакет із 6 документів ROVVELA, історія версій і журнал електронних згод користувачів."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={activeTab === "editor" ? "default" : "outline"}
              onClick={() => setActiveTab("editor")}
            >
              <FileText className="size-3.5" /> Редактор ({docs.length})
            </Button>
            <Button
              size="sm"
              variant={activeTab === "versions" ? "default" : "outline"}
              onClick={() => setActiveTab("versions")}
            >
              <History className="size-3.5" /> Версії ({versions.length})
            </Button>
            <Button
              size="sm"
              variant={activeTab === "consents" ? "default" : "outline"}
              onClick={() => setActiveTab("consents")}
            >
              <Users className="size-3.5" /> Згоди ({consents.length})
            </Button>
          </div>
        }
      />

      {activeTab === "editor" && (
        <div className="grid gap-5 lg:grid-cols-[270px_minmax(0,1fr)]">
          <div className="space-y-1.5 rounded-xl border bg-card p-2">
            {docs.map((d) => (
              <button
                key={d.slug}
                type="button"
                onClick={() => setSelectedSlug(d.slug)}
                className={`w-full rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                  d.slug === selectedSlug
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-accent"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="break-words font-medium leading-snug">{d.title}</span>
                  <span className="shrink-0 text-[11px] opacity-80">v{d.version}</span>
                </div>
                <p className="mt-0.5 text-[11px] opacity-75">
                  {d.audience === "host" ? "Для власників" : "Загальний"}
                  {d.requiresLawyerReview ? " · Проєкт" : " · Затверджено"}
                </p>
              </button>
            ))}
          </div>

          <div className="min-w-0 space-y-4 rounded-xl border bg-card p-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">Назва</span>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">Версія</span>
                <input
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">
                  Дата набрання чинності
                </span>
                <input
                  type="date"
                  value={effectiveDate}
                  onChange={(e) => setEffectiveDate(e.target.value)}
                  className={inputClass}
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Короткий опис
              </span>
              <input
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className={inputClass}
              />
            </label>

            <div className="flex flex-wrap gap-4 rounded-lg border bg-muted/40 p-3 text-xs">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={isMandatory}
                  onChange={(e) => setIsMandatory(e.target.checked)}
                  className="accent-primary"
                />
                Обов&apos;язковий документ
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={requiresLawyerReview}
                  onChange={(e) => setRequiresLawyerReview(e.target.checked)}
                  className="accent-primary"
                />
                Потребує перевірки юристом (проєкт)
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={notifyUsersOnUpdate}
                  onChange={(e) => setNotifyUsersOnUpdate(e.target.checked)}
                  className="accent-primary"
                />
                Надіслати сповіщення користувачам про нову версію
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Текст документа (підтримуються заголовки ## та змінні {"{{OPERATOR_LEGAL_NAME}}"},{" "}
                {"{{OPERATOR_STATUS}}"}, {"{{OPERATOR_EDRPOU}}"}, {"{{OPERATOR_ADDRESS}}"},{" "}
                {"{{OPERATOR_EMAIL}}"}, {"{{OPERATOR_DPO_EMAIL}}"})
              </span>
              <textarea
                rows={16}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className={`${inputClass} h-auto py-2 font-mono text-xs leading-relaxed`}
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">
                Останнє оновлення: {current ? fmtDate(current.updatedAt) : "—"} ·{" "}
                {current?.updatedBy ?? "—"}
              </span>
              <div className="flex flex-wrap gap-2">
                {current && (
                  <Button variant="outline" asChild>
                    <Link to="/legal/$slug" params={{ slug: current.slug }}>
                      Переглянути на сайті
                    </Link>
                  </Button>
                )}
                <Button onClick={save}>
                  <Save className="size-4" /> Зберегти нову версію
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "versions" && (
        <div className="rounded-xl border bg-card p-5">
          <h2 className="font-semibold">Архів опублікованих версій</h2>
          {versions.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Після збереження змін у редакторі тут автоматично з&apos;являтимуться знімки всіх
              версій документів.
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-3">Документ</th>
                    <th className="py-2 pr-3">Версія</th>
                    <th className="py-2 pr-3">Чинна з</th>
                    <th className="py-2 pr-3">Статус</th>
                    <th className="py-2 pr-3">Опубліковано</th>
                    <th className="py-2">Автор</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {versions.map((v) => (
                    <tr key={v.id}>
                      <td className="py-2.5 pr-3 font-medium">
                        {v.title}{" "}
                        <span className="font-mono text-[10px] text-muted-foreground">
                          ({v.slug})
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 font-mono">v{v.version}</td>
                      <td className="py-2.5 pr-3">{v.effectiveDate}</td>
                      <td className="py-2.5 pr-3">
                        {v.requiresLawyerReview ? (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-amber-900">
                            <AlertTriangle className="size-3" /> Проєкт
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-900">
                            <CheckCircle2 className="size-3" /> Затверджено
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3">{fmtDateTime(v.publishedAt)}</td>
                      <td className="py-2.5">{v.publishedBy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === "consents" && (
        <div className="rounded-xl border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 font-semibold">
                <ShieldCheck className="size-4 text-primary" /> Журнал електронних згод користувачів
              </h2>
              <p className="text-xs text-muted-foreground">
                Незмінна фіксація акцептів (включно з історичними редакціями) та опціональної
                маркетингової згоди.
              </p>
            </div>
            <input
              value={consentFilter}
              onChange={(e) => setConsentFilter(e.target.value)}
              placeholder="Пошук за email, ім'ям, документом…"
              className={`${inputClass} max-w-xs`}
            />
          </div>

          {filteredConsents.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Записів про електронні згоди за цим фільтром поки немає.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-3">Користувач</th>
                    <th className="py-2 pr-3">Документ</th>
                    <th className="py-2 pr-3">Тип згоди</th>
                    <th className="py-2 pr-3">Версія</th>
                    <th className="py-2 pr-3">Статус</th>
                    <th className="py-2">Дата й час</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredConsents.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2.5 pr-3">
                        <p className="font-medium">{c.userName || c.userId}</p>
                        {c.userEmail && (
                          <p className="text-[11px] text-muted-foreground">{c.userEmail}</p>
                        )}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="font-medium">{c.documentTitle}</span>
                        <span className="ml-1 font-mono text-[10px] text-muted-foreground">
                          ({c.documentSlug})
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">
                        {CONSENT_TYPE_LABELS[c.consentType] ?? c.consentType}
                      </td>
                      <td className="py-2.5 pr-3 font-mono">v{c.documentVersion}</td>
                      <td className="py-2.5 pr-3">
                        {c.accepted ? (
                          <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-medium text-emerald-900">
                            Прийнято
                          </span>
                        ) : (
                          <span className="rounded bg-muted px-1.5 py-0.5 text-muted-foreground">
                            Відкликано / Ні
                          </span>
                        )}
                      </td>
                      <td className="py-2.5">{fmtDateTime(c.acceptedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
