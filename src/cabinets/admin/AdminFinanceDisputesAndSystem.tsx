import { CheckCircle2, FileText, Percent, ScrollText, Settings } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { NotificationsView } from "@/cabinets/shared/NotificationsView";
import { CommissionStatusLabel } from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { CATEGORIES } from "@/modules/shared/catalog";
import { money, toISODate } from "@/modules/shared/format";
import {
  adjustCommissionEntry,
  recordCommissionPayment,
  toggleCategory,
  toggleRegion,
  updateLegalDocument,
  updateSettings,
  useApp,
} from "@/modules/shared/store";
import type { LegalDocSlug } from "@/modules/shared/types";

type SystemTab = "commissions" | "settings" | "legal" | "audit";

function AdminSystemHub({ initialTab }: { initialTab: SystemTab }) {
  const app = useApp();
  const [tab, setTab] = useState<SystemTab>(initialTab);

  // Commission rate & settings
  const [pctInput, setPctInput] = useState(String(app.settings.commissionPct));
  const [opName, setOpName] = useState(app.settings.operatorLegalName ?? "");
  const [opEmail, setOpEmail] = useState(app.settings.operatorContactEmail ?? app.settings.supportEmail ?? "");
  const [opEdrpou, setOpEdrpou] = useState(app.settings.operatorEdrpou ?? "");

  // Legal docs editor
  const [selectedSlug, setSelectedSlug] = useState<LegalDocSlug>(
    app.legalDocs[0]?.slug ?? "terms",
  );
  const activeDoc = app.legalDocs.find((d) => d.slug === selectedSlug) ?? app.legalDocs[0];
  const [docTitle, setDocTitle] = useState(activeDoc?.title ?? "");
  const [docVersion, setDocVersion] = useState(activeDoc?.version ?? "1.0");
  const [docContent, setDocContent] = useState(activeDoc?.content ?? "");

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setPctInput(String(app.settings.commissionPct));
    setOpName(app.settings.operatorLegalName ?? "");
    setOpEmail(app.settings.operatorContactEmail ?? app.settings.supportEmail ?? "");
    setOpEdrpou(app.settings.operatorEdrpou ?? "");
  }, [app.settings]);

  useEffect(() => {
    if (!activeDoc) return;
    setDocTitle(activeDoc.title);
    setDocVersion(activeDoc.version);
    setDocContent(activeDoc.content);
  }, [activeDoc?.slug, activeDoc?.version, activeDoc?.title, activeDoc?.content]);

  const entries = useMemo(
    () =>
      (app.commissionEntries ?? [])
        .filter((c) => !c.isTest)
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")),
    [app.commissionEntries],
  );

  const totalAccrued = entries.reduce((s, c) => s + c.commissionAmount, 0);
  const totalPaid = entries.reduce((s, c) => s + c.paidAmount, 0);
  const totalPending = Math.max(0, totalAccrued - totalPaid);

  const handleSaveRate = (e: React.FormEvent) => {
    e.preventDefault();
    const pct = Number(pctInput);
    if (!Number.isFinite(pct) || pct < 0 || pct > 50) {
      toast.error("Вкажіть коректну ставку комісії (0–50%)");
      return;
    }
    try {
      updateSettings({ commissionPct: pct }, `Оновлено ставку комісії до ${pct}%`);
      toast.success(`Ставку комісії оновлено до ${pct}%`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося оновити ставку");
    }
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const pct = Number(pctInput);
    try {
      updateSettings({
        commissionPct: Number.isFinite(pct) ? pct : app.settings.commissionPct,
        operatorLegalName: opName.trim(),
        operatorContactEmail: opEmail.trim(),
        supportEmail: opEmail.trim() || app.settings.supportEmail,
        operatorEdrpou: opEdrpou.trim(),
      });
      toast.success("Налаштування платформи збережено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося зберегти налаштування");
    }
  };

  const handleMarkPaid = (entryId: string, remaining: number) => {
    try {
      recordCommissionPayment(entryId, {
        amount: remaining,
        paymentDate: toISODate(new Date()),
        reference: `ADM-${entryId}`,
        note: "Підтверджено адміністратором",
      });
      toast.success("Оплату комісії підтверджено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося зафіксувати оплату");
    }
  };

  const handleWaive = (entryId: string) => {
    try {
      adjustCommissionEntry(entryId, 0, "Комісію скасовано адміністратором");
      toast.success("Комісію обнулено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося оновити комісію");
    }
  };

  const handleSaveDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDoc) return;
    try {
      updateLegalDocument(activeDoc.slug, {
        title: docTitle.trim(),
        summary: activeDoc.summary,
        content: docContent.trim(),
        version: docVersion.trim() || activeDoc.version,
      });
      toast.success("Юридичний документ збережено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося зберегти документ");
    }
  };

  const pageTitle =
    tab === "commissions"
      ? "Фінанси та комісії"
      : tab === "settings"
        ? "Налаштування платформи"
        : tab === "legal"
          ? "Юридичні документи"
          : "Скарги та журнал подій";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            {pageTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            Глобальна ставка комісії ROVVELA: {app.settings.commissionPct}%
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-xl border border-slate-200/80 bg-white/80 p-1">
          {(
            [
              { id: "commissions", label: "Комісії", icon: Percent },
              { id: "settings", label: "Налаштування", icon: Settings },
              { id: "legal", label: "Документи", icon: FileText },
              { id: "audit", label: "Журнал", icon: ScrollText },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium transition-colors whitespace-nowrap",
                  tab === item.id ? "bg-slate-950 text-white" : "text-slate-600 hover:text-slate-950",
                )}
              >
                <Icon className="size-4" /> {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {tab === "commissions" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/80 bg-white/85 p-5 shadow-xs">
              <p className="text-xs font-medium text-slate-500">Усього нараховано</p>
              <p className="mt-2 font-display text-2xl font-bold text-slate-950 tabular-nums">
                {money(totalAccrued)}
              </p>
            </div>
            <div className="rounded-2xl border border-white/80 bg-white/85 p-5 shadow-xs">
              <p className="text-xs font-medium text-slate-500">Очікує оплати</p>
              <p className="mt-2 font-display text-2xl font-bold text-amber-700 tabular-nums">
                {money(totalPending)}
              </p>
            </div>
            <div className="rounded-2xl border border-white/80 bg-white/85 p-5 shadow-xs">
              <p className="text-xs font-medium text-slate-500">Отримано</p>
              <p className="mt-2 font-display text-2xl font-bold text-emerald-700 tabular-nums">
                {money(totalPaid)}
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSaveRate}
            className="flex flex-col gap-3 rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs sm:flex-row sm:items-end"
          >
            <label className="flex-1 space-y-1 text-sm">
              <span className="font-medium text-slate-800">Базова ставка комісії платформи (%)</span>
              <Input
                type="number"
                min={0}
                max={50}
                step={0.5}
                value={pctInput}
                onChange={(e) => setPctInput(e.target.value)}
                className="h-11 rounded-xl bg-white tabular-nums"
              />
            </label>
            <Button type="submit" className="h-11 rounded-xl bg-slate-950 px-6 text-white">
              Оновити ставку
            </Button>
          </form>

          {entries.length === 0 ? (
            <div className="glass-sheet rounded-3xl p-10 text-center text-sm text-slate-600">
              Нарахувань комісії поки немає.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-3xl border border-white/80 bg-white/85 shadow-xs">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200/80 text-xs text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5 font-medium">Власник і об&apos;єкт</th>
                    <th className="px-5 py-3.5 font-medium">Сума</th>
                    <th className="px-5 py-3.5 font-medium">Комісія</th>
                    <th className="px-5 py-3.5 font-medium">Статус</th>
                    <th className="px-5 py-3.5 text-right font-medium">Дії</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 tabular-nums">
                  {entries.map((c) => {
                    const remaining = Math.max(0, c.commissionAmount - c.paidAmount);
                    const host = app.users.find(
                      (u) => u.id === c.hostId || (c.hostUid && u.uid === c.hostUid),
                    );
                    const listing = app.listings.find((l) => l.id === c.listingId);
                    return (
                      <tr key={c.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-slate-950">{host?.name ?? "Власник"}</p>
                          <p className="text-xs text-slate-500">
                            {listing?.title ?? "Об'єкт"} ·{" "}
                            <span className="font-mono">{c.bookingId}</span>
                          </p>
                        </td>
                        <td className="px-5 py-3.5">{money(c.bookingTotal)}</td>
                        <td className="px-5 py-3.5 font-semibold text-slate-950">
                          {money(c.commissionAmount)} ({c.commissionPct}%)
                        </td>
                        <td className="px-5 py-3.5">
                          <CommissionStatusLabel status={c.status} />
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {remaining > 0 && c.status !== "waived" && (
                            <div className="inline-flex gap-2">
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => handleMarkPaid(c.id, remaining)}
                                className="h-8 rounded-lg bg-[#0F4C45] text-white"
                              >
                                <CheckCircle2 className="size-3.5" /> Сплачено
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => handleWaive(c.id)}
                                className="h-8 rounded-lg text-slate-600"
                              >
                                Обнулити
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "settings" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleSaveSettings}
            className="space-y-4 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs"
          >
            <h2 className="font-display text-base font-semibold text-slate-950">
              Реквізити оператора та комісія
            </h2>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-700">Ставка комісії (%)</span>
              <Input
                type="number"
                min={0}
                max={50}
                step={0.5}
                value={pctInput}
                onChange={(e) => setPctInput(e.target.value)}
                className="h-11 rounded-xl bg-white tabular-nums"
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-700">Назва оператора</span>
              <Input value={opName} onChange={(e) => setOpName(e.target.value)} className="h-11 rounded-xl bg-white" />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-700">Контактний email</span>
              <Input value={opEmail} onChange={(e) => setOpEmail(e.target.value)} className="h-11 rounded-xl bg-white" />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-700">ЄДРПОУ / РНОКПП</span>
              <Input value={opEdrpou} onChange={(e) => setOpEdrpou(e.target.value)} className="h-11 rounded-xl bg-white" />
            </label>
            <Button type="submit" className="h-10 rounded-xl bg-slate-950 px-5 text-white">
              Зберегти налаштування
            </Button>
          </form>

          <div className="space-y-6 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-950">
                Категорії житла
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {CATEGORIES.map((c) => {
                  const disabled = app.disabledCategories.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleCategory(c.id, c.label)}
                      className={cn(
                        "min-h-[36px] rounded-xl border px-3 text-xs font-medium transition-colors",
                        disabled
                          ? "border-slate-200 bg-slate-100 text-slate-400 line-through"
                          : "border-emerald-200 bg-emerald-50/70 text-emerald-900",
                      )}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-slate-200/70 pt-5">
              <h2 className="font-display text-base font-semibold text-slate-950">
                Регіони України ({app.regions.length})
              </h2>
              <div className="mt-3 flex max-h-52 flex-wrap gap-2 overflow-y-auto">
                {app.regions.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => toggleRegion(r.id)}
                    className={cn(
                      "min-h-[34px] rounded-xl border px-3 text-xs font-medium transition-colors",
                      !r.enabled
                        ? "border-slate-200 bg-slate-100 text-slate-400 line-through"
                        : "border-slate-200 bg-white text-slate-800 hover:border-slate-400",
                    )}
                  >
                    {r.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "legal" && activeDoc && (
        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
          <div className="space-y-1 rounded-3xl border border-white/80 bg-white/85 p-3 shadow-xs">
            {app.legalDocs.map((d) => (
              <button
                key={d.slug}
                type="button"
                onClick={() => setSelectedSlug(d.slug)}
                className={cn(
                  "w-full rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors",
                  d.slug === activeDoc.slug
                    ? "bg-slate-950 text-white"
                    : "text-slate-700 hover:bg-slate-100",
                )}
              >
                <p className="truncate">{d.title}</p>
                <p className="text-[11px] opacity-70">v{d.version}</p>
              </button>
            ))}
          </div>

          <form
            onSubmit={handleSaveDoc}
            className="space-y-4 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs"
          >
            <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
              <Input value={docTitle} onChange={(e) => setDocTitle(e.target.value)} className="h-11 rounded-xl bg-white" />
              <Input value={docVersion} onChange={(e) => setDocVersion(e.target.value)} placeholder="Версія" className="h-11 rounded-xl bg-white" />
            </div>
            <Textarea
              value={docContent}
              onChange={(e) => setDocContent(e.target.value)}
              rows={14}
              className="rounded-xl bg-white font-sans text-sm leading-relaxed"
            />
            <Button type="submit" className="h-10 rounded-xl bg-slate-950 px-6 text-white">
              Опублікувати документ
            </Button>
          </form>
        </div>
      )}

      {tab === "audit" && (
        <div className="space-y-4">
          <div className="divide-y divide-slate-200/70 overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs">
            {app.audit.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">Журнал дій порожній.</div>
            ) : (
              app.audit.slice(0, 30).map((entry) => (
                <div key={entry.id} className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-950">{entry.action}</p>
                    <p className="text-xs text-slate-500">
                      {entry.actor} · {entry.target}
                    </p>
                  </div>
                  <p className="font-mono text-xs text-slate-400 tabular-nums">
                    {entry.at?.slice(0, 16).replace("T", " ")}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminCommissionsPage() {
  return <AdminSystemHub initialTab="commissions" />;
}
export function AdminFinancePage() {
  return <AdminSystemHub initialTab="commissions" />;
}
export function AdminPayoutsPage() {
  return <AdminSystemHub initialTab="commissions" />;
}
export function AdminSettingsPage() {
  return <AdminSystemHub initialTab="settings" />;
}
export function AdminRegionsPage() {
  return <AdminSystemHub initialTab="settings" />;
}
export function AdminCategoriesPage() {
  return <AdminSystemHub initialTab="settings" />;
}
export function AdminLegalPage() {
  return <AdminSystemHub initialTab="legal" />;
}
export function AdminAuditPage() {
  return <AdminSystemHub initialTab="audit" />;
}
export function AdminDisputesPage() {
  return <AdminSystemHub initialTab="audit" />;
}
export function AdminSupportPage() {
  return <AdminSystemHub initialTab="audit" />;
}
export function AdminReviewsPage() {
  return <AdminSystemHub initialTab="audit" />;
}
export function AdminNotificationsPage() {
  return <NotificationsView role="admin" />;
}
